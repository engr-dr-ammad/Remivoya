use anchor_lang::prelude::*;
use crate::state::ProgramConfig;
use crate::errors::RemittanceError;

pub fn initialize_config(
    ctx: Context<InitializeConfig>,
    fee_basis_points: u16,
    pause_flag: bool,
) -> Result<()> {
    // Security: Validate fee basis points (max 10% = 1000 bps)
    require!(fee_basis_points <= 1000, RemittanceError::InvalidAmount);

    let config = &mut ctx.accounts.config;
    config.authority = ctx.accounts.authority.key();
    config.fee_basis_points = fee_basis_points;
    config.pause_flag = pause_flag;
    config.bump = ctx.bumps.config;

    msg!(
        "Program initialized by authority: {}",
        config.authority
    );

    Ok(())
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
