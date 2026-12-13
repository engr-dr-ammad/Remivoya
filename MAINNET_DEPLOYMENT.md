# Mainnet Deployment Guide

**Author:** Ammad Aslam  
**Status:** Pre-Mainnet (Post-Testnet Testing)  
**Last Updated:** 2026-12-13  
**Network:** Solana Mainnet-Beta

---

## ⚠️ CRITICAL: Pre-Mainnet Checklist

### Must Complete BEFORE Mainnet

- [ ] ✅ Testnet deployment successful (1+ week testing)
- [ ] ✅ Professional security audit completed
- [ ] ✅ All audit findings remediated
- [ ] ✅ Community review period (7+ days)
- [ ] ✅ No critical issues reported
- [ ] ✅ Insurance/coverage considered
- [ ] ✅ Emergency pause tested
- [ ] ✅ Monitoring & alerting operational
- [ ] ✅ Multi-sig or timelock governance set up
- [ ] ✅ Team trained on operations

**DO NOT PROCEED TO MAINNET WITHOUT ALL BOXES CHECKED**

---

## 📋 Mainnet-Specific Considerations

### Key Differences from Testnet

| Aspect | Testnet | Mainnet |
|--------|---------|---------|
| **Real Money** | No | YES (actual value) |
| **Reversibility** | Easy (restart) | IMPOSSIBLE |
| **User Impact** | Test users | Real users |
| **Audit** | Optional | REQUIRED |
| **Insurance** | Not needed | Strongly recommended |
| **Governance** | Single signer | Multi-sig or DAO |
| **Uptime SLA** | None | Monitored 24/7 |
| **Support** | Informal | Community critical |

### Real User Funds at Risk

**MAINNET MEANS REAL MONEY.** Every decision affects actual user funds.

- Bugs = Financial loss for users
- Security issues = Potential theft
- Downtime = Blocked transactions
- Mistakes = Can't be undone

---

## 🔐 Security Pre-Flight

### Audit Requirements

1. **Professional Security Firm**
   - Recommend: Halborn, Certora, Trail of Bits
   - Timeline: 2-4 weeks
   - Cost: $5,000-$50,000+
   - Scope: Full smart contract + frontend

2. **Audit Coverage**
   - All instructions executed correctly
   - All error paths handled
   - Arithmetic safety verified
   - Access control verified
   - State transition safety verified
   - No fund seizure capability confirmed

3. **Post-Audit**
   - Fix all findings (critical first)
   - Re-audit fixed code
   - Obtain audit sign-off
   - Publish audit report

### Insurance Coverage

Consider:
- **Smart Contract Insurance** (Nexus Mutual, etc.)
- **Errors & Omissions** for team
- **Coverage for user fund loss**

---

## 🏗️ Governance Setup

### Non-Custodial Authority

**Current:** Single authority wallet  
**Mainnet:** Requires upgraded governance

### Option 1: Multi-Sig Wallet

```bash
# Example: 3-of-5 multi-sig for authority
# Signers: Team members, trusted community members

# Commands:
gnosis-safe create-safe --owners 5 --threshold 3

# Any pause/config changes require 3+ signatures
```

### Option 2: DAO Governance

```bash
# Transition to community governance
# Example: Realms (Solana governance program)

# Token holders vote on:
# - Pause/unpause
# - Configuration changes
# - Emergency actions
```

### Option 3: Timelock

```bash
# Delay-based governance
# Example: 2-day timelock

# Any config change:
# 1. Proposed by admin
# 2. Wait 2 days
# 3. Community review period
# 4. Auto-execute after 2 days
# 5. Can be cancelled if community votes no
```

---

## 🛠️ Production Deployment

### Step 1: Create Program Account

```bash
# Configure for mainnet
solana config set --url https://api.mainnet-beta.solana.com

# Generate program keypair (save securely!)
solana-keygen new --outfile ~/remivoya-mainnet-program.json

# Note the program ID
solana address -k ~/remivoya-mainnet-program.json
```

### Step 2: Secure Funds

```bash
# Fund program account for deployment
# Cost: ~1 SOL per deployment

# From main wallet:
solana transfer --from ~/my-mainnet-wallet.json \
  <PROGRAM_KEYPAIR_ADDRESS> 5

# Check balance
solana balance <PROGRAM_KEYPAIR_ADDRESS> \
  --url https://api.mainnet-beta.solana.com
```

### Step 3: Deploy Program

```bash
# Update anchor.toml for mainnet
cat >> anchor.toml << 'EOF'

[programs.mainnet]
remittance = "<YOUR_PROGRAM_ID>"
EOF

# Deploy
anchor deploy --provider.cluster mainnet-beta \
  --program-keypair ~/remivoya-mainnet-program.json

# This costs ~2-3 SOL
# Wait 5-10 minutes for confirmation
```

### Step 4: Verify Deployment

```bash
# Check program is live
solana program show <PROGRAM_ID> \
  --url https://api.mainnet-beta.solana.com

# Should show:
# - Executable: Yes
# - Owner: BPFLoaderUpgradeab...
# - Program Data: <ADDRESS>
```

### Step 5: Update Frontend

```bash
# Create mainnet config
cat > frontend/.env.mainnet << 'EOF'
NEXT_PUBLIC_SOLANA_NETWORK=mainnet-beta
NEXT_PUBLIC_REMITTANCE_PROGRAM_ID=<YOUR_PROGRAM_ID>
NEXT_PUBLIC_USDC_MINT=EPjFWdd5Au57zK84d8KZkSKVV287yZ9d307G2CCLn3U
EOF

# Note: Mainnet USDC mint is different from testnet!
# MAINNET: EPjFWdd5Au57zK84d8KZkSKVV287yZ9d307G2CCLn3U
# TESTNET: 4zMMC9srt5Ri5X14GAgaeSW6G6LSuBoVPzuaHA5NeoK

# Deploy frontend to production hosting
# Example: Vercel, AWS, etc.
```

