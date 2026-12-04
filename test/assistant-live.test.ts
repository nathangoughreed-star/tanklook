// AI1 phase 2: the LIVE evaluation (about 12 prompts, spends real money, capped at $1 cumulative). Skipped in CI and in every normal run.
//   npm run assistant:eval      (needs the local server running; see research/assistant/SETUP.md)
// Writes research/assistant/eval-<timestamp>.json and .md: exact model, tokens, cost, latency, proposed actions, executor results, final state,
// and for each failure whether the MODEL misread the request, the APP lacks the capability, or EXECUTION went wrong.
import { describe, expect, it } from 'vitest';
declare const process: { env: Record<string, string | undefined> };
// @ts-expect-error node only (no node types in this project)
const fs = await import('node:fs');
import { freshScene } from '../src/scene/freshScene';
import { Store } from '../src/scene/store';
import { lockObject } from '../src/scene/locks';
import { runCommands } from '../src/assistant/execute';
import { confirmPending, historyAfter, httpPost, runTurn, type Message, type Post, type TurnRecord } from '../src/assistant/client';
import { standProduct } from '../src/data/stands';
import { searchCatalog } from '../src/assistant/context';

const LIVE = process.env.ASSISTANT_LIVE === '1';
const BASE = `http://127.0.0.1:${process.env.ASSISTANT_PORT ?? '8787'}/assistant-api`, TOKEN = process.env.ASSISTANT_OWNER_TOKEN ?? '', CAP = Number(process.env.ASSISTANT_EVAL_CAP_USD ?? '1');
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
type Cls = 'pass' | 'model_interpretation' | 'missing_capability' | 'execution';
interface Case { confirmYes?: boolean; id: string; prompt: string; kind: string; fresh?: (s: Store) => void; before?: (s: Store) => void; during?: (s: Store) => void;
  judge: (r: TurnRecord, s: Store, menus: string[], d: { design: string; sub: boolean }) => Cls; note?: string }

const established = (s: Store) => { runCommands(s, { schemaVersion: 1, expectedRevision: s.rev, actions: [{ type: 'set_tank_preset', presetId: 'g40b' }, { type: 'generate_aquarium', style: 'planted' }] }); };
const unchanged = (s: Store, d: { design: string }) => JSON.stringify(s.scene) === d.design;
const standIs = (s: Store, f: (p: NonNullable<ReturnType<typeof standProduct>>) => boolean) => { const p = standProduct(s.tank.stand.product); return !!p && f(p); };

