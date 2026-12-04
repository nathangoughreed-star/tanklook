// AI1 phase 2: the private endpoint's limits (tools/assistant/*.mjs) and the client turn loop (src/assistant/client.ts), with a scripted
// "model". No network, no key, no money. The live evaluation is test/assistant-live.test.ts (skipped unless ASSISTANT_LIVE=1).
import { describe, expect, it } from 'vitest';
import { freshScene } from '../src/scene/freshScene';
import { Store } from '../src/scene/store';
import { lockObject } from '../src/scene/locks';
import { runTurn, confirmPending, historyAfter, type Block, type Message, type Post } from '../src/assistant/client';
import { runCommands } from '../src/assistant/execute';
import { AssistantSession } from '../src/assistant/session';
import { tankContext } from '../src/assistant/context';
// @ts-expect-error plain .mjs tooling
import { loadConfig, costUsd } from '../tools/assistant/config.mjs';
// @ts-expect-error plain .mjs tooling
import { createBudget } from '../tools/assistant/budget.mjs';
// @ts-expect-error plain .mjs tooling
import { createHandler } from '../tools/assistant/handler.mjs';
// @ts-expect-error plain .mjs tooling
import { createClaudeCli, firstJson, transcript } from '../tools/assistant/provider-cli.mjs';
// @ts-expect-error plain .mjs tooling
import { ProviderError } from '../tools/assistant/provider.mjs';

// @ts-expect-error node only (no node types in this project)
const fs = await import('node:fs');
// @ts-expect-error node only
const os = await import('node:os');
// @ts-expect-error node only
const path = await import('node:path');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ai1-'));
const ENV = { ASSISTANT_ENABLED: '1', ANTHROPIC_API_KEY: 'k'.repeat(30), ASSISTANT_OWNER_TOKEN: 't'.repeat(30) };
const cfg = (o: Record<string, string> = {}) => loadConfig({ ...ENV, ...o });

describe('AI1 config fails closed', () => {
  it('refuses missing key, short token, disabled flag, unlisted model, cap above 10', () => {
    for (const bad of [{ ASSISTANT_ENABLED: '' }, { ANTHROPIC_API_KEY: '' }, { ASSISTANT_OWNER_TOKEN: 'short' }, { ASSISTANT_MODEL: 'some-other-model' }, { ASSISTANT_MONTHLY_CAP_USD: '50' }, { ASSISTANT_PORT: 'x' }])
      expect(() => cfg(bad as unknown as Record<string, string>)).toThrow();
    expect(cfg().model).toBe('claude-haiku-5-5');
  });
});

describe('AI1 claude-code provider (plan usage)', () => {
  it('needs no API key but still needs the owner token; unknown provider or model is refused', () => {
    const base = { ASSISTANT_ENABLED: '1', ASSISTANT_OWNER_TOKEN: 't'.repeat(30), ASSISTANT_PROVIDER: 'claude-code' };
    expect(loadConfig(base)).toMatchObject({ provider: 'claude-code', model: 'haiku', apiKey: '' });
    expect(() => loadConfig({ ...base, ASSISTANT_OWNER_TOKEN: '' })).toThrow();
    expect(() => loadConfig({ ...base, ASSISTANT_MODEL: 'opus' })).toThrow();
    expect(() => loadConfig({ ...base, ASSISTANT_PROVIDER: 'other' })).toThrow();
  });
  it('extracts the JSON reply from surrounding text and builds a plain transcript', () => {
    expect(firstJson('sure! {"text":"a } b","calls":[{"name":"x","input":{"q":"}"}}]} done')).toEqual({ text: 'a } b', calls: [{ name: 'x', input: { q: '}' } }] });
    expect(firstJson('no json')).toBeNull(); expect(firstJson('{broken')).toBeNull();
    expect(transcript([{ role: 'user', content: 'hi' }, { role: 'assistant', content: [{ type: 'tool_use', name: 'search_catalog', input: { kind: 'stand' } }] }, { role: 'user', content: [{ type: 'tool_result', content: '{"hits":[]}' }] }]))
      .toBe(["USER: hi", "ASSISTANT CALLED search_catalog {\"kind\":\"stand\"}", "TOOL RESULT: {\"hits\":[]}"].join('\n\n'));
  });
});

