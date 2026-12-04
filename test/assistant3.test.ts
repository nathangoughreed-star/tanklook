// R299: the plan-Haiku bridge's browser-facing safeguards: Origin allowlist, CORS / private-network preflight headers, health, hourly window,
// per-session call cap, outcome report. Handler-level (no sockets, no CLI, no plan usage).
import { describe, expect, it } from 'vitest';
// @ts-expect-error node only (no node types in this project)
const fs = await import('node:fs');
// @ts-expect-error node only
const os = await import('node:os');
// @ts-expect-error node only
const path = await import('node:path');
// @ts-expect-error plain .mjs tooling
import { allowedOrigin, corsHeaders } from '../tools/assistant/cors.mjs';
// @ts-expect-error plain .mjs tooling
import { createBudget } from '../tools/assistant/budget.mjs';
// @ts-expect-error plain .mjs tooling
import { createHandler } from '../tools/assistant/handler.mjs';

const TOKEN = 'b'.repeat(48);
const cfg = (o: object = {}) => ({ provider: 'claude-code', model: 'haiku', ownerToken: TOKEN, priceInPerMTok: 1, priceOutPerMTok: 5, monthlyCapUsd: 10, maxOutputTokens: 700, maxCallsPerTurn: 3, turnsPerMinute: 20, rateWindowMs: 3600000, sessionCallCap: 150, maxBodyBytes: 24576, ...o });
const OK = { content: [{ type: 'tool_use', id: 't1', name: 'search_catalog', input: { kind: 'style' } }], stopReason: 'tool_use', usage: { inputTokens: 1000, outputTokens: 100, costUsd: 0.004 } };

describe('R299 origin allowlist and CORS', () => {
  it('allows the live site and localhost only', () => {
    for (const ok of ['https://tanklook.com', 'https://www.tanklook.com', 'http://localhost:5173', 'http://127.0.0.1:5175']) expect(allowedOrigin(ok), ok).toBe(true);
    for (const bad of ['http://tanklook.com', 'https://tanklook.com.evil.com', 'https://eviltanklook.com', 'https://evil.example', 'null', '', undefined, 'https://localhost:5173', 'http://localhost.evil.com'])
      expect(allowedOrigin(bad as string), String(bad)).toBe(false);
  });
  it('sends CORS and private-network headers to an allowed origin, nothing to others', () => {
    const h = corsHeaders('https://tanklook.com');
    expect(h['access-control-allow-origin']).toBe('https://tanklook.com'); expect(h['access-control-allow-private-network']).toBe('true');
    expect(h['access-control-allow-headers']).toMatch(/authorization/); expect(h.vary).toBe('Origin');
    expect(corsHeaders('https://evil.example')).toEqual({});
  });
});

describe('R299 bridge handler', () => {
  function rig(o: { config?: object; times?: () => number } = {}) {
    const logs: Record<string, unknown>[] = [], calls: unknown[] = [];
    const c = cfg(o.config);
    const budget = createBudget({ file: path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'r299-')), 's.json'), capUsd: 10 });
    const handle = createHandler({ config: c, budget, origins: allowedOrigin, now: o.times, log: (r: Record<string, unknown>) => logs.push(r), provider: { model: 'claude-code:haiku', complete: async (x: unknown) => { calls.push(x); return OK; } } });
    const req = (p: { path?: string; method?: string; origin?: string; token?: string; body?: unknown } = {}) => handle({ method: p.method ?? 'POST', path: p.path ?? '/assistant-api/step',
      headers: { host: '127.0.0.1:8787', ...(p.origin ? { origin: p.origin } : {}), ...(p.token !== undefined ? { authorization: `Bearer ${p.token}` } : { authorization: `Bearer ${TOKEN}` }) },
      bodyText: JSON.stringify(p.body ?? { messages: [{ role: 'user', content: 'Current design: {}\n\nRequest: hello there' }] }) });
    return { req, logs, calls };
  }
  it('health needs no token but still refuses a foreign origin', async () => {
    const r = rig();
    expect((await r.req({ path: '/assistant-api/health', method: 'GET', token: '' })).json).toMatchObject({ ok: true, service: 'yourarium-assistant-bridge' });
    expect((await r.req({ path: '/assistant-api/health', method: 'GET', origin: 'https://tanklook.com' })).status).toBe(200);
    expect((await r.req({ path: '/assistant-api/health', method: 'GET', origin: 'https://evil.example' })).status).toBe(403);
  });
  it('a step from a foreign origin or without the token never reaches the model', async () => {
    const r = rig();
    expect((await r.req({ origin: 'https://evil.example' })).status).toBe(403);
    expect((await r.req({ origin: 'https://tanklook.com', token: 'nope' })).status).toBe(401);
    expect(r.calls.length).toBe(0);
    expect((await r.req({ origin: 'https://tanklook.com' })).status).toBe(200); expect(r.calls.length).toBe(1);
  });
  it('rate limit is per hour, not per minute', async () => {
    let t = 1_000_000; const r = rig({ config: { turnsPerMinute: 3 }, times: () => t });
    for (let i = 0; i < 3; i++) { expect((await r.req()).status).toBe(200); t += 5 * 60_000; }   // spaced 5 minutes: still inside the hour
    expect((await r.req()).json.error.code).toBe('rate_limited');
    t += 61 * 60_000; expect((await r.req()).status).toBe(200);                                   // the window has passed
  });
  it('a session call cap stops a runaway client, and the log records requests and proposals', async () => {
    const r = rig({ config: { sessionCallCap: 2, turnsPerMinute: 50 } });
    await r.req(); await r.req();
    expect((await r.req()).json.error.code).toBe('session_cap');
    expect(r.logs.filter(l => l.ok).length).toBe(2);
  });
  it('logs the prompt and proposal locally when logContent is on, and accepts an outcome report', async () => {
    const r = rig({ config: { logContent: true } }); await r.req();
    const l = r.logs[0] as { prompt: string; proposed: { name: string }[] };
    expect(l.prompt).toBe('hello there'); expect(l.proposed[0].name).toBe('search_catalog');
    expect((await r.req({ path: '/assistant-api/report', body: { turnId: 'abc', outcome: 'applied', reason: '', summary: 'ok' } })).status).toBe(200);
    expect(r.logs.some(x => x.report === true && x.outcome === 'applied')).toBe(true);
    expect((await r.req({ path: '/assistant-api/report', token: 'nope', body: {} })).status).toBe(401);
  });
});
