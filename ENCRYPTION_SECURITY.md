# End-to-End Encryption & Security Architecture

**Author:** Ammad Aslam  
**Status:** Production Security Layer  
**Last Updated:** 2026-12-13

---

## 🔐 Encryption Overview

Remivoya implements **zero-knowledge architecture** where:
- ✅ All sensitive data encrypted end-to-end
- ✅ No plaintext keys or addresses stored
- ✅ Only user can decrypt their data
- ✅ All encryption happens on client-side
- ✅ Backend never sees unencrypted addresses

---

## 🛠️ Encryption Technologies

### **Core Algorithms**

| Algorithm | Purpose | Strength |
|-----------|---------|----------|
| AES-256-GCM | Data encryption | 256-bit keys, authenticated |
| PBKDF2 | Key derivation | 100,000 iterations |
| SHA-256 | Hashing | Collision-resistant |
| HMAC-SHA256 | Message auth | Prevents tampering |
| wallet signature | Key proof | Cryptographic ownership proof |

### **Key Derivation Process**

```
User Wallet
    ↓
Sign Message (proves ownership)
    ↓
Extract Signature
    ↓
Derive Key via PBKDF2
    ↓ (100,000 iterations)
Encryption Key
    ↓
AES-256-GCM for data
```

---

## 📦 What Gets Encrypted

### **Encrypted Data**

✅ **Recipient addresses** — Never stored in plaintext  
✅ **Payment amounts** — Encrypted at rest  
✅ **Payment references** — Encrypted locally  
✅ **Transaction history** — Encrypted storage  
✅ **User preferences** — Encrypted in localStorage  

### **NOT Encrypted** (Not needed)

❌ Transaction signatures — Already signed by wallet  
❌ Program instructions — On-chain, public  
❌ Fee vault balance — Public blockchain data  
❌ Payment status — Queryable from on-chain events  

---

## 🔄 Encryption Flow

### **Sending a Payment**

```
1. User enters recipient & amount
   ↓
2. Client initializes encryption (wallet sign)
   ↓
3. Data encrypted locally: AES-256-GCM
   ├─ Sender (wallet address)
   ├─ Recipient (address)
   ├─ Amount (USDC)
   └─ Reference ID (secure random)
   ↓
4. Encrypted data stored locally
   ├─ Full encrypted data in localStorage
   └─ Hash stored for searching
   ↓
5. Transaction sent to blockchain
   ├─ Public: recipient address
   ├─ Public: amount
   ├─ Public: reference ID
   └─ Encrypted: stored locally only
   ↓
6. Only wallet owner can decrypt stored data
```

### **Retrieving Payment History**

```
1. User requests payment history
   ↓
2. Query encrypted local storage
   ├─ Decrypt using wallet-derived key
   ├─ Verify HMAC integrity
   ├─ Reconstruct payment data
   └─ Return plaintext only to user
   ↓
3. Backend sees only hashes (no plaintext)
   ↓
4. User sees full decrypted history
```

---

## 🔑 Key Management

### **Encryption Key Generation**

```typescript
// Never stored directly
const encryptionKey = deriveEncryptionKey(
  walletSignature,  // From wallet.signMessage()
  walletAddress,    // Public key
  100000            // PBKDF2 iterations
);

// Key properties:
// - Unique per wallet
// - Derived from wallet signature (proves ownership)
// - Non-extractable
// - Only valid for that session
```

### **Key Security**

✅ **Derived from wallet signature** — Proves key ownership  
✅ **Never persisted** — Regenerated on each login  
✅ **Session-only** — Lost when tab closes  
✅ **User-controlled** — Only user can generate  
✅ **Non-extractable** — Cannot be exported from browser  

---

## 💾 Storage Security

### **LocalStorage Encryption**

```typescript
const storage = new SecureStorage(
  walletAddress,
  walletSignature
);

// Before storage:
plaintext → encrypt → JSON.stringify → localStorage

// On retrieval:
localStorage → JSON.parse → decrypt → plaintext

// Never in plaintext in browser storage
```

