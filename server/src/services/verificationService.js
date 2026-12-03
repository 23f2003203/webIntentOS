const Cart = require('../models/Cart');
const Wallet = require('../models/Wallet');
const WalletTransaction = require('../models/WalletTransaction');
const Booking = require('../models/Booking');
const Order = require('../models/Order');

async function verifyCartItem(userId, productId, minQuantity = 1) {
  const cart = await Cart.findOne({ userId }).lean();
  if (!cart) {
    return { verified: false, reason: 'Cart record not found in MongoDB' };
  }
  const item = cart.items.find((i) => i.productId.toString() === productId.toString());
  if (!item || item.quantity < minQuantity) {
    return { verified: false, reason: 'Expected product was not found in persisted Cart' };
  }
  return {
    verified: true,
    details: {
      cartId: cart._id,
      productId: item.productId,
      quantity: item.quantity,
      totalItemsInCart: cart.items.reduce((sum, i) => sum + i.quantity, 0),
    },
  };
}

async function verifyPayment(userId, transactionId, expectedAmount) {
  const tx = await WalletTransaction.findOne({ userId, transactionId }).lean();
  if (!tx) {
    return { verified: false, reason: 'Transaction ledger record not found' };
  }
  if (tx.status !== 'COMPLETED' || tx.amount !== Number(expectedAmount)) {
    return { verified: false, reason: 'Transaction status or amount mismatch' };
  }
  const wallet = await Wallet.findOne({ userId }).lean();
  if (!wallet || wallet.balance < 0) {
    return { verified: false, reason: 'Wallet state invalid after transaction' };
  }
  return {
    verified: true,
    details: {
      transactionId: tx.transactionId,
      amount: tx.amount,
      status: tx.status,
      balanceAfter: wallet.balance,
    },
  };
}

async function verifyBooking(userId, bookingId, expectedPaymentTxId) {
  const booking = await Booking.findOne({ _id: bookingId, userId }).lean();
  if (!booking) {
    return { verified: false, reason: 'Booking record not found in MongoDB' };
  }
  if (booking.status !== 'CONFIRMED' || booking.paymentTransactionId !== expectedPaymentTxId) {
    return { verified: false, reason: 'Booking confirmation or payment reference mismatch' };
  }
  return {
    verified: true,
    details: {
      bookingId: booking._id,
      bookingRef: booking.bookingRef,
      status: booking.status,
      paymentTransactionId: booking.paymentTransactionId,
    },
  };
}

async function verifyOrder(userId, orderId, expectedPaymentTxId) {
  const order = await Order.findOne({ _id: orderId, userId }).lean();
  if (!order) {
    return { verified: false, reason: 'Order record not found in MongoDB' };
  }
  if (order.status !== 'CONFIRMED' || order.paymentTransactionId !== expectedPaymentTxId) {
    return { verified: false, reason: 'Order confirmation or payment reference mismatch' };
  }
  return {
    verified: true,
    details: {
      orderId: order._id,
      orderNumber: order.orderNumber,
      status: order.status,
      paymentTransactionId: order.paymentTransactionId,
    },
  };
}

module.exports = {
  verifyCartItem,
  verifyPayment,
  verifyBooking,
  verifyOrder,
};
