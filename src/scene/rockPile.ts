// R212: a rock pile. Not a new kind of item: a pile is a handful of ordinary stone items that share one `pile` id and are
// stacked so they rest on each other and leave real gaps (a ring of base rocks with a gap between neighbours, rocks laid across
// the gaps, one over the middle). Add a rock = `addRockToPile`; remove one = delete the item as usual; the gaps are found
// from the rocks themselves by the affordance map (src/behavior/affordance.ts "pockets" and "crevices"), so they follow every edit.
// Plain numbers, no DOM. `restLift` is the one place that says how a rock rests on the rocks below; the rock physics of R211 (drop
// onto what is below, re-seat after each edit) replaces it when it lands, and nothing else here changes.
import { rng } from '../art/paint';
import { clampItem, itemDims, makeItem } from './items';
import { groundHeight } from './terrain';
import type { Item, TankSetup } from './types';

const NEST = 6;      // mm a rock sinks into the one under it (stones are rounded, so they sit a little in each other)
const TOP = 0.92;    // share of a rock's height that is its supporting top
const GAP = 30;      // mm between neighbouring base rocks: a fish-sized slot (the map's crevice is 6..46)

/** Stones of a pile, in id order. */
export const pileRocks = (s: TankSetup, pile: number): Item[] => s.items.filter(it => it.pile === pile).sort((a, b) => a.id - b.id);
export const nextPileId = (s: TankSetup) => s.items.reduce((m, it) => Math.max(m, it.pile ?? 0), 0) + 1;

const dims = (it: Item) => itemDims(it);
/** Half the footprint a rock rests on, mm. */
const reach = (it: Item) => { const [l, , w] = dims(it); return 0.5 * Math.min(l, w); };
/** World height of the base of a rock (ground under its anchor + lift). */
const baseY = (s: TankSetup, it: Item) => groundHeight(s, s.tank, it.x, it.depth) + it.lift;
const topY = (s: TankSetup, it: Item) => baseY(s, it) + TOP * dims(it)[1];

/**
 * Set `it.lift` so it rests on the rocks `under` it: on the highest top among those whose footprint it overlaps, else on the ground.
 * (A rock laid across two others rests on the higher one: the gap between them stays open beneath it.)
 */
export function restLift(s: TankSetup, it: Item, under: Item[]): void {
  const r = reach(it), g = groundHeight(s, s.tank, it.x, it.depth);
  let top = g;
  for (const o of under) if (o.id !== it.id && Math.hypot(o.x - it.x, o.depth - it.depth) < reach(o) + r) top = Math.max(top, topY(s, o) - NEST);
  it.lift = Math.round(top - g);
}

export interface PileOpts { count?: number; size?: number; variant?: string }

/** The rocks of a new pile centred on (cx, cd), not yet in the scene. `id0` is the first free item id. */
export function makePile(s: TankSetup, pile: number, id0: number, seed: number, cx: number, cd: number, o: PileOpts = {}): Item[] {
  const r = rng(seed), T = s.tank, n = Math.max(3, Math.min(14, o.count ?? 7)), variant = o.variant ?? 'river', size = o.size ?? 150;
  const mk = (id: number, x: number, d: number, sz: number, yaw: number, v = variant) => makeItem(T, v, id, seed + id, x, d, { size: Math.round(sz), yaw: Math.round(yaw), pile }, s);
  const m = Math.max(2, Math.ceil(n * 0.55));                 // base ring
  const out: Item[] = [];
  const base: Item[] = [];
  const mean = size * 0.7;                                      // a base rock's footprint diameter, about
  const ring = m === 2 ? (mean + GAP) / 2 : (mean + GAP) / (2 * Math.sin(Math.PI / m));
  const a0 = r() * Math.PI * 2;
  let id = id0;
  for (let i = 0; i < m; i++) {
    const a = a0 + (i / m) * Math.PI * 2 + (r() - 0.5) * 0.2, sz = size * (0.9 + 0.25 * r());
    const it = mk(id++, cx + Math.cos(a) * ring, cd + Math.sin(a) * ring * 0.85, sz, (a * 180) / Math.PI + 90 + (r() - 0.5) * 40);
    base.push(it); out.push(it);
  }
  // upper rocks: across the gap between two neighbours (so a pocket opens under it), then one over the middle
  const upper: Item[] = [];
  const cap = n - m;
  for (let k = 0; k < cap; k++) {
    let x: number, d: number, sz: number;
    if (k === 0 && m >= 3) { x = cx; d = cd; sz = ring * 2.4; }          // lid over the middle
    else {
      const i = (k - (m >= 3 ? 1 : 0)) % m, a = base[i], b = base[(i + 1) % m], layer = Math.floor((k - (m >= 3 ? 1 : 0)) / m);
      x = (a.x + b.x) / 2 + (r() - 0.5) * 10; d = (a.depth + b.depth) / 2 + (r() - 0.5) * 10; sz = size * (0.75 + 0.2 * r()) * (layer ? 0.8 : 1);
      if (layer) { x = cx + (x - cx) * 0.55; d = cd + (d - cd) * 0.55; }
    }
    upper.push(mk(id++, x, d, sz, r() * 360, k === 0 && m >= 3 ? 'slate' : variant));
  }
  for (const it of base) restLift(s, it, []);
  // the lid rests on the ring; the rest lie across ring gaps on the ring only (the lid is not a shelf), so a pile stays low
  for (const it of upper) { restLift(s, it, base); out.push(it); }
  return out;
}

