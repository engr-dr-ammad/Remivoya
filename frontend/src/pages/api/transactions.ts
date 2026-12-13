import type { NextApiRequest, NextApiResponse } from 'next';
import { Connection, PublicKey, ParsedInstruction } from '@solana/web3.js';

interface TransactionData {
  id: string;
  referenceId: string;
  sender: string;
  recipient: string;
  amount: string;
  timestamp: number;
  signature: string;
  status: 'completed' | 'pending' | 'failed';
}

/**
 * API route to fetch transactions for a given address
 * GET /api/transactions?address=<ADDRESS>&limit=100
 *
 * Returns array of transactions indexed from on-chain events
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<TransactionData[] | { error: string }>
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { address, limit = '50' } = req.query;

  if (!address || typeof address !== 'string') {
    return res.status(400).json({ error: 'Missing or invalid address parameter' });
  }

  try {
    const limitNum = Math.min(parseInt(limit as string) || 50, 100);
    const rpcUrl = process.env.NEXT_PUBLIC_SOLANA_NETWORK === 'localhost'
      ? 'http://localhost:8899'
      : `https://api.${process.env.NEXT_PUBLIC_SOLANA_NETWORK}.solana.com`;

    const connection = new Connection(rpcUrl, 'confirmed');

    // Parse address
    let parsedAddress: PublicKey;
    try {
      parsedAddress = new PublicKey(address);
    } catch {
      return res.status(400).json({ error: 'Invalid address format' });
    }

    // Fetch recent signatures for this address
    const signatures = await connection.getSignaturesForAddress(parsedAddress, {
      limit: limitNum,
    });

    const transactions: TransactionData[] = [];

    // Parse each transaction
    for (const sig of signatures) {
      try {
        const tx = await connection.getTransaction(sig.signature, {
          maxSupportedTransactionVersion: 0,
        });

        if (!tx) continue;

        // Look for Payment-related instructions in logs
        const logs = tx.meta?.logMessages || [];
        const hasPayment = logs.some(
          (log) =>
            log.includes('PaymentSent') ||
            log.includes('send_payment') ||
            log.includes('Payment')
        );

        if (hasPayment) {
          // Parse instruction data to extract reference ID
          // This is a simplified extraction - full parsing would require IDL
          const referenceIdMatch = logs.find((log) => log.includes('ref'));
          const referenceId = referenceIdMatch
            ? referenceIdMatch.substring(0, 50)
            : `tx-${sig.signature.substring(0, 8)}`;

          transactions.push({
            id: sig.signature,
            referenceId,
            sender: tx.transaction.message.getAccountKeys().get(0)?.toBase58() || address,
            recipient: tx.transaction.message.getAccountKeys().get(1)?.toBase58() || 'unknown',
            amount: '0.00', // Would need to parse instruction data
            timestamp: tx.blockTime || 0,
            signature: sig.signature,
            status: tx.meta?.err ? 'failed' : 'completed',
          });
        }
      } catch (error) {
        console.error(`Failed to parse transaction ${sig.signature}:`, error);
        continue;
      }
    }

    // Sort by timestamp descending
    transactions.sort((a, b) => b.timestamp - a.timestamp);

    // Add cache headers
    res.setHeader('Cache-Control', 'public, max-age=30');
    res.status(200).json(transactions);
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({
      error: `Failed to fetch transactions: ${error instanceof Error ? error.message : 'Unknown error'}`,
    });
  }
}
