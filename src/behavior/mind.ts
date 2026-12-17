// R208 BH-S4: the mind. It decides what a fish does NEXT; the three bodies (tailSim, undSim, crawlSim) carry it out. Plain numbers, no three.js, runs in node.
//   Drives   : per fish 0..1, rising while a need is ignored and falling while it is met: rest, forage, explore, company, security (high = bold and safe), social (S5), air (cory).
//   Personality: rolled once per fish from its seed and kept: activity, boldness, curiosity, aggression, sociability and a favourite rest place.
//   Choosing : every candidate behavior scores drive x personality x species weight x "a fitting place is near", with a bonus for staying in the current one and a
//              little noise; re-picked at the end of each behavior or when an override fires (startle, air need).
//   Colony   : who is where (all three sims write into it each step), so a fish can follow a neighbour, join a pile or knot, and a bolting fish can startle the ones next to it.
// Everything species-specific is data (species.json `mind`), no species code here.
import type { AffordanceMap, Place } from './affordance';
import type { V3 } from './shapes';
import { penetration, type Cap } from './hitbox';
import { stressNow, STRESS_FX } from './stress';
import { airOn, airRate } from './params';
import { Encounters, type CourtSpec, type DispSpec } from './displays';

export type Behavior = 'rest' | 'forage' | 'explore' | 'follow' | 'hide' | 'home' | 'air' | 'display';
export type DriveKey = 'rest' | 'forage' | 'explore' | 'company' | 'security' | 'social' | 'air';
export const BEHAVIORS: Behavior[] = ['rest', 'forage', 'explore', 'follow', 'hide', 'home', 'air'];  // 'display' is never chosen by the mind: the encounter scripts (displays.ts) put a fish in it

export interface MindSpec {
  /** Species weight per behavior (0 = the species never does it). */
  w: Partial<Record<Behavior, number>>;
  /** Drive rise per second while it is not being met, and fall per second while it is. */
  rise: Partial<Record<DriveKey, number>>; fall: Partial<Record<DriveKey, number>>;
  /** Startle: cover tags in order of preference, how it reacts (dart = run to cover or away, then freeze; clamp = stop where it is and press down), speed multiplier of the run, freeze seconds [min, max] before it carries on, reaction radius as a share of the click radius. */
  escape: { tags: string[]; how: 'dart' | 'clamp'; speed: number; freeze: [number, number]; spread: number; run: number };
  /** none / shared (places with capacity) / owned: a male claims one of `tags` for good and stays within `range` body lengths of it. `pose` = how it sits there. */
  home: { kind: 'none' | 'shared' | 'owned'; tags?: string[]; range?: number; pose?: string; /** R248: chance per pick that the range is lifted (a move to a new spot) */ roam?: number };
  /** R248: seconds held at a spot per behavior ([min, max]); replaces the species `rest` for that behavior (rest, home, explore, follow). */
  hold?: Partial<Record<Behavior, [number, number]>>;
  /** R248: spontaneous startles per fish per minute (something small spooks it; no tap needed); absent = none. */
  spookPerMin?: number;
  /** R250: preferred height band as shares of the water height; pull 0..1 = how strongly places and open-water spots outside it are avoided; sweep = chance that an explore is a long traverse of the tank length at that height. */
  depth?: { pref: [number, number]; pull: number; sweep?: number };
  /** R250: caution near obstacles (1 = normal): scales look-ahead, clearance margin and the slow-down distance. */
  avoid?: number;
  /** Grouping: loose (follow a neighbour), pair (a male and a female stay near each other), pile / knot (rest touching), none. `pull` = how much a resting neighbour attracts a rest spot, `radius` in body lengths, `leave` = chance a resting neighbour wakes when one leaves (knot: they leave one after another). */
  group: { kind: 'none' | 'loose' | 'pair' | 'pile' | 'knot'; pull: number; radius: number; leave?: number };
  /** Foraging: what it does at a patch (sift / pick / dig / graze) and how fast it eats it. */
  forage: { kind: 'sift' | 'pick' | 'dig' | 'graze'; eat: number; time: [number, number]; /** R249: a picker also pecks the sand (loose food bits) */ sand?: boolean; /** R249: false = does not graze rock / wood patches */ other?: boolean };
  /** Air need (cory): trips to the surface per hour. */
  airPerHour?: number;
  /** S5: dominance display (who counts as a rival, how it shows, how far the charge goes) and courting; absent = the species has none (kuhli, cory dominance). */
  display?: DispSpec; court?: CourtSpec;
}
export interface Personality { activity: number; boldness: number; curiosity: number; aggression: number; sociability: number; /** index into the species' rest places it prefers */ fav: number }

