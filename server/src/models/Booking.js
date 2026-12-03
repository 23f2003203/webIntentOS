const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    bookingRef: {
      type: String,
      required: true,
      unique: true,
    },
    workflowId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workflow',
      default: null,
    },
    type: {
      type: String,
      enum: ['FLIGHT', 'HOTEL', 'PACKAGE'],
      required: true,
    },
    flightId: { type: mongoose.Schema.Types.ObjectId, ref: 'Flight', default: null },
    hotelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hotel', default: null },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentTransactionId: { type: String, default: '' },
    status: {
      type: String,
      enum: ['PREPARED', 'AWAITING_PAYMENT', 'CONFIRMED', 'CANCELLED', 'FAILED'],
      default: 'PREPARED',
      index: true,
    },
    isSimulated: { type: Boolean, default: true },
    verifiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);
