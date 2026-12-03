const env = require('../../config/env');

async function callGrokChat({ messages, model, temperature = 0.1, responseFormatJson = true, forceProvider = null }) {
  const groqKey = env.groqApiKey || (env.xaiApiKey?.startsWith('gsk_') ? env.xaiApiKey : '');
  const xaiKey = env.xaiApiKey && !env.xaiApiKey.startsWith('gsk_') ? env.xaiApiKey : '';

  const useGroq =
    forceProvider === 'groq' ||
    (forceProvider !== 'grok' && Boolean(groqKey)) ||
    (!xaiKey && Boolean(groqKey));

  const apiKey = useGroq ? groqKey : xaiKey;
  if (!apiKey) {
    return {
      ok: false,
      reason: 'GROQ_API_KEY / XAI_API_KEY is not configured',
    };
  }

  const endpoint = useGroq
    ? 'https://api.groq.com/openai/v1/chat/completions'
    : 'https://api.x.ai/v1/chat/completions';

  const defaultModel = useGroq ? 'openai/gpt-oss-120b' : 'grok-3-mini';
  let targetModel = model || env.aiModel || defaultModel;
  if (useGroq && targetModel.startsWith('grok-')) {
    targetModel = 'openai/gpt-oss-120b';
  }
  const providerLabel = useGroq ? 'groq' : 'grok';

  try {
    const body = {
      model: targetModel,
      messages,
      temperature,
    };
    if (responseFormatJson) {
      body.response_format = { type: 'json_object' };
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    });

    if (!res.ok) {
      const text = await res.text();
      return { ok: false, reason: `${providerLabel.toUpperCase()} API error (${res.status}): ${text.slice(0, 220)}` };
    }

    const json = await res.json();
    const content = json.choices?.[0]?.message?.content;
    if (!content) {
      return { ok: false, reason: `Empty response from ${providerLabel.toUpperCase()} API` };
    }

    return {
      ok: true,
      provider: providerLabel,
      model: targetModel,
      content,
    };
  } catch (err) {
    return { ok: false, reason: `${providerLabel.toUpperCase()} API request failed: ${err.message}` };
  }
}

module.exports = { callGrokChat };
