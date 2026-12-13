# Remivoya Fee Model

**Author:** Ammad Aslam  
**Status:** Production Fee Collection  
**Last Updated:** 2026-12-13

---

## 💰 Platform Economics

### **Transaction Fee Structure**

**Fee per transaction:** `0.001 SOL` (fixed, not percentage-based)

**Why fixed fee?**
- Simple and predictable
- Prevents spam/DOS attacks
- Scales with platform adoption
- Not dependent on transaction amount
- Fair for all users regardless of transfer size

**Fee collection:** Charged in SOL (native blockchain asset), not USDC

---

## 🏛️ Fee Architecture

### **Fee Flow**

```
User sends payment
       ↓
Platform charges 0.001 SOL from sender
       ↓
Fee transferred to fee_vault PDA
       ↓
Governance controls fee_vault
       ↓
Treasury/Development/Operations
```

### **Fee Vault Account**

```rust
// PDA: seeds = [b"fee_vault"]
// Owned by: Remittance program
// Balance: Accumulates 0.001 SOL per transaction
// Control: Governance-controlled (multi-sig initially)
```

**Key Properties:**
- ✅ Non-custodial (held on-chain)
- ✅ Transparent (all transactions visible)
- ✅ Governed (not arbitrary withdrawal)
- ✅ Auditable (blockchain verifiable)

---

## 📊 Revenue Model

### **Example Economics**

| Transactions | Total Fees | SOL Value (at $200) |
|--------------|-----------|---------------------|
| 1,000 | 1 SOL | $200 |
| 10,000 | 10 SOL | $2,000 |
| 100,000 | 100 SOL | $20,000 |
| 1,000,000 | 1,000 SOL | $200,000 |

### **Platform Sustainability**

Remittance fees fund:
- 🖥️ Infrastructure & servers
- 👨‍💻 Development team
- 🔒 Security audits
- 📚 Documentation
- 🎓 Community support

**No airdrops needed** — platform is self-sustaining

---

## 🔒 Security & Control

### **Fee Collection Security**

✅ **Atomic:** Fee collected only if transfer succeeds  
✅ **Fixed:** No percentage calculations (no overflow risk)  
✅ **Transparent:** Every transaction verifiable on-chain  
✅ **Governed:** Governance controls fee_vault withdrawal  
✅ **Auditable:** All fees traceable to transactions  

### **Governance Control**

**Current:** Authority-controlled (upgradeable)  
**Future:** Multi-sig governance  
**Long-term:** Community DAO control

Options for fee_vault withdrawal:
1. **Multi-sig:** 3-of-5 governance approval
2. **Timelock:** 2-day delay + community vote
3. **DAO:** Token-holder governance

---

## 🛠️ Implementation Details

### **Fee Collection Code**

```rust
// Platform fee: 0.001 SOL = 1,000,000 lamports (fixed)
const PLATFORM_FEE_LAMPORTS: u64 = 1_000_000;

// Charge fee from sender
**ctx.accounts.sender.lamports_mut() = ctx
    .accounts
    .sender
    .lamports()
    .checked_sub(PLATFORM_FEE_LAMPORTS)
    .ok_or(RemittanceError::InsufficientBalance)?;

// Add fee to vault
**ctx.accounts.fee_vault.lamports_mut() = ctx
    .accounts
    .fee_vault
    .lamports()
    .checked_add(PLATFORM_FEE_LAMPORTS)
    .ok_or(RemittanceError::FeeCalculationOverflow)?;
```

### **Fee Vault Initialization**

```bash
# Create fee vault PDA (seeds = [b"fee_vault"])
solana account <FEE_VAULT_ADDRESS>

# Check balance
solana balance <FEE_VAULT_ADDRESS>

# View all transactions into vault (via Solscan)
# https://solscan.io/account/<FEE_VAULT_ADDRESS>
```

---

## 📈 Fee Analysis

### **Comparison: Fee vs. No Fee**

| Aspect | With Fee | Without Fee |
|--------|----------|------------|
| Spam resistance | High | Low |
| Platform sustainability | Yes | No |
| User cost | 0.001 SOL | None |
| Operations funded | Yes | No |
| Incentive alignment | Good | Poor |

