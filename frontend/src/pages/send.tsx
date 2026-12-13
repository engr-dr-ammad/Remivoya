import React, { useState } from 'react';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { PublicKey } from '@solana/web3.js';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';

export default function Send() {
  const { connected, publicKey } = useWallet();
  const { setVisible } = useWalletModal();
  const { connection } = useConnection();

  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [referenceId, setReferenceId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const validateRecipient = (address: string): boolean => {
    try {
      new PublicKey(address);
      return true;
    } catch {
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!connected || !publicKey) {
      setError('Please connect your wallet first');
      setVisible(true);
      return;
    }

    // Validation
    if (!recipient.trim()) {
      setError('Recipient address is required');
      return;
    }

    if (!validateRecipient(recipient)) {
      setError('Invalid recipient address');
      return;
    }

    if (recipient === publicKey.toBase58()) {
      setError('Cannot send to yourself');
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      setError('Amount must be greater than 0');
      return;
    }

    if (!referenceId.trim()) {
      setError('Reference ID is required');
      return;
    }

    setLoading(true);

    try {
      // TODO: Integrate with Remivoya program
      // This is a placeholder for the actual implementation

      console.log('Sending payment:', {
        sender: publicKey.toBase58(),
        recipient,
        amount: parseFloat(amount),
        referenceId,
      });

      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));

      setSuccess(
        `Payment of ${amount} USDC to ${recipient.slice(0, 8)}... sent successfully! Reference: ${referenceId}`
      );

      // Reset form
      setRecipient('');
      setAmount('');
      setReferenceId('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transaction failed');
    } finally {
      setLoading(false);
    }
  };

  if (!connected) {
    return (
      <div className="max-w-md mx-auto text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Send Payment</h1>
        <div className="card">
          <p className="text-gray-600 mb-6">Connect your wallet to send payments</p>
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
    <div className="max-w-md mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Send USDC Payment</h1>

      <form onSubmit={handleSubmit} className="card space-y-6">
        {/* Sender Info (Display Only) */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            From (Your Address)
          </label>
          <div className="p-3 bg-gray-100 rounded-lg text-sm font-mono text-gray-600 break-all">
            {publicKey?.toBase58()}
          </div>
        </div>

        {/* Recipient Address */}
        <div>
          <label htmlFor="recipient" className="block text-sm font-semibold text-gray-700 mb-2">
            Recipient Address *
          </label>
          <input
            id="recipient"
            type="text"
            placeholder="Enter recipient's Solana address"
            value={recipient}
            onChange={(e) => {
              setRecipient(e.target.value);
              setError(null);
            }}
            className="input-field"
            disabled={loading}
          />
          <p className="text-xs text-gray-500 mt-1">
            {recipient && validateRecipient(recipient)
              ? '✓ Valid address'
              : recipient
              ? '✗ Invalid address'
              : ''}
          </p>
        </div>

        {/* Amount */}
        <div>
          <label htmlFor="amount" className="block text-sm font-semibold text-gray-700 mb-2">
            Amount (USDC) *
          </label>
          <div className="relative">
            <input
              id="amount"
              type="number"
              placeholder="0.00"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setError(null);
              }}
              min="0"
              step="0.01"
              className="input-field"
              disabled={loading}
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 font-semibold">
              USDC
            </span>
          </div>
        </div>

        {/* Reference ID */}
        <div>
          <label htmlFor="referenceId" className="block text-sm font-semibold text-gray-700 mb-2">
            Reference ID *
          </label>
          <input
            id="referenceId"
            type="text"
            placeholder="e.g., invoice-12345 or order-001"
            value={referenceId}
            onChange={(e) => {
              setReferenceId(e.target.value);
              setError(null);
            }}
            className="input-field"
            disabled={loading}
          />
          <p className="text-xs text-gray-500 mt-1">Unique identifier for tracking</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <p className="text-sm text-green-700">{success}</p>
          </div>
        )}

        {/* Transaction Summary */}
        {recipient && amount && (
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <h3 className="text-sm font-semibold text-blue-900 mb-2">Transaction Summary</h3>
            <div className="space-y-1 text-sm text-blue-800">
              <div className="flex justify-between">
                <span>Amount:</span>
                <span className="font-semibold">{amount} USDC</span>
              </div>
              <div className="flex justify-between">
                <span>Fee:</span>
                <span className="font-semibold">0 USDC</span>
              </div>
              <div className="border-t border-blue-300 pt-1 mt-1 flex justify-between">
                <span>Total:</span>
                <span className="font-semibold">{parseFloat(amount) + 0} USDC</span>
              </div>
            </div>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || !connected}
          className="btn btn-primary w-full text-lg py-3"
        >
          {loading ? 'Processing...' : 'Send Payment'}
        </button>

        {/* Info Box */}
        <div className="bg-gray-50 rounded-lg p-4 text-xs text-gray-600">
          <p className="mb-2">
            <strong>⚠️ Important:</strong> Payments are <strong>irreversible</strong>. Double-check recipient
            address before sending.
          </p>
          <p>Your private key remains in your wallet. We never access your funds.</p>
        </div>
      </form>
    </div>
  );
}
