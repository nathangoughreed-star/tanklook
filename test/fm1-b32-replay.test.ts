// FM1 (R324) B-32: offline coverage replay. MEASURE ONLY: it changes no generator code and builds no rotation.
// Not part of the suite: it runs only with FM1_B32=1 (scripts/fm1-b32-replay.mjs sets it, keeps the machine-load rule, and writes the raw data).
//   cells = briefs x world types (habitat direction) x locks x project state; each cell is one A/B session of R rounds with a FIXED chooser
//   (the champion alternates: A keeps it on even rounds, B takes it on odd ones, so the session sees both the "improve" and the "out-of-family" paths).
// Clock: budgetMs is huge, so the generator stops on `coverage` (or when it runs out of sources), never on a wall-clock deadline: this diagnoses RANKING and
// reach, not latency (BACKLOG row 32; ChatGPT 7444356570). Time per call is recorded as `ms` for information only.
import { describe, it } from 'vitest';
import { defaultSetup } from '../src/scene/defaults';
import { regenerate } from '../src/scene/starter';
import { ensureUids } from '../src/scene/uid';
import { IN } from '../src/scene/physics';
import { lockObject } from '../src/scene/locks';
import { emptyBrief } from '../src/ui/setupBrief';
import { clearPairCache, nextPair, type PoolMetrics } from '../src/scene/pairGen';
import { applyQuickPrefs, emptyAnswers, type QuickAnswers } from '../src/scene/quickPrefs';
import { QUICK_ARCHETYPES } from '../src/scene/quickArchetypes';
import { volume } from '../src/scene/physics';
import type { CandidateRecord, DiscoverySession, HabitatDirection } from '../src/scene/discoveryTypes';
import type { TankSetup } from '../src/scene/types';

// @ts-expect-error node only (no node types in this project)
const fs = await import('node:fs');
// @ts-expect-error node only
const env: Record<string, string | undefined> = process.env;
const ON = !!env.FM1_B32, ROUNDS = +(env.FM1_B32_ROUNDS ?? 6), OUT = env.FM1_B32_OUT ?? 'research/chatgpt/data/FM1-B32', LIMIT = +(env.FM1_B32_LIMIT ?? 0), ONLY = env.FM1_B32_ONLY;

const project = (stocked: boolean, salt: boolean): TankSetup => { const t = structuredClone(defaultSetup()); t.tank = { ...t.tank, L: 36 * IN, D: 18 * IN, H: 16 * IN }; t.water.on = true; t.water.level = 0.9; t.water.salt = salt; t.lid = 'glass'; t.layout = { ...t.layout, id: salt ? 'reef' : 'nature', seed: 7 }; regenerate(t, 'all', 1); if (!stocked) t.fish = []; return ensureUids(t); };

/** 22 briefs: no answers, size answers, single cards, card pairs, an avoid, and the answers a typical first visitor gives. Cards are the habitat's own (quickArchetypes). */
const fwCards = QUICK_ARCHETYPES.filter(a => a.habitat === 'freshwater').map(a => a.key), swCards = QUICK_ARCHETYPES.filter(a => a.habitat === 'saltwater').map(a => a.key);
const BRIEFS: { id: string; a: QuickAnswers }[] = [
  { id: 'none', a: emptyAnswers() },
  { id: 'size-small', a: { ...emptyAnswers(), size: 'small' } }, { id: 'size-medium', a: { ...emptyAnswers(), size: 'medium' } }, { id: 'size-large', a: { ...emptyAnswers(), size: 'large' } },
  ...fwCards.slice(0, 6).map((k, i) => ({ id: `fw-like-${i + 1}`, a: { ...emptyAnswers(), arch: { [k]: 'interested' } } as QuickAnswers })),
  ...swCards.slice(0, 2).map((k, i) => ({ id: `sw-like-${i + 1}`, a: { ...emptyAnswers(), arch: { [k]: 'interested' } } as QuickAnswers })),
  { id: 'fw-like-pair', a: { ...emptyAnswers(), arch: { [fwCards[0]]: 'interested', [fwCards[1]]: 'interested' } } },
  { id: 'fw-like-avoid', a: { ...emptyAnswers(), arch: { [fwCards[0]]: 'interested', [fwCards[2]]: 'avoid' } } },
  { id: 'fw-avoid-two', a: { ...emptyAnswers(), arch: { [fwCards[0]]: 'avoid', [fwCards[1]]: 'avoid' } } },
  { id: 'no-snails', a: { ...emptyAnswers(), avoid: ['snails'] } }, { id: 'no-live-plants', a: { ...emptyAnswers(), avoid: ['no-live-plants'] } },
  { id: 'small-like', a: { ...emptyAnswers(), size: 'small', arch: { [fwCards[3] ?? fwCards[0]]: 'interested' } } },
  { id: 'large-like', a: { ...emptyAnswers(), size: 'large', arch: { [fwCards[4] ?? fwCards[0]]: 'interested' } } },
  { id: 'sw-none-small', a: { ...emptyAnswers(), size: 'small' } },
];
const WORLDS: HabitatDirection[] = ['unsure', 'freshwater', 'saltwater'];
const LOCKS = ['none', 'tank', 'animals'] as const;
const STATES = ['stocked', 'new'] as const;

