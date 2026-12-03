const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const WalletTransaction = require('../models/WalletTransaction');
const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');
const { generateIdempotencyKey, generateReferenceId } = require('../utils/idempotency');

async function seedDemoUser() {
  const demoEmail = 'demo@webintentos.ai';
  let user = await User.findOne({ email: demoEmail });

  if (!user) {
    const passwordHash = await bcrypt.hash('Demo@1234', 10);
    user = await User.create({
      name: 'Aarav Sharma',
      email: demoEmail,
      passwordHash,
      isDemoAccount: true,
    });
    console.log('[Seed] Created demo user: demo@webintentos.ai / Demo@1234');
  }

  let wallet = await Wallet.findOne({ userId: user._id });
  if (!wallet) {
    wallet = await Wallet.create({
      userId: user._id,
      balance: 25000,
      currency: 'INR',
      totalCredited: 25000,
      totalDebited: 0,
      isDemo: true,
    });

    await WalletTransaction.create({
      userId: user._id,
      walletId: wallet._id,
      transactionId: generateReferenceId('TXN'),
      type: 'CREDIT',
      amount: 25000,
      currency: 'INR',
      description: 'Initial Demo Wallet Credit (Simulated Hackathon Balance)',
      referenceId: 'DEMO-INIT-25000',
      agentName: 'Wallet Service',
      status: 'COMPLETED',
      idempotencyKey: generateIdempotencyKey('demo_init'),
      balanceAfter: 25000,
      isSimulated: true,
      metadata: { source: 'hackathon_seed' },
    });

    await AuditLog.create({
      userId: user._id,
      agent: 'Wallet Service',
      action: 'DEMO_WALLET_INITIALIZED',
      status: 'SUCCESS',
      description: 'Initialized simulated demo wallet with ₹25,000 balance',
      metadata: { balance: 25000, currency: 'INR' },
    });

    await Notification.create({
      userId: user._id,
      type: 'INFO',
      title: 'Welcome to WebIntentOS',
      message: 'Your simulated Demo Wallet is ready with ₹25,000. Try submitting an intent in the Intent Console!',
    });

    console.log('[Seed] Initialized demo wallet with ₹25,000 and consistent ledger entry');
  }

  return user;
}

module.exports = { seedDemoUser };