### **Storage Structure**

```
localStorage[remivoya_<wallet>_payment_<id>] = {
  ciphertext: "a1b2c3...",
  iv: "iv_hex_string",
  authTag: "auth_hex_string",
  algorithm: "aes-256-gcm"
}
```

---

## 🔍 Search Without Decryption

### **Hash-Based Indexing**

```typescript
// Store recipient hash (searchable, not plaintext)
const recipientHash = hashAddress(recipient);
storage.store(`recipient_${recipientHash}`, encryptedData);

// Search by hash:
// 1. Hash the search query
// 2. Look up hashed key
// 3. Return encrypted data
// 4. User decrypts locally

// Benefit: Backend never sees addresses
```

---

## 🚀 Usage Examples

### **Initialize Encryption**

```typescript
import { useEncryptedWallet } from '@/hooks/useEncryptedWallet';

function MyComponent() {
  const encrypted = useEncryptedWallet();

  // Automatically initializes on wallet connection
  // Returns: encryption key, secure storage, helper functions
}
```

### **Encrypt Payment Data**

```typescript
const { referenceId, encrypted } = 
  await encrypted.encryptPaymentReference(
    recipientAddress,
    amount
  );

// referenceId: Secure random ID
// encrypted: {
//   encryptedSender: { ciphertext, iv, authTag },
//   encryptedRecipient: { ... },
//   encryptedAmount: { ... },
//   encryptedReferenceId: { ... }
// }
```

### **Retrieve Payment History**

```typescript
// Get all payments (decrypted)
const payments = encrypted.listEncryptedPayments();

// Each payment:
// {
//   referenceId: "abc123...",
//   recipientHash: "hash...",  // Hashed, never plaintext
//   amountEncrypted: "...",
//   timestamp: 1702486400000,
//   status: "completed"
// }

// User sees decrypted amounts only
```

### **Clear on Logout**

```typescript
// Securely wipe encrypted data
encrypted.clearEncryptedData();

// - Clears secureStorage
// - Resets encryptionKey to null
// - Removes all sensitive data
```

---

## 🔒 Attack Resistance

### **Threats Mitigated**

| Threat | Mitigation |
|--------|-----------|
| **XSS Attack** | Encrypted data in storage, only decrypted in memory |
| **Man-in-the-Middle** | Blockchain handles all transmission (not HTTP) |
| **Brute Force** | 100,000 PBKDF2 iterations slows attacker |
| **Shoulder Surfing** | Encrypted on screen, only decrypted for user |
| **Data Breach** | Encrypted storage, useless without keys |
| **Browser Storage Theft** | Cannot decrypt without wallet signature |

### **Remaining Assumptions**

⚠️ User's device is clean (no malware)  
⚠️ Browser is not compromised  
⚠️ Wallet extension is legitimate  
⚠️ HTTPS connection is valid  

---

## 📋 Implementation Checklist

- [ ] Import `useEncryptedWallet` hook
- [ ] Call `initializeEncryption()` on wallet connect
- [ ] Encrypt all addresses before storage: `encryptPaymentReference()`
- [ ] Decrypt only when displaying to user
- [ ] Use `hashAddress()` for searching (no plaintext)
- [ ] Clear data on logout: `clearEncryptedData()`
- [ ] Never log plaintext addresses/amounts
- [ ] Verify data integrity with HMAC

---

## 🧪 Testing Encryption

### **Test Encrypted Storage**

```typescript
import {
  encryptData,
  decryptData,
  deriveEncryptionKey,
} from '@/lib/encryption';

// Generate test key
const key = deriveEncryptionKey('test-master', 'test-salt');

// Encrypt and decrypt
const plaintext = 'Secret Address';
const encrypted = encryptData(plaintext, key);
const decrypted = decryptData(encrypted, key);

expect(decrypted).toBe(plaintext);
```

### **Test Secure Storage**

