import React from 'react';
import Link from 'next/link';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import Navigation from './Navigation';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="container flex items-center justify-between py-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">R</span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Remivoya</h1>
              <p className="text-xs text-gray-500">Non-Custodial Remittance</p>
            </div>
          </Link>

          <Navigation />

          <div className="ml-auto">
            <WalletMultiButton />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container flex-1 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-300 mt-12">
        <div className="container py-8 border-t border-gray-700">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            <div>
              <h3 className="text-white font-bold mb-4">Remivoya</h3>
              <p className="text-sm">
                Non-custodial global remittance platform built on Solana.
              </p>
            </div>
            <div>
              <h3 className="text-white font-bold mb-4">Resources</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white transition">Docs</a></li>
                <li><a href="#" className="hover:text-white transition">GitHub</a></li>
                <li><a href="#" className="hover:text-white transition">Security</a></li>
              </ul>
            </div>
            <div>
              <h3 className="text-white font-bold mb-4">Network</h3>
              <p className="text-sm">
                Solana {process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet'}
              </p>
            </div>
          </div>
          <div className="text-center text-xs text-gray-500 py-4 border-t border-gray-700">
            <p>Author: Ammad Aslam | © 2026 Remivoya. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
