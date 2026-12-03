// AI1 phase 2: server configuration, read ONLY from the process environment (never from a file in the repo, never from the client).
// Everything here fails closed: a missing or malformed value makes loadConfig throw, and the server then refuses to start / answers 503.
export const MODEL_ALLOWLIST = ['claude-haiku-5-5'];
export const CLI_MODEL_ALLOWLIST = ['haiku'];   // provider 'claude-code': the owner's Claude Code CLI (plan usage), see provider-cli.mjs
const num = (v, d, lo, hi) => { if (v === undefined || v === '') return d; const n = Number(v); if (!Number.isFinite(n) || n < lo || n > hi) throw new Error('bad numeric setting'); return n; };

export function loadConfig(env = process.env) {
  if (env.ASSISTANT_ENABLED !== '1') throw new Error('disabled: set ASSISTANT_ENABLED=1');
  const provider = env.ASSISTANT_PROVIDER ?? 'anthropic';
  if (provider !== 'anthropic' && provider !== 'claude-code') throw new Error('unknown provider');
  const apiKey = env.ANTHROPIC_API_KEY ?? '';
  if (provider === 'anthropic' && apiKey.length < 20) throw new Error('ANTHROPIC_API_KEY is not set');
  const ownerToken = env.ASSISTANT_OWNER_TOKEN ?? '';
  if (ownerToken.length < 24) throw new Error('ASSISTANT_OWNER_TOKEN must be at least 24 characters');
  const model = env.ASSISTANT_MODEL ?? (provider === 'claude-code' ? 'haiku' : 'claude-haiku-5-5');
  if (!(provider === 'claude-code' ? CLI_MODEL_ALLOWLIST : MODEL_ALLOWLIST).includes(model)) throw new Error('model is not on the allowlist');
  return {
    provider, apiKey: provider === 'anthropic' ? apiKey : '', ownerToken, model,
    port: num(env.ASSISTANT_PORT, 8787, 1024, 65535),
    // USD per million tokens. Defaults are a conservative guess for a Haiku-class model: VERIFY against Anthropic's pricing page and set the two variables.
    priceInPerMTok: num(env.ASSISTANT_PRICE_IN, 1, 0.01, 1000),
    priceOutPerMTok: num(env.ASSISTANT_PRICE_OUT, 5, 0.01, 1000),
    monthlyCapUsd: num(env.ASSISTANT_MONTHLY_CAP_USD, 10, 0.01, 10),   // hard ceiling 10: raising it is a code change on purpose
    maxOutputTokens: num(env.ASSISTANT_MAX_OUTPUT_TOKENS, 700, 50, 2000),
    maxCallsPerTurn: 3,
    turnsPerMinute: num(env.ASSISTANT_TURNS_PER_MIN, 5, 1, 30),
    maxBodyBytes: 24 * 1024,
    timeoutMs: num(env.ASSISTANT_TIMEOUT_MS, 25000, 1000, 60000),
    dataDir: env.ASSISTANT_DATA_DIR ?? '.assistant-data',
  };
}

export const costUsd = (cfg, inTok, outTok) => (inTok * cfg.priceInPerMTok + outTok * cfg.priceOutPerMTok) / 1e6;
