const env = require('../config/env');
const { callGrokChat } = require('./providers/grokProvider');
const { callOpenAIChat } = require('./providers/openaiProvider');

function extractJsonObject(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) {
      return JSON.parse(fenced[1].trim());
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('No valid JSON object found in model output');
  }
}

function getProviderStatus(preferredProvider = null) {
  const active = (preferredProvider || env.aiProvider || 'groq').toLowerCase();
  const groqConfigured = Boolean(env.groqApiKey || env.xaiApiKey?.startsWith('gsk_'));
  const grokConfigured = Boolean(env.xaiApiKey && !env.xaiApiKey.startsWith('gsk_'));
  const openaiConfigured = Boolean(env.openaiApiKey);

  const hasActiveKey =
    active === 'openai'
      ? openaiConfigured || groqConfigured
      : active === 'groq'
      ? groqConfigured
      : grokConfigured || groqConfigured;

  const usingGroqFallback =
    (active === 'openai' && !openaiConfigured && groqConfigured) ||
    (active === 'grok' && !grokConfigured && groqConfigured);

  const displayModel = usingGroqFallback
    ? 'openai/gpt-oss-120b'
    : env.aiModel || (active === 'openai' ? 'gpt-4o-mini' : 'openai/gpt-oss-120b');

  return {
    activeProvider: active,
    activeModel: displayModel,
    groqConfigured,
    grokConfigured,
    openaiConfigured,
    hasActiveKey,
    mode: hasActiveKey ? 'live_llm' : 'deterministic_demo',
    notice: hasActiveKey
      ? usingGroqFallback
        ? `Connected via Groq OpenAI-compatible API (${displayModel})`
        : `Connected to ${active.toUpperCase()} (${displayModel})`
      : `${active.toUpperCase()} API key not configured. Running in transparent Deterministic Demo Mode.`,
  };
}

async function generateStructuredJSON({ systemPrompt, userPrompt, preferredProvider = null, preferredModel = null }) {
  const provider = (preferredProvider || env.aiProvider || 'groq').toLowerCase();
  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];

  let result;
  if (provider === 'openai') {
    result = await callOpenAIChat({ messages, model: preferredModel });
  } else {
    result = await callGrokChat({
      messages,
      model: preferredModel || env.aiModel,
      forceProvider: provider === 'groq' ? 'groq' : null,
    });
  }

  if (!result.ok) {
    return {
      usedLiveLLM: false,
      provider,
      model: preferredModel || 'deterministic-parser',
      mode: 'deterministic_demo',
      reason: result.reason,
      json: null,
    };
  }

  try {
    const parsed = extractJsonObject(result.content);
    return {
      usedLiveLLM: true,
      provider: result.provider,
      model: result.model,
      mode: 'live_llm',
      reason: '',
      json: parsed,
    };
  } catch (err) {
    return {
      usedLiveLLM: false,
      provider: result.provider,
      model: result.model,
      mode: 'deterministic_demo',
      reason: `Invalid JSON returned by ${result.provider}: ${err.message}`,
      json: null,
    };
  }
}

module.exports = { getProviderStatus, generateStructuredJSON };
