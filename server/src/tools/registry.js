const { z } = require('zod');
const shoppingTools = require('./shoppingTools');
const flightTools = require('./flightTools');
const hotelTools = require('./hotelTools');
const paymentTools = require('./paymentTools');

const TOOL_REGISTRY = {
  search_products: {
    name: 'search_products',
    agent: 'Shopping Agent',
    permissionCategory: 'READ_ONLY',
    schema: z.object({
      query: z.string().optional(),
      category: z.string().optional(),
      maxPrice: z.number().nullable().optional(),
      minRamGB: z.number().optional(),
      minStorageGB: z.number().optional(),
      brand: z.string().optional(),
      limit: z.number().optional(),
    }),
    execute: (params) => shoppingTools.searchProducts(params),
  },
  add_to_cart: {
    name: 'add_to_cart',
    agent: 'Shopping Agent',
    permissionCategory: 'IMPORTANT_DECISION',
    requiresApproval: true,
    schema: z.object({
      userId: z.any(),
      productId: z.string().min(1),
      quantity: z.number().min(1).default(1),
    }),
    execute: (params) => shoppingTools.addProductToCart(params),
  },
  search_flights: {
    name: 'search_flights',
    agent: 'Flight Agent',
    permissionCategory: 'READ_ONLY',
    schema: z.object({
      fromCity: z.string().optional(),
      toCity: z.string().optional(),
      maxPrice: z.number().nullable().optional(),
      airline: z.string().optional(),
      limit: z.number().optional(),
    }),
    execute: (params) => flightTools.searchFlights(params),
  },
  search_hotels: {
    name: 'search_hotels',
    agent: 'Hotel Agent',
    permissionCategory: 'READ_ONLY',
    schema: z.object({
      city: z.string().optional(),
      maxPricePerNight: z.number().nullable().optional(),
      minRating: z.number().optional(),
      amenities: z.array(z.string()).optional(),
      limit: z.number().optional(),
    }),
    execute: (params) => hotelTools.searchHotels(params),
  },
  check_wallet: {
    name: 'check_wallet',
    agent: 'Payment Agent',
    permissionCategory: 'READ_ONLY',
    schema: z.object({
      userId: z.any(),
    }),
    execute: (params) => paymentTools.checkWalletAndTransactions(params.userId),
  },
  execute_simulated_payment: {
    name: 'execute_simulated_payment',
    agent: 'Payment Agent',
    permissionCategory: 'CONSEQUENTIAL_ACTION',
    requiresApproval: true,
    schema: z.object({
      userId: z.any(),
      amount: z.number().positive(),
      description: z.string().min(1),
      referenceId: z.string().min(1),
      workflowId: z.any().optional(),
      idempotencyKey: z.string().min(1),
      metadata: z.record(z.any()).optional(),
    }),
    execute: (params) => paymentTools.executeSimulatedDebit(params),
  },
};

async function invokeTool(toolName, rawParams, { approved = false } = {}) {
  const tool = TOOL_REGISTRY[toolName];
  if (!tool) {
    throw new Error(`Security block: Unauthorized tool "${toolName}" is not in the Tool Registry`);
  }
  if (tool.requiresApproval && !approved) {
    throw new Error(`Permission denied: Tool "${toolName}" requires verified user approval`);
  }
  const validated = tool.schema.parse(rawParams);
  return tool.execute(validated);
}

module.exports = { TOOL_REGISTRY, invokeTool };
