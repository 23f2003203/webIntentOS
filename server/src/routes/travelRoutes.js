const express = require('express');
const { z } = require('zod');
const authMiddleware = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validationMiddleware');
const Flight = require('../models/Flight');
const Hotel = require('../models/Hotel');
const Booking = require('../models/Booking');
const Workflow = require('../models/Workflow');
const { createApprovalRequest } = require('../services/approvalService');
const { sendSuccess, sendError } = require('../utils/apiResponse');

const router = express.Router();

router.get('/flights', async (req, res, next) => {
  try {
    const { from, to, maxPrice, airline } = req.query;
    const filter = {};
    if (from && from !== 'All') filter.fromCity = new RegExp(from, 'i');
    if (to && to !== 'All') filter.toCity = new RegExp(to, 'i');
    if (maxPrice) filter.price = { $lte: Number(maxPrice) };
    if (airline && airline !== 'All') filter.airline = new RegExp(airline, 'i');

    const flights = await Flight.find(filter).sort({ price: 1 }).lean();
    return sendSuccess(res, { flights, isSimulated: true });
  } catch (err) {
    next(err);
  }
});

router.get('/hotels', async (req, res, next) => {
  try {
    const { city, maxPrice, minRating, amenity } = req.query;
    const filter = {};
    if (city && city !== 'All') filter.city = new RegExp(city, 'i');
    if (maxPrice) filter.pricePerNight = { $lte: Number(maxPrice) };
    if (minRating) filter.rating = { $gte: Number(minRating) };
    if (amenity) filter.amenities = new RegExp(amenity, 'i');

    const hotels = await Hotel.find(filter).sort({ rating: -1, pricePerNight: 1 }).lean();
    return sendSuccess(res, { hotels, isSimulated: true });
  } catch (err) {
    next(err);
  }
});

const prepareBookingSchema = z.object({
  type: z.enum(['FLIGHT', 'HOTEL']),
  flightId: z.string().optional(),
  hotelId: z.string().optional(),
  passengers: z.number().int().min(1).max(10).optional().default(1),
  guests: z.number().int().min(1).max(10).optional().default(2),
  nights: z.number().int().min(1).max(30).optional().default(3),
  roomType: z.string().optional(),
  travelDate: z.string().optional().default('Next Available'),
});

