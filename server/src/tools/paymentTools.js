const { getWalletSummary, debitWallet } = require('../services/walletService');

async function checkWalletAndTransactions(userId) {
  return getWalletSummary(userId);
}

async function executeSimulatedDebit({
  userId,
  amount,
  description,
  referenceId,
  workflowId = null,
  idempotencyKey,
  metadata = {},
}) {
  return debitWallet({
    userId,
    amount,
    description,
    referenceId,
    agentName: 'Payment Agent',
    workflowId,
    idempotencyKey,
    metadata,
  });
}

module.exports = {
  checkWalletAndTransactions,
  executeSimulatedDebit,
};
