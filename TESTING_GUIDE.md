# Remivoya dApp Testing Guide

**Author:** Ammad Aslam  
**Date:** 2026-12-14  
**Purpose:** Comprehensive testing for Remivoya MVP dApp  
**Live URL:** https://remivoya-trust-route.lovable.app

---

## 🧪 Testing Overview

This guide covers:
- ✅ Manual testing (UI/UX)
- ✅ Wallet integration testing
- ✅ Transaction flow testing
- ✅ Security verification
- ✅ Encryption validation
- ✅ Smart contract testing

---

## 📋 Pre-Test Setup

### **Requirements**

```
✓ Phantom Wallet installed (https://phantom.app)
✓ Set to Solana Testnet
✓ Testnet SOL (from https://solfaucet.com)
✓ Chrome/Firefox/Safari (modern browser)
✓ Internet connection
✓ This guide (for reference)
```

### **Test Accounts**

Create 2 test wallets:

```
Wallet A: Sender
├─ Purpose: Send payments
├─ Balance needed: 2+ SOL (for 2000+ transactions)
└─ Fee paid: 0.001 SOL per TX

Wallet B: Receiver
├─ Purpose: Receive payments
├─ Balance needed: 1 SOL (for account creation)
└─ No fees paid (receiver)
```

---

## 🌐 **Test 1: Landing Page**

### **Steps**

1. Open: https://remivoya-trust-route.lovable.app
2. Wait for page to load (5-10 seconds)
3. Verify page elements

### **Checklist**

- [ ] Page loads without errors
- [ ] Header displays correctly
- [ ] Logo/branding visible
- [ ] Navigation menu present
- [ ] "Connect Wallet" button visible
- [ ] Features section shows features
- [ ] How-it-works section readable
- [ ] Footer with links
- [ ] Mobile responsive (test on phone)
- [ ] Dark mode works (if toggle exists)

### **Expected:**
✅ Clean, professional landing page  
✅ Fast load time (< 3 seconds)  
✅ Responsive on all devices  

---

## 🔗 **Test 2: Wallet Connection**

### **Steps**

1. Click **"Connect Wallet"** button
2. Select **"Phantom"** from wallet options
3. Phantom popup appears
4. Verify testnet is selected in Phantom
5. Click **"Connect"** in Phantom
6. Return to dApp

### **Checklist**

- [ ] Phantom popup opens
- [ ] Wallet address selectable
- [ ] Connection succeeds
- [ ] Wallet address displays in dApp
- [ ] Balance shows (if available)
- [ ] Network shows "Testnet"
- [ ] Disconnect button appears
- [ ] No console errors

### **Expected:**
✅ Successful wallet connection  
✅ Address displayed correctly  
✅ Balance shows (if USDC account exists)  

---

## 💸 **Test 3: Send Payment Page**

### **Steps**

1. Navigate to **"Send Payment"** page
2. Verify form loads

### **Form Elements Checklist**

- [ ] Recipient Address field
- [ ] Amount field (USDC)
- [ ] Reference ID field
- [ ] "Send Payment" button
- [ ] Fee display (0.001 SOL)
- [ ] Transaction summary section

### **Field Validation**

#### **Recipient Address**
- [ ] Accept valid Solana address (58 chars, base58)
- [ ] Reject invalid addresses
- [ ] Show error message for invalid

#### **Amount**
- [ ] Accept positive numbers
- [ ] Reject zero or negative
- [ ] Reject non-numeric input
- [ ] Show balance validation
- [ ] Display fee amount

#### **Reference ID**
- [ ] Accept alphanumeric
- [ ] Required field
- [ ] Accept special characters
- [ ] Generate random if button exists

### **Expected:**
✅ Form validates correctly  
✅ Error messages clear  
✅ All fields functional  

---

## 🔄 **Test 4: Send Test Payment**

### **Setup**
1. Have 2+ SOL in Wallet A
2. Know Wallet B address
3. USDC account should exist (or allow creation)

### **Steps**

1. Enter **Recipient Address** (Wallet B)
2. Enter **Amount**: 0.01 USDC
3. Enter **Reference ID**: test-001
4. Review transaction summary
5. Click **"Send Payment"**
6. Approve in Phantom
7. Wait for confirmation

### **Checklist**

- [ ] Form accepts inputs
- [ ] Summary shows correct details
- [ ] Phantom transaction shows details
- [ ] Transaction fee: 0.001 SOL visible
- [ ] Transaction submits without error
- [ ] Confirmation received (~10-30 seconds)
- [ ] Success message displays
- [ ] Transaction hash/link provided

### **Post-Transaction Verification**

```bash
# On your computer:
solana transaction-history Wallet-A-Address --url https://api.testnet.solana.com
# Should show -0.001 SOL fee
```

