# Testnet Deployment Guide

**Author:** Ammad Aslam  
**Status:** Pre-Testnet Deployment  
**Last Updated:** 2026-12-13  
**Network:** Solana Testnet (testnet-beta)

## ⚠️ Pre-Deployment Checklist

Before deploying to testnet, ensure:

- [ ] All local devnet tests passing (`anchor test`)
- [ ] Manual send/receive testing complete
- [ ] Dashboard working with transactions
- [ ] Error handling tested
- [ ] No console errors or warnings
- [ ] Code review complete
- [ ] Security.md review complete
- [ ] Ready for 1+ week of community testing

---

## 📋 Phase Breakdown

### Phase 1: Preparation (This Document)
- [ ] Review this guide
- [ ] Update program constants
- [ ] Configure testnet addresses
- [ ] Request testnet SOL

### Phase 2: Deployment
- [ ] Build program
- [ ] Deploy to testnet
- [ ] Verify on-chain
- [ ] Update frontend config

### Phase 3: Testing
- [ ] Manual end-to-end testing
- [ ] Error case validation
- [ ] Performance monitoring
- [ ] User feedback collection

### Phase 4: Audit Preparation
- [ ] Document all findings
- [ ] Security review
- [ ] Engage audit firm
- [ ] Address audit findings

---

## 🛠️ Testnet Setup

### Step 1: Get Testnet SOL

```bash
# Request testnet SOL (airdrop)
solana config set --url https://api.testnet.solana.com
solana airdrop 10

# Check balance
solana balance

# Output should show balance > 0
```

**Note:** Testnet SOL airdrops can be slow. If needed, use:
- https://solfaucet.com (manual request)
- https://faucet.solflare.com (Solflare faucet)

### Step 2: Create Program Keypair

```bash
# Generate keypair for program (save this!)
solana-keygen new --outfile ~/remivoya-program-keypair.json

# Note the public key
solana address -k ~/remivoya-program-keypair.json

# This is your PROGRAM_ID for testnet
```

### Step 3: Update Anchor Configuration

Edit `anchor.toml`:

```toml
[programs.testnet]
remittance = "YOUR_PROGRAM_ID_HERE"

[provider]
cluster = "Testnet"
wallet = "~/.config/solana/id.json"

[scripts]
test = "yarn run ts-mocha --timeout 1000000 tests/**/*.ts"
```

### Step 4: Build Release Version

```bash
cd /home/user/remivoya/programs/remittance

# Clean build
cargo clean

# Build optimized binary
cargo build-sbf --release

# Output: target/deploy/remittance.so
```

### Step 5: Deploy to Testnet

```bash
# Configure Solana CLI for testnet
solana config set --url https://api.testnet.solana.com

# Verify configuration
solana config get

# Deploy program
anchor deploy --provider.cluster testnet \
  --program-keypair ~/remivoya-program-keypair.json

# Wait for confirmation (~1-2 minutes)
# Output will show: "Program deployed to address: ..."
```

**Save the deployed program ID!** You'll need it for the frontend.

### Step 6: Create USDC Testnet Account

Testnet has a pre-deployed USDC token. Create an account for it:

```bash
# USDC testnet mint
export USDC_MINT="4zMMC9srt5Ri5X14GAgaeSW6G6LSuBoVPzuaHA5NeoK"

# Create ATA for yourself
spl-token create-account $USDC_MINT

# Mint USDC (if you have permission)
# or find testnet USDC faucet
```

---

## 🔧 Frontend Configuration

### Update Environment Variables

Create `frontend/.env.testnet`:

```bash
NEXT_PUBLIC_SOLANA_NETWORK=testnet
NEXT_PUBLIC_REMITTANCE_PROGRAM_ID=<YOUR_DEPLOYED_PROGRAM_ID>
NEXT_PUBLIC_USDC_MINT=4zMMC9srt5Ri5X14GAgaeSW6G6LSuBoVPzuaHA5NeoK
```

### Build Frontend for Testnet

```bash
cd frontend

# Install dependencies
yarn install

# Build with testnet config
NEXT_PUBLIC_SOLANA_NETWORK=testnet \
NEXT_PUBLIC_REMITTANCE_PROGRAM_ID=<PROGRAM_ID> \
NEXT_PUBLIC_USDC_MINT=4zMMC9srt5Ri5X14GAgaeSW6G6LSuBoVPzuaHA5NeoK \
yarn build

# Start production server
yarn start
```

