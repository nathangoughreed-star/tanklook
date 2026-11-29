// SP2 / R194 (2026-11-27, Nathan: "the ability to 'pour' substrate to make it exactly how you want"): the Pour brush.
// It shapes the same custom-terrain grid the "Edit points" dots move (terrain.ts), so nothing new is saved: a poured
// tank is an ordinary terrain file, and old files load unchanged. Pure functions of scene data:
//  - pourDab: height grows (or, scooping, shrinks) under the brush with a soft falloff;
//  - settle: material slides off any slope steeper than the grain's angle of repose, conserving volume (sand ends
//    flatter, gravel and soil hold steeper banks); the grain comes from the substrate already picked, nothing new;
//  - smoothDab / smoothAll: a gentle average of neighbours.
// The grid is refined once (pourGrid) so a brush finer than the panel's 25-point grid has points to move.
import { clamp } from './physics';
import { sampleTerrain, terrainPoints, type Ground } from './terrain';
import type { Grain, SubstrateSettings, Tank, TerrainSettings } from './types';

/** Grid points across a tank that pouring works on (the Grid slider's own range tops out at 25). */
export const POUR_COLS = 49;

/** What a press does: pour substrate on, scoop it away, or smooth it. */
export type PourTool = 'pour' | 'scoop' | 'smooth';
/** Brush state (a UI state like the scatter brush, never saved). size = brush radius, mm; flow = 0..100. */
export interface PourState { on: boolean; tool: PourTool; size: number; flow: number }
export const POUR_DEFAULT: PourState = { on: false, tool: 'pour', size: 60, flow: 50 };
/** The tool a press uses: Shift (or Alt-free modifier) held while pouring scoops, and while scooping pours. */
export const pressTool = (t: PourTool, shift: boolean): PourTool => (!shift || t === 'smooth' ? t : t === 'pour' ? 'scoop' : 'pour');
export const POUR_SIZE: [number, number] = [15, 200];

/**
 * Angle of repose, degrees, under water (a loose pile's steepest stable slope). Wet sand slumps flattest; angular
 * gravel and crumbly soils hold the steepest banks; rounded pebbles roll a little more than angular gravel.
 */
const GRAIN_REPOSE: Record<Grain, number> = { mud: 18, sand: 30, gravel: 38, pebble: 35 };
const TYPE_REPOSE: Partial<Record<SubstrateSettings['type'], number>> = {
  gravel: 38, pea: 35, clown: 36, blue: 36, onyx: 37, black: 31, white: 30, aragonite: 31, coral: 37,
  soil: 42, layered: 42, tsand: 32, clay: 44, bark: 45,
};
/** The current substrate's angle of repose, degrees (a custom blend: its grains by share). */
export function reposeDeg(sub: SubstrateSettings): number {
  if (sub.type === 'custom') {
    const g = sub.custom.grains, tot = g.reduce((a, q) => a + Math.max(0, q.share), 0);
    if (!g.length || tot <= 0) return GRAIN_REPOSE.sand;
    return g.reduce((a, q) => a + GRAIN_REPOSE[q.grain] * Math.max(0, q.share), 0) / tot;
  }
  return TYPE_REPOSE[sub.type] ?? 35;
}

/**
 * The ground on the pouring grid: the current terrain if it is already that fine (or finer), else the current ground
 * (terrain or corner slopes) resampled onto POUR_COLS points, on. Pools are kept.
 */
export function pourGrid(g: Ground, T: Tank): TerrainSettings {
  const t = g.terrain;
  if (t?.on && t.h.length && t.cols >= POUR_COLS) return t;
  return sampleTerrain(g, T, Math.max(POUR_COLS, t?.cols ?? 0));
}

/** Each grid point's floor position and its neighbours (points within ~1.5 grid spacings), for any grid shape. */
export interface PourMesh { pts: { x: number; depth: number }[]; nb: { j: number; d: number }[][]; step: number }
const meshCache = new WeakMap<Tank, { key: string; m: PourMesh }>();
export function pourMesh(t: TerrainSettings, T: Tank): PourMesh {
  const key = `${t.cols}/${t.rows}/${t.radial ? 1 : 0}/${t.arc ?? 0}/${t.h.length}/${T.L}/${T.D}`, c = meshCache.get(T);
  if (c && c.key === key) return c.m;
  const pts = terrainPoints(t, T);
  // spacing: a rectangular grid's cell; rings / arcs are spaced like that too (terrain.ts terrainRings, pieSegs)
  const step = t.radial ? Math.min(T.L, T.D) / 2 / Math.max(1, t.rows) : Math.min(T.L / Math.max(1, t.cols - 1), T.D / Math.max(1, t.rows - 1));
  const r = step * 1.5, cell = r, grid = new Map<string, number[]>(), k = (x: number, d: number) => `${Math.floor(x / cell)},${Math.floor(d / cell)}`;
  pts.forEach((p, i) => { const q = k(p.x, p.depth); const a = grid.get(q); if (a) a.push(i); else grid.set(q, [i]); });
  const nb = pts.map((p, i) => {
    const out: { j: number; d: number }[] = [], cx = Math.floor(p.x / cell), cz = Math.floor(p.depth / cell);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of grid.get(`${cx + a},${cz + b}`) ?? []) {
      if (j === i) continue;
      const d = Math.hypot(pts[j].x - p.x, pts[j].depth - p.depth);
      if (d > 1e-6 && d <= r) out.push({ j, d });
    }
    return out;
  });
  const m = { pts, nb, step };
  meshCache.set(T, { key, m });
  return m;
}