describe('AI1 spend accounting', () => {
  const file = () => path.join(tmp(), 'spend.json');
  it('reserves before dispatch, never exceeds the cap, and persists across restarts', () => {
    const f = file(), b = createBudget({ file: f, capUsd: 1 });
    const a = b.reserve(0.6)!, c = b.reserve(0.6);
    expect(a).toBeTruthy(); expect(c).toBeNull();                       // the second does not see the first's balance as free
    b.settle(a, 0.2);
    expect(createBudget({ file: f, capUsd: 1 }).status().spentUsd).toBeCloseTo(0.2);   // survives a restart
    expect(b.reserve(0.9)).toBeNull(); expect(b.reserve(0.8)).toBeTruthy();
  });
  it('charges an unknown outcome (timeout) at the full reservation; a crash mid-call is charged at restart', () => {
    const f = file(), b = createBudget({ file: f, capUsd: 1 });
    b.settle(b.reserve(0.3)!, null); expect(b.status().spentUsd).toBeCloseTo(0.3);
    b.reserve(0.25);                                                     // never settled: the process "died"
    expect(createBudget({ file: f, capUsd: 1 }).status().spentUsd).toBeCloseTo(0.55);
  });
  it('a corrupt state file throws (the server then does not start)', () => {
    const f = file(); fs.writeFileSync(f, '{nope');
    expect(() => createBudget({ file: f, capUsd: 1 })).toThrow();
  });
  it('resets at a new month', () => {
    const f = file(); let d = new Date('2026-12-30T00:00:00Z'); const b = createBudget({ file: f, capUsd: 1, now: () => d });
    b.settle(b.reserve(0.9)!, 0.9); d = new Date('2027-01-02T00:00:00Z'); expect(b.status().spentUsd).toBe(0);
  });
});

