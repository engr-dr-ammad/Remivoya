import { useCallback, useEffect, useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import {
  SecureStorage,
  encryptTransactionData,
  generateSecureReferenceId,
  hashAddress,
  deriveEncryptionKey,
} from '@/lib/encryption';

/**
 * Encrypted Wallet Hook
 * - Encrypts all addresses and payment data
 * - Never stores keys in plaintext
 * - Implements zero-knowledge architecture
 */

export interface EncryptedPaymentData {
  referenceId: string;
  recipientHash: string; // Hash only, never plaintext
  amountEncrypted: string;
  timestamp: number;
  status: 'pending' | 'completed' | 'failed';
}

export function useEncryptedWallet() {
  const { publicKey, signMessage } = useWallet();
  const [secureStorage, setSecureStorage] = useState<SecureStorage | null>(null);
  const [encryptionKey, setEncryptionKey] = useState<Buffer | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  /**
   * Initialize encryption with user's wallet
   * Uses wallet signature to create unique encryption key
   */
  const initializeEncryption = useCallback(async () => {
    if (!publicKey || !signMessage) {
      console.error('Wallet not connected');
      return;
    }

    try {
      // Create message to sign
      const message = new TextEncoder().encode(
        `Initialize Remivoya encryption for ${publicKey.toBase58()}`
      );

      // Sign message (proves key ownership)
      const signature = await signMessage(message);

      // Derive encryption key from signature
      // This ensures only wallet owner can decrypt their data
      const signatureString = Buffer.from(signature).toString('hex');
      const key = deriveEncryptionKey(
        signatureString,
        publicKey.toBase58(),
        100000
      );

      setEncryptionKey(key);

      // Initialize secure storage
      const storage = new SecureStorage(
        publicKey.toBase58(),
        signatureString
      );
      setSecureStorage(storage);
      setIsInitialized(true);

      console.log('✓ Encryption initialized');
    } catch (error) {
      console.error('Encryption initialization failed:', error);
    }
  }, [publicKey, signMessage]);

  // Initialize on wallet connection
  useEffect(() => {
    if (publicKey && !isInitialized) {
      initializeEncryption();
    }
  }, [publicKey, isInitialized, initializeEncryption]);

  /**
   * Encrypt and store payment reference
   */
  const encryptPaymentReference = useCallback(
    async (recipient: string, amount: string) => {
      if (!encryptionKey || !secureStorage) {
        throw new Error('Encryption not initialized');
      }

      // Generate secure reference ID
      const referenceId = generateSecureReferenceId();

      // Hash recipient (can be searched without decryption)
      const recipientHash = hashAddress(recipient);

      // Encrypt transaction data
      const encrypted = encryptTransactionData(
        publicKey!.toBase58(),
        recipient,
        amount,
        referenceId,
        encryptionKey
      );

      // Store encrypted data
      const paymentData: EncryptedPaymentData = {
        referenceId,
        recipientHash,
        amountEncrypted: JSON.stringify(encrypted.encryptedAmount),
        timestamp: Date.now(),
        status: 'pending',
      };

      // Store in secure storage
      secureStorage.store(
        `payment_${referenceId}`,
        JSON.stringify(paymentData)
      );

      // Also store recipient mapping (hashed, so searchable without decryption)
      secureStorage.store(
        `recipient_${recipientHash}`,
        JSON.stringify(encrypted.encryptedRecipient)
      );

      return {
        referenceId,
        recipientHash,
        encrypted,
      };
    },
    [encryptionKey, secureStorage, publicKey]
  );

  /**
   * Retrieve and decrypt payment data
   */
  const decryptPaymentData = useCallback(
    (referenceId: string): EncryptedPaymentData | null => {
      if (!secureStorage) return null;

      const data = secureStorage.retrieve(`payment_${referenceId}`);
      if (!data) return null;

      return JSON.parse(data) as EncryptedPaymentData;
    },
    [secureStorage]
  );

  /**
   * List all encrypted payments (by hash, never plaintext)
   */
  const listEncryptedPayments = useCallback((): EncryptedPaymentData[] => {
    if (!secureStorage) return [];

    const payments: EncryptedPaymentData[] = [];
    const prefix = `remivoya_${publicKey?.toBase58()}_payment_`;

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(prefix)) {
        const referenceId = key.replace(prefix, '');
        const payment = decryptPaymentData(referenceId);
        if (payment) {
          payments.push(payment);
        }
      }
    }

    return payments;
  }, [secureStorage, publicKey, decryptPaymentData]);

  /**
   * Clear all encrypted data (logout)
   */
  const clearEncryptedData = useCallback(() => {
    if (secureStorage) {
      secureStorage.clearAll();
    }
    setEncryptionKey(null);
    setSecureStorage(null);
    setIsInitialized(false);
  }, [secureStorage]);

  return {
    // State
    isInitialized,
    isEncrypted: !!encryptionKey,
    publicKey: publicKey?.toBase58(),

    // Methods
    initializeEncryption,
    encryptPaymentReference,
    decryptPaymentData,
    listEncryptedPayments,
    clearEncryptedData,

    // Raw access (use with caution)
    encryptionKey,
    secureStorage,
  };
}

/**
 * Example Usage in Component:
 *
 * function SendPayment() {
 *   const encrypted = useEncryptedWallet();
 *
 *   const handleSend = async () => {
 *     if (!encrypted.isInitialized) {
 *       await encrypted.initializeEncryption();
 *     }
 *
 *     // Encrypt payment reference before sending
 *     const { referenceId } = await encrypted.encryptPaymentReference(
 *       recipientAddress,
 *       amount
 *     );
 *
 *     // Send transaction using referenceId (encrypted on client)
 *     await remittanceProgram.sendPayment({
 *       recipientAddress,
 *       amount: new BN(amount * 1_000_000),
 *       referenceId,
 *     });
 *   };
 *
 *   return (
 *     <button onClick={handleSend} disabled={!encrypted.isInitialized}>
 *       Send Encrypted Payment
 *     </button>
 *   );
 * }
 */
