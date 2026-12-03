const { z } = require('zod');
const { generateStructuredJSON } = require('./llmProvider');

const IntentCategoryEnum = z.enum([
  'Shopping',
  'Flight Booking',
  'Hotel Booking',
  'Travel Planning',
  'Payments',
  'Transaction Checking',
  'Order Tracking',
  'Multi-Agent Tasks',
  'General Assistance',
]);

const optStr = (def = '') => z.string().nullish().transform((v) => v ?? def);
const optNum = (def = 0) => z.number().nullish().transform((v) => v ?? def);
const optBool = (def = false) => z.boolean().nullish().transform((v) => v ?? def);
const optArr = () => z.array(z.string()).nullish().transform((v) => v ?? []);

const ParsedIntentSchema = z.object({
  category: IntentCategoryEnum,
  objective: z.string().min(1),
  entities: z
    .object({
      productCategory: optStr(''),
      productQuery: optStr(''),
      brand: optStr(''),
      minRamGB: optNum(0),
      minStorageGB: optNum(0),
      compareCount: optNum(3),
      wantsAddToCart: optBool(false),
      fromCity: optStr(''),
      toCity: optStr(''),
      city: optStr(''),
      nights: optNum(3),
      passengers: optNum(1),
      guests: optNum(1),
      amenities: optArr(),
      travelDate: optStr(''),
    })
    .nullish()
    .transform((v) =>
      v ?? {
        productCategory: '',
        productQuery: '',
        brand: '',
        minRamGB: 0,
        minStorageGB: 0,
        compareCount: 3,
        wantsAddToCart: false,
        fromCity: '',
        toCity: '',
        city: '',
        nights: 3,
        passengers: 1,
        guests: 1,
        amenities: [],
        travelDate: '',
      }
    ),
  constraints: optArr(),
  budget: z.number().nullish().transform((v) => v ?? null),
  dates: z
    .object({
      departureDate: optStr(''),
      checkIn: optStr(''),
      checkOut: optStr(''),
      durationDays: z.number().nullish().transform((v) => v ?? null),
    })
    .nullish()
    .transform((v) => v ?? { departureDate: '', checkIn: '', checkOut: '', durationDays: null }),
  locations: optArr(),
  requiredActions: optArr(),
  missingInfo: optArr(),
  clarificationQuestion: optStr(''),
});

const CITIES = ['Delhi', 'Mumbai', 'Goa', 'Bangalore', 'Bengaluru', 'Hyderabad', 'Chennai'];

function normalizeCity(c) {
  if (!c) return '';
  if (c.toLowerCase() === 'bengaluru') return 'Bangalore';
  return c.charAt(0).toUpperCase() + c.slice(1).toLowerCase();
}

function parseBudgetFromText(text) {
  const match = text.match(/(?:under|below|less than|max|budget|within|upto|up to)\s*[₹rs.\s]*([\d,]+)\s*(k)?/i)
    || text.match(/₹\s*([\d,]+)\s*(k)?/i);
  if (!match) return null;
  let num = Number(match[1].replace(/,/g, ''));
  if (match[2] && match[2].toLowerCase() === 'k') num *= 1000;
  return Number.isFinite(num) ? num : null;
}

function parseNumberWord(text) {
  const wordMap = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7 };
  const lower = text.toLowerCase();
  for (const [word, val] of Object.entries(wordMap)) {
    if (lower.includes(word)) return val;
  }
  const digit = lower.match(/\d+/);
  return digit ? Number(digit[0]) : null;
}