---

## 📊 Operational Requirements

### 24/7 Monitoring

```bash
# Monitor program logs
solana logs --address <PROGRAM_ID> \
  --url https://api.mainnet-beta.solana.com

# Alert on:
# - Program panics
# - Transaction failures
# - Unusual activity
```

### Incident Response Plan

1. **Detect Issue**
   - Monitor logs & transactions
   - User reports

2. **Assess**
   - Is fund safety compromised?
   - Is program exploited?
   - Severity level?

3. **Respond**
   - If critical: PAUSE PROGRAM
   - Investigate root cause
   - Deploy fix to new program
   - Migrate users

4. **Communicate**
   - Twitter/Discord announcement
   - Direct user communication
   - Regular updates

### Backup Authority

```bash
# Keep emergency authority wallet offline
# In case primary is compromised

# Stored: Hardware wallet in safe
# Access: Only in emergency
# Recovery: Multi-step process
```

---

## 💰 Economics & Scaling

### Cost Analysis

| Item | Cost | Frequency |
|------|------|-----------|
| Program deployment | 2-3 SOL | Once |
| Configuration change | ~0.01 SOL | Per change |
| Authority action (pause) | ~0.01 SOL | As needed |
| Index RPC calls | Varies | Per user |

### Fee Structure

Current MVP: **0% fees**

Future options:
- 0.25% protocol fee (collected in separate PDA)
- 0.1% per transaction
- Destination: Treasury for maintenance + development

### Scaling Plan

**Current:** Single program, Solana mainnet  
**Future:**
- Multi-chain (Polygon, Arbitrum)
- Payment channels for lower fees
- Wrapped tokens for other blockchains
- Subscription service (recurring)

---

## 📈 Success Metrics

### Mainnet Success Looks Like

**Week 1:**
- ✅ No critical bugs found
- ✅ No security breaches
- ✅ All transactions successful
- ✅ Positive community feedback

**Month 1:**
- ✅ 100+ successful transactions
- ✅ Zero fund loss incidents
- ✅ <1% error rate
- ✅ Community adoption growing

**Month 3+:**
- ✅ Sustainable fee model (if implemented)
- ✅ Community governance active
- ✅ Zero security incidents
- ✅ Ready for scaling

---

## 🚨 Failure Prevention

### What NOT to Do

❌ Deploy without audit  
❌ Deploy without 24/7 monitoring  
❌ Use single-sig authority  
❌ Skip emergency pause testing  
❌ Deploy untested code  
❌ Ignore security warnings  
❌ Rush to production  

### What TO Do

✅ Complete security audit  
✅ Set up monitoring  
✅ Use multi-sig governance  
✅ Test pause/unpause  
✅ Extended testnet testing  
✅ Community review  
✅ Staged rollout  

---

## 📞 Support Structure

### Pre-Launch
- [ ] Support email: ammad@technograte.com.au
- [ ] Discord/Telegram community
- [ ] GitHub issue tracker
- [ ] Documentation site

### During Launch
- [ ] 24/7 monitoring
- [ ] Incident response team
- [ ] Social media monitoring
- [ ] Community support

### Escalation Path
1. User reports issue
2. Community support responds
3. If critical → escalate to team
4. If security → pause program
5. Investigate & fix
6. Redeploy

---

## 🎓 Lessons from Other Protocols

### Success Stories
- **Uniswap**: Gradual rollout, security-first
- **Raydium**: Community governance from start
- **Solend**: Learned from pause event, improved

### What Went Wrong (Cautionary Tales)
- **Ronin Bridge**: Insufficient security review
- **Terra Luna**: Governance issues
- **Poly Network**: Smart contract exploit

**Takeaway:** Launch carefully, improve continuously.

---

## ✅ Mainnet Launch Checklist

```
Pre-Launch (Month 1-2)
- [ ] Testnet successful (1+ weeks)
- [ ] Security audit completed
- [ ] All findings fixed
- [ ] Governance setup
- [ ] Insurance arranged
- [ ] Team trained
- [ ] Support ready
- [ ] Monitoring installed
- [ ] Incident plan documented
- [ ] Community notified (1+ week notice)

Launch Week
- [ ] Multi-sig prepared
- [ ] Program deployed
- [ ] Frontend updated
- [ ] Monitoring active
- [ ] Support on-call 24/7
- [ ] Announcement posted
- [ ] Community gathered

Post-Launch (Ongoing)
- [ ] Monitor 24/7
- [ ] Support tickets (< 1 hour response)
- [ ] Weekly community updates
- [ ] Monthly security review
- [ ] Quarterly retrospectives
```

---

## 📚 Documentation

Before launch, publish:
- [ ] User guide
- [ ] API documentation
- [ ] Security audit report
- [ ] Risk disclosure
- [ ] Governance process
- [ ] Incident response plan

---

## 🎯 Timeline

```
Current (Dec 2026)       → Testnet deployment
Month 1 (Jan 2027)       → Testnet testing + audit
Month 2 (Feb 2027)       → Audit findings + fixes
Month 2-3 (Feb-Mar 2027) → Community review
Month 3+ (Mar 2027)      → Mainnet deployment
```

---

## 🚀 Final Words

> "It is better to launch slowly with strong security,  
> than to launch fast and lose user funds."

Remivoya's success depends on:
1. Security (non-negotiable)
2. Trust (maintained through transparency)
3. Community (listened to and valued)
4. Excellence (continuous improvement)

Launch when ready. Not before.

---

**When you're ready, follow the deployment steps above. Good luck! 🚀**
