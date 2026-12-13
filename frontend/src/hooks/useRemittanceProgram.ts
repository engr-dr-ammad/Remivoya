import { useCallback } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { PublicKey, SystemProgram, SYSVAR_CLOCK_PUBKEY } from '@solana/web3.js';
import { Program, AnchorProvider, BN } from '@coral-xyz/anchor';
import { TOKEN_PROGRAM_ID, getAssociatedTokenAddressSync } from '@solana/spl-token';
import RemittanceIDL from '../idl/remittance.json';

const PROGRAM_ID = new PublicKey(process.env.NEXT_PUBLIC_REMITTANCE_PROGRAM_ID!);
const USDC_MINT = new PublicKey(process.env.NEXT_PUBLIC_USDC_MINT!);

export interface SendPaymentParams {
  recipientAddress: PublicKey;
  amount: BN;
  referenceId: string;
}

export interface SendPaymentResult {
  transactionSignature: string;
  paymentPda: PublicKey;
}

/**
 * Hook for interacting with the Remittance smart contract
 * Provides methods to send payments, cancel, pause/unpause
 */
export function useRemittanceProgram() {
  const { connection } = useConnection();
  const wallet = useWallet();

  if (!wallet.publicKey || !wallet.signTransaction) {
    return null;
  }

  // Create Anchor provider
  const provider = new AnchorProvider(connection, wallet as any, {
    commitment: 'confirmed',
  });

  // Create program instance
  const program = new Program(RemittanceIDL as any, PROGRAM_ID, provider);

  /**
   * Get or derive the config PDA
   */
  const getConfigPda = useCallback(async () => {
    return PublicKey.findProgramAddress([Buffer.from('config')], PROGRAM_ID);
  }, []);

  /**
   * Get or derive the payment PDA for a given reference ID
   */
  const getPaymentPda = useCallback(
    async (sender: PublicKey, referenceId: string) => {
      return PublicKey.findProgramAddress(
        [Buffer.from('payment'), sender.toBuffer(), Buffer.from(referenceId)],
        PROGRAM_ID
      );
    },
    []
  );

  /**
   * Send a payment - Core function
   * Returns transaction signature and payment PDA
   */
  const sendPayment = useCallback(
    async ({
      recipientAddress,
      amount,
      referenceId,
    }: SendPaymentParams): Promise<SendPaymentResult> => {
      try {
        if (!wallet.publicKey) {
          throw new Error('Wallet not connected');
        }

        // Derive PDAs
        const [paymentPda] = await getPaymentPda(wallet.publicKey, referenceId);
        const [configPda] = await getConfigPda();

        // Get token accounts
        const senderAta = getAssociatedTokenAddressSync(USDC_MINT, wallet.publicKey);
        const recipientAta = getAssociatedTokenAddressSync(USDC_MINT, recipientAddress);

        // Build and send transaction
        const tx = await program.methods
          .sendPayment(amount, referenceId, recipientAddress)
          .accounts({
            payment: paymentPda,
            senderAta,
            recipientAta,
            tokenMint: USDC_MINT,
            sender: wallet.publicKey,
            config: configPda,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: SystemProgram.programId,
          })
          .rpc();

        return {
          transactionSignature: tx,
          paymentPda,
        };
      } catch (error) {
        throw new Error(`Failed to send payment: ${error instanceof Error ? error.message : String(error)}`);
      }
    },
    [program, wallet.publicKey, getPaymentPda, getConfigPda]
  );

  /**
   * Cancel a payment (sender-only)
   */
  const cancelPayment = useCallback(
    async (referenceId: string): Promise<string> => {
      try {
        if (!wallet.publicKey) {
          throw new Error('Wallet not connected');
        }

        const [paymentPda] = await getPaymentPda(wallet.publicKey, referenceId);
        const senderAta = getAssociatedTokenAddressSync(USDC_MINT, wallet.publicKey);

        const tx = await program.methods
          .cancelPayment()
          .accounts({
            payment: paymentPda,
            senderAta,
            tokenMint: USDC_MINT,
            sender: wallet.publicKey,
            tokenProgram: TOKEN_PROGRAM_ID,
          })
          .rpc();

        return tx;
      } catch (error) {
        throw new Error(`Failed to cancel payment: ${error instanceof Error ? error.message : String(error)}`);
      }
    },
    [program, wallet.publicKey, getPaymentPda]
  );

  /**
   * Get payment status
   */
  const getPaymentStatus = useCallback(
    async (referenceId: string) => {
      try {
        if (!wallet.publicKey) {
          throw new Error('Wallet not connected');
        }

        const [paymentPda] = await getPaymentPda(wallet.publicKey, referenceId);
        const payment = await program.account.payment.fetch(paymentPda);

        return payment;
      } catch (error) {
        throw new Error(`Failed to fetch payment status: ${error instanceof Error ? error.message : String(error)}`);
      }
    },
    [program, wallet.publicKey, getPaymentPda]
  );

  /**
   * Get program config
   */
  const getConfig = useCallback(async () => {
    try {
      const [configPda] = await getConfigPda();
      const config = await program.account.programConfig.fetch(configPda);
      return config;
    } catch (error) {
      throw new Error(`Failed to fetch config: ${error instanceof Error ? error.message : String(error)}`);
    }
  }, [program, getConfigPda]);

  /**
   * Check if program is paused
   */
  const isPaused = useCallback(async (): Promise<boolean> => {
    try {
      const config = await getConfig();
      return config.pauseFlag;
    } catch (error) {
      console.error('Failed to check pause status:', error);
      return false;
    }
  }, [getConfig]);

  return {
    program,
    sendPayment,
    cancelPayment,
    getPaymentStatus,
    getConfig,
    isPaused,
    getPaymentPda,
    getConfigPda,
  };
}
