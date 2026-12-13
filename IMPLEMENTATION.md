# Remivoya Implementation Guide

**Author:** Ammad Aslam  
**Status:** MVP Complete (Phase 1 & 2)  
**Last Updated:** 2026-12-13

## Overview

This document outlines the current implementation status and next steps for integrating the Anchor smart contract with the Next.js frontend.

---

## ✅ Phase 1 & 2: Complete

### Smart Contract (`programs/remittance/`)
- ✅ Core instructions implemented with security best practices
- ✅ State structures defined (Payment, ProgramConfig)
- ✅ Comprehensive error handling (16 custom error codes)
- ✅ Event emission for indexing
- ✅ Emergency pause mechanism
- ✅ Thorough inline security comments

### TypeScript Client SDK (`client/`)
- ✅ PDA derivation helpers
- ✅ Solana Pay URL generation
- ✅ Amount parsing/formatting utilities
- ✅ Type definitions for state

### Next.js Frontend (`frontend/`)
- ✅ Responsive UI with Tailwind CSS
- ✅ Wallet integration (Phantom, Solflare)
- ✅ Send payment form
- ✅ Request payment (Solana Pay)
- ✅ Dashboard with transaction history
- ✅ Error handling and validation

### Documentation
- ✅ README.md (architecture, setup, roadmap)
- ✅ SECURITY.md (threat model, audit checklist)
- ✅ Comprehensive inline security comments
- ✅ Frontend README with deployment guide

### Testing
- ✅ Test file structure created (`tests/remittance.ts`)
- ✅ Happy path, error cases, pause behavior

---

## 🚀 Phase 3: Integration (Next Steps)

### Step 1: Build & Deploy Smart Contract

```bash
cd /home/user/remivoya

# Build the program
anchor build

# Start local validator (new terminal)
solana-test-validator

# Deploy to local validator
anchor deploy --provider.cluster localnet

# Note the program ID output
# Update NEXT_PUBLIC_REMITTANCE_PROGRAM_ID in frontend/.env.local
```

### Step 2: Generate IDL

Anchor automatically generates the IDL (Interface Description Language). It's located at:
```
target/idl/remittance.json
```

Copy it to the frontend:
```bash
mkdir -p frontend/src/idl
cp target/idl/remittance.json frontend/src/idl/remittance.json
```

### Step 3: Create Program Hook

Create `frontend/src/hooks/useRemittanceProgram.ts`:

```typescript
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { Program, AnchorProvider } from '@coral-xyz/anchor';
import { Remittance } from '@remivoya/client';
import RemittanceIDL from '../idl/remittance.json';

export function useRemittanceProgram() {
  const { connection } = useConnection();
  const wallet = useWallet();

  if (!wallet.publicKey) return null;

  const provider = new AnchorProvider(connection, wallet as any, {});
  const program = new Program(RemittanceIDL as any, provider);

  return program;
}
```

### Step 4: Connect Send Payment Form

Update `frontend/src/pages/send.tsx`:

```typescript
import { useRemittanceProgram } from '@/hooks/useRemittanceProgram';

export default function Send() {
  const program = useRemittanceProgram();
  const { connection } = useConnection();
  const { publicKey, signTransaction } = useWallet();

  const handleSubmit = async (e: React.FormEvent) => {
    // ... validation ...
    
    try {
      const [paymentPda] = await PublicKey.findProgramAddress(
        [
          Buffer.from("payment"),
          publicKey!.toBuffer(),
          Buffer.from(referenceId),
        ],
        program.programId
      );

      const tx = await program.methods
        .sendPayment(
          new BN(parseFloat(amount) * 1_000_000), // Convert to lamports
          referenceId,
          new PublicKey(recipient)
        )
        .accounts({
          payment: paymentPda,
          senderAta: getAssociatedTokenAddressSync(USDC_MINT, publicKey!),
          recipientAta: getAssociatedTokenAddressSync(new PublicKey(recipient), new PublicKey(recipient)),
          tokenMint: USDC_MINT,
          sender: publicKey,
          config: configPda,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      setSuccess(`Payment sent! Tx: ${tx}`);
    } catch (err) {
      setError(err.message);
    }
  };
}
```

### Step 5: Set Up Event Indexing

For the dashboard to work, you need to index `PaymentSent` events. Options:

**Option A: Off-Chain Indexer (Recommended for MVP)**
```bash
npm install -g geyser-grpc-plugin
# Or use Helius API (devnet/testnet support)
```

**Option B: GraphQL Indexer**
```bash
npm install @graphprotocol/graph-cli
# Set up Graph Protocol subgraph
```

**Option C: Simple REST API**
```typescript
// Simple Node.js indexer
import { Connection, PublicKey } from '@solana/web3.js';

async function indexPayments(signer: PublicKey) {
  const connection = new Connection(process.env.RPC_URL);
  
  const signatures = await connection.getSignaturesForAddress(
    signer,
    { limit: 100 }
  );

  for (const sig of signatures) {
    const tx = await connection.getTransaction(sig.signature);
    // Parse tx.meta.logs for PaymentSent events
  }
}
```

### Step 6: Connect Dashboard

Update `frontend/src/pages/dashboard.tsx`:

```typescript
useEffect(() => {
  if (connected && publicKey) {
    fetchTransactions();
  }
}, [connected, publicKey]);

async function fetchTransactions() {
  try {
    const response = await fetch(`/api/transactions?address=${publicKey}`);
    const transactions = await response.json();
    setTransactions(transactions);
  } catch (error) {
    console.error('Failed to fetch transactions:', error);
  }
}
```

