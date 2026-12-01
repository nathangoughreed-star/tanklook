// @ts-nocheck (uses node:fs; the repo tsconfig has no node types)
// R248: activity budgets. Measures, per species, the share of time in each activity over a long bh1 sim (no taps), picks per minute (flicker), relocations per minute,
// startles per minute; writes research/behavior/s2/calm-measure-<CALM_LABEL>.json and per-fish position trails (calm-trails-<label>.json, 1 Hz).
// Run: CALM_LABEL=before CALM_SECS=1200 npx vitest run test/behaviorCalmMeasure.test.ts
import { describe, expect, it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeMixedSim } from '../src/behavior/mixSim';
import { buildAffordance } from '../src/behavior/affordance';
import { frightLog } from '../src/behavior/tailSim';
import { ACT } from '../src/scene/swimTypes';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const LEN: Record<string, number> = { pandacory: 45, peacockgudgeon: 35, kribensis: 80, kuhli: 85, betta: 60, angel: 100 };
const COVER = ['cave-mouth', 'cave-in', 'overhang', 'crevice', 'root-mass', 'stem-thicket'];
describe('calm measure', () => {
  it('runs', () => {
    const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank), fish = S.fish.filter(f => LEN[f.species]);
    const specs: SwimmerSpec[] = fish.map(f => ({ id: f.id, len: LEN[f.species], zone: ['pandacory', 'kuhli'].includes(f.species) ? 'bottom' : 'water', band: [0.1, 0.6], kind: f.species, sex: f.sex ?? 'm', tall: LEN[f.species] * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
    const cover = map.places.filter(p => COVER.includes(p.tag));
    const T = +(process.env.CALM_SECS ?? 1200), dt = 0.05, seed = +(process.env.CALM_SEED ?? 1), label = process.env.CALM_LABEL ?? 'x';
    const sim = makeMixedSim(specs, map.field, seed, { S, T: S.tank }), agg: Record<string, any> = {}, trails: Record<string, number[][]> = {}, st = new Map<number, any>();
    let nextTrail = 0;
    for (let t = 0; t < T; t += dt) {
      sim.step(dt);
      for (const f of fish) {
        const p = sim.pose(f.id)!, a = sim.act(f.id), len = LEN[f.species], s = st.get(f.id) ?? { x: p.x, y: p.y, z: p.z, a, still: 0, spot: [p.x, p.y, p.z], moved: false, sp: 0 };
        const v = Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z) / dt / len; s.sp += (v - s.sp) * 0.1;
        const g = (agg[f.species] ??= { n: 0, rest: 0, hover: 0, cruise: 0, forage: 0, social: 0, startled: 0, home: 0, cover: 0, moving: 0, reloc: 0, startles: 0, sp: 0, fish: new Set() });
        g.fish.add(f.id); g.n++; g.sp += v; { const b = sim.behavior(f.id); (g.beh ??= {})[b] = (g.beh[b] ?? 0) + 1; }
        const mv = s.sp > 0.15;
        if (a === ACT.startled) g.startled++; else if (a === ACT.forage || a === ACT.peck || a === ACT.dig) g.forage++; else if (a === ACT.shoal || a === ACT.chase || a === ACT.flee || a === ACT.pair) g.social++;
        else if (mv) g.cruise++; else if (a === ACT.rest) g.rest++; else g.hover++;
        if (mv) g.moving++;
        if (!mv && cover.some(c => Math.hypot(c.p[0] - p.x, c.p[1] - p.y, c.p[2] - p.z) < LEN[f.species] * 1.0)) g.cover++;
        if (a === ACT.startled && s.a !== ACT.startled) g.startles++;
        // relocation: a still spell (>=2 s) that ends more than 1.5 body lengths from the previous still spell
        if (!mv) { s.still += dt; if (s.still >= 2 && s.moved) { if (Math.hypot(p.x - s.spot[0], p.y - s.spot[1], p.z - s.spot[2]) > 1.5 * len) g.reloc++; s.spot = [p.x, p.y, p.z]; s.moved = false; } } else { s.still = 0; s.moved = true; }
        s.x = p.x; s.y = p.y; s.z = p.z; s.a = a; st.set(f.id, s);
        if (t >= nextTrail) (trails[`${f.species}${f.id}`] ??= []).push([+p.x.toFixed(0), +p.y.toFixed(0), +p.z.toFixed(0), a]);
      }
      if (t >= nextTrail) nextTrail += 1;
    }
    const out: Record<string, any> = { _secs: T, _seed: seed };
    for (const [k, g] of Object.entries(agg)) {
      const nf = g.fish.size, mins = T / 60, picks = fish.filter(f => f.species === k).reduce((s, f) => { const m = sim.mind(f.id); return s + (m ? Object.entries(m.count).filter(([b]) => b !== 'display').reduce((q, [, c]) => q + c, 0) : 0); }, 0);
      const sh = (x: number) => +(x / g.n).toFixed(3);
      out[k] = { rest: sh(g.rest), hover: sh(g.hover), cruise: sh(g.cruise), forage: sh(g.forage), social: sh(g.social), startled: sh(g.startled), movingShare: sh(g.moving), stillInCover: sh(g.cover), meanBLs: +(g.sp / g.n).toFixed(2), relocPerMin: +(g.reloc / nf / mins).toFixed(2), picksPerMin: +(picks / nf / mins).toFixed(2), startlesPerMin: +(((frightLog.tap[k] ?? 0) + (frightLog.spread[k] ?? 0)) / nf / mins).toFixed(2), hideStartsPerMin: +(g.startles / nf / mins).toFixed(2), byBehavior: Object.fromEntries(Object.entries(g.beh).map(([b, c]) => [b, sh(c as number)])) };
    }
    writeFileSync(`research/behavior/s2/calm-measure-${label}.json`, JSON.stringify(out, null, 1));
    writeFileSync(`research/behavior/s2/calm-trails-${label}.json`, JSON.stringify(trails));
    console.log(JSON.stringify(out));
    expect(Object.keys(out).length).toBeGreaterThan(3);
  });
});