function deterministicParseIntent(rawIntent, clarificationContext = {}) {
  const text = `${rawIntent} ${Object.values(clarificationContext).filter(Boolean).join(' ')}`.trim();
  const lower = text.toLowerCase();

  const budget = parseBudgetFromText(text);
  const constraints = [];
  if (budget) constraints.push(`Max budget ₹${budget.toLocaleString('en-IN')}`);

  // Detect cities
  const foundCities = [];
  for (const city of CITIES) {
    const regex = new RegExp(`\\b${city}\\b`, 'i');
    const idx = text.search(regex);
    if (idx !== -1) {
      foundCities.push({ city: normalizeCity(city), idx });
    }
  }
  foundCities.sort((a, b) => a.idx - b.idx);
  const orderedCities = [...new Set(foundCities.map((c) => c.city))];

  let fromCity = clarificationContext.fromCity ? normalizeCity(clarificationContext.fromCity) : '';
  let toCity = clarificationContext.toCity ? normalizeCity(clarificationContext.toCity) : '';

  const fromToMatch = text.match(/from\s+([a-zA-Z]+)\s+to\s+([a-zA-Z]+)/i);
  if (fromToMatch) {
    fromCity = normalizeCity(fromToMatch[1]);
    toCity = normalizeCity(fromToMatch[2]);
  } else if (orderedCities.length >= 2) {
    fromCity = fromCity || orderedCities[0];
    toCity = toCity || orderedCities[1];
  } else if (orderedCities.length === 1) {
    toCity = toCity || orderedCities[0];
  }

  // Detect duration & people
  let durationDays = null;
  const daysMatch = text.match(/(\d+|one|two|three|four|five|six|seven)[\s-]*(?:day|days|night|nights)/i);
  if (daysMatch) {
    durationDays = parseNumberWord(daysMatch[1]);
  }
  const nights = Number(clarificationContext.nights) || durationDays || 3;

  let people = Number(clarificationContext.passengers) || Number(clarificationContext.guests) || null;
  const peopleMatch = text.match(/(?:for\s+)?(\d+|one|two|three|four|five|six)\s*(?:people|person|persons|passengers|guests|adults|travelers)/i);
  if (peopleMatch) {
    people = parseNumberWord(peopleMatch[1]);
  }

  const travelDate = clarificationContext.travelDate || (text.match(/\b(202\d-\d{2}-\d{2}|tomorrow|next week|this weekend)\b/i)?.[1] || '');

  // Specs
  const ramMatch = text.match(/(\d+)\s*gb\s*ram/i);
  const minRamGB = ramMatch ? Number(ramMatch[1]) : 0;
  if (minRamGB) constraints.push(`${minRamGB}GB+ RAM`);

  const storageMatch = text.match(/(\d+)\s*gb\s*(?:ssd|storage|rom)/i) || text.match(/(?:at least|min)\s*(\d+)\s*gb/i);
  const minStorageGB = storageMatch ? Number(storageMatch[1]) : 0;
  if (minStorageGB) constraints.push(`${minStorageGB}GB+ Storage`);

  const wantsFlight = /\b(flight|flights|fly|airline|airlines|ticket)\b/i.test(lower);
  const wantsHotel = /\b(hotel|hotels|stay|resort|room|rooms|accommodation)\b/i.test(lower);
  const wantsTrip = /\b(trip|travel|itinerary|vacation|plan a .* trip|package)\b/i.test(lower);
  const wantsLaptop = /\b(laptop|laptops|macbook|notebook)\b/i.test(lower);
  const wantsPhone = /\b(smartphone|smartphones|phone|phones|mobile|iphone)\b/i.test(lower);
  const wantsHeadphone = /\b(headphone|headphones|earbuds|airpods|audio)\b/i.test(lower);
  const wantsAccessory = /\b(mouse|keyboard|ssd|power\s*bank|accessory|accessories)\b/i.test(lower);
  const wantsShopping =
    wantsLaptop ||
    wantsPhone ||
    wantsHeadphone ||
    wantsAccessory ||
    (/\b(buy|shop|product|products|cart)\b/i.test(lower) && !wantsFlight && !wantsHotel && !wantsTrip);
  const wantsTxCheck = /\b(transaction|transactions|payment status|last payment|recent payment|wallet balance|balance)\b/i.test(lower);
  const wantsOrderTrack = /\b(order|orders|track|tracking|booking status)\b/i.test(lower);

  const missingInfo = [];
  let clarificationQuestion = '';
  let category = 'General Assistance';
  let requiredActions = [];
  let productCategory = '';

  if (wantsTxCheck) {
    category = 'Transaction Checking';
    requiredActions = ['CHECK_WALLET_BALANCE', 'CHECK_TRANSACTIONS'];
  } else if (wantsOrderTrack && !wantsFlight && !wantsHotel && !wantsShopping) {
    category = 'Order Tracking';
    requiredActions = ['CHECK_ORDERS_AND_BOOKINGS'];
  } else if (wantsTrip || (wantsFlight && wantsHotel)) {
    category = wantsFlight && wantsHotel ? 'Multi-Agent Tasks' : 'Travel Planning';
    requiredActions = ['SEARCH_FLIGHTS', 'SEARCH_HOTELS', 'COMPARE_OPTIONS', 'CALCULATE_COST', 'PREPARE_PAYMENT'];

    if (!fromCity) missingInfo.push('departure city');
    if (!toCity) missingInfo.push('destination city');
    if (!people) missingInfo.push('number of travelers');

    if (missingInfo.length > 0 && !fromCity && !toCity) {
      clarificationQuestion = `To plan your trip accurately, could you share your ${missingInfo.join(', ')} and preferred travel date?`;
    } else if (!toCity) {
      clarificationQuestion = 'Which destination city would you like to travel to?';
    } else if (!fromCity) {
      clarificationQuestion = `Which city are you departing from for your trip to ${toCity}?`;
    }
  } else if (wantsFlight && !wantsHotel) {
    category = 'Flight Booking';
    requiredActions = ['SEARCH_FLIGHTS', 'COMPARE_FLIGHTS', 'PREPARE_FLIGHT_BOOKING'];

    if (!fromCity) missingInfo.push('departure city');
    if (!toCity) missingInfo.push('destination city');
    if (!travelDate && !clarificationContext.travelDate && text.split(/\s+/).length <= 6) {
      missingInfo.push('travel date');
    }
    if (!people && text.split(/\s+/).length <= 6) {
      missingInfo.push('number of passengers');
    }

    if (missingInfo.length > 0) {
      clarificationQuestion = `Please provide the missing flight details: ${missingInfo.join(', ')}.`;
    }
  } else if (wantsHotel && !wantsFlight) {
    category = 'Hotel Booking';
    requiredActions = ['SEARCH_HOTELS', 'COMPARE_HOTELS', 'PREPARE_HOTEL_BOOKING'];
    if (!toCity) {
      missingInfo.push('destination city');
      clarificationQuestion = 'Which city are you looking to book a hotel in?';
    }
  } else if (wantsShopping) {
    category = 'Shopping';
    if (wantsLaptop) productCategory = 'Laptops';
    else if (wantsPhone) productCategory = 'Smartphones';
    else if (wantsHeadphone) productCategory = 'Headphones';
    else if (wantsAccessory) productCategory = 'Accessories';

    requiredActions = ['SEARCH_PRODUCTS', 'COMPARE_PRODUCTS'];
    if (/\b(add .* cart|add to cart|preferred choice|best one to my cart)\b/i.test(lower)) {
      requiredActions.push('REQUEST_CART_APPROVAL');
    }
  } else {
    category = 'General Assistance';
    requiredActions = ['ASSIST_USER'];
  }

  const amenities = [];
  if (/breakfast/i.test(lower)) amenities.push('Breakfast Included');
  if (/pool/i.test(lower)) amenities.push('Pool');
  if (/wifi|wi-fi/i.test(lower)) amenities.push('Free Wi-Fi');
  if (amenities.length > 0) constraints.push(...amenities);

  const parsed = {
    category,
    objective: rawIntent.trim(),
    entities: {
      productCategory,
      productQuery: wantsLaptop ? 'laptop' : wantsPhone ? 'smartphone' : wantsHeadphone ? 'headphones' : '',
      brand: '',
      minRamGB,
      minStorageGB,
      compareCount: 3,
      wantsAddToCart: /\b(cart|add)\b/i.test(lower),
      fromCity,
      toCity,
      city: toCity || fromCity,
      nights,
      passengers: people || 2,
      guests: people || 2,
      amenities,
      travelDate: travelDate || 'Next Available',
    },
    constraints,
    budget,
    dates: {
      departureDate: travelDate || 'Next Available',
      checkIn: travelDate || 'Next Available',
      checkOut: '',
      durationDays: nights,
    },
    locations: orderedCities,
    requiredActions,
    missingInfo,
    clarificationQuestion,
  };

  return ParsedIntentSchema.parse(parsed);
}

