const express = require('express');
const { z } = require('zod');
const authMiddleware = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validationMiddleware');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Workflow = require('../models/Workflow');
const { addProductToCart } = require('../tools/shoppingTools');
const { createApprovalRequest } = require('../services/approvalService');
const { recordAudit } = require('../services/auditService');
const { sendSuccess, sendError } = require('../utils/apiResponse');

const router = express.Router();
router.use(authMiddleware);

async function getCartResponse(userId) {
  let cart = await Cart.findOne({ userId }).lean();
  if (!cart) {
    cart = await Cart.create({ userId, items: [] });
    cart = cart.toObject();
  }
  const subtotal = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  return { cart, subtotal, itemCount };
}

router.get('/', async (req, res, next) => {
  try {
    const data = await getCartResponse(req.user._id);
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
});

const addItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(20).optional().default(1),
});

router.post('/items', validateBody(addItemSchema), async (req, res, next) => {
  try {
    const { addedProduct } = await addProductToCart({
      userId: req.user._id,
      productId: req.body.productId,
      quantity: req.body.quantity,
    });
    await recordAudit({
      userId: req.user._id,
      agent: 'Shopping UI',
      action: 'CART_ITEM_ADDED',
      status: 'SUCCESS',
      description: `Added ${req.body.quantity}x ${addedProduct.name} to cart`,
    });
    const data = await getCartResponse(req.user._id);
    return sendSuccess(res, data, 'Product added to cart', 201);
  } catch (err) {
    next(err);
  }
});

const updateQtySchema = z.object({
  quantity: z.number().int().min(1).max(20),
});

router.patch('/items/:id', validateBody(updateQtySchema), async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ userId: req.user._id });
    if (!cart) return sendError(res, 'Cart not found', 404);

    const item = cart.items.find(
      (i) => i._id.toString() === req.params.id || i.productId.toString() === req.params.id
    );
    if (!item) return sendError(res, 'Cart item not found', 404);

    item.quantity = req.body.quantity;
    await cart.save();
    const data = await getCartResponse(req.user._id);
    return sendSuccess(res, data, 'Cart quantity updated');
  } catch (err) {
    next(err);
  }
});

router.delete('/items/:id', async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ userId: req.user._id });
    if (!cart) return sendError(res, 'Cart not found', 404);

    cart.items = cart.items.filter(
      (i) => i._id.toString() !== req.params.id && i.productId.toString() !== req.params.id
    );
    await cart.save();
    const data = await getCartResponse(req.user._id);
    return sendSuccess(res, data, 'Item removed from cart');
  } catch (err) {
    next(err);
  }
});

router.post('/checkout', async (req, res, next) => {
  try {
    const { cart, subtotal } = await getCartResponse(req.user._id);
    if (!cart.items.length) {
      return sendError(res, 'Your shopping cart is empty', 400);
    }

    const workflow = await Workflow.create({
      userId: req.user._id,
      name: `Shopping Order (${cart.items.length} item${cart.items.length > 1 ? 's' : ''})`,
      originalIntent: `Checkout shopping cart totaling ₹${subtotal.toLocaleString('en-IN')}`,
      category: 'Shopping',
      selectedAgents: ['Shopping Agent', 'Payment Agent'],
      status: 'Awaiting Approval',
      currentStep: 'Payment Authorization',
      steps: [
        { stepId: 'user_approval', title: 'User Approval', agent: 'Supervisor', status: 'Awaiting Approval' },
        { stepId: 'payment_authorization', title: 'Payment Authorization', agent: 'Payment Agent', status: 'Awaiting Approval' },
        { stepId: 'execution', title: 'Execution', agent: 'Shopping Agent', status: 'Pending' },
        { stepId: 'verification', title: 'Verification', agent: 'Supervisor', status: 'Pending' },
        { stepId: 'completed', title: 'Completed', agent: 'Supervisor', status: 'Pending' },
      ],
    });

    const summary = cart.items.map((i) => `${i.quantity}x ${i.name}`).join(', ');
    const approval = await createApprovalRequest({
      userId: req.user._id,
      workflowId: workflow._id,
      category: 'CONSEQUENTIAL_ACTION',
      agentName: 'Payment Agent',
      actionType: 'EXECUTE_PAYMENT',
      title: `Authorize Order Payment of ₹${subtotal.toLocaleString('en-IN')}`,
      description: `Confirm simulated Demo Wallet payment and order placement for: ${summary}.`,
      exactParameters: {
        paymentType: 'CART_ORDER',
        items: cart.items,
        totalAmount: subtotal,
      },
      itemSummary: summary,
      providerOrMerchant: 'WebIntentOS Store (Simulated)',
      amount: subtotal,
      riskLevel: 'HIGH',
    });

    return sendSuccess(res, { approval, workflow }, 'Order payment prepared for approval', 201);
  } catch (err) {
    next(err);
  }
});

router.get('/orders', async (req, res, next) => {
  try {
    const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean();
    return sendSuccess(res, { orders });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
