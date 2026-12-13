# Local Development Setup Guide

**Author:** Ammad Aslam  
**Status:** Phase 3 Integration  
**Last Updated:** 2026-12-13

## Prerequisites

Before starting local development, ensure you have:

- **Rust 1.97+**: `rustup update`
- **Solana CLI 1.18+**: `sh -c "$(curl -sSfL https://release.solana.com/v1.18.0/install)"`
- **Anchor CLI 0.30.1**: `cargo install --git https://github.com/coral-xyz/anchor --tag v0.30.1 anchor-cli --locked`
- **Node.js 18+**: `node --version`
- **Yarn**: `npm install -g yarn`

## Quick Start (Local Devnet)

### Step 1: Terminal Setup

Open 4 terminals in `/home/user/remivoya`:

```bash
cd /home/user/remivoya
```

### Step 2: Terminal 1 - Start Local Validator

```bash
# Terminal 1: Start Solana test validator
solana-test-validator --reset

# Output should show:
# Listening on: 127.0.0.1:8899
# Version: 1.18.x
```

This creates a local Solana blockchain for testing.

### Step 3: Terminal 2 - Configure Solana CLI

```bash
# Terminal 2: Point Solana CLI to local validator
solana config set --url http://localhost:8899

# Verify configuration
solana config get

# Create a keypair if needed
solana-keygen new --outfile ~/.config/solana/id.json

# Fund your account
solana airdrop 10

# Check balance
solana balance
```

### Step 4: Terminal 3 - Build & Deploy Program

```bash
# Terminal 3: Build the program
cd programs/remittance
anchor build

# Output should show:
# Compiling remittance v0.1.0
# Finished release [optimized] target(s)

# Deploy to local validator
anchor deploy

# Note the Program ID output:
# Program ID: <PROGRAM_ID>
```

**Important:** Copy the Program ID. You'll need it for the frontend.

### Step 5: Terminal 4 - Run Tests

```bash
# Terminal 4: Run test suite
anchor test

# Should output:
# ✓ initialize_config
# ✓ send_payment
# ✓ cancel_payment
# ✓ pause_program
# ... (all tests passing)
```

---

## Frontend Configuration

### Step 1: Set Environment Variables

Create `frontend/.env.local`:

```bash
cd frontend
cp .env.example .env.local
```

Edit `frontend/.env.local`:

```bash
NEXT_PUBLIC_SOLANA_NETWORK=localhost
NEXT_PUBLIC_REMITTANCE_PROGRAM_ID=<PROGRAM_ID_FROM_DEPLOY>
NEXT_PUBLIC_USDC_MINT=4zMMC9srt5Ri5X14GAgaeSW6G6LSuBoVPzuaHA5NeoK
```

### Step 2: Set Up USDC on Local Validator

Create a USDC mint on your local validator:

```bash
# Create USDC mint
spl-token create-mint

# Note the mint address

# Create ATA for your wallet
spl-token create-account <USDC_MINT_ADDRESS>

# Mint USDC to your ATA (10,000 USDC)
spl-token mint <USDC_MINT_ADDRESS> 10000000000
```

Update `frontend/.env.local` with the USDC mint address.

### Step 3: Generate IDL

The IDL (Interface Description Language) is automatically generated during build:

```bash
# IDL is located at:
cat programs/remittance/target/idl/remittance.json

# Copy to frontend
mkdir -p frontend/src/idl
cp programs/remittance/target/idl/remittance.json frontend/src/idl/
```

### Step 4: Install Frontend Dependencies

```bash
cd frontend
yarn install
# or npm install
```

### Step 5: Start Frontend Dev Server

```bash
# Terminal 5: Start Next.js dev server
yarn dev

# Output should show:
# ready - started server on 0.0.0.0:3000, url: http://localhost:3000
```

Navigate to **http://localhost:3000** in your browser.

---

## Testing Workflow

### Manual Send Payment Test

1. Open `http://localhost:3000/send`
2. Click "Connect Wallet"
3. Select Phantom (or manually paste your public key)
4. Enter:
   - Recipient: (another valid Solana address)
   - Amount: 10 USDC
   - Reference ID: test-123
