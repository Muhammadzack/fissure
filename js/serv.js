// The live path. Every model node in js/nodes.js becomes one SERV call, with its
// own model id and a JSON schema, against the OpenAI-compatible SERV endpoint.
// The key is typed by the user in this browser only: it is never written into the
// repository, and a published preview starts with no key at all.

const STORE_KEY = 'fissure.serv.v1';
export const DEFAULT_BASE = 'https://inference-api.openserv.ai/v1';

export function loadServConfig() {
  const cfg = { apiKey: '', baseURL: DEFAULT_BASE };
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.apiKey === 'string') cfg.apiKey = parsed.apiKey;
      if (parsed && typeof parsed.baseURL === 'string' && parsed.baseURL) cfg.baseURL = parsed.baseURL;
    }
  } catch (err) {
    // storage unavailable (private mode): stay in sim mode
  }
  return cfg;
}

export function saveServConfig(cfg) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ apiKey: cfg.apiKey || '', baseURL: cfg.baseURL || DEFAULT_BASE }));
  } catch (err) {
    // nothing to do; the match keeps running in sim mode
  }
}

function priceOf(prices, modelId) {
  return prices[modelId] || { in: 0, out: 0 };
}

/**
 * One model node, one request. Returns the parsed structured output plus the
 * latency and the real token cost, so the runner can show what judgment costs.
 */
export async function callSERV({ modelId, spec, tools, env, prices }) {
  if (!env || !env.apiKey) throw new Error('no SERV key configured');
  const base = (env.baseURL || DEFAULT_BASE).replace(/\/+$/, '');
  const started = (typeof performance !== 'undefined' ? performance.now() : Date.now());

  const body = {
    model: modelId,
    messages: [
      { role: 'system', content: spec.system },
      { role: 'user', content: spec.user },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: { name: spec.schemaName, strict: true, schema: spec.schema },
    },
  };

  if (tools && tools.length) {
    body.tools = tools.map((name) => ({
      type: 'function',
      function: {
        name,
        description: 'SERV server-side feature, enabled by declaring this tool by name.',
        parameters: { type: 'object', properties: {} },
      },
    }));
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  let res;
  try {
    res = await fetch(base + '/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + env.apiKey,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    throw new Error(err && err.name === 'AbortError' ? 'SERV timeout' : 'SERV unreachable: ' + (err.message || err));
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    let detail = '';
    try {
      detail = (await res.text()).slice(0, 200);
    } catch (err) {
      detail = '';
    }
    throw new Error('SERV ' + res.status + (detail ? ' ' + detail : ''));
  }

  const data = await res.json();
  const message = data && data.choices && data.choices[0] && data.choices[0].message;
  const text = (message && message.content) || '';
  let json = null;
  try {
    json = JSON.parse(text);
  } catch (err) {
    json = null;
  }
  const usage = (data && data.usage) || {};
  const price = priceOf(prices, modelId);
  const cost =
    ((usage.prompt_tokens || 0) / 1e6) * price.in +
    ((usage.completion_tokens || 0) / 1e6) * price.out;
  const ended = (typeof performance !== 'undefined' ? performance.now() : Date.now());

  return { json, text, usage, cost, latency: Math.round(ended - started) };
}
