// AI1 phase 2: the request handler, free of sockets so tests drive it directly. Order of checks (each fails closed, none reaches the provider
// before ALL pass): kill switch -> host/origin -> bearer token -> size -> shape -> turn rate / call count / concurrency -> budget reservation.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { costUsd } from './config.mjs';
import { SYSTEM, TOOLS } from './prompt.mjs';

const sha = s => crypto.createHash('sha256').update(String(s)).digest();
const LOCAL = /^(localhost|127\.0\.0\.1)(:\d+)?$/;
const ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const ALLOWED_BLOCKS = new Set(['text', 'tool_use', 'tool_result']);
const out = (status, json) => ({ status, json });
const err = (status, code, message) => out(status, { error: { code, message } });

/** origins: (origin) => boolean, the Origin allowlist (default: any localhost page). A request with no Origin header (curl, the eval harness) is fine: the token still decides. */
export function createHandler({ config, budget, provider, now = () => Date.now(), killed = () => false, log = () => {}, origins = o => ORIGIN.test(o) }) {
  const turns = new Map();   // turnId -> { calls, t }
  const starts = [];         // turn start times (rate limit)
  let busy = false, sessionCalls = 0;
  const windowMs = config.rateWindowMs ?? 60000;
  const owner = sha(config.ownerToken);

  const shape = body => {
    const m = body?.messages;
    if (!Array.isArray(m) || m.length < 1 || m.length > 14) return 'messages';
    if (m[0].role !== 'user' || m[m.length - 1].role !== 'user') return 'order';
    for (const x of m) {
      if (x?.role !== 'user' && x?.role !== 'assistant') return 'role';
      if (typeof x.content === 'string') { if (x.content.length > 6000) return 'length'; continue; }
      if (!Array.isArray(x.content) || x.content.length > 8) return 'content';
      for (const b of x.content) if (!b || !ALLOWED_BLOCKS.has(b.type)) return 'block';
    }
    if (body.turnId !== undefined && !/^[A-Za-z0-9-]{8,40}$/.test(body.turnId)) return 'turnId';
    return null;
  };

  return async function handle({ method, path: p, headers, bodyText }) {
    if (killed()) return err(503, 'disabled', 'The assistant is switched off.');
    if (!LOCAL.test(headers.host ?? '') || (headers.origin && !origins(headers.origin))) return err(403, 'forbidden', 'Local use only.');
    if (p === '/assistant-api/health' && method === 'GET') return out(200, { ok: true, service: 'yourarium-assistant-bridge', tokenRequired: true });   // no secrets; lets the page decide whether to show the panel
    const got = (headers.authorization ?? '').replace(/^Bearer /, '');
    if (!crypto.timingSafeEqual(sha(got), owner)) return err(401, 'unauthorized', 'Owner token required.');
    if (p === '/assistant-api/status' && method === 'GET') return out(200, { ...budget.status(), model: provider.model, turnsPerMinute: config.turnsPerMinute });
    if (p === '/assistant-api/report' && method === 'POST') {   // the page tells us what the app DID with a proposal, for the local decision log
      if (Buffer.byteLength(bodyText ?? '') > 4096) return err(413, 'too_large', 'Request too large.');
      let r; try { r = JSON.parse(bodyText); } catch { return err(400, 'bad_json', 'Bad JSON.'); }
      log({ report: true, turnId: String(r?.turnId ?? '').slice(0, 40), outcome: String(r?.outcome ?? '').slice(0, 20), reason: String(r?.reason ?? '').slice(0, 40), summary: String(r?.summary ?? '').slice(0, 600) });
      return out(200, { ok: true });
    }
    if (p !== '/assistant-api/step' || method !== 'POST') return err(404, 'not_found', 'No such route.');
    if (Buffer.byteLength(bodyText ?? '') > config.maxBodyBytes) return err(413, 'too_large', 'Request too large.');
    let body; try { body = JSON.parse(bodyText); } catch { return err(400, 'bad_json', 'Bad JSON.'); }
    const bad = shape(body); if (bad) return err(400, 'bad_request', `Bad request (${bad}).`);

    const t = now();
    for (const [k, v] of turns) if (t - v.t > 300000) turns.delete(k);
    let turnId = body.turnId, turn;
    if (turnId) {
      turn = turns.get(turnId);
      if (!turn) return err(400, 'unknown_turn', 'Unknown or expired turn.');
      if (turn.calls >= config.maxCallsPerTurn) return err(429, 'call_limit', 'Step limit for this request reached.');
    } else {
      while (starts.length && t - starts[0] > windowMs) starts.shift();
      if (starts.length >= config.turnsPerMinute) return err(429, 'rate_limited', 'Too many requests; try again later.');
      starts.push(t); turnId = crypto.randomUUID(); turn = { calls: 0, t };
    }
    if (config.sessionCallCap && sessionCalls >= config.sessionCallCap) return err(429, 'session_cap', 'This bridge session has used its call allowance; restart the bridge to continue.');
    if (busy) return err(429, 'busy', 'Another request is running.');

    const system = SYSTEM, payload = JSON.stringify([system, TOOLS, body.messages]);
    const inEst = Math.ceil(payload.length / 2.5), max = costUsd(config, inEst, config.maxOutputTokens);   // worst case, deliberately high
    const rid = budget.reserve(max);
    if (!rid) return err(402, 'budget_exhausted', 'The monthly assistant budget is used up.');
    busy = true; sessionCalls++; turn.calls++; turn.t = t; turns.set(turnId, turn);
    const t0 = now();
    try {
      const r = await provider.complete({ system, messages: body.messages, tools: TOOLS, maxTokens: config.maxOutputTokens });
      const cost = Number.isFinite(r.usage.costUsd) ? r.usage.costUsd : costUsd(config, r.usage.inputTokens, r.usage.outputTokens);   // claude-code reports its own notional figure
      budget.settle(rid, cost);
      const content = r.content.filter(b => b.type === 'text' || b.type === 'tool_use').slice(0, 8).map(b => b.type === 'text' ? { type: 'text', text: String(b.text).slice(0, 1200) } : { type: 'tool_use', id: String(b.id).slice(0, 80), name: String(b.name).slice(0, 40), input: b.input });
      const usage = { inputTokens: r.usage.inputTokens, outputTokens: r.usage.outputTokens, costUsd: +cost.toFixed(6), latencyMs: now() - t0, requestId: r.requestId, model: provider.model };
      const asked = String([...body.messages].reverse().find(m => typeof m.content === 'string')?.content ?? '').split('Request: ').pop().slice(0, 300);
      log({ turnId, call: turn.calls, ok: true, ...usage, ...(config.logContent ? { prompt: asked, proposed: content.filter(b => b.type === 'tool_use').map(b => ({ name: b.name, input: b.input })), text: content.filter(b => b.type === 'text').map(b => b.text).join(' ').slice(0, 300) } : {}) });
      return out(200, { turnId, content, stopReason: r.stopReason, usage });
    } catch (e) {
      budget.settle(rid, e?.uncertain === false ? 0 : null);   // a definite 4xx was not billed; anything unclear stays charged at the maximum
      log({ turnId, call: turn.calls, ok: false, code: e?.code ?? 'internal', latencyMs: now() - t0 });
      return err(502, e?.code ?? 'provider_error', 'The model is unavailable.');
    } finally { busy = false; }
  };
}

/** Metrics only, never prompts or responses. */
export const fileLog = dir => rec => { try { fs.mkdirSync(dir, { recursive: true }); fs.appendFileSync(path.join(dir, 'metrics.jsonl'), JSON.stringify({ ts: new Date().toISOString(), ...rec }) + '\n'); } catch { /* metrics are best effort */ } };