/** Add a pile of `count` rocks near (cx, cd) (default: the open middle). Returns the new rocks; the caller supplies ids and seed. */
export function addPile(s: TankSetup, id0: number, seed: number, o: PileOpts & { x?: number; depth?: number } = {}): Item[] {
  const T = s.tank, size = o.size ?? 150, pad = size * 1.6;
  const x = Math.min(T.L - pad, Math.max(pad, o.x ?? T.L / 2)), d = Math.min(T.D - pad, Math.max(pad, o.depth ?? T.D * 0.55));
  const rocks = makePile(s, nextPileId(s), id0, seed, x, d, o);
  for (const it of rocks) { clampItem(it, T, s); s.items.push(it); }
  return rocks;
}

/**
 * Add one more rock to an existing pile: laid across two neighbours on the highest layer that still has room, or beside the pile on
 * the ground when it is already tall (3 layers). Returns the rock, or null when the pile has no rocks.
 */
export function addRockToPile(s: TankSetup, pile: number, id: number, seed: number): Item | null {
  const rocks = pileRocks(s, pile);
  if (!rocks.length) return null;
  const r = rng(seed), T = s.tank;
  const cx = rocks.reduce((q, it) => q + it.x, 0) / rocks.length, cd = rocks.reduce((q, it) => q + it.depth, 0) / rocks.length;
  const size = Math.round(rocks.reduce((q, it) => q + it.size, 0) / rocks.length * (0.7 + 0.25 * r()));
  const high = Math.max(...rocks.map(it => it.lift));
  const first = rocks[0];
  let best: Item | null = null, bs = -1e9;
  for (let k = 0; k < 24; k++) {
    const a = r() * Math.PI * 2, rad = 0.2 + r() * 1.0, spread = Math.max(...rocks.map(q => Math.hypot(q.x - cx, q.depth - cd))) + size * 0.3;
    const it = makeItem(T, first.variant, id, seed, cx + Math.cos(a) * spread * rad, cd + Math.sin(a) * spread * rad * 0.85, { size, yaw: Math.round(r() * 360), pile }, s);
    restLift(s, it, rocks);
    // prefer a rock that rests on something (lift > 0) and does not make the pile much taller; never inside another rock's middle
    const clash = rocks.some(q => Math.hypot(q.x - it.x, q.depth - it.depth) < 0.45 * (reach(q) + reach(it)) && Math.abs(q.lift - it.lift) < 20);
    const sc = (it.lift > 0 ? 40 : 0) - Math.max(0, it.lift - high) * 0.5 - (clash ? 200 : 0) - Math.hypot(it.x - cx, it.depth - cd) * 0.05;
    if (sc > bs) { bs = sc; best = it; }
  }
  if (!best) return null;
  clampItem(best, T, s); s.items.push(best);
  return best;
}

/** Re-seat every rock of a pile after one was removed or moved: each settles onto the rocks lower than it (never up). */
export function reseatPile(s: TankSetup, pile: number): void {
  const rocks = pileRocks(s, pile), placed: Item[] = [];
  for (const it of rocks.slice().sort((a, b) => a.lift - b.lift || a.id - b.id)) { const was = it.lift; restLift(s, it, placed); it.lift = Math.min(was, it.lift); placed.push(it); } // a rock settles down, never up
}
