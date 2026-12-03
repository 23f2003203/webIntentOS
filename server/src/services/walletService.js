const mongoose = require('mongoose');
const Wallet = require('../models/Wallet');
const WalletTransaction = require('../models/WalletTransaction');
const { canUseTransactions } = require('../config/db');
const { generateIdempotencyKey, generateReferenceId } = require('../utils/idempotency');
const { recordAudit } = require('./auditService');
const { emitToUser } = require('./socketService');

async function getOrCreateWallet(userId) {
  let wallet = await Wallet.findOne({ userId });
  if (!wallet) {
    wallet = await Wallet.create({
      userId,
      balance: 0,
      currency: 'INR',
      totalCredited: 0,
      totalDebited: 0,
      isDemo: true,
    });
  }
  return wallet;
}

async function getWalletSummary(userId) {
  const wallet = await getOrCreateWallet(userId);
  const recentTransactions = await WalletTransaction.find({ userId })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();
  const transactionCount = await WalletTransaction.countDocuments({ userId });

  return {
    wallet,
    recentTransactions,
    transactionCount,
  };
}

async function creditWallet({
  userId,
  amount,
  description = 'Simulated Demo Wallet Top-Up',
  referenceId = '',
  agentName = 'Wallet Service',
  workflowId = null,
  idempotencyKey = generateIdempotencyKey('credit'),
  metadata = {},
}) {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0 || numericAmount > 500000) {
    const err = new Error('Top-up amount must be between ₹1 and ₹5,00,000');
    err.statusCode = 400;
    throw err;
  }

  // Idempotency check
  const existingTx = await WalletTransaction.findOne({ userId, idempotencyKey });
  if (existingTx) {
    const wallet = await getOrCreateWallet(userId);
    return { wallet, transaction: existingTx, duplicate: true };
  }

  await getOrCreateWallet(userId);
  const session = canUseTransactions() ? await mongoose.startSession() : null;

  try {
    if (session) session.startTransaction();

    const updatedWallet = await Wallet.findOneAndUpdate(
      { userId },
      {
        $inc: {
          balance: numericAmount,
          totalCredited: numericAmount,
        },
      },
      { new: true, session: session || undefined }
    );

    const tx = await WalletTransaction.create(
      [
        {
          userId,
          walletId: updatedWallet._id,
          transactionId: generateReferenceId('TXN'),
          type: 'CREDIT',
          amount: numericAmount,
          currency: 'INR',
          description: `${description} (Simulated)`,
          referenceId: referenceId || generateReferenceId('TOPUP'),
          agentName,
          workflowId,
          status: 'COMPLETED',
          idempotencyKey,
          balanceAfter: updatedWallet.balance,
          isSimulated: true,
          metadata,
        },
      ],
      { session: session || undefined }
    );

    if (session) await session.commitTransaction();

    const transaction = tx[0];
    await recordAudit({
      userId,
      workflowId,
      agent: agentName,
      action: 'WALLET_CREDIT_EXECUTED',
      status: 'SUCCESS',
      description: `Credited ₹${numericAmount.toLocaleString('en-IN')} to demo wallet`,
      metadata: { transactionId: transaction.transactionId, balanceAfter: updatedWallet.balance },
    });

    emitToUser(userId, 'wallet:update', {
      balance: updatedWallet.balance,
      totalCredited: updatedWallet.totalCredited,
      totalDebited: updatedWallet.totalDebited,
      latestTransaction: transaction,
    });

    return { wallet: updatedWallet, transaction, duplicate: false };
  } catch (err) {
    if (session) await session.abortTransaction();
    throw err;
  } finally {
    if (session) session.endSession();
  }
}