---

## ✅ Testnet Validation

### Manual Testing Checklist

#### 1. Wallet Connection
- [ ] Connect Phantom wallet to testnet
- [ ] Wallet shows testnet SOL balance
- [ ] Can switch networks in Phantom

#### 2. Send Payment
- [ ] Navigate to `/send`
- [ ] Select recipient (use testnet address)
- [ ] Enter amount (0.01 USDC)
- [ ] Enter reference ID
- [ ] Click "Send Payment"
- [ ] Phantom prompts for signature
- [ ] Transaction succeeds
- [ ] Solscan link works (`solscan.io?cluster=testnet`)

#### 3. Payment History
- [ ] Navigate to `/dashboard`
- [ ] Transaction appears (5-30 seconds)
- [ ] Amount, recipient, status correct
- [ ] Can filter by status
- [ ] Download CSV works

#### 4. Payment Request
- [ ] Navigate to `/request`
- [ ] Enter amount and reference
- [ ] Generate QR code
- [ ] Download QR image
- [ ] Copy Solana Pay link
- [ ] Share link with another wallet

#### 5. Error Cases
- [ ] Zero amount → error message
- [ ] Invalid recipient → validation error
- [ ] Wrong token → error message
- [ ] Insufficient balance → specific error
- [ ] Send to self → rejected
- [ ] Program paused → error message

#### 6. Performance
- [ ] Page load: < 2 seconds
- [ ] Transaction: < 10 seconds
- [ ] Dashboard refresh: < 5 seconds
- [ ] No console errors

#### 7. Security
- [ ] Private key never exposed
- [ ] All tx signed with wallet
- [ ] Can't modify amount after creation
- [ ] Recipient address immutable

---

## 📊 Monitoring Setup

### View Program Logs

```bash
# Real-time logs from your program
solana logs \
  --address <PROGRAM_ID> \
  --url https://api.testnet.solana.com

# In another terminal, trigger transactions
# and watch logs appear
```

### Monitor Transactions

```bash
# View recent transactions
solana address  # Get your wallet address
solana transaction-history \
  <YOUR_ADDRESS> \
  --url https://api.testnet.solana.com

# View specific transaction
solana tx <SIGNATURE> \
  --url https://api.testnet.solana.com
```

### Track Program State

```bash
# View config PDA
solana account <CONFIG_PDA_ADDRESS> \
  --url https://api.testnet.solana.com \
  --output json

# View payment record
solana account <PAYMENT_PDA_ADDRESS> \
  --url https://api.testnet.solana.com \
  --output json
```

---

## 🔍 Verification

### Verify Program Deployment

```bash
# Check program is deployed
solana program show <PROGRAM_ID> \
  --url https://api.testnet.solana.com

# Output should show:
# Program ID: <PROGRAM_ID>
# Owner: BPFLoaderUpgradeab...
# ProgramData Address: <DATA_ADDRESS>
# Executable: Yes
```

### Check Program Size

```bash
# Program must be < 1 MB
ls -lh target/deploy/remittance.so

# Should be ~300-400 KB
```

### Verify Transactions

```bash
# View transaction on Solscan
# Format: https://solscan.io/tx/<SIGNATURE>?cluster=testnet

# Example:
# https://solscan.io/tx/abc123def456...?cluster=testnet
```

---

## 📈 Testing Duration

### Recommended Testnet Testing Period

**Minimum: 1 Week**

- **Days 1-2:** Initial deployment & basic testing
- **Days 3-5:** Extended manual testing & bug fixes
- **Days 6-7:** Stress testing & edge cases
- **Day 8+:** Community testing & feedback

**Before Mainnet: 2+ Weeks Minimum**

---

## 🚨 Troubleshooting Testnet

### "Program not found"

```bash
# Verify deployment
solana program show <PROGRAM_ID> --url https://api.testnet.solana.com

# If not found, redeploy:
anchor deploy --provider.cluster testnet \
  --program-keypair ~/remivoya-program-keypair.json
```

### "Insufficient lamports"

