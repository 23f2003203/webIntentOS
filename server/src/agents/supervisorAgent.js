const { runShoppingAgent } = require('./shoppingAgent');
const { runFlightAgent } = require('./flightAgent');
const { runHotelAgent } = require('./hotelAgent');
const { runPaymentAgent } = require('./paymentAgent');

async function coordinateAgents({ userId, workflowId, parsedIntent, selectedAgents }) {
  const tasks = [];
  const agentNames = [];

  if (selectedAgents.includes('Shopping Agent')) {
    agentNames.push('Shopping Agent');
    tasks.push(runShoppingAgent({ userId, workflowId, parsedIntent }));
  }

  if (selectedAgents.includes('Flight Agent')) {
    agentNames.push('Flight Agent');
    tasks.push(runFlightAgent({ userId, workflowId, parsedIntent }));
  }

  if (selectedAgents.includes('Hotel Agent')) {
    agentNames.push('Hotel Agent');
    tasks.push(runHotelAgent({ userId, workflowId, parsedIntent }));
  }

  if (selectedAgents.includes('Payment Agent')) {
    agentNames.push('Payment Agent');
    tasks.push(runPaymentAgent({ userId, workflowId, mode: 'CHECK_WALLET', proposedAmount: 0 }));
  }

  // Independent read-only agent searches run in parallel!
  const settled = await Promise.all(tasks);
  const results = {};
  agentNames.forEach((name, idx) => {
    results[name] = settled[idx];
  });

  return results;
}

module.exports = { coordinateAgents };