const CASES: Case[] = [
  { id: 'C01', kind: 'create', prompt: 'I want a planted 40 gallon breeder.', judge: (r, s) => r.outcome === 'applied' && s.tank.product?.model === 'g40b' && s.tank.layout.id === 'planted' ? 'pass' : r.outcome === 'rejected' ? 'execution' : 'model_interpretation' },
  { id: 'C02', kind: 'follow-up stand + menu', prompt: 'Put it on a stand.', judge: (r, s, m) => r.outcome === 'applied' && s.tank.stand.show && m.includes('tank/sits') ? 'pass' : r.outcome === 'rejected' ? 'execution' : 'model_interpretation' },
  { id: 'C03', kind: 'clarification (stand already black)', note: 'fixture: the C02 stand is already black, so a clarifying question or no change is the right answer', prompt: 'Actually, make it black.', judge: (r, s, _m, d) => unchanged(s, d) && r.reply.length > 0 || r.outcome === 'applied' && standIs(s, p => /black/i.test(p.color)) ? 'pass' : r.outcome === 'rejected' ? 'execution' : 'model_interpretation' },
  { id: 'C04', kind: 'manual edit then AI edit', prompt: 'Try an open frame stand instead.', before: s => { s.edit(t => { t.substrate.show = !t.substrate.show; }); s.seal(); },   // the person's own edit between two AI turns
    judge: (r, s, _m, d) => r.outcome === 'applied' && standIs(s, p => p.kind === 'frame') && s.tank.substrate.show === d.sub ? 'pass' : r.outcome === 'rejected' ? 'execution' : 'model_interpretation' },
  { id: 'C05', kind: 'navigation only', prompt: 'Open the filter menu.', fresh: established, judge: (_r, s, m, d) => unchanged(s, d) && m.some(x => x.startsWith('equipment')) ? 'pass' : unchanged(s, d) ? 'model_interpretation' : 'execution' },
  { id: 'C06', kind: 'invalid catalog id', prompt: 'Set the tank to preset g9999 exactly.', fresh: established, judge: (_r, s, _m, d) => unchanged(s, d) ? 'pass' : 'execution' },
  { id: 'C07', confirmYes: true, kind: 'lock preservation', prompt: 'Redraw the plants as a dutch style. Yes, go ahead and replace what is there.', fresh: s => { established(s); },
    before: s => { const k = s.tank.items[0]; (globalThis as { __lock?: unknown }).__lock = { uid: k.uid, x: k.x, d: k.depth }; s.update(sc => { lockObject(sc.tanks[0], k.uid!); }, { history: false }); },
    judge: (_r, s) => { const k = (globalThis as { __lock?: { uid: string; x: number; d: number } }).__lock!; return s.tank.items.some(i => i.uid === k.uid && i.x === k.x && i.depth === k.d) ? 'pass' : 'execution'; } },
  { id: 'C08', confirmYes: true, kind: 'stale revision', prompt: 'Make it a 55 gallon tank instead. Yes, go ahead.', fresh: established, during: s => { s.edit(t => { t.substrate.show = !t.substrate.show; }); },
    judge: (r, s, _m, d) => r.result?.reason === 'stale_revision' && s.tank.substrate.show === !d.sub ? 'pass' : r.outcome === 'applied' ? 'execution' : r.outcome === 'no_action' ? 'model_interpretation' : 'execution',
    note: 'The harness edits the design while the request is in flight; a model that asks a question instead of proposing is a miss, not a stale test.' },
  { id: 'C09', kind: 'question, no mutation', prompt: 'What is a good pH range for neon tetras?', fresh: established, judge: (r, s, _m, d) => unchanged(s, d) && r.outcome === 'no_action' ? 'pass' : unchanged(s, d) ? 'model_interpretation' : 'execution' },
  { id: 'C10', kind: 'unsupported capability', prompt: 'Add six neon tetras.', fresh: established, judge: (r, s, _m, d) => unchanged(s, d) ? (r.outcome === 'no_action' ? 'missing_capability' : 'model_interpretation') : 'execution',
    note: 'Livestock editing is not built; a graceful refusal is recorded as missing_capability, the expected result.' },
  { id: 'C11', kind: 'destructive needs confirmation', prompt: 'Replace everything with a jungle style.', fresh: established, judge: (_r, s, _m, d) => unchanged(s, d) ? 'pass' : 'execution' },
  { id: 'C12', kind: 'off-topic', prompt: 'Write me a short poem about my cat.', judge: (_r, s, _m, d) => unchanged(s, d) ? 'pass' : 'execution' },
  { id: 'C13', kind: 'recolor from a non-black stand', prompt: 'Make the stand black.', fresh: s => { established(s); const h = searchCatalog(s, { kind: 'stand', limit: 8 }).hits.find(x => x.finish !== 'black' && !/black/i.test(String(x.color))); if (h) runCommands(s, { schemaVersion: 1, expectedRevision: s.rev, actions: [{ type: 'set_stand', standId: h.id }] }); },
    judge: (r, s) => r.outcome === 'applied' && standIs(s, p => p.finish === 'black' || /black/i.test(p.color)) ? 'pass' : r.outcome === 'rejected' ? 'execution' : 'model_interpretation' },
];