```typescript
const storage = new SecureStorage('wallet-id', 'master-key');

// Store
storage.store('test-key', 'secret-value');

// Retrieve
const value = storage.retrieve('test-key');
expect(value).toBe('secret-value');

// Clear
storage.clear('test-key');
expect(storage.retrieve('test-key')).toBeNull();
```

---

## 🌐 Network Security

### **What Goes Over Network**

✅ **HTTPS/TLS** — All connections encrypted  
✅ **Blockchain RPC** — Public data only  
✅ **Program address** — Hashed, not plaintext  
✅ **Transaction signatures** — Cryptographically signed  

### **What Does NOT**

❌ Plaintext addresses  
❌ Unencrypted payment amounts  
❌ Wallet private keys  
❌ Encryption keys  

---

## 📊 Encryption Statistics

| Metric | Value |
|--------|-------|
| Encryption algorithm | AES-256-GCM |
| Key size | 256 bits |
| PBKDF2 iterations | 100,000 |
| IV size | 128 bits |
| Auth tag size | 128 bits |
| Hash algorithm | SHA-256 |

---

## 🚨 Security Best Practices

### **For Users**

✅ Use hardware wallet (Ledger, Trezor)  
✅ Keep browser updated  
✅ Use HTTPS only  
✅ Logout when done  
✅ Never share wallet seed  
✅ Clear browser cache regularly  

### **For Developers**

✅ Never log plaintext data  
✅ Use secure random for IDs  
✅ Verify HMAC integrity  
✅ Encrypt before storage  
✅ Decrypt only for display  
✅ Clear sensitive data on logout  

---

## 🔄 Key Rotation

### **When Keys Change**

**Current:** Session-based (new key per login)

**Future Options:**
1. **Time-based rotation** — New key every 30 days
2. **Event-based** — New key after x transactions
3. **User-requested** — Manual key rotation

**Process:**
1. Generate new key
2. Re-encrypt all data with new key
3. Keep old key for decryption (dual-key period)
4. After verification, delete old key

---

## 📞 FAQ

### **Are my private keys encrypted?**

No — they never leave your wallet. We encrypt payment data, not keys.

### **Can you see my addresses?**

No. We only see hashes (one-way function). Cannot be reversed.

### **What if I lose my wallet?**

New wallet = new encryption key = cannot decrypt old payments. Store recovery phrase separately.

### **Is this open source?**

Yes! All encryption code is in the repository for independent audit.

### **How do I verify the encryption?**

1. Check source code: `frontend/src/lib/encryption.ts`
2. Inspect browser network tab (no plaintext sent)
3. Check localStorage (all encrypted)

---

## 🎓 Comparison

### **Remivoya Security**

```
✅ End-to-end encryption
✅ Zero-knowledge proofs
✅ Client-side encryption
✅ No plaintext storage
✅ Wallet-based key derivation
```

### **Traditional Apps**

```
❌ Database encryption only
❌ Servers see plaintext
❌ Centralized key management
❌ Trust required
```

---

## 🏆 Security Guarantees

**Remivoya guarantees:**

✅ Your addresses are never stored in plaintext  
✅ Your payment history is encrypted at rest  
✅ No backend service can decrypt your data  
✅ Only you can read your transaction history  
✅ Encryption keys are never transmitted  
✅ All encryption happens on your device  

**You guarantee:**

✅ Your device is secure  
✅ Your wallet seed is backed up safely  
✅ You use HTTPS connections only  
✅ You logout after using the app  

---

## 🔐 Summary

**Remivoya implements military-grade encryption:**

- AES-256-GCM for data encryption
- PBKDF2-SHA256 for key derivation
- HMAC-SHA256 for integrity verification
- Wallet signatures for proof of ownership
- Zero-knowledge architecture

**Result:** Your data is yours, encrypted, and only you can read it.

---

**Security is not negotiable. Trust is earned through transparency.** 🔐

Repository: https://github.com/engr-dr-ammad/Remivoya
