#!/bin/bash

# Remivoya Mainnet Deployment Script
# ⚠️  CAUTION: This deploys to MAINNET with REAL SOL and USER FUNDS AT RISK
# Usage: ./scripts/deploy-mainnet.sh
# Author: Ammad Aslam

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
NC='\033[0m' # No Color

# Configuration
NETWORK="mainnet-beta"
RPC_URL="https://api.mainnet-beta.solana.com"
PROGRAM_NAME="remittance"

echo -e "${MAGENTA}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${MAGENTA}║  ⚠️  REMIVOYA MAINNET DEPLOYMENT - REAL FUNDS AT STAKE    ║${NC}"
echo -e "${MAGENTA}╚════════════════════════════════════════════════════════════╝${NC}\n"

# Safety check: Require explicit confirmation
echo -e "${RED}⚠️  WARNING: This script will deploy to Solana MAINNET.${NC}"
echo -e "${RED}This involves REAL SOL and USER FUNDS.${NC}"
echo -e "${RED}${NC}"
echo -e "${YELLOW}Before proceeding, verify:${NC}"
echo -e "  ☑️  Security audit completed and approved"
echo -e "  ☑️  Testnet deployed and tested (1+ week)"
echo -e "  ☑️  Multi-sig governance set up"
echo -e "  ☑️  Insurance/coverage considered"
echo -e "  ☑️  24/7 monitoring system ready"
echo -e "  ☑️  Incident response plan documented"
echo -e "  ☑️  All team members notified"
echo -e "${NC}"

read -p "Type 'DEPLOY_TO_MAINNET' to proceed (or Ctrl+C to cancel): " CONFIRM

if [ "$CONFIRM" != "DEPLOY_TO_MAINNET" ]; then
  echo -e "${YELLOW}Deployment cancelled.${NC}"
  exit 0
fi

echo -e "${GREEN}✓ Proceeding with mainnet deployment${NC}\n"

# Check 1: Prerequisites
echo -e "${YELLOW}[1/8] Checking prerequisites...${NC}"

command -v cargo &> /dev/null || { echo -e "${RED}✗ Cargo not found${NC}"; exit 1; }
command -v solana &> /dev/null || { echo -e "${RED}✗ Solana CLI not found${NC}"; exit 1; }
command -v anchor &> /dev/null || { echo -e "${RED}✗ Anchor CLI not found${NC}"; exit 1; }
command -v node &> /dev/null || { echo -e "${RED}✗ Node.js not found${NC}"; exit 1; }
command -v yarn &> /dev/null || { echo -e "${RED}✗ Yarn not found${NC}"; exit 1; }

echo -e "${GREEN}✓ All prerequisites found${NC}\n"

# Check 2: Configure Solana CLI for mainnet
echo -e "${YELLOW}[2/8] Configuring Solana CLI for mainnet...${NC}"
solana config set --url $RPC_URL
echo -e "${GREEN}✓ Solana CLI configured for mainnet${NC}\n"

# Check 3: Verify mainnet balance
echo -e "${YELLOW}[3/8] Checking mainnet balance (requires 5+ SOL)...${NC}"
BALANCE=$(solana balance 2>/dev/null || echo "0")
echo -e "Current balance: ${BLUE}$BALANCE SOL${NC}"

if (( $(echo "$BALANCE < 5" | bc -l) )); then
  echo -e "${RED}✗ Insufficient balance. Need 5+ SOL for deployment.${NC}"
  echo -e "${YELLOW}Current: $BALANCE SOL${NC}"
  echo -e "${YELLOW}Required: 5+ SOL${NC}"
  exit 1
fi

echo -e "${GREEN}✓ Sufficient balance for deployment${NC}\n"

# Check 4: Verify program keypair exists
echo -e "${YELLOW}[4/8] Checking program keypair...${NC}"

if [ ! -f "$HOME/remivoya-mainnet-program.json" ]; then
  echo -e "${YELLOW}Creating new program keypair...${NC}"
  solana-keygen new --outfile "$HOME/remivoya-mainnet-program.json"
fi

PROGRAM_ID=$(solana address -k "$HOME/remivoya-mainnet-program.json")
echo -e "${BLUE}Program ID: $PROGRAM_ID${NC}"
echo -e "${GREEN}✓ Program keypair ready${NC}\n"

# Check 5: Fund program account
echo -e "${YELLOW}[5/8] Funding program account...${NC}"
PROGRAM_BALANCE=$(solana balance $PROGRAM_ID --url $RPC_URL 2>/dev/null || echo "0")

if (( $(echo "$PROGRAM_BALANCE < 2" | bc -l) )); then
  echo -e "${YELLOW}Program account underfunded. Sending 3 SOL...${NC}"
  solana transfer \
    --url $RPC_URL \
    --from "$HOME/.config/solana/id.json" \
    $PROGRAM_ID 3
  sleep 2
fi

PROGRAM_BALANCE=$(solana balance $PROGRAM_ID --url $RPC_URL 2>/dev/null || echo "0")
echo -e "Program account balance: ${BLUE}$PROGRAM_BALANCE SOL${NC}"
echo -e "${GREEN}✓ Program account funded${NC}\n"

# Check 6: Build program (release mode)
echo -e "${YELLOW}[6/8] Building Anchor program (release mode)...${NC}"
echo -e "${YELLOW}This may take 2-3 minutes...${NC}"

cd programs/remittance
cargo clean
cargo build-sbf --release

if [ -f "target/deploy/remittance.so" ]; then
  SIZE=$(du -h target/deploy/remittance.so | cut -f1)
  echo -e "${GREEN}✓ Program built successfully (${SIZE})${NC}"
else
  echo -e "${RED}✗ Build failed${NC}"
  exit 1
fi

cd - > /dev/null
echo ""

