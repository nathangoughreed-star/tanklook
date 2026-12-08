// BV2 (R326) crawler contact WATCHDOG: how often is a stationary pleco (bristlenose) or oto off every surface, and how far is the sucking mouth from what it is on,
// over MANY seeds (behaviorMouthGap.test.ts covers four). Node sim, no browser. Pose is the presented one (position + quaternion), as the renderer draws it.
// "Floating" = a frame where the fish moves under 2 mm/s, is not curled or retracted, its belly is more than 5 mm off every surface, and it is not a graze whose
// mouth is on the patch. A pleco never hovers, so any such frame is a defect; the target is under 0.5 % of frames (Nathan-approved bar, R240 / BH3 V05).
// Set WATCH_OUT=<file.json> to write the table (per seed, per start surface, episode list with act / surface / duration, mouth gap percentiles); WATCH_SEEDS=1,2,3 to choose seeds.
import { describe, expect, it } from 'vitest';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeCrawlerSim } from '../src/behavior/crawlSim';
import type { ClingSpec } from '../src/scene/clingSim';

const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank), L = S.tank.L, D = S.tank.D, fl = (x: number, z: number) => map.env.floorAt(x, z);
type Q = { qx: number; qy: number; qz: number; qw: number };
const rot = (q: Q, v: [number, number, number]): [number, number, number] => {
  const { qx: x, qy: y, qz: z, qw: w } = q, ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2];
  return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
};
const kindOf = (item: number | null) => { const it = S.items.find(i => i.id === item); return !it ? '?' : it.kind === 'cave' ? 'cave' : it.kind === 'stone' ? 'rock' : it.variant === 'planter' ? 'other' : 'wood'; };
const g: [number, number, number] = [0, 0, 0];
function surfaceOf(x: number, y: number, z: number): { type: string; gap: number } {
  const h = map.hardDist(x, y, z), c0 = map.env.clearance(x, y, z, g, 80), vertical = Math.abs(g[1]) > 0.7, up = g[1] > 0;
  const c = up && vertical && map.env.floorSkin && Math.abs(c0 - (y - map.env.floorAt(x, z)) * g[1]) < 3 ? (y - map.env.floorSkin(x, z)) * g[1] : c0;
  const pane = Math.min(x, L - x, -z, z + D), best = Math.min(h, pane, vertical ? c : 1e9);
  if (best === h) return { type: kindOf(map.surfaceAt(x, y, z).item), gap: h };
  if (best === pane) return { type: 'glass', gap: pane };
  return { type: up ? 'floor' : 'waterline', gap: c };
}
const pct = (a: number[], p: number) => { if (!a.length) return 0; const s = a.slice().sort((u, v) => u - v); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
type Start = { surf: string; x: number; y: number; z: number; n: [number, number, number]; h: [number, number, number] };
const starts = (off: number): Start[] => [
  { surf: 'floor', x: 450, y: fl(450, -150) + off, z: -150, n: [0, 1, 0], h: [1, 0, 0] },
  { surf: 'front', x: 500, y: 150, z: -off, n: [0, 0, -1], h: [1, 0, 0] },
  { surf: 'back', x: 300, y: 150, z: -D + off, n: [0, 0, 1], h: [1, 0, 0] },
  { surf: 'left', x: off, y: 150, z: -200, n: [1, 0, 0], h: [0, 1, 0] },
  { surf: 'right', x: L - off, y: 150, z: -200, n: [-1, 0, 0], h: [0, 1, 0] },
];
const KINDS = { bristlenose: { len: 125, off: 12 }, oto: { len: 40, off: 6 } } as const;
type Kind = keyof typeof KINDS;
interface Episode { start: number; sec: number; act: string; surf: string; startSurf: string; maxGap: number }
interface SeedRow { frames: number; floating: number; swimStill: number; episodes: Episode[]; mouth: Record<string, number[]> }

/** One kind, one seed, all five start surfaces, `secs` sim seconds each (0.1 s steps). */
export function watch(kind: Kind, seed: number, secs = 300): SeedRow {
  const { len, off } = KINDS[kind], row: SeedRow = { frames: 0, floating: 0, swimStill: 0, episodes: [], mouth: {} };
  for (const s0 of starts(off)) {
    const spec = { id: 900 + seed, kind, len, off, creep: 0, dart: 0, dartEvery: 0, still: 0, rect: true, home: { surf: s0.surf, x: s0.x, y: s0.y, z: s0.z, n: s0.n, h: s0.h } } as ClingSpec & { kind: string };
    const sim = makeCrawlerSim([spec], map, seed); let last: [number, number, number] | null = null, ep: Episode | null = null;
    for (let t = 0; t < secs; t += 0.1) {
      sim.step(0.1);
      const act = sim.act(spec.id), p = sim.pose(spec.id)!, mv = last ? Math.hypot(p.x - last[0], p.y - last[1], p.z - last[2]) / 0.1 : 99; last = [p.x, p.y, p.z];
      if (p.curl || p.retract) { ep = null; continue; }
      const state = act === 'swim' ? 'swim' : act.startsWith('graze') ? 'graze' : act.startsWith('rest') ? 'rest' : 'crawl';
      const b = rot(p, [0, -off, 0]), sf = surfaceOf(p.x + b[0], p.y + b[1], p.z + b[2]), gap = Math.abs(sf.gap);
      const mo = rot(p, [0.46 * len, -off, 0]), ms = surfaceOf(p.x + mo[0], p.y + mo[1], p.z + mo[2]), mg = Math.abs(ms.gap);
      row.frames++;
      if (state === 'graze') (row.mouth[ms.type] ??= []).push(mg);
      if (mv < 2 && gap > 5 && !(state === 'graze' && mg < 3)) {
        row.floating++; if (state === 'swim') row.swimStill++;
        if (!ep) { ep = { start: Math.round(t * 10) / 10, sec: 0, act, surf: sf.type, startSurf: s0.surf, maxGap: 0 }; row.episodes.push(ep); }
        ep.sec = Math.round((ep.sec + 0.1) * 10) / 10; ep.maxGap = Math.max(ep.maxGap, Math.round(gap * 10) / 10);
      } else ep = null;
    }
  }
  return row;
}

const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const SEEDS = (env.WATCH_SEEDS ?? '3,4,5,6,7,11,21,22').split(',').map(Number);
const out: Record<string, Record<number, SeedRow>> = {};
describe('crawler contact watchdog (many seeds)', () => {
  it('pleco: stationary floating frames per seed stay under 0.5 %, the mean over seeds under 0.2 % (16 seeds on 2026-12-08: worst 0.10 %, mean 0.023 %; seed 21 was 0.89 % before the LO1/LO2 step fixes)', () => {
    let fr = 0, fl2 = 0, worst = 0;
    for (const seed of SEEDS) { const r = watch('bristlenose', seed); (out.bristlenose ??= {})[seed] = r; fr += r.frames; fl2 += r.floating; worst = Math.max(worst, r.floating / r.frames); }
    expect(fr).toBeGreaterThan(10000 * SEEDS.length);
    expect(worst).toBeLessThan(0.005); expect(fl2 / fr).toBeLessThan(0.002);
  });
  it('oto: no floating frames beyond 0.5 % and glass-suck mouth within 3 mm (95th percentile) over all seeds', () => {
    let fr = 0, fl2 = 0; const glass: number[] = [];
    for (const seed of SEEDS) { const r = watch('oto', seed, 200); (out.oto ??= {})[seed] = r; fr += r.frames; fl2 += r.floating; glass.push(...(r.mouth.glass ?? [])); }
    expect(fl2 / fr).toBeLessThan(0.005); expect(glass.length).toBeGreaterThan(200); expect(pct(glass, 0.95)).toBeLessThan(3);
  });
  it('writes the table when WATCH_OUT is set', async () => {
    if (!env.WATCH_OUT) return;
    const summary: Record<string, unknown> = {};
    for (const [kind, seeds] of Object.entries(out)) {
      const per = Object.entries(seeds).map(([seed, r]) => ({ seed: Number(seed), frames: r.frames, floatingPct: +(100 * r.floating / r.frames).toFixed(3), episodes: r.episodes.length, longestEpisodeSec: Math.max(0, ...r.episodes.map(e => e.sec)), episodeList: r.episodes.filter(e => e.sec >= 0.5).slice(0, 12) }));
      const mouth: Record<string, { n: number; p50: number; p95: number }> = {}, all: Record<string, number[]> = {};
      for (const r of Object.values(seeds)) for (const [k, v] of Object.entries(r.mouth)) (all[k] ??= []).push(...v);
      for (const [k, v] of Object.entries(all)) mouth[k] = { n: v.length, p50: +pct(v, 0.5).toFixed(2), p95: +pct(v, 0.95).toFixed(2) };
      summary[kind] = { seeds: per, meanFloatingPct: +(per.reduce((a, r) => a + r.floatingPct, 0) / per.length).toFixed(3), mouthGapMm: mouth };
    }
    // @ts-expect-error node only (no node types in this project)
    const fs = await import('node:fs');
    fs.writeFileSync(env.WATCH_OUT, JSON.stringify(summary, null, 1));
  });
});
