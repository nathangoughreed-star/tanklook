// R208 BH-S3: the whole-body undulator (kuhli loach) on the affordance map. A SwimSim like tailSim.ts, but the body is an eel's:
//   moving  : a wave runs down the WHOLE spine at every speed (shader uUnd), the belly stays on the substrate
//   sifting : the body lies still, only the snout dug in (uDip) and the head whipping side to side like a chainsaw (R246); burying is the escape only
//   resting : lying curved (U and S shapes, never straight; uCurl / uSS), fully still, or buried head-out in the sand, or threaded through a root mass
// It passes through root masses (the swim field and the other sims treat their limbs as solid) and may lie inside caves and crevices.
// Nathan 2026-11-28: "firmly planted on the substrate, not hovering ... more noodle-y ... very often curved in U and S shapes with their head going at the substrate
// sifting for food". S4: what it does next comes from the mind (mind.ts): rest (lie, bury, roots, crevice, a knot with the others), forage (sift, dig), explore, follow, hide, startle. Plain numbers, no three.js, runs in node.
import { ACT, type SwimPose, type SwimSim, type SwimmerSpec } from '../scene/swimTypes';
import { MoveClock } from './clock';
import { BURY, UNBURY, playClip, type Clip } from './clip';
import { restAngles } from './restPose';
import type { AffordanceMap, Place, PlaceTag } from './affordance';
import type { V3 } from './shapes';
import { penetration, type Cap } from './hitbox';
import { bestYaw, makeGuard } from './collide';
import { BH_SPECIES, type BhSpecies } from './species';
import { easeSpeed, speedPeak } from './speed';
import { gaitDartOn, leafOn } from './params';
/** R326 `?bhleaf`: share of a kuhli's rest choices that lie along a leaf (the root-mass weight is 2). ESTIMATED parameter: no data yet, see research/programs/requests/RR-BV-3.md. */
const LEAF_DRAPE_W = 1.5;
import { Colony, Mind, findCover, pickIndex, type Behavior, type ColonyEntry } from './mind';

const D2R = Math.PI / 180, R2D = 180 / Math.PI;
function mulberry(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const angDiff = (a: number, b: number) => ((b - a + 540) % 360) - 180;
const lerp = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, k);

type Kind = 'sift' | 'bury' | 'root' | 'lie' | 'drape'; // 'drape' (R326 `?bhleaf`): lying along a broad leaf, at the leaf's own height
interface Goal { p: V3; kind: Kind; place: Place | null; act: Behavior; dig: boolean; food: number; follow: number | null; rest: [number, number] | null }
export type BhUndSim = SwimSim & { mind(id: number): Mind | null; behavior(id: number): string };
interface Agent {
  spec: SwimmerSpec; sp: BhSpecies; rnd: () => number; clock: MoveClock; mind: Mind; ce: ColonyEntry; dart: number; mt: number; followT: number; cand: { patch: number; target: ColonyEntry | null; cover: Place | null };
  speed: number; x: number; y: number; z: number; yaw: number; pitch: number; roll: number;
  mode: 'go' | 'rest'; goal: Goal; restT: number; rad: number; act: number; best: number; stuckT: number; t: number; ph: number;
  und: number; curl: number; ss: number; dip: number; curlT: number; ssT: number; flipT: number; side: number; nextBury: number; digU: number; outU: number; mouth: number; hold?: number; holdOut?: number; sunk: number; swing: number; swingRate: number; /** R257: this fish's resting-curve personality (curl magnitude 0.18 loose .. 0.55 tight, S magnitude) and the seconds to the next slow drift of its curve */ cb: number; sb: number; driftT: number;
  /** R246: head whip (sifting) - the bend channel and the world offset of the whole body that keeps the tail where it is - and the tail-beat clock rate (the quick wiggle of a bury) */
  bend: number; wx: number; wz: number; beat: number; whip: number; wph: number;
}