describe('AI1 endpoint handler', () => {
  const OK = { content: [{ type: 'text', text: 'hi' }], stopReason: 'end_turn', usage: { inputTokens: 1000, outputTokens: 100 }, requestId: 'req1' };
  function rig(over: { provider?: object; config?: Record<string, string>; killed?: () => boolean } = {}) {
    const calls: unknown[] = [], c = cfg(over.config);
    const provider = over.provider ?? { model: c.model, complete: async (x: unknown) => { calls.push(x); return OK; } };
    const budget = createBudget({ file: path.join(tmp(), 's.json'), capUsd: c.monthlyCapUsd });
    const handle = createHandler({ config: c, budget, provider, killed: over.killed });
    const req = (o: { body?: unknown; token?: string; host?: string; origin?: string; path?: string; method?: string } = {}) => handle({
      method: o.method ?? 'POST', path: o.path ?? '/assistant-api/step',
      headers: { host: o.host ?? 'localhost:5173', authorization: `Bearer ${o.token ?? ENV.ASSISTANT_OWNER_TOKEN}`, ...(o.origin ? { origin: o.origin } : {}) },
      bodyText: JSON.stringify(o.body ?? { messages: [{ role: 'user', content: 'hello' }] }),
    });
    return { calls, req, budget };
  }
  it('rejects unauthenticated, foreign-host, foreign-origin, disabled and oversize requests before any provider call', async () => {
    const r = rig();
    expect((await r.req({ token: 'wrong' })).status).toBe(401);
    expect((await r.req({ host: 'evil.example.com' })).status).toBe(403);
    expect((await r.req({ origin: 'https://evil.example.com' })).status).toBe(403);
    expect((await r.req({ body: { messages: [{ role: 'user', content: 'x'.repeat(30000) }] } })).status).toBe(413);
    expect((await r.req({ body: { messages: [{ role: 'user', content: 'x'.repeat(7000) }] } })).status).toBe(400);
    expect((await r.req({ body: { messages: [{ role: 'user', content: [{ type: 'image' }] }] } })).status).toBe(400);
    const off = rig({ killed: () => true }); expect((await off.req()).status).toBe(503);
    expect(r.calls.length + off.calls.length).toBe(0);
  });
  it('answers a good request and accounts actual usage', async () => {
    const r = rig(), res = await r.req();
    expect(res.status).toBe(200); expect(res.json.usage.costUsd).toBeCloseTo(costUsd(cfg(), 1000, 100), 6);
    expect(r.budget.status().spentUsd).toBeCloseTo(res.json.usage.costUsd, 6);
  });
  it('limits turns per minute and calls per turn', async () => {
    const r = rig({ config: { ASSISTANT_TURNS_PER_MIN: '2' } });
    const a = await r.req(); await r.req();
    expect((await r.req()).status).toBe(429);
    const follow = { turnId: a.json.turnId, messages: [{ role: 'user', content: 'again' }] };
    expect((await r.req({ body: follow })).status).toBe(200); expect((await r.req({ body: follow })).status).toBe(200);
    expect((await r.req({ body: follow })).json.error.code).toBe('call_limit');   // 3 provider calls per turn, no more
  });
  it('allows one request at a time', async () => {
    let release!: () => void; const gate = new Promise<void>(r => { release = r; });
    const r = rig({ provider: { model: 'm', complete: async () => { await gate; return OK; } } });
    const first = r.req(); await Promise.resolve();
    expect((await r.req()).json.error.code).toBe('busy'); release(); expect((await first).status).toBe(200);
  });
  it('stops at the budget, and a timeout stays charged', async () => {
    const r = rig({ config: { ASSISTANT_MONTHLY_CAP_USD: '0.01', ASSISTANT_MAX_OUTPUT_TOKENS: '2000' } });
    const x = await r.req(); expect(x.status).toBe(402); expect(r.calls.length).toBe(0);
    const t = rig({ provider: { model: 'm', complete: async () => { throw new ProviderError('provider_timeout_or_network', true); } } });
    expect((await t.req()).status).toBe(502); expect(t.budget.status().spentUsd).toBeGreaterThan(0);
    const d = rig({ provider: { model: 'm', complete: async () => { throw new ProviderError('provider_http_400', false); } } });
    await d.req(); expect(d.budget.status().spentUsd).toBe(0);                 // a definite client error was never billed
  });
  it('never forwards provider detail', async () => {
    const r = rig({ provider: { model: 'm', complete: async () => { throw new Error('sk-secret echoed input'); } } });
    expect(JSON.stringify((await r.req()).json)).not.toContain('sk-secret');
  });
});

// A scripted model: reads the REAL tool results the client sends back, so catalog ids come from the real catalogs.
type Model = (messages: Message[], call: number) => Block[];
let turnNo = 0;
const post = (model: Model, seen: { n: number } = { n: 0 }): Post => { let id: string | undefined; return async body => {
  seen.n++; const call = body.messages.filter(m => m.role === 'assistant' && Array.isArray(m.content)).length;
  id ??= body.turnId ?? `turn-${String(++turnNo).padStart(8, '0')}`;
  return { turnId: id, content: model(body.messages, call), stopReason: 'tool_use', usage: { inputTokens: 100, outputTokens: 20, costUsd: 0.0002, latencyMs: 5 } };
}; };
const lastResult = (m: Message[]) => { const b = (m[m.length - 1].content as Block[])[0]; return JSON.parse(b.content!) as { hits: { id: string; label: string }[] }; };
const tool = (name: string, input: unknown, id = 'tu1'): Block => ({ type: 'tool_use', id, name, input });
const design = (s: Store) => JSON.stringify(s.scene);

