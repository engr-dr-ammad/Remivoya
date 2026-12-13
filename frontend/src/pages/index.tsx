import Link from 'next/link';
import { useWallet } from '@solana/wallet-adapter-react';

export default function Home() {
  const { connected } = useWallet();

  return (
    <div className="max-w-4xl mx-auto">
      {/* Hero Section */}
      <div className="text-center mb-16">
        <h1 className="text-5xl font-bold text-gray-900 mb-4">
          Global Remittance,{' '}
          <span className="bg-gradient-to-r from-blue-600 to-blue-700 bg-clip-text text-transparent">
            Non-Custodial
          </span>
        </h1>
        <p className="text-xl text-gray-600 mb-8">
          Send and receive USDC globally with zero custody risk, low fees, and fast settlement.
        </p>
        {connected ? (
          <div className="flex gap-4 justify-center">
            <Link href="/send" className="btn btn-primary text-lg px-8 py-3">
              Send Payment
            </Link>
            <Link href="/request" className="btn btn-secondary text-lg px-8 py-3">
              Request Payment
            </Link>
          </div>
        ) : (
          <p className="text-gray-600">Connect your wallet to get started</p>
        )}
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
        <FeatureCard
          icon="🔐"
          title="Non-Custodial"
          description="You always control your private keys. We never hold your funds."
        />
        <FeatureCard
          icon="⚡"
          title="Instant Settlement"
          description="Payments settle on-chain in seconds, not days."
        />
        <FeatureCard
          icon="💰"
          title="Low Fees"
          description="Minimal protocol fees. Direct peer-to-peer transfers."
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <FeatureCard
          icon="🌍"
          title="Global Access"
          description="Send to any Solana address worldwide, 24/7."
        />
        <FeatureCard
          icon="✓"
          title="Transparent"
          description="All transactions on-chain. Full auditability."
        />
        <FeatureCard
          icon="📱"
          title="Solana Pay Ready"
          description="Generate payment requests compatible with Solana Pay."
        />
      </div>

      {/* How It Works */}
      <div className="mt-16 bg-white rounded-lg shadow-md p-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <StepCard
            number={1}
            title="Connect Wallet"
            description="Link your Phantom or Solflare wallet"
          />
          <div className="hidden md:flex items-center justify-center">
            <div className="text-3xl text-blue-400">→</div>
          </div>
          <StepCard
            number={2}
            title="Enter Details"
            description="Recipient address and USDC amount"
          />
          <div className="hidden md:flex items-center justify-center">
            <div className="text-3xl text-blue-400">→</div>
          </div>
          <StepCard
            number={3}
            title="Send & Confirm"
            description="Sign transaction, funds arrive instantly"
          />
        </div>
      </div>

      {/* Security Notice */}
      <div className="mt-12 bg-blue-50 border border-blue-200 rounded-lg p-6">
        <p className="text-sm text-blue-900">
          <strong>Security Notice:</strong> Remivoya MVP is pre-audit. While built with security best practices,
          we recommend thorough testing on devnet/testnet before mainnet use. See our{' '}
          <a href="/security" className="text-blue-700 underline hover:text-blue-900">
            security documentation
          </a>{' '}
          for details.
        </p>
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: string; title: string; description: string }) {
  return (
    <div className="card text-center">
      <div className="text-4xl mb-4">{icon}</div>
      <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600 text-sm">{description}</p>
    </div>
  );
}

function StepCard({ number, title, description }: { number: number; title: string; description: string }) {
  return (
    <div className="text-center">
      <div className="w-12 h-12 bg-blue-600 text-white rounded-full flex items-center justify-center mx-auto mb-4 font-bold text-lg">
        {number}
      </div>
      <h3 className="font-bold text-gray-900 mb-2">{title}</h3>
      <p className="text-sm text-gray-600">{description}</p>
    </div>
  );
}
