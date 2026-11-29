// R208 BH-S3: the whole-body undulator (kuhli loach) on the affordance map. A SwimSim like tailSim.ts, but the body is an eel's:
//   moving  : a wave runs down the WHOLE spine at every speed (shader uUnd), the belly stays on the substrate
//   sifting : head down at the sand (uDip), the body in a U or S curl that changes side now and then, creeping on, mouth working
//   resting : lying curved (U and S shapes, never straight; uCurl / uSS), fully still, or buried head-out in the sand, or threaded through a root mass
// It passes through root masses (the swim field and the other sims treat their limbs as solid) and may lie inside caves and crevices.
// Nathan 2026-11-28: "firmly planted on the substrate, not hovering ... more noodle-y ... very often curved in U and S shapes with their head going at the substrate
// sifting for food". Plain numbers, no three.js, runs in node.
import { ACT, type SwimPose, type SwimSim, type SwimmerSpec } from '../scene/swimTypes';
import { MoveClock } from './clock';
import { BURY, UNBURY, sampleKeys, type Clip } from './clip';
import { restAngles } from './restPose';
import type { AffordanceMap, Place, PlaceTag } from './affordance';
import type { V3 } from './shapes';
import { BH_SPECIES, type BhSpecies } from './species';

const D2R = Math.PI / 180, R2D = 180 / Math.PI;
function mulberry(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const angDiff = (a: number, b: number) => ((b - a + 540) % 360) - 180;
const lerp = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, k);

type Kind = 'sift' | 'bury' | 'root' | 'lie';
interface Goal { p: V3; kind: Kind; place: Place | null }
interface Agent {
  spec: SwimmerSpec; sp: BhSpecies; rnd: () => number; clock: MoveClock;
  x: number; y: number; z: number; yaw: number; pitch: number; roll: number;
  mode: 'go' | 'rest'; goal: Goal; restT: number; rad: number; act: number; best: number; stuckT: number; t: number; ph: number;
  und: number; curl: number; ss: number; dip: number; curlT: number; ssT: number; flipT: number; side: number; nextBury: number; digU: number; outU: number; mouth: number; sunk: number; hold?: number; holdOut?: number;
}

