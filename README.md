# Remivoya: Non-Custodial Remittance Platform on Solana

🌍 **A decentralized alternative to Western Union built on Solana**

Send and receive stablecoins globally with zero custody risk, low fees, and fast settlement.

**Author:** Ammad Aslam  
**Status:** ✅ MVP Complete - Ready for Public dApp Deployment  
**Network:** Solana Testnet  
**Fee:** 0.001 SOL per transaction  
**Security:** End-to-End Encrypted (AES-256-GCM)

## 🚀 Vision

Create a platform where users can send and receive money (primarily USDC) globally in a non-custodial way, with maximum security, low fees, fast settlement, and strong resistance to common attack vectors. Users always control their private keys.

---

## 🌐 Deploy as Public dApp

**Remivoya is ready to deploy as a public decentralized application!**

### Quick Deploy (5-15 minutes):

1. **Smart Contract Deployment** (Local Machine)
   ```bash
   cd /path/to/Remivoya
   ./scripts/deploy-testnet.sh
   ```

2. **Frontend Hosting** (Vercel/Netlify)
   ```bash
   cd frontend
   vercel  # or netlify deploy --prod
   ```

3. **Share Public dApp URL**
   ```
   https://remivoya.vercel.app
   ```

👉 **Full deployment guide:** See [DAPP_DEPLOYMENT.md](./DAPP_DEPLOYMENT.md)

---

## 📋 Project Structure

```
remivoya/
├── programs/remittance/          # Anchor smart contract
│   ├── src/
│   │   ├── lib.rs                # Main program entry
│   │   ├── state.rs              # Account structures (Payment, ProgramConfig)
│   │   ├── errors.rs             # Custom error codes
│   │   ├── events.rs             # Event definitions
│   │   └── instructions/
│   │       ├── initialize_config.rs
│   │       ├── send_payment.rs   # Core transfer logic
│   │       ├── cancel_payment.rs
│   │       └── pause_program.rs
│   └── Cargo.toml
│
├── client/                        # TypeScript SDK
│   ├── src/
│   │   └── index.ts              # Client helpers & PDAs
│   └── package.json
│
├── frontend/                      # Next.js web UI
│   └── src/
│       ├── pages/
│       │   ├── send.tsx          # Send payment page
│       │   ├── request.tsx       # Request payment (Solana Pay)
│       │   └── dashboard.tsx     # Transaction history
│       └── components/
│
├── tests/                         # Integration tests
├── anchor.toml                    # Anchor configuration
└── README.md
```

## 🔐 Security Architecture

### MVP Security Model

#### On-Chain Guards
- **Strict Account Validation**: Every instruction validates signer ownership and PDA derivation
- **Canonical Bump Usage**: All PDAs use checked bumps from Anchor
- **Immutable Payment Records**: Recipient address and amount locked after creation
- **Checked Arithmetic**: Token-2022 interface with built-in amount verification
- **No Privilege Escalation**: Program can never seize user funds
- **Fee Isolation**: Fees collected in separate PDA (future use)

#### Attack Vectors Addressed
| Attack | Mitigation |
|--------|-----------|
| Account Confusion | PDA seeds include sender + reference_id |
| Unauthorized Transfer | Only sender can initiate; recipient verified |
| Reentrancy | CPIs use token_interface; no state reload issues |
| Overflow/Underflow | Anchor's checked math; explicit validation |
| Program Drain | No admin withdrawal function in MVP |
| Double Spend | Solana's slot commitment + immutable payment record |

#### Not Yet Addressed (Pre-Audit)
- Formal verification of arithmetic
- Comprehensive fuzz testing
- Professional security audit required before mainnet

## 🏗️ MVP Feature Set

### ✅ Included
1. **Non-Custodial Send**: Transfer USDC to any Solana address
2. **Payment References**: Unique ID per transaction for tracking
3. **Solana Pay Integration**: Generate payment requests + QR codes
4. **Payment Status Tracking**: Query on-chain payment state
5. **Dashboard**: Send/receive history
6. **Emergency Pause**: Authority-controlled circuit breaker