async function parseIntent(rawIntent, userSettings = {}, clarificationContext = {}) {
  const systemPrompt = `You are the WebIntentOS Intent Parser.
Analyze the user's natural language request and output ONLY valid JSON matching this schema:
{
  "category": "Shopping" | "Flight Booking" | "Hotel Booking" | "Travel Planning" | "Payments" | "Transaction Checking" | "Order Tracking" | "Multi-Agent Tasks" | "General Assistance",
  "objective": "concise summary of user goal",
  "entities": {
    "productCategory": "Laptops" | "Smartphones" | "Headphones" | "Accessories" | "",
    "productQuery": "string",
    "brand": "string",
    "minRamGB": number,
    "minStorageGB": number,
    "compareCount": number,
    "wantsAddToCart": boolean,
    "fromCity": "string",
    "toCity": "string",
    "city": "string",
    "nights": number,
    "passengers": number,
    "guests": number,
    "amenities": ["string"],
    "travelDate": "string"
  },
  "constraints": ["string"],
  "budget": number | null,
  "dates": { "departureDate": "string", "checkIn": "string", "checkOut": "string", "durationDays": number | null },
  "locations": ["string"],
  "requiredActions": ["string"],
  "missingInfo": ["string"],
  "clarificationQuestion": "string"
}
Rules:
- Use "" (empty string) instead of null for unknown string fields, and 0 instead of null for unknown numeric spec fields.
- If the user provides origin and destination (e.g. "Delhi to Goa") or a city for hotels (e.g. "hotels in Mumbai"), DO NOT treat an unspecified calendar date as missingInfo—set travelDate to "Next Available" and leave missingInfo as [] so agents can search immediately.
- ONLY populate missingInfo and clarificationQuestion when essential route/target details are genuinely absent (for example: "Book me a flight" without origin or destination cities).
- Use INR numbers for budget (e.g. 30000 for ₹30,000).
- Set category to "Travel Planning" or "Multi-Agent Tasks" when both flights and hotels or a multi-day trip are requested.`;

  const llmResponse = await generateStructuredJSON({
    systemPrompt,
    userPrompt: `User intent: "${rawIntent}"\nAdditional clarification context: ${JSON.stringify(clarificationContext)}`,
    preferredProvider: userSettings?.aiProvider,
    preferredModel: userSettings?.aiModel,
  });

  if (llmResponse.usedLiveLLM && llmResponse.json) {
    const validated = ParsedIntentSchema.safeParse(llmResponse.json);
    if (validated.success) {
      return {
        parsed: validated.data,
        aiMeta: {
          provider: llmResponse.provider,
          model: llmResponse.model,
          mode: 'live_llm',
          message: `Parsed with ${llmResponse.provider.toUpperCase()} (${llmResponse.model})`,
        },
      };
    }
  }

  // Deterministic validated fallback
  const deterministic = deterministicParseIntent(rawIntent, clarificationContext);
  return {
    parsed: deterministic,
    aiMeta: {
      provider: llmResponse.provider || 'deterministic',
      model: llmResponse.model || 'deterministic-intent-parser',
      mode: 'deterministic_demo',
      message: llmResponse.reason
        ? `Deterministic Demo Parser active (${llmResponse.reason})`
        : 'Deterministic Demo Parser active',
    },
  };
}

module.exports = { parseIntent, ParsedIntentSchema, deterministicParseIntent };