/** Deterministic roll of one fish's personality: each trait 0.15..0.85 so no fish is a caricature, and the favourite rest place. */
export function rollPersonality(rnd: () => number, nFav: number): Personality {
  const t = () => 0.15 + 0.7 * rnd();
  return { activity: t(), boldness: t(), curiosity: t(), aggression: t(), sociability: t(), fav: nFav > 0 ? Math.floor(rnd() * nFav) : 0 };
}

export class Mind {
  readonly p: Personality;
  d: Record<DriveKey, number>;
  cur: Behavior = 'rest';
  /** seconds since the behavior began */
  age = 0;
  /** last startle, seconds ago */
  since = 1e9;
  /** RR-BV-1 (flag `?bhair`): this air cycle's rate multiplier (1 = the old steady fill) and the cached flag and rate; all inert with the flag off. */
  private airK = 1; private readonly airSto = airOn(); private readonly airHr = airRate();
  /** how often each behavior was started (diagnostics, tests) */
  count: Record<Behavior, number> = { rest: 0, forage: 0, explore: 0, follow: 0, hide: 0, home: 0, air: 0, display: 0 };
  constructor(readonly sp: MindSpec, private rnd: () => number, nFav: number) {
    this.p = rollPersonality(rnd, nFav);
    const r = (a: number, b: number) => a + (b - a) * rnd();
    this.d = { rest: r(0.1, 0.6), forage: r(0.3, 0.8), explore: r(0.2, 0.6), company: r(0, 0.5), security: 0.55 + 0.4 * this.p.boldness, social: 0, air: r(0, 0.7) };
  }
  /** Drives move with what the fish is doing now. `mates` = same-species neighbours within about 4 body lengths, `cover` = 0..1 share of its surroundings that is cover. */
  tick(dt: number, doing: Behavior, mates: number, cover: number, rival = 0) {
    const s = this.sp, d = this.d, p = this.p;
    this.age += dt; this.since += dt;
    const move = (k: DriveKey, on: boolean, scale = 1) => { d[k] = Math.max(0, Math.min(1, d[k] + (on ? -(s.fall[k] ?? 0.05) : (s.rise[k] ?? 0.01) * scale) * dt)); };
    move('rest', doing === 'rest' || doing === 'hide' || doing === 'home');
    move('forage', doing === 'forage', 0.6 + 0.8 * p.activity);
    move('explore', doing === 'explore', 0.5 + p.curiosity);
    // company: rises when alone, falls with neighbours near (and while following)
    move('company', mates > 0 && (doing === 'follow' || mates >= 2 || doing === 'rest'), 0.4 + 1.2 * p.sociability);
    // security: drifts to a level built from nearby cover, companions and boldness (low = skittish); a fright knocks it down
    const target = Math.max(0.1, Math.min(1, 0.2 + 0.45 * cover + 0.08 * Math.min(mates, 4) + 0.5 * (p.boldness - 0.3)));
    const sk = stressNow(), tgt = sk > 0 ? Math.max(0.1, target - STRESS_FX.security * sk) : target; // L4-R7 (flag `?stress`): a crowded tank lowers the security level it settles at
    d.security += (tgt - d.security) * Math.min(1, dt * (0.03 + 0.05 * p.boldness));
    d.social = Math.max(0, Math.min(1, d.social + ((rival > 0 ? 0.012 : -0.02) * (0.5 + p.aggression)) * dt));
    if (s.airPerHour) d.air = Math.min(1, d.air + dt * ((this.airSto && this.airHr ? this.airHr : s.airPerHour) / 3600) * (0.6 + 0.8 * p.activity) * this.airK);
  }
  /** A fright: security drops, harder for a shy fish. */
  frighten(amount = 0.7) { this.d.security = Math.max(0, this.d.security - amount * (1.15 - 0.5 * this.p.boldness)); this.since = 0; }
  /** An air trip starts: the drive empties. With `?bhair` the next interval is drawn fresh (20 % refractory + exponential remainder, capped at 5x; mean about 1x the old interval), so trips are independent events, not a steady clock. */
  airReset() { this.d.air = 0; if (this.airSto) this.airK = 1 / (0.2 + 0.8 * Math.min(5, -Math.log(1 - this.rnd()))); }
  /** True when the air drive has built up enough to override whatever it is doing. */
  get needsAir() { return !!this.sp.airPerHour && this.d.air >= 1; }
  /** Pick the next behavior. `fit` = 0..1 per behavior: is a fitting place (or neighbour) near; absent or 0 = not available. */
  choose(fit: Partial<Record<Behavior, number>>): Behavior {
    const s = this.sp, d = this.d, p = this.p, sc: Partial<Record<Behavior, number>> = {};
    const w = (b: Behavior) => (s.w[b] ?? 0) * (fit[b] ?? 0);
    sc.rest = w('rest') * (0.15 + d.rest) * (1.35 - 0.7 * p.activity);
    sc.forage = w('forage') * d.forage * (0.55 + 0.9 * p.activity);
    sc.explore = w('explore') * d.explore * (0.3 + 1.1 * p.curiosity) * (0.6 + 0.8 * d.security);
    sc.follow = w('follow') * d.company * (0.3 + 1.4 * p.sociability) * (0.6 + 0.6 * d.security);
    sc.hide = w('hide') * Math.max(0, 0.65 - d.security) * 3 * (1.3 - p.boldness);
    sc.home = w('home') * (0.3 + 0.7 * d.rest) * (0.5 + 0.5 * (1 - d.security) + 0.3 * (1 - p.boldness));
    { const k = stressNow(); if (k > 0) { sc.hide! *= 1 + STRESS_FX.hide * k; sc.follow! *= 1 + STRESS_FX.follow * k; sc.explore! *= 1 - STRESS_FX.explore * k; } } // L4-R7 (flag `?stress`)
    sc.air = w('air') * (this.needsAir ? 100 : 0);
    let best: Behavior = 'rest', bv = -1;
    for (const b of BEHAVIORS) {
      let v = sc[b] ?? 0;
      if (v <= 0) continue;
      if (b === this.cur && b !== 'air') v *= 1.25;               // staying is cheap: no flicker
      v *= 0.85 + 0.3 * this.rnd();                               // a little noise
      if (v > bv) { bv = v; best = b; }
    }
    if (bv < 0) best = 'rest';
    if (best !== this.cur) this.age = 0;
    this.cur = best; this.count[best]++;
    if (best === 'air') this.airReset();
    return best;
  }
}