/** Brush weight at distance d of radius r: 1 at the centre, easing smoothly to 0 at the rim. */
export const falloff = (d: number, r: number) => { if (d >= r) return 0; const s = 1 - (d / r) ** 2; return s * s; };

const MAX_H = (T: Tank) => T.H * 0.95;
/** Floor the scoop stops at: a thin layer stays (the substrate is shown whenever custom terrain is on). */
export const MIN_H = 3;

/**
 * One dab: raise (or, scooping, lower) every grid point under the brush by `mm` x falloff. Returns the indices it
 * touched (the settle works on them and their neighbours). Heights stay within the tank.
 */
export function pourDab(t: TerrainSettings, T: Tank, x: number, depth: number, radius: number, mm: number, scoop = false): number[] {
  const { pts } = pourMesh(t, T), out: number[] = [], top = MAX_H(T);
  // a brush finer than the grid still reaches the nearest points
  const r = Math.max(radius, pourMesh(t, T).step * 1.05);
  for (let i = 0; i < pts.length; i++) {
    const w = falloff(Math.hypot(pts[i].x - x, pts[i].depth - depth), r); if (w <= 0) continue;
    const h = t.h[i] + (scoop ? -1 : 1) * mm * w;
    t.h[i] = clamp(h, Math.min(MIN_H, t.h[i]), top);
    out.push(i);
  }
  return out;
}

/**
 * Let the ground slump to the angle of repose: wherever a neighbour pair is steeper than `deg`, move material from the
 * high point to the low one until the pair sits at that angle (half the excess each, over a few passes). Volume is
 * conserved (equal spacing per point), heights stay in the tank. `only` limits it to those points and their ring of
 * neighbours (the brush area); omitted = the whole grid.
 */
export function settle(t: TerrainSettings, T: Tank, deg: number, passes = 6, only?: number[]): void {
  const { nb } = pourMesh(t, T), tan = Math.tan(clamp(deg, 5, 80) * Math.PI / 180), top = MAX_H(T);
  let set: number[];
  if (only) { const s = new Set<number>(); for (const i of only) { s.add(i); for (const q of nb[i]) { s.add(q.j); for (const w of nb[q.j]) s.add(w.j); } } set = [...s]; }
  else set = t.h.map((_, i) => i);
  for (let p = 0; p < passes; p++) {
    let moved = 0;
    for (const i of set) for (const { j, d } of nb[i]) {
      const dh = t.h[i] - t.h[j], lim = tan * d;
      if (Math.abs(dh) <= lim) continue;
      const hi = dh > 0 ? i : j, lo = dh > 0 ? j : i, ex = (Math.abs(dh) - lim) / 2 * 0.5; // half-step: no ringing
      const m = Math.min(ex, t.h[hi], top - t.h[lo]);
      if (m <= 0) continue;
      t.h[hi] -= m; t.h[lo] += m; moved += m;
    }
    if (moved < 0.01) break;
  }
}

/** Smooth under the brush: each point eases toward its neighbours' average by `k` x falloff (0..1). */
export function smoothDab(t: TerrainSettings, T: Tank, x: number, depth: number, radius: number, k: number): void {
  const { pts, nb } = pourMesh(t, T), r = Math.max(radius, pourMesh(t, T).step * 1.05), h0 = t.h.slice();
  for (let i = 0; i < pts.length; i++) {
    const w = falloff(Math.hypot(pts[i].x - x, pts[i].depth - depth), r) * k; if (w <= 0 || !nb[i].length) continue;
    const avg = nb[i].reduce((a, q) => a + h0[q.j], 0) / nb[i].length;
    t.h[i] = h0[i] + (avg - h0[i]) * w;
  }
}

/** Smooth the whole ground once (the Smooth button): every point halfway to its neighbours' average. */
export function smoothAll(t: TerrainSettings, T: Tank, k = 0.5): void {
  const { nb } = pourMesh(t, T), h0 = t.h.slice();
  for (let i = 0; i < h0.length; i++) if (nb[i].length) t.h[i] = h0[i] + (nb[i].reduce((a, q) => a + h0[q.j], 0) / nb[i].length - h0[i]) * k;
}

/** Heights as a file stores them (0.1 mm, like sampleTerrain). */
export const roundHeights = (t: TerrainSettings) => { for (let i = 0; i < t.h.length; i++) t.h[i] = Math.round(t.h[i] * 10) / 10; };

/**
 * One frame of the brush at (x, depth): `dt` seconds of flow. Pouring at 100 % flow raises the centre about 60 mm
 * (2.4 in) a second, then the touched area settles to the grain's repose; scooping lowers it as fast (and settles too:
 * the hole's walls slump); smoothing eases the area toward its neighbours.
 */
export function pourStep(t: TerrainSettings, T: Tank, sub: SubstrateSettings, x: number, depth: number, s: PourState, tool: PourTool, dt: number): void {
  // a slow frame (a big tank rebuilding) still pours its full time's worth, in steps of at most 1/30 s so the settle keeps up
  const total = clamp(dt, 0, 0.25), n = Math.max(1, Math.ceil(total * 30 - 1e-9)), deg = reposeDeg(sub);
  for (let k = 0; k < n; k++) {
    const f = (s.flow / 100) * total / n;
    if (tool === 'smooth') { smoothDab(t, T, x, depth, s.size, clamp(f * 6, 0, 1)); continue; }
    const hit = pourDab(t, T, x, depth, s.size, 60 * f, tool === 'scoop');
    if (hit.length) settle(t, T, deg, 4, hit);
  }
}