### ❌ Not in MVP
- Escrow / time-locks
- Payment splitting
- Subscriptions
- Multi-token support
- Fiat on/off-ramps
- KYC/AML

## 🛠️ Development Setup

### Prerequisites
```bash
# Install Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
rustup component add rustfmt clippy

# Install Solana CLI
sh -c "$(curl -sSfL https://release.solana.com/v1.18.0/install)"

# Install Anchor
cargo install --git https://github.com/coral-xyz/anchor --tag v0.30.1 anchor-cli --locked

# Install Node.js (v18+) and Yarn
# Then install dependencies:
yarn install
```

### Local Devnet Testing

```bash
# Terminal 1: Start local Solana validator
solana-test-validator

# Terminal 2: Configure Solana CLI for local validator
solana config set --url http://localhost:8899

# Terminal 3: Fund a keypair
solana airdrop 10

# Terminal 4: Build and deploy program
cd programs/remittance
anchor build

# Run tests
anchor test
```

## 📝 Smart Contract Details

### Instructions

#### `initialize_config`
Initialize global program state.
- **Authority**: Program deployer (one-time)
- **Params**: `fee_basis_points` (0-1000), `pause_flag` (bool)
- **Security**: Validates fee limits; canonical bump

#### `send_payment`
Transfer USDC from sender to recipient.
- **Signer**: Sender
- **Params**: `amount`, `reference_id`, `recipient_address`
- **Validations**:
  - Program not paused
  - Sender owns ATA
  - Recipient account exists
  - Token mint matches
  - Sufficient balance
- **Atomicity**: Creates Payment PDA → Transfers tokens → Marks Completed
- **Events**: Emits `PaymentSent` for indexing

#### `cancel_payment`
Cancel a pending payment (future escrow feature).
- **Signer**: Original sender
- **Validation**: Payment must be in Pending status
- **Note**: MVP completes payments immediately, so cancellation is minimal

#### `pause_program` / `unpause_program`
Emergency circuit breaker.
- **Authority**: Program authority only
- **Effect**: Blocks new payments; existing ones remain valid

### State Structures

```rust
// Global configuration
ProgramConfig {
  authority: Pubkey,
  fee_basis_points: u16,
  pause_flag: bool,
  bump: u8,
}

// Individual payment record (immutable recipient & amount)
Payment {
  sender: Pubkey,
  recipient_address: Pubkey,  // ← Immutable
  amount: u64,                 // ← Immutable
  token_mint: Pubkey,
  reference_id: String,
  status: PaymentStatus,       // Pending | Completed | Cancelled
  created_at: i64,
  completed_at: Option<i64>,
  bump: u8,
}
```

### Events

```rust
PaymentSent {
  sender, recipient, amount, token_mint, reference_id, timestamp
}

PaymentCancelled {
  sender, reference_id, amount, timestamp
}

ProgramPaused / ProgramUnpaused {
  authority, timestamp
}
```

## 🔗 Client SDK

### Quick Start

```typescript
import {
  generateSolanaPayUrl,
  generateQrCodeUrl,
  getPaymentPDA,
  parseAmount,
} from "@remivoya/client";
import { PublicKey } from "@solana/web3.js";

// Generate payment request URL
const recipientAddress = new PublicKey("...");
const amountUsdc = 100; // in USDC units
const referenceId = "order-12345";

const solanaPayUrl = generateSolanaPayUrl(
  recipientAddress,
  parseAmount(amountUsdc.toString()).toNumber(),
  referenceId
);

const qrCodeUrl = generateQrCodeUrl(solanaPayUrl);
console.log("QR Code:", qrCodeUrl);

// Look up payment
const [paymentPda] = await getPaymentPDA(senderPublicKey, referenceId);
```

## 🧪 Testing Strategy

### Unit Tests
- PDA derivation correctness
- Amount validation and overflow checks
- Fee calculation
- Status transitions

