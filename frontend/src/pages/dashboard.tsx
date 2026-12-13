import React, { useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';

interface Transaction {
  id: string;
  referenceId: string;
  sender: string;
  recipient: string;
  amount: string;
  timestamp: number;
  status: 'completed' | 'pending' | 'cancelled';
  signature: string;
}

export default function Dashboard() {
  const { connected, publicKey } = useWallet();
  const { setVisible } = useWalletModal();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'sent' | 'received'>('all');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (connected && publicKey) {
      loadTransactions();
    }
  }, [connected, publicKey]);

  const loadTransactions = async () => {
    if (!publicKey) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/transactions?address=${publicKey.toBase58()}&limit=100`
      );

      if (!response.ok) {
        throw new Error('Failed to fetch transactions');
      }

      const data: Transaction[] = await response.json();
      setTransactions(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load transactions');
      console.error('Error loading transactions:', err);
    } finally {
      setLoading(false);
    }
  };

  const getNetworkUrl = () => {
    const network = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
    return network === 'localhost' ? 'devnet' : network;
  };

  const getTxUrl = (signature: string) => {
    return `https://solscan.io/tx/${signature}?cluster=${getNetworkUrl()}`;
  };

  const getTotalSent = () => {
    return transactions
      .filter((tx) => tx.status === 'completed')
      .reduce((sum, tx) => sum + parseFloat(tx.amount || '0'), 0)
      .toFixed(2);
  };

  if (!connected) {
    return (
      <div className="max-w-md mx-auto text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Dashboard</h1>
        <div className="card">
          <p className="text-gray-600 mb-6">Connect your wallet to view your transaction history</p>
          <button
            onClick={() => setVisible(true)}
            className="btn btn-primary w-full"
          >
            Connect Wallet
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Dashboard</h1>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <SummaryCard
          title="Total Sent"
          value={`${getTotalSent()} USDC`}
          icon="📤"
        />
        <SummaryCard
          title="Total Received"
          value="0 USDC"
          icon="📥"
        />
        <SummaryCard
          title="Transactions"
          value={transactions.length}
          icon="📋"
        />
      </div>

      {/* Filters */}
      <div className="mb-6 flex gap-2">
        {(['all', 'sent', 'received'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filter === f
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Refresh Button */}
      <div className="mb-6">
        <button
          onClick={loadTransactions}
          disabled={loading}
          className="btn btn-secondary"
        >
          {loading ? 'Refreshing...' : '🔄 Refresh'}
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Transactions Table */}
      {loading ? (
        <div className="text-center py-12">
          <p className="text-gray-500">Loading transactions...</p>
        </div>
      ) : transactions.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-500 mb-4">No transactions yet</p>
          <a href="/send" className="text-blue-600 hover:text-blue-700 font-semibold">
            Send your first payment →
          </a>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Reference</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Recipient</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-gray-700">Amount</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Date</th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                      {tx.referenceId.length > 20 ? tx.referenceId.substring(0, 20) + '...' : tx.referenceId}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 font-mono">
                      {tx.recipient.slice(0, 8)}...{tx.recipient.slice(-4)}
                    </td>
                    <td className="px-6 py-4 text-sm text-right font-semibold text-gray-900">
                      {parseFloat(tx.amount).toFixed(2)} USDC
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`badge ${
                        tx.status === 'completed'
                          ? 'badge-success'
                          : tx.status === 'pending'
                          ? 'badge-pending'
                          : 'badge-error'
                      }`}>
                        {tx.status.charAt(0).toUpperCase() + tx.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(tx.timestamp * 1000).toLocaleDateString()}{' '}
                      {new Date(tx.timestamp * 1000).toLocaleTimeString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-center">
                      <a
                        href={getTxUrl(tx.signature)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-700 font-semibold"
                      >
                        View
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Export Section */}
      {transactions.length > 0 && (
        <div className="mt-8 bg-gray-50 rounded-lg p-6 text-center">
          <p className="text-gray-600 mb-4">Need to export your transactions?</p>
          <button
            onClick={() => {
              const csv = [
                ['Reference', 'Recipient', 'Amount', 'Status', 'Date', 'Signature'].join(','),
                ...transactions.map((tx) =>
                  [
                    tx.referenceId,
                    tx.recipient,
                    tx.amount,
                    tx.status,
                    new Date(tx.timestamp * 1000).toISOString(),
                    tx.signature,
                  ].join(',')
                ),
              ].join('\n');

              const blob = new Blob([csv], { type: 'text/csv' });
              const url = window.URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `remivoya-transactions-${new Date().toISOString().split('T')[0]}.csv`;
              a.click();
            }}
            className="btn btn-secondary"
          >
            📥 Download CSV
          </button>
        </div>
      )}

      {/* Info Box */}
      <div className="mt-8 bg-blue-50 rounded-lg p-6 border border-blue-200">
        <p className="text-sm text-blue-800">
          <strong>ℹ️ Dashboard Status:</strong> Transactions are indexed from on-chain events. It may take a few seconds
          for new transactions to appear. Click Refresh to check for updates.
        </p>
      </div>
    </div>
  );
}

function SummaryCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: string | number;
  icon: string;
}) {
  return (
    <div className="card">
      <div className="text-3xl mb-2">{icon}</div>
      <p className="text-sm text-gray-600 mb-1">{title}</p>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
    </div>
  );
}
