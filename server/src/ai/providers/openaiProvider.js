const env = require('../../config/env');

async function callOpenAIChat({ messages, model, temperature = 0.1, responseFormatJson = true }) {
  const nativeKey = env.openaiApiKey;
  const groqFallbackKey = env.groqApiKey || (env.xaiApiKey?.startsWith('gsk_') ? env.xaiApiKey : '');

  const useGroqCompat = !nativeKey && Boolean(groqFallbackKey);
  const apiKey = nativeKey || groqFallbackKey;

  if (!apiKey) {
    return {
      ok: false,
      reason: 'Neither OPENAI_API_KEY nor GROQ_API_KEY is configured',
    };
  }

  const endpoint = useGroqCompat
    ? 'https://api.groq.com/openai/v1/chat/completions'
    : 'https://api.openai.com/v1/chat/completions';

  let targetModel = model || (env.aiProvider === 'openai' && env.aiModel) || (useGroqCompat ? 'openai/gpt-oss-120b' : 'gpt-4o-mini');
  if (useGroqCompat && !targetModel.includes('/')) {
    targetModel = 'openai/gpt-oss-120b';
  }

  const providerLabel = useGroqCompat ? 'groq-openai-compat' : 'openai';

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
      return { ok: false, reason: `${providerLabel.toUpperCase()} API error (${res.status}): ${text.slice(0, 200)}` };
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

module.exports = { callOpenAIChat };
