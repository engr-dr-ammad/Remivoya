import crypto from 'crypto';

/**
 * Encryption utilities for Remivoya
 * - E2E encryption for addresses and payment references
 * - Secure key derivation
 * - No plaintext storage of sensitive data
 */

// Use libsodium (tweetnacl) for production
// This is a reference implementation
export interface EncryptionKeyPair {
  publicKey: string;
  privateKey: string;
}

export interface EncryptedData {
  ciphertext: string;
  iv: string;
  authTag: string;
  algorithm: string;
}

/**
 * Derive encryption key from master key using PBKDF2
 * - Never store keys in localStorage directly
 * - Use derived keys for encryption
 */
export function deriveEncryptionKey(
  masterKey: string,
  salt: string,
  iterations: number = 100000
): Buffer {
  return crypto.pbkdf2Sync(masterKey, salt, iterations, 32, 'sha256');
}

/**
 * Encrypt sensitive data (addresses, payment references)
 * Uses AES-256-GCM for authenticated encryption
 */
export function encryptData(
  plaintext: string,
  encryptionKey: Buffer
): EncryptedData {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey, iv);

  let ciphertext = cipher.update(plaintext, 'utf8', 'hex');
  ciphertext += cipher.final('hex');

  const authTag = cipher.getAuthTag();

  return {
    ciphertext,
    iv: iv.toString('hex'),
    authTag: authTag.toString('hex'),
    algorithm: 'aes-256-gcm',
  };
}

/**
 * Decrypt sensitive data
 * Verifies authenticity with GCM auth tag
 */
export function decryptData(
  encrypted: EncryptedData,
  encryptionKey: Buffer
): string {
  const iv = Buffer.from(encrypted.iv, 'hex');
  const authTag = Buffer.from(encrypted.authTag, 'hex');

  const decipher = crypto.createDecipheriv('aes-256-gcm', encryptionKey, iv);
  decipher.setAuthTag(authTag);

  let plaintext = decipher.update(encrypted.ciphertext, 'hex', 'utf8');
  plaintext += decipher.final('utf8');

  return plaintext;
}

/**
 * Hash address for indexing (can be searched without decryption)
 */
export function hashAddress(address: string): string {
  return crypto.createHash('sha256').update(address).digest('hex');
}

/**
 * Generate secure random reference ID
 */
export function generateSecureReferenceId(): string {
  return crypto.randomBytes(16).toString('hex');
}

/**
 * Secure storage wrapper
 * - Encrypts data before storing
 * - Derives key from user password/mnemonic
 */
export class SecureStorage {
  private encryptionKey: Buffer;
  private userId: string;

  constructor(userId: string, masterKey: string) {
    this.userId = userId;
    // Derive unique key per user
    this.encryptionKey = deriveEncryptionKey(
      masterKey,
      userId,
      100000
    );
  }

  /**
   * Store encrypted value
   */
  store(key: string, value: string): void {
    const encrypted = encryptData(value, this.encryptionKey);
    const storageKey = `remivoya_${this.userId}_${key}`;
    localStorage.setItem(storageKey, JSON.stringify(encrypted));
  }

  /**
   * Retrieve and decrypt value
   */
  retrieve(key: string): string | null {
    const storageKey = `remivoya_${this.userId}_${key}`;
    const item = localStorage.getItem(storageKey);

    if (!item) return null;

    try {
      const encrypted = JSON.parse(item) as EncryptedData;
      return decryptData(encrypted, this.encryptionKey);
    } catch (error) {
      console.error('Decryption failed:', error);
      return null;
    }
  }

  /**
   * Clear encrypted storage
   */
  clear(key: string): void {
    const storageKey = `remivoya_${this.userId}_${key}`;
    localStorage.removeItem(storageKey);
  }

  /**
   * Clear all encrypted data for user
   */
  clearAll(): void {
    const prefix = `remivoya_${this.userId}_`;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(prefix)) {
        localStorage.removeItem(key);
      }
    }
  }
}

/**
 * Encrypt transaction data before sending to backend
 */
export function encryptTransactionData(
  sender: string,
  recipient: string,
  amount: string,
  referenceId: string,
  encryptionKey: Buffer
): {
  encryptedSender: EncryptedData;
  encryptedRecipient: EncryptedData;
  encryptedAmount: EncryptedData;
  encryptedReferenceId: EncryptedData;
} {
  return {
    encryptedSender: encryptData(sender, encryptionKey),
    encryptedRecipient: encryptData(recipient, encryptionKey),
    encryptedAmount: encryptData(amount, encryptionKey),
    encryptedReferenceId: encryptData(referenceId, encryptionKey),
  };
}

/**
 * Hash-based verification (no plaintext transmission)
 */
export function createSecureChecksum(data: string): string {
  return crypto.createHmac('sha256', 'remivoya-checksum')
    .update(data)
    .digest('hex');
}

/**
 * Verify data integrity
 */
export function verifyChecksum(data: string, checksum: string): boolean {
  const computed = createSecureChecksum(data);
  return crypto.timingSafeEqual(
    Buffer.from(computed),
    Buffer.from(checksum)
  );
}