### Integration Tests
- Full send flow: ATA creation → Transfer → Completion
- Cancel flow: Pending payment → Cancellation
- Pause/unpause behavior
- Multiple payments from same sender

### Attack Scenarios
- Unauthorized signer attempting transfer
- Double-send with same reference_id
- Incorrect token mint
- Amount overflow attempts
- Paused program payment attempts
- Missing recipient account

**Run tests:**
```bash
anchor test
```

## 🚨 Known Limitations & Audit Requirements

### Before Mainnet Deployment
1. **Professional Security Audit**: Critical. Engage with established blockchain security firm.
2. **Formal Verification**: Verify arithmetic properties of token transfers
3. **Fuzz Testing**: Exhaustive testing of edge cases
4. **Upgrade Mechanism**: Decide on upgradeability (current: non-upgradeable)

### Design Tradeoffs
- **Immediate Settlement**: Payments complete instantly (no escrow in MVP). Reversal only via social recovery or multi-sig wallet.
- **No Recipient Verification**: Recipient account must pre-exist. Consider creating ATAs on-the-fly in future.
- **Fee Structure**: Currently 0%. Fee logic prepared for future.

## 📦 Deployment

### Devnet
```bash
anchor deploy --provider.cluster devnet
```

### Testnet (after audit)
```bash
anchor deploy --provider.cluster testnet
```

### Mainnet (after full audit + security review)
```bash
# Requires governance vote
anchor deploy --provider.cluster mainnet
```

## 🔮 Future Roadmap

### Phase 2: Enhanced Features
- [ ] Escrow with time-locks
- [ ] Payment splitting
- [ ] Subscription / recurring payments
- [ ] Multi-token support (USDT, DAI, etc.)
- [ ] On/off-ramp integration

### Phase 3: User Experience
- [ ] Mobile app (React Native)
- [ ] Transaction search & filtering
- [ ] CSV export
- [ ] Notification system

### Phase 4: Compliance (if needed)
- [ ] KYC/AML integration
- [ ] Sanctions list checking
- [ ] Reporting tools

## 📖 Complete Documentation

| Guide | Purpose |
|-------|---------|
| [DAPP_DEPLOYMENT.md](./DAPP_DEPLOYMENT.md) | 🌐 Deploy as public dApp to Vercel/Netlify |
| [ENCRYPTION_SECURITY.md](./ENCRYPTION_SECURITY.md) | 🔐 End-to-end encryption architecture |
| [SECURITY.md](./SECURITY.md) | 🛡️ Threat model & security audit checklist |
| [TESTNET_DEPLOYMENT.md](./TESTNET_DEPLOYMENT.md) | 🚀 Deploy smart contract to testnet |
| [MAINNET_DEPLOYMENT.md](./MAINNET_DEPLOYMENT.md) | 🌍 Mainnet deployment (after audit) |
| [DEVELOPMENT.md](./DEVELOPMENT.md) | 💻 Local devnet setup & testing |
| [FEE_MODEL.md](./FEE_MODEL.md) | 💰 Platform economics (0.001 SOL/tx) |

## 📚 References

- [Anchor Documentation](https://www.anchor-lang.com/)
- [Solana Program Security](https://github.com/coral-xyz/spl-token/security/advisories)
- [Solana Pay](https://docs.solanapay.com/)
- [SPL Token-2022](https://github.com/solana-labs/solana-program-library/tree/master/token-2022)

## 🔗 Links

- **GitHub:** https://github.com/engr-dr-ammad/Remivoya
- **Program ID (Testnet):** `RemNw6xVdBQhKNaKkdLR6xLjB4TbKMPVVrU7gP1FCMQ`
- **Solscan Explorer:** https://solscan.io?cluster=testnet
- **Phantom Wallet:** https://phantom.app
- **Testnet SOL Faucet:** https://solfaucet.com

## 📄 License

MIT

---

**Last Updated:** 2026-12-14  
**Status:** ✅ MVP Complete - Ready for Public dApp Deployment  
**Security:** End-to-End Encrypted (Pre-Audit)  
**Author:** Ammad Aslam
