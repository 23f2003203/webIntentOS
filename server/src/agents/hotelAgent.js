const Execution = require('../models/Execution');
const { invokeTool } = require('../tools/registry');
const { emitToUser } = require('../services/socketService');
const { recordAudit } = require('../services/auditService');

async function runHotelAgent({ userId, workflowId, parsedIntent }) {
  const startedAt = Date.now();
  const city = parsedIntent.entities?.toCity || parsedIntent.entities?.city || '';
  const nights = parsedIntent.entities?.nights || parsedIntent.dates?.durationDays || 3;
  const guests = parsedIntent.entities?.guests || parsedIntent.entities?.passengers || 2;
  const maxPrice = parsedIntent.category === 'Hotel Booking' ? parsedIntent.budget : null;

  const exec = await Execution.create({
    userId,
    workflowId,
    agentName: 'Hotel Agent',
    action: 'SEARCH_HOTELS',
    input: { city, nights, guests, maxPrice, amenities: parsedIntent.entities?.amenities },
    status: 'RUNNING',
  });

  emitToUser(userId, 'agent:status', {
    agentName: 'Hotel Agent',
    status: 'Working',
    activity: `Searching simulated hotels in ${city || 'popular cities'}`,
    workflowId,
  });

  try {
    const { hotels } = await invokeTool('search_hotels', {
      city,
      maxPricePerNight: maxPrice,
      amenities: parsedIntent.entities?.amenities || [],
      limit: 6,
    });

    const enriched = hotels.map((h) => ({
      ...h,
      nights,
      guests,
      totalHotelCost: h.pricePerNight * nights,
    }));

    exec.status = 'COMPLETED';
    exec.output = { count: enriched.length, city, nights };
    exec.durationMs = Date.now() - startedAt;
    await exec.save();

    await recordAudit({
      userId,
      workflowId,
      agent: 'Hotel Agent',
      action: 'HOTELS_SEARCHED',
      status: 'SUCCESS',
      description: `Found ${enriched.length} simulated hotels in ${city || 'All Cities'}`,
      metadata: { count: enriched.length, nights, guests },
    });

    emitToUser(userId, 'agent:status', {
      agentName: 'Hotel Agent',
      status: enriched.length > 0 ? 'Awaiting Approval' : 'Completed',
      activity: `Found ${enriched.length} simulated hotels (${nights} nights)`,
      workflowId,
    });

    return {
      status: 'COMPLETED',
      result: { hotels: enriched, nights, guests, isSimulated: true },
      proposedActions: enriched.length > 0 ? ['SELECT_HOTEL'] : [],
      requiredApprovals: enriched.length > 0 ? ['SELECT_HOTEL', 'BOOK_HOTEL'] : [],
      errors: enriched.length === 0 ? [`No simulated hotels matched in ${city || 'the selected city'}.`] : [],
      nextSteps: enriched.length > 0 ? ['Select preferred hotel for approval'] : ['Adjust city or budget'],
    };
  } catch (err) {
    exec.status = 'FAILED';
    exec.error = err.message;
    exec.durationMs = Date.now() - startedAt;
    await exec.save();

    emitToUser(userId, 'agent:status', {
      agentName: 'Hotel Agent',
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
      nextSteps: ['Retry hotel search'],
    };
  }
}

module.exports = { runHotelAgent };
