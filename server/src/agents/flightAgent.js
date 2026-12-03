const Execution = require('../models/Execution');
const Booking = require('../models/Booking');
const { invokeTool } = require('../tools/registry');
const { emitToUser } = require('../services/socketService');
const { recordAudit } = require('../services/auditService');

async function runFlightAgent({ userId, workflowId, parsedIntent }) {
  const startedAt = Date.now();
  const exec = await Execution.create({
    userId,
    workflowId,
    agentName: 'Flight Agent',
    action: parsedIntent.category === 'Order Tracking' ? 'TRACK_FLIGHT_BOOKINGS' : 'SEARCH_FLIGHTS',
    input: parsedIntent.entities,
    status: 'RUNNING',
  });

  emitToUser(userId, 'agent:status', {
    agentName: 'Flight Agent',
    status: 'Working',
    activity: `Searching flights ${parsedIntent.entities?.fromCity || ''} → ${parsedIntent.entities?.toCity || ''}`,
    workflowId,
  });

  try {
    if (parsedIntent.category === 'Order Tracking') {
      const bookings = await Booking.find({ userId, type: 'FLIGHT' }).sort({ createdAt: -1 }).limit(10).lean();
      exec.status = 'COMPLETED';
      exec.output = { bookingsCount: bookings.length };
      exec.durationMs = Date.now() - startedAt;
      await exec.save();

      return {
        status: 'COMPLETED',
        result: { bookings },
        proposedActions: [],
        requiredApprovals: [],
        errors: [],
        nextSteps: ['Display flight bookings'],
      };
    }

    const fromCity = parsedIntent.entities?.fromCity || '';
    const toCity = parsedIntent.entities?.toCity || '';
    const passengers = parsedIntent.entities?.passengers || 1;

    const { flights } = await invokeTool('search_flights', {
      fromCity,
      toCity,
      maxPrice: null,
      limit: 6,
    });

    const enriched = flights.map((f) => ({
      ...f,
      passengers,
      totalFlightCost: f.price * passengers,
      travelDate: parsedIntent.entities?.travelDate || 'Next Available',
    }));

    exec.status = 'COMPLETED';
    exec.output = { count: enriched.length, fromCity, toCity };
    exec.durationMs = Date.now() - startedAt;
    await exec.save();

    await recordAudit({
      userId,
      workflowId,
      agent: 'Flight Agent',
      action: 'FLIGHTS_SEARCHED',
      status: 'SUCCESS',
      description: `Found ${enriched.length} simulated flights (${fromCity || 'Any'} → ${toCity || 'Any'})`,
      metadata: { count: enriched.length, passengers },
    });

    emitToUser(userId, 'agent:status', {
      agentName: 'Flight Agent',
      status: enriched.length > 0 ? 'Awaiting Approval' : 'Completed',
      activity: `Found ${enriched.length} simulated flight options`,
      workflowId,
    });

    return {
      status: 'COMPLETED',
      result: { flights: enriched, isSimulated: true },
      proposedActions: enriched.length > 0 ? ['SELECT_FLIGHT'] : [],
      requiredApprovals: enriched.length > 0 ? ['SELECT_FLIGHT', 'BOOK_FLIGHT'] : [],
      errors: enriched.length === 0 ? [`No simulated flights found for ${fromCity} → ${toCity}.`] : [],
      nextSteps: enriched.length > 0 ? ['Select preferred flight for approval'] : ['Try another route'],
    };
  } catch (err) {
    exec.status = 'FAILED';
    exec.error = err.message;
    exec.durationMs = Date.now() - startedAt;
    await exec.save();

    emitToUser(userId, 'agent:status', {
      agentName: 'Flight Agent',
      status: 'Failed',
      activity: err.message,
      workflowId,
    });

    return {
      status: 'FAILED',
      result: null,
      proposedActions: [],
      requiredApprovals: [],
      errors: [err.message],
      nextSteps: ['Retry flight search'],
    };
  }
}

module.exports = { runFlightAgent };
