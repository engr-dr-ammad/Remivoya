import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  SYSVAR_CLOCK_PUBKEY,
  TransactionInstruction,
} from "@solana/web3.js";
import { Program, AnchorProvider, BN } from "@coral-xyz/anchor";
import { TOKEN_PROGRAM_ID } from "@solana/spl-token";

/**
 * Remivoya Client SDK
 * Non-custodial remittance platform on Solana
 */

export const REMITTANCE_PROGRAM_ID = new PublicKey(
  "RemNw6xVdBQhKNaKkdLR6xLjB4TbKMPVVrU7gP1FCMQ"
);

export const USDC_DEVNET = new PublicKey(
  "4zMMC9srt5Ri5X14GAgaeSW6G6LSuBoVPzuaHA5NeoK" // Devnet USDC
);

export const USDC_TESTNET = new PublicKey(
  "EPjFWdd5Au57zK84d8KZkSKVV287yZ9d307G2CCLn3U" // Testnet USDC
);

export const USDC_MAINNET = new PublicKey(
  "EPjFWdd5Au57zK84d8KZkSKVV287yZ9d307G2CCLn3U" // Mainnet USDC
);

/**
 * Configuration and helper types
 */
export interface PaymentConfig {
  amount: u64; // in smallest token units (lamports for SOL, etc)
  referenceId: string;
  recipientAddress: PublicKey;
  tokenMint: PublicKey;
}

export interface PaymentStatus {
  sender: PublicKey;
  recipient: PublicKey;
  amount: BN;
  tokenMint: PublicKey;
  referenceId: string;
  status: "Pending" | "Completed" | "Cancelled";
  createdAt: number;
  completedAt: number | null;
}

/**
 * Helper: Derive program config PDA
 */
export async function getProgramConfigPDA(): Promise<[PublicKey, number]> {
  return PublicKey.findProgramAddress([Buffer.from("config")], REMITTANCE_PROGRAM_ID);
}

/**
 * Helper: Derive payment PDA
 */
export async function getPaymentPDA(
  sender: PublicKey,
  referenceId: string
): Promise<[PublicKey, number]> {
  return PublicKey.findProgramAddress(
    [
      Buffer.from("payment"),
      sender.toBuffer(),
      Buffer.from(referenceId),
    ],
    REMITTANCE_PROGRAM_ID
  );
}

/**
 * Helper: Derive sender profile PDA (for future use)
 */
export async function getSenderProfilePDA(
  sender: PublicKey
): Promise<[PublicKey, number]> {
  return PublicKey.findProgramAddress(
    [Buffer.from("sender_profile"), sender.toBuffer()],
    REMITTANCE_PROGRAM_ID
  );
}

/**
 * Generate Solana Pay URL for payment request
 * Format: solana:<recipient>?amount=<amount>&reference=<referenceId>&label=Remivoya
 */
export function generateSolanaPayUrl(
  recipientAddress: PublicKey,
  amount: number,
  referenceId: string
): string {
  const baseUrl = `solana:${recipientAddress.toBase58()}`;
  const params = new URLSearchParams({
    amount: (amount / 1_000_000).toString(), // Convert from lamports to USDC
    reference: referenceId,
    label: "Remivoya",
  });
  return `${baseUrl}?${params.toString()}`;
}

/**
 * Generate QR code URL (using QR service)
 */
export function generateQrCodeUrl(solanaPayUrl: string): string {
  const encoded = encodeURIComponent(solanaPayUrl);
  return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encoded}`;
}

/**
 * Utility: Format amount with decimals
 */
export function formatAmount(amount: BN, decimals: number = 6): string {
  const divisor = Math.pow(10, decimals);
  const wholePart = amount.div(new BN(divisor));
  const fractionalPart = amount.mod(new BN(divisor));
  return `${wholePart}.${fractionalPart.toString().padStart(decimals, "0")}`;
}

/**
 * Utility: Parse amount from string to BN
 */
export function parseAmount(amount: string, decimals: number = 6): BN {
  const [wholePart, fractionalPart] = amount.split(".");
  const whole = new BN(wholePart || "0");
  const fractional = new BN((fractionalPart || "0").padEnd(decimals, "0"));
  const divisor = new BN(Math.pow(10, decimals));
  return whole.mul(divisor).add(fractional);
}

/**
 * Export types for external use
 */
export type { PaymentConfig, PaymentStatus };
