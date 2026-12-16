// @ts-nocheck (node:fs; no node types in tsconfig)
// BH5 (R279): does the danio pulse turn push the fish body into hardscape or glass? Real silhouette at the presented pose (clipMeasure.ts), 10 ms steps so a fast pulse cannot hop through a rock between samples.
// Run:  BH5_CLIP=1 CLIP_SECS=120 CLIP_SEEDS=1,2 npx vitest run test/behaviorPulseClip.test.ts   -> research/behavior/loco/lab/r2/clip-danio.json
import { describe, it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { STYLE } from '../src/scene/fishBehavior';
import { buildAffordance } from '../src/behavior/affordance';
import { makeMixedSim } from '../src/behavior/mixSim';
import { measureClip } from '../src/behavior/clipMeasure';
const on = !!process.env.BH5_CLIP;
describe.skipIf(!on)('pulse clipping', () => {
  it('reports penetration for the old turn, variant A and variant D', () => {
    const secs = +(process.env.CLIP_SECS ?? 120), seeds = (process.env.CLIP_SEEDS ?? '1').split(',').map(Number), N = +(process.env.CLIP_N ?? 10), out: any = {};
    const prep = (S: any) => { const base = S.fish.reduce((m: number, f: any) => Math.max(m, f.id), 0); for (let i = 0; i < N; i++) S.fish.push({ id: base + 1 + i, species: 'danio', x: 200 + (i * 71) % 500, y: 120 + (i * 37) % 200, depth: 80 + (i * 53) % 260, yaw: 0, pitch: 0, roll: 0, bend: 0 }); };
    for (const label of ['old', 'A', 'D', 'Dbend']) {
      if (!(globalThis as any).window) (globalThis as any).window = globalThis; const W: any = globalThis; if (label === 'old') { delete W.__pulseTurn; delete W.__pulseVar; delete W.__pulseBend; } else { W.__pulseTurn = true; W.__pulseVar = label === 'Dbend' ? 'D' : label; W.__pulseBend = label === 'Dbend'; }
      const hits: any[] = [], rep = measureClip({ secs, seeds, dt: 0.01, every: 1, step: 5, kinds: ['danio'], prep, sim: (sp: any, _f: any, sd: any, w: any) => { for (const q of sp) q.style = STYLE[q.kind]; const map = buildAffordance(w.S, w.T), s: any = makeMixedSim(sp, map.field, sd, w); s.map = map; return s; }, onHit: h => { if (h.kind === 'danio') hits.push({ t: +h.t.toFixed(2), worst: +h.worst.toFixed(1), surf: h.surf, ax: +(h.axial ?? 0).toFixed(2), pulse: +(h.pose.pulse ?? 0).toFixed(2), id: h.id }); } });
       const bin = (a: number) => a < -0.17 ? 'tail' : a > 0.17 ? 'head' : 'mid';
      const hp = hits.filter(h => h.pulse > 0);
      out[label] = { report: rep.map(r => ({ frames: r.frames, any3: r.any3, any10: r.any10, max: r.max, by: r.byKind })), hitsOver10: hits.length, hitsOver10DuringPulse: hp.length, maxDuringPulse: Math.max(0, ...hp.map(h => h.worst)), surfDuringPulse: hp.reduce((m: any, h) => (m[h.surf] = (m[h.surf] ?? 0) + 1, m), {}), axialDuringPulse: hp.reduce((m: any, h) => (m[bin(h.ax)] = (m[bin(h.ax)] ?? 0) + 1, m), {}), worst: hits.sort((a, b) => b.worst - a.worst).slice(0, 8) };
      console.log(label, JSON.stringify({ any3: out[label].report[0]?.any3, any10: out[label].report[0]?.any10, max: out[label].report[0]?.max, hits10: hits.length, duringPulse: hp.length, maxDP: out[label].maxDuringPulse }));
    }
    writeFileSync(process.env.CLIP_OUT ?? 'research/behavior/loco/lab/r2/clip-danio.json', JSON.stringify(out, null, 1));
  }, 1_800_000);
});
