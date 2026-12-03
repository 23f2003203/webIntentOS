const Hotel = require('../models/Hotel');
const Booking = require('../models/Booking');
const { generateReferenceId } = require('../utils/idempotency');

async function searchHotels({ city = '', maxPricePerNight = null, minRating = 0, amenities = [], limit = 6 }) {
  const filter = {};
  if (city) filter.city = new RegExp(`^${city}$`, 'i');
  if (maxPricePerNight && Number(maxPricePerNight) > 0) {
    filter.pricePerNight = { $lte: Number(maxPricePerNight) };
  }
  if (minRating && Number(minRating) > 0) {
    filter.rating = { $gte: Number(minRating) };
  }
  if (Array.isArray(amenities) && amenities.length > 0) {
    filter.amenities = { $all: amenities.map((a) => new RegExp(a, 'i')) };
  }

  const hotels = await Hotel.find(filter).sort({ rating: -1, pricePerNight: 1 }).limit(limit).lean();
  return { hotels, isSimulated: true };
}

async function createConfirmedHotelBooking({
  userId,
  workflowId = null,
  hotelId,
  nights = 3,
  guests = 2,
  roomType = 'Standard Room',
  checkIn = 'Next Available',
  totalAmount,
  paymentTransactionId,
}) {
  const hotel = await Hotel.findById(hotelId).lean();
  if (!hotel) throw new Error('Hotel record not found');

  const booking = await Booking.create({
    userId,
    bookingRef: generateReferenceId('HTL'),
    workflowId,
    type: 'HOTEL',
    hotelId: hotel._id,
    details: {
      hotelName: hotel.name,
      city: hotel.city,
      location: hotel.location,
      nights,
      guests,
      roomType,
      checkIn,
      checkInTime: hotel.checkInTime,
      checkOutTime: hotel.checkOutTime,
      cancellationPolicy: hotel.cancellationPolicy,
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
  searchHotels,
  createConfirmedHotelBooking,
};
