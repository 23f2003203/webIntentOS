function routeDomainAgents(parsedIntent) {
  const { category, requiredActions } = parsedIntent;
  const agents = new Set();

  if (category === 'Shopping') {
    agents.add('Shopping Agent');
  } else if (category === 'Flight Booking') {
    agents.add('Flight Agent');
  } else if (category === 'Hotel Booking') {
    agents.add('Hotel Agent');
  } else if (category === 'Travel Planning' || category === 'Multi-Agent Tasks') {
    agents.add('Flight Agent');
    agents.add('Hotel Agent');
    agents.add('Payment Agent');
  } else if (category === 'Payments' || category === 'Transaction Checking') {
    agents.add('Payment Agent');
  } else if (category === 'Order Tracking') {
    agents.add('Shopping Agent');
    agents.add('Flight Agent');
  }

  if (requiredActions.includes('PREPARE_PAYMENT')) {
    agents.add('Payment Agent');
  }

  if (agents.size === 0) {
    agents.add('Shopping Agent');
  }

  return Array.from(agents);
}

module.exports = { routeDomainAgents };
