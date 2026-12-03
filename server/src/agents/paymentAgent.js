const Execution = require('../models/Execution');
const { invokeTool } = require('../tools/registry');
const { emitToUser } = require('../services/socketService');
const { recordAudit } = require('../services/auditService');

async function runPaymentAgent({ userId, workflowId, mode = 'CHECK_WALLET', proposedAmount = 0 }) {
  const startedAt = Date.now();
  const exec = await Execution.create({
    userId,
    workflowId,
    agentName: 'Payment Agent',
    action: mode,
    input: { proposedAmount },
    status: 'RUNNING',
  });

  emitToUser(userId, 'agent:status', {
    agentName: 'Payment Agent',
    status: 'Working',
    activity: 'Checking Demo Wallet balance and ledger status',
    workflowId,
  });

  try {
    const summary = await invokeTool('check_wallet', { userId });
    const balance = summary.wallet.balance;
    const sufficient = proposedAmount > 0 ? balance >= proposedAmount : true;

    exec.status = 'COMPLETED';
    exec.output = {
      balance,
      sufficient,
      recentCount: summary.recentTransactions.length,
    };
    exec.durationMs = Date.now() - startedAt;
    await exec.save();

    await recordAudit({
      userId,
      workflowId,
      agent: 'Payment Agent',
      action: 'WALLET_AND_TRANSACTIONS_CHECKED',
      status: 'SUCCESS',
      description: `Checked Demo Wallet balance: ₹${balance.toLocaleString('en-IN')}`,
      metadata: { balance, proposedAmount, sufficient },
    });

    emitToUser(userId, 'agent:status', {
      agentName: 'Payment Agent',
      status: 'Completed',
      activity: `Demo Wallet Balance: ₹${balance.toLocaleString('en-IN')}`,
      workflowId,
    });

    return {
      status: 'COMPLETED',
      result: {
        walletBalance: balance,
        currency: summary.wallet.currency,
        totalCredited: summary.wallet.totalCredited,
        totalDebited: summary.wallet.totalDebited,
        transactionCount: summary.transactionCount,
        recentTransactions: summary.recentTransactions,
        sufficientForProposed: sufficient,
        shortfall: sufficient ? 0 : proposedAmount - balance,
      },
      proposedActions: proposedAmount > 0 && sufficient ? ['PREPARE_PAYMENT_APPROVAL'] : [],
      requiredApprovals: proposedAmount > 0 ? ['EXECUTE_PAYMENT'] : [],
      errors:
        proposedAmount > 0 && !sufficient
          ? [
              `Insufficient Demo Wallet balance: need ₹${proposedAmount.toLocaleString('en-IN')}, available ₹${balance.toLocaleString('en-IN')}.`,
            ]
          : [],
      nextSteps:
        proposedAmount > 0 && !sufficient
          ? ['Top up Demo Wallet before authorizing payment']
          : ['Review payment summary and authorize in Approval Center'],
    };
  } catch (err) {
    exec.status = 'FAILED';
    exec.error = err.message;
    exec.durationMs = Date.now() - startedAt;
    await exec.save();

    return {
      status: 'FAILED',
      result: null,
      proposedActions: [],
      requiredApprovals: [],
      errors: [err.message],
      nextSteps: ['Check wallet service'],
    };
  }
}

module.exports = { runPaymentAgent };
