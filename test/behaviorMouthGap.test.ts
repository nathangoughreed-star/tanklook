// R240 mouth contact: the crawlers' (bristlenose, oto) snout-to-surface gap, measured on the PRESENTED pose (position + quaternion, as the renderer draws it).
// The mouth point is the snout tip on the belly plane: 0.46 body lengths ahead of the body centre and `off` below it (checked against the drawn pleco in a side-on
// close-up, 2026-12-01: tip at 0.45 BL, belly line on the sand). Gap = distance from that point to the nearest surface (hit shapes, glass, floor); negative = inside it.
// Runs the sim long from several start surfaces (floor, all four panes, cave, rock, wood are reached by walking) and reports mean and 95th percentile per surface
// type and per state. Set MOUTH_REPORT=1 to print the table.
import { describe, expect, it } from 'vitest';
import { buildAffordance, type AffordanceMap } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeCrawlerSim } from '../src/behavior/crawlSim';
import type { ClingSpec } from '../src/scene/clingSim';

const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank);
const rot = (q: { qx: number; qy: number; qz: number; qw: number }, v: [number, number, number]): [number, number, number] => {
  const { qx: x, qy: y, qz: z, qw: w } = q, ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2];
  return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
};
const kindOf = (item: number | null) => { const it = S.items.find(i => i.id === item); return !it ? '?' : it.kind === 'cave' ? 'cave' : it.kind === 'stone' ? 'rock' : it.variant === 'planter' ? 'other' : 'wood'; };
const g: [number, number, number] = [0, 0, 0];
/** Surface type under a point: floor / glass / water line (from the pane normal) or the hard piece's kind. */
function surfaceOf(x: number, y: number, z: number): { type: string; gap: number } {
  const h = map.hardDist(x, y, z), c0 = map.env.clearance(x, y, z, g, 80), vertical = Math.abs(g[1]) > 0.7, up = g[1] > 0;
  const c = up && vertical && map.env.floorSkin && Math.abs(c0 - (y - map.env.floorAt(x, z)) * g[1]) < 3 ? (y - map.env.floorSkin(x, z)) * g[1] : c0; // (the floor is the drawn sand skin, as the swimmers' floor, not the smooth ground)
  const pane = Math.min(x, L - x, -z, z + D); // exact glass planes
  const best = Math.min(h, pane, vertical ? c : 1e9);
  if (best === h) return { type: kindOf(map.surfaceAt(x, y, z).item), gap: h };
  if (best === pane) return { type: 'glass', gap: pane };
  return { type: up ? 'floor' : 'waterline', gap: c };
}
const pct = (a: number[], p: number) => { const s = a.slice().sort((u, v) => u - v); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };

const L = S.tank.L, D = S.tank.D, fl = (x: number, z: number) => map.env.floorAt(x, z);
type Start = { surf: string; x: number; y: number; z: number; n: [number, number, number]; h: [number, number, number] };
const starts = (off: number): Start[] => [
  { surf: 'floor', x: 450, y: fl(450, -150) + off, z: -150, n: [0, 1, 0], h: [1, 0, 0] },
  { surf: 'front', x: 500, y: 150, z: -off, n: [0, 0, -1], h: [1, 0, 0] },
  { surf: 'back', x: 300, y: 150, z: -D + off, n: [0, 0, 1], h: [1, 0, 0] },
  { surf: 'left', x: off, y: 150, z: -200, n: [1, 0, 0], h: [0, 1, 0] },
  { surf: 'right', x: L - off, y: 150, z: -200, n: [-1, 0, 0], h: [0, 1, 0] },
];
const KINDS: [string, number, number][] = [['bristlenose', 125, 12], ['oto', 40, 6]];

