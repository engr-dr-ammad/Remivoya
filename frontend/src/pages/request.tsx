import React, { useState, useMemo } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import QRCode from 'qrcode.react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';

export default function Request() {
  const { connected, publicKey } = useWallet();
  const { setVisible } = useWalletModal();

  const [amount, setAmount] = useState('');
  const [referenceId, setReferenceId] = useState('');
  const [description, setDescription] = useState('');
  const [copied, setCopied] = useState(false);

  // Generate Solana Pay URL
  const solanaPayUrl = useMemo(() => {
    if (!publicKey || !amount || !referenceId) return '';

    const baseUrl = `solana:${publicKey.toBase58()}`;
    const params = new URLSearchParams({
      amount: (parseFloat(amount) || 0).toString(),
      reference: referenceId,
      label: 'Remivoya',
      message: description || 'Remivoya Payment Request',
    });

    return `${baseUrl}?${params.toString()}`;
  }, [publicKey, amount, referenceId, description]);

  const qrCodeValue = useMemo(() => {
    return solanaPayUrl;
  }, [solanaPayUrl]);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(solanaPayUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadQR = () => {
    const canvas = document.querySelector('canvas');
    if (canvas) {
      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = url;
      link.download = `payment-request-${referenceId}.png`;
      link.click();
    }
  };

  if (!connected) {
    return (
      <div className="max-w-md mx-auto text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Request Payment</h1>
        <div className="card">
          <p className="text-gray-600 mb-6">Connect your wallet to request payments</p>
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
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Request Payment</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Form */}
        <div className="card space-y-6">
          <h2 className="text-xl font-bold text-gray-900">Payment Details</h2>

          {/* Your Address */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Your Address
            </label>
            <div className="p-3 bg-gray-100 rounded-lg text-sm font-mono text-gray-600 break-all">
              {publicKey?.toBase58()}
            </div>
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
                onChange={(e) => setAmount(e.target.value)}
                min="0"
                step="0.01"
                className="input-field"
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
              placeholder="e.g., invoice-12345"
              value={referenceId}
              onChange={(e) => setReferenceId(e.target.value)}
              className="input-field"
            />
            <p className="text-xs text-gray-500 mt-1">Unique identifier for this request</p>
          </div>

          {/* Description (Optional) */}
          <div>
            <label htmlFor="description" className="block text-sm font-semibold text-gray-700 mb-2">
              Description (Optional)
            </label>
            <textarea
              id="description"
              placeholder="What is this payment for?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="input-field"
            />
          </div>

          {/* Copy Link Button */}
          {solanaPayUrl && (
            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
              <p className="text-xs text-blue-900 mb-3">Share this link or QR code</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={solanaPayUrl}
                  readOnly
                  className="input-field text-xs flex-1"
                />
                <button
                  onClick={copyToClipboard}
                  className="btn btn-primary px-4"
                >
                  {copied ? '✓ Copied' : 'Copy'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* QR Code */}
        {solanaPayUrl && (
          <div className="card flex flex-col items-center justify-center space-y-6">
            <h2 className="text-xl font-bold text-gray-900">QR Code</h2>

            <div className="bg-white p-4 rounded-lg shadow-sm">
              <QRCode
                value={qrCodeValue}
                size={256}
                level="H"
                includeMargin
              />
            </div>

            {amount && referenceId && (
              <div className="w-full bg-gray-50 rounded-lg p-4 text-center">
                <p className="text-xs text-gray-500 mb-2">Amount</p>
                <p className="text-2xl font-bold text-gray-900">{amount} USDC</p>
                <p className="text-xs text-gray-500 mt-2">Ref: {referenceId}</p>
              </div>
            )}

            <button
              onClick={downloadQR}
              className="btn btn-secondary w-full"
            >
              Download QR Code
            </button>

            <button
              onClick={() => {
                const url = `https://solana.com/solanium?uri=${encodeURIComponent(solanaPayUrl)}`;
                window.open(url, '_blank');
              }}
              className="btn btn-outline w-full"
            >
              Open in Solana Pay
            </button>
          </div>
        )}
      </div>

      {/* Info Box */}
      <div className="mt-8 bg-blue-50 rounded-lg p-6 border border-blue-200">
        <h3 className="font-bold text-blue-900 mb-3">📱 Solana Pay</h3>
        <p className="text-sm text-blue-800 mb-3">
          Share the QR code or link with the payer. They can scan or click to complete the payment.
        </p>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>✓ Works with any Solana wallet</li>
          <li>✓ No intermediary needed</li>
          <li>✓ Funds go directly to your address</li>
        </ul>
      </div>
    </div>
  );
}
