use anchor_lang::prelude::*;
use anchor_spl::token_interface;
use spl_token_2022::solana_program::clock;

use crate::errors::RemittanceError;
use crate::events::{PaymentSent};
use crate::state::{Payment, PaymentStatus, ProgramConfig};

pub fn send_payment(
    ctx: Context<SendPayment>,
    amount: u64,
    reference_id: String,
    recipient_address: Pubkey,
) -> Result<()> {
    // Security: Validate inputs
    require!(!reference_id.is_empty(), RemittanceError::InvalidReferenceId);
    require!(amount > 0, RemittanceError::InvalidAmount);
    require!(
        recipient_address != ctx.accounts.sender.key(),
        RemittanceError::InvalidRecipient
    );

    // Security: Check if program is paused
    require!(
        !ctx.accounts.config.pause_flag,
        RemittanceError::ProgramPaused
    );

    // Security: Validate token mint matches sender and recipient ATAs
    require!(
        ctx.accounts.sender_ata.mint == ctx.accounts.token_mint.key(),
        RemittanceError::InvalidTokenMint
    );
    require!(
        ctx.accounts.recipient_ata.mint == ctx.accounts.token_mint.key(),
        RemittanceError::RecipientMintMismatch
    );

    // Security: Verify sender owns the sender ATA
    require!(
        ctx.accounts.sender_ata.owner == ctx.accounts.sender.key(),
        RemittanceError::UnauthorizedSender
    );

    // Security: Verify recipient ATA owner matches recipient_address
    require!(
        ctx.accounts.recipient_ata.owner == recipient_address,
        RemittanceError::InvalidRecipient
    );

    // Security: Check sender has sufficient balance (using checked math)
    let sender_balance = ctx.accounts.sender_ata.amount;
    require!(
        sender_balance >= amount,
        RemittanceError::InsufficientBalance
    );

    // Calculate fee (checked arithmetic)
    let fee_bp = ctx.accounts.config.fee_basis_points as u128;
    let amount_u128 = amount as u128;
    let fee_amount = (amount_u128 * fee_bp / 10000u128)
        .try_into()
        .map_err(|_| RemittanceError::FeeCalculationOverflow)?;

    // For MVP, fees are 0, so fee_amount should be 0
    // This logic is in place for future fee implementation

    // Create payment record (immutable after this point)
    let payment = &mut ctx.accounts.payment;
    payment.sender = ctx.accounts.sender.key();
    payment.recipient_address = recipient_address;
    payment.amount = amount;
    payment.token_mint = ctx.accounts.token_mint.key();
    payment.reference_id = reference_id.clone();
    payment.status = PaymentStatus::Pending;
    payment.created_at = clock::Clock::get()?.unix_timestamp;
    payment.completed_at = None;
    payment.bump = ctx.bumps.payment;

    // Execute token transfer using token_interface (checked transfer)
    let transfer_ix = spl_token_interface::TransferChecked {
        from: ctx.accounts.sender_ata.to_account_info(),
        mint: ctx.accounts.token_mint.to_account_info(),
        to: ctx.accounts.recipient_ata.to_account_info(),
        authority: ctx.accounts.sender.to_account_info(),
        token_program: ctx.accounts.token_program.to_account_info(),
    };

    spl_token_interface::transfer_checked(
        CpiContext::new(
            ctx.accounts.token_program.to_account_info(),
            transfer_ix,
        ),
        amount,
        ctx.accounts.token_mint.decimals,
    )
    .map_err(|_| RemittanceError::TokenTransferFailed)?;

    // Update payment status to Completed
    payment.status = PaymentStatus::Completed;
    payment.completed_at = Some(clock::Clock::get()?.unix_timestamp);

    // Emit payment sent event for indexing
    emit!(PaymentSent {
        sender: ctx.accounts.sender.key(),
        recipient: recipient_address,
        amount,
        token_mint: ctx.accounts.token_mint.key(),
        reference_id: reference_id.clone(),
        timestamp: clock::Clock::get()?.unix_timestamp,
    });

    msg!(
        "Payment sent: {} satoshis from {} to {} (ref: {})",
        amount,
        ctx.accounts.sender.key(),
        recipient_address,
        reference_id
    );

    Ok(())
}

#[derive(Accounts)]
#[instruction(amount: u64, reference_id: String, recipient_address: Pubkey)]
pub struct SendPayment<'info> {
    #[account(
        init,
        payer = sender,
        space = 8 + std::mem::size_of::<Payment>() + 64, // extra for reference_id
        seeds = [
            b"payment",
            sender.key().as_ref(),
            reference_id.as_bytes().as_ref(),
        ],
        bump
    )]
    pub payment: Account<'info, Payment>,

    #[account(
        mut,
        associated_token_account::mint = token_mint,
        associated_token_account::authority = sender,
    )]
    pub sender_ata: InterfaceAccount<'info, token_interface::TokenAccount>,

    #[account(
        mut,
        token::mint = token_mint,
    )]
    pub recipient_ata: InterfaceAccount<'info, token_interface::TokenAccount>,

    pub token_mint: InterfaceAccount<'info, token_interface::Mint>,

    #[account(mut)]
    pub sender: Signer<'info>,

    pub config: Account<'info, ProgramConfig>,

    pub token_program: Interface<'info, token_interface::TokenInterface>,
    pub system_program: Program<'info, System>,
}
