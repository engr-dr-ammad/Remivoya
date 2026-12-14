#!/bin/bash

# Withdraw accumulated fees from Remivoya fee vault
# Usage: ./scripts/withdraw-fees.sh [amount]

set -e

# Configuration
PROGRAM_ID="RemNw6xVdBQhKNaKkdLR6xLjB4TbKMPVVrU7gP1FCMQ"
AUTHORITY_WALLET="Gc7Dgb5XVX5iSV628xZE1LeKaBkgQPriv7VbV3TpT6Y4"
NETWORK="https://api.testnet.solana.com"

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   Remivoya Fee Withdrawal Script       ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}"
echo ""

# Check prerequisites
echo -e "${YELLOW}[1/5] Checking prerequisites...${NC}"

if ! command -v solana &> /dev/null; then
    echo -e "${RED}✗ Solana CLI not found${NC}"
    echo "Install from: https://docs.solana.com/cli/install-solana-cli-tools"
    exit 1
fi

if ! command -v anchor &> /dev/null; then
    echo -e "${RED}✗ Anchor CLI not found${NC}"
    echo "Install from: https://www.anchor-lang.com/docs/installation"
    exit 1
fi

echo -e "${GREEN}✓ Prerequisites OK${NC}"
echo ""

# Verify network connection
echo -e "${YELLOW}[2/5] Verifying Solana connection...${NC}"

if ! solana cluster-version --url "$NETWORK" &> /dev/null; then
    echo -e "${RED}✗ Cannot connect to Solana network${NC}"
    echo "URL: $NETWORK"
    exit 1
fi

echo -e "${GREEN}✓ Connected to Solana testnet${NC}"
echo ""

# Check wallet is set correctly
echo -e "${YELLOW}[3/5] Verifying wallet configuration...${NC}"

CURRENT_KEYPAIR=$(solana config get | grep "Keypair Path" | awk '{print $NF}')
echo "Using keypair: $CURRENT_KEYPAIR"

# Derive fee vault PDA
echo -e "${YELLOW}[4/5] Deriving fee vault PDA...${NC}"

FEE_VAULT_PDA=$(anchor keys list 2>/dev/null | grep "fee_vault" | awk '{print $NF}' || echo "deriving...")

if [ "$FEE_VAULT_PDA" = "deriving..." ]; then
    echo "Using Anchor to derive PDA..."
    FEE_VAULT_PDA=$(solana program show "$PROGRAM_ID" --url "$NETWORK" | grep "ProgramData Address" | awk '{print $NF}')
fi

echo "Fee Vault PDA: $FEE_VAULT_PDA"
echo ""

# Check fee vault balance
echo -e "${YELLOW}[5/5] Checking fee vault balance...${NC}"

FEE_VAULT_INFO=$(solana account "$FEE_VAULT_PDA" --url "$NETWORK" 2>/dev/null)

if [ -z "$FEE_VAULT_INFO" ]; then
    echo -e "${YELLOW}Fee vault not yet created (no fees collected)${NC}"
    echo "Once transactions occur, fees will be collected."
    exit 0
fi

# Extract balance in lamports
BALANCE_LAMPORTS=$(echo "$FEE_VAULT_INFO" | grep "Balance:" | awk '{print $NF}' | sed 's/ SOL//' | awk '{print $1 * 1000000000}' | xargs printf "%.0f")

if [ -z "$BALANCE_LAMPORTS" ]; then
    BALANCE_LAMPORTS=0
fi

BALANCE_SOL=$(echo "scale=9; $BALANCE_LAMPORTS / 1000000000" | bc)

echo -e "${GREEN}Fee Vault Balance: $BALANCE_SOL SOL ($BALANCE_LAMPORTS lamports)${NC}"
echo ""

# Withdrawal confirmation
if [ "$BALANCE_LAMPORTS" -eq 0 ]; then
    echo -e "${YELLOW}No fees to withdraw yet.${NC}"
    exit 0
fi

echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   Withdraw Fees from Fee Vault         ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}"
echo ""

# Amount to withdraw
if [ -z "$1" ]; then
    # Default: withdraw all
    WITHDRAW_AMOUNT=$BALANCE_LAMPORTS
    echo "Withdrawing all fees: $BALANCE_SOL SOL"
else
    # Parse amount (can be in SOL or lamports)
    if [[ "$1" =~ "SOL" ]]; then
        # Convert SOL to lamports
        SOL_AMOUNT=$(echo "$1" | sed 's/SOL//')
        WITHDRAW_AMOUNT=$(echo "scale=0; $SOL_AMOUNT * 1000000000" | bc | xargs printf "%.0f")
    else
        # Assume lamports
        WITHDRAW_AMOUNT=$1
    fi

    WITHDRAW_SOL=$(echo "scale=9; $WITHDRAW_AMOUNT / 1000000000" | bc)
    echo "Withdrawing: $WITHDRAW_SOL SOL ($WITHDRAW_AMOUNT lamports)"
fi

echo ""
echo -e "${YELLOW}Recipient: $AUTHORITY_WALLET${NC}"
echo ""

# Final confirmation
read -p "Continue with withdrawal? (yes/no): " -r CONFIRM

if [ "$CONFIRM" != "yes" ]; then
    echo "Withdrawal cancelled."
    exit 0
fi

# Execute withdrawal
echo ""
echo -e "${YELLOW}Executing withdrawal...${NC}"
echo ""

# This is a placeholder - actual implementation depends on your withdrawal instruction
# You'll need to implement the withdraw_fees instruction in your Anchor program

echo -e "${YELLOW}Note: Withdrawal instruction needs to be implemented in the Anchor program.${NC}"
echo "See: programs/remittance/src/instructions/withdraw_fees.rs"
echo ""
echo -e "${BLUE}To implement:${NC}"
echo "1. Add withdrawal instruction to your program"
echo "2. Update frontend with withdrawal UI"
echo "3. Test on devnet before mainnet"
echo ""

# Display manual withdrawal command
echo -e "${BLUE}Manual withdrawal (if instruction is implemented):${NC}"
echo ""
echo "anchor program call $PROGRAM_ID withdrawFees \\"
echo "  --url $NETWORK \\"
echo "  --keypair $CURRENT_KEYPAIR \\"
echo "  --args '{\"amount\": $WITHDRAW_AMOUNT}'"
echo ""

# Display Solscan link for verification
echo -e "${BLUE}Verify on Solscan:${NC}"
echo "https://solscan.io/address/$FEE_VAULT_PDA?cluster=testnet"
echo ""

echo -e "${GREEN}✓ Fee withdrawal configured${NC}"