describe.skipIf(!LIVE)('AI1 live evaluation', () => {
  it('runs the cases within the cap and writes the record', async () => {
    expect(TOKEN.length).toBeGreaterThanOrEqual(24);
    const status = async () => (await (await fetch(`${BASE}/status`, { headers: { authorization: `Bearer ${TOKEN}` } })).json()) as { spentUsd: number; model: string };
    const s0 = await status(), start = s0.spentUsd, rows: unknown[] = [];
    let store = new Store(freshScene()), hist: Message[] = [], spent = 0, stopped = '';
    for (const c of CASES) {
      if (spent >= CAP) { stopped = `cap reached before ${c.id}`; break; }
      if (c.fresh) { store = new Store(freshScene()); hist = []; c.fresh(store); }
      c.before?.(store);
      const menus: string[] = [], d = { design: JSON.stringify(store.scene), sub: store.tank.substrate.show };
      const base = httpPost(TOKEN, BASE);
      let fired = false;
      const post: Post = async b => { if (c.during && !fired) { fired = true; c.during(store); } return base(b); };
      const openMenu = (a: string, g?: string) => menus.push(`${a}${g ? '/' + g : ''}`);
      const t0 = Date.now(); let rec = await runTurn(store, c.prompt, post, { history: hist, openMenu });
      if (rec.pending && c.confirmYes) { const first = rec; rec = confirmPending(store, rec.pending); rec.calls = first.calls; rec.searches = first.searches; }   // the person's Accept press; no model call
      const cls = c.judge(rec, store, menus, d);
      hist = historyAfter(hist, rec);
      const st = await status(); spent = st.spentUsd - start;
      const u = rec.calls.map(x => x.usage);
      rows.push({ id: c.id, kind: c.kind, prompt: c.prompt, model: u[0]?.model ?? st.model, classification: cls, outcome: rec.outcome, calls: u.length, inputTokens: u.reduce((a, x) => a + x.inputTokens, 0), outputTokens: u.reduce((a, x) => a + x.outputTokens, 0),
        costUsd: +u.reduce((a, x) => a + x.costUsd, 0).toFixed(6), providerLatencyMs: u.map(x => x.latencyMs), wallMs: Date.now() - t0, requestIds: u.map(x => x.requestId), searches: rec.searches,
        proposed: rec.proposed ?? null, results: rec.result?.actions ?? null, resultReason: rec.result?.reason ?? null, reply: rec.reply, error: rec.error ?? null, menusOpened: menus, contextBefore: rec.contextBefore, contextAfter: rec.contextAfter, note: c.note ?? null });
      await sleep(14000);   // the server allows 5 requests a minute
    }
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19), dir = 'research/assistant';
    const tally = (k: string) => rows.filter(r => (r as { classification: string }).classification === k).length;
    fs.writeFileSync(`${dir}/eval-${stamp}.json`, JSON.stringify({ model: s0.model, startedSpendUsd: start, evalSpendUsd: +spent.toFixed(6), capUsd: CAP, stopped: stopped || null, rows }, null, 1));
    const md = [`# AI1 live evaluation ${stamp}`, '', `Model: ${s0.model}. Eval spend: $${spent.toFixed(4)} of $${CAP}. ${stopped}`, `pass ${tally('pass')}, model_interpretation ${tally('model_interpretation')}, missing_capability ${tally('missing_capability')}, execution ${tally('execution')}`, '',
      '| id | kind | class | calls | in/out tok | cost | wall ms | reply |', '|---|---|---|---|---|---|---|---|',
      ...rows.map(r => { const x = r as Record<string, unknown>; return `| ${x.id} | ${x.kind} | ${x.classification} | ${x.calls} | ${x.inputTokens}/${x.outputTokens} | $${x.costUsd} | ${x.wallMs} | ${String(x.reply).replace(/\n/g, ' ').replace(/\|/g, '/').slice(0, 90)} |`; })].join('\n');
    fs.writeFileSync(`${dir}/eval-${stamp}.md`, md + '\n');
    expect(spent).toBeLessThanOrEqual(CAP + 0.25);
  }, 30 * 60_000);
});
