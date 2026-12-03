const mongoose = require('mongoose');

const hotelSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, index: true },
    city: { type: String, required: true, index: true },
    location: { type: String, required: true },
    description: { type: String, required: true },
    image: { type: String, required: true },
    rating: { type: Number, min: 0, max: 5, default: 4.3, index: true },
    pricePerNight: { type: Number, required: true, min: 0, index: true },
    availableRooms: { type: Number, default: 12 },
    roomTypes: [
      {
        name: { type: String, required: true },
        pricePerNight: { type: Number, required: true },
        capacity: { type: Number, default: 2 },
      },
    ],
    amenities: [{ type: String }],
    checkInTime: { type: String, default: '14:00' },
    checkOutTime: { type: String, default: '11:00' },
    cancellationPolicy: { type: String, default: 'Free cancellation up to 24 hours before check-in (Simulated)' },
    isSimulated: { type: Boolean, default: true },
  },
  { timestamps: true }
);

hotelSchema.index({ city: 1, pricePerNight: 1, rating: -1 });

module.exports = mongoose.model('Hotel', hotelSchema);