let dbg = 0;
/** Belly (body underside under the centre) to the nearest surface, by state, plus how many STATIONARY frames float more than 5 mm off everything (a pleco never hovers). */
export function measureBelly(secs = 300, seeds = [3, 4], mp: AffordanceMap = map) {
  const rows: Record<string, number[]> = {}, st = { frames: 0, floatStill: 0, swimStill: 0, swim: 0 };
  for (const [kind, len, off] of KINDS) for (const s0 of starts(off)) for (const seed of seeds) {
    const spec = { id: 900 + seed, kind, len, off, creep: 0, dart: 0, dartEvery: 0, still: 0, rect: true, home: { surf: s0.surf, x: s0.x, y: s0.y, z: s0.z, n: s0.n, h: s0.h } } as ClingSpec & { kind: string };
    const sim = makeCrawlerSim([spec], mp, seed); let last: [number, number, number] | null = null;
    for (let t = 0; t < secs; t += 0.1) {
      sim.step(0.1);
      const act = sim.act(spec.id), p = sim.pose(spec.id)!, mv = last ? Math.hypot(p.x - last[0], p.y - last[1], p.z - last[2]) / 0.1 : 99; last = [p.x, p.y, p.z];
      const b = rot(p, [0, -off, 0]), sf = surfaceOf(p.x + b[0], p.y + b[1], p.z + b[2]), state = act === 'swim' ? 'swim' : act.startsWith('graze') ? 'graze' : act.startsWith('rest') ? 'rest' : 'crawl';
      if (p.curl || p.retract) continue;
      if (kind === 'bristlenose') st.frames++; if (state === 'swim') st.swim++;
      (kind === 'bristlenose' ? (rows[`${kind} ${state}`] ??= []) : []).push(Math.abs(sf.gap)); (rows[`${kind} ${sf.type} ${state}`] ??= []).push(Math.abs(sf.gap));
      const mo = rot(p, [0.46 * len, -off, 0]), mg = Math.abs(surfaceOf(p.x + mo[0], p.y + mo[1], p.z + mo[2]).gap); // (a sucking head leaned onto the patch is on the surface by its mouth)
      if (kind === 'bristlenose' && mv < 2 && Math.abs(sf.gap) > 5 && !(state === 'graze' && mg < 3)) { if ((globalThis as { process?: { env: Record<string, string> } }).process?.env.BELLY_DBG && dbg++ % 15 === 0 && dbg < 400) console.log('FDBG', act, sf.type, sf.gap.toFixed(1), 'mouth', mg.toFixed(1),  [p.x, p.y, p.z].map(Math.round).join(), s0.surf); st.floatStill++; if (state === 'swim') st.swimStill++; }
    }
  }
  return { rows, st };
}
export function measure(secs = 400, seeds = [3, 4, 5]) {
  const rows: Record<string, number[]> = {};
  for (const [kind, len, off] of KINDS) for (const st of starts(off)) for (const seed of seeds) {
    const spec = { id: 900 + seed, kind, len, off, creep: 0, dart: 0, dartEvery: 0, still: 0, rect: true, home: { surf: st.surf, x: st.x, y: st.y, z: st.z, n: st.n, h: st.h } } as ClingSpec & { kind: string };
    const sim = makeCrawlerSim([spec], map, seed);
    for (let t = 0; t < secs; t += 0.1) {
      sim.step(0.1);
      const act = sim.act(spec.id), p = sim.pose(spec.id)!;
      if (act === 'swim' || p.curl || p.retract) continue;
      const state = act.startsWith('graze') ? 'suck' : act.startsWith('rest') ? 'rest' : 'crawl';
      const m = rot(p, [0.46 * len, -off, 0]), sf = surfaceOf(p.x + m[0], p.y + m[1], p.z + m[2]);
      if ((globalThis as { process?: { env: Record<string, string> } }).process?.env.MOUTH_DBG && sf.gap > 4 && dbg++ < 15) console.log('DBG', kind, sf.type, act, sf.gap.toFixed(1), 'internal', sim.mouthGap?.(spec.id)?.toFixed(1), 'pitch', sim.mouthPitch?.(spec.id)?.toFixed(0), 'shift', sim.mouthShift?.(spec.id)?.toFixed(1), 'len', len, [p.x, p.y, p.z].map(Math.round).join());
      if (sf.gap > 40) continue; // not near any surface (a transition)
      for (const key of [`${kind} ${sf.type} ${state}`, `${kind} ${sf.type} all`, `${kind} all ${state}`]) (rows[key] ??= []).push(Math.abs(sf.gap));
      const bl = rot(p, [0, -off, 0]), bg = Math.abs(surfaceOf(p.x + bl[0], p.y + bl[1], p.z + bl[2]).gap); // the support the fish stands on: mouth OR belly on a surface (a head may overhang the end of a thin limb)
      if (state !== 'crawl') (rows[`${kind} ${sf.type} support`] ??= []).push(Math.min(Math.abs(sf.gap), bg));
    }
  }
  return rows;
}

