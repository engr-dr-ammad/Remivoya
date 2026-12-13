use anchor_lang::prelude::*;

/// Global program configuration.
/// Authority can pause/unpause and configure supported tokens.
/// This is a singleton PDA: seeds = [b"config"]
#[account]
pub struct ProgramConfig {
    pub authority: Pubkey,
    pub fee_basis_points: u16,      // e.g., 25 = 0.25%
    pub pause_flag: bool,
    pub bump: u8,
}

impl ProgramConfig {
    pub const SIZE: usize = 8 + 32 + 2 + 1 + 1; // discriminator + pubkey + u16 + bool + bump
}

/// Tracks a single payment transaction.
/// Immutable recipient address and amount for security.
/// Sender can only cancel if status is Pending.
/// PDA seeds: [b"payment", sender, reference_id]
#[account]
pub struct Payment {
    pub sender: Pubkey,                    // 32 bytes
    pub recipient_address: Pubkey,         // 32 bytes (immutable, non-modifiable)
    pub amount: u64,                       // 8 bytes
    pub token_mint: Pubkey,                // 32 bytes
    pub reference_id: String,              // 4 + length (variable, stored as String)
    pub status: PaymentStatus,             // 1 byte (enum)
    pub created_at: i64,                   // 8 bytes
    pub completed_at: Option<i64>,         // 1 + 8 bytes
    pub bump: u8,                          // 1 byte
}

impl Payment {
    pub fn size(reference_id_len: usize) -> usize {
        8 + 32 + 32 + 8 + 32 + (4 + reference_id_len) + 1 + 8 + (1 + 8) + 1
    }
}

/// Payment status enum.
/// Pending: awaiting completion
/// Completed: successful transfer
/// Cancelled: sender cancelled and was refunded
#[derive(Clone, Debug, AnchorSerialize, AnchorDeserialize, PartialEq)]
pub enum PaymentStatus {
    Pending,
    Completed,
    Cancelled,
}

/// Optional sender profile for history tracking (future feature).
/// PDA seeds: [b"sender_profile", sender]
#[account]
pub struct SenderProfile {
    pub sender: Pubkey,
    pub total_sent: u64,
    pub payment_count: u32,
    pub last_payment_at: i64,
    pub bump: u8,
}

impl SenderProfile {
    pub const SIZE: usize = 8 + 32 + 8 + 4 + 8 + 1;
}

/// Fee vault account: collects protocol fees (future feature).
/// Not used in MVP (fees = 0).
#[account]
pub struct FeeVault {
    pub authority: Pubkey,
    pub total_fees_collected: u64,
    pub bump: u8,
}

impl FeeVault {
    pub const SIZE: usize = 8 + 32 + 8 + 1;
}
