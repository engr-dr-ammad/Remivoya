# Security Architecture: Remivoya

**Author:** Ammad Aslam  
**Status:** MVP (Pre-Audit)  
**Last Updated:** 2026-12-13

## Executive Summary

Remivoya is designed with **security as the primary concern** over features. This document outlines the threat model, security decisions, and remaining audit requirements.

### Key Principles
1. **Non-Custodial**: Program never holds user funds; transfers happen directly
2. **Immutable Records**: Payment records cannot be modified after creation
3. **Minimal Authority**: Only pause/unpause; no fund seizure capability
4. **Transparent Logic**: Simple, auditable code over clever optimizations
5. **Defense in Depth**: Multiple validation layers on critical paths

---

## Threat Model

### On-Chain Threats (Mitigated)

#### 1. Account Confusion
**Risk:** Attacker crafts transaction with wrong account, bypassing authorization.

**Mitigations:**
- All PDAs use **canonical bumps** via `Anchor::find_program_address()`
- Payment PDA seeds: `[b"payment", sender, reference_id]` — unique per transaction
- Config PDA seeds: `[b"config"]` — singleton
- `has_one` constraints validate account ownership in Anchor macros

**Code:**
```rust
#[account(
    seeds = [b"payment", sender.key().as_ref(), reference_id.as_bytes().as_ref()],
    bump = payment.bump
)]
pub payment: Account<'info, Payment>,
```

---

#### 2. Unauthorized Token Transfer
**Risk:** Signer who is not the token account owner executes transfer.

**Mitigations:**
- `associated_token_account` macro verifies ATA ownership
- Explicit signer check: `sender.is_signer == true`
- Token-2022 `transfer_checked` includes mint validation
- CPI uses explicit authority parameter

**Code:**
```rust
#[account(
    mut,
    associated_token_account::authority = sender,
    associated_token_account::mint = token_mint
)]
pub sender_ata: InterfaceAccount<'info, token_interface::TokenAccount>,

// In instruction:
spl_token_interface::transfer_checked(
    CpiContext::new(ctx.accounts.token_program.to_account_info(), transfer_ix),
    amount,
    ctx.accounts.token_mint.decimals,
)?;
```

---

#### 3. Reentrancy / State Corruption
**Risk:** CPI to token program corrupts program state during transfer.

**Mitigations:**
- State updates happen **after** CPI (no reload issues)
- Payment status set to Completed after successful transfer
- No cross-program state dependencies
- `token_interface::transfer_checked` is stateless for this program

**Code Flow:**
1. Create Payment PDA (Pending)
2. Execute transfer CPI
3. Update status to Completed ← Safe, no state reload needed

---

#### 4. Arithmetic Overflow / Underflow
**Risk:** Amount calculations overflow, allowing unauthorized transfers.

**Mitigations:**
- Anchor uses **checked arithmetic** by default
- Amount limits validated before calculations
- Fee calculation protected: `(amount * fee_bp / 10000)` with `try_into()` catching overflow
- `BN` (BigNum) used in TypeScript client

**Code:**
```rust
let fee_amount = (amount_u128 * fee_bp / 10000u128)
    .try_into()
    .map_err(|_| RemittanceError::FeeCalculationOverflow)?;
```

---

#### 5. Recipient Account Hijack
**Risk:** Attacker controls recipient ATA and funds are sent to attacker.

**Mitigations:**
- Recipient address is **immutable** in Payment record (set at creation, never modified)
- Recipient ATA verified to match recipient_address: `recipient_ata.owner == recipient_address`
- Transfer is atomic: either succeeds fully or reverts

**Code:**
```rust
require!(
    ctx.accounts.recipient_ata.owner == recipient_address,
    RemittanceError::InvalidRecipient
);
```

---

#### 6. Admin / Program Fund Seizure
**Risk:** Program or admin drains user funds.

**Mitigations:**
- **No admin withdrawal function** in MVP
- Program never holds user tokens; transfers go directly sender → recipient
- Fees collected in separate PDA (not user funds)
- Authority can only pause/unpause; cannot modify payments

