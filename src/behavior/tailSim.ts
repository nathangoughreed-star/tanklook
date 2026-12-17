// R208 BH-S2: the new brain's body for tail swimmers (panda cory, peacock gudgeon, kribensis): a SwimSim (scene/swimTypes.ts) that moves a
// fish on the movement clock (clock.ts) between places of the affordance map (affordance.ts) and settles it into a rest pose that fits the
// surface (restPose.ts). S4: WHAT it does next comes from the mind (mind.ts: drives, personality, homes, grouping, startle, foraging); this file
// carries each choice out: rest at a place, forage (sift / pick), explore, follow a neighbour, hide, go home, dash up for air.
// Plain numbers, no three.js, runs in node. Used only for species in `PILOTS` and only when `?bh` is on.
import { ACT, type SwimPose, type SwimSim, type SwimmerSpec } from '../scene/swimTypes';
import { stressNow } from './stress';
import { MoveClock, pulseFan } from './clock';
import { levelled, restAngles } from './restPose';
import type { AffordanceMap, Place, PlaceTag } from './affordance';
import type { V3 } from './shapes';
import { penetration, type Cap } from './hitbox';
import { makeGuard, type GuardMap } from './collide';
import { newPecState, pecFeedOn, stepPec, type PecState } from './pecFeed';
import type { Directive } from './displays';
import { POSTURE, GRAB_DIP, GRAB_PITCH, newBite, sampleBite, biteDur, type Bite } from './peckClip';
import { clipFor, newPlayer, stepDisplay, type DispPlayer } from './displayClips';
import { BH_SPECIES, type BhSpecies } from './species';
import { easeSpeed, speedPeak } from './speed';
import { cbendOn } from './params';
/** LO2 ?cbend ESTIMATED parameters (engineering mapping, not a fit): the C reaches 0.5 body lengths of tail offset for a snap of 100 degrees (the bluegill escape in research/behavior/rotation.md turns 104 degrees in two stages of 35 + 18 ms), and straightens with a 0.12 s time constant (the stage-2 recoil is about 18 ms; a 30 Hz frame is 33 ms). */
const C_PEAK = 0.5, C_REF_DEG = 100, C_TAU = 0.12;
import { Colony, Mind, findCover, pickIndex, type Behavior, type ColonyEntry } from './mind';

