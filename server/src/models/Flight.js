const mongoose = require('mongoose');

const flightSchema = new mongoose.Schema(
  {
    airline: { type: String, required: true, index: true },
    flightNumber: { type: String, required: true, unique: true },
    fromCity: { type: String, required: true, index: true },
    fromCode: { type: String, required: true },
    toCity: { type: String, required: true, index: true },
    toCode: { type: String, required: true },
    departureTime: { type: String, required: true },
    arrivalTime: { type: String, required: true },
    duration: { type: String, required: true },
    durationMinutes: { type: Number, required: true },
    stops: { type: Number, default: 0 },
    price: { type: Number, required: true, min: 0, index: true },
    baggageAllowance: { type: String, default: '15 kg Check-in + 7 kg Cabin' },
    seatAvailability: { type: Number, default: 24 },
    fareType: { type: String, default: 'Standard Economy' },
    isSimulated: { type: Boolean, default: true },
  },
  { timestamps: true }
);

flightSchema.index({ fromCity: 1, toCity: 1, price: 1 });

module.exports = mongoose.model('Flight', flightSchema);