**Proof:** Inspect `programs/remittance/src/instructions/` — no withdrawal instruction.

---

#### 7. Double Spend
**Risk:** Attacker executes same transaction twice, sending funds twice.

**Mitigations:**
- Solana's slot commitment: once included in slot, replay prevented
- Unique Payment PDA per reference_id: attempting duplicate fails (PDA already exists)
- Idempotency: `reference_id` must be unique per sender

**Code:**
```rust
#[account(
    init,  // ← Fails if PDA already exists (duplicate reference_id)
    payer = sender,
    seeds = [b"payment", sender.key().as_ref(), reference_id.as_bytes().as_ref()],
    bump
)]
pub payment: Account<'info, Payment>,
```

---

#### 8. Missing Signer Validation
**Risk:** Non-signer executes sensitive instruction.

**Mitigations:**
- All privileged instructions require `Signer<'info>` marker in Anchor
- Sender, authority validation explicit in every instruction
- Compiler enforces signature checks

**Code:**
```rust
pub sender: Signer<'info>,  // ← Compiler enforces this is signer
```

---

#### 9. Mint Mismatch
**Risk:** Attacker uses different token mint, bypassing USDC-only validation.

**Mitigations:**
- Token mint validated on **three levels**:
  1. Sender ATA checked against token_mint
  2. Recipient ATA checked against token_mint
  3. `transfer_checked` includes mint verification

**Code:**
```rust
require!(ctx.accounts.sender_ata.mint == ctx.accounts.token_mint.key(), RemittanceError::InvalidTokenMint);
require!(ctx.accounts.recipient_ata.mint == ctx.accounts.token_mint.key(), RemittanceError::RecipientMintMismatch);
```

---

### Off-Chain / Social Threats (Not Fully Mitigated)

#### 1. Recipient Account Doesn't Exist
**Risk:** Funds sent to non-existent account = stuck funds.

**Current Behavior:** Validation requires recipient ATA to exist.  
**Improvement:** Future version can auto-create ATA (with fee).

#### 2. User Sends to Wrong Address
**Risk:** Typo in recipient address = wrong person gets funds.

**Mitigations:**
- Frontend copy-paste safety (no manual typing)
- Recipient address immutable in record (transparency)
- **No reversal mechanism** (not reversible by design)

**Recommendation:** Implement social recovery wallet pattern for disputes.

#### 3. Private Key Compromise
**Risk:** User's private key stolen; attacker sends funds.

**Mitigations:** None at protocol level. This is a user security issue.  
**Recommendation:** Use hardware wallets, biometric security, social recovery.

---

## Security Controls by Instruction

### `initialize_config`
| Control | Mechanism |
|---------|-----------|
| Authority check | Signer validation |
| Fee limit | `require!(fee_bp <= 1000)` |
| Singular config | Singleton PDA (seeds = `[b"config"]`) |
| Replay prevention | Solana nonce |

**Risk Level:** LOW — Called once, heavily constrained

---

### `send_payment`
| Control | Mechanism |
|---------|-----------|
| Sender validation | `has_one = sender` + signer check |
| Amount validation | `require!(amount > 0)` |
| Recipient validation | Account ownership check |
| Token validation | Mint match on 3 levels |
| Balance check | Account balance >= amount |
| Atomicity | CPI state consistency |
| Pause check | `require!(!config.pause_flag)` |
| Duplicate prevention | Unique PDA per reference_id |

**Risk Level:** MEDIUM (Core critical path — requires audit)

---

### `pause_program` / `unpause_program`
| Control | Mechanism |
|---------|-----------|
| Authority check | `has_one = authority` + signer |
| Config singleton | Canonical PDA |
| State toggle | Boolean flag |

**Risk Level:** LOW — Simple toggle

---

### `cancel_payment`
| Control | Mechanism |
|---------|-----------|
| Sender-only | `has_one = sender` + signer |
| Status check | `require!(status == Pending)` |
| Immutability | Cannot modify amount/recipient |

**Risk Level:** LOW — Minimal in MVP (payments complete immediately)

---

## Code Quality Practices

