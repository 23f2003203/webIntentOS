const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const { generateReferenceId } = require('../utils/idempotency');

async function searchProducts({
  query = '',
  category = '',
  maxPrice = null,
  minRamGB = 0,
  minStorageGB = 0,
  brand = '',
  limit = 6,
}) {
  const filter = {};
  if (category) {
    filter.category = new RegExp(`^${category}$`, 'i');
  }
  if (brand) {
    filter.brand = new RegExp(brand, 'i');
  }
  if (maxPrice && Number(maxPrice) > 0) {
    filter.price = { $lte: Number(maxPrice) };
  }
  if (minRamGB && Number(minRamGB) > 0) {
    filter['specifications.ramGB'] = { $gte: Number(minRamGB) };
  }
  if (minStorageGB && Number(minStorageGB) > 0) {
    filter['specifications.storageGB'] = { $gte: Number(minStorageGB) };
  }
  if (query && !category) {
    filter.$or = [
      { name: new RegExp(query, 'i') },
      { brand: new RegExp(query, 'i') },
      { category: new RegExp(query, 'i') },
      { description: new RegExp(query, 'i') },
    ];
  }

  let products = await Product.find(filter).sort({ rating: -1, price: 1 }).limit(limit).lean();

  // If strict filters matched nothing, relax slightly to offer closest alternatives with a note
  let relaxed = false;
  if (products.length === 0 && category) {
    const relaxedFilter = { category: new RegExp(`^${category}$`, 'i') };
    if (maxPrice && Number(maxPrice) > 0) relaxedFilter.price = { $lte: Number(maxPrice) };
    products = await Product.find(relaxedFilter).sort({ rating: -1, price: 1 }).limit(limit).lean();
    relaxed = true;
  }

  return { products, relaxed };
}

async function addProductToCart({ userId, productId, quantity = 1 }) {
  const product = await Product.findById(productId);
  if (!product) {
    throw new Error('Selected product no longer exists');
  }
  if (product.stock < quantity || product.availability === 'Out of Stock') {
    throw new Error(`Product "${product.name}" is out of stock`);
  }

  let cart = await Cart.findOne({ userId });
  if (!cart) {
    cart = new Cart({ userId, items: [] });
  }

  const existingIdx = cart.items.findIndex((i) => i.productId.toString() === product._id.toString());
  if (existingIdx >= 0) {
    cart.items[existingIdx].quantity += Number(quantity);
    cart.items[existingIdx].price = product.price;
  } else {
    cart.items.push({
      productId: product._id,
      name: product.name,
      brand: product.brand,
      price: product.price,
      image: product.image,
      quantity: Number(quantity),
    });
  }

  await cart.save();
  return { cart, addedProduct: product };
}

async function createConfirmedOrder({ userId, workflowId = null, items, totalAmount, paymentTransactionId }) {
  const order = await Order.create({
    userId,
    orderNumber: generateReferenceId('ORD'),
    workflowId,
    items,
    totalAmount,
    paymentTransactionId,
    status: 'CONFIRMED',
    isSimulated: true,
    verifiedAt: new Date(),
  });
  return order;
}

module.exports = {
  searchProducts,
  addProductToCart,
  createConfirmedOrder,
};
