// R299 (Nathan 2026-12-04): the local assistant bridge. Answers the app's assistant requests by running the OFFICIAL Claude Code CLI
// headless on Nathan's logged-in plan (model haiku). Start:   node scripts/assistant-bridge.mjs     (or: npm run assistant:bridge)
// What it never does: read, store, copy or send a credential; call the Anthropic API; give the model files, a shell or MCP tools.
// (tools/assistant/provider-cli.mjs spawns `claude -p --tools ""` in an empty temp folder and removes any API key from the child's environment.)
// Safeguards, all fail-closed (tools/assistant/handler.mjs, cors.mjs): 127.0.0.1 only; random owner token printed at start, required on every
// request except /health; Origin allowlist (tanklook.com + localhost) with CORS + private-network preflight; 24 KB bodies; 20 requests an hour;
// one request at a time; 3 model calls per request; 150 model calls per bridge session; 90 s per call; every request and decision logged locally
// to .assistant-data/metrics.jsonl (git-ignored). The model's output is only ever a PROPOSAL: the page validates it (src/assistant) and applies it
// through applyProposal (stale revision, locks, one undo step).
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createBudget } from '../tools/assistant/budget.mjs';
import { createHandler, fileLog } from '../tools/assistant/handler.mjs';
import { createClaudeCli } from '../tools/assistant/provider-cli.mjs';
import { allowedOrigin, corsHeaders } from '../tools/assistant/cors.mjs';

const num = (v, d, lo, hi) => { const n = Number(v ?? d); if (!Number.isFinite(n) || n < lo || n > hi) { console.error('bridge: bad numeric setting'); process.exit(1); } return n; };
// ASSISTANT_BRIDGE_TOKEN / BRIDGE_TURNS_PER_HOUR exist only so the evaluation harness can drive a bridge it started; normal use leaves them unset.
const token = process.env.ASSISTANT_BRIDGE_TOKEN || crypto.randomBytes(24).toString('hex');
if (token.length < 24) { console.error('bridge: token too short'); process.exit(1); }
const port = num(process.env.ASSISTANT_PORT, 8787, 1024, 65535);
const config = {
  provider: 'claude-code', model: 'haiku', ownerToken: token,
  priceInPerMTok: 1, priceOutPerMTok: 5, monthlyCapUsd: 10, maxOutputTokens: 700,   // the cap counts Claude Code's notional cost, a runaway brake, not a bill
  maxCallsPerTurn: 3, turnsPerMinute: num(process.env.BRIDGE_TURNS_PER_HOUR, 20, 1, 200), rateWindowMs: 3600000,   // (field name is historical: turns per window; here an hour)
  sessionCallCap: 150, maxBodyBytes: 24 * 1024, timeoutMs: 90000, logContent: true,
};
const dir = path.resolve(process.env.ASSISTANT_DATA_DIR || '.assistant-data');
let budget;
try { budget = createBudget({ file: path.join(dir, 'spend.json'), capUsd: config.monthlyCapUsd }); }
catch (e) { console.error(`bridge: not started (accounting failed: ${e.message}). Nothing was run.`); process.exit(1); }
const probe = spawnSync(process.env.ASSISTANT_CLAUDE_BIN || 'claude', ['--version'], { encoding: 'utf8', windowsHide: true });
if (probe.status !== 0) { console.error('bridge: not started (the Claude Code CLI `claude` was not found or does not run).'); process.exit(1); }

const handle = createHandler({
  config, budget, provider: createClaudeCli({ model: 'haiku', timeoutMs: config.timeoutMs }), origins: allowedOrigin,
  killed: () => fs.existsSync(path.join(dir, 'KILL')), log: fileLog(dir),
});
const server = http.createServer((req, res) => {
  const origin = req.headers.origin, cors = corsHeaders(origin);
  if (req.method === 'OPTIONS') {   // preflight: only an allowed origin on a loopback Host gets the permission headers
    const ok = Object.keys(cors).length && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? '');
    res.writeHead(ok ? 204 : 403, ok ? cors : {}).end(); return;
  }
  const chunks = []; let size = 0, dead = false;
  req.on('data', c => { size += c.length; if (size > config.maxBodyBytes + 1024) { dead = true; res.writeHead(413, cors).end(); req.destroy(); } else chunks.push(c); });
  req.on('end', async () => {
    if (dead) return;
    const r = await handle({ method: req.method, path: (req.url ?? '').split('?')[0], headers: req.headers, bodyText: Buffer.concat(chunks).toString('utf8') })
      .catch(() => ({ status: 500, json: { error: { code: 'internal', message: 'Internal error.' } } }));
    res.writeHead(r.status, { 'content-type': 'application/json', 'cache-control': 'no-store', ...cors }).end(JSON.stringify(r.json));
  });
});
server.listen(port, '127.0.0.1', () => {
  console.log(`\nYourArium assistant bridge: listening on http://127.0.0.1:${port} (Claude Code haiku on your plan; 20 requests/hour; Ctrl+C to stop)`);
  console.log('Open one of these (the token after # never leaves your browser):');
  console.log(`  live site : https://tanklook.com/?assistant=1#bridge=${token}`);
  console.log(`  dev server: http://localhost:5173/?assistant=1#bridge=${token}`);
  console.log(`Log: ${path.join(dir, 'metrics.jsonl')}   Kill switch: create ${path.join(dir, 'KILL')}\n`);
});