/** Where everyone is and what they do: written by every sim each step, read to find neighbours and to spread a startle. */
export interface ColonyEntry { id: number; kind: string; sex: string; x: number; y: number; z: number; yaw: number; beh: Behavior; resting: boolean; len: number;
  /** hitbox: body radius (mm), where the fish is heading (its goal pose, same as the body when it rests), and whether its species piles / knots (bodies may overlap, not in an identical pose) */
  rad?: number; goal?: { x: number; y: number; z: number; yaw: number }; pile?: boolean }
export class Colony {
  readonly all = new Map<number, ColonyEntry>();
  /** R409 S1: each owner's home by item identity (item id + remembered point), kept across sim rebuilds (a tank edit builds a new affordance map; place ids are positional). */
  readonly homeMem = new Map<number, { item: number | null; p: V3 }>();
  private react = new Map<number, (x: number, y: number, z: number, spread: boolean) => void>();
  private wake = new Map<number, number>();
  /** S5: the encounter scripts (dominance, courting) of everyone in this colony. */
  readonly enc: Encounters = new Encounters(this);
  set(e: ColonyEntry) { this.all.set(e.id, e); }
  /** A sim is being rebuilt: forget every fish `keep` does not name (their bodies are replaced), with their encounters and reactions. */
  reset(keep: (e: ColonyEntry) => boolean) { const gone = [...this.all.values()].filter(e => !keep(e)).map(e => e.id); for (const id of gone) { this.all.delete(id); this.react.delete(id); this.wake.delete(id); } this.enc.drop(gone); }
  onStartle(id: number, f: (x: number, y: number, z: number, spread: boolean) => void) { this.react.set(id, f); }
  /** Same-kind neighbours within `r` mm of fish `id` (resting ones only when `restingOnly`). */
  near(id: number, r: number, restingOnly = false, sameKind = true): ColonyEntry[] {
    const me = this.all.get(id); if (!me) return [];
    const out: ColonyEntry[] = [];
    for (const e of this.all.values()) {
      if (e.id === id || (sameKind && e.kind !== me.kind) || (restingOnly && !e.resting)) continue;
      if (Math.hypot(e.x - me.x, e.y - me.y, e.z - me.z) <= r) out.push(e);
    }
    return out;
  }
  /** Body capsule of an entry now, or where it is heading. */
  cap(e: ColonyEntry, goal = false): Cap { const g = goal && e.goal ? e.goal : e; return { x: g.x, y: g.y, z: g.z, yaw: g.yaw, len: e.len, rad: e.rad ?? 0.12 * e.len }; }
  /** Would a body `c` of fish `id` overlap another fish's capsule, where it is now or where it is heading? Returns the fish id in the way, or -1. */
  blocker(id: number, c: Cap, pile: boolean): number {
    const me = this.all.get(id);
    for (const e of this.all.values()) {
      if (e.id === id) continue;
      const both = pile && !!e.pile && !!me && e.kind === me.kind;
      if (penetration(c, this.cap(e), both) > 0 || (e.goal && penetration(c, this.cap(e, true), both) > 0)) return e.id;
    }
    return -1;
  }
  /** The nearest same-kind fish (any distance), optionally of the other sex only. */
  nearest(id: number, other = false): ColonyEntry | null {
    const me = this.all.get(id); if (!me) return null;
    let best: ColonyEntry | null = null, bd = 1e12;
    for (const e of this.all.values()) {
      if (e.id === id || e.kind !== me.kind || (other && e.sex === me.sex)) continue;
      const d = Math.hypot(e.x - me.x, e.y - me.y, e.z - me.z); if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  /** Fish `id` bolts: its neighbours within `r` mm react too (same kind surely, others less often), once (no chain). */
  spread(id: number, x: number, y: number, z: number, r: number, p: number, rnd: () => number) {
    for (const e of this.all.values()) {
      if (e.id === id) continue;
      const me = this.all.get(id), d = Math.hypot(e.x - x, e.y - y, e.z - z);
      if (d > r) continue;
      if (rnd() > p * (me && e.kind === me.kind ? 1 : 0.3)) continue;
      this.react.get(e.id)?.(x, y, z, false);
    }
  }
  /** Fish `id` is leaving a group: resting neighbours within `r` mm may wake soon after (they leave one after another). */
  leave(id: number, r: number, p: number, rnd: () => number) {
    for (const e of this.near(id, r, true)) if (rnd() < p) this.wake.set(e.id, 2 + 8 * rnd());
  }
  /** Seconds until this fish should wake (consumed), or null. */
  takeWake(id: number): number | null { const v = this.wake.get(id); if (v == null) return null; this.wake.delete(id); return v; }
}

/** Weighted random pick: index into `w`. */
export function pickIndex(w: number[], rnd: () => number): number {
  const sum = w.reduce((s, v) => s + v, 0); if (sum <= 0) return 0;
  let q = rnd() * sum, k = 0; while (k < w.length - 1 && (q -= w[k]) > 0) k++; return k;
}

/** The nearest free cover place of the species' escape kind within `maxD` mm of the fish, preferring ones away from the source of the fright. */
export function findCover(map: AffordanceMap, tags: string[], at: V3, src: V3 | null, maxD: number, fish: number, ok?: (p: Place) => boolean): Place | null {
  let best: Place | null = null, bs = 1e12;
  for (const p of map.places) {
    const ti = tags.indexOf(p.tag); if (ti < 0) continue;
    if (p.owner != null && p.owner !== fish) continue;
    if (p.users >= p.capacity && p.owner !== fish) continue;
    const d = Math.hypot(p.p[0] - at[0], p.p[1] - at[1], p.p[2] - at[2]); if (d > maxD) continue;
    if (ok && !ok(p)) continue;
    let s = d + ti * 60;
    if (src) { // a spot on the far side of the fish from the source is better, one beyond the source is poor
      const ax = at[0] - src[0], az = at[2] - src[2], bx = p.p[0] - at[0], bz = p.p[2] - at[2], la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1;
      s += (1 - (ax * bx + az * bz) / (la * lb)) * 120;
    }
    if (s < bs) { bs = s; best = p; }
  }
  return best;
}

/** One colony per tank (keyed by its setup object): the roam sim (tail swimmers, kuhli) and the cling sim (pleco) share it, so the pleco sees the fish around its cave and they see it. */
const SHARED = new WeakMap<object, Colony>();
export function sharedColony(world: object): Colony { let c = SHARED.get(world); if (!c) { c = new Colony(); SHARED.set(world, c); } return c; }
