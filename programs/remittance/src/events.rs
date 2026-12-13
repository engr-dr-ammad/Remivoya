use anchor_lang::prelude::*;

/// Emitted when a payment is successfully sent
#[event]
pub struct PaymentSent {
    pub sender: Pubkey,
    pub recipient: Pubkey,
    pub amount: u64,
    pub token_mint: Pubkey,
    pub reference_id: String,
    pub timestamp: i64,
}

/// Emitted when a payment is cancelled and refunded
#[event]
pub struct PaymentCancelled {
    pub sender: Pubkey,
    pub reference_id: String,
    pub amount: u64,
    pub timestamp: i64,
}

/// Emitted when program is paused
#[event]
pub struct ProgramPaused {
    pub authority: Pubkey,
    pub timestamp: i64,
}

/// Emitted when program is unpaused
#[event]
pub struct ProgramUnpaused {
    pub authority: Pubkey,
    pub timestamp: i64,
}

/// Emitted when configuration is updated
#[event]
pub struct ConfigUpdated {
    pub fee_basis_points: u16,
    pub pause_flag: bool,
    pub timestamp: i64,
}
