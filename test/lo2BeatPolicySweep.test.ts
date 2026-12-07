// @ts-nocheck (process env, fs; opt-in sweep)
// LO2 (R327): telemetry for the active-gait tail-beat policy (`?beatpolicy`), opt-in: LO2_SWEEP=1 npx vitest run test/lo2BeatPolicySweep.test.ts
// Writes research/chatgpt/data/LO2-tail-beat/sweep.json: per condition, per species group, per GAIT (conditional distributions, NOT a global Strouhal) the tail frequency f (Hz), cruise a_pp (BL), water-relative speed u (BL/s), St_pp = f a_pp / u.
// The sim is node-side (no renderer, no flow field): u is the world speed, f = nominalHz(len) x pose.beat, a_pp = A_PP_RIG x pose.calm (the rig's own amplitude law). Sensitivity cases, not measured biology.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, it } from 'vitest';
import { A_PP_RIG, gaitClass } from '../src/scene/beatPolicy';
import { nominalHz } from '../src/scene/beatSpeed';
import { STYLE } from '../src/scene/fishBehavior';
import { makeSwimSim as real } from '../src/scene/swimSim';
import type { SwimmerSpec } from '../src/scene/swimTypes';
import { field } from './swimCast';

const GROUPS: [string, number, boolean][] = [['danio', 40, true], ['guppy', 30, true], ['platy', 50, false], ['angel', 70, false], ['peapuffer', 35, false], ['kuhli', 80, false], ['clownknife', 150, false]];
const roster = (): SwimmerSpec[] => {
  const out: SwimmerSpec[] = []; let id = 1;
  GROUPS.forEach(([kind, len, grp], gi) => { for (let k = 0; k < 10; k++) out.push({ id: id++, len: len + (k % 3) * 4, zone: 'water', band: [0.25 + (gi % 3) * 0.1, 0.65 + (gi % 3) * 0.1], kind, ...(STYLE[kind] ? { style: STYLE[kind] } : {}), ...(grp ? { group: { key: kind, tight: true } } : {}), home: { x: 150 + gi * 90 + (k % 4) * 20, y: 150 + (k % 5) * 40, z: -80 - (k % 4) * 60 - gi * 10, yaw: gi * 50, pitch: 0, roll: 0 } }); });
  return out;
};
const q = (a: number[], p: number) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(3); };
const dist = (a: number[]) => ({ n: a.length, p05: q(a, 0.05), p50: q(a, 0.5), p95: q(a, 0.95) });

