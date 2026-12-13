use anchor_lang::prelude::*;
use anchor_spl::token_interface;
use spl_token_2022::solana_program::clock;

use crate::errors::RemittanceError;
use crate::events::PaymentCancelled;
use crate::state::{Payment, PaymentStatus};

pub fn cancel_payment(ctx: Context<CancelPayment>) -> Result<()> {
    let payment = &mut ctx.accounts.payment;

    // Security: Only sender can cancel
    require!(
        payment.sender == ctx.accounts.sender.key(),
        RemittanceError::UnauthorizedSender
    );

    // Security: Only Pending payments can be cancelled
    require!(
        payment.status == PaymentStatus::Pending,
        RemittanceError::PaymentNotPending
    );

    // Security: Verify token mint matches
    require!(
        ctx.accounts.token_mint.key() == payment.token_mint,
        RemittanceError::InvalidTokenMint
    );

    // Note: For MVP, since payments are completed immediately upon send,
    // the cancel instruction is primarily for future use with escrow or delayed releases.
    // In the current design, payments complete instantly, so they cannot be cancelled.
    // This instruction is included for architectural completeness and future extensions.

    // Update payment status
    payment.status = PaymentStatus::Cancelled;

    // Emit event
    emit!(PaymentCancelled {
        sender: ctx.accounts.sender.key(),
        reference_id: payment.reference_id.clone(),
        amount: payment.amount,
        timestamp: clock::Clock::get()?.unix_timestamp,
    });

    msg!(
        "Payment cancelled: {} (ref: {})",
        payment.amount,
        payment.reference_id
    );

    Ok(())
}

#[derive(Accounts)]
pub struct CancelPayment<'info> {
    #[account(
        mut,
        has_one = sender @RemittanceError::UnauthorizedSender,
    )]
    pub payment: Account<'info, Payment>,

    #[account(
        mut,
        associated_token_account::mint = token_mint,
        associated_token_account::authority = sender,
    )]
    pub sender_ata: InterfaceAccount<'info, token_interface::TokenAccount>,

    pub token_mint: InterfaceAccount<'info, token_interface::Mint>,

    pub sender: Signer<'info>,

    pub token_program: Interface<'info, token_interface::TokenInterface>,
}