router.post('/bookings', authMiddleware, validateBody(prepareBookingSchema), async (req, res, next) => {
  try {
    const { type, flightId, hotelId, passengers, guests, nights, roomType, travelDate } = req.body;

    if (type === 'FLIGHT') {
      const flight = await Flight.findById(flightId).lean();
      if (!flight) return sendError(res, 'Flight not found', 404);
      const totalAmount = flight.price * passengers;

      const workflow = await Workflow.create({
        userId: req.user._id,
        name: `Simulated Flight: ${flight.fromCode} → ${flight.toCode}`,
        originalIntent: `Book simulated flight ${flight.airline} ${flight.flightNumber} for ${passengers} pax`,
        category: 'Flight Booking',
        selectedAgents: ['Flight Agent', 'Payment Agent'],
        status: 'Awaiting Approval',
        currentStep: 'Payment Authorization',
        steps: [
          { stepId: 'user_approval', title: 'User Approval', agent: 'Flight Agent', status: 'Awaiting Approval' },
          { stepId: 'payment_authorization', title: 'Payment Authorization', agent: 'Payment Agent', status: 'Awaiting Approval' },
          { stepId: 'execution', title: 'Execution', agent: 'Flight Agent', status: 'Pending' },
          { stepId: 'verification', title: 'Verification', agent: 'Supervisor', status: 'Pending' },
          { stepId: 'completed', title: 'Completed', agent: 'Supervisor', status: 'Pending' },
        ],
      });

      const approval = await createApprovalRequest({
        userId: req.user._id,
        workflowId: workflow._id,
        category: 'CONSEQUENTIAL_ACTION',
        agentName: 'Payment Agent',
        actionType: 'EXECUTE_PAYMENT',
        title: `Confirm Simulated Flight & Payment (₹${totalAmount.toLocaleString('en-IN')})`,
        description: `Authorize Demo Wallet payment for ${flight.airline} ${flight.flightNumber} (${flight.fromCity} → ${flight.toCity}, ${passengers} pax, ${flight.baggageAllowance}).`,
        exactParameters: {
          paymentType: 'FLIGHT_BOOKING',
          flightSelection: {
            flightId: flight._id.toString(),
            airline: flight.airline,
            flightNumber: flight.flightNumber,
            passengers,
            travelDate,
            fareType: flight.fareType,
            totalFlightCost: totalAmount,
          },
          totalAmount,
        },
        itemSummary: `${flight.airline} ${flight.flightNumber} • ${passengers} pax`,
        providerOrMerchant: `${flight.airline} (Simulated)`,
        amount: totalAmount,
        riskLevel: 'HIGH',
      });

      return sendSuccess(res, { approval, workflow }, 'Flight booking prepared and awaiting explicit approval', 201);
    }

    const hotel = await Hotel.findById(hotelId).lean();
    if (!hotel) return sendError(res, 'Hotel not found', 404);
    const chosenRoom = roomType || hotel.roomTypes?.[0]?.name || 'Standard Room';
    const rate = hotel.roomTypes?.find((r) => r.name === chosenRoom)?.pricePerNight || hotel.pricePerNight;
    const totalAmount = rate * nights;

    const workflow = await Workflow.create({
      userId: req.user._id,
      name: `Simulated Hotel: ${hotel.name}`,
      originalIntent: `Reserve ${hotel.name} for ${nights} nights (${guests} guests)`,
      category: 'Hotel Booking',
      selectedAgents: ['Hotel Agent', 'Payment Agent'],
      status: 'Awaiting Approval',
      currentStep: 'Payment Authorization',
      steps: [
        { stepId: 'user_approval', title: 'User Approval', agent: 'Hotel Agent', status: 'Awaiting Approval' },
        { stepId: 'payment_authorization', title: 'Payment Authorization', agent: 'Payment Agent', status: 'Awaiting Approval' },
        { stepId: 'execution', title: 'Execution', agent: 'Hotel Agent', status: 'Pending' },
        { stepId: 'verification', title: 'Verification', agent: 'Supervisor', status: 'Pending' },
        { stepId: 'completed', title: 'Completed', agent: 'Supervisor', status: 'Pending' },
      ],
    });

    const approval = await createApprovalRequest({
      userId: req.user._id,
      workflowId: workflow._id,
      category: 'CONSEQUENTIAL_ACTION',
      agentName: 'Payment Agent',
      actionType: 'EXECUTE_PAYMENT',
      title: `Confirm Simulated Hotel & Payment (₹${totalAmount.toLocaleString('en-IN')})`,
      description: `Authorize Demo Wallet payment for ${hotel.name} (${chosenRoom}, ${nights} nights, ${guests} guests). ${hotel.cancellationPolicy}.`,
      exactParameters: {
        paymentType: 'HOTEL_BOOKING',
        hotelSelection: {
          hotelId: hotel._id.toString(),
          hotelName: hotel.name,
          nights,
          guests,
          roomType: chosenRoom,
          totalHotelCost: totalAmount,
        },
        totalAmount,
      },
      itemSummary: `${hotel.name} • ${nights} nights • ${chosenRoom}`,
      providerOrMerchant: hotel.name,
      amount: totalAmount,
      riskLevel: 'HIGH',
    });

    return sendSuccess(res, { approval, workflow }, 'Hotel reservation prepared and awaiting explicit approval', 201);
  } catch (err) {
    next(err);
  }
});

router.get('/bookings', authMiddleware, async (req, res, next) => {
  try {
    const bookings = await Booking.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean();
    return sendSuccess(res, { bookings });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