function run(seed: number, opts, simS: number) {
  const fish = roster(), sim = real(fish, field, seed, opts); sim.setEvents(false);
  const dt = 1 / 30, last = fish.map(f => ({ ...sim.pose(f.id) })), hash = createHash('sha1'), acc: Record<string, { f: number[]; a: number[]; u: number[]; st: number[]; n: number }> = {};
  const cyc = fish.map(() => 0), kicks = fish.map(() => 0), dispKick = fish.map(() => ({ d: 0, on: false, sum: 0, k: 0 })), meanU = fish.map(() => 0), nU = fish.map(() => 0); let frames = 0;
  for (let s = 0; s < simS / dt; s++) {
    sim.step(dt); frames++;
    fish.forEach((f, i) => {
      const p = sim.pose(f.id), mv = Math.hypot(p.x - last[i].x, p.y - last[i].y, p.z - last[i].z), u = mv / dt / f.len;
      hash.update(`${p.x.toFixed(6)},${p.y.toFixed(6)},${p.z.toFixed(6)},${p.yaw.toFixed(5)},${p.pitch.toFixed(5)},${p.roll.toFixed(5)};`);
      if (s > 10 / dt) {
        const beat = p.beat ?? 1, calm = p.calm ?? 1, fHz = nominalHz(f.len) * beat, aPP = A_PP_RIG * calm, sub = p.sub;
        const gait = sub === 2 || u < 0.1 ? 'hover/rest' : sub === 0 ? (calm < 0.3 ? 'glide' : 'burst') : u < 0.3 ? 'slow' : 'cruise';
        const key = `${f.kind}|${gait}`, A = (acc[key] ??= { f: [], a: [], u: [], st: [], n: 0 });
        A.n++; A.f.push(fHz); A.a.push(aPP); A.u.push(u); if (gait === 'cruise' && u >= 0.8) A.st.push(fHz * aPP / u);
        cyc[i] += fHz * dt; meanU[i] += u; nU[i]++;
        const hi = u > 0.8; if (hi && !dispKick[i].on) { kicks[i]++; } if (!hi && dispKick[i].on && dispKick[i].d > 0) { dispKick[i].sum += dispKick[i].d; dispKick[i].k++; dispKick[i].d = 0; } dispKick[i].on = hi; if (hi) dispKick[i].d += u * dt;
      }
      last[i] = { ...p };
    });
  }
  const T = simS - 10, groups: Record<string, object> = {};
  for (const [key, A] of Object.entries(acc)) groups[key] = { share: +(A.n / (frames - 10 / dt) / fish.filter(f => key.startsWith(f.kind + '|')).length).toFixed(3), f_Hz: dist(A.f), a_pp_BL: dist(A.a), u_BLps: dist(A.u), fracFramesU_ge_0p8: +(A.u.filter(x => x >= 0.8).length / A.n).toFixed(3), ...(A.st.length ? { St_pp_cruise_u_ge_0p8: dist(A.st) } : {}) };
  const perFish = GROUPS.map(([kind]) => { const ix = fish.map((f, i) => (f.kind === kind ? i : -1)).filter(i => i >= 0); return { kind, class: gaitClass(kind), meanCycleRateHz: +(ix.reduce((t, i) => t + cyc[i], 0) / ix.length / T).toFixed(3), meanSpeedBLps: +(ix.reduce((t, i) => t + meanU[i] / nU[i], 0) / ix.length).toFixed(3), kicksPerFishPerS: +(ix.reduce((t, i) => t + kicks[i], 0) / ix.length / T).toFixed(3), blPerKick: +(ix.reduce((t, i) => t + dispKick[i].sum, 0) / Math.max(1, ix.reduce((t, i) => t + dispKick[i].k, 0))).toFixed(2) }; });
  return { traceSha1: hash.digest('hex'), groups, perFish };
}

describe.skipIf(!process.env.LO2_SWEEP)('beat policy sweep', () => {
  it('writes the JSON (seeds 7, 11, 13; 150 s each; events off)', () => {
    const seeds = [7, 11, 13], simS = 150, conds: [string, object | undefined][] = [['off', undefined], ['beatspeed_legacy', { beatSpeed: true }]];
    for (const b of [0.5, 0.75, 1.0]) for (const aPP of [null, 0.08, 0.15, 0.25]) conds.push([`policy_b${b}_a${aPP ?? 'rig'}`, { beatPolicy: { b, aPP } }]);
    const out = { generated: new Date().toISOString(), note: 'Node-side sim (swimSim.ts, 30 Hz steps, events off, no flow field). u = world speed / body length. f = nominalHz(len) x pose.beat; a_pp = A_PP_RIG x pose.calm. Sensitivity cases, not measured biology (research/bio/tail-beat-speed.md).', A_PP_RIG, seeds, simS, roster: GROUPS.map(([kind, len]) => ({ kind, len, n: 10, class: gaitClass(kind) })), runs: {} as Record<string, object> };
    for (const [name, o] of conds) out.runs[name] = Object.fromEntries(seeds.map(sd => [sd, run(sd, o, simS)]));
    mkdirSync('research/chatgpt/data/LO2-tail-beat', { recursive: true }); writeFileSync('research/chatgpt/data/LO2-tail-beat/sweep.json', JSON.stringify(out));
    const hashes = new Set(Object.values(out.runs).map(r => JSON.stringify(Object.fromEntries(seeds.map(s => [s, r[s].traceSha1]))))); console.log('LO2 trace identical across all conditions:', hashes.size === 1, 'conditions', conds.length);
  }, 1_800_000);
});
