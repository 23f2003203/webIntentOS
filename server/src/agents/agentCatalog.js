const Execution = require('../models/Execution');

const AGENT_DEFINITIONS = [
  {
    id: 'shopping-agent',
    name: 'Shopping Agent',
    role: 'Product Discovery, Comparison & Cart Preparation',
    description: 'Searches the product catalogue, compares specs & prices, and requests approval before modifying your cart or orders.',
    permittedTools: ['search_products', 'add_to_cart'],
    requiresApprovalFor: ['Add to Cart', 'Place Order'],
  },
  {
    id: 'flight-agent',
    name: 'Flight Agent',
    role: 'Simulated Flight Search & Booking Preparation',
    description: 'Searches simulated domestic Indian flights, compares fares & baggage, and prepares bookings pending confirmation.',
    permittedTools: ['search_flights', 'create_flight_booking'],
    requiresApprovalFor: ['Select Flight', 'Book Flight'],
  },
  {
    id: 'hotel-agent',
    name: 'Hotel Agent',
    role: 'Simulated Hotel Search & Reservation Preparation',
    description: 'Finds simulated hotels by city, budget, rating, and amenities; calculates multi-night totals; prepares reservations.',
    permittedTools: ['search_hotels', 'create_hotel_booking'],
    requiresApprovalFor: ['Select Hotel', 'Book Hotel'],
  },
  {
    id: 'payment-agent',
    name: 'Payment Agent',
    role: 'Demo Wallet Inspection & Payment Authorization',
    description: 'Reads Demo Wallet balances via Wallet Service, checks sufficiency, and prepares payment approvals without direct ledger writes.',
    permittedTools: ['check_wallet', 'execute_simulated_payment'],
    requiresApprovalFor: ['Execute Payment'],
  },
];

async function getAgentRosterForUser(userId) {
  const executions = await Execution.find({ userId }).sort({ createdAt: -1 }).limit(100).lean();

  return AGENT_DEFINITIONS.map((def) => {
    const agentExecs = executions.filter((e) => e.agentName === def.name);
    const completedTasks = agentExecs.filter((e) => e.status === 'COMPLETED').length;
    const latest = agentExecs[0] || null;

    let status = 'Available';
    if (latest) {
      if (latest.status === 'RUNNING') status = 'Working';
      else if (latest.status === 'AWAITING_APPROVAL') status = 'Awaiting Approval';
      else if (latest.status === 'FAILED') status = 'Failed';
      else if (latest.status === 'COMPLETED') status = 'Completed';
    }

    return {
      ...def,
      status,
      currentActivity: latest ? latest.action.replace(/_/g, ' ') : 'Idle and ready for intent delegation',
      completedTasks,
      lastActiveAt: latest ? latest.createdAt : null,
      recentExecutions: agentExecs.slice(0, 5),
    };
  });
}

module.exports = { AGENT_DEFINITIONS, getAgentRosterForUser };