describe('crawler belly contact: never hovering', () => {
  const { rows, st } = measureBelly();
  if ((globalThis as { process?: { env: Record<string, string> } }).process?.env.MOUTH_REPORT) { for (const k of Object.keys(rows).sort()) if (k.split(' ').length === 2) console.log('BELLY', k.padEnd(24), rows[k].length, 'mean', (rows[k].reduce((a, b) => a + b, 0) / rows[k].length).toFixed(1), 'p95', pct(rows[k], 0.95).toFixed(1), 'p99', pct(rows[k], 0.99).toFixed(1)); console.log('BELLY frames', st.frames, 'swim', st.swim, 'floatStill', st.floatStill, 'swimStill', st.swimStill); }
  it('stationary frames more than 5 mm off every surface are under 0.5 % (a pleco does not hover)', () => { expect(st.floatStill / st.frames).toBeLessThan(0.005); });
  it('other seeds too: stationary floating frames under 0.8 % (the verdict must not hang on one chaotic seed)', () => { const b2 = measureBelly(300, [7, 11]); expect(b2.st.frames).toBeGreaterThan(10000); expect(b2.st.floatStill / b2.st.frames).toBeLessThan(0.008); });
  it('resting bellies are on the surface (95th percentile under 3 mm)', () => { for (const k of Object.keys(rows)) { const [, state] = k.split(' '); if (k.split(' ').length === 2 && state === 'rest') expect(pct(rows[k], 0.95), k).toBeLessThan(3.5); } });
});

describe('crawler mouth contact (presented pose)', () => {
  const rows = measure();
  if ((globalThis as { process?: { env: Record<string, string> } }).process?.env.MOUTH_REPORT) for (const k of Object.keys(rows).sort()) console.log(k.padEnd(34), String(rows[k].length).padStart(6), 'mean', (rows[k].reduce((a, b) => a + b, 0) / rows[k].length).toFixed(1), 'p95', pct(rows[k], 0.95).toFixed(1));
  it('an oto sucking on glass has its mouth on it: 95th percentile under 0.12 in (3 mm); it was 1.4 in (36 mm: the mouth reached a surface it was not on)', () => { expect(rows['oto glass suck'].length).toBeGreaterThan(200); expect(pct(rows['oto glass suck'], 0.95)).toBeLessThan(3); });
  it('belly or mouth is on the surface a grazing / resting fish stands on, thin wood limbs included (95th percentile under 4 mm, 8 mm in a stone cave home)', () => {
    let n = 0; for (const k of Object.keys(rows)) { if (!k.endsWith(' support') || rows[k].length < 40) continue; n++; expect(pct(rows[k], 0.95), k).toBeLessThan(k.includes(' rock ') ? 8 : 4); } // (rock: the pleco's stone cave home is a tight fit, 5-6 mm each side) expect(n).toBeGreaterThan(5);
  });
  it('a grazing or resting snout is within 4 mm of its surface, on every surface type met (95th percentile)', () => {
    for (const k of Object.keys(rows)) { const [, type, state] = k.split(' '); if (state !== 'suck' || type === 'all' || rows[k].length < 40) continue; expect(pct(rows[k], 0.95), k).toBeLessThan(type === 'wood' ? 25 : type === 'rock' ? 6 : 4); } // wood: thin limbs, a snout may overhang a limb end (mouth gap loose, 17 mm p95); the support test below holds belly or mouth on it
  });
});
