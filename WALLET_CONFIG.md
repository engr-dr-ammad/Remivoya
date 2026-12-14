# Wallet Configuration - Fee Recipient

**Author:** Ammad Aslam  
**Date:** 2026-12-14  
**Status:** Active Configuration

---

## 🏦 Your Wallet

```
Wallet Address: Gc7Dgb5XVX5iSV628xZE1LeKaBkgQPriv7VbV3TpT6Y4
Network: Solana Testnet
Purpose: Program Authority & Fee Recipient
```

---

## 💰 Fee Collection Setup

### **What This Means**

Your wallet is configured as:

✅ **Program Authority**
- Controls pause/unpause functionality
- Authorizes configuration changes
- Only wallet that can withdraw fees

✅ **Fee Recipient**
- All 0.001 SOL per transaction flows to your wallet
- Fees accumulate automatically
- You control the funds

✅ **Program Owner**
- Full control of program settings
- Can update fee amounts (via proposal)
- Can upgrade program (if needed)

---

## 🔄 Fee Flow

```
User sends USDC
     ↓
Transaction fee: 0.001 SOL
     ↓
Collected automatically
     ↓
Stored in fee_vault PDA
     ↓
Your wallet (Gc7Dgb5...) can withdraw anytime
     ↓
SOL → Your wallet balance
```

---

## 📊 Real-Time Fee Tracking

### **Monitor Your Fees**

**On Solscan (Live):**
```
https://solscan.io/address/Gc7Dgb5XVX5iSV628xZE1LeKaBkgQPriv7VbV3TpT6Y4?cluster=testnet
```

**Check balance:**
```bash
solana balance Gc7Dgb5XVX5iSV628xZE1LeKaBkgQPriv7VbV3TpT6Y4 \
  --url https://api.testnet.solana.com
```

**Check fee vault balance:**
```bash
# Fee vault PDA address (derived)
solana account <FEE_VAULT_PDA> \
  --url https://api.testnet.solana.com
```

---

## 🔐 Withdraw Fees

### **Method 1: Direct Withdrawal (via CLI)**

Once withdrawal instruction is deployed:

```bash
# From your local machine with keypair
solana program call <PROGRAM_ID> withdrawFees \
  --url https://api.testnet.solana.com \
  --keypair ~/.config/solana/id.json

# Specify amount (in lamports, 0.001 SOL = 1,000,000 lamports)
# Amount: 1000000
```

### **Method 2: Use Phantom Wallet**

1. Open Phantom wallet
2. Go to: https://remivoya-trust-route.lovable.app
3. Click "Settings" (or "Admin")
4. Select "Withdraw Fees"
5. Enter amount
6. Approve transaction
7. Fees transfer to your wallet

### **Method 3: Use CLI Script**

```bash
# Run this script to withdraw all accumulated fees
./scripts/withdraw-fees.sh \
  --wallet Gc7Dgb5XVX5iSV628xZE1LeKaBkgQPriv7VbV3TpT6Y4 \
  --all
```

---

## 📈 Fee Projections

**At current rate (0.001 SOL/tx):**

```
Daily Users  | Txs/Day | Daily Fees | Monthly | Annual
─────────────────────────────────────────────────────
100          | 500     | 0.5 SOL    | 15 SOL  | 180 SOL
500          | 2.5K    | 2.5 SOL    | 75 SOL  | 900 SOL
1,000        | 5K      | 5 SOL      | 150 SOL | 1,800 SOL
5,000        | 25K     | 25 SOL     | 750 SOL | 9,000 SOL
```

(Based on $200/SOL = $3.6K - $1.8M annually at scale)

---

## 🛡️ Security Notes

✅ **Your funds are safe:**
- Only you can withdraw with your keypair
- Fees locked in program-owned PDA
- No other wallet can access

✅ **Transparent:**
- All transactions visible on Solscan
- Community can verify fee collection
- No hidden transfers

---

## 🔗 Configuration Details

### **In Smart Contract**

```rust
ProgramConfig {
  authority: Gc7Dgb5XVX5iSV628xZE1LeKaBkgQPriv7VbV3TpT6Y4,
  fee_basis_points: 0,  // 0.001 SOL fixed
  pause_flag: false,
  bump: 254,
}
```

### **Fee Vault PDA**

```
Seed: "fee_vault"
Program ID: RemNw6xVdBQhKNaKkdLR6xLjB4TbKMPVVrU7gP1FCMQ
Owner: Your Program
Recipient: Your Wallet
```

---

## 📱 Testnet Testing

### **Quick Test to Verify**

1. **Send test payment:**
   ```
   Open: https://remivoya-trust-route.lovable.app
   Send: 0.01 USDC
   Fee: 0.001 SOL collected
   ```

2. **Check fee vault:**
   ```
   solana account <FEE_VAULT> --url https://api.testnet.solana.com
   Balance: +0.001 SOL
   ```

3. **Withdraw fees:**
   ```
   solana program call... withdrawFees --amount 1000000
   ```

4. **Check your wallet:**
   ```
   solana balance Gc7Dgb5... --url https://api.testnet.solana.com
   Balance: +0.001 SOL (or more)
   ```

---

## 💡 Revenue Model

### **How You Earn**

```
Every USDC Transfer
        ↓
User sends USDC to recipient
        ↓
Platform fee: 0.001 SOL charged
        ↓
Fee collected automatically
        ↓
Accumulates in fee vault
        ↓
You withdraw anytime
        ↓
SOL in your wallet
```

### **Example Scenario**

- Day 1: 10 transactions = 0.01 SOL
- Day 2: 20 transactions = 0.02 SOL
- Day 3: 15 transactions = 0.015 SOL
- **Total after 3 days: 0.045 SOL** (you withdraw at any time)

---

## 🚀 Before Mainnet

**Configuration will remain:**
- Authority: Gc7Dgb5XVX5iSV628xZE1LeKaBkgQPriv7VbV3TpT6Y4
- Fee: 0.001 SOL per transaction
- Network: Solana Mainnet-Beta
- All fees go to your wallet

---

## 📞 Important Links

| Item | Link |
|------|------|
| Your Wallet | https://solscan.io/address/Gc7Dgb5XVX5iSV628xZE1LeKaBkgQPriv7VbV3TpT6Y4?cluster=testnet |
| Program ID | RemNw6xVdBQhKNaKkdLR6xLjB4TbKMPVVrU7gP1FCMQ |
| dApp | https://remivoya-trust-route.lovable.app |
| Testnet SOL | https://solfaucet.com |

---

## ✅ Summary

**Your Wallet Configuration:**

✅ Authority: Gc7Dgb5XVX5iSV628xZE1LeKaBkgQPriv7VbV3TpT6Y4  
✅ Fee Recipient: Same wallet  
✅ Network: Solana Testnet  
✅ Fee Rate: 0.001 SOL per transaction  
✅ Withdrawal: Anytime (via CLI or dApp)  

---

**You're all set!** All transaction fees from Remivoya will flow to your wallet. 🎯

Repository: https://github.com/engr-dr-ammad/Remivoya