export function makeUndulatorSim(specs: SwimmerSpec[], map: AffordanceMap, seed: number): SwimSim {
  let simT = 0;
  const env = map.env, poses: SwimPose[] = [], agents: Agent[] = [], byId = new Map<number, number>(), skip = map.rootItems, g: V3 = [0, 0, 0];
  const floor = (x: number, z: number) => env.floorAt(x, z);
  /** Distance to the nearest thing it may not pass: glass, water line, rock, wood (not roots), not caves (it may go in). */
  const clear = (x: number, y: number, z: number, out: V3): number => {
    const c = env.clearance(x, y, z, out, 60), h = map.hardDistEx(x, y, z, skip);
    if (h < c) { const n = map.hardNormalEx(x, y, z, skip); out[0] = n[0]; out[1] = n[1]; out[2] = n[2]; return h; }
    return c;
  };

  function pickGoal(a: Agent): Goal {
    // burying is a rare quirk (Nathan 2026-11-29): about once every 2-3 minutes per fish. Never before its timer runs out, then the next pick is a bury.
    const due = simT >= a.nextBury, wt = (e: [string, number, string]) => e[2] === 'bury' ? (due ? 1000 : 0) : e[1], sp = a.sp, tot = sp.places.reduce((s, p) => s + wt(p), 0);
    for (let tries = 0; tries < 8; tries++) {
      let r = a.rnd() * tot, ent = sp.places[0];
      for (const e of sp.places) { r -= wt(e); if (r <= 0) { ent = e; break; } }
      const [tag, , kind] = ent;
      const cands = map.places.filter(p => p.tag === (tag as PlaceTag) && p.users < p.capacity && p.owner == null && (tag === 'root-mass' || p.p[1] - floor(p.p[0], p.p[2]) < 25) && Math.hypot(p.p[0] - a.x, p.p[2] - a.z) > 2 * a.rad * 4);
      if (!cands.length) continue;
      const w = cands.map(c => 1 / (1 + Math.hypot(c.p[0] - a.x, c.p[1] - a.y, c.p[2] - a.z) / 250)), sum = w.reduce((s, v) => s + v, 0);
      let q = a.rnd() * sum, k = 0; while (k < w.length - 1 && (q -= w[k]) > 0) k++;
      const c = cands[k]; map.claim(c, a.spec.id);
      if (kind === 'bury') a.nextBury = simT + 100 + 60 * a.rnd(); // the stay and the walk add the rest: one dive per ~2-3 min
      return { p: c.p, kind: kind as Kind, place: c };
    }
    const x = 60 + a.rnd() * (env.max[0] - 120), z = env.min[2] + 60 + a.rnd() * (-env.min[2] - 120);
    return { p: [x, floor(x, z), z], kind: 'lie', place: null };
  }
  /** Body centre for a goal: on the sand a little above it (the body is round), under the sand for a buried fish, in the middle of a root mass for a threaded one. */
  const stand = (a: Agent, G: Goal): V3 => {
    if (G.kind === 'root') { const fl = floor(G.p[0], G.p[2]); return [G.p[0], fl + bellyOff(a) + 10, G.p[2]]; } // low in the roots, resting on the bed under them, never floating in the middle
    const fl = floor(G.p[0], G.p[2]);
    return [G.p[0], G.kind === 'bury' ? fl - a.rad * 1.2 : Math.max(G.p[1] - 6, fl) + bellyOff(a), G.p[2]];
  };
  const bellyOff = (a: Agent) => (a.sp.belly ? a.sp.belly * a.spec.len - 0.5 : a.rad * 1.1); // measured belly depth of the drawn fish
  const inRoot = (x: number, y: number, z: number) => { const q = map.permeableAt(x, y, z); return q && q.kind === 'root' ? q : null; };

  for (const spec of specs) {
    const sp = BH_SPECIES[spec.kind ?? ''];
    if (!sp) continue;
    const rnd = mulberry(seed * 6007 + spec.id * 7919), rad = spec.rad ?? 0.06 * spec.len, h = spec.home;
    const a: Agent = { spec, sp, rnd, clock: new MoveClock(sp.clock, rnd), x: h.x, y: h.y, z: h.z, yaw: h.yaw, pitch: 0, roll: 0, mode: 'go', goal: { p: [h.x, h.y, h.z], kind: 'lie', place: null }, restT: 0, rad, act: ACT.swim, best: 1e9, stuckT: 0, t: 0, ph: rnd() * 6.28, und: 0.5, curl: 0.2, ss: 0, dip: 0, curlT: 0.3, ssT: 0.08, flipT: 0, side: rnd() < 0.5 ? -1 : 1, nextBury: 30 + 90 * rnd(), digU: 0, outU: 0, mouth: 0, sunk: 0 };
    a.goal = pickGoal(a);
    byId.set(spec.id, agents.length); agents.push(a); poses.push({ x: h.x, y: h.y, z: h.z, yaw: h.yaw, pitch: 0, roll: 0, calm: 0, fan: 0, dig: 0 });
  }

  /** Centre height that keeps the body on the sand along its whole length (snout and tail sampled). */
  function groundY(a: Agent, off: number): number {
    const half = a.spec.len * 0.4, hx = Math.cos(a.yaw * D2R) * half, hz = -Math.sin(a.yaw * D2R) * half;
    return Math.max(floor(a.x, a.z), floor(a.x + hx, a.z + hz), floor(a.x - hx, a.z - hz)) + off;
  }
  function keepIn(a: Agent, free: boolean) {
    const half = a.spec.len * 0.4, hx = Math.cos(a.yaw * D2R) * half, hz = -Math.sin(a.yaw * D2R) * half;
    for (const k of [0, 1, -1]) {
      const cl = clear(a.x + hx * k, a.y, a.z + hz * k, g), keep = a.rad * 1.2;
      if (cl < keep) { const push = Math.min(keep - cl, 6) * 0.5; a.x += g[0] * push; a.z += g[2] * push; if (free) a.y += g[1] * push; }
    }
    a.x = Math.min(env.max[0] - a.rad, Math.max(a.rad, a.x)); a.z = Math.min(-a.rad, Math.max(env.min[2] + a.rad, a.z));
  }

  function travel(a: Agent, dt: number) {
    const G = a.goal, st = stand(a, G), c = a.clock.step(dt), threaded = G.kind === 'root';
    const dx = st[0] - a.x, dz = st[2] - a.z, dist = Math.hypot(dx, dz);
    if (dist < a.spec.len * 0.35) {
      a.mode = 'rest'; a.best = 1e9; a.stuckT = 0; a.clock.still(); a.act = ACT.rest;
      a.restT = a.sp.rest[0] + (a.sp.rest[1] - a.sp.rest[0]) * a.rnd(); if (G.kind === 'sift') a.restT = 6 + 10 * a.rnd();
      if (G.kind === 'bury') a.restT += BURY.dur; a.outU = 0; a.mouth = 0;
      a.side = a.rnd() < 0.5 ? -1 : 1; a.curlT = a.side * (0.22 + 0.25 * a.rnd()); a.ssT = (a.rnd() < 0.5 ? -1 : 1) * (0.04 + 0.1 * a.rnd()); a.flipT = 2 + 3 * a.rnd();
      return;
    }
    if (dist < a.best - 8) { a.best = dist; a.stuckT = 0; } else if ((a.stuckT += dt) > 6) { if (G.place) map.release(G.place, a.spec.id); a.goal = pickGoal(a); a.best = 1e9; a.stuckT = 0; return; }
    const want = Math.atan2(-dz, dx) * R2D, diff = angDiff(a.yaw, want), rate = a.sp.turn[0];
    a.yaw += Math.max(-rate * dt, Math.min(rate * dt, diff));
    const pv = inRoot(a.x, a.y, a.z), slow = pv ? pv.speed : 1, facing = Math.abs(diff) > 90 ? 0.35 : 1;
    const v = Math.min(c.v * a.sp.speedBL * a.spec.len * a.clock.peak * slow * facing, dist * 3 + 10), step = v * dt;
    a.x += Math.cos(a.yaw * D2R) * step; a.z += -Math.sin(a.yaw * D2R) * step;
    if (threaded && dist < a.spec.len * 2) a.y = lerp(a.y, st[1], dt * 3);
    else a.y = lerp(a.y, groundY(a, bellyOff(a)), dt * 10);
    keepIn(a, false);
    // pose: lying along the bed (pitch and roll from the ground under it), the wave on at every speed
    const n: V3 = [-(floor(a.x + 8, a.z) - floor(a.x - 8, a.z)) / 16, 1, -(floor(a.x, a.z + 8) - floor(a.x, a.z - 8)) / 16], l = Math.hypot(...n), ang = restAngles([n[0] / l, n[1] / l, n[2] / l], a.yaw);
    a.pitch = lerp(a.pitch, ang.pitch, dt * 5); a.roll = lerp(a.roll, ang.roll, dt * 5);
    a.und = lerp(a.und, 0.5 + 0.5 * c.v, dt * 6);
    // a gentle curl into the turn
    a.curl = lerp(a.curl, -Math.max(-1, Math.min(1, diff / 60)) * 0.14, dt * 4); a.ss = lerp(a.ss, 0, dt * 3); a.dip = lerp(a.dip, 0, dt * 4);
    a.act = ACT.swim;
  }

  /** The explicit dig: play a clip (BURY going in, UNBURY coming out; both forward). Only here does a kuhli leave the surface. Returns the new clip time. */
  function clipStep(a: Agent, dt: number, C: Clip, u0: number, held: boolean): number {
    const u = held ? u0 : Math.min(1, u0 + dt / C.dur), fl = floor(a.x, a.z), len = a.spec.len;
    if (!held && u0 >= C.fwdU[0] && u0 < C.fwdU[1]) { const c = C.fwd * len / ((C.fwdU[1] - C.fwdU[0]) * C.dur); a.x += Math.cos(a.yaw * D2R) * c * dt; a.z += -Math.sin(a.yaw * D2R) * c * dt; }
    a.y = lerp(a.y, fl + sampleKeys(C.y, u) * len, dt * 14);
    a.pitch = lerp(a.pitch, sampleKeys(C.pitch, u), dt * 8); a.roll = lerp(a.roll, 0, dt * 4);
    a.und = lerp(a.und, sampleKeys(C.und, u), dt * 8); a.dip = lerp(a.dip, 0, dt * 4);
    a.curl = lerp(a.curl, 0.06, dt * 2); a.ss = lerp(a.ss, 0, dt * 2);
    a.mouth = C.mouth ? sampleKeys(C.mouth, u) : 0;
    if (!held) keepIn(a, false);
    a.sunk = Math.max(0, fl - a.y); a.act = ACT.rest;
    return u;
  }
  const holding = (a: Agent) => a.hold != null && a.hold >= 0;
  function buryStep(a: Agent, dt: number) { a.digU = clipStep(a, holding(a) ? Math.max(dt, 0.05) : dt, BURY, holding(a) ? a.hold! : a.digU, holding(a)); }
  function unburyStep(a: Agent, dt: number) { const h = a.holdOut != null && a.holdOut >= 0; if (h) { a.outU = clipStep(a, Math.max(dt, 0.05), UNBURY, a.holdOut!, true); return; } a.outU = clipStep(a, dt, UNBURY, a.outU, false); if (a.outU >= 1) { a.digU = 0; a.outU = 0; a.mouth = 0; } }
  function rest(a: Agent, dt: number) {
    if (a.goal.kind === 'bury') { buryStep(a, dt); return; }
    a.sunk = 0;
    const G = a.goal, st = stand(a, G), k = Math.min(1, dt * 3);
    a.t += dt; a.und = lerp(a.und, G.kind === 'root' ? 0.18 : G.kind === 'sift' ? 0.3 : 0, dt * 3);
    if (G.kind === 'sift') {
      // creep on along the sand with the head down and bobbing, the body curl swapping side now and then
      a.flipT -= dt; if (a.flipT <= 0) { a.side = -a.side; a.curlT = a.side * (0.2 + 0.3 * a.rnd()); a.ssT = (a.rnd() < 0.5 ? -1 : 1) * (0.05 + 0.1 * a.rnd()); a.flipT = 2 + 4 * a.rnd(); a.yaw += (a.rnd() - 0.5) * 50; }
      const bob = 0.5 + 0.5 * Math.sin(a.t * 5.2 + a.ph), creep = a.spec.len * 0.08 * (0.4 + 0.6 * bob);
      a.x += Math.cos(a.yaw * D2R) * creep * dt; a.z += -Math.sin(a.yaw * D2R) * creep * dt;
      a.dip = lerp(a.dip, 0.1 + 0.07 * bob, dt * 6);
      a.y = lerp(a.y, groundY(a, bellyOff(a) + a.dip * a.spec.len * 0.4), dt * 8);
      keepIn(a, false);
    } else {
      a.x = lerp(a.x, st[0], k); a.z = lerp(a.z, st[2], k);
      a.dip = lerp(a.dip, 0, dt * 4);
      a.y = lerp(a.y, G.kind === 'root' ? st[1] : G.kind === 'bury' ? groundY(a, -a.rad * 1.2) : groundY(a, bellyOff(a)), dt * 4);
    }
    const n: V3 = [-(floor(a.x + 8, a.z) - floor(a.x - 8, a.z)) / 16, 1, -(floor(a.x, a.z + 8) - floor(a.x, a.z - 8)) / 16], l = Math.hypot(...n), ang = restAngles([n[0] / l, n[1] / l, n[2] / l], a.yaw);
    a.pitch = lerp(a.pitch, G.kind === 'bury' ? 24 : G.kind === 'root' ? ang.pitch + 10 * Math.sin(a.ph) : ang.pitch, dt * 3); a.roll = lerp(a.roll, G.kind === 'root' ? 25 * Math.sin(a.ph * 2) : ang.roll, dt * 3);
    const sc = G.kind === 'bury' ? 0.08 : G.kind === 'root' ? 0.38 : 1;
    a.curl = lerp(a.curl, a.curlT * sc, dt * 2.5); a.ss = lerp(a.ss, a.ssT * (G.kind === 'bury' ? 0.3 : 1), dt * 2.5);
    a.act = ACT.rest;
  }

  function write(a: Agent, i: number) {
    const P = poses[i];
    a.yaw = ((a.yaw + 540) % 360) - 180;
    P.x = a.x; P.y = a.y; P.z = a.z; P.yaw = a.yaw; P.pitch = a.pitch; P.roll = a.roll;
    P.calm = 0; P.fan = 0; P.dig = a.sunk; P.bend = 0; P.und = a.und; P.curl = a.curl; P.ss = a.ss; P.dip = a.dip; P.fold = 1;
    P.breath = a.mode === 'rest' && a.goal.kind === 'sift' ? 0.7 : a.mouth; // the mouth works while it sifts
  }
  agents.forEach((a, i) => write(a, i));
  // dev only: scrub the burying clip by hand (`__bhUnd.bury(i, u)` holds fish i at clip time u, `__bhUnd.bury(i, null)` lets it go on) to look at one phase
  if (typeof window !== 'undefined') (window as unknown as { __bhUnd?: unknown }).__bhUnd = { agents, bury(i: number, u: number | null) { const a = agents[i]; if (u == null) { a.hold = -1; return; } if (a.goal.kind !== 'bury') { a.goal = { p: [a.x, floor(a.x, a.z), a.z], kind: 'bury', place: null }; a.mode = 'rest'; a.restT = 1e6; a.digU = 0; } a.hold = u; a.holdOut = -1; },
    unbury(i: number, u: number | null) { const a = agents[i]; if (u == null) { a.holdOut = -1; return; } a.hold = -1; if (a.goal.kind !== 'bury') a.goal = { p: [a.x, floor(a.x, a.z), a.z], kind: 'bury', place: null }; a.mode = 'rest'; a.digU = 1; a.restT = 0; a.holdOut = u; } };

  return {
    act: id => { const i = byId.get(id); return i == null ? -1 : agents[i].act; },
    actTarget: () => -1,
    events: { chases: 0, guards: 0, startles: 0 },
    startle() { /* S4 */ },
    setEvents() { /* S4 */ },
    step(dt) {
      simT += dt;
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i];
        if (a.mode === 'rest') {
          if (a.restT <= 0 && a.goal.kind === 'bury' && a.digU > 0) unburyStep(a, dt); else { rest(a, dt); a.restT -= dt; }
          if (a.restT <= 0 && !(a.goal.kind === 'bury' && a.digU > 0)) { if (a.goal.place) map.release(a.goal.place, a.spec.id); a.goal = pickGoal(a); a.mode = 'go'; a.act = ACT.swim; a.clock.kick(); }
        } else travel(a, dt);
      }
      // two kuhlis never lie in the same spot: bodies that overlap in a near-identical pose read as one fish with a ghost (Nathan 2026-11-28). A soft push keeps their
      // middles apart; side by side and parallel is fine (a knot, S4).
      for (let i = 0; i < agents.length; i++) for (let j = i + 1; j < agents.length; j++) {
        const A = agents[i], B = agents[j], dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz), min = 0.16 * A.spec.len;
        if (d >= min || Math.abs(A.y - B.y) > 4 * A.rad) continue;
        const push = (min - d) * Math.min(1, dt * 6) * 0.5, nx = d > 1e-3 ? dx / d : Math.cos(A.ph), nz = d > 1e-3 ? dz / d : Math.sin(A.ph);
        A.x -= nx * push; A.z -= nz * push; B.x += nx * push; B.z += nz * push;
      }
      for (let i = 0; i < agents.length; i++) write(agents[i], i);
    },
    pose: id => { const i = byId.get(id); return i == null ? null : poses[i]; },
    reset(ids) {
      for (const [id, i] of byId) {
        if (ids && !ids.includes(id)) continue;
        const a = agents[i], h = a.spec.home;
        a.x = h.x; a.y = h.y; a.z = h.z; a.yaw = h.yaw; a.pitch = 0; a.roll = 0; a.mode = 'go'; a.digU = 0; a.outU = 0; a.mouth = 0; a.sunk = 0;
        if (a.goal.place) map.release(a.goal.place, id);
        a.goal = pickGoal(a); write(a, i);
      }
    },
  };
}
