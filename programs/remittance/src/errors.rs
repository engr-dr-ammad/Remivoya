use anchor_lang::prelude::*;

#[error_code]
pub enum RemittanceError {
    #[msg("Program is paused, no new payments allowed")]
    ProgramPaused = 6000,

    #[msg("Invalid token mint for this payment")]
    InvalidTokenMint = 6001,

    #[msg("Payment amount cannot be zero")]
    InvalidAmount = 6002,

    #[msg("Reference ID cannot be empty")]
    InvalidReferenceId = 6003,

    #[msg("Recipient address cannot be the sender")]
    InvalidRecipient = 6004,

    #[msg("Payment already completed, cannot cancel")]
    PaymentAlreadyCompleted = 6005,

    #[msg("Payment already cancelled")]
    PaymentAlreadyCancelled = 6006,

    #[msg("Insufficient balance in sender account")]
    InsufficientBalance = 6007,

    #[msg("Token transfer failed")]
    TokenTransferFailed = 6008,

    #[msg("Invalid sender or unauthorized")]
    UnauthorizedSender = 6009,

    #[msg("Account ownership validation failed")]
    InvalidAccountOwner = 6010,

    #[msg("Fee calculation overflow")]
    FeeCalculationOverflow = 6011,

    #[msg("Amount calculation overflow")]
    AmountOverflow = 6012,

    #[msg("Payment not in pending status")]
    PaymentNotPending = 6013,

    #[msg("Recipient account does not exist")]
    RecipientAccountNotFound = 6014,

    #[msg("Recipient account mint mismatch")]
    RecipientMintMismatch = 6015,

    #[msg("Invalid authority for this operation")]
    UnauthorizedAuthority = 6016,
}