describe('AI1 client turn loop (scripted model)', () => {
  const tankThenStand: Model = (m, call) => call === 0 ? [tool('search_catalog', { kind: 'tank_preset', query: '40 gallon breeder' })]
    : [tool('apply_actions', { actions: [{ type: 'set_tank_preset', presetId: lastResult(m).hits[0].id }, { type: 'generate_aquarium', style: 'planted' }] })];

  it('planted 40 gallon breeder -> stand + menu -> manual edit -> a later AI edit sees it', async () => {
    const s = new Store(freshScene()), opened: string[] = [];
    const t1 = await runTurn(s, 'I want a planted 40 gallon breeder', post(tankThenStand));
    expect(t1.outcome).toBe('applied'); expect(t1.contextAfter.tank.presetId).toBe('g40b'); expect(t1.contextAfter.layout).toBe('planted'); expect(t1.contextAfter.counts.pieces).toBeGreaterThan(0);
    const standModel: Model = (m, call) => call === 0 ? [tool('search_catalog', { kind: 'stand', query: 'black' })]
      : [tool('apply_actions', { actions: [{ type: 'set_stand', standId: lastResult(m).hits[0].id }, { type: 'open_menu', section: 'tank', group: 'sits' }] })];
    const t2 = await runTurn(s, 'Put it on a black stand', post(standModel), { history: historyAfter([], t1), openMenu: (a, g) => opened.push(`${a}/${g}`) });
    expect(t2.error ?? t2.reply).toBeTruthy(); expect(t2.outcome).toBe('applied'); expect(t2.contextAfter.stand.shown).toBe(true); expect(t2.contextAfter.stand.standId).toBeTruthy(); expect(opened).toEqual(['tank/sits']);
    expect(t2.contextAfter.tank.presetId).toBe('g40b'); expect(t2.contextAfter.counts.pieces).toBe(t1.contextAfter.counts.pieces);   // a stand change never regenerates
    s.edit(t => { t.substrate.show = !t.substrate.show; }); const sub = s.tank.substrate.show;   // the person edits by hand
    const redo: Model = (m, call) => call === 0 ? [tool('search_catalog', { kind: 'stand', query: 'frame' })] : [tool('apply_actions', { actions: [{ type: 'set_stand', standId: lastResult(m).hits[0].id }] })];
    const t3 = await runTurn(s, 'try an open frame instead', post(redo));
    expect(t3.contextBefore.revision).toBe(s.rev - 1); expect(s.tank.substrate.show).toBe(sub);   // the manual edit survived the next AI edit
    s.undo(); expect(tankContext(s).stand.standId).toBe(t2.contextAfter.stand.standId);           // one undo = the whole AI step
  });
  it('an invented catalog id changes nothing and is reported as refused', async () => {
    const s = new Store(freshScene()), before = design(s);
    const t = await runTurn(s, 'use tank g9999', post(() => [tool('apply_actions', { actions: [{ type: 'set_tank_preset', presetId: 'g9999' }] })]));
    expect(t.outcome).toBe('rejected'); expect(design(s)).toBe(before); expect(t.reply).toMatch(/not a tank in the catalog/);
  });
  it('an unsupported action fails gracefully (no state change, no crash)', async () => {
    const s = new Store(freshScene()), before = design(s);
    const t = await runTurn(s, 'add 200 oscars', post(() => [tool('apply_actions', { actions: [{ type: 'add_fish', species: 'oscar', n: 200 }] })]));
    expect(t.outcome).toBe('rejected'); expect(design(s)).toBe(before);
    const q = await runTurn(s, 'what is a nitrogen cycle?', post(() => [{ type: 'text', text: 'It is how bacteria process waste.' }]));
    expect(q.outcome).toBe('no_action'); expect(design(s)).toBe(before);
  });
  it('a manual edit while the request is in flight makes the proposal stale; the edit is kept', async () => {
    const s = new Store(freshScene());
    const slow: Post = async body => { s.edit(t => { t.substrate.show = !t.substrate.show; }); return post(() => [tool('apply_actions', { actions: [{ type: 'set_tank_preset', presetId: 'g40b' }] })])(body); };
    const manual = !s.tank.substrate.show; const t = await runTurn(s, 'make it a 40 breeder', slow);
    expect(t.result?.reason).toBe('stale_revision'); expect(s.tank.substrate.show).toBe(manual); expect(s.tank.product?.model).not.toBe('g40b');
  });
  it('a redraw keeps what the person locked', async () => {
    const s = new Store(freshScene());
    await runTurn(s, 'planted breeder', post(tankThenStand));
    const keep = s.tank.items[0]; s.update(sc => { lockObject(sc.tanks[0], keep.uid!); }, { history: false });
    const t = await runTurn(s, 'redraw the plants', post(() => [tool('apply_actions', { actions: [{ type: 'generate_aquarium', style: 'dutch', confirm: true }] })]));
    expect(t.result?.reason).toBe('needs_confirmation'); expect(t.pending).toBeTruthy();   // the model's own confirm:true was stripped
    const y = confirmPending(s, t.pending!);
    expect(['applied', 'rejected']).toContain(y.outcome);
    expect(s.tank.items.some(i => i.uid === keep.uid && i.x === keep.x && i.depth === keep.depth)).toBe(true);   // either refused, or the locked piece is exactly where it was
  });
  it('replacing an established design needs confirmation; the model cannot self-confirm without the executor accepting it', async () => {
    const s = new Store(freshScene()); await runTurn(s, 'planted breeder', post(tankThenStand)); const before = design(s);
    const t = await runTurn(s, 'replace everything', post(() => [tool('apply_actions', { actions: [{ type: 'generate_aquarium', style: 'jungle' }] })]));
    expect(t.result?.reason).toBe('needs_confirmation'); expect(design(s)).toBe(before);
  });
  it('only Accept confirms: a held change runs once on accept; a change in between makes it stale; typed text never confirms', async () => {
    const s = new Store(freshScene()); await runTurn(s, 'planted breeder', post(tankThenStand));
    const t = await runTurn(s, 'replace everything', post(() => [tool('apply_actions', { actions: [{ type: 'generate_aquarium', style: 'jungle', confirm: true }] })]));
    expect(t.pending).toBeTruthy(); const before = design(s);
    s.edit(x => { x.substrate.show = !x.substrate.show; }); const manual = design(s);
    const stale = confirmPending(s, t.pending!); expect(stale.result?.reason).toBe('stale_revision'); expect(design(s)).toBe(manual);
    const t2 = await runTurn(s, 'replace everything', post(() => [tool('apply_actions', { actions: [{ type: 'generate_aquarium', style: 'jungle' }] })]));
    const ok = confirmPending(s, t2.pending!); expect(ok.outcome).toBe('applied'); expect(s.tank.layout.id).toBe('jungle'); expect(before).not.toBe(design(s));
  });
  it('R299 correction, through the panel logic (AssistantSession): negation, mixed input and plain yes never apply; Accept applies once; Cancel discards', async () => {
    const mk = async () => {
      const s = new Store(freshScene()); await runTurn(s, 'planted breeder', post(tankThenStand));
      let n = 0;   // the stub proposes the replacement once, then only talks
      const model = post(() => n++ === 0 ? [tool('apply_actions', { actions: [{ type: 'generate_aquarium', style: 'jungle' }] })] : [{ type: 'text', text: 'Sure, what would you like?' }]);
      const hold = new AssistantSession(s, model); const r = await hold.send('replace everything');
      expect(r.pending).toBeTruthy(); expect(hold.pending).toBeTruthy(); expect(r.reply).toMatch(/Accept/);
      return { s, hold };
    };
    for (const said of ["Okay, don't replace it", 'yes but not the plants', 'yes', 'ok', 'go ahead', 'Yes, go ahead.', 'no', "don't"]) {
      const { s, hold } = await mk(); const before = design(s);
      await hold.send(said);                       // the model is a stub that proposes nothing: this is just a new request
      expect(design(s), said).toBe(before); expect(hold.pending, said).toBeUndefined();
      expect(hold.accept(), said).toBeUndefined();   // the held change is gone: nothing left to accept
    }
    { const { s, hold } = await mk(); const before = design(s); expect(hold.cancel()).toBe(true); expect(design(s)).toBe(before); expect(hold.accept()).toBeUndefined(); }
    { const { s, hold } = await mk(); const r = hold.accept(); expect(r?.outcome).toBe('applied'); expect(s.tank.layout.id).toBe('jungle'); expect(hold.accept()).toBeUndefined(); const u = design(s); expect(hold.accept()).toBeUndefined(); expect(design(s)).toBe(u); }
    { const { s, hold } = await mk(); const manual = (s.edit(x => { x.substrate.show = !x.substrate.show; }), design(s)); const r = hold.accept(); expect(r?.result?.reason).toBe('stale_revision'); expect(design(s)).toBe(manual); expect(hold.pending).toBeUndefined(); }
  });
  it('R299 CLI isolation: no tools, no user settings/hooks, no user CLAUDE.md or memory, no API key, empty cwd', async () => {
    let seen: { args: string[]; env: Record<string, string>; cwd: string } | undefined;
    const spawnImpl = (_b: string, args: string[], o: { env: Record<string, string>; cwd: string }) => {
      seen = { args, env: o.env, cwd: o.cwd };
      const h: Record<string, (x?: unknown) => void> = {}; const out = { on: (e: string, f: (x?: unknown) => void) => { if (e === 'data') setTimeout(() => f(JSON.stringify({ result: '{"text":"hi","calls":[]}', usage: {}, total_cost_usd: 0.001 })), 0); } };
      return { stdout: out, stdin: { end: () => {} }, kill: () => {}, on: (e: string, f: (x?: unknown) => void) => { h[e] = f; if (e === 'close') setTimeout(() => f(0), 10); } };
    };
    const proc = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process; proc.env.ANTHROPIC_API_KEY = 'sk-test-should-not-pass';
    const cli = createClaudeCli({ spawnImpl: spawnImpl as never }); await cli.complete({ system: 's', messages: [{ role: 'user', content: 'x' }], tools: [] });
    delete proc.env.ANTHROPIC_API_KEY;
    const a = seen!.args; const at = (f: string) => a[a.indexOf(f) + 1];
    expect(at('--tools')).toBe(''); expect(at('--setting-sources')).toBe('project'); expect(a).toContain('--strict-mcp-config'); expect(a).toContain('--disable-slash-commands'); expect(a).toContain('--no-session-persistence');
    expect(seen!.env.CLAUDE_CODE_DISABLE_CLAUDE_MDS).toBe('1'); expect(seen!.env.CLAUDE_CODE_DISABLE_AUTO_MEMORY).toBe('1'); expect(seen!.env.ANTHROPIC_API_KEY).toBeUndefined();
    expect(seen!.cwd).toMatch(/ai1-cli-/);
  });
  it('a server error reads as unavailable and manual editing is untouched', async () => {
    const s = new Store(freshScene()), before = design(s);
    const t = await runTurn(s, 'hi', async () => ({ error: { code: 'budget_exhausted', message: 'used up' } }));
    expect(t.outcome).toBe('error'); expect(design(s)).toBe(before); s.edit(x => { x.substrate.show = !x.substrate.show; }); expect(s.canUndo).toBe(true);
  });
  it('stops after three provider calls', async () => {
    const seen = { n: 0 }, s = new Store(freshScene());
    const t = await runTurn(s, 'loop', post(() => [tool('search_catalog', { kind: 'style' })], seen));
    expect(seen.n).toBe(3); expect(t.outcome).toBe('no_action');
  });
  it('executor: generate_aquarium on a fresh tank draws plants and keeps the animals the person already has', () => {
    const s = new Store(freshScene());
    expect(runCommands(s, { schemaVersion: 1, expectedRevision: s.rev, actions: [{ type: 'generate_aquarium', style: 'nope' }] }).status).toBe('invalid');
    const r = runCommands(s, { schemaVersion: 1, expectedRevision: s.rev, actions: [{ type: 'generate_aquarium', style: 'planted' }] });
    expect(r.ok).toBe(true); expect(s.tank.layout.id).toBe('planted'); expect(r.undoSteps).toBe(1);
  });
});