type RestKind = 'belly' | 'perch' | 'hover';
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
function mulberry(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const angDiff = (a: number, b: number) => ((b - a + 540) % 360) - 180;

interface Goal { p: V3; n: V3; kind: RestKind; face: number | null; place: Place | null; act: Behavior; /** forage action at the spot */ fkind: 'sift' | 'pick' | null; food: number; follow: number | null; rest: [number, number] | null; look: number; /** R250: a traversal waypoint (no hold, no settle) */ sweep?: boolean }
/** R244 debug: every fright (a react that got past the 1.5 s guard) by species and cause, so the sim can say how often a species startles and why. Tests reset it. */
/** R244b debug: fin flicks started by hovering hoverers (all fish together). */
export const flickLog = { n: 0 };
export const frightLog = { tap: {} as Record<string, number>, spread: {} as Record<string, number> };
/** R251 debug: how often a fish near an obstacle reverses its wanted turn (sign flip of the heading error, both sides over 25 degrees) per near-obstacle second. Tests reset it. */
export const jitterLog = { nearT: 0, flips: 0 };
export type BhSwimSim =SwimSim & { mind(id: number): Mind | null; behavior(id: number): string };
interface Agent {
  spec: SwimmerSpec; sp: BhSpecies; rnd: () => number; clock: MoveClock; mind: Mind; ce: ColonyEntry; home: Place | null; /** R248: a female's anchor (the nearest home-kind place, unclaimed) and whether this pick may ignore the home range */ anchor?: Place | null; free?: boolean; dart: number; /** LO2 ?cbend: the startle C-bend (tail offset in body lengths) and its age in seconds */ cb?: number; cbT?: number; mt: number; cover: number; peckT: number; peckP: number; bite: Bite; settle: number; thrust: number; /** R254: smoothed pose.thrust */ thr: number; /** R258: the slow random whole-body C-curve (non-propagating flex): current, target, seconds to the next target, this fish's size of it */ cv: number; cvTgt: number; cvT: number; cvM: number; pkOff: V3; /** LO1: pectoral-feed state (pecFeed.ts) */ pec?: PecState; /** LO1: the drawn feeding offset (pose minus agent position), slew-limited */ pkS: V3; siftYaw: number; dipL: number; lastPitch: number; siftT: number; siftOn: boolean; followT: number; cand: { patch: number; target: ColonyEntry | null; cover: Place | null };
  /** R244b: a hoverer's fin flicks: seconds to the next, progress 0..1 of the current one (-1 = none), kind (0 caudal swish, 1 dorsal, 2 anal, 3 body shimmy), finCalm eased 0..1 */
  fl?: { t: number; p: number; k: number; fc: number };
  /** S5: the encounter script's directive for this fish this frame (displays.ts), forced-speed flag and multiple */
  dir: Directive | null; push: number; boost: number; dirOn?: boolean; ovT?: number; dp: DispPlayer;
  x: number; y: number; z: number; yaw: number; pitch: number; roll: number; speed: number;
  mode: 'go' | 'rest'; goal: Goal; restT: number; rad: number; tall: number; act: number; best: number; stuckT: number; t: number; ph: number; burstT: number; av: V3; bend: number; lastYaw: number; bank: number; side: number; sideT: number; /** R251: low-passed steering direction (x, z) and the head-on sidestep latch */ wv: [number, number] | null; headOn: boolean; fightT: number; lastDiff: number; /** R253: the presented offsets (burst sway, peck dip) the body guard adds to yaw and pitch */ dYaw: number; dPitch: number; bw: number; bd: V3; gt: number; lw: number; sdt: number;
  /** R240: body contact 0..1, the surface normal and belly gap (mm) it rests on, published on the pose */
  contact: number; cN: V3; cGap: number; /** R251-2: how far the collision has had to hold a resting hoverer off its stand point (mm), learned so the settle pull stops fighting it */ so: V3;
}

/** Spots to perch on: the upward-facing patches of rock and wood the map found. */
function perches(map: AffordanceMap): { p: V3; n: V3 }[] {
  return map.food.filter(f => (f.surf === 'rock' || f.surf === 'wood') && f.n[1] > 0.7).map(f => ({ p: f.p, n: f.n }));
}

const smoothS = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** LO1 tuning knobs (tests set pkSlew = Infinity to reproduce the old teleport). */
export const lo1Tune = { pkSlew: 11, collideCap: 2.5, stepGuard: true, collideBLs: 4.9 };
export function makeBehaviorSim(specs: SwimmerSpec[], map: AffordanceMap, seed: number, colony: Colony = new Colony()): BhSwimSim {
  let clockT = 0;
  const env = map.env, perch = perches(map), poses: SwimPose[] = [], agents: Agent[] = [], byId = new Map<number, number>();
  const g: V3 = [0, 0, 0];
  /** release / claim a shared spot; an owned home is never released (it is held for good) nor counted as a user. */
  const rel = (p: Place, fish: number) => { if (p.owner !== fish) map.release(p, fish); }, clm = (p: Place, fish: number) => { if (p.owner !== fish) map.claim(p, fish); };
  const clear = (x: number, y: number, z: number, out: V3): number => {
    const hol = map.hollowAt(x, y, z);
    if (hol && hol.hollow.kind === 'cave') { const m = hol.hollow.mouths[0].dir; out[0] = m[0]; out[1] = m[1]; out[2] = m[2]; return -25; } // inside a cave: out through the mouth (the tail swimmers do not go in)
    const c = env.clearance(x, y, z, out, 60), h = map.hardDist(x, y, z);
    if (h < c) { const n = map.hardNormal(x, y, z); out[0] = n[0]; out[1] = n[1]; out[2] = n[2]; return h; }
    return c;
  };
  const floor = (x: number, z: number) => (env.floorSkin ?? env.floorAt)(x, z); // (R259: the drawn sand, not the smooth ground)
  /** R253: the body's real silhouette (collide.ts) against hardscape, glass and the water line: used by the avoidance look-ahead and the pushout. gd = the direction out. */
  const guard = makeGuard(map as unknown as GuardMap), gd: V3 = [0, 0, 0];
  const bodyClear = (a: Agent, ahead: number, out: V3, slot = -1, thr = 14, tol = 0): number => {
    const cp = Math.cos(a.pitch * D2R), y = a.yaw * D2R;
    return guard.probe(a.spec.kind, a.spec.len, a.x + Math.cos(y) * cp * ahead, a.y + Math.sin(a.pitch * D2R) * ahead, a.z - Math.sin(y) * cp * ahead, a.yaw + a.dYaw, a.pitch + a.dPitch, a.roll + a.bank, a.bend, a.sp.zone !== 'bottom', out, ahead === 0 && a.mode === 'rest' && a.goal.kind !== 'hover', slot < 0 ? -1 : a.spec.id * 8 + slot, thr, tol);
  };
  /** Fish never lie or swim through each other (two gudgeons fused on one rock, Nathan 2026-11-28 / 29): every fish has a body capsule (hitbox.ts: axis along its heading,
   *  half length 0.4 x len, radius rad). A pile (cory) may overlap on purpose, but not in a near-identical pose. */
  const piles = (a: Agent) => a.sp.mind.group.kind === 'pile' || a.sp.mind.group.kind === 'knot';
  const capOf = (a: Agent): Cap => ({ x: a.x, y: a.y, z: a.z, yaw: a.yaw, len: a.spec.len, rad: a.rad });
  /** Heading a fish will have at a spot: its facing there, else the line from where it is. */
  const yawTo = (a: Agent, p: V3, face: number | null) => face ?? Math.atan2(-(p[2] - a.z), p[0] - a.x) * R2D;
  /** A body at spot `p` (a surface point, or the hover point) with the yaw it would have would overlap another fish where it is or is heading. */
  const taken = (a: Agent, p: V3, face: number | null = null, onSurface = true) => colony.blocker(a.spec.id, { x: p[0], y: p[1] + (onSurface ? bellyOff(a) : 0), z: p[2], yaw: yawTo(a, p, face), len: a.spec.len, rad: a.rad }, piles(a)) >= 0;
  /** A moving fish is eased out of any other body it is inside (capsule against capsule, along the line between their nearest points). */
  const sepV: V3 = [0, 0, 0];
  function separate(a: Agent, dt: number) {
    const me = capOf(a);
    for (const e of colony.all.values()) {
      if (e.id === a.spec.id) continue;
      const pen = penetration(me, colony.cap(e), piles(a) && !!e.pile && e.kind === a.ce.kind, sepV);
      if (pen <= 0) continue;
      // R251: eased out at a rate (about a twentieth of a second to clear), not the whole depth in one frame: two fish that follow each other into a near-identical pose were thrown apart and pulled together again every frame (a 10-15 Hz shudder)
      const k = Math.min(pen, 0.3 * a.spec.len) * Math.min(1, dt * 18) + 0.1;
      a.x += sepV[0] * k; a.z += sepV[2] * k; if (a.sp.zone === 'water') a.y += sepV[1] * k * 0.6;
      me.x = a.x; me.z = a.z; me.y = a.y;
    }
  }
  const dist3 = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const mkGoal = (p: V3, n: V3, kind: RestKind, face: number | null, place: Place | null, act: Behavior, extra: Partial<Goal> = {}): Goal => ({ p, n, kind, face, place, act, fkind: null, food: -1, follow: null, rest: null, look: 0, ...extra });
  const faceOf = (tag: string, n: V3) => { const horiz = Math.hypot(n[0], n[2]); return (tag === 'overhang' || tag === 'cave-mouth') && horiz > 0.3 ? Math.atan2(-n[2], n[0]) * R2D : null; };
  /** An owner stays within its home range; a fish with no home may go anywhere. */
  const inRange = (a: Agent, p: V3) => { const h = a.home ?? a.anchor; return !h || a.free || dist3(p, h.p) <= (a.sp.mind.home.range ?? 99) * a.spec.len; };
  /** R250: 0..1 how well height y suits the species' preferred band (mind.depth: pref = share of the water height, pull = how strongly); 1 when it has no preference. */
  const depthFit = (a: Agent, y: number) => { const d = a.sp.mind.depth; if (!d) return 1; const f = y / env.waterTop, o = f < d.pref[0] ? d.pref[0] - f : f > d.pref[1] ? f - d.pref[1] : 0; return (1 - d.pull) + d.pull * Math.exp(-o / 0.12); };
  const restKindOf = (a: Agent, tag: string) => (a.sp.places.find(e => e[0] === tag)?.[2] as RestKind | undefined) ?? (a.sp.zone === 'bottom' ? 'belly' : 'hover');
  /** How many resting same-kind fish lie within r mm of a point (a pile or knot draws more). */
  const restingNear = (a: Agent, p: V3, r: number) => { let n = 0; for (const e of colony.all.values()) if (e.id !== a.spec.id && e.kind === a.ce.kind && e.resting && Math.hypot(e.x - p[0], e.y - p[1], e.z - p[2]) <= r) n++; return n; };

  /** The mind picks WHAT; this turns it into somewhere to go. */
  function pickGoal(a: Agent): Goal {
    const m = a.mind, mm = a.sp.mind, len = a.spec.len, at: V3 = [a.x, a.y, a.z];
    // what is available right now
    a.cand = { patch: -1, target: null, cover: null };
    a.free = (mm.home.roam ?? 0) > 0 && a.rnd() < mm.home.roam!; // R248: now and then a pick may go outside the home range (a move to a new spot)
    let bs = 0;
    for (const f of map.food) {
      // R249: a picker takes sand patches too when `forage.sand` (loose food bits on the bottom) and skips rock / wood patches when `forage.other` is false
      const surfOk = f.kind === 'sift' ? (mm.forage.kind === 'sift' || !!mm.forage.sand) : (mm.forage.kind !== 'sift' && mm.forage.other !== false);
      if (!surfOk || f.amount < 0.3 || f.surf === 'glass' || !inRange(a, f.p) || taken(a, f.p, null) || (f.kind === 'sift' && map.hardDist(f.p[0], f.p[1] + a.rad, f.p[2]) < a.rad * (mm.forage.kind === 'sift' ? 6 : 2))) continue; // a sift patch tight against a rock is skipped: the approach there made fish shuffle
      const d = dist3(f.p, at); if (d < (f.kind === 'sift' && mm.forage.kind !== 'sift' ? 1.2 : 2.5) * len) continue;
      const sc = f.amount / (1 + d / 400) * (0.7 + 0.6 * a.rnd()); if (sc > bs) { bs = sc; a.cand.patch = f.id; }
    }
    if (mm.group.kind === 'pair') a.cand.target = colony.nearest(a.spec.id, true);
    else if (mm.w.follow) { const t = colony.nearest(a.spec.id); if (t && Math.hypot(t.x - a.x, t.y - a.y, t.z - a.z) < 18 * len) a.cand.target = t; }
    a.cand.cover = findCover(map, mm.escape.tags, at, null, 700, a.spec.id, coverFits(a));
    // a goal whose body would overlap another fish's (where it is or is heading) is not taken: ask the mind again, then fall back to a rest spot that fits
    for (let tries = 0; tries < 4; tries++) {
      const b = m.choose({ rest: 1, forage: a.cand.patch >= 0 ? 1 : 0, explore: 1, follow: a.cand.target ? 1 : 0, hide: a.cand.cover ? 1 : 0, home: a.home ? 1 : 0, air: mm.airPerHour ? 1 : 0 });
      const goal = goalFor(a, b);
      if (goal && (b === 'hide' || b === 'air' || b === 'follow' || !goalBlocked(a, goal))) { const h = mm.hold?.[goal.act as 'rest']; if (h && !goal.sweep) goal.rest = h; return goal; } // R248: per-behavior hold times from species.json
      if (goal?.place && goal.place.owner !== a.spec.id) map.release(goal.place, a.spec.id);
    }
    m.cur = 'rest';
    const rg = restGoal(a), rh = mm.hold?.rest; if (rh) rg.rest = rh;
    return rg;
  }
  /** A cover place no other fish's body is in or heading for. */
  const coverFits = (a: Agent) => (q: Place) => !taken(a, q.p, faceOf(q.tag, q.n), restKindOf(a, q.tag) !== 'hover');
  /** Would the body standing at this goal overlap another fish? */
  function goalBlocked(a: Agent, G: Goal): boolean { const st = stand(a, G); return taken(a, st, G.face ?? yawTo(a, G.p, null), false) || !fitsGoal(a, G); }
  /** R253: the whole body (fins, height, width) at a goal's spot, facing the way it will, has no rock, wood or glass inside it (a lie or perch may touch): else the settle pull and the pushout fight over it (an angelfish resting with a branch through it) */
  function fitsGoal(a: Agent, G: Goal): boolean { const st = stand(a, G); return guard.probe(a.spec.kind, a.spec.len, st[0], st[1], st[2], G.face ?? yawTo(a, G.p, null), 0, 0, 0, a.sp.zone !== 'bottom', gd, G.kind !== 'hover') >= (G.kind === 'hover' ? -1 : -(0.06 * a.spec.len + 2)); }
  function goalFor(a: Agent, b: Behavior): Goal | null {
    const len = a.spec.len, bottom = a.sp.zone === 'bottom', mm = a.sp.mind;
    if (b === 'rest') return restGoal(a);
    if (b === 'air') { const y = env.waterTop - a.tall - 6; a.dart = 3; return mkGoal([a.x, y, a.z], [0, 1, 0], 'hover', null, null, 'air', { rest: [0.3, 0.9] }); }
    if (b === 'home' && a.home) { const q = a.home, kind = (mm.home.pose as RestKind) ?? restKindOf(a, q.tag), G = mkGoal([q.p[0], q.p[1], q.p[2]], q.n, kind, faceOf(q.tag, q.n), q, 'home'); if (kind === 'hover') fitHover(a, G); return G; }
    if (b === 'hide' && a.cand.cover) { const q = a.cand.cover; clm(q, a.spec.id); const kind = restKindOf(a, q.tag), G = mkGoal([q.p[0], q.p[1], q.p[2]], q.n, kind, faceOf(q.tag, q.n), q, 'hide', { rest: mm.escape.freeze }); if (kind === 'hover') fitHover(a, G); if (!fitsGoal(a, G)) { rel(q, a.spec.id); return null; } return G; }
    if (b === 'forage' && a.cand.patch >= 0) {
      const f = map.food[a.cand.patch];
      if (mm.forage.kind === 'sift') return mkGoal([f.p[0], f.p[1], f.p[2]], [0, 1, 0], 'belly', null, null, 'forage', { fkind: 'sift', food: f.id, rest: mm.forage.time });
      if (f.kind === 'sift') { const G = mkGoal([f.p[0], f.p[1] + len * 0.42, f.p[2]], [0, 1, 0], 'hover', null, null, 'forage', { fkind: 'pick', food: f.id, rest: mm.forage.time, look: -30 }); fitHover(a, G); return G; } // R249: a few bites at the sand, hovering over it
      const up = f.n[1] > 0.7, perchy = a.sp.places.some(e => e[2] === 'perch'), stand = len * (up ? 0.42 : 0.55);
      // the spot beside the patch must be open water for the whole body: stand a little further out until it is, else give the patch up
      let sm = 1; if (!(up && perchy)) { for (; sm <= 2.6; sm += 0.55) { const x = f.p[0] + f.n[0] * stand * sm, y = f.p[1] + f.n[1] * stand * sm, z = f.p[2] + f.n[2] * stand * sm; if (map.hardDist(x, y, z) > a.rad * 1.6 && clear(x, y, z, g) > a.rad * 1.6) break; } if (sm > 2.6) return null; }
      const G = up && perchy ? mkGoal([f.p[0], f.p[1], f.p[2]], f.n, 'perch', null, null, 'forage', { fkind: 'pick', food: f.id, rest: mm.forage.time })
        : mkGoal([f.p[0] + f.n[0] * stand * sm, f.p[1] + f.n[1] * stand * sm, f.p[2] + f.n[2] * stand * sm], f.n, 'hover', Math.hypot(f.n[0], f.n[2]) > 0.3 ? Math.atan2(f.n[2], -f.n[0]) * R2D : null, null, 'forage', { fkind: 'pick', food: f.id, rest: mm.forage.time, look: up ? -22 : 0 });
      if (G.kind === 'hover') fitHover(a, G);
      return G;
    }
    if (b === 'follow' && a.cand.target) { const t = a.cand.target, G = mkGoal([0, 0, 0], [0, 1, 0], bottom ? 'belly' : 'hover', null, null, 'follow', { follow: t.id, rest: [1.5, 4] }); a.followT = 8 + 14 * a.rnd(); followPoint(a, G); return G; }
    if (b === 'explore') {
      const tags = ['cave-mouth', 'overhang', 'crevice', 'root-mass', 'stem-thicket', 'cave-in'], cands = map.places.filter(q => tags.includes(q.tag) && inRange(a, q.p) && dist3(q.p, [a.x, a.y, a.z]) > 3 * a.rad);
      // R250: a species with a depth band mostly crosses the tank along its length at that height (long gentle sweeps, turning at the ends) instead of visiting places
      const dp = mm.depth;
      if (dp && dp.sweep && a.rnd() < dp.sweep) {
        const Lx = env.max[0], toRight = a.x < Lx / 2 || a.rnd() < 0.1, x = Lx * (toRight ? 0.72 + 0.2 * a.rnd() : 0.08 + 0.2 * a.rnd()), z = Math.min(-a.rad * 2, Math.max(env.min[2] + a.rad * 2, a.z + (a.rnd() - 0.5) * 160));
        for (let t = 0; t < 4; t++) {
          const y = env.waterTop * (dp.pref[0] + (dp.pref[1] - dp.pref[0]) * a.rnd());
          if (y > env.waterTop - a.tall - 6 || clear(x, y, z, g) < a.rad * 2.5) continue;
          let open = true; for (let k = 0; k <= 8 && open; k++) { const u = k / 8; if (map.hardDist(a.x + (x - a.x) * u, a.y + (y - a.y) * u, a.z + (z - a.z) * u) < a.spec.len * 0.8 * (a.sp.mind.avoid ?? 1) / 2) open = false; } // the whole lane must be clear of rock and wood
          if (!open) continue;
          return mkGoal([x, y, z], [0, 1, 0], 'hover', null, null, 'explore', { rest: [0.2, 1.2], sweep: true });
        }
      }
      if (!cands.length) return null;
      const q = cands[pickIndex(cands.map(c => 1 / (1 + dist3(c.p, [a.x, a.y, a.z]) / 400) * depthFit(a, c.p[1]) ** 2), a.rnd)];
      // a spot about a body length from it on our side, looking at it
      let dx = a.x - q.p[0], dz = a.z - q.p[2]; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
      const off = len * 0.9 * ((mm.avoid ?? 1) > 1 ? 1.9 : 1), x = q.p[0] + dx * off, z = q.p[2] + dz * off, y = bottom ? floor(x, z) : Math.max(q.p[1], floor(x, z) + a.rad * 2);
      const G = mkGoal([x, y, z], [0, 1, 0], bottom ? 'belly' : 'hover', Math.atan2(-(q.p[2] - z), q.p[0] - x) * R2D, null, 'explore', { rest: [2.5, 8] });
      if (G.kind === 'hover') fitHover(a, G);
      return G;
    }
    return null;
  }
  /** A frightened fish that cannot reach its cover freezes where it is (flat on the sand, or hanging in the water). */
  const freezeHere = (a: Agent, G: Goal) => mkGoal([a.x, a.sp.zone === 'bottom' ? floor(a.x, a.z) : a.y, a.z], [0, 1, 0], a.sp.zone === 'bottom' ? 'belly' : 'hover', null, null, 'hide', { rest: G.rest });
  /** A spot just behind a neighbour (the one being followed). */
  function followPoint(a: Agent, G: Goal) {
    const t = colony.all.get(G.follow ?? -1); if (!t) return;
    const back = a.spec.len * (1.1 + 0.5 * a.mind.p.boldness) * (1 - 0.25 * stressNow()), // (LO1 for BV1, ?stress: up to 25 % closer behind the leader; stressNow() = 0 with the flag off)
      side = (a.spec.id % 2 ? 1 : -1) * a.spec.len * 0.35;
    const cy = Math.cos(t.yaw * D2R), sy = -Math.sin(t.yaw * D2R); // heading (x, z)
    const x = t.x - cy * back - sy * side, z = t.z - sy * back + cy * side, fl = floor(x, z);
    G.p = [x, a.sp.zone === 'bottom' ? fl : Math.max(t.y, fl + a.rad * 2, a.sp.mind.depth ? env.waterTop * a.sp.mind.depth.pref[0] * a.sp.mind.depth.pull : 0), z];
  }
  /** Where to rest: the old weighted pick of a place, now with the species' weight tilted by the fish's favourite, a pile or knot drawing it to resting neighbours, and an owner's home preferred. */
  function restGoal(a: Agent): Goal {
    const sp = a.sp, mm = sp.mind, soc = 0.3 + a.mind.p.sociability;
    // join a pile or knot: lie against a resting neighbour
    if ((mm.group.kind === 'pile' || mm.group.kind === 'knot') && a.rnd() < Math.min(0.9, mm.group.pull * soc * 0.55)) {
      const mates = [...colony.all.values()].filter(e => e.id !== a.spec.id && e.kind === a.ce.kind && e.resting && Math.hypot(e.x - a.x, e.z - a.z) < 14 * a.spec.len);
      if (mates.length) {
        for (let tr = 0; tr < 5; tr++) { // a few tries at a spot against a resting neighbour that is clear of every body in a near-identical pose
          const t = mates[Math.floor(a.rnd() * mates.length)], ang = a.rnd() * 6.283, off = a.spec.len * (0.32 + 0.2 * a.rnd());
          const x = t.x + Math.cos(ang) * off, z = t.z + Math.sin(ang) * off;
          if (clear(x, floor(x, z) + a.rad * 1.2, z, g) > a.rad * 1.4 && map.hardDist(x, floor(x, z) + a.rad, z) > a.rad && !taken(a, [x, floor(x, z), z], null)) return mkGoal([x, floor(x, z), z], [0, 1, 0], 'belly', null, null, 'rest');
        }
      }
    }
    const ws = sp.places.map((e, i) => e[1] * (i === a.mind.p.fav ? 2.5 : 1)), tot = ws.reduce((s, v) => s + v, 0);
    for (let tries = 0; tries < 6; tries++) {
      let r = a.rnd() * tot, ent = sp.places[0];
      for (let i = 0; i < sp.places.length; i++) { r -= ws[i]; if (r <= 0) { ent = sp.places[i]; break; } }
      const [tag, , kind0] = ent, kind = kind0 as RestKind;
      const far = (p: V3) => Math.hypot(p[0] - a.x, p[1] - a.y, p[2] - a.z) > 3 * a.rad;
      let cands: { p: V3; n: V3; place: Place | null }[];
      // a perch needs headroom for the whole body, fins included: a spot under an overhanging rock put the gudgeon in the notch with its dorsal in the rock above (Nathan 2026-11-28)
      const roof = (q: { p: V3; n: V3 }) => { const need = 2 * a.tall + 14; for (let dy = 6; dy <= need; dy += 6) if (map.hardDist(q.p[0] + q.n[0] * dy, q.p[1] + q.n[1] * dy, q.p[2] + q.n[2] * dy) <= 1) return false; return true; };
      if (tag === 'perch') cands = [...perch.filter(q => q.n[1] > 0.88 && roof(q)).map(q => ({ ...q, place: null as Place | null })), ...map.places.filter(p => p.tag === 'perch' && p.users < p.capacity && roof(p)).map(p => ({ p: p.p, n: p.n, place: p as Place | null }))]; // rock and wood tops, and the leaves of broad-leaved plants
      else cands = map.places.filter(p => p.tag === (tag as PlaceTag) && p.users < p.capacity && (p.owner == null || p.owner === a.spec.id)).map(p => ({ p: p.p, n: p.n, place: p }));
      cands = cands.filter(c => far(c.p) && inRange(a, c.p) && !taken(a, c.p, faceOf(tag, c.n), kind !== 'hover') && (kind !== 'perch' || roof(c)));
      if ((a.sp.mind.avoid ?? 1) > 1) { const ck = a.spec.len * 0.8; const roomy = cands.filter(c => map.hardDist(c.p[0], c.p[1], c.p[2]) >= ck); if (roomy.length) cands = roomy; } // R250: a cautious species rests where its whole body has room
      { const dpm = a.sp.mind.depth; if (dpm && cands.length) { const good = cands.filter(c => depthFit(a, c.p[1]) > 0.6); if (good.length) cands = good; else if (a.rnd() < dpm.pull) break; } } // R250: only spots in the preferred height band, else hang in open water there
      if (!cands.length) continue;
      // nearer spots are likelier (a fish does not cross the tank for a rest); a group draws a rest spot near resting neighbours; an owner prefers its own home
      const w = cands.map(c => 1 / (1 + Math.hypot(c.p[0] - a.x, c.p[1] - a.y, c.p[2] - a.z) / 300) * (1 + mm.group.pull * soc * Math.min(3, restingNear(a, c.p, mm.group.radius * a.spec.len))) * (c.place && c.place === a.home ? 4 : 1) * depthFit(a, c.p[1])), c = cands[pickIndex(w, a.rnd)];
      if (c.place) clm(c.place, a.spec.id);
      const goal = mkGoal([c.p[0], c.p[1], c.p[2]], c.n, kind, faceOf(tag, c.n), c.place, 'rest');
      if (kind === 'hover') fitHover(a, goal);
      return goal;
    }
    // nothing to go to: a spot in open water in its band, or on the floor for a bottom fish
    const x = 60 + a.rnd() * (env.max[0] - 120), z = env.min[2] + 60 + a.rnd() * (-env.min[2] - 120), fl = floor(x, z);
    const bd = a.sp.mind.depth ? a.sp.mind.depth.pref : null, y = a.sp.zone === 'bottom' ? fl : bd ? Math.max(fl + a.rad * 2, env.waterTop * (bd[0] + (bd[1] - bd[0]) * a.rnd())) : fl + (env.waterTop - fl) * (a.spec.band[0] + (a.spec.band[1] - a.spec.band[0]) * a.rnd());
    const og = mkGoal([x, y, z], [0, 1, 0], a.sp.zone === 'bottom' ? 'belly' : 'hover', null, null, 'rest'); if (og.kind === 'hover') fitHover(a, og);
    return og;
  }
  /** A hover spot must be one the whole body can actually hold: centre and both ends clear of rock and wood by the same margins the settling pass keeps, else the settle pull and the
   *  collision push fought over the spot every frame (a fish under an overhang vibrated, Nathan 2026-11-28). Nudges the spot out along the clearance gradient until it fits. */
  function fitHover(a: Agent, G: Goal) {
    const yaw = (G.face ?? a.yaw) * D2R, half = a.spec.len * 0.42, dx = Math.cos(yaw) * half, dz = -Math.sin(yaw) * half;
    for (let it = 0; it < 14; it++) {
      const st = stand(a, G); let worst = 0, gx = 0, gy = 0, gz = 0;
      for (const [k, keep] of [[0, a.rad * 1.2], [1, a.rad], [-1, a.rad]] as [number, number][]) {
        const cl = clear(st[0] + dx * k, st[1], st[2] + dz * k, g);
        if (cl < keep && keep - cl > worst) { worst = keep - cl; gx = g[0]; gy = g[1]; gz = g[2]; }
      }
      if (worst < 0.5) break;
      G.p = [G.p[0] + gx * Math.min(worst, 4), G.p[1] + gy * Math.min(worst, 4), G.p[2] + gz * Math.min(worst, 4)];
    }
    // R253: then the same for the whole silhouette (fins, a tall body): move the spot along the way out until nothing of it is in rock, wood or glass
    const fy = G.face ?? yawTo(a, G.p, null);
    for (let it = 0; it < 16; it++) {
      const st = stand(a, G), w = guard.probe(a.spec.kind, a.spec.len, st[0], st[1], st[2], fy, 0, 0, 0, a.sp.zone !== 'bottom', gd);
      if (w >= 1) return;
      const np: V3 = [G.p[0] + gd[0] * Math.min(1 - w, 5), G.p[1] + gd[1] * Math.min(1 - w, 5), G.p[2] + gd[2] * Math.min(1 - w, 5)];
      if (map.hollowAt(np[0], np[1], np[2])?.hollow.kind === 'cave') return; // not into a cave
      G.p = np;
    }
  }
  /** Height of the body centre over what it lies or perches on: the measured belly depth of the drawn fish (not a guess from its radius, which left fish an inch up). */
  const bellyOff = (a: Agent) => (a.sp.belly ? a.sp.belly * a.spec.len - 0.5 : a.rad * 1.2);
  /** Where the body centre sits for a goal. */
  const stand = (a: Agent, G: Goal): V3 => {
    const off = G.kind === 'belly' || G.kind === 'perch' ? bellyOff(a) : (G.p[1] - floor(G.p[0], G.p[2]) < a.rad * 3 ? a.rad * 1.5 : 0);
    const n: V3 = G.kind === 'hover' || (G.place && G.place.tag !== 'perch') ? [0, 1, 0] : G.n; // a place's own facing is where it looks (a cave mouth: outward), the body rests on what is below it
    return [G.p[0] + n[0] * off, G.p[1] + n[1] * off, G.p[2] + n[2] * off];
  };

  /** R409 S1: a rebuilt sim (a tank edit makes a new map; place ids are positional) gives every owner its remembered home back FIRST, matched by item identity (same item, nearest remembered point), before anyone claims a new one. */
  const kept = new Map<number, Place>();
  for (const spec of specs) {
    const sp = BH_SPECIES[spec.kind ?? ''], m = colony.homeMem.get(spec.id);
    if (!sp || sp.mind.home.kind !== 'owned' || spec.sex === 'f' || !m || m.item == null) continue;
    const tags = sp.mind.home.tags ?? [], c = map.places.filter(q => q.item === m.item && tags.includes(q.tag) && q.owner == null).sort((p, q) => dist3(p.p, m.p) - dist3(q.p, m.p))[0];
    if (c && map.claim(c, spec.id, true)) kept.set(spec.id, c);
  }
  for (const spec of specs) {
    const sp = BH_SPECIES[spec.kind ?? ''];
    if (!sp) continue;
    const rnd = mulberry(seed * 7919 + spec.id * 104729), rad = spec.rad ?? 0.12 * spec.len, h = spec.home;
    const ce: ColonyEntry = { id: spec.id, kind: spec.kind ?? '', sex: spec.sex ?? 'm', x: h.x, y: h.y, z: h.z, yaw: h.yaw, beh: 'rest', resting: false, len: spec.len, rad, pile: sp.mind.group.kind === 'pile' || sp.mind.group.kind === 'knot' };
    const a: Agent = { spec, sp, rnd, clock: new MoveClock(sp.clock, rnd), mind: new Mind(sp.mind, rnd, sp.places.length), ce, home: null, dart: 0, mt: 0, cover: 0, peckT: 1 + 2 * rnd(), peckP: 0, bite: newBite(rnd, spec.len), settle: 0, thrust: 0, thr: 0, cv: 0, cvTgt: 0, cvT: 0, cvM: 0.03 + 0.05 * rnd(), pkS: [0, 0, 0], pkOff: [0, 0, 0], siftYaw: h.yaw, dipL: 0, lastPitch: 0, siftT: 0, siftOn: false, followT: 0, cand: { patch: -1, target: null, cover: null }, dir: null, push: 0, boost: 1, dp: newPlayer(),
      x: h.x, y: h.y, z: h.z, yaw: h.yaw, pitch: 0, roll: 0, speed: 0, mode: 'go', goal: mkGoal([h.x, h.y, h.z], [0, 1, 0], 'hover', null, null, 'rest'), restT: 0, rad, tall: spec.tall ?? rad, act: ACT.swim, best: 1e9, stuckT: 0, t: 0, ph: rnd() * 6.28, burstT: 0, av: [0, 0, 0], bend: 0, lastYaw: h.yaw, bank: 0, side: 1, sideT: 0, wv: null, headOn: false, fightT: 0, lastDiff: 0, dYaw: 0, dPitch: 0, bw: 99, bd: [0, 1, 0], gt: 0, lw: 99, sdt: 0.05, contact: 0, cN: [0, 1, 0], cGap: 0, so: [0, 0, 0] };
    // an owned home: a male claims the nearest free cave mouth or overhang for good
    if (sp.mind.home.kind === 'owned' && spec.sex !== 'f') {
      const tags = sp.mind.home.tags ?? [], c = kept.get(spec.id) ?? map.places.filter(q => tags.includes(q.tag) && (q.owner == null || q.owner === spec.id)).sort((p, q) => dist3(p.p, [h.x, h.y, h.z]) - dist3(q.p, [h.x, h.y, h.z]))[0];
      if (c && (kept.has(spec.id) || map.claim(c, spec.id, true))) { a.home = c; colony.homeMem.set(spec.id, { item: c.item, p: [c.p[0], c.p[1], c.p[2]] }); } else colony.homeMem.delete(spec.id); // R409 S1: remembered by item identity
    }
    if (sp.mind.home.kind === 'owned' && spec.sex === 'f') a.anchor = map.places.filter(q => (sp.mind.home.tags ?? []).includes(q.tag)).sort((p, q) => dist3(p.p, [h.x, h.y, h.z]) - dist3(q.p, [h.x, h.y, h.z]))[0] ?? null; // R248: she stays near the cave too
    colony.set(ce);
    colony.enc.reg(spec.id, { kind: spec.kind ?? '', obeys: true, disp: sp.mind.display, court: sp.mind.court, aggr: a.mind.p.aggression, soc: a.mind.p.sociability,
      busy: () => a.goal.act === 'hide' || a.goal.act === 'air' || a.dart > 0 || a.mind.since < 8, home: () => (a.home ? { p: a.home.p, n: a.home.n } : null), social: () => a.mind.d.social,
      done: o => { a.mind.d.social = 0.05; if (o < 0) a.mind.frighten(0.2); } });
    a.goal = pickGoal(a);
    byId.set(spec.id, agents.length); agents.push(a); poses.push({ x: h.x, y: h.y, z: h.z, yaw: h.yaw, pitch: 0, roll: 0, fan: 0, calm: 1, dig: 0 });
    colony.onStartle(spec.id, (x, y, z, spread) => react(a, x, y, z, spread));
  }


  /** Body-centre height that keeps a bottom fish on the sand: the lowest of centre, snout and tail (pitched nose-down it must not bury the snout). */
  /** R259: the slope of the sand under a lying fish over about a third of its length (the skin has ripples 22 mm across): it tilts to lie along it, centre on the surface, ends not in it */
  const sandNormal = (a: Agent): V3 => { const e = Math.max(6, a.spec.len * 0.3), fx = (floor(a.x + e, a.z) - floor(a.x - e, a.z)) / (2 * e), fz = (floor(a.x, a.z + e) - floor(a.x, a.z - e)) / (2 * e), l = Math.hypot(fx, 1, fz); return [-fx / l, 1 / l, -fz / l]; };
  function groundY(a: Agent): number {
    const half = a.spec.len * 0.45, cp = Math.cos(a.pitch * D2R), hx = Math.cos(a.yaw * D2R) * cp * half, hz = -Math.sin(a.yaw * D2R) * cp * half, sp = Math.sin(a.pitch * D2R) * half;
    const off = bellyOff(a);
    return Math.max(floor(a.x, a.z) + off, floor(a.x + hx, a.z + hz) + off * 0.7 - sp, floor(a.x - hx, a.z - hz) + off * 0.7 + sp); // (R259: the ends are where a body tilted along the sand would be: nose up = +sp)
  }
  /** Keep the WHOLE body out of glass, water line, rock, wood and caves: centre, snout and tail are each pushed clear (a long fish used to poke its nose through). */
  function collide(a: Agent, dist: number, tipKeep = a.rad * 0.9) {
    const half = a.spec.len * 0.42, cp = Math.cos(a.pitch * D2R), dx = Math.cos(a.yaw * D2R) * cp * half, dz = -Math.sin(a.yaw * D2R) * cp * half, dy = Math.sin(a.pitch * D2R) * half;
    let mv1 = 0; const budget = lo1Tune.collideBLs ? lo1Tune.collideBLs * a.sdt * a.spec.len : Infinity, cap1 = Math.min(budget, lo1Tune.collideCap ? Math.max(0.1, 5 * a.sdt) * a.spec.len * lo1Tune.collideCap : Infinity); // LO1 (R327): the first pass pushed up to 12 mm per sample point per frame with no total cap (a cory jumped 0.74 BL in a 0.05 s step, BV1 trace); now capped at 0.25 BL a frame at a 0.02 s step, 0.6 BL at 0.05 s (a tighter cap let two kribensis fuse in test/behaviorHitbox, seeds 4 and 9: this pass also ejects fish from caves and rock)
    for (let pass = 0; pass < 2; pass++) {
      for (const [k, keep] of [[0, dist > 4 * a.rad ? a.rad * 1.6 : 1], [1, tipKeep], [-1, tipKeep]] as [number, number][]) {
        const cl = clear(a.x + dx * k, a.y + dy * k, a.z + dz * k, g);
        if (cl < keep) { const push = Math.min(Math.min(keep - cl, cl < 0 ? 12 : 3) * (pass === 0 ? 0.6 : 0.4), Math.max(0, cap1 - mv1)); mv1 += push; a.x += g[0] * push; a.y += g[1] * push * 0.6; a.z += g[2] * push; }
      }
    }
    // R253: then the whole silhouette (fins, a tall or pitched body, a bend): a few passes, each moves it by a share of the worst overlap (distance-proportional, so it eases out, never snaps)
    { const glassD = Math.min(a.x, env.max[0] - a.x, -a.z, a.z - env.min[2]), keep = a.mode === 'rest' && a.goal.kind !== 'hover' && glassD > 0.5 * a.spec.len + 12 ? -(0.06 * a.spec.len + 1) : 3; /* (near glass the strict margin stays) */ // lying on its surface: a few mm of overlap with the curve under it is contact, not a clip
      const every = Math.max(1, Math.round(0.1 / a.sdt)), skipB = a.gt % every !== 0 && a.bw >= keep + 2; a.gt++; // a fish that was clear last frame is measured every other frame (the answer cannot change by much in 50 ms)
      let moved = skipB ? 99 : 0; const cap = Math.min(0.1 * a.spec.len, Math.max(0, budget - mv1)); // (LO1: pass 1 and this pass share one budget of collideBLs body lengths per second) // no more than a tenth of its length a frame: a deep overlap eases out over a few frames, no lurch
      for (let pass = 0; pass < 6 && moved < cap; pass++) {
        const w = bodyClear(a, 0, gd, 0, keep + 1, 0.6); a.bw = w; a.bd[0] = gd[0]; a.bd[1] = gd[1]; a.bd[2] = gd[2]; if (w >= keep) break;
        const push = Math.min(Math.min(keep - w, w < 0 ? 14 : 3) * (pass === 0 ? 0.8 : 0.6), cap - moved); moved += push;
        const ox = a.x, oy = a.y, oz = a.z;
        a.x += gd[0] * push; a.y += gd[1] * push * (a.sp.zone === 'bottom' ? 0.5 : 1); a.z += gd[2] * push;
        if (map.hollowAt(a.x, a.y, a.z)?.hollow.kind === 'cave') { a.x = ox; a.y = oy; a.z = oz; break; } // never nudged into a cave (the tail swimmers do not go in)
      } }
    if (a.sp.zone === 'bottom') a.y = Math.max(a.y, groundY(a));
    a.x = Math.min(env.max[0] - a.rad, Math.max(a.rad, a.x)); a.z = Math.min(-a.rad, Math.max(env.min[2] + a.rad, a.z)); a.y = Math.min(env.waterTop - a.tall, Math.max(a.rad, a.y));
  }

  function settle(a: Agent, dt: number) {
    const G = a.goal, st = stand(a, G), k = Math.min(1, dt * 5);
    // R251-2: a hover spot that lies inside the collision clearance (a cave mouth, a perch against a branch) was pulled toward every frame and pushed out of by collide() every frame:
    // a 30 Hz buzz of a millimetre or so for as long as it rested. The offset the collision demands is remembered (and very slowly forgotten) and the pull aims at spot + offset.
    // A fish lying or perched on a surface has its own contact closing below, so it keeps the plain spot.
    const hv = G.kind === 'hover', so = a.so, fk = Math.min(1, dt * 0.6);
    so[0] -= so[0] * fk; so[1] -= so[1] * fk; so[2] -= so[2] * fk;
    if (hv) { st[0] += so[0]; st[1] += so[1]; st[2] += so[2]; }
    a.x += (st[0] - a.x) * k; a.y += (st[1] - a.y) * k; a.z += (st[2] - a.z) * k;
    const n: V3 = G.kind === 'belly' ? (G.n[1] > 0.999 && G.p[1] - floor(G.p[0], G.p[2]) < 3 ? sandNormal(a) : G.n) : levelled(G.n, G.kind === 'perch' ? 0.15 : 1);
    if (G.face != null) { const d = angDiff(a.yaw, G.face) * Math.min(1, dt * 3), m = 70 * dt; a.yaw += Math.max(-m, Math.min(m, d)); } // R247: a pivot at rest is pectoral sculling, at most ~70 deg/s (it was up to 270 deg/s: a spin about the centre)
    const ang = restAngles(n, a.yaw), tilt = G.look, kr = Math.min(1, dt * 4);
    a.pitch += (ang.pitch + tilt - a.pitch) * kr; a.roll += (ang.roll - a.roll) * kr;
    a.speed = 0;
    // contact: a perched or lying fish must actually touch what it rests on (the spot was found on the surface, but the body can end up an inch off it):
    // measure the real distance to rock, wood or sand and close the gap
    if (G.kind !== 'hover' && G.place?.tag !== 'perch') { // (a leaf perch is not hard: it holds the fish by its own height)
      const hd = map.hardDist(a.x, a.y, a.z), fd = a.y - floor(a.x, a.z), want = bellyOff(a), kc = Math.min(1, dt * 8);
      if (hd < fd && hd < 47) { const nn = map.hardNormal(a.x, a.y, a.z), e = (want - hd) * kc; a.x += nn[0] * e; a.y += nn[1] * e; a.z += nn[2] * e; }
      else if (fd < 47) a.y += (want - fd) * kc;
    }
    // R240: what the belly rests on: the leaf plane of the patch, the nearest rock / wood piece or the sand; gap = distance of the body centre along the normal minus the belly depth
    if (G.kind === 'hover') a.contact = 0;
    else {
      const want = bellyOff(a); let cn: V3 = [0, 1, 0], gap: number;
      if (G.place?.tag === 'perch') { cn = G.n; gap = (a.x - G.p[0]) * cn[0] + (a.y - G.p[1]) * cn[1] + (a.z - G.p[2]) * cn[2] - want; if (gap < 0) { a.x -= cn[0] * gap * Math.min(1, dt * 10); a.y -= cn[1] * gap * Math.min(1, dt * 10); a.z -= cn[2] * gap * Math.min(1, dt * 10); } }
      else {
        const hd = map.hardDist(a.x, a.y, a.z), fd = a.y - floor(a.x, a.z);
        if (hd < fd && hd < 47) { cn = map.hardNormal(a.x, a.y, a.z); gap = hd - want; }
        else { const fx = (floor(a.x + 10, a.z) - floor(a.x - 10, a.z)) / 20, fz = (floor(a.x, a.z + 10) - floor(a.x, a.z - 10)) / 20, l = Math.hypot(fx, 1, fz); cn = [-fx / l, 1 / l, -fz / l]; gap = fd / l - want; }
      }
      a.cN = cn; a.cGap = gap;
      const near = Math.abs(gap) < 3 && Math.hypot(st[0] - a.x, st[1] - a.y, st[2] - a.z) < 6;
      a.contact = near ? Math.min(1, a.contact + dt / 0.3) : Math.max(0, a.contact - dt * 2);
    }
    if (G.fkind === 'pick' && G.food >= 0) map.graze(G.food, dt, a.sp.mind.forage.eat);
    // resting ON something: the ends of the body lie along the surface (belly depth away), so they must not push the fish up off it (they used to keep a radius clear and held it a millimetre or two up)
    { const px = a.x, py = a.y, pz = a.z; collide(a, 0, G.kind === 'hover' ? a.rad * 0.9 : bellyOff(a) * 0.6);
      if (hv) {
        const cap = 0.3 * a.spec.len, o0 = so[0] + a.x - px, o1 = so[1] + a.y - py, o2 = so[2] + a.z - pz, ol = Math.hypot(o0, o1, o2), f = ol > cap ? cap / ol : 1;
        so[0] = o0 * f; so[1] = o1 * f; so[2] = o2 * f;
        // a spot more than 0.3 body lengths inside something is not one it can hold (picked in the rock, or between two pieces): after a second against that limit, move on
        a.fightT = f < 1 ? a.fightT + dt : Math.max(0, a.fightT - dt);
        if (a.fightT > 1) { a.fightT = 0; so[0] = so[1] = so[2] = 0; a.restT = Math.min(a.restT, 0); }
      } }
  }
  /** Foraging on the bottom (cory): short creeping steps with the snout down in the sand, a pause with the head dipped, a turn now and then, kept within a couple of body lengths of the patch it eats. */
  function sift(a: Agent, dt: number) {
    const G = a.goal, len = a.spec.len, dx = G.p[0] - a.x, dz = G.p[2] - a.z, away = Math.hypot(dx, dz);
    a.siftT -= dt;
    if (a.siftT <= 0) {
      a.siftOn = !a.siftOn; a.siftT = a.siftOn ? 0.3 + 0.5 * a.rnd() : 0.5 + 1.3 * a.rnd();
      if (a.siftOn) a.siftYaw = a.yaw + (a.rnd() - 0.5) * 80;
      if (away > 2.2 * len) a.siftYaw = a.yaw + angDiff(a.yaw, Math.atan2(-dz, dx) * R2D) * 0.8;
    }
    // R247: the new heading is steered toward at a fish's pace while it creeps (it used to snap by up to 40 degrees in one frame, a spin about its centre)
    { const r = a.siftOn ? 110 : 40; a.yaw += Math.max(-r * dt, Math.min(r * dt, angDiff(a.yaw, a.siftYaw))); }
    const v = a.siftOn ? len * 0.45 : 0, cp = Math.cos(a.pitch * D2R);
    a.speed = v; a.x += cp * Math.cos(a.yaw * D2R) * v * dt; a.z += -cp * Math.sin(a.yaw * D2R) * v * dt;
    const wantP = a.siftOn ? a.sp.moveTilt : -30, kr = Math.min(1, dt * 6);
    a.pitch += (wantP - a.pitch) * kr; a.roll += (0 - a.roll) * kr;
    if (a.sp.zone === 'bottom') a.y += (groundY(a) - a.y) * Math.min(1, dt * 12);
    if (G.food >= 0) map.graze(G.food, dt, a.sp.mind.forage.eat);
    separate(a, dt);
    collide(a, 0);
  }
  /** The act code a goal shows (the tap label): foraging, hiding, home, exploring, following, going up for air. */
  const actFor = (G: Goal, moving: boolean): number => {
    if (G.act === 'forage') return G.fkind === 'pick' ? ACT.peck : ACT.forage;
    if (G.act === 'hide') return moving ? ACT.startled : ACT.hidden;
    if (G.act === 'home') return moving ? ACT.swim : ACT.home;
    if (G.act === 'explore') return moving ? ACT.swim : ACT.patrol;
    if (G.act === 'follow') return ACT.shoal;
    if (G.act === 'air') return ACT.gulp;
    return moving ? ACT.swim : G.kind === 'hover' ? ACT.hover : ACT.rest;
  };
  /** A fright: the fish bolts to the nearest cover of its species' escape kind (or away from the source), then freezes there until it feels safe; its neighbours react too. */
  function react(a: Agent, sx: number, sy: number, sz: number, spread: boolean) {
    const mm = a.sp.mind, esc = mm.escape, m = a.mind;
    if (m.since < 1.5) return;
    { const k = a.spec.kind ?? '', L = spread ? frightLog.tap : frightLog.spread; L[k] = (L[k] ?? 0) + 1; } // spread = true: a tap started it; false: a bolting neighbour passed it on
    m.frighten(0.7); m.cur = 'hide'; m.count.hide++; m.age = 0;
    if (a.goal.place) rel(a.goal.place, a.spec.id);
    const at: V3 = [a.x, a.y, a.z], q = findCover(map, esc.tags, at, [sx, sy, sz], 800, a.spec.id, coverFits(a));
    const freeze: [number, number] = [esc.freeze[0] * (1.3 - 0.6 * m.p.boldness), esc.freeze[1] * (1.3 - 0.6 * m.p.boldness)];
    let G: Goal;
    if (q) { clm(q, a.spec.id); const kind = restKindOf(a, q.tag); G = mkGoal([q.p[0], q.p[1], q.p[2]], q.n, kind, faceOf(q.tag, q.n), q, 'hide', { rest: freeze }); if (kind === 'hover') fitHover(a, G); }
    else {
      // no cover near: run away from the source and freeze there (flat on the sand for a bottom fish)
      let dx = a.x - sx, dz = a.z - sz; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
      const x = Math.min(env.max[0] - 60, Math.max(60, a.x + dx * esc.run * a.spec.len)), z = Math.min(-60, Math.max(env.min[2] + 60, a.z + dz * esc.run * a.spec.len)), fl = floor(x, z);
      G = mkGoal([x, a.sp.zone === 'bottom' ? fl : Math.max(fl + a.rad * 2, Math.min(env.waterTop - a.tall, a.y)), z], [0, 1, 0], a.sp.zone === 'bottom' ? 'belly' : 'hover', null, null, 'hide', { rest: freeze });
    }
    a.goal = G; a.wv = null; a.mode = 'go'; a.dart = a.sp.startle.dartT; a.best = 1e9; a.stuckT = 0; a.clock.kick(); a.act = ACT.startled;
    // the run starts at once: a fish that bolts does not wait out a pause
    const snap = angDiff(a.yaw, Math.atan2(-(G.p[2] - a.z), G.p[0] - a.x) * R2D) * 0.6; a.yaw += snap;
    if (cbendOn()) { a.cb = -Math.sign(snap) * Math.min(1, Math.abs(snap) / C_REF_DEG) * C_PEAK; a.cbT = 0; } // LO2 ?cbend: the one-step turn is drawn as a C (the body curls into the turn, then straightens); off = main
    if (spread) colony.spread(a.spec.id, a.x, a.y, a.z, 6 * a.spec.len, esc.spread, a.rnd);
  }
  const COVER_TAGS = ['cave-mouth', 'cave-in', 'overhang', 'crevice', 'root-mass', 'stem-thicket'];
  const coverPlaces = map.places.filter(q => COVER_TAGS.includes(q.tag));
  /** Drives follow what the fish does; every half second. Also fires the air override. */
  function tickMind(a: Agent) {
    const dt = a.mt; a.mt = 0;
    let cover = 0; for (const q of coverPlaces) { const d = Math.hypot(q.p[0] - a.x, q.p[1] - a.y, q.p[2] - a.z); if (d < 300) cover = Math.max(cover, q.cover * (1 - d / 300)); }
    a.mind.tick(dt, a.goal.act, colony.near(a.spec.id, 4 * a.spec.len).length, cover, colony.enc.rivalsNear(a.spec.id));
    colony.enc.consider(a.spec.id);
    // R248: now and then something small spooks a fish (a shadow, a vibration): a short dart to cover and a freeze, not a tank-wide event
    if (a.sp.mind.spookPerMin && a.dart <= 0 && a.mind.since > 40 && a.goal.act !== 'hide' && a.goal.act !== 'display' && a.rnd() < a.sp.mind.spookPerMin * dt / 60) { const th = a.rnd() * 6.283; react(a, a.x + Math.cos(th) * 150, a.y, a.z + Math.sin(th) * 150, false); }
    if (a.mind.needsAir && a.goal.act !== 'air' && a.goal.act !== 'hide' && a.mind.since > 8) {
      if (a.goal.place) rel(a.goal.place, a.spec.id);
      a.mind.cur = 'air'; a.mind.count.air++; a.mind.airReset();
      a.goal = goalFor(a, 'air')!; a.mode = 'go'; a.best = 1e9; a.stuckT = 0; a.clock.kick();
    }
  }
  function leaveRest(a: Agent) {
    const mm = a.sp.mind, G = a.goal;
    if (G.place) rel(G.place, a.spec.id);
    if (G.act === 'rest' && mm.group.leave) colony.leave(a.spec.id, mm.group.radius * a.spec.len, mm.group.leave, a.rnd);
    a.goal = pickGoal(a); a.mode = 'go'; a.act = ACT.swim; a.clock.kick();
  }

  /** An encounter script (displays.ts) is steering this fish: go to its point, or hold the pose where it is. The goal machinery (travel, settle) does the moving. */
  function applyDir(a: Agent, d: Directive) {
    const G = a.goal, bottom = a.sp.zone === 'bottom', id = a.spec.id;
    a.dirOn = true;
    if (d.go) {
      const fl = floor(d.go[0], d.go[2]), y = bottom ? fl : Math.max(fl + a.rad * 2, Math.min(env.waterTop - a.tall - 4, d.go[1])), p: V3 = [Math.min(env.max[0] - 40, Math.max(40, d.go[0])), y, Math.min(-40, Math.max(env.min[2] + 40, d.go[2]))];
      if (G.act !== 'display') { if (G.place) rel(G.place, id); a.goal = mkGoal(p, [0, 1, 0], bottom ? 'belly' : 'hover', d.face ?? null, null, 'display'); a.best = 1e9; a.stuckT = 0; }
      else { G.p = p; G.face = d.face ?? null; }
      a.push = d.speed > 0 ? 1 : 0; a.boost = d.speed || 1;
      const st = stand(a, a.goal);
      if (a.mode === 'rest' && Math.hypot(st[0] - a.x, st[1] - a.y, st[2] - a.z) > Math.max(a.rad * 2.2, 0.45 * a.spec.len)) { a.mode = 'go'; a.clock.kick(); }
      if (a.mode === 'rest') a.restT = 99;
    } else {
      a.push = 0; a.boost = 1;
      if (a.mode === 'go') { a.goal = mkGoal([a.x, bottom ? floor(a.x, a.z) : a.y, a.z], [0, 1, 0], bottom ? 'belly' : 'hover', d.face ?? null, null, 'display'); a.mode = 'rest'; a.speed = 0; a.clock.still(); }
      if (d.face != null) a.goal.face = d.face;
      a.restT = 99;
    }
  }
  function endDir(a: Agent) {
    a.dirOn = false; a.push = 0; a.boost = 1;
    if (a.goal.act === 'display') { a.goal = pickGoal(a); a.mode = 'go'; a.clock.kick(); a.best = 1e9; a.stuckT = 0; }
    else a.restT = Math.min(a.restT, 1 + 2 * a.rnd());
  }

  function travel(a: Agent, dt: number) {
    const G = a.goal;
    if (G.follow != null) { followPoint(a, G); if ((a.followT -= dt) <= 0) { a.goal = pickGoal(a); a.best = 1e9; a.stuckT = 0; return; } }
    if (a.dart > 0) a.dart -= dt;
    const st = stand(a, G), c = a.clock.step(dt), bottom = a.sp.zone === 'bottom' && G.act !== 'air'; // an air dash leaves the floor
    const dx = st[0] - a.x, dy = st[1] - a.y, dz = st[2] - a.z;
    const dist = Math.hypot(dx, dy, dz), arrive = Math.max(a.rad * 1.5, 0.3 * a.spec.len);
    // R251: also arrived when it has stalled within two arrival radii (a spot the collision keeps pushing the nose out of: the fish pressed forward, was pushed back, every frame); settle() eases it the rest of the way
    if (dist < arrive || (dist < arrive * 2.2 && a.stuckT > 0.45)) { a.mode = 'rest'; a.so[0] = a.so[1] = a.so[2] = 0; a.best = 1e9; a.stuckT = 0; a.dart = 0; a.wv = null; const rr = G.rest ?? a.sp.rest; a.restT = rr[0] + (rr[1] - rr[0]) * a.rnd(); a.clock.still(); a.act = actFor(G, false); a.siftT = 0; a.siftOn = false; return; }
    // no progress for a while (a rock between it and the spot, a corner): choose another spot
    if (dist < a.best - 10) { a.best = dist; a.stuckT = 0; } else if ((a.stuckT += dt) > (Math.hypot(a.av[0], a.av[1], a.av[2]) > 0.3 ? 1.2 : 5)) { if (G.act === 'display') { a.stuckT = 0; a.best = 1e9; return; } if (G.place) rel(G.place, a.spec.id); a.goal = G.act === 'hide' ? freezeHere(a, G) : pickGoal(a); a.best = 1e9; a.stuckT = 0; return; }
    // slide along whatever is in the way instead of pressing into it
    let sx = dx, sy = dy, sz = dz;
    // R251: a bottom fish does not steer off the floor it lives on (its floor clearance is its belly height, always 'near', which fed a constant sideways push)
    let cl0 = clear(a.x, bottom ? Math.max(a.y, floor(a.x, a.z) + a.rad * 4.5) : a.y, a.z, g);
    if (bottom) g[1] = 0;
    // look ahead along the heading: a fast fish reaches the wall before a purely local push can turn it, so the avoidance is also fed by what is a little way in front
    const av = dist < 3 * a.spec.len ? 1 : (a.sp.mind.avoid ?? 1), ra = av > 1 ? Math.max(a.rad, a.tall * 0.6) * av : a.rad; // R250: a cautious species (angel) looks further ahead, keeps a wider margin and eases off earlier; `tall` = body height with fins
    { const la = Math.max(ra * 3, a.speed * 0.3 * av), cp0 = Math.cos(a.pitch * D2R), ga: V3 = [0, 0, 0];
      const ax = a.x + Math.cos(a.yaw * D2R) * cp0 * la, ay = a.y + Math.sin(a.pitch * D2R) * la, az = a.z - Math.sin(a.yaw * D2R) * cp0 * la;
      let cla: number;
      if (bottom) { cla = map.hardDist(ax, ay, az); const hn = map.hardNormal(ax, ay, az); ga[0] = hn[0]; ga[1] = 0; ga[2] = hn[2]; } // a bottom fish ignores the floor ahead of it
      else cla = clear(ax, ay, az, ga);
      // R253: and what the whole body (fins, height, width) would meet there and here, not only the centre point: the worse of the two answers steers
      { const bw = (a.gt % Math.max(1, Math.round(0.1 / a.sdt)) !== 0 && a.lw > 30 ? a.lw : (a.lw = bodyClear(a, la, gd, 1, 14, 2.5))) + a.rad; if (bw < cla) { cla = bw; ga[0] = gd[0]; ga[1] = bottom ? 0 : gd[1]; ga[2] = gd[2]; } } // (the current pose's overlap is the pushout's job (collide): feeding it to the steering too made a gudgeon in the rockwork so timid it never reached a perch: 0 of 8 seeds perched, 3-4 of 8 without)
      if (cla < cl0 + 0.5 * la) { g[0] = ga[0]; g[1] = ga[1]; g[2] = ga[2]; cl0 = Math.min(cl0, cla + 0.4 * la); } }
    // the normal is low-passed (the raw one flips at edges and corners, which made fish shudder and lurch near things) and fades in with closeness
    const near = cl0 < ra * 4 && dist > 4 * a.rad ? 1 - Math.max(0, cl0 - ra) / (ra * 3) : 0, kn = Math.min(1, dt * 5);
    for (let k = 0; k < 3; k++) a.av[k] += (g[k] * near - a.av[k]) * (k === 1 ? kn * 0.3 : kn); // (R253: the vertical part is slower: a tall body's fin points swap between 'up' and 'down' as it brushes a branch, which flicked the pitch)
    const aN = Math.hypot(a.av[0], a.av[1], a.av[2]);
    // head-on to a wall (nothing left to slide along): pick one side and keep it for a second or so, so it does not dither left-right against the obstacle
    a.sideT -= dt;
    // R251: engage at 0.3, release at 0.15 (a single threshold toggled the +-50 degree sidestep on and off as the low-passed normal hovered at 0.3)
    if (aN > (a.headOn ? 0.15 : 0.3)) {
      const dl = Math.hypot(sx, sy, sz) || 1, head = -(sx * a.av[0] + sy * a.av[1] + sz * a.av[2]) / (aN * dl);
      a.headOn = head > (a.headOn ? 0.55 : 0.75);
      if (a.headOn) { if (a.sideT <= 0) { a.side = a.rnd() < 0.5 ? -1 : 1; a.sideT = 1.2; } sx += -a.av[2] / aN * a.side * dl * 1.3; sz += a.av[0] / aN * a.side * dl * 1.3; }
    }
    else a.headOn = false;
    if (aN > 0.02) { const into = -(sx * a.av[0] + sy * a.av[1] + sz * a.av[2]) / aN; if (into > 0) { sx += a.av[0] / aN * into * 1.1 * Math.min(1, aN * 1.5); sy += a.av[1] / aN * into * 1.1 * Math.min(1, aN * 1.5); sz += a.av[2] / aN * into * 1.1 * Math.min(1, aN * 1.5); } }
    // R250: a cautious species also bears away from a surface it runs alongside, in proportion to how close it is inside its wider margin
    if (av > 1 && aN > 0.05) { const push = Math.min(1, (ra * 2.5 - cl0) / (ra * 2.5)); if (push > 0) { const dl2 = Math.hypot(sx, sy, sz) || 1, k2 = push * 0.9 * dl2 / aN; sx += a.av[0] * k2; sy += a.av[1] * k2 * 0.5; sz += a.av[2] * k2; } }
    if (bottom) sy = 0;
    // steer: turn mostly during a burst, hardly while gliding
    // R251: the steering vector is low-passed (about 0.12 s) so a frame of noise in the avoidance terms cannot swing the wanted heading by tens of degrees and flip the turn direction
    let want = Math.atan2(-sz, sx) * R2D;
    { const l = Math.hypot(sx, sz) || 1, ux = sx / l, uz = sz / l;
      if (!a.wv) a.wv = [ux, uz]; else { const k = Math.min(1, dt * 8); a.wv[0] += (ux - a.wv[0]) * k; a.wv[1] += (uz - a.wv[1]) * k; }
      if (Math.hypot(a.wv[0], a.wv[1]) < 0.3) a.wv = [ux, uz]; else want = Math.atan2(-a.wv[1], a.wv[0]) * R2D; }
    const rate = a.dart > 0 ? a.sp.turn[0] * a.sp.startle.dartTurn : a.push > 0 ? a.sp.turn[0] * 1.5 : c.phase === 'burst' ? a.sp.turn[0] : a.sp.turn[1];
    if (c.phase === 'pause' && dist > arrive * 3) a.clock.kick();
    const diff = angDiff(a.yaw, want);
    if (near > 0.2) { jitterLog.nearT += dt; if (Math.abs(diff) > 25 && Math.abs(a.lastDiff) > 25 && Math.sign(diff) !== Math.sign(a.lastDiff)) jitterLog.flips++; }
    a.lastDiff = diff;
    // R247 (rotation.md): a fish turns on an arc, not on the spot: the yaw rate is capped by a pivot rate (pectoral sculling, ~50 deg/s) plus what its speed allows at a minimum turn radius of ~0.4 body lengths
    const yr0 = Math.min(rate, 50 + a.speed / (0.4 * a.spec.len) * R2D);
    a.yaw += Math.max(-yr0 * dt, Math.min(yr0 * dt, diff));
    const facing = Math.abs(diff) > 100 ? 0.3 : 1; // facing away: little way on until it has turned
    const closing = aN > 0.05 ? Math.max(0, Math.min(1, (cl0 - ra * 0.7) / (ra * 2.5))) : 1; // ease off when pointing at something close
    // R255 (speed.ts): the peak depends on the activity, distance, size and a per-burst draw; the presented speed is eased; the dart alone reaches the species max
    const v = Math.min(easeSpeed(a, (a.dart > 0 || a.push > 0 ? 1 : c.v) * speedPeak(a, G.act, dist, G.act === 'air'), dt) * facing * (0.2 + 0.8 * closing), dist * 4 + 20);
    a.speed = v;
    // R251: when avoidance cancels most of the horizontal steer, the pitch target is atan2(vertical, ~0) and swung through +-90: scale it by how much horizontal steer is left
    const hor0 = Math.hypot(dx, dz), horK = hor0 > 1 ? Math.min(1, Math.hypot(sx, sz) / (0.7 * hor0)) : 1;
    const wantP = bottom ? (c.phase === 'pause' ? 0 : a.sp.moveTilt) : Math.max(G.act === 'air' ? -70 : -35, Math.min(G.act === 'air' ? 70 : 35, Math.atan2(sy, Math.hypot(sx, sz)) * R2D * (G.act === 'air' ? 1 : horK)));
    a.pitch += (wantP - a.pitch) * Math.min(1, dt * 4); a.roll += (0 - a.roll) * Math.min(1, dt * 4);
    const cp = Math.cos(a.pitch * D2R), step = a.speed * dt, T0: V3 = [a.x, a.y, a.z];
    { // LO1 (R327, cory jumps, root cause): the step is checked BEFORE it is taken. A cory walked its snout through the 2-3 mm coconut shell (the goal was across it); once past the mid-plane the nearest surface is the inner one, collide() pushed it INTO the cave and then threw it out through the mouth, 200 mm in 7 frames (12.5 BL/s, BV1 trace `hot`). A step that would put the snout or centre inside hard material or a cave is shortened (the stall is handled by stuckT / fightT as against any wall).
      let f = 1;
      if (lo1Tune.stepGuard && bottom && step > 0) for (let n = 0; n < 4; n++) {
        const hx = cp * Math.cos(a.yaw * D2R), hz = -cp * Math.sin(a.yaw * D2R), hy = Math.sin(a.pitch * D2R), L = a.spec.len * 0.42;
        const bad = (k: number) => { const x = a.x + hx * step * f + hx * L * k, y = a.y + hy * step * f + hy * L * k, z = a.z + hz * step * f + hz * L * k; return map.hardDist(x, y, z) < 0 || map.hollowAt(x, y, z)?.hollow.kind === 'cave'; };
        if (!bad(0) && !bad(1)) break; f *= 0.5; if (n === 3) f = 0;
      }
      a.x += cp * Math.cos(a.yaw * D2R) * step * f; a.z += -cp * Math.sin(a.yaw * D2R) * step * f; a.y += Math.sin(a.pitch * D2R) * step * f;
    }
    if (bottom) { const dy = (groundY(a) - a.y) * Math.min(1, dt * 12); a.y += dy < 0 ? Math.max(dy, -a.spec.len * 5 * dt) : dy; } // back down from the surface at a fish's pace, not a drop
    const bx = a.x, by = a.y, bz = a.z;
    collide(a, dist, dist < 0.6 * a.spec.len && !(a.dart > 0) ? (G.kind === 'hover' ? a.rad * 0.9 : bellyOff(a) * 0.6) : undefined); // R251: close to its spot, keep the same end clearance settle() keeps, or travel and pushout fight over it
    { // LO1 (R327): collide() never lifts a frame's total movement above the larger of the pace limit and the travel step itself (a travel step of 4.5 BL/s plus a 4.9 BL/s push was 9 BL/s on screen)
      const lim = lo1Tune.collideBLs ? (lo1Tune.collideBLs + 0.05) * dt * a.spec.len : 0, tr = Math.hypot(bx - T0[0], by - T0[1], bz - T0[2]), tot = Math.hypot(a.x - T0[0], a.y - T0[1], a.z - T0[2]);
      const cap2 = Math.max(lim, tr); if (lim > 0 && tot > cap2) { const f = cap2 / tot; a.x = T0[0] + (a.x - T0[0]) * f; a.y = T0[1] + (a.y - T0[1]) * f; a.z = T0[2] + (a.z - T0[2]) * f; } }
    // R251: pressing into something: the step forward is undone by the pushout, frame after frame (a cory shuddered 5 mm back and forth against the rock for seconds). After half a second of it, give the spot up
    { const pushed = Math.hypot(a.x - bx, a.z - bz), fight = step > 0.3 && pushed > 0.5 * step;
      a.fightT = fight ? a.fightT + dt : Math.max(0, a.fightT - 2 * dt);
      if (a.fightT > 0.5) { a.fightT = 0; if (G.place) rel(G.place, a.spec.id); a.goal = G.act === 'hide' || G.act === 'display' ? G : pickGoal(a); a.best = 1e9; a.stuckT = 0; a.wv = null; a.speed = 0; return; } }
    a.act = a.dart > 0 ? ACT.startled : G.act !== 'rest' ? actFor(G, true) : c.phase === 'pause' ? ACT.hover : ACT.swim;
  }

  /** R254: 0..1 how far the fish is squeezing into or through cover right now: inside a cave, in stems / roots (by density), or heading in to a cover place the last body length or so. */
  function squeezeOf(a: Agent): number {
    let s = 0;
    if (map.hollowAt(a.x, a.y, a.z)) s = 1;
    const pm = map.permeableAt(a.x, a.y, a.z); if (pm) s = Math.max(s, 0.6 + 0.4 * Math.min(1, pm.density));
    if (a.mode === 'go' && a.goal.place && COVER_TAGS.includes(a.goal.place.tag)) { const q = a.goal.place, d = Math.hypot(q.p[0] - a.x, q.p[1] - a.y, q.p[2] - a.z); s = Math.max(s, 1 - Math.min(1, d / (1.2 * a.spec.len))); }
    return s;
  }

  function write(a: Agent, i: number, dt = 0) {
    const P = poses[i], c = a.clock.out, dr = a.dir;
    P.x = a.x; P.y = a.y; P.z = a.z;
    // R244: a hovering glider / hoverer trims against drift: tiny slow position corrections in the drawn pose only (under 2 % of its length), not in its state
    if (a.sp.clock.pulse && a.mode === 'rest' && a.goal.kind === 'hover' && a.sp.zone === 'water') { const m = 0.02 * a.spec.len; P.x += m * Math.sin(a.t * 0.9 + a.ph); P.y += m * 0.6 * Math.sin(a.t * 0.7 + 2 * a.ph); P.z += m * Math.sin(a.t * 0.6 + 3 * a.ph); }
    a.yaw = ((a.yaw + 540) % 360) - 180;
    // a burst is the whole body swinging side to side (Nathan 2026-11-28: big powerful tail bursts when a large fish accelerates): the tail beats harder
    // (calm above 1 = a wriggle) and the body yaws about its centre with each stroke, more for a bigger fish and most at the start of the burst
    const big = Math.min(1.6, Math.max(0.5, a.spec.len / 80)), bursting = a.mode === 'go' && (c.phase === 'burst' || a.dart > 0);
    a.burstT = bursting ? a.burstT + dt : 0;
    // R247: how hard it is really swimming, from its speed (continuous): 0 at 1.2 body lengths/s or less (an angelfish's gentle glide), 1 at about 4.7 and for a dart
    const spBL = a.speed / a.spec.len, strong = a.dart > 0 ? 1 : Math.max(0, Math.min(1, (spBL - 1.2) / 3.5));
    const kick = bursting ? Math.max(0, 1 - a.burstT / 0.6) * strong : 0, hz = 3.4 / Math.sqrt(big), sway = bursting ? (0.8 + 2.2 * kick) * strong * Math.min(big, 1.2) * Math.sin(6.2832 * hz * a.burstT + 3.14) * Math.min(1, a.burstT * 12) : 0;
    P.yaw = a.yaw + sway; a.dYaw = sway; // R247: head recoil only, 3 degrees at most and out of phase with the tail (it was 4-13 degrees x size: the whole body yawing to swim, Nathan 2026-12-01)
    // R247: how much of the body drives the swim is continuous in speed: gliding / cruising = tail only (the existing tail beat), fast = the aft half to most of the body, burst or dart = the whole body wriggles like a snake.
    // `und` is the shader's whole-body travelling wave (swim.ts swimRig, head to tail); its strength is the thrust here.
    // R256 (Nathan 2026-12-01: "bodies are still way too stiff"): the drawn wave was 0.01-0.03 BL at the tail tip (real fish: ~0.1 BL cruising, 0.2-0.25 in a burst), because calm (the shader's tail-beat gain)
    // was 0.06 in a clock glide and 0.3-1 otherwise on a base amplitude of 0.055 BL. One continuous effort from speed now drives all four handles (measure: src/behavior/bodyFlex.ts): flex = 0..1 over 0..3.5 BL/s
    // (1 for a dart); sm = ramps in over the first 0.3 BL/s so a fish standing still keeps its body still.
    const flexX = a.dart > 0 ? 1 : Math.min(1, spBL / 3.5), sm = a.mode === 'go' ? Math.min(1, Math.max(0, (spBL - 0.05) / 0.25)) : 0;
    if (dt > 0) { const tgt = a.dart > 0 ? (0.55 + 0.35 * kick) * smoothS(2.4, 3.4, spBL) : sm * 0.55 * smoothS(3, 4.6, spBL); a.thrust += (tgt - a.thrust) * Math.min(1, dt * 8); }
    P.und = a.thrust; // R258 (Nathan: "too snakelike"): the whole-body travelling wave is for bursts and darts only (above ~3 BL/s); gliding and cruising are tail-led with the body kept straight along the heading
    // R254: pose.thrust (shader uThrust) 0..1, smoothed: slow swimming 0.15 (the aft body beats), fast 0.7, burst / dart 1
    if (dt > 0) { const tt = a.mode !== 'go' ? 0 : a.dart > 0 ? 1 : Math.max(0.1 * sm + 0.6 * flexX * flexX, 0.9 * kick); a.thr += (tt - a.thr) * Math.min(1, dt * 8); }
    P.thrust = a.thr;
    if (a.sp.finAmp != null || a.sp.pelvicAmp != null) { const Q = P as unknown as { finAmp?: number; pelvicAmp?: number }; if (a.sp.finAmp != null) Q.finAmp = a.sp.finAmp; if (a.sp.pelvicAmp != null) Q.pelvicAmp = a.sp.pelvicAmp; } // R257: per-species fin scales (angel 0.75 / 0.5)
    P.beat = a.mode === 'go' ? 0.7 + 0.8 * flexX : 1; // tail-beat rate rises with speed (Strouhal ~0.3: beat rate proportional to speed at a fixed amplitude)
    // R254 (FN2: pose.dorsalFold is an ABSOLUTE override, 0 erect .. 1 folded; ABSENT = the renderer's per-species rest default, so a calm cichlid stays folded and a calm angel / betta erect).
    // Set only when the activity overrides it: erect (0) in a display / threat and in a startle freeze with no cover; folded (1) in a dart, hiding at a cover place, and squeezing into / through a cave, stems or roots
    // (ramped with the squeeze); never partly folded for ordinary swimming (FA1). An angelfish (glider) folds only in a startle dart or hiding. The renderer eases it (fold 0.25 s, erect 0.4 s).
    {
      const G = a.goal, hid = G.act === 'hide', glider = a.sp.gait === 'glider', sq = glider ? 0 : squeezeOf(a);
      let df: number | undefined;
      if (dr && dr.disp > 0) df = 0;
      else if (a.dart > 0) df = 1;
      else if (hid && a.mode === 'rest') df = G.place ? 1 : 0;
      else if (sq > 0.05) df = sq;
      // FA1 (R266, Nathan 2026-12-02: fins look folded down versus the approved cards): getting about, hovering, swimming fast and hiding in the open keep the fins as drawn (absent = the card pose); only the explicit cases above fold
      P.dorsalFold = df;
    }
    // body bend: into a turn (head leads, tail follows on the inside of the arc, from the yaw rate), a stroke-by-stroke S during a burst, and a lazy
    // sway while hovering; smoothed so it flows. Larger fish bend less in proportion.
    if (dt > 0) {
      const yr = angDiff(a.lastYaw, a.yaw) / dt; a.lastYaw = a.yaw;
      const turn = -Math.sign(yr) * Math.min(1, Math.abs(yr) / 90) * (a.mode === 'go' ? 0.32 : 0.1), stroke = bursting ? 0.07 * big * strong * Math.sin(6.2832 * hz * a.burstT + 1.2) : 0;
      const idle = a.sp.zone === 'water' && (a.mode === 'rest' || c.phase === 'pause') ? 0.025 * Math.sin(a.t * 1.3 + a.ph) : 0;
      let cbv = 0; if (a.cb) { cbv = a.cb * Math.exp(-(a.cbT ?? 0) / C_TAU); a.cbT = (a.cbT ?? 0) + dt; if (Math.abs(cbv) < 0.005) a.cb = 0; } // LO2 ?cbend (a.cb stays 0 with the flag off)
      a.bend += (turn + stroke + idle + cbv - a.bend) * Math.min(1, dt * (cbv !== 0 ? 40 : 9));
      a.bank += ((a.sp.zone === 'water' && a.mode === 'go' ? -Math.max(-1, Math.min(1, yr / 260)) * 14 : 0) - a.bank) * Math.min(1, dt * 6); // the top leans into the turn
    }
    // R247: a feeding bout (peckClip.ts): the fish SETTLES head-down on the patch (front body flexed down, a few degrees nose-down) and holds that posture; then repeated bites: lunge in, grab, back off an inch or so,
    // pause, again, facing the target throughout (a few degrees of approach wander) and biting a slightly different spot each time. No tilt up and down between bites, no rigid rotation about the centre.
    const feeding = a.mode === 'rest' && a.goal.fkind === 'pick';
    if (dt > 0) a.settle += ((feeding ? 1 : 0) - a.settle) * Math.min(1, dt * 2.5);
    let bLunge = 0, bGrab = 0, bMouth = 0;
    if (dt > 0 && feeding) {
      a.peckT -= dt;
      if (a.peckT <= 0 && a.peckP <= 0 && a.settle > 0.8) { a.peckP = 1e-4; a.bite = newBite(a.rnd, a.spec.len); }
      if (a.peckP > 0) { a.peckP += dt; if (a.peckP >= biteDur(a.bite)) { a.peckP = 0; a.peckT = a.bite.pause; } }
    } else if (!feeding) a.peckP = 0;
    if (a.peckP > 0) { const o = sampleBite(a.peckP, a.bite); bLunge = o.lunge; bGrab = o.grab; bMouth = o.mouth; }
    const pitchTot = a.pitch + a.settle * (POSTURE.pitch + GRAB_PITCH * bGrab), dipTot = a.settle * (POSTURE.dip + GRAB_DIP * bGrab) + a.dipL, yawB = a.settle > 0.001 ? a.yaw + a.bite.yaw * (0.4 + 0.6 * bLunge) * a.settle : a.yaw;
    if (a.settle > 0.001) {
      // where the body must be for the SNOUT TIP to be on the surface point (zero gap): the snout is half a body length ahead, lowered by the nose-down pitch and the head dip (the shader dips the head by dip x length)
      const L = a.spec.len, th = pitchTot * D2R, cy = Math.cos(yawB * D2R), sy = Math.sin(yawB * D2R), h = 0.5 * L * Math.cos(th), v = 0.5 * L * Math.sin(th) - dipTot * L, G = a.goal;
      let cx = a.x, cyy = a.y, cz = a.z; // the body centre at the grab
      if (G.kind !== 'perch') {
        const n = G.n, lx = sy, lz = cy, lt = a.bite.side * L, dn = lx * n[0] + lz * n[2]; // bite point drifts along the surface
        const tx = G.p[0] + n[0] * 0.5 + (lx - n[0] * dn) * lt, ty = G.p[1] + n[1] * 0.5 + (-n[1] * dn) * lt, tz = G.p[2] + n[2] * 0.5 + (lz - n[2] * dn) * lt;
        cx = tx - cy * h; cyy = ty - v; cz = tz + sy * h;
        const dx = cx - a.x, dy = cyy - a.y, dz = cz - a.z, dl = Math.hypot(dx, dy, dz), mx = 0.9 * L; if (dl > mx) { cx = a.x + dx / dl * mx; cyy = a.y + dy / dl * mx; cz = a.z + dz / dl * mx; }
      }
      let px = cx - a.bite.back * (1 - bLunge) * cy, py = cyy, pz = cz + a.bite.back * (1 - bLunge) * sy;
      // the dipped front body and the fins must not enter rock, wood or the sand: test points along the body (not the snout, which is meant to touch) and push the pose out
      let ox = 0, oy = 0, oz = 0;
      for (const fr of [0.3, 0, -0.3]) {
        const drop = dipTot * L * Math.pow(Math.max(1 - (0.5 - fr), 0), 2.2), qx = px + cy * fr * L * Math.cos(th), qy = py + fr * L * Math.sin(th) - drop, qz = pz - sy * fr * L * Math.cos(th), r = a.rad * 0.9;
        const hd = map.hardDist(qx, qy, qz), fd = qy - floor(qx, qz);
        if (hd < r && hd <= fd) { const nn = map.hardNormal(qx, qy, qz); ox += nn[0] * (r - hd); oy += nn[1] * (r - hd); oz += nn[2] * (r - hd); }
        else if (fd < r) oy += r - fd;
      }
      const kk = Math.min(1, dt * 14); a.pkOff[0] += (ox - a.pkOff[0]) * kk; a.pkOff[1] += (oy - a.pkOff[1]) * kk; a.pkOff[2] += (oz - a.pkOff[2]) * kk;
      px += a.pkOff[0]; py += a.pkOff[1]; pz += a.pkOff[2];
      // LO1 (R327, loco-findings part 1): when the goal moves to a new patch while settle is still near 1 the drawn pose used to jump to the new bite point in ONE frame (up to 1.2 BL, act peck -> swim -> peck);
      // the offset now moves at most 11 body lengths a second (0.22 BL a 0.02 s step; a bite strike is about 3-5 BL/s), so a patch change is a quick slide instead of a teleport.
      let fx = (px - a.x) * a.settle, fy = (py - a.y) * a.settle, fz = (pz - a.z) * a.settle;
      if (dt > 0) { const sx = fx - a.pkS[0], sy2 = fy - a.pkS[1], sz = fz - a.pkS[2], sl = Math.hypot(sx, sy2, sz), mxs = lo1Tune.pkSlew * a.spec.len * dt; if (sl > mxs) { const q = mxs / sl; fx = a.pkS[0] + sx * q; fy = a.pkS[1] + sy2 * q; fz = a.pkS[2] + sz * q; } }
      a.pkS[0] = fx; a.pkS[1] = fy; a.pkS[2] = fz;
      P.x += fx; P.y += fy; P.z += fz;
      P.yaw += (yawB - a.yaw);
    } else { a.pkOff[0] = a.pkOff[1] = a.pkOff[2] = 0; a.pkS[0] = a.pkS[1] = a.pkS[2] = 0; }
    // pitch changes are led by the head (rotation.md): the body's own pitch is eased, and the head flexes ahead of it in proportion to the pitch rate
    if (dt > 0) { const pr = (a.pitch - a.lastPitch) / dt; a.lastPitch = a.pitch; a.dipL += (Math.max(-0.07, Math.min(0.07, -pr * 0.0016)) - a.dipL) * Math.min(1, dt * 5); }
    // R258: non-propagating flex: a slow, small, random whole-body C-curve per fish that eases in and out every 3-8 s (it does not travel along the body, the path stays straight)
    if (dt > 0) { if ((a.cvT -= dt) <= 0) { a.cvT = 3 + 5 * a.rnd(); a.cvTgt = (a.rnd() < 0.5 ? -1 : 1) * a.cvM * (0.4 + 0.6 * a.rnd()); } a.cv += (a.cvTgt * (1 - 0.8 * flexX) - a.cv) * Math.min(1, dt * 0.7); }
    P.curl = a.sp.zone === 'bottom' && a.mode === 'rest' ? 0 : a.cv;
    P.bend = a.sp.zone === 'bottom' && a.mode === 'rest' ? 0 : a.bend; a.dPitch = pitchTot - a.pitch; P.x = Math.min(env.max[0] - a.rad, Math.max(a.rad, P.x)); P.z = Math.min(-a.rad, Math.max(env.min[2] + a.rad, P.z)); /* the drawn pose (feeding offsets included) stays inside the glass */ P.pitch = pitchTot; P.dip = dipTot; P.roll = a.roll + a.bank;
    // a hovering fish never holds dead still: small irregular tail wafts (calm 0.05-0.2, the dorsal and anal fins ripple with 1 - calm) and pectorals that
    // pulse unevenly, as it trims itself against drift; a fish lying on the bottom stays fully still
    a.t += dt;
    const hov = a.sp.zone === 'water' && (a.mode === 'rest' || c.phase === 'pause'), mu = 0.5 + 0.5 * Math.sin(a.t * 2.3 + a.ph) * Math.sin(a.t * 0.8 + 2 * a.ph);
    P.calm = hov ? 0.05 + 0.15 * mu + (a.sp.gait === 'glider' ? 0.2 : 0) : // R257: a glider's dorsal / anal ripple (1 - calm) is about a quarter smaller
      a.mode === 'rest' ? 0 : sm * (1.3 + 0.8 * flexX + 0.5 * flexX * flexX * flexX + 0.4 * big * kick * strong) * (c.phase === 'glide' ? 0.8 : 1); // R256: tail-beat gain (see above)
    P.fan = a.mode === 'rest' ? (a.sp.zone === 'water' ? a.sp.clock.pulse ? pulseFan(a.t, a.ph, a.sp.clock.pulse) : 0.45 + 0.4 * (0.5 + 0.5 * Math.sin(a.t * 3.1 + a.ph * 1.7)) * (0.6 + 0.4 * mu) : 0) : c.fan; P.dig = 0; P.breath = bMouth;
    // R247: pectoral fanning amplitude by gait (the timing stays): a glider (angelfish) was too busy, a hoverer a little; the others unchanged. A display's fan (below) is not scaled. The angel's further -25% (R257) is NOT applied here: it is species.json finAmp 0.75, applied once by the renderer (BH3 2026-12-02, was double counted).
    P.fan = (P.fan ?? 0) * (a.sp.gait === 'glider' ? 0.35 : a.sp.gait === 'hoverer' ? 0.6 : 1);
    if (a.dart > 0) P.fan = 0;
    // a displaying fish: fins up and out (paired fins fanned, hovering fish sculling), a quivering one shakes and arches, and the display flag is set for the art
    P.disp = dr ? dr.disp : 0;
    // the display poses are authored clips (displayClips.ts, on the shared clip player): fins snap up, hold, release slowly; the quiver is bursts of shakes on an arch
    const dc = stepDisplay(a.dp, dt, dr ? clipFor(dr.disp) : null, a.spec.len);
    P.contact = a.mode === 'rest' ? a.contact : Math.max(0, a.contact - dt * 6); if (a.mode !== 'rest') a.contact = P.contact; P.contactN = a.cN; P.contactBelow = a.cGap;
    if (dc) { P.flare = dc.flare; P.fan = Math.max(P.fan ?? 0, dc.fan); if (a.mode === 'rest' && dc.flare > 0.05) P.calm = 0.08 + 0.1 * mu; if (dc.bend != null) P.bend = dc.bend; } else P.flare = 0;
    // R262: a fish resting ON the bottom or a perch just sits (no hover scull): rest flag set while its belly is down and it is not displaying / moving, fan ~0, tail still; the mouth / gill breathing stays
    P.rest = a.mode === 'rest' && a.goal.kind !== 'hover' && a.contact > 0.9 && !dr && a.dart <= 0 && !(dc && dc.flare > 0.05) ? 1 : 0;
    if (P.rest) { P.fan = Math.min(P.fan ?? 0, 0.05); P.calm = 0; }
    // R244b: a hoverer (betta) HOLDS STATION: tail and body still, only the pectoral pulses (above), and every 8-25 s one short stereotyped flick (0.3-0.6 s): a caudal swish, a dorsal or anal
    // snap, or a small body shimmy. pose.finCalm 1 = the fins held relaxed (FN1 reads it), eased to 0 while swimming and during a flick. No flicks in a display, a dart or while travelling.
    if (a.sp.gait === 'hoverer') {
      const L = a.fl ??= { t: 8 + 17 * a.rnd(), p: -1, k: 0, fc: 0 }, still = hov && a.dart <= 0 && !dr && a.speed < 0.25 * a.spec.len, quiet = still || (a.dart <= 0 && !dr && a.speed < 0.15 * a.spec.len); // (a clock glide that has slowed to a drift is as still as a pause: the flick timer keeps to `still`)
      if (dt > 0) {
        if (!still) L.p = -1;
        else if (L.p >= 0) { L.p += dt / (0.3 + 0.1 * L.k); if (L.p >= 1) { L.p = -1; L.t = 8 + 17 * a.rnd(); } }
        else if ((L.t -= dt) <= 0) { L.p = 0; L.k = Math.floor(a.rnd() * 4); flickLog.n++; }
      }
      const env = L.p >= 0 ? Math.sin(Math.PI * L.p) ** 2 : 0;
      if ((hov || quiet) && !dr) { P.calm = 0; a.bend *= 0; P.bend = 0; } // tail and body still: no idle wafting
      if (env > 0) {
        if (L.k === 0) P.calm = 1.1 * env;                          // caudal swish
        else if (L.k === 1 || L.k === 2) P.flare = Math.max(P.flare ?? 0, 0.8 * env); // dorsal / anal snap up and out
        else P.bend = 0.05 * env * Math.sin(6.2832 * 9 * L.p * (0.3 + 0.1 * L.k));    // body shimmy
      }
      if (dt > 0) L.fc += ((quiet && env === 0 ? 1 : 0) - L.fc) * Math.min(1, dt * (quiet && env === 0 ? 2 : 10));
      P.finCalm = L.fc;
    }
    if (dr) a.act = dr.act === 'chase' ? ACT.chase : dr.act === 'flee' ? ACT.flee : dr.act === 'pair' ? ACT.pair : ACT.home;
    if (pecFeedOn()) { const pf = stepPec(a.pec ??= newPecState(), P.x, P.y, P.z, P.yaw, a.spec.len, a.sdt); P.pecBrake = pf.pecBrake; P.pecTurn = pf.pecTurn; P.pecRev = pf.pecRev; } // LO1 for AX1 (`?finart=1`): pectoral braking / turn / reverse inputs; off = no field written
    const e = a.ce; e.x = a.x; e.y = a.y; e.z = a.z; e.yaw = a.yaw; e.beh = a.goal.act; e.resting = a.mode === 'rest' && a.goal.act !== 'forage' && !a.dir;
    if (a.mode === 'go' && a.goal.follow == null) { const st = stand(a, a.goal); e.goal = { x: st[0], y: st[1], z: st[2], yaw: yawTo(a, a.goal.p, a.goal.face) }; } else e.goal = undefined;
  }
  agents.forEach((a, i) => write(a, i));
  // dev only (scripts/g-krib-shots.mjs): end a fish's current rest now, so a review shot can catch it in a chosen behavior (`__bhTail.wake(id)`)
  if (typeof window !== 'undefined') (window as unknown as { __bhTail?: unknown }).__bhTail = { wake(id: number) { const i = byId.get(id); if (i != null) { agents[i].restT = 0; agents[i].dart = 0; } } };

  return {
    act: id => { const i = byId.get(id); return i == null ? -1 : agents[i].act; },
    actTarget: () => -1,
    events: { chases: 0, guards: 0, startles: 0 },
    mind: id => { const i = byId.get(id); return i == null ? null : agents[i].mind; },
    behavior: id => { const i = byId.get(id); return i == null ? '' : agents[i].goal.act + (agents[i].mode === 'go' ? '>' : ''); },
    startle(x, y, z, r = 380) {
      for (const a of agents) {
        const d = Math.hypot(a.x - x, a.y - y, a.z - z), st = a.sp.startle, rr = r * st.radius; // R244: the gait sets how much of the tap radius reaches this animal
        if (d <= rr && a.rnd() < st.chance * (1 - 0.6 * a.mind.p.boldness * (d / rr))) { react(a, x, y, z, true); this.events.startles++; }
      }
    },
    setEvents() { /* no random events: the mind decides */ },
    step(dt) {
      clockT += dt; colony.enc.advance(clockT);
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i];
        a.sdt = dt;
        if ((a.mt += dt) >= 0.5) tickMind(a);
        a.dir = colony.enc.directive(a.spec.id);
        if (a.dir) {
          applyDir(a, a.dir);
          if (a.mode === 'rest') { settle(a, dt); separate(a, dt); } else { travel(a, dt); separate(a, dt); }
          write(a, i, dt); continue;
        }
        if (a.dirOn) endDir(a);
        if (a.mode === 'rest') {
          const G = a.goal;
          if (G.fkind === 'sift') sift(a, dt); else { settle(a, dt); if (G.act !== 'rest' && G.act !== 'hide') separate(a, dt); }
          a.restT -= dt;
          // two fish found resting in each other (spots that fit when chosen, a neighbour that settled later): the higher id moves on after a moment
          { const me = capOf(a); let hit = false; for (const e of colony.all.values()) if (e.id < a.spec.id && penetration(me, colony.cap(e), piles(a) && !!e.pile && e.kind === a.ce.kind) > 1) { hit = true; break; } a.ovT = hit ? (a.ovT ?? 0) + dt : 0; if ((a.ovT ?? 0) > 1.2 && G.act !== 'hide') a.restT = 0; }
          const w = G.act === 'rest' ? colony.takeWake(a.spec.id) : null; if (w != null) a.restT = Math.min(a.restT, w);
          if (G.follow != null) { const t = colony.all.get(G.follow); if (!t || Math.hypot(t.x - a.x, t.z - a.z) > 3 * a.spec.len || (a.followT -= dt) <= 0) a.restT = 0; }
          if (a.restT <= 0 && G.act === 'hide' && a.mind.d.security < 0.35 && a.mind.age < 40) a.restT = 1.5; // frozen until it feels safe again
          if (a.restT <= 0) leaveRest(a);
        } else { travel(a, dt); separate(a, dt); }
        write(a, i, dt);
      }
    },
    pose: id => { const i = byId.get(id); return i == null ? null : poses[i]; },
    reset(ids) {
      for (const [id, i] of byId) {
        if (ids && !ids.includes(id)) continue;
        const a = agents[i], h = a.spec.home;
        a.x = h.x; a.y = h.y; a.z = h.z; a.yaw = h.yaw; a.pitch = 0; a.roll = 0; a.mode = 'go';
        if (a.goal.place) rel(a.goal.place, id);
        a.goal = pickGoal(a); a.dart = 0; write(a, i);
      }
    },
  };
}
