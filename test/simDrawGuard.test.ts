// @ts-nocheck (node:fs; no node types in tsconfig)
// LO1 (R332 guard): drawing small or far fish at a lower animation rate must never change the simulation. Two layers.
// 1. Static: the sim modules (swimSim, tailSim, crawlSim, mixSim, undSim, pecFeed, glideStyle, pivotRule) import nothing from src/render and read no draw-time detail / allocation / LOD state, so a draw-time flag cannot reach them.
// 2. Trace: a sim whose consumer reads every accessor (pose, act, behavior, mind) every step produces EXACTLY the same pose stream as a twin that is only sampled every 4th / 7th step (and one never read until the end).
//    So how often the draw layer asks, and which fields it asks for, cannot perturb pose or position paths. When the allocation flag exists, add its on/off cases to `cadences` (the flag may only change the cadence).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeMixedSim } from '../src/behavior/mixSim';
import { makeCrawlerSim } from '../src/behavior/crawlSim';
import { STYLE } from '../src/scene/fishBehavior';
import { makeSwimSim } from '../src/scene/swimSim';
import type { ClingSpec } from '../src/scene/clingSim';
import type { SwimmerSpec } from '../src/scene/swimTypes';
import { cast, field } from './swimCast';

// AX1's allocation flag (`?detail=1`, src/render/detailAlloc.ts, draw layer only). import.meta.glob is empty until that file is on main, so these cases switch on by themselves when it lands.
const detailMods = import.meta.glob('../src/render/detailAlloc.ts', { eager: true }) as Record<string, { DETAIL: { on: boolean; forcePx: number | null } }>;
const DETAIL = Object.values(detailMods)[0]?.DETAIL;
const SIM_FILES = ['src/scene/swimSim.ts', 'src/behavior/tailSim.ts', 'src/behavior/crawlSim.ts', 'src/behavior/mixSim.ts', 'src/behavior/undSim.ts', 'src/behavior/pecFeed.ts', 'src/scene/glideStyle.ts', 'src/scene/pivotRule.ts'];
describe('sim modules do not see the draw layer', () => {
  for (const f of SIM_FILES) it(f, () => {
    const src = readFileSync(f, 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(/from\s+['"][^'"]*\/render\//.test(src), 'imports src/render').toBe(false);
    expect(/\b(fishDetail|detailAlloc|detailPrep|drawRate|lodLevel|projectedPx|allocFlag)\b/i.test(src), 'reads a draw-time detail symbol').toBe(false);
    expect(/\bDETAIL\b/.test(src), 'reads the DETAIL flag object').toBe(false);
    expect(/from\s+['"][^'"]*detailAlloc['"]/.test(src), 'imports detailAlloc').toBe(false);
  });
});

type Rig = { step(dt: number): void; ids: number[]; read(id: number, full: boolean): unknown };
const copy = (p: unknown) => JSON.stringify(p);
function trace(make: () => Rig, steps: number, dt: number, every: number | 'end', full: boolean) {
  const r = make(), out: string[] = [];
  for (let s = 1; s <= steps; s++) {
    r.step(dt);
    if (every !== 'end' && s % every === 0) for (const id of r.ids) out.push(s + ':' + id + ':' + copy(r.read(id, full)));
  }
  if (every === 'end') for (const id of r.ids) out.push('end:' + id + ':' + copy(r.read(id, true)));
  return out;
}

const school = (): Rig => {
  const fish = cast().map(f => (f.group?.key === 'danio' ? { ...f, kind: 'danio', style: STYLE.danio } : f.group?.key === 'tetra' ? { ...f, kind: 'neon', style: STYLE.neon } : f)).filter(f => f.zone === 'water' && f.group) as SwimmerSpec[];
  const sim = makeSwimSim(fish, field, 5); sim.setEvents(false);
  return { step: dt => sim.step(dt), ids: fish.map(f => f.id), read: (id, full) => (full ? { p: { ...sim.pose(id)! }, a: sim.act(id) } : { ...sim.pose(id)! }) };
};
const LEN: Record<string, number> = { pandacory: 45, peacockgudgeon: 35, kribensis: 80, betta: 60, angel: 100 };
const tails = (): Rig => {
  const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank), fish = S.fish.filter(f => LEN[f.species]);
  const specs = fish.map(f => ({ id: f.id, len: LEN[f.species], zone: f.species === 'pandacory' ? 'bottom' : 'water', band: [0.1, 0.6], kind: f.species, sex: f.sex ?? 'm', tall: LEN[f.species] * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
  const sim = makeMixedSim(specs, map.field, 5, { S, T: S.tank }); sim.setEvents?.(false);
  return { step: dt => sim.step(dt), ids: specs.map(s => s.id), read: (id, full) => (full ? { p: { ...sim.pose(id)! }, a: sim.act(id), b: sim.behavior(id), m: sim.mind(id)?.cur } : { ...sim.pose(id)! }) };
};
const crawlers = (): Rig => {
  const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank), L: Record<string, [number, number]> = { oto: [38, 4], amano: [40, 6], nerite: [22, 8], bristlenose: [125, 12] };
  const specs = S.fish.filter(f => L[f.species]).map(f => ({ id: f.id, kind: f.species, len: L[f.species][0], off: L[f.species][1], creep: 0, dart: 0, dartEvery: 0, still: 0, rect: f.species === 'bristlenose', home: { surf: 'floor', x: f.x, y: map.env.floorAt(f.x, -f.depth) + L[f.species][1], z: -f.depth, n: [0, 1, 0], h: [1, 0, 0] } } as ClingSpec & { kind: string }));
  const sim = makeCrawlerSim(specs, map, 5);
  return { step: dt => sim.step(dt), ids: specs.map(s => s.id), read: (id, full) => (full ? { p: { ...sim.pose(id)! }, a: sim.act(id) } : { ...sim.pose(id)! }) };
};

describe('pose and position streams do not depend on how often or how fully the draw layer reads them', () => {
  const cases: [string, () => Rig, number, number][] = [['school (swimSim)', school, 900, 1 / 30], ['tail swimmers (tailSim via mixSim)', tails, 1500, 0.02], ['crawlers (crawlSim)', crawlers, 900, 0.1]];
  for (const [name, make, steps, dt] of cases) it(name, () => {
    trace(make, 60, dt, 1, true); // (warm-up run: the first sim built in a process is not bit-identical to later ones)
    const full = trace(make, steps, dt, 1, true), every4 = trace(make, steps, dt, 4, false), every7 = trace(make, steps, dt, 7, false), never = trace(make, steps, dt, 'end', true);
    const fullPose = (s: string) => { const i = s.indexOf(':', s.indexOf(':') + 1); const o = JSON.parse(s.slice(i + 1)); return s.slice(0, i + 1) + JSON.stringify(o.p ?? o); };
    const fp = full.map(fullPose), at = (k: number) => new Set(fp.filter(s => Number(s.split(':')[0]) % k === 0));
    for (const [k, got] of [[4, every4], [7, every7]] as const) { const want = at(k); expect(got.length).toBeGreaterThan(0); for (const g of got) expect(want.has(g), `${name}: sampled every ${k} differs from the every-step reader`).toBe(true); }
    const last = fp.filter(s => s.startsWith(steps + ':')).map(s => s.replace(steps + ':', 'end:')), endGot = never.map(fullPose);
    expect(endGot).toEqual(last);
  }, 300_000);
});

describe.skipIf(!DETAIL)('?detail=1 allocation flag on / off (AX1, src/render/detailAlloc.ts)', () => {
  const cases2: [string, () => Rig, number, number][] = [['school (swimSim)', school, 600, 1 / 30], ['tail swimmers (tailSim via mixSim)', tails, 1000, 0.02], ['crawlers (crawlSim)', crawlers, 600, 0.1]];
  for (const [name, make, steps, dt] of cases2) it(name + ': identical pose stream with the flag on (also forced small and large) and off', () => {
    trace(make, 60, dt, 1, true);
    const keep = { on: DETAIL!.on, px: DETAIL!.forcePx };
    try {
      DETAIL!.on = false; DETAIL!.forcePx = null; const off = trace(make, steps, dt, 1, true);
      for (const px of [null, 8, 400]) { DETAIL!.on = true; DETAIL!.forcePx = px; expect(trace(make, steps, dt, 1, true), `${name}: flag on (forcePx ${px}) changed the sim`).toEqual(off); }
    } finally { DETAIL!.on = keep.on; DETAIL!.forcePx = keep.px; }
  }, 300_000);
});