5. Click "Send Payment"
6. Approve transaction in wallet
7. Check transaction on Solscan (devnet)

### Verify on-chain

```bash
# Check payment record
solana account <PAYMENT_PDA_ADDRESS>

# View program logs
solana logs --address <PROGRAM_ID>

# Check transaction
solana tx <TRANSACTION_SIGNATURE>
```

---

## Common Issues

### "Wallet not found"

**Solution:** 
1. Install Phantom wallet: https://phantom.app
2. Create a new wallet (or import existing)
3. Switch to Devnet in Phantom settings
4. Reload page

### "Insufficient balance"

**Solution:**
```bash
solana airdrop 2
# or
solana airdrop 10
```

### "Program not found"

**Solution:**
1. Ensure validator is running (`solana-test-validator`)
2. Redeploy: `anchor deploy`
3. Update program ID in `.env.local`
4. Restart dev server: `yarn dev`

### "Account not found"

**Solution:**
Create ATA for USDC mint:
```bash
spl-token create-account <USDC_MINT_ADDRESS> <RECIPIENT_ADDRESS>
```

### "Network error"

**Solution:**
Check Solana config:
```bash
solana config get
# Should show: RPC URL: http://localhost:8899
```

---

## Development Workflow

### Edit Smart Contract

1. Make changes in `programs/remittance/src/`
2. Rebuild: `anchor build`
3. Redeploy: `anchor deploy`
4. Restart test server if needed

### Edit Frontend

1. Make changes in `frontend/src/`
2. Next.js hot-reloads automatically
3. Check browser console for errors

### Edit Tests

1. Update `tests/remittance.ts`
2. Run: `anchor test`
3. Fix any failures

---

## Production Builds

### Build Frontend for Production

```bash
cd frontend
yarn build
yarn start
```

Runs on http://localhost:3000

### Export Frontend for Static Hosting

```bash
cd frontend
yarn build
# Output in .next/ directory

# Deploy to Vercel:
vercel deploy --prod
```

---

## Debugging

### View Contract Logs

```bash
# Terminal: Show program output
solana logs --address <PROGRAM_ID>

# In another terminal, trigger transaction:
# Frontend: Send payment
```

### Inspect Account State

```bash
# View payment record
solana account <PAYMENT_PDA_ADDRESS> --output json

# View config
solana account <CONFIG_PDA_ADDRESS> --output json
```

### Check Transaction Details

```bash
solana tx <SIGNATURE> --output json
```

---

## Cleanup

### Reset Local Validator

```bash
# Stop validator (Ctrl+C in Terminal 1)
# Then restart:
solana-test-validator --reset
```

### Clear Program Cache

```bash
cd programs/remittance
cargo clean
anchor build
```

---

## Deployment Progression

```
Local Devnet (This Guide)
         ↓
  Solana Devnet
         ↓
  Solana Testnet (After Audit)
         ↓
  Solana Mainnet (After Full Audit + Review)
```

**Each stage requires:**
- ✅ All tests passing
- ✅ Manual testing complete
- ✅ Code review
- ✅ Security audit (for testnet/mainnet)

---

## Useful Commands

```bash
# Account information
solana account <ADDRESS>

# Check balance
solana balance <ADDRESS>

# View recent transactions
solana address

# Program deployment status
solana program show <PROGRAM_ID>

# View transaction
solana tx <SIGNATURE>

# Check active validators
solana cluster-version

# Monitor program logs
solana logs --address <PROGRAM_ID>
```

---

## Next Steps After Setup

1. **Run tests**: `anchor test` (all should pass)
2. **Send test payment**: Use frontend at http://localhost:3000/send
3. **View history**: Check dashboard at http://localhost:3000/dashboard
4. **Request payment**: Try Solana Pay at http://localhost:3000/request
5. **Inspect on-chain**: Use `solana` commands above

---

## Support

- **Anchor Docs**: https://docs.anchor-lang.com
- **Solana CLI Docs**: https://docs.solana.com/cli
- **Phantom Support**: https://support.phantom.app
- **GitHub Issues**: https://github.com/engr-dr-ammad/Remivoya/issues

---

**Ready to build?** Follow the Quick Start above. First run should take ~10 minutes.