export function makeUndulatorSim(specs: SwimmerSpec[], map: AffordanceMap, seed: number, colony: Colony = new Colony()): BhUndSim {
  let simT = 0;
  const leaf = leafOn(); // read once when the sim is built, so a tank rebuild picks up a changed flag
  const env = map.env, poses: SwimPose[] = [], agents: Agent[] = [], byId = new Map<number, number>(), skip = map.rootItems, g: V3 = [0, 0, 0];
const rel = (p: Place, fish: number) => { if (p.owner !== fish) map.release(p, fish); }, clm = (p: Place, fish: number) => { if (p.owner !== fish) map.claim(p, fish); }; // an owned home is never released (held for good) nor counted as a user
  const floor = (x: number, z: number) => (env.floorSkin ?? env.floorAt)(x, z); // (R259: the drawn sand, not the smooth ground)
  /** R253: the body's silhouette (collide.ts) against hardscape other than the roots it threads */
  const gd: V3 = [0, 0, 0], guard = makeGuard({ hardDist: (x, y, z) => map.hardDistEx(x, y, z, skip), hardNormal: (x, y, z) => map.hardNormalEx(x, y, z, skip), solids: map.solids.filter(s => !skip.has(s.item)), env });
  /** Distance to the nearest thing it may not pass: glass, water line, rock, wood (not roots), not caves (it may go in). */
  const clear = (x: number, y: number, z: number, out: V3): number => {
    const c = env.clearance(x, y, z, out, 60), h = map.hardDistEx(x, y, z, skip);
    if (h < c) { const n = map.hardNormalEx(x, y, z, skip); out[0] = n[0]; out[1] = n[1]; out[2] = n[2]; return h; }
    return c;
  };

  const sepV: V3 = [0, 0, 0], capOf = (a: Agent): Cap => ({ x: a.x, y: a.y, z: a.z, yaw: a.yaw, len: a.spec.len, rad: a.rad });
  const dist3 = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const mkGoal = (p: V3, kind: Kind, place: Place | null, act: Behavior, extra: Partial<Goal> = {}): Goal => ({ p, kind, place, act, dig: false, food: -1, follow: null, rest: null, ...extra });
  const kindOfTag = (a: Agent, tag: string): Kind => (a.sp.places.find(e => e[0] === tag)?.[2] as Kind | undefined) ?? 'lie';
  /** Usable cover/rest spots near the bed (the old filter: on or near the sand, or a root mass). */
  const usable = (_a: Agent, p: Place) => p.users < p.capacity && p.owner == null && (p.tag === 'root-mass' || p.p[1] - floor(p.p[0], p.p[2]) < 25 || (leaf && p.tag === 'perch'));

  /** The mind picks WHAT; this turns it into somewhere to go. */
  function pickGoal(a: Agent): Goal {
    const m = a.mind, mm = a.sp.mind, len = a.spec.len, at: V3 = [a.x, a.y, a.z];
    a.cand = { patch: -1, target: null, cover: null };
    let bs = 0;
    for (const f of map.food) {
      if (f.kind !== 'sift' || f.amount < 0.3) continue;
      const d = dist3(f.p, at); if (d < 2.5 * len) continue;
      const sc = f.amount / (1 + d / 400) * (0.7 + 0.6 * a.rnd()); if (sc > bs) { bs = sc; a.cand.patch = f.id; }
    }
    const t = colony.nearest(a.spec.id); if (t && Math.hypot(t.x - a.x, t.z - a.z) < 18 * len) a.cand.target = t;
    a.cand.cover = findCover(map, mm.escape.tags, at, null, 600, a.spec.id, q => !blocked(a, q.p));
    // a goal whose body would overlap another fish (where it is or is heading) is not taken: ask the mind again, then a rest spot that fits
    for (let tries = 0; tries < 4; tries++) {
      const b = m.choose({ rest: 1, forage: a.cand.patch >= 0 ? 1 : 0, explore: 1, follow: a.cand.target ? 1 : 0, hide: 1 }), G = goalFor(a, b);
      if (G && (b === 'hide' || b === 'follow' || !blocked(a, G.p))) return G;
      if (G?.place) rel(G.place, a.spec.id);
    }
    return restGoal(a);
  }
  /** Another fish's body (kuhli of its own kind may lie crossed or beside, not in an identical pose) is where this one would lie. */
  /** R253: a spot where the whole body fits in some heading (it turns to it at rest): else it would lie with its length in the rock beside a crevice */
  const fitsAt = (a: Agent, p: V3) => bestYaw(guard, a.spec.kind, a.spec.len, p[0], floor(p[0], p[2]) + bellyOff(a), p[2], a.yaw, 0, 0, 0, false).w >= -4;
  const blocked = (a: Agent, p: V3) => colony.blocker(a.spec.id, { x: p[0], y: floor(p[0], p[2]), z: p[2], yaw: Math.atan2(-(p[2] - a.z), p[0] - a.x) * R2D, len: a.spec.len, rad: a.rad }, true) >= 0 || !fitsAt(a, p);
  function goalFor(a: Agent, b: Behavior): Goal | null {
    const mm = a.sp.mind, len = a.spec.len;
    if (b === 'rest') return restGoal(a);
    if (b === 'hide') return hideGoal(a, null);
    if (b === 'forage' && a.cand.patch >= 0) { const f = map.food[a.cand.patch]; return mkGoal([f.p[0], f.p[1], f.p[2]], 'sift', null, 'forage', { food: f.id, dig: a.rnd() < 0.3, rest: mm.forage.time }); }
    if (b === 'follow' && a.cand.target) { const G = mkGoal([0, 0, 0], 'lie', null, 'follow', { follow: a.cand.target.id, rest: [1.5, 5] }); a.followT = 10 + 15 * a.rnd(); followPoint(a, G); return G; }
    if (b === 'explore') {
      const tags = ['root-mass', 'crevice', 'cave-in', 'stem-thicket'], c = map.places.filter(q => tags.includes(q.tag) && usable(a, q) && dist3(q.p, [a.x, a.y, a.z]) > 8 * a.rad);
      if (!c.length) return null;
      const q = c[pickIndex(c.map(x => 1 / (1 + dist3(x.p, [a.x, a.y, a.z]) / 300)), a.rnd)];
      return mkGoal([q.p[0], q.p[1], q.p[2]], q.tag === 'root-mass' ? 'root' : 'lie', null, 'explore', { rest: [3, 9] });
    }
    void len; return null;
  }
  function followPoint(a: Agent, G: Goal) {
    const t = colony.all.get(G.follow ?? -1); if (!t) return;
    const back = a.spec.len * 0.8, cy = Math.cos(t.yaw * D2R), sy = -Math.sin(t.yaw * D2R), x = t.x - cy * back, z = t.z - sy * back;
    G.p = [x, floor(x, z), z];
  }
  /** A fright or a low-security retreat: the nearest cover of the escape kind, else under the sand where it is, else flat on the bed. */
  function hideGoal(a: Agent, src: V3 | null): Goal {
    const esc = a.sp.mind.escape, q = findCover(map, esc.tags, [a.x, a.y, a.z], src, 700, a.spec.id, p => !blocked(a, p.p)), fr: [number, number] = [esc.freeze[0] * (1.3 - 0.6 * a.mind.p.boldness), esc.freeze[1] * (1.3 - 0.6 * a.mind.p.boldness)];
    // R246 (Nathan 2026-12-01): burying is the ESCAPE of a kuhli, never foraging or getting about. A real fright (src set: a startle / predator) wiggles into the sand where it is, at full speed,
    // unless cover is within about a body length and the dice pick it; a low-security retreat chosen by the mind (src null) goes to cover or lies flat, it does not dive.
    const buryOk = src != null && map.sandAt(a.x, a.z).buryable, len = a.spec.len;
    if (q && !(buryOk && (dist3(q.p, [a.x, a.y, a.z]) > 1.2 * len || a.rnd() < 0.4))) { clm(q, a.spec.id); return mkGoal([q.p[0], q.p[1], q.p[2]], kindOfTag(a, q.tag), q, 'hide', { rest: fr }); }
    return mkGoal([a.x, floor(a.x, a.z), a.z], buryOk ? 'bury' : 'lie', null, 'hide', { rest: [Math.max(fr[0], buryOk ? 10 : 0), Math.max(fr[1], buryOk ? 24 : 0)] });
  }
  /** Where to rest: lie against resting neighbours (a knot), else a weighted place with the fish's favourite tilted up. */
  function restGoal(a: Agent): Goal {
    const sp = a.sp, mm = sp.mind, soc = 0.3 + a.mind.p.sociability;
    if (mm.group.kind === 'knot' && a.rnd() < Math.min(0.75, mm.group.pull * soc * 0.5)) {
      const mates = [...colony.all.values()].filter(e => e.id !== a.spec.id && e.kind === a.ce.kind && e.resting && Math.hypot(e.x - a.x, e.z - a.z) < (mm.group.kind === "knot" ? 5 : 14) * a.spec.len);
      if (mates.length) {
        const t = mates[Math.floor(a.rnd() * mates.length)], ang = a.rnd() * 6.283, off = a.spec.len * (0.2 + 0.14 * a.rnd()), x = t.x + Math.cos(ang) * off, z = t.z + Math.sin(ang) * off;
        if (clear(x, floor(x, z) + a.rad, z, g) > a.rad * 1.2 && colony.blocker(a.spec.id, { x, y: floor(x, z), z, yaw: a.yaw, len: a.spec.len, rad: a.rad }, true) < 0) return mkGoal([x, floor(x, z), z], 'lie', null, 'rest');
      }
    }
    const due = simT >= a.nextBury, ws = sp.places.map((e, i) => (e[2] === 'bury' ? (due ? 1000 : 0) : e[1]) * (i === a.mind.p.fav ? 2.5 : 1)), tot = ws.reduce((s2, v) => s2 + v, 0);
    for (let tries = 0; tries < 8; tries++) {
      let r = a.rnd() * tot, ent = sp.places[0];
      for (let i = 0; i < sp.places.length; i++) { r -= ws[i]; if (r <= 0) { ent = sp.places[i]; break; } }
      const [tag, , kind] = ent;
      const cands = map.places.filter(p => p.tag === (tag as PlaceTag) && usable(a, p) && Math.hypot(p.p[0] - a.x, p.p[2] - a.z) > 2 * a.rad * 4 && !blocked(a, p.p));
      if (!cands.length) continue;
      const rn = (p: V3) => { let n = 0; for (const e of colony.all.values()) if (e.id !== a.spec.id && e.kind === a.ce.kind && e.resting && Math.hypot(e.x - p[0], e.z - p[2]) <= mm.group.radius * a.spec.len) n++; return n; };
      const w = cands.map(c => 1 / (1 + Math.hypot(c.p[0] - a.x, c.p[1] - a.y, c.p[2] - a.z) / 250) * (1 + mm.group.pull * soc * Math.min(3, rn(c.p)))), c = cands[pickIndex(w, a.rnd)]; clm(c, a.spec.id);
      if (kind === 'bury') a.nextBury = simT + 100 + 60 * a.rnd(); // burying is a rare quirk (Nathan 2026-11-29): about once every 2-3 minutes per fish
      return mkGoal(c.p, kind as Kind, c, 'rest');
    }
    const x = 60 + a.rnd() * (env.max[0] - 120), z = env.min[2] + 60 + a.rnd() * (-env.min[2] - 120);
    return mkGoal([x, floor(x, z), z], 'lie', null, 'rest');
  }
  /** Body centre for a goal: on the sand a little above it (the body is round), under the sand for a buried fish, in the middle of a root mass for a threaded one. */
  /** R326: height eased toward a target, but never faster than 1.5 body lengths a second (a swim up to a leaf or down from one, not a pop). */
  const climb = (a: Agent, target: number, k: number, dt: number): number => { const cap = a.spec.len * 1.5 * dt; return a.y + Math.max(-cap, Math.min(cap, (target - a.y) * Math.min(1, k))); };
  const stand = (a: Agent, G: Goal): V3 => {
    if (G.kind === 'drape') return [G.p[0], G.p[1] + bellyOff(a), G.p[2]]; // on the leaf plane
    if (G.kind === 'root') { const fl = floor(G.p[0], G.p[2]); return [G.p[0], fl + bellyOff(a) + 10, G.p[2]]; } // low in the roots, resting on the bed under them, never floating in the middle
    const fl = floor(G.p[0], G.p[2]);
    return [G.p[0], G.kind === 'bury' ? fl - a.rad * 1.2 : Math.max(G.p[1] - 6, fl) + bellyOff(a), G.p[2]];
  };
  const bellyOff = (a: Agent) => (a.sp.belly ? a.sp.belly * a.spec.len - 0.5 : a.rad * 1.1); // measured belly depth of the drawn fish
  const inRoot = (x: number, y: number, z: number) => { const q = map.permeableAt(x, y, z); return q && q.kind === 'root' ? q : null; };

  for (const spec of specs) {
    const sp0 = BH_SPECIES[spec.kind ?? ''];
    if (!sp0) continue;
    const sp = leaf ? { ...sp0, places: [...sp0.places, ['perch', LEAF_DRAPE_W, 'drape'] as [string, number, string]] } : sp0; // R326 `?bhleaf`: a broad leaf is one more place to lie along (weight = estimated parameter, RR-BV-3)
    const rnd = mulberry(seed * 6007 + spec.id * 7919), rad = spec.rad ?? 0.06 * spec.len, h = spec.home;
    const ce: ColonyEntry = { id: spec.id, kind: spec.kind ?? '', sex: spec.sex ?? 'm', x: h.x, y: h.y, z: h.z, yaw: h.yaw, beh: 'rest', resting: false, len: spec.len, rad, pile: true };
    const a: Agent = { spec, sp, rnd, clock: new MoveClock(sp.clock, rnd), mind: new Mind(sp.mind, rnd, sp.places.length), ce, speed: 0, dart: 0, mt: 0, followT: 0, cand: { patch: -1, target: null, cover: null }, x: h.x, y: h.y, z: h.z, yaw: h.yaw, pitch: 0, roll: 0, mode: 'go', goal: mkGoal([h.x, h.y, h.z], 'lie', null, 'rest'), restT: 0, rad, act: ACT.swim, best: 1e9, stuckT: 0, t: 0, ph: rnd() * 6.28, und: 0.5, curl: 0.2, ss: 0, dip: 0, curlT: 0.3, ssT: 0.08, flipT: 0, side: rnd() < 0.5 ? -1 : 1, nextBury: 30 + 90 * rnd(), digU: 0, outU: 0, mouth: 0, sunk: 0, swing: 0, swingRate: 0, cb: 0.18 + 0.37 * rnd(), sb: 0.04 + 0.08 * rnd(), driftT: 20 + 40 * rnd(), bend: 0, wx: 0, wz: 0, beat: 1, whip: 0, wph: 0 };
    colony.set(ce);
    a.goal = pickGoal(a);
    colony.onStartle(spec.id, (x, y, z, spread) => react(a, x, y, z, spread));
    byId.set(spec.id, agents.length); agents.push(a); poses.push({ x: h.x, y: h.y, z: h.z, yaw: h.yaw, pitch: 0, roll: 0, calm: 0, fan: 0, dig: 0 });
  }

  /** Centre height that keeps the body on the sand along its whole length (snout and tail sampled). */
  function groundY(a: Agent, off: number): number {
    const half = a.spec.len * 0.4, hx = Math.cos(a.yaw * D2R) * half, hz = -Math.sin(a.yaw * D2R) * half;
    return Math.min(Math.max(floor(a.x, a.z), floor(a.x + hx, a.z + hz), floor(a.x - hx, a.z - hz)), floor(a.x, a.z) + 5) + off; // (R259: a thin eel drapes over a ripple of the sand skin rather than bridging it: at most 5 mm up at the centre)
  }
  /** The pitch (deg, nose up +) of a body lying along the sand from its snout to its tail: the ends' own heights, not the ripple under the middle (a 22 mm ripple gave a 100 mm eel a 15 deg tilt the sand did not have, and the snout went 15 mm under). */
  function bedPitch(a: Agent): number {
    const half = a.spec.len * 0.4, hx = Math.cos(a.yaw * D2R) * half, hz = -Math.sin(a.yaw * D2R) * half;
    return Math.atan2(floor(a.x + hx, a.z + hz) - floor(a.x - hx, a.z - hz), 2 * half) * R2D;
  }
  function keepIn(a: Agent, free: boolean) {
    const half = a.spec.len * 0.4, hx = Math.cos(a.yaw * D2R) * half, hz = -Math.sin(a.yaw * D2R) * half;
    for (const k of [0, 1, -1]) {
      const cl = clear(a.x + hx * k, a.y, a.z + hz * k, g), keep = a.rad * 1.2;
      if (cl < keep) { const push = Math.min(keep - cl, 6) * 0.5; a.x += g[0] * push; a.z += g[2] * push; if (free) a.y += g[1] * push; }
    }
    // R253: and the whole body (its real width and height along its length, roots excepted: it threads them on purpose) against rock, wood and glass
    let moved = 0;
    for (let pass = 0; pass < 5 && moved < 6; pass++) { // (no more than 6 mm a frame: a deep overlap eases out)
      const w = guard.probe(a.spec.kind, a.spec.len, a.x, a.y, a.z, a.yaw, a.pitch, a.roll, a.bend, false, gd, false, a.spec.id * 8 + 3); if (w >= 3.5) break;
      const push = Math.min(Math.min(3.5 - w, w < 0 ? 12 : 3) * (pass === 0 ? 0.8 : 0.6), 6 - moved), hl = Math.hypot(gd[0], gd[2]); moved += push;
      // a fish on the bed is moved along the bed: the way out of a rock that stands on the sand is mostly up, so use the horizontal part of it, else back the way it came
      if (free) { a.x += gd[0] * push; a.y += gd[1] * push; a.z += gd[2] * push; } else if (hl > 0.35) { a.x += gd[0] / hl * push; a.z += gd[2] / hl * push; } else { a.x -= Math.cos(a.yaw * D2R) * push; a.z += Math.sin(a.yaw * D2R) * push; }
    }
    if (a.mode === 'rest') { const w0 = guard.probe(a.spec.kind, a.spec.len, a.x, a.y, a.z, a.yaw, a.pitch, a.roll, a.bend, false, gd); if (w0 < -6) { const b = bestYaw(guard, a.spec.kind, a.spec.len, a.x, a.y, a.z, a.yaw, a.pitch, a.roll, a.bend, false); if (b.w > w0 + 2) a.yaw += angDiff(a.yaw, b.yaw) * 0.12; } } // resting where it does not fit: turn to the heading that does
    a.x = Math.min(env.max[0] - a.rad, Math.max(a.rad, a.x)); a.z = Math.min(-a.rad, Math.max(env.min[2] + a.rad, a.z));
  }

  const actFor = (G: Goal): number => G.act === 'forage' ? (G.dig ? ACT.dig : ACT.forage) : G.act === 'hide' ? ACT.hidden : ACT.rest;
  /** A fright: bolt to cover (roots, crevice, cave) or under the sand where it is, freeze until it feels safe; neighbours react too. */
  function react(a: Agent, sx: number, sy: number, sz: number, spread: boolean) {
    const esc = a.sp.mind.escape, m = a.mind;
    if (m.since < 1.5) return;
    m.frighten(0.7); m.cur = 'hide'; m.count.hide++; m.age = 0;
    if (a.goal.place) rel(a.goal.place, a.spec.id);
    a.goal = hideGoal(a, [sx, sy, sz]); a.mode = 'go'; a.dart = gaitDartOn() ? a.sp.startle.dartT : 5; a.best = 1e9; a.stuckT = 0; a.clock.kick(); a.act = ACT.startled;
    if (spread) colony.spread(a.spec.id, a.x, a.y, a.z, 6 * a.spec.len, esc.spread, a.rnd);
  }
  function tickMind(a: Agent) {
    const dt = a.mt; a.mt = 0;
    let cover = 0; if (a.goal.kind === 'root' || a.goal.kind === 'bury' || (a.goal.place && a.goal.act !== 'rest')) cover = 0.8; else if (inRoot(a.x, a.y, a.z)) cover = 0.9;
    a.mind.tick(dt, a.goal.act, colony.near(a.spec.id, 4 * a.spec.len).length, cover);
  }
  function leaveRest(a: Agent) {
    const mm = a.sp.mind, G = a.goal;
    if (G.place) rel(G.place, a.spec.id);
    if (G.act === 'rest' && mm.group.leave) colony.leave(a.spec.id, mm.group.radius * a.spec.len, mm.group.leave, a.rnd);
    a.goal = pickGoal(a); a.mode = 'go'; a.act = ACT.swim; a.clock.kick();
  }

  function travel(a: Agent, dt: number) {
    const G = a.goal;
    if (G.follow != null) { followPoint(a, G); if ((a.followT -= dt) <= 0) { a.goal = pickGoal(a); a.best = 1e9; a.stuckT = 0; return; } }
    if (a.dart > 0) a.dart -= dt;
    a.bend = 0; a.whip = 0; a.beat = a.dart > 0 ? 1.8 : 1;
    const st = stand(a, G), c = a.clock.step(dt), threaded = G.kind === 'root' || G.kind === 'drape';
    const dx = st[0] - a.x, dz = st[2] - a.z, dist = Math.hypot(dx, dz);
    if (dist < a.spec.len * 0.35) {
      a.mode = 'rest'; a.best = 1e9; a.stuckT = 0; a.dart = 0; a.clock.still(); a.act = actFor(G);
      const rr = G.rest ?? a.sp.rest; a.restT = rr[0] + (rr[1] - rr[0]) * a.rnd();
      if (G.kind === 'bury') a.restT += BURY.dur; a.outU = 0; a.mouth = 0;
      a.side = a.rnd() < 0.5 ? -1 : 1; a.curlT = a.side * a.cb * (0.8 + 0.4 * a.rnd()); a.ssT = (a.rnd() < 0.5 ? -1 : 1) * a.sb * (0.7 + 0.6 * a.rnd()); a.flipT = 2 + 3 * a.rnd(); a.driftT = 20 + 40 * a.rnd(); // R257: a resting kuhli is a random C / S curve of its own tightness, never a straight line
      return;
    }
    if (dist < a.best - 8) { a.best = dist; a.stuckT = 0; } else if ((a.stuckT += dt) > 6) { if (G.place) rel(G.place, a.spec.id); a.goal = G.act === 'hide' ? mkGoal([a.x, floor(a.x, a.z), a.z], G.kind === 'bury' ? 'bury' : 'lie', null, 'hide', { rest: G.rest }) : pickGoal(a); a.best = 1e9; a.stuckT = 0; return; }
    let want = Math.atan2(-dz, dx) * R2D;
    // R253: steer round rock and wood that the whole body (not only its nose point) would meet a third of a body length ahead: the heading nearest the goal's that has room
    { const len = a.spec.len, ahead = (yy: number, key = -1) => guard.probe(a.spec.kind, len, a.x + Math.cos(yy * D2R) * 0.3 * len, a.y, a.z - Math.sin(yy * D2R) * 0.3 * len, yy, a.pitch, a.roll, 0, false, gd, false, key);
      if (ahead(a.yaw, a.spec.id * 8 + 4) < 4 || ahead(want, a.spec.id * 8 + 5) < 4) { let bw = ahead(want), by = want; if (bw < 4) for (const o of [30, -30, 60, -60, 90, -90, 130, -130]) { const w = ahead(want + o); if (w > bw + 1) { bw = w; by = want + o; if (bw >= 4) break; } } want = by; } }
    const diff = angDiff(a.yaw, want), rate = a.sp.turn[0] * (a.dart > 0 ? 1.8 : 1);
    a.yaw += Math.max(-rate * dt, Math.min(rate * dt, diff));
    const pv = inRoot(a.x, a.y, a.z), slow = pv ? pv.speed : 1, facing = Math.abs(diff) > 90 ? 0.35 : 1;
    const v = Math.min(easeSpeed(a, (a.dart > 0 ? 1 : c.v) * speedPeak(a, G.act, dist), dt) * slow * facing, dist * 3 + 10), step = v * dt; a.speed = v; // R255
    a.x += Math.cos(a.yaw * D2R) * step; a.z += -Math.sin(a.yaw * D2R) * step;
    if (threaded && dist < a.spec.len * (G.kind === 'drape' ? 3 : 2)) a.y = G.kind === 'drape' ? climb(a, st[1], dt * 3, dt) : lerp(a.y, st[1], dt * 3);
    else if (a.y - groundY(a, bellyOff(a)) > a.spec.len * 0.5) a.y = climb(a, groundY(a, bellyOff(a)), dt * 10, dt); // coming down from a leaf: at a swimming pace, not a drop (never true off the bed, so flag off is unchanged)
    else a.y = lerp(a.y, groundY(a, bellyOff(a)), dt * 10);
    keepIn(a, false);
    // pose: lying along the bed (pitch and roll from the ground under it), the wave on at every speed
    const e8 = Math.max(8, a.spec.len * 0.3), n: V3 = [-(floor(a.x + e8, a.z) - floor(a.x - e8, a.z)) / (2 * e8), 1, -(floor(a.x, a.z + e8) - floor(a.x, a.z - e8)) / (2 * e8)], l = Math.hypot(...n), ang = restAngles([n[0] / l, n[1] / l, n[2] / l], a.yaw);
    a.pitch = lerp(a.pitch, bedPitch(a), dt * 5); a.roll = lerp(a.roll, ang.roll, dt * 5);
    a.und = lerp(a.und, c.v > 0.03 ? 0.45 + 0.55 * c.v : 0, dt * 6); // only while it is moving along
    // a gentle curl into the turn
    a.curl = lerp(a.curl, -Math.max(-1, Math.min(1, diff / 60)) * 0.14, dt * 4); a.ss = lerp(a.ss, 0, dt * 3); a.dip = lerp(a.dip, 0, dt * 4);
    a.act = a.dart > 0 ? ACT.startled : ACT.swim;
  }

  /** The explicit dig: play a clip (BURY going in, UNBURY coming out; both forward). Only here does a kuhli leave the surface. Returns the new clip time. */
  function clipStep(a: Agent, dt: number, C: Clip, u0: number, held: boolean): number {
    const fl = floor(a.x, a.z), u = playClip(a, dt, C, u0, fl, a.spec.len, held);
    if (!held) keepIn(a, false);
    // the clip's depth is relative to the sand under the body: the clip's forward travel and the pushout move it over a ripple of the skin (up to ~9 mm in a frame), so carry the height with it
    // (else the last frame of an unbury lands the body a few mm under the skin with dig 0)
    const fl2 = floor(a.x, a.z); a.y += fl2 - fl;
    a.sunk = Math.max(0, fl2 - a.y); a.act = ACT.rest;
    return u;
  }
  const holding = (a: Agent) => a.hold != null && a.hold >= 0;
  function buryStep(a: Agent, dt: number) { a.beat = 3.2; a.bend = 0; a.digU = clipStep(a, holding(a) ? Math.max(dt, 0.05) : dt, BURY, holding(a) ? a.hold! : a.digU, holding(a)); }
  function unburyStep(a: Agent, dt: number) { a.beat = 2.4; const h = a.holdOut != null && a.holdOut >= 0; if (h) { a.outU = clipStep(a, Math.max(dt, 0.05), UNBURY, a.holdOut!, true); return; } a.outU = clipStep(a, dt, UNBURY, a.outU, false); if (a.outU >= 1) { a.digU = 0; a.outU = 0; a.mouth = 0; } }
  function rest(a: Agent, dt: number) {
    if (a.goal.kind === 'bury') { buryStep(a, dt); return; }
    a.sunk = 0; a.beat = 1;
    const G = a.goal, st = stand(a, G), k = Math.min(1, dt * 3);
    a.t += dt; a.und = lerp(a.und, 0, dt * 4); // the snake-like wave is for getting about only (Nathan 2026-11-29, R221): sifting and resting keep the body still apart from one slow bend to a new feeding spot
    if (G.kind === 'sift') {
      // R246 (Nathan 2026-12-01): "they vigorously sift sand through and dig just the end of their heads in the substrate, keeping most of their body somewhat stationary while the head whips
      // through the sand like a chainsaw". So: the body lies where it is (no creeping, only a rare slow bend to a new spot), only the last bit of the snout is in the sand (dip), and the HEAD whips
      // side to side at ~9 Hz: the bend channel (tail-weighted, the head is its fixed end) plus an opposite offset of the whole fish keeps the tail still while the head swings.
      a.flipT -= dt;
      if (a.flipT <= 0) { a.flipT = 10 + 12 * a.rnd(); const turn = (a.rnd() - 0.5) * 80; a.swing = 1.8; a.swingRate = turn / 1.8; }
      if (a.swing > 0) { a.swing -= dt; a.yaw += a.swingRate * dt * Math.sin(Math.PI * Math.max(0, a.swing) / 1.8); }
      const creep = a.spec.len * 0.006 + (a.swing > 0 ? a.spec.len * 0.03 : 0);
      a.x += Math.cos(a.yaw * D2R) * creep * dt; a.z += -Math.sin(a.yaw * D2R) * creep * dt;
      a.dip = lerp(a.dip, G.dig ? 0.11 : 0.09, dt * 6) // R258: head centre about 2 mm under the sand, half the head showing; deeper (0.16-0.19) left only a thin sliver of the snout out of the sand, which read as a flat horn (Nathan 2026-12-01) // constant: no slow up-down bob (Nathan 2026-12-01);
      a.whip = lerp(a.whip, (G.dig ? 1.2 : 1) * (0.85 + 0.15 * Math.sin(a.t * 1.3 + a.ph * 2)), dt * 5); // R254: the amplitude gain, ramped in
      // R254: the head whip is the renderer's (pose.headWhip rad, headWhipHz): the nose swings, the rest of the body stays still, so no bend channel and no whole-fish offset here
      a.bend = 0; a.wx = 0; a.wz = 0; a.wph = 0;
      if (G.food >= 0) map.graze(G.food, dt, a.sp.mind.forage.eat);
      a.y = lerp(a.y, groundY(a, bellyOff(a) + Math.min(a.dip, 0.2) * a.spec.len * 0.32), dt * 8);
      keepIn(a, false);
    } else {
      a.bend = 0; a.wx = 0; a.wz = 0; a.whip = 0;
      a.x = lerp(a.x, st[0], k); a.z = lerp(a.z, st[2], k);
      a.dip = lerp(a.dip, 0, dt * 4);
      a.y = G.kind === 'drape' ? climb(a, st[1], dt * 4, dt) : lerp(a.y, G.kind === 'root' ? st[1] : G.kind === 'bury' ? groundY(a, -a.rad * 1.2) : groundY(a, bellyOff(a)), dt * 4);
      keepIn(a, false); // R253: lying at a crevice with the body in the rock beside it: pushed clear, and turned to the heading that fits
    }
    const e8 = Math.max(8, a.spec.len * 0.3), n: V3 = [-(floor(a.x + e8, a.z) - floor(a.x - e8, a.z)) / (2 * e8), 1, -(floor(a.x, a.z + e8) - floor(a.x, a.z - e8)) / (2 * e8)], l = Math.hypot(...n), ang = restAngles([n[0] / l, n[1] / l, n[2] / l], a.yaw);
    a.pitch = lerp(a.pitch, G.kind === 'bury' ? 24 : G.kind === 'root' ? ang.pitch + 10 * Math.sin(a.ph) : G.kind === 'drape' ? 0 : bedPitch(a), dt * 3); a.roll = lerp(a.roll, G.kind === 'root' ? 25 * Math.sin(a.ph * 2) : G.kind === 'drape' ? 0 : ang.roll, dt * 3);
    const sc = G.kind === 'bury' ? 0.08 : G.kind === 'root' ? 0.38 : G.kind === 'sift' ? 0.55 : 1; // a sifting fish keeps a gentler curve (R257), never straight
    // R257: the curve drifts slowly over 20-60 s to a new random one of the same side (the sign never flips at rest: that would pass through a straight body), in step with the fish's own tightness
    if ((a.driftT -= dt) <= 0) { a.driftT = 20 + 40 * a.rnd(); a.curlT = a.side * a.cb * (0.7 + 0.6 * a.rnd()); a.ssT = (a.rnd() < 0.5 ? -1 : 1) * a.sb * (0.7 + 0.6 * a.rnd()); }
    const kc = G.kind === 'sift' ? 0.5 : 0.7; // slow: the body eases into its rest curve over a couple of seconds and then drifts
    a.curl = lerp(a.curl, a.curlT * sc, dt * kc); a.ss = lerp(a.ss, a.ssT * (G.kind === 'bury' ? 0.3 : 1), dt * kc);
    a.act = actFor(G);
  }

  const UND_GAIN = 1.45; // R256: the shader's wave is 0.085 BL at the tail at und 1 (an eel-like fish carries 0.1-0.15 BL over the whole body), so und runs above 1
  const HEAD_WHIP = 0.7, HEAD_WHIP_HZ = 3.5; // R254: rad (the shader's nose swing scales it) and Hz: the whip is time-based in the shader, so frame rate cannot alias it
  function write(a: Agent, i: number) {
    const P = poses[i];
    a.yaw = ((a.yaw + 540) % 360) - 180;
    P.x = a.x + a.wx; P.y = a.y; P.z = a.z + a.wz; P.yaw = a.yaw; P.pitch = a.pitch; P.roll = a.roll;
    const sifting = a.mode === 'rest' && a.goal.kind === 'sift';
    P.thrust = a.goal.kind === 'bury' || a.dart > 0 ? 1 : 0; // R254: sift 0, the escape bury 1, getting about: the wave is und's
    if (a.mode === 'go' && a.dart <= 0 && a.goal.kind !== 'bury') P.thrust = Math.min(1, a.und);
    P.headWhip = sifting ? HEAD_WHIP * a.whip : 0; P.headWhipHz = HEAD_WHIP_HZ;
    P.dorsalFold = a.mode === 'go' && a.dart <= 0 && a.goal.kind !== 'bury' ? undefined : 1; // R254: absolute override: folded while sifting, buried, escaping; absent (the species default) while it gets about
    P.calm = 0; P.fan = 0; P.dig = a.sunk; P.bend = a.bend; P.beat = a.beat; P.und = a.und * UND_GAIN; P.curl = a.curl; P.ss = a.ss; P.dip = a.dip; P.fold = 1;
    P.rest = a.mode === 'rest' && a.sunk < 0.2 && a.dart <= 0 ? 1 : 0; // R262: lying on / in the substrate: nothing to scull
    P.breath = a.mode === 'rest' && a.goal.kind === 'sift' ? 0.7 : a.mouth; // the mouth works while it sifts
    const e = a.ce; e.goal = undefined; e.x = a.x; e.y = a.y; e.z = a.z; e.yaw = a.yaw; e.beh = a.goal.act; e.resting = a.mode === 'rest' && a.goal.kind !== 'sift';
  }
  agents.forEach((a, i) => write(a, i));
  // dev only: scrub the burying clips by hand (`__bhUnd.bury(i, u)` / `unbury(i, u)` hold fish i at that clip time, `(i, null)` lets it go on)
  if (typeof window !== 'undefined') (window as unknown as { __bhUnd?: unknown }).__bhUnd = { agents, bury(i: number, u: number | null) { const a = agents[i]; if (u == null) { a.hold = -1; return; } if (a.goal.kind !== 'bury') { a.goal = mkGoal([a.x, floor(a.x, a.z), a.z], 'bury', null, 'rest'); a.mode = 'rest'; a.restT = 1e6; a.digU = 0; } a.hold = u; a.holdOut = -1; }, unbury(i: number, u: number | null) { const a = agents[i]; if (u == null) { a.holdOut = -1; return; } a.hold = -1; if (a.goal.kind !== 'bury') a.goal = mkGoal([a.x, floor(a.x, a.z), a.z], 'bury', null, 'rest'); a.mode = 'rest'; a.digU = 1; a.restT = 0; a.holdOut = u; } };

  return {
    act: id => { const i = byId.get(id); return i == null ? -1 : agents[i].act; },
    actTarget: () => -1,
    events: { chases: 0, guards: 0, startles: 0 },
    mind: id => { const i = byId.get(id); return i == null ? null : agents[i].mind; },
    behavior: id => { const i = byId.get(id); return i == null ? '' : agents[i].goal.act + (agents[i].mode === 'go' ? '>' : ''); },
    startle(x, y, z, r = 380) {
      for (const a of agents) {
        const d = Math.hypot(a.x - x, a.y - y, a.z - z), st = a.sp.startle, rr = r * st.radius; // R244: gait startle sensitivity
        if (d <= rr && a.rnd() < st.chance * (1 - 0.6 * a.mind.p.boldness * (d / rr))) { react(a, x, y, z, true); this.events.startles++; }
      }
    },
    setEvents() { /* no random events: the mind decides */ },
    step(dt) {
      simT += dt;
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i];
        if ((a.mt += dt) >= 0.5) tickMind(a);
        if (a.mode === 'rest') {
          const G = a.goal, unburying = G.kind === 'bury' && a.digU > 0;
          if (a.restT <= 0 && unburying) unburyStep(a, dt); else { rest(a, dt); a.restT -= dt; }
          const w = G.act === 'rest' ? colony.takeWake(a.spec.id) : null; if (w != null) a.restT = Math.min(a.restT, w);
          if (G.follow != null) { const t = colony.all.get(G.follow); if (!t || Math.hypot(t.x - a.x, t.z - a.z) > 3 * a.spec.len || (a.followT -= dt) <= 0) a.restT = 0; }
          if (a.restT <= 0 && G.act === 'hide' && a.mind.d.security < 0.35 && a.mind.age < 40) a.restT = 1.5;
          if (a.restT <= 0 && !(G.kind === 'bury' && a.digU > 0)) leaveRest(a);
        } else travel(a, dt);
      }
      // two kuhlis never lie in the same spot: bodies in a near-identical pose read as one fish with a ghost (Nathan 2026-11-28). Side by side and parallel, or crossed, is
      // fine in a knot (hitbox.ts `penetration` with pile = true). The mover is pushed out; two resting ones are both eased apart.
      for (let i = 0; i < agents.length; i++) for (let j = i + 1; j < agents.length; j++) {
        const A = agents[i], B = agents[j]; let pen = penetration(capOf(A), capOf(B), true, sepV);
        if (pen <= 0) { // crossed at any angle is fine in a knot, but never with the middles on one spot (an X through one point still reads as one fish with a ghost)
          const dx = A.x - B.x, dz = A.z - B.z, d = Math.hypot(dx, dz), min = 0.13 * Math.min(A.spec.len, B.spec.len); if (d >= min) continue;
          sepV[0] = d > 1e-6 ? dx / d : 1; sepV[1] = 0; sepV[2] = d > 1e-6 ? dz / d : 0; pen = min - d;
        }
        const ma = A.mode === 'go' || A.goal.kind === 'sift', mb = B.mode === 'go' || B.goal.kind === 'sift', wa = ma === mb ? 0.5 : ma ? 1 : 0, wb = 1 - wa, push = (pen * 0.5 + 0.1) * Math.min(1, dt * 8) * 2;
        A.x += sepV[0] * push * wa; A.z += sepV[2] * push * wa; B.x -= sepV[0] * push * wb; B.z -= sepV[2] * push * wb;
      }
      // a moving or sifting kuhli is eased out of other kinds' bodies (the cory, gudgeon and krib sims shove their own movers)
      for (const A of agents) {
        if (A.mode === 'rest' && A.goal.kind !== 'sift') continue;
        const me = capOf(A);
        for (const e of colony.all.values()) {
          if (e.kind === A.ce.kind) continue;
          const pen = penetration(me, colony.cap(e), false, sepV); if (pen <= 0) continue;
          const k = pen * 0.5 + 0.1; A.x += sepV[0] * k; A.z += sepV[2] * k; me.x = A.x; me.z = A.z;
        }
      }
      for (let i = 0; i < agents.length; i++) write(agents[i], i);
    },
    pose: id => { const i = byId.get(id); return i == null ? null : poses[i]; },
    reset(ids) {
      for (const [id, i] of byId) {
        if (ids && !ids.includes(id)) continue;
        const a = agents[i], h = a.spec.home;
        a.x = h.x; a.y = h.y; a.z = h.z; a.yaw = h.yaw; a.pitch = 0; a.roll = 0; a.mode = 'go'; a.digU = 0; a.outU = 0; a.mouth = 0; a.sunk = 0; a.bend = 0; a.wx = 0; a.wz = 0; a.beat = 1; a.whip = 0;
        if (a.goal.place) rel(a.goal.place, id);
        a.goal = pickGoal(a); a.dart = 0; write(a, i);
      }
    },
  };
}