### **Fee Justification**

**$0.0002 per transaction (at $200 SOL)**
- Negligible for end users
- Sufficient for platform ops at scale
- Competitive vs. other remittance services

---

## 🌍 Competitive Analysis

| Platform | Fee |
|----------|-----|
| Remivoya | 0.001 SOL (~$0.0002) |
| Western Union | 1-3% + fixed fee |
| Wise | 0.65-2% |
| Stripe | 1.5-3.5% + 0.30 |
| Bank Transfer | Varies (often $5-15) |

**Remivoya fee is 100-10,000x cheaper**

---

## 📋 Fee Governance Process

### **Changing the Fee**

**Proposal:**
1. Community discussion
2. Governance vote
3. Time-delay confirmation
4. Implementation

**Current fee:** 0.001 SOL  
**Can be adjusted:** Via governance upgrade

### **Fee Destination**

**Approval required for:**
- Withdrawing fees
- Changing fee destination
- Distributing to team

---

## 🚀 Future Fee Models

### **Phase 2+: Advanced Options**

1. **Tiered fees** (by transaction size)
2. **Subscription model** (unlimited transfers for fixed fee)
3. **Referral rewards** (revenue sharing)
4. **Premium features** (faster settlement, priority support)

**Current:** Simple fixed fee (MVP)

---

## 💡 Why This Model?

### **Non-Custodial + Sustainable**

**Problem:** Most non-custodial apps fail because they don't have revenue model

**Solution:** Minimal per-transaction fee

**Result:** 
- ✅ Platform sustains itself
- ✅ No airdrops needed
- ✅ No VC dependencies
- ✅ Community-aligned incentives

---

## 📊 Fee Metrics

### **Dashboard View**

Users will see:
```
Transaction: 100 USDC
Platform fee: 0.001 SOL (~$0.0002)
Total cost: 100 USDC + 0.001 SOL
```

### **Transparency**

Every transaction shows:
- Amount transferred
- Fee amount
- Total cost to sender
- Recipient receives (full amount)

---

## 🔄 Fee Distribution Plan

### **Year 1-2: Operations**
- Server costs
- Security audits
- Development team

### **Year 2-3: Growth**
- Marketing
- Community grants
- Partner integrations

### **Year 3+: Sustainability**
- Governance DAO
- Community treasury
- Ecosystem development

---

## ✅ FAQ

### **Why charge a fee?**

Non-custodial apps need revenue. The fee is:
- Minimal ($0.0002)
- Transparent
- Governable
- Self-sustaining

### **Can the fee change?**

Yes, via governance vote. Currently fixed at 0.001 SOL.

### **Who gets the fees?**

Fee vault (PDA) → Governance controlled → Community distributed

### **Is it mandatory?**

Yes, all transactions incur the fee. This:
- Prevents spam
- Funds operations
- Aligns incentives

### **What if I don't pay?**

Transaction fails (insufficient balance check includes fee).

### **Is this DeFi fees?**

No, much cheaper:
- DeFi swaps: 0.25-1%
- Remittance: 0.00002%

---

## 🎓 Comparison

### **Traditional Remittance**
```
Recipient gets: $100
You send: $103-105 (3-5% fee)
You lose: $3-5
```

### **Remivoya**
```
Recipient gets: 100 USDC
You send: 100 USDC + 0.001 SOL fee (~$0.0002)
You lose: $0.0002
```

**50,000x cheaper**

---

## 🚨 Important Notes

### **Non-Custodial Guarantee**

Fee collection does NOT compromise non-custodial design:
- Users control USDC in their wallets
- Only SOL charged (for gas/operations)
- No fund seizure capability
- Transparent on-chain

### **Security**

Fee is collected ONLY if:
- ✅ Transfer succeeds
- ✅ Sender has sufficient balance
- ✅ All validations pass

If any check fails → Transaction reverted, fee not charged

---

## 📞 Questions?

This fee model is designed to:
1. Sustain platform operations
2. Prevent spam/DOS attacks
3. Remain transparent and fair
4. Enable future community governance

For governance discussions, see: https://github.com/engr-dr-ammad/Remivoya

---

**Remivoya: Non-Custodial, Transparent, Sustainable** 💚
