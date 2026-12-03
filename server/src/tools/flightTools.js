const Flight = require('../models/Flight');
const Booking = require('../models/Booking');
const { generateReferenceId } = require('../utils/idempotency');

async function searchFlights({ fromCity = '', toCity = '', maxPrice = null, airline = '', limit = 6 }) {
  const filter = {};
  if (fromCity) filter.fromCity = new RegExp(`^${fromCity}$`, 'i');
  if (toCity) filter.toCity = new RegExp(`^${toCity}$`, 'i');
  if (maxPrice && Number(maxPrice) > 0) filter.price = { $lte: Number(maxPrice) };
  if (airline) filter.airline = new RegExp(airline, 'i');

  const flights = await Flight.find(filter).sort({ price: 1, durationMinutes: 1 }).limit(limit).lean();
  return { flights, isSimulated: true };
}

async function createConfirmedFlightBooking({
  userId,
  workflowId = null,
  flightId,
  passengers = 1,
  travelDate = 'Next Available',
  fareType = 'Economy (Simulated)',
  totalAmount,
  paymentTransactionId,
}) {
  const flight = await Flight.findById(flightId).lean();
  if (!flight) throw new Error('Flight record not found');

  const booking = await Booking.create({
    userId,
    bookingRef: generateReferenceId('FLT'),
    workflowId,
    type: 'FLIGHT',
    flightId: flight._id,
    details: {
      airline: flight.airline,
      flightNumber: flight.flightNumber,
      fromCity: flight.fromCity,
      fromCode: flight.fromCode,
      toCity: flight.toCity,
      toCode: flight.toCode,
      departureTime: flight.departureTime,
      arrivalTime: flight.arrivalTime,
      duration: flight.duration,
      baggageAllowance: flight.baggageAllowance,
      passengers,
      travelDate,
      fareType,
    },
    totalAmount,
    paymentTransactionId,
    status: 'CONFIRMED',
    isSimulated: true,
    verifiedAt: new Date(),
  });

  return booking;
}

module.exports = {
  searchFlights,
  createConfirmedFlightBooking,
};
