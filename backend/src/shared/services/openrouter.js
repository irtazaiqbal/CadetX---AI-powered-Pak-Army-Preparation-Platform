// Minimal OpenRouter client (OpenAI-compatible chat completions API).
// The API key stays on the server (backend/.env) and is never sent to the browser.
const HttpError = require('../utils/httpError');

const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';

// Free models change often, so the list is configurable. They are tried in order;
// `openrouter/free` is OpenRouter's own router that picks any currently available free model.
const DEFAULT_MODELS = [
  'nvidia/nemotron-3.5-super-vl:free',
  'google/gemma-4-31b-it:free',
  'openrouter/free'
];

function configuredModels() {
  const fromEnv = (process.env.OPENROUTER_MODELS || '').split(',').map(m => m.trim()).filter(Boolean);
  return fromEnv.length ? fromEnv : DEFAULT_MODELS;
}

function isConfigured() {
  return Boolean(process.env.OPENROUTER_API_KEY);
}

// Models sometimes wrap JSON in ```json fences or add a sentence around it: take the outermost {...}.
function extractJson(text) {
  if (typeof text !== 'string') throw new Error('Empty response');
  const cleaned = text.replace(/```(?:json)?/gi, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('No JSON object in response');
  return JSON.parse(cleaned.slice(start, end + 1));
}

// Many free models "think" before answering and can spend the whole token budget on hidden
// reasoning, returning empty content. We ask for no reasoning; a model where reasoning is
// mandatory rejects that with 400, so we retry it once with low effort instead.
async function callModel(model, messages, opts) {
  try {
    return await requestModel(model, messages, { ...opts, reasoning: { enabled: false } });
  } catch (error) {
    if (error.status === 400 && /reasoning/i.test(error.message)) {
      return requestModel(model, messages, { ...opts, reasoning: { effort: 'low', exclude: true } });
    }
    throw error;
  }
}

async function requestModel(model, messages, { maxTokens, timeoutMs, reasoning }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',')[0].trim(),
        'X-Title': 'CadetX'
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.4,
        max_tokens: maxTokens,
        response_format: { type: 'json_object' },
        reasoning
      })
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.error) {
      const err = new Error(body.error?.message || `HTTP ${res.status}`);
      err.status = res.status || body.error?.code;
      throw err;
    }
    const choice = body.choices?.[0];
    if (!choice?.message?.content) {
      throw new Error(choice?.finish_reason === 'length' ? 'Ran out of tokens before answering' : 'Empty response');
    }
    // With openrouter/free, body.model is the free model that actually answered.
    return { content: choice.message.content, model: body.model || model };
  } finally {
    clearTimeout(timer);
  }
}

// Sends the chat to each configured model until one returns JSON that passes `validate`.
// `validate(obj)` must return the cleaned object or throw. Returns { data, model }.
async function chatJSON({ messages, validate, maxTokens = 4000, timeoutMs = 60000, logger = console }) {
  if (!isConfigured()) {
    throw new HttpError(503, 'The AI plan generator is not configured on the server yet.', 'AI_NOT_CONFIGURED');
  }

  const failures = [];
  for (const model of configuredModels()) {
    try {
      const reply = await callModel(model, messages, { maxTokens, timeoutMs });
      const data = validate(extractJson(reply.content));
      return { data, model: reply.model };
    } catch (error) {
      // A wrong/expired key will fail for every model: stop instead of trying the rest.
      if (error.status === 401 || error.status === 403) {
        throw new HttpError(503, 'The AI service rejected the server\'s API key. Check OPENROUTER_API_KEY.', 'AI_NOT_CONFIGURED');
      }
      const reason = error.name === 'AbortError' ? 'timed out' : error.message;
      failures.push(`${model}: ${reason}`);
      logger.warn?.(`[openrouter] ${model} failed: ${reason}`);
    }
  }

  const rateLimited = failures.some(f => /429|rate/i.test(f));
  throw new HttpError(
    502,
    rateLimited
      ? 'The free AI service is busy (rate limit reached). Please try again in a minute.'
      : 'The AI service could not create a plan right now. Please try again in a minute.',
    'AI_UNAVAILABLE'
  );
}

module.exports = { chatJSON, isConfigured, configuredModels, extractJson };
