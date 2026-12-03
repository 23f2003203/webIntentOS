const Execution = require('../models/Execution');
const Order = require('../models/Order');
const { invokeTool } = require('../tools/registry');
const { emitToUser } = require('../services/socketService');
const { recordAudit } = require('../services/auditService');

async function runShoppingAgent({ userId, workflowId, parsedIntent }) {
  const startedAt = Date.now();
  const exec = await Execution.create({
    userId,
    workflowId,
    agentName: 'Shopping Agent',
    action: parsedIntent.category === 'Order Tracking' ? 'TRACK_ORDERS' : 'SEARCH_AND_COMPARE_PRODUCTS',
    input: parsedIntent.entities,
    status: 'RUNNING',
  });

  emitToUser(userId, 'agent:status', {
    agentName: 'Shopping Agent',
    status: 'Working',
    activity: 'Searching product catalogue and specifications',
    workflowId,
  });

  try {
    if (parsedIntent.category === 'Order Tracking') {
      const orders = await Order.find({ userId }).sort({ createdAt: -1 }).limit(10).lean();
      exec.status = 'COMPLETED';
      exec.output = { ordersCount: orders.length };
      exec.durationMs = Date.now() - startedAt;
      await exec.save();

      emitToUser(userId, 'agent:status', {
        agentName: 'Shopping Agent',
        status: 'Completed',
        activity: `Found ${orders.length} order(s)`,
        workflowId,
      });

      return {
        status: 'COMPLETED',
        result: { orders },
        proposedActions: [],
        requiredApprovals: [],
        errors: [],
        nextSteps: ['Display order tracking summary'],
      };
    }

    const { products, relaxed } = await invokeTool('search_products', {
      query: parsedIntent.entities?.productQuery || '',
      category: parsedIntent.entities?.productCategory || '',
      maxPrice: parsedIntent.budget || null,
      minRamGB: parsedIntent.entities?.minRamGB || 0,
      minStorageGB: parsedIntent.entities?.minStorageGB || 0,
      brand: parsedIntent.entities?.brand || '',
      limit: 6,
    });

    const comparisonTop = products.slice(0, parsedIntent.entities?.compareCount || 3);

    exec.status = 'COMPLETED';
    exec.output = { matchedCount: products.length, comparedIds: comparisonTop.map((p) => p._id), relaxed };
    exec.durationMs = Date.now() - startedAt;
    await exec.save();

    await recordAudit({
      userId,
      workflowId,
      agent: 'Shopping Agent',
      action: 'PRODUCTS_SEARCHED_AND_COMPARED',
      status: 'SUCCESS',
      description: `Found ${products.length} matching products${relaxed ? ' (broadened specs)' : ''}`,
      metadata: { count: products.length },
    });

    emitToUser(userId, 'agent:status', {
      agentName: 'Shopping Agent',
      status: products.length > 0 ? 'Awaiting Approval' : 'Completed',
      activity: `Compared ${comparisonTop.length} matching products`,
      workflowId,
    });

    return {
      status: 'COMPLETED',
      result: {
        products,
        comparison: comparisonTop,
        relaxed,
      },
      proposedActions: products.length > 0 ? ['SELECT_PRODUCT_FOR_CART'] : [],
      requiredApprovals: products.length > 0 ? ['ADD_TO_CART'] : [],
      errors: products.length === 0 ? ['No matching products found in the catalogue under these filters.'] : [],
      nextSteps:
        products.length > 0
          ? ['Review product comparison and select one to request Add-to-Cart approval']
          : ['Adjust filters or budget'],
    };
  } catch (err) {
    exec.status = 'FAILED';
    exec.error = err.message;
    exec.durationMs = Date.now() - startedAt;
    await exec.save();

    emitToUser(userId, 'agent:status', {
      agentName: 'Shopping Agent',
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
      nextSteps: ['Retry search'],
    };
  }
}

module.exports = { runShoppingAgent };
