import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Remittance } from "../target/types/remittance";
import {
  PublicKey,
  Keypair,
  SystemProgram,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import {
  createMint,
  createAccount,
  mintTo,
  TOKEN_PROGRAM_ID,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { expect } from "chai";

describe("remittance", () => {
  // Set up anchor environment
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.Remittance as Program<Remittance>;

  let configPda: PublicKey;
  let configBump: number;
  let usdcMint: PublicKey;
  let senderKeypair: Keypair;
  let recipientKeypair: Keypair;
  let senderUsdcAta: PublicKey;
  let recipientUsdcAta: PublicKey;

  before(async () => {
    // Fund accounts
    const fundTx = await provider.connection.requestAirdrop(
      provider.wallet.publicKey,
      10 * LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(fundTx);

    // Create test keypairs
    senderKeypair = Keypair.generate();
    recipientKeypair = Keypair.generate();

    // Fund sender and recipient
    const sendFundTx = await provider.connection.requestAirdrop(
      senderKeypair.publicKey,
      2 * LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(sendFundTx);

    const recipientFundTx = await provider.connection.requestAirdrop(
      recipientKeypair.publicKey,
      2 * LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(recipientFundTx);

    // Create USDC mint
    usdcMint = await createMint(
      provider.connection,
      provider.wallet as any,
      provider.wallet.publicKey,
      null,
      6 // 6 decimals for USDC
    );

    // Create token accounts
    senderUsdcAta = getAssociatedTokenAddressSync(usdcMint, senderKeypair.publicKey);
    recipientUsdcAta = getAssociatedTokenAddressSync(usdcMint, recipientKeypair.publicKey);

    // Create ATAs
    await createAccount(
      provider.connection,
      provider.wallet as any,
      usdcMint,
      senderKeypair.publicKey
    );

    await createAccount(
      provider.connection,
      provider.wallet as any,
      usdcMint,
      recipientKeypair.publicKey
    );

    // Mint USDC to sender (1000 USDC = 1_000_000_000 lamports)
    await mintTo(
      provider.connection,
      provider.wallet as any,
      usdcMint,
      senderUsdcAta,
      provider.wallet.publicKey,
      1_000_000_000
    );

    // Get config PDA
    [configPda, configBump] = PublicKey.findProgramAddressSync(
      [Buffer.from("config")],
      program.programId
    );
  });

  describe("initialize_config", () => {
    it("initializes program config successfully", async () => {
      const tx = await program.methods
        .initializeConfig(0, false) // fee_bp = 0, pause_flag = false
        .accounts({
          config: configPda,
          authority: provider.wallet.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      console.log("Initialize config tx:", tx);

      // Verify config was created
      const config = await program.account.programConfig.fetch(configPda);
      expect(config.authority.toString()).to.equal(
        provider.wallet.publicKey.toString()
      );
      expect(config.feeBasicsPoints).to.equal(0);
      expect(config.pauseFlag).to.equal(false);
    });
  });

  describe("send_payment", () => {
    it("sends USDC payment successfully", async () => {
      const amount = new anchor.BN(100_000_000); // 100 USDC
      const referenceId = "test-ref-001";

      // Derive payment PDA
      const [paymentPda] = PublicKey.findProgramAddressSync(
        [
          Buffer.from("payment"),
          senderKeypair.publicKey.toBuffer(),
          Buffer.from(referenceId),
        ],
        program.programId
      );

      const tx = await program.methods
        .sendPayment(amount, referenceId, recipientKeypair.publicKey)
        .accounts({
          payment: paymentPda,
          senderAta: senderUsdcAta,
          recipientAta: recipientUsdcAta,
          tokenMint: usdcMint,
          sender: senderKeypair.publicKey,
          config: configPda,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .signers([senderKeypair])
        .rpc();

      console.log("Send payment tx:", tx);

      // Verify payment record was created
      const payment = await program.account.payment.fetch(paymentPda);
      expect(payment.sender.toString()).to.equal(senderKeypair.publicKey.toString());
      expect(payment.recipientAddress.toString()).to.equal(
        recipientKeypair.publicKey.toString()
      );
      expect(payment.amount.toNumber()).to.equal(amount.toNumber());
      expect(payment.status.completed).to.exist; // Check for Completed status

      // Verify recipient received funds
      const recipientAccountInfo = await provider.connection.getTokenAccountBalance(
        recipientUsdcAta
      );
      expect(recipientAccountInfo.value.amount).to.equal(amount.toString());
    });

    it("rejects payment with zero amount", async () => {
      const amount = new anchor.BN(0);
      const referenceId = "test-ref-zero";

      const [paymentPda] = PublicKey.findProgramAddressSync(
        [
          Buffer.from("payment"),
          senderKeypair.publicKey.toBuffer(),
          Buffer.from(referenceId),
        ],
        program.programId
      );

      try {
        await program.methods
          .sendPayment(amount, referenceId, recipientKeypair.publicKey)
          .accounts({
            payment: paymentPda,
            senderAta: senderUsdcAta,
            recipientAta: recipientUsdcAta,
            tokenMint: usdcMint,
            sender: senderKeypair.publicKey,
            config: configPda,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: SystemProgram.programId,
          })
          .signers([senderKeypair])
          .rpc();

        expect.fail("Should have thrown error for zero amount");
      } catch (error: any) {
        expect(error.error.errorCode.code).to.equal("InvalidAmount");
      }
    });

    it("rejects payment to self", async () => {
      const amount = new anchor.BN(50_000_000);
      const referenceId = "test-ref-self";

      const [paymentPda] = PublicKey.findProgramAddressSync(
        [
          Buffer.from("payment"),
          senderKeypair.publicKey.toBuffer(),
          Buffer.from(referenceId),
        ],
        program.programId
      );

      try {
        await program.methods
          .sendPayment(amount, referenceId, senderKeypair.publicKey) // Self as recipient
          .accounts({
            payment: paymentPda,
            senderAta: senderUsdcAta,
            recipientAta: senderUsdcAta, // Same as sender
            tokenMint: usdcMint,
            sender: senderKeypair.publicKey,
            config: configPda,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: SystemProgram.programId,
          })
          .signers([senderKeypair])
          .rpc();

        expect.fail("Should have thrown error for self-payment");
      } catch (error: any) {
        expect(error.error.errorCode.code).to.equal("InvalidRecipient");
      }
    });

    it("rejects payment with insufficient balance", async () => {
      const amount = new anchor.BN(2_000_000_000); // 2000 USDC (more than available)
      const referenceId = "test-ref-insufficient";

      const [paymentPda] = PublicKey.findProgramAddressSync(
        [
          Buffer.from("payment"),
          senderKeypair.publicKey.toBuffer(),
          Buffer.from(referenceId),
        ],
        program.programId
      );

      try {
        await program.methods
          .sendPayment(amount, referenceId, recipientKeypair.publicKey)
          .accounts({
            payment: paymentPda,
            senderAta: senderUsdcAta,
            recipientAta: recipientUsdcAta,
            tokenMint: usdcMint,
            sender: senderKeypair.publicKey,
            config: configPda,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: SystemProgram.programId,
          })
          .signers([senderKeypair])
          .rpc();

        expect.fail("Should have thrown error for insufficient balance");
      } catch (error: any) {
        expect(error.error.errorCode.code).to.equal("InsufficientBalance");
      }
    });
  });

  describe("pause_program", () => {
    it("authority can pause program", async () => {
      const tx = await program.methods
        .pauseProgram()
        .accounts({
          config: configPda,
          authority: provider.wallet.publicKey,
        })
        .rpc();

      console.log("Pause program tx:", tx);

      const config = await program.account.programConfig.fetch(configPda);
      expect(config.pauseFlag).to.equal(true);
    });

    it("rejects payments when paused", async () => {
      const amount = new anchor.BN(50_000_000);
      const referenceId = "test-ref-paused";

      const [paymentPda] = PublicKey.findProgramAddressSync(
        [
          Buffer.from("payment"),
          senderKeypair.publicKey.toBuffer(),
          Buffer.from(referenceId),
        ],
        program.programId
      );

      try {
        await program.methods
          .sendPayment(amount, referenceId, recipientKeypair.publicKey)
          .accounts({
            payment: paymentPda,
            senderAta: senderUsdcAta,
            recipientAta: recipientUsdcAta,
            tokenMint: usdcMint,
            sender: senderKeypair.publicKey,
            config: configPda,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: SystemProgram.programId,
          })
          .signers([senderKeypair])
          .rpc();

        expect.fail("Should have thrown error when paused");
      } catch (error: any) {
        expect(error.error.errorCode.code).to.equal("ProgramPaused");
      }
    });

    it("authority can unpause program", async () => {
      const tx = await program.methods
        .unpauseProgram()
        .accounts({
          config: configPda,
          authority: provider.wallet.publicKey,
        })
        .rpc();

      console.log("Unpause program tx:", tx);

      const config = await program.account.programConfig.fetch(configPda);
      expect(config.pauseFlag).to.equal(false);
    });
  });
});
