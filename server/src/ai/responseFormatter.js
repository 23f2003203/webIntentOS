const { z } = require('zod');
const { generateStructuredJSON } = require('./llmProvider');

const RecommendationSchema = z.object({
  headline: z.string().min(1),
  recommendation: z.string().min(1),
  estimatedTotalCost: z.number().nullable().optional(),
  highlights: z.array(z.string()).default([]),
});

async function generateAgentRecommendation({ parsedIntent, agentResults, userSettings = {} }) {
  const flights = agentResults['Flight Agent']?.result?.flights || [];
  const hotels = agentResults['Hotel Agent']?.result?.hotels || [];
  const products = agentResults['Shopping Agent']?.result?.products || [];

  if (!flights.length && !hotels.length && !products.length) {
    return null;
  }

  const compactSummary = {
    objective: parsedIntent.objective,
    category: parsedIntent.category,
    budget: parsedIntent.budget,
    flights: flights.slice(0, 3).map((f) => ({
      airline: f.airline,
      flightNumber: f.flightNumber,
      passengers: f.passengers,
      pricePerPax: f.price,
      totalFlightCost: f.totalFlightCost,
      departureTime: f.departureTime,
      duration: f.duration,
    })),
    hotels: hotels.slice(0, 3).map((h) => ({
      name: h.name,
      rating: h.rating,
      nights: h.nights,
      guests: h.guests,
      pricePerNight: h.pricePerNight,
      totalHotelCost: h.totalHotelCost,
      amenities: (h.amenities || []).slice(0, 3),
    })),
    products: products.slice(0, 3).map((p) => ({
      name: p.name,
      brand: p.brand,
      price: p.price,
      rating: p.rating,
      ram: p.specifications?.ram,
      storage: p.specifications?.storage,
    })),
  };

  const llm = await generateStructuredJSON({
    systemPrompt: `You are WebIntentOS Supervisor Advisor.
Given verified database search results (use ONLY the exact totalFlightCost, totalHotelCost, and product price numbers provided—never recalculate or alter them), output ONLY valid JSON:
{
  "headline": "short recommendation title",
  "recommendation": "2-3 concise sentences comparing the best value and premium options and total cost calculation",
  "estimatedTotalCost": number | null,
  "highlights": ["bullet 1", "bullet 2", "bullet 3"]
}`,
    userPrompt: JSON.stringify(compactSummary),
    preferredProvider: userSettings?.aiProvider,
    preferredModel: userSettings?.aiModel,
  });

  if (llm.usedLiveLLM && llm.json) {
    const validated = RecommendationSchema.safeParse(llm.json);
    if (validated.success) {
      return {
        ...validated.data,
        generatedBy: `${llm.provider.toUpperCase()} (${llm.model})`,
      };
    }
  }

  return null;
}

function formatWorkflowSummary(workflow) {
  return {
    id: workflow._id,
    name: workflow.name,
    category: workflow.category,
    status: workflow.status,
    currentStep: workflow.currentStep,
    selectedAgents: workflow.selectedAgents,
    clarificationQuestion: workflow.clarificationQuestion,
    missingFields: workflow.missingFields,
    agentResults: workflow.agentResults,
    selections: workflow.selections,
    finalResult: workflow.finalResult,
    aiProviderInfo: workflow.aiProviderInfo,
    steps: workflow.steps,
  };
}

module.exports = { formatWorkflowSummary, generateAgentRecommendation };
