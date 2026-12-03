// AI1 phase 2: the private, local-only assistant endpoint.  node tools/assistant/server.mjs   (see research/assistant/SETUP.md)
// Binds 127.0.0.1 only. The key and owner token come from the environment; without them (or with ASSISTANT_ENABLED unset) it refuses to start.
// Vite proxies /assistant-api here in dev, so the page and the API share one origin (no CORS).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { loadConfig } from './config.mjs';
import { createBudget } from './budget.mjs';
import { createAnthropic } from './provider.mjs';
import { createClaudeCli } from './provider-cli.mjs';
import { createHandler, fileLog } from './handler.mjs';

let config;
try { config = loadConfig(); } catch (e) { console.error(`assistant: not started (${e.message}). Nothing was sent anywhere.`); process.exit(1); }
const dir = path.resolve(config.dataDir);
let budget;
try { budget = createBudget({ file: path.join(dir, 'spend.json'), capUsd: config.monthlyCapUsd }); } catch (e) { console.error(`assistant: not started (spend accounting failed: ${e.message}). Fix or delete ${dir}/spend.json only if you know the true spend.`); process.exit(1); }
const handle = createHandler({
  config, budget, provider: config.provider === 'claude-code' ? createClaudeCli({ model: config.model, timeoutMs: Math.max(config.timeoutMs, 90000) }) : createAnthropic({ apiKey: config.apiKey, model: config.model, timeoutMs: config.timeoutMs }),
  killed: () => fs.existsSync(path.join(dir, 'KILL')), log: fileLog(dir),
});

const server = http.createServer((req, res) => {
  const chunks = []; let size = 0, dead = false;
  req.on('data', c => { size += c.length; if (size > config.maxBodyBytes + 1024) { dead = true; res.writeHead(413).end(); req.destroy(); } else chunks.push(c); });
  req.on('end', async () => {
    if (dead) return;
    const r = await handle({ method: req.method, path: (req.url ?? '').split('?')[0], headers: req.headers, bodyText: Buffer.concat(chunks).toString('utf8') })
      .catch(() => ({ status: 500, json: { error: { code: 'internal', message: 'Internal error.' } } }));
    res.writeHead(r.status, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(r.json));
  });
});
server.listen(config.port, '127.0.0.1', () => console.log(`assistant: listening on http://127.0.0.1:${config.port} (provider ${config.provider}, model ${config.model}, cap $${config.monthlyCapUsd}/month, spent so far $${budget.status().spentUsd}). Stop with Ctrl+C; touch ${path.join(dir, 'KILL')} to switch off.`));