### Step 7: Create Backend API (Optional)

For production, create a simple Node.js API:

```bash
mkdir backend
cd backend
npm init -y
npm install express @solana/web3.js dotenv
```

`backend/src/api/transactions.ts`:
```typescript
import express from 'express';
import { PublicKey } from '@solana/web3.js';

export const transactionsRouter = express.Router();

transactionsRouter.get('/transactions', async (req, res) => {
  const { address } = req.query;
  
  if (!address || typeof address !== 'string') {
    return res.status(400).json({ error: 'Invalid address' });
  }

  try {
    // Query indexed transactions
    const transactions = await db.query(
      'SELECT * FROM payments WHERE sender = ? ORDER BY created_at DESC',
      [address]
    );
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

---

## 🧪 Testing Checklist

### Local Devnet Testing

```bash
cd /home/user/remivoya

# Terminal 1: Start validator
solana-test-validator --reset

# Terminal 2: Fund a keypair
solana airdrop 10

# Terminal 3: Configure CLI
solana config set --url http://localhost:8899

# Terminal 4: Run tests
anchor test

# Terminal 5: Run frontend
cd frontend
yarn dev
```

### Manual Testing Steps

1. **Send Payment**
   - [ ] Connect wallet
   - [ ] Enter recipient (paste valid address)
   - [ ] Enter amount (0.01 USDC)
   - [ ] Enter reference ID (invoice-123)
   - [ ] Sign transaction
   - [ ] Verify funds transferred
   - [ ] Check dashboard history

2. **Request Payment**
   - [ ] Enter amount and reference
   - [ ] Generate QR code
   - [ ] Copy Solana Pay link
   - [ ] Download QR as image
   - [ ] Scan QR with Solana Pay wallet

3. **Dashboard**
   - [ ] View transaction history
   - [ ] Filter by status
   - [ ] Click Solscan link (verify tx)
   - [ ] Export CSV

4. **Error Cases**
   - [ ] Send with zero amount → error
   - [ ] Send to self → error
   - [ ] Insufficient balance → error
   - [ ] Invalid recipient address → error
   - [ ] Paused program → error

5. **Security**
   - [ ] Never reveals private key
   - [ ] Transaction confirmation required
   - [ ] Recipient immutable
   - [ ] Amount immutable

---

## 📋 Deployment Checklist

### Before Testnet

- [ ] All local tests passing
- [ ] Manual testing complete
- [ ] Error handling robust
- [ ] No console errors/warnings
- [ ] TypeScript strict mode passing
- [ ] Wallet integration tested

### Before Mainnet

- [ ] Professional security audit completed
- [ ] All audit findings remediated
- [ ] Testnet validation (1+ week)
- [ ] Community review period (7+ days)
- [ ] Upgrade/pause mechanism tested
- [ ] Monitoring & alerting set up

---

## 🔧 Troubleshooting Integration

### "Program not found"
```bash
# Redeploy program
anchor deploy --provider.cluster devnet

# Update env var with new program ID
echo "NEXT_PUBLIC_REMITTANCE_PROGRAM_ID=<NEW_ID>" >> frontend/.env.local
```

### "Account not found"
```bash
# Ensure ATA exists for recipient
spl-token create-account <MINT_ADDRESS> <RECIPIENT_ADDRESS>
```

### "Insufficient lamports"
```bash
# More SOL needed for transaction fees
solana airdrop 2
```

### "Transaction failed"
1. Check program logs: `solana logs --address <PROGRAM_ID>`
2. Verify account validation in instruction
3. Check signer authorization

---

## 📚 Reference Implementation

### Minimal Working Example

**Frontend Component (src/pages/send.tsx):**
```typescript
const handleSend = async () => {
  const program = useRemittanceProgram();
  
  const tx = await program.methods
    .sendPayment(
      new BN(100_000_000), // 100 USDC
      "invoice-123",
      new PublicKey(recipient)
    )
    .accounts({ /* ... */ })
    .rpc();
};
```

**Smart Contract Call Stack:**
1. `send_payment` instruction invoked
2. Validation: recipient, amount, token mint
3. Create Payment PDA
4. CPI: `transfer_checked`
5. Update Payment status → Completed
6. Emit `PaymentSent` event

---

## 🚨 Known Limitations (MVP)

1. **No Escrow**: Payments are irreversible
2. **No Multi-Token**: USDC only
3. **No Fiat Ramps**: Crypto-to-crypto only
4. **No Subscriptions**: One-off payments only
5. **No Off-Chain Indexing**: Dashboard uses mock data

**All planned for Phase 4+**

---

## 📞 Support

For issues during integration:
1. Check [SECURITY.md](./SECURITY.md) for threat model
2. Review [README.md](./README.md) for architecture
3. Check inline code comments for security decisions
4. See `tests/remittance.ts` for usage examples

---

## 📈 Next Phases

### Phase 4: Enhancements
- [ ] Escrow with time-locks
- [ ] Payment splitting
- [ ] Subscription support
- [ ] Multi-token support

### Phase 5: Operations
- [ ] KYC/AML integration
- [ ] Sanctions list checking
- [ ] Reporting tools
- [ ] Fiat on/off-ramps

### Phase 6: Scaling
- [ ] Mobile app (React Native)
- [ ] Multi-chain support
- [ ] Payment channels
- [ ] Governance DAO

---

**Ready to integrate?** Start with **Step 1: Build & Deploy** above.

Questions? Check the [GitHub repo](https://github.com/engr-dr-ammad/Remivoya) or reach out to ammad@technograte.com.au