### Applied
✅ Checked arithmetic via Anchor  
✅ Explicit error handling with custom error codes  
✅ Clear account validation logic  
✅ Security comments on critical sections  
✅ Canonical PDA usage  
✅ Token-2022 interface compatibility  
✅ No unsafe Rust  
✅ Explicit signer checks  
✅ Immutable record design  

### Not Yet Applied
❌ Formal verification (arithmetic properties)  
❌ Fuzz testing (edge cases)  
❌ Professional audit  
❌ Automated correctness proofs  

---

## Audit Checklist (Pre-Mainnet)

### Critical
- [ ] **Professional Security Audit** by established firm (e.g., Halborn, Certora, Trail of Bits)
- [ ] Formal verification of token transfer logic
- [ ] Comprehensive fuzz testing
- [ ] Attack surface analysis against OWASP Top 10 for smart contracts
- [ ] Review of all error paths and state transitions

### High Priority
- [ ] Gas optimization review (if applicable)
- [ ] Consistency of bump calculations
- [ ] All CPI interactions verified
- [ ] Event emission correctness
- [ ] Access control completeness

### Medium Priority
- [ ] Code quality review
- [ ] Documentation accuracy
- [ ] Test coverage (target: >90%)
- [ ] Deployment checklist

### Low Priority
- [ ] Comment clarity
- [ ] Variable naming consistency
- [ ] Log message completeness

---

## Known Limitations

### MVP Design
1. **No Escrow**: Payments settle immediately (irreversible)
   - **Impact:** User error (wrong recipient) cannot be undone
   - **Future:** Multi-sig wallet + social recovery

2. **No Recipient Account Creation**: Recipient ATA must pre-exist
   - **Impact:** Extra friction for new recipients
   - **Future:** Create-and-transfer with fee

3. **Fee Logic Prepared but Unused**: Fee calculation is implemented but disabled (0%)
   - **Impact:** No revenue in MVP
   - **Future:** Enable when usage justifies it

4. **Single Token Support**: USDC only initially
   - **Impact:** No multi-currency support
   - **Future:** Token allowlist in config

---

## Deployment Safety

### Testnet (Before Mainnet)
1. Deploy to devnet
2. Run full test suite
3. Deploy to testnet
4. Conduct manual testing with real wallets
5. Monitor for 1+ week

### Mainnet
1. Only after:
   - ✅ Professional audit completed
   - ✅ All findings remediated
   - ✅ Testnet validation complete
   - ✅ Community review period (7+ days)

2. Upgrade path:
   - Non-upgradeable on mainnet (immutable bytecode)
   - Any fixes require new program deployment

---

## Incident Response

### Emergency Pause
```bash
# Authority can pause program immediately
solana tx --keypair authority.json \
  --program-id <PROGRAM_ID> \
  pause_program

# Existing payments remain valid
# New payments rejected
```

### Recovery
1. Investigate incident
2. Post-mortem analysis
3. Fix and redeploy to new program address
4. Migrate user contracts (if applicable)

---

## Security Contact

For security vulnerabilities, contact:
- **Email:** ammad@technograte.com.au
- **GitHub:** [@engr-dr-ammad/remivoya](https://github.com/engr-dr-ammad/remivoya)

**Please do not disclose vulnerabilities publicly.** We follow responsible disclosure practices.

---

## References

### Solana Security
- [Solana Program Security Best Practices](https://github.com/coral-xyz/solana-program-library/blob/master/SECURITY.md)
- [Anchor Security](https://docs.anchor-lang.com/security-checks)
- [Common Smart Contract Vulnerabilities](https://github.com/dmuhs/solana-security-audit-db)

### Standards & Frameworks
- [OWASP Smart Contract Top 10](https://owasp.org/www-project-smart-contract-top-10/)
- [CWE: Common Weakness Enumeration](https://cwe.mitre.org/)

### Tools
- [Anchor Linter](https://github.com/coral-xyz/anchor/tree/master/cli/src/lib.rs)
- [Cargo Clippy](https://github.com/rust-lang/rust-clippy)
- [Semgrep](https://semgrep.dev/) for static analysis

---

**Status:** This document will be updated after professional audit.