/** A look is its title: a catalogue look is named ("Dutch Garden"), a variation of the project is "Freshwater tank: <animals>". */
const lookOf = (r: CandidateRecord) => { const id = r.snapshot.layout.id; return { look: r.facts.title, layout: id, catalogue: !/ tank: /.test(r.facts.title), title: r.facts.title, gal: Math.round(volume(r.snapshot.tank).litres / 3.785 * 10) / 10, world: r.snapshot.water.on ? (r.snapshot.water.salt ? 'saltwater' : 'freshwater') : 'dry', key: r.key }; };

function session(brief: ReturnType<typeof emptyBrief>, tank: TankSetup, direction: HabitatDirection) {
  clearPairCache();
  const hist = new Map<string, CandidateRecord>(), shown: string[] = [], s: DiscoverySession = { id: 's1', baseRev: 1, scope: ['tank', 'animals', 'plants', 'hardscape', 'substrate'], freezes: [], direction, comparisons: [], status: 'active' } as DiscoverySession;
  const p = { tank, rev: 1 }, rounds: unknown[] = [];
  for (let i = 0; i < ROUNDS; i++) {
    const t0 = Date.now(); let m: PoolMetrics | undefined;
    const r = nextPair(p, brief, s, id => hist.get(id), { shownKeys: shown, now: 1e12, budgetMs: 600000, metrics: (x: PoolMetrics) => { m = x; } } as never);
    if (!r.ok) { rounds.push({ i, ok: false, why: r.conflicts[0] ?? '' }); break; }
    for (const rec of [r.a, r.b]) { hist.set(rec.id, rec); if (rec.key) shown.push(rec.key); }
    rounds.push({ i, ok: true, type: i ? 'champion' : 'first', a: lookOf(r.a), b: lookOf(r.b), pairDistance: m?.pairDistance, pairDistinct: m?.pairDistinct, strategy: m?.strategy, stop: m?.stop, pooled: m?.pooled, usable: m?.usable, families: m?.families, looksTried: m?.looksTried, ms: Date.now() - t0 });
    s.championId = i % 2 === 0 ? r.a.id : r.b.id;   // the fixed chooser
  }
  return rounds;
}

describe.skipIf(!ON)('FM1 B-32 coverage replay (set FM1_B32=1)', () => {
  it('replays every cell and writes the raw data', () => {
    fs.mkdirSync(OUT, { recursive: true });
    const cells: { briefId: string; world: HabitatDirection; lock: string; state: string }[] = [];
    for (const b of BRIEFS) for (const w of WORLDS) for (const l of LOCKS) for (const st of STATES) { if (st === 'new' && !(b.id === 'none' && l === 'none')) continue; cells.push({ briefId: b.id, world: w, lock: l, state: st }); }
    const picked = cells.filter((c: { briefId: string; world: string; lock: string; state: string }) => !ONLY || `${c.briefId}/${c.world}/${c.lock}/${c.state}`.includes(ONLY)).slice(0, LIMIT || undefined);
    const out: unknown[] = [];
    for (const [n, c] of picked.entries()) {
      const b = BRIEFS.find(x => x.id === c.briefId)!, salt = c.world === 'saltwater', tank = project(c.state === 'stocked', salt);
      if (c.lock === 'tank') lockObject(tank, 'tank');
      const t0 = Date.now(); let rounds: unknown[] = [], err = '';
      try { rounds = session(applyQuickPrefs(emptyBrief(), b.a), tank, c.world); } catch (e) { err = String((e as Error).message ?? e).slice(0, 200); }
      out.push({ ...c, rounds, err, ms: Date.now() - t0 });
      if (n % 5 === 4 || n === picked.length - 1) fs.writeFileSync(`${OUT}/sessions.json`, JSON.stringify({ rounds: ROUNDS, budget: 'huge (coverage stop)', chooser: 'champion alternates A,B,A,B...', cells: out }));
    }
  }, 6 * 3600 * 1000);
});