**On Solscan:**
```
https://solscan.io/tx/<TRANSACTION_HASH>?cluster=testnet

Verify:
✓ Sender: Wallet A
✓ Recipient: Wallet B
✓ Amount: 0.01 USDC received
✓ Fee: 0.001 SOL paid
✓ Status: Success
✓ Timestamp: Recent
```

### **Expected:**
✅ Payment sent successfully  
✅ Fee collected (0.001 SOL)  
✅ Recipient receives USDC  
✅ Visible on Solscan  

---

## 📱 **Test 5: Request Payment Page**

### **Steps**

1. Navigate to **"Request Payment"** page
2. Verify page elements

### **Checklist**

- [ ] Page loads correctly
- [ ] Title displays
- [ ] Input fields present
- [ ] Generate button visible
- [ ] QR code display area

### **QR Code Generation**

1. Enter **Amount**: 1
2. Enter **Description**: "Test Payment"
3. Click **"Generate QR Code"**

### **Checklist**

- [ ] QR code generates
- [ ] QR code displays
- [ ] QR code is scannable
- [ ] Payment request text visible
- [ ] Solana Pay protocol used
- [ ] Copy link button works (if present)

### **Expected:**
✅ QR code generates correctly  
✅ Scannable with phone camera  
✅ Integrates with Phantom  

---

## 📊 **Test 6: Dashboard**

### **Steps**

1. Navigate to **"Dashboard"** page
2. Wait for transactions to load

### **Checklist**

- [ ] Page loads without error
- [ ] "Transaction History" section visible
- [ ] Tables/list displays correctly
- [ ] Empty state message (if first time)
- [ ] Loading spinner shows during fetch

### **After Test 4 (Payment Sent)**

- [ ] New transaction appears in list
- [ ] Shows correct recipient
- [ ] Shows correct amount (0.01 USDC)
- [ ] Shows correct fee (0.001 SOL)
- [ ] Shows correct reference ID (test-001)
- [ ] Shows timestamp
- [ ] Shows status: "Completed" or "Success"

### **Dashboard Features**

- [ ] Sort by date (ascending/descending)
- [ ] Filter by status (if available)
- [ ] Search function (if available)
- [ ] Export to CSV (if available)
- [ ] Pagination (if many transactions)

### **Expected:**
✅ All transactions visible  
✅ Correct details displayed  
✅ Updates in real-time  

---

## 🔐 **Test 7: Encryption Verification**

### **Local Storage Check**

1. Open Browser DevTools (F12)
2. Go to **Application → Local Storage**
3. Find "remivoya" or "localStorage"

### **Checklist**

- [ ] Data is NOT stored in plaintext
- [ ] Payment addresses are encrypted
- [ ] Amounts are encrypted
- [ ] Sensitive data not visible
- [ ] Can only decrypt with wallet signature

### **Browser Console Check**

1. Open DevTools (F12)
2. Go to **Console** tab
3. No sensitive data should log

### **Checklist**

- [ ] No plaintext addresses logged
- [ ] No plaintext private keys
- [ ] No wallet seed phrase
- [ ] Encryption/decryption only on user action
- [ ] No warnings or errors

### **Expected:**
✅ All sensitive data encrypted  
✅ No plaintext in storage  
✅ No sensitive data in console  

---

## 🛡️ **Test 8: Security Tests**

### **Network Tab**

1. Open DevTools (F12)
2. Go to **Network** tab
3. Send a payment
4. Check requests

### **Checklist**

- [ ] All requests use HTTPS (not HTTP)
- [ ] No sensitive data in URLs
- [ ] No API keys exposed
- [ ] No wallet addresses in queries
- [ ] Encrypted request bodies (if any)

### **XSS Protection**

1. Try entering `<script>alert('XSS')</script>` in forms
2. Check if executed (should NOT be)

### **Checklist**

- [ ] Script does not execute
- [ ] Input sanitized
- [ ] HTML-escaped properly
- [ ] No console errors

### **Expected:**
✅ HTTPS connections  
✅ No sensitive data exposure  
✅ XSS protection active  

---

## 📱 **Test 9: Responsive Design**

### **Desktop** (1920x1080)
- [ ] All elements visible
- [ ] No horizontal scroll
- [ ] Layout optimal
- [ ] Buttons easily clickable

### **Tablet** (768x1024)
- [ ] Stack properly
- [ ] Touch-friendly buttons
- [ ] Readable text
- [ ] Forms easy to fill

### **Mobile** (375x667)
- [ ] Single column layout
- [ ] Text readable (no zoom needed)
- [ ] Buttons large enough
- [ ] No horizontal scroll
- [ ] Input fields accessible
- [ ] Dark mode readable

### **Expected:**
✅ Responsive on all screen sizes  
✅ Touch-friendly on mobile  
✅ Readable on all devices  

