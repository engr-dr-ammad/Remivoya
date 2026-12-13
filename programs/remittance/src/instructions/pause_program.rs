use anchor_lang::prelude::*;
use spl_token_2022::solana_program::clock;

use crate::errors::RemittanceError;
use crate::events::{ProgramPaused, ProgramUnpaused};
use crate::state::ProgramConfig;

pub fn pause_program(ctx: Context<PauseProgram>) -> Result<()> {
    let config = &mut ctx.accounts.config;

    // Security: Only authority can pause
    require!(
        config.authority == ctx.accounts.authority.key(),
        RemittanceError::UnauthorizedAuthority
    );

    config.pause_flag = true;

    emit!(ProgramPaused {
        authority: ctx.accounts.authority.key(),
        timestamp: clock::Clock::get()?.unix_timestamp,
    });

    msg!("Program paused by authority: {}", ctx.accounts.authority.key());

    Ok(())
}

pub fn unpause_program(ctx: Context<UnpauseProgram>) -> Result<()> {
    let config = &mut ctx.accounts.config;

    // Security: Only authority can unpause
    require!(
        config.authority == ctx.accounts.authority.key(),
        RemittanceError::UnauthorizedAuthority
    );

    config.pause_flag = false;

    emit!(ProgramUnpaused {
        authority: ctx.accounts.authority.key(),
        timestamp: clock::Clock::get()?.unix_timestamp,
    });

    msg!("Program unpaused by authority: {}", ctx.accounts.authority.key());

    Ok(())
}

#[derive(Accounts)]
pub struct PauseProgram<'info> {
    #[account(
        mut,
        seeds = [b"config"],
        bump = config.bump,
        has_one = authority @RemittanceError::UnauthorizedAuthority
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
        has_one = authority @RemittanceError::UnauthorizedAuthority
    )]
    pub config: Account<'info, ProgramConfig>,

    pub authority: Signer<'info>,
}
