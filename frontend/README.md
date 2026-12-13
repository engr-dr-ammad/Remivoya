# Remivoya Frontend

Modern, responsive Next.js UI for the non-custodial Remivoya remittance platform.

## 🚀 Features

- **Send Payments**: Send USDC to any Solana address with unique reference tracking
- **Request Payments**: Generate Solana Pay QR codes and links for payment requests
- **Dashboard**: View transaction history with filtering and export
- **Wallet Integration**: Connect via Phantom, Solflare, or other Solana wallets
- **Responsive Design**: Works on mobile, tablet, and desktop
- **Real-time Updates**: Transaction status tracking

## 📋 Prerequisites

- Node.js 18+ 
- Yarn or npm
- A Solana wallet (Phantom, Solflare, etc.)

## 🛠️ Setup

### 1. Install Dependencies

```bash
cd frontend
yarn install
# or
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env.local` and update if needed:

```bash
cp .env.example .env.local
```

Default configuration points to Solana **devnet**. For testnet/mainnet, update:

```bash
NEXT_PUBLIC_SOLANA_NETWORK=testnet
# or mainnet-beta
```

### 3. Run Development Server

```bash
yarn dev
# or
npm run dev
```

Navigate to [http://localhost:3000](http://localhost:3000)

### 4. Build for Production

```bash
yarn build
yarn start
```

## 📁 Project Structure

```
frontend/
├── src/
│   ├── pages/
│   │   ├── index.tsx           # Home / Landing page
│   │   ├── send.tsx            # Send payment form
│   │   ├── request.tsx         # Request payment (Solana Pay)
│   │   ├── dashboard.tsx       # Transaction history
│   │   ├── _app.tsx            # App wrapper + wallet provider
│   │   └── 404.tsx             # Not found page
│   ├── components/
│   │   ├── Layout.tsx          # Main layout wrapper
│   │   └── Navigation.tsx      # Nav links
│   └── globals.css             # Global styles + Tailwind
├── public/                      # Static assets
├── next.config.js              # Next.js config
├── tailwind.config.js          # Tailwind config
└── tsconfig.json               # TypeScript config
```

## 🎨 Styling

Styled with **Tailwind CSS** + custom utilities:

- `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-outline`
- `.card` for content containers
- `.input-field` for form inputs
- `.badge`, `.badge-success`, `.badge-pending`, `.badge-error`

## 🔗 Integration Checklist

Before connecting to the smart contract:

- [ ] Deploy `programs/remittance` to devnet
- [ ] Update `NEXT_PUBLIC_REMITTANCE_PROGRAM_ID` in `.env.local`
- [ ] Generate IDL from Anchor program
- [ ] Copy IDL to `src/idl/` (create directory)
- [ ] Implement `useRemittanceProgram` hook
- [ ] Connect `Send` page to actual `send_payment` instruction
- [ ] Connect `Request` page to `PaymentRequest` indexing
- [ ] Fetch transaction history from blockchain events

## 📱 Wallet Integration

Uses `@solana/wallet-adapter-react`:

```tsx
import { useWallet } from '@solana/wallet-adapter-react';

function MyComponent() {
  const { connected, publicKey, sendTransaction } = useWallet();
  // ...
}
```

Supported wallets (configurable in `_app.tsx`):
- Phantom
- Solflare
- More can be added via `@solana/wallet-adapter-wallets`

## 🚀 Deployment

### Vercel (Recommended)

```bash
vercel
```

Environment variables in Vercel dashboard:
```
NEXT_PUBLIC_SOLANA_NETWORK=testnet
NEXT_PUBLIC_REMITTANCE_PROGRAM_ID=...
NEXT_PUBLIC_USDC_MINT=...
```

### Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN yarn install --frozen-lockfile
COPY . .
RUN yarn build
EXPOSE 3000
CMD ["yarn", "start"]
```

```bash
docker build -t remivoya-frontend .
docker run -p 3000:3000 remivoya-frontend
```

### Traditional Server

```bash
yarn build
yarn start
```

## 🔐 Security Notes

- Private keys never leave the user's wallet
- All sensitive operations signed on client-side
- No backend credentials stored in frontend
- Environment variables prefixed with `NEXT_PUBLIC_` are exposed (use only non-sensitive values)

## 🧪 Testing

```bash
yarn type-check
# Add Jest + React Testing Library for unit tests as needed
```

## 📚 Documentation

- [Next.js Docs](https://nextjs.org/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Solana Web3.js](https://solana-labs.github.io/solana-web3.js/)
- [Wallet Adapter](https://github.com/solana-labs/wallet-adapter)

## 🐛 Troubleshooting

### "Wallet not found"
- Install Phantom or Solflare browser extension
- Ensure wallet extension is enabled

### "Network error"
- Check RPC endpoint in `.env.local`
- Verify network configuration matches deployed program

### "Insufficient balance"
- Use `solana airdrop 10` on devnet
- Request testnet SOL from faucet

## 📝 Contributing

Contributions welcome! Please ensure:
- Code follows TypeScript strict mode
- Components are responsive
- Wallet interactions handle errors gracefully
- All user inputs are validated

---

**Author:** Ammad Aslam  
**Status:** MVP  
**Last Updated:** 2026-12-13