async function debitWallet({
  userId,
  amount,
  description,
  referenceId,
  agentName = 'Payment Agent',
  workflowId = null,
  idempotencyKey,
  metadata = {},
}) {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    const err = new Error('Debit amount must be greater than zero');
    err.statusCode = 400;
    throw err;
  }

  if (!idempotencyKey) {
    const err = new Error('Idempotency key is required for wallet debits');
    err.statusCode = 400;
    throw err;
  }

  // Prevent duplicate payment execution
  const existingTx = await WalletTransaction.findOne({ userId, idempotencyKey });
  if (existingTx) {
    if (existingTx.status === 'COMPLETED') {
      const wallet = await getOrCreateWallet(userId);
      return { wallet, transaction: existingTx, duplicate: true };
    }
    const err = new Error(`Duplicate payment request blocked (prior status: ${existingTx.status})`);
    err.statusCode = 409;
    throw err;
  }

  const wallet = await getOrCreateWallet(userId);
  if (wallet.balance < numericAmount) {
    await recordAudit({
      userId,
      workflowId,
      agent: agentName,
      action: 'WALLET_DEBIT_INSUFFICIENT_BALANCE',
      status: 'FAILED',
      description: `Insufficient balance: required ₹${numericAmount}, available ₹${wallet.balance}`,
      metadata: { required: numericAmount, available: wallet.balance, referenceId },
    });
    const err = new Error(
      `Insufficient Demo Wallet balance. Required ₹${numericAmount.toLocaleString('en-IN')}, available ₹${wallet.balance.toLocaleString('en-IN')}.`
    );
    err.statusCode = 400;
    err.code = 'INSUFFICIENT_BALANCE';
    throw err;
  }

  const session = canUseTransactions() ? await mongoose.startSession() : null;

  try {
    if (session) session.startTransaction();

    // Atomic conditional debit enforcing non-negative balance
    const updatedWallet = await Wallet.findOneAndUpdate(
      { userId, balance: { $gte: numericAmount } },
      {
        $inc: {
          balance: -numericAmount,
          totalDebited: numericAmount,
        },
      },
      { new: true, session: session || undefined }
    );

    if (!updatedWallet) {
      if (session) await session.abortTransaction();
      const err = new Error('Insufficient balance during atomic debit check');
      err.statusCode = 400;
      err.code = 'INSUFFICIENT_BALANCE';
      throw err;
    }

    let transaction;
    try {
      const created = await WalletTransaction.create(
        [
          {
            userId,
            walletId: updatedWallet._id,
            transactionId: generateReferenceId('TXN'),
            type: 'DEBIT',
            amount: numericAmount,
            currency: 'INR',
            description: `${description} (Simulated)`,
            referenceId: referenceId || generateReferenceId('PAY'),
            agentName,
            workflowId,
            status: 'COMPLETED',
            idempotencyKey,
            balanceAfter: updatedWallet.balance,
            isSimulated: true,
            metadata,
          },
        ],
        { session: session || undefined }
      );
      transaction = created[0];
    } catch (ledgerErr) {
      // Compensating rollback if standalone MongoDB ledger write failed after atomic wallet update
      if (!session) {
        await Wallet.updateOne(
          { _id: updatedWallet._id },
          { $inc: { balance: numericAmount, totalDebited: -numericAmount } }
        );
      }
      throw ledgerErr;
    }

    if (session) await session.commitTransaction();

    await recordAudit({
      userId,
      workflowId,
      agent: agentName,
      action: 'WALLET_DEBIT_EXECUTED',
      status: 'SUCCESS',
      description: `Debited ₹${numericAmount.toLocaleString('en-IN')} (${description})`,
      metadata: {
        transactionId: transaction.transactionId,
        balanceAfter: updatedWallet.balance,
        referenceId,
      },
    });

    emitToUser(userId, 'wallet:update', {
      balance: updatedWallet.balance,
      totalCredited: updatedWallet.totalCredited,
      totalDebited: updatedWallet.totalDebited,
      latestTransaction: transaction,
    });

    return { wallet: updatedWallet, transaction, duplicate: false };
  } catch (err) {
    if (session) {
      try {
        await session.abortTransaction();
      } catch {
        // ignore abort errors
      }
    }
    throw err;
  } finally {
    if (session) session.endSession();
  }
}

module.exports = {
  getOrCreateWallet,
  getWalletSummary,
  creditWallet,
  debitWallet,
};
