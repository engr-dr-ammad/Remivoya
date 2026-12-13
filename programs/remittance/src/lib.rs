pub mod errors;
pub mod events;
pub mod instructions;
pub mod state;

use anchor_lang::prelude::*;

pub use errors::*;
pub use events::*;
pub use instructions::*;
pub use state::*;

declare_id!("RemNw6xVdBQhKNaKkdLR6xLjB4TbKMPVVrU7gP1FCMQ");

#[program]
pub mod remittance {
    use super::*;

    /// Initialize the program configuration (authority-only, once).
    /// Sets up the global config PDA with supported tokens and fee parameters.
    pub fn initialize_config(
        ctx: Context<InitializeConfig>,
        fee_basis_points: u16,
        pause_flag: bool,
    ) -> Result<()> {
        instructions::initialize_config(ctx, fee_basis_points, pause_flag)
    }

    /// Send USDC (or supported token) to a recipient with a unique payment reference.
    /// Validates sender, amount, token mint, and creates immutable payment record.
    pub fn send_payment(
        ctx: Context<SendPayment>,
        amount: u64,
        reference_id: String,
        recipient_address: Pubkey,
    ) -> Result<()> {
        instructions::send_payment(ctx, amount, reference_id, recipient_address)
    }

    /// Cancel a pending payment and refund sender (sender-only).
    /// Only works if payment status is Pending; once Completed it cannot be cancelled.
    pub fn cancel_payment(ctx: Context<CancelPayment>) -> Result<()> {
        instructions::cancel_payment(ctx)
    }

    /// Get payment status (read-only query).
    pub fn get_payment_status(ctx: Context<GetPaymentStatus>) -> Result<PaymentStatus> {
        Ok(ctx.accounts.payment.status.clone())
    }

    /// Emergency pause (authority-only).
    /// Prevents new payments; existing payments remain valid.
    pub fn pause_program(ctx: Context<PauseProgram>) -> Result<()> {
        instructions::pause_program(ctx)
    }

    /// Emergency unpause (authority-only).
    pub fn unpause_program(ctx: Context<UnpauseProgram>) -> Result<()> {
        instructions::unpause_program(ctx)
    }
}

#[derive(Accounts)]
pub struct InitializeConfig<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + std::mem::size_of::<ProgramConfig>(),
        seeds = [b"config"],
        bump
    )]
    pub config: Account<'info, ProgramConfig>,

    #[account(mut)]
    pub authority: Signer<'info>,

    pub system_program: Program<'info, System>,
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
        associated_token_account::authority = sender
    )]
    pub sender_ata: InterfaceAccount<'info, spl_token_interface::TokenAccount>,

    #[account(
        mut,
        token::mint = token_mint,
    )]
    pub recipient_ata: InterfaceAccount<'info, spl_token_interface::TokenAccount>,

    pub token_mint: InterfaceAccount<'info, spl_token_interface::Mint>,

    #[account(mut)]
    pub sender: Signer<'info>,

    pub config: Account<'info, ProgramConfig>,

    pub token_program: Interface<'info, spl_token_interface::TokenInterface>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct CancelPayment<'info> {
    #[account(
        mut,
        seeds = [
            b"payment",
            payment.sender.as_ref(),
            payment.reference_id.as_bytes().as_ref(),
        ],
        bump = payment.bump
    )]
    pub payment: Account<'info, Payment>,

    #[account(
        mut,
        associated_token_account::mint = token_mint,
        associated_token_account::authority = sender
    )]
    pub sender_ata: InterfaceAccount<'info, spl_token_interface::TokenAccount>,

    pub token_mint: InterfaceAccount<'info, spl_token_interface::Mint>,

    #[account(mut)]
    pub sender: Signer<'info>,

    pub token_program: Interface<'info, spl_token_interface::TokenInterface>,
}

#[derive(Accounts)]
pub struct GetPaymentStatus<'info> {
    pub payment: Account<'info, Payment>,
}

#[derive(Accounts)]
pub struct PauseProgram<'info> {
    #[account(
        mut,
        seeds = [b"config"],
        bump = config.bump,
        has_one = authority
    )]
    pub config: Account<'info, ProgramConfig>,

    pub authority: Signer<'info>,
}

#[derive(Accounts)]
pub struct UnpauseProgram<'info> {
    #[account(
        mut,
        seeds = [b"config"],
        bump = config.bump,
        has_one = authority
    )]
    pub config: Account<'info, ProgramConfig>,

    pub authority: Signer<'info>,
}