# Check 7: Deploy to mainnet
echo -e "${YELLOW}[7/8] FINAL CHECK BEFORE DEPLOYMENT${NC}"
echo -e "${MAGENTA}════════════════════════════════════════════${NC}"
echo -e "Network:        ${BLUE}$NETWORK${NC}"
echo -e "RPC:            ${BLUE}$RPC_URL${NC}"
echo -e "Program ID:     ${BLUE}$PROGRAM_ID${NC}"
echo -e "Wallet Balance: ${BLUE}$BALANCE SOL${NC}"
echo -e "${MAGENTA}════════════════════════════════════════════${NC}"
echo ""

read -p "FINAL CONFIRMATION: Type 'YES' to deploy to MAINNET: " FINAL_CONFIRM

if [ "$FINAL_CONFIRM" != "YES" ]; then
  echo -e "${YELLOW}Deployment cancelled.${NC}"
  exit 0
fi

echo -e "${RED}Deploying to mainnet in 5 seconds... (Ctrl+C to cancel)${NC}"
sleep 5

echo -e "${YELLOW}Deploying to Solana mainnet...${NC}"
echo -e "${YELLOW}This may take 5-10 minutes...${NC}"
echo ""

DEPLOY_OUTPUT=$(anchor deploy \
  --provider.cluster $NETWORK \
  --program-keypair "$HOME/remivoya-mainnet-program.json" 2>&1) || {
  echo -e "${RED}✗ Deployment failed${NC}"
  echo "$DEPLOY_OUTPUT"
  exit 1
}

# Extract final program ID
FINAL_PROGRAM_ID=$(echo "$DEPLOY_OUTPUT" | grep -oP 'Program deployed to address: \K[A-Za-z0-9]+' | head -1)

if [ -z "$FINAL_PROGRAM_ID" ]; then
  FINAL_PROGRAM_ID=$PROGRAM_ID
fi

echo -e "${GREEN}✓ Program deployed to mainnet${NC}"
echo -e "${BLUE}Program ID: $FINAL_PROGRAM_ID${NC}\n"

# Check 8: Update frontend configuration
echo -e "${YELLOW}[8/8] Updating frontend configuration...${NC}"

FRONTEND_ENV="frontend/.env.mainnet"

cat > "$FRONTEND_ENV" << EOF
# Mainnet Configuration
# Generated by deploy-mainnet.sh
# Deployment Date: $(date)

NEXT_PUBLIC_SOLANA_NETWORK=mainnet-beta
NEXT_PUBLIC_REMITTANCE_PROGRAM_ID=$FINAL_PROGRAM_ID
NEXT_PUBLIC_USDC_MINT=EPjFWdd5Au57zK84d8KZkSKVV287yZ9d307G2CCLn3U
EOF

echo -e "${GREEN}✓ Frontend configuration updated${NC}\n"

# Post-deployment summary
echo -e "${GREEN}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║  ✓ MAINNET DEPLOYMENT COMPLETE                           ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════════════════════════╝${NC}\n"

echo -e "${BLUE}Deployment Summary:${NC}"
echo -e "  Network:        Solana Mainnet-Beta"
echo -e "  Program ID:     $FINAL_PROGRAM_ID"
echo -e "  RPC:            $RPC_URL"
echo -e "  Config File:    $FRONTEND_ENV"
echo ""

echo -e "${YELLOW}⚠️  IMPORTANT NEXT STEPS:${NC}"
echo ""

echo -e "1. VERIFY PROGRAM ON-CHAIN:"
echo -e "   ${BLUE}solana program show $FINAL_PROGRAM_ID --url $RPC_URL${NC}"
echo ""

echo -e "2. DEPLOY FRONTEND:"
echo -e "   ${BLUE}cd frontend${NC}"
echo -e "   ${BLUE}cp .env.mainnet .env.local${NC}"
echo -e "   ${BLUE}yarn build${NC}"
echo -e "   ${BLUE}yarn start${NC}"
echo ""

echo -e "3. MONITOR PROGRAM LOGS (keep running):"
echo -e "   ${BLUE}solana logs --address $FINAL_PROGRAM_ID --url $RPC_URL${NC}"
echo ""

echo -e "4. ANNOUNCE TO COMMUNITY:"
echo -e "   - Twitter announcement"
echo -e "   - Discord/Telegram notification"
echo -e "   - Share: https://solscan.io/address/$FINAL_PROGRAM_ID"
echo ""

echo -e "5. MONITOR 24/7:"
echo -e "   - Check logs for errors"
echo -e "   - Monitor transactions"
echo -e "   - Respond to user issues"
echo ""

echo -e "${MAGENTA}════════════════════════════════════════════${NC}"
echo -e "${MAGENTA}Program ID (SAVE THIS):${NC}"
echo -e "${BLUE}$FINAL_PROGRAM_ID${NC}"
echo -e "${MAGENTA}════════════════════════════════════════════${NC}\n"

echo -e "${YELLOW}Useful Links:${NC}"
echo -e "  Solscan:   https://solscan.io/address/$FINAL_PROGRAM_ID"
echo -e "  Devnet:    https://solscan.io/address/$FINAL_PROGRAM_ID?cluster=devnet"
echo -e "  RPC Docs:  https://docs.solana.com/api"
echo ""

echo -e "${GREEN}✓ Mainnet deployment successful!${NC}"
echo -e "${YELLOW}Your program is now live on Solana mainnet.${NC}"
echo -e "${YELLOW}Users can begin using Remivoya for real transactions.${NC}\n"

echo -e "${RED}Remember:${NC}"
echo -e "  - Monitor logs 24/7"
echo -e "  - Respond to issues immediately"
echo -e "  - Have emergency pause ready"
echo -e "  - Keep backups of all configuration"
echo ""

exit 0
