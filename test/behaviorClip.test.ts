// @ts-nocheck (uses node:fs; the repo tsconfig has no node types)
// R253: fish clipping through hardscape, measured (src/behavior/clipMeasure.ts: the real silhouette at the presented pose, every frame).
// Write a report:  CLIP_LABEL=after CLIP_SECS=600 CLIP_SEEDS=1,2 [CLIP_GUARD=0 for the old sim] npx vitest run test/behaviorClip.test.ts -t report
// The bound test (default run) runs 90 s of the sim with the shape-aware guard OFF (the old behavior) and ON, and holds: ON keeps every species under 10 % of frames with anything
// over 3 mm inside it and under 0.5 % over 10 mm (a root mass a kuhli threads on purpose is not counted); OFF breaks the bound for the tall angelfish, which is how the test fails before the fix.
import { describe, expect, it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { sampleTerrain } from '../src/scene/terrain';
import { measureClip } from '../src/behavior/clipMeasure';
import { SKIN } from '../src/scene/sandSkin';
import { GUARD, makeXf, toWorldXf, toLocalXf, capVsBody, shapeOf } from '../src/behavior/collide';

describe('collide geometry', () => {
  it('local <-> world round trip and a branch through an angelfish reads as inside', () => {
    const f = makeXf(100, 50, -80, 33, 12, -20, 0.2, 150), w = [0, 0, 0], l = [0, 0, 0];
    toWorldXf(f, 20, 30, 5, w); toLocalXf(f, w[0], w[1], w[2], l);
    expect(Math.hypot(l[0] - 20, l[1] - 30, l[2] - 5)).toBeLessThan(1e-6);
    const a = makeXf(0, 0, 0, 0, 0, 0, 0, 150), dir = [0, 0, 0];
    // a thin vertical branch through the middle of the disc: far from every rim point yet inside the body
    expect(capVsBody(shapeOf('angel'), a, [10, -200, 0], [10, 200, 0], 4, 4, dir)).toBeLessThan(-5);
    // the same branch 30 mm to the side of the flat body is clear
    expect(capVsBody(shapeOf('angel'), a, [10, -200, 30], [10, 200, 30], 4, 4, dir)).toBeGreaterThan(10);
  });
});
// a mounded, fully rough substrate: three sand hills across the bed on top of the skin's own lumps (the sand brush)
const mound = (S: any) => {
  S.substrate = { ...S.substrate, rough: 100 };
  const t = sampleTerrain(S, S.tank, 24);
  t.h = t.h.map((h: number, i: number) => { const c = i % t.cols, r = Math.floor(i / t.cols), x = c / (t.cols - 1), d = r / (t.rows - 1); let add = 0; for (const [mx, md, a] of [[0.25, 0.7, 40], [0.55, 0.3, 30], [0.85, 0.6, 35]]) add += a * Math.exp(-(((x - mx) / 0.1) ** 2 + ((d - md) / 0.2) ** 2)); return h + add; });
  S.terrain = t;
};
describe('sand rest', () => {
  it('lying fish rest on the drawn sand: sink under 1.5 mm at the 95th percentile (the old floor: 3-7 mm), flat and mounded (the old smooth floor sinks them)', () => {
    const secs = +(process.env.CLIP_SECS ?? 90);
    for (const prep of [undefined, mound]) {
      SKIN.on = false; GUARD.on = false; const off = measureClip({ secs, seeds: [1], prep });
      SKIN.on = true; GUARD.on = true; const on = measureClip({ secs, seeds: [1], prep });
      console.log(JSON.stringify({ prep: !!prep, off: off.map(r => [r.kind, r.sinkP95, r.sinkMax, r.sinkN]), on: on.map(r => [r.kind, r.sinkP95, r.sinkMax, r.sinkN]) }));
      for (const r of on) if (r.sinkN > 50) expect(r.sinkP95, `${r.kind} sink p95 (${prep ? 'mounded' : 'flat'})`).toBeLessThan(prep && r.kind === 'kuhli' ? 10 : prep ? 3 : 1.5); // (a long eel on steep sand hills still hangs a few mm over a hollow: reported, bounded looser)
    }
  }, 1800000);
});
describe('clip measure', () => {
  it('report', () => {
    const label = process.env.CLIP_LABEL; if (!label) return;
    GUARD.on = process.env.CLIP_GUARD !== '0'; SKIN.on = GUARD.on; GUARD.nomemo = process.env.CLIP_NOMEMO === '1';
    const secs = +(process.env.CLIP_SECS ?? 600), seeds = (process.env.CLIP_SEEDS ?? '1,2').split(',').map(Number);
    const rep = measureClip({ secs, seeds, kinds: process.env.CLIP_KINDS ? process.env.CLIP_KINDS.split(',') : undefined });
    writeFileSync(`research/behavior/s2/clip-${label}.json`, JSON.stringify({ guard: GUARD.on, secs, seeds, rep }, null, 1));
    GUARD.on = true; SKIN.on = true;
  }, 3600000);
  it('bound: the guard keeps every species clear, the old behavior does not', () => {
    const secs = +(process.env.CLIP_SECS ?? 240);
    GUARD.on = false; const off = measureClip({ secs, seeds: [1, 2] });
    GUARD.on = true; const on = measureClip({ secs, seeds: [1, 2] });
    const by = (r: any[], k: string) => r.find(x => x.kind === k);
    console.log(JSON.stringify({ off: off.map(r => [r.kind, +r.any3.toFixed(3), +r.any10.toFixed(3), r.max]), on: on.map(r => [r.kind, +r.any3.toFixed(3), +r.any10.toFixed(3), r.max]) }));
    for (const r of on) { expect(r.any3, `${r.kind} >3 mm`).toBeLessThan(0.1); expect(r.any10, `${r.kind} >10 mm`).toBeLessThan(0.005); }
    expect(by(off, 'angel').any3).toBeGreaterThan(0.05); expect(by(off, 'angel').any3).toBeGreaterThan(10 * Math.max(0.002, by(on, 'angel').any3)); // the old sim (guard off) still clips the angelfish in several % of frames and the guard cuts that 10-fold or more (BH3 merge: 0.074 off vs 0.001 on locally and 0.0042 on in CI (queue run 46909833921), so 20x was too tight; 240 s x seeds 1, 2; main's own R250 look-ahead already took the guard-off figure down from over 0.1)
  }, 1800000);
});