```bash
# Request more testnet SOL
solana airdrop 10 --url https://api.testnet.solana.com

# If airdrop fails, use faucet:
# https://solfaucet.com
```

### "Transaction timeout"

```bash
# Testnet can be slow. Retry transaction.
# If persistent, check RPC status:
# https://status.solana.com (check "Testnet" status)
```

### "Program panicked"

```bash
# View detailed error in logs
solana logs --address <PROGRAM_ID> \
  --url https://api.testnet.solana.com

# Check error codes in SECURITY.md
```

### "Account not found"

```bash
# Recipient must have USDC ATA
spl-token create-account \
  4zMMC9srt5Ri5X14GAgaeSW6G6LSuBoVPzuaHA5NeoK \
  <RECIPIENT_ADDRESS> \
  --url https://api.testnet.solana.com
```

---

## 📋 Deployment Checklist

### Pre-Deployment
- [ ] All local tests passing
- [ ] Code review complete
- [ ] Security audit considered
- [ ] Team notified
- [ ] Deployment window scheduled

### Deployment Day
- [ ] Get testnet SOL (airdrop)
- [ ] Build program (release mode)
- [ ] Deploy to testnet
- [ ] Update frontend config
- [ ] Deploy frontend
- [ ] Verify on-chain

### Post-Deployment
- [ ] Manual testing complete
- [ ] Monitoring set up
- [ ] Team notified of status
- [ ] Issues tracked
- [ ] Feedback collected

### Monitoring Period (1+ week)
- [ ] Check logs daily
- [ ] Monitor for errors
- [ ] Collect user feedback
- [ ] Document findings
- [ ] Plan improvements

---

## 🔐 Security Considerations

### During Testnet

✅ All security features active  
✅ No reduced validation  
✅ Same error handling as mainnet  
✅ Emergency pause tested  
⚠️ Not real user funds (testnet SOL only)  

### Before Mainnet

- [ ] Testnet testing complete (1+ week)
- [ ] Security audit completed
- [ ] All audit findings resolved
- [ ] Community review period
- [ ] Multi-sig or timelock governance
- [ ] Monitoring & alerting ready

---

## 📊 Success Criteria

### Testnet Success Means

✅ All transactions execute correctly  
✅ No panics or errors (except invalid inputs)  
✅ Performance acceptable (< 10 sec per tx)  
✅ Dashboard accurate  
✅ Error messages helpful  
✅ No security issues found  
✅ Community feedback positive  

---

## 📞 Communication

### Notify Teams

```plaintext
Remivoya is now deployed to Solana Testnet!

Program ID: <PROGRAM_ID>
Network: https://api.testnet.solana.com
Frontend: <TESTNET_URL>

Help test:
1. Connect Phantom to testnet
2. Request testnet SOL from faucet
3. Send a test payment
4. Check dashboard

Report issues to: ammad@technograte.com.au
```

---

## 🎓 Useful Commands Reference

```bash
# Configure for testnet
solana config set --url https://api.testnet.solana.com

# Check config
solana config get

# View balance
solana balance

# Request SOL
solana airdrop 10

# Deploy program
anchor deploy --provider.cluster testnet

# View logs
solana logs --address <PROGRAM_ID> \
  --url https://api.testnet.solana.com

# Check program
solana program show <PROGRAM_ID> \
  --url https://api.testnet.solana.com

# View transaction
solana tx <SIGNATURE> \
  --url https://api.testnet.solana.com
```

---

## 📚 External Resources

- [Solana Testnet Status](https://status.solana.com)
- [Solana Faucet](https://solfaucet.com)
- [Solscan Explorer](https://solscan.io?cluster=testnet)
- [Anchor Docs](https://docs.anchor-lang.com)
- [Solana Web3.js](https://github.com/solana-labs/solana-web3.js)

---

## 🎯 Next: After Testnet Success

Once testnet validation is complete:

1. **Document Findings** — What worked, what didn't
2. **Gather Feedback** — Community input
3. **Plan Improvements** — For Phase 4+
4. **Engage Audit Firm** — Professional security review
5. **Address Audit Findings** — Fix any issues
6. **Prepare Mainnet** — Final configuration
7. **Mainnet Launch** — After audit approval

---

**Ready to deploy?** Follow the steps above on your local machine. Good luck! 🚀