---

## ⚡ **Test 10: Performance**

### **Page Load Time**

```bash
# Using curl
time curl https://remivoya-trust-route.lovable.app > /dev/null

# Or measure in browser DevTools
# Lighthouse score should be 80+
```

### **Checklist**

- [ ] Landing page: < 3 seconds
- [ ] Dashboard: < 5 seconds
- [ ] Form submission: < 2 seconds
- [ ] No lag on clicks
- [ ] Smooth animations

### **Expected:**
✅ Fast load times  
✅ Responsive UI  
✅ No lag  

---

## 🧪 **Test 11: Error Handling**

### **Network Errors**

1. Disconnect internet
2. Try to send payment
3. Reconnect

### **Checklist**

- [ ] Error message displays
- [ ] Clear error text
- [ ] Retry option available
- [ ] No silent failures

### **Invalid Input**

1. Try recipient: `invalid_address`
2. Try amount: `abc123`
3. Try amount: `-100`

### **Checklist**

- [ ] Error messages display
- [ ] Form doesn't submit
- [ ] User can fix and retry
- [ ] No data loss

### **Expected:**
✅ Graceful error handling  
✅ Clear error messages  
✅ User can recover  

---

## 📊 **Test 12: Transaction Verification**

### **On Solscan**

1. After sending payment, get transaction hash
2. Visit: `https://solscan.io/tx/[HASH]?cluster=testnet`

### **Checklist**

- [ ] Transaction visible
- [ ] Status: Success
- [ ] Sender correct
- [ ] Recipient correct
- [ ] Amount correct (USDC)
- [ ] Fee shown (0.001 SOL)
- [ ] Timestamp correct
- [ ] All details immutable

### **Expected:**
✅ Transaction on blockchain  
✅ All details correct  
✅ Immutable forever  

---

## ✅ **Final Testing Checklist**

| Test | Status | Notes |
|------|--------|-------|
| Landing Page | ⬜ | |
| Wallet Connection | ⬜ | |
| Send Payment Form | ⬜ | |
| Test Payment | ⬜ | |
| Request Payment | ⬜ | |
| Dashboard | ⬜ | |
| Encryption | ⬜ | |
| Security | ⬜ | |
| Responsive | ⬜ | |
| Performance | ⬜ | |
| Error Handling | ⬜ | |
| Blockchain Verify | ⬜ | |

**Legend:**
- ⬜ Not tested
- 🟨 In progress
- ✅ Passed
- ❌ Failed

---

## 🐛 **Issue Reporting**

If you find bugs:

1. **Record details:**
   - What were you doing?
   - What happened?
   - What should happen?
   - Browser/device type
   - Screenshot (if possible)

2. **Report on GitHub:**
   - https://github.com/engr-dr-ammad/Remivoya/issues
   - Use template: Bug Report

3. **Include:**
   - Steps to reproduce
   - Expected behavior
   - Actual behavior
   - Console errors (F12 → Console)
   - Transaction hash (if payment-related)

---

## 🎯 **Quick Test (5 minutes)**

If short on time:

1. ✅ Open dApp
2. ✅ Connect wallet
3. ✅ Send 0.01 USDC
4. ✅ Check dashboard
5. ✅ Verify on Solscan

**All pass? → dApp works!** ✅

---

## 🚀 **Advanced Testing**

### **Load Testing**
```bash
# Send 10 rapid transactions
for i in {1..10}; do
  # Send payment programmatically
  curl -X POST https://remivoya-trust-route.lovable.app/api/send \
    -H "Content-Type: application/json" \
    -d '{"amount": 0.01, "recipient": "WALLET_B"}'
done
```

### **Stress Testing**
- Rapid wallet connections
- Multiple browser tabs
- Large transaction amounts
- Slow network simulation

### **Security Testing**
- SQL injection attempts
- XSS payload injection
- CSRF token validation
- API rate limiting

---

## 📞 **Support**

If testing issues:

1. **Check GitHub:** https://github.com/engr-dr-ammad/Remivoya
2. **Read docs:** See DAPP_DEPLOYMENT.md
3. **Report issue:** GitHub Issues
4. **Contact:** Ammad Aslam (email in repo)

---

## ✨ **Summary**

**Complete testing covers:**

✅ UI/UX functionality  
✅ Wallet integration  
✅ Transaction flow  
✅ Blockchain verification  
✅ Security & encryption  
✅ Performance & responsiveness  
✅ Error handling  
✅ Cross-device compatibility  

**Expected Result:** 100% operational dApp ✅

---

**Repository:** https://github.com/engr-dr-ammad/Remivoya  
**dApp URL:** https://remivoya-trust-route.lovable.app  
**Network:** Solana Testnet  
**Status:** Ready for Testing
