// Free-roam swimming, the viewer's side (lane FX1, part 3): runs the swim sim (scene/swimSim.ts) against the collision
// field (render/swimField.ts) and puts each fish's pose on its mesh every frame. The placed spot is the truth: it is
// remembered per mesh and put back whenever the motion is off (exports, picking, the setting off, Reset). Nothing here is saved.
import * as THREE from 'three';
import { swimFieldFor, type SwimWorld } from './swimWorld';
import { hardFor } from './hardSurface';
import { makeSwimSim } from '../scene/swimSim';
import { bhOnFor, liveSimFlags, hiddenLayers, levelsOn, gulpOn } from '../behavior/params';
import { bhLib, lvLib } from '../behavior/lazy';
import { STRIKE } from './strikeDrive';
import { FINART } from './finArt';
import { feedStrike, actStrike } from '../behavior/strikeFeed';
import type { SwimField, SwimmerSpec, SwimSim } from '../scene/swimTypes';
import type { Tank, TankSetup } from '../scene/types';
import { getSpecies } from '../data/species';
import { youngLengths } from '../data/growth';
import { foeReason } from '../scene/foes';
import { actLabel } from '../scene/actWords';
import { ACT } from '../scene/swimTypes';
import { DORSAL_REST } from '../scene/fishBehavior';
import { FIN_FORCE } from './swim';
import { flowAt, jetsKey, type FlowJet } from '../scene/flow';

/** What build.ts leaves on a fish's card mesh so the viewer can roam it. */
const HIDE = hiddenLayers();
export interface RoamData { spec: SwimmerSpec; world: { S: TankSetup; T: Tank; rise?: (x: number, depth: number) => number } }
interface Home { p: THREE.Vector3; q: THREE.Quaternion; sp?: THREE.Vector3 }
const D2R = Math.PI / 180, _e = new THREE.Euler();
interface Pec { m: THREE.Object3D; side: number; a: number; rx: number }
const pecsOf = new WeakMap<THREE.Object3D, Pec[]>();
/** Fan a fish's pectorals (FB1): each swings about its root by `amp` radians at `hz`, the pair a little out of step. 0 puts them back at rest. */
function fanPecs(root: THREE.Object3D, amp: number, hz: number, t: number, id: number) {
  let ps = pecsOf.get(root);
  if (!ps) { ps = []; root.traverse(o => { const p = o.userData.pec; if (p) ps!.push({ m: o, side: p.side, a: p.a, rx: p.rx }); }); pecsOf.set(root, ps); }
  const w = 6.2832 * hz * t + id * 1.7;
  for (const p of ps) p.m.rotation.set(p.rx, p.side * (p.a + (amp > 0 ? amp * Math.sin(w + (p.side > 0 ? 0 : 0.5)) : 0)), 0, 'YXZ');
}

// GZ1: a habit fish's pecks use the exact rock / wood shapes (render/hardSurface.ts), built once per layout; until ready a peck uses the field as before.
function attachHard(field: SwimField, world: SwimWorld) { field.hard = hardFor(world, f => { field.hard = f; }) ?? undefined; }
export class Roam {
  private sim: SwimSim | null = null;
  private key = '';
  private homes = new WeakMap<THREE.Object3D, Home>();
  private moved = new Set<THREE.Object3D>();
  private seed = 1337;
  private t = 0; // seconds of roaming, for the fin fan
  ms = 0; // the last field + sim build, for the debug page
  /** Put every fish back at its placed spot at the next update, and start the roam afresh. */
  reset() { this.sim?.reset(); this.seed++; this.key = ''; }
  /** BR: an alarm at a point in the tank (mm): a click on open water. No-op until the sim exists. */
  startle(x: number, y: number, z: number, radius?: number) { this.sim?.startle(x, y, z, radius); this.onStartle?.(x, y, z, radius); }
  /** R208 S4: an alarm also goes to the surface crawler (render/cling.ts), which runs its own sim. */
  onStartle: ((x: number, y: number, z: number, radius?: number) => void) | null = null;
  private zMid = 0; private xr: [number, number] = [0, 0]; private yr: [number, number] = [0, 0];
  /** BR: a click ray into the tank: the alarm goes off where the ray crosses the tank's middle depth (false when it misses the water). */
  startleRay(ray: THREE.Ray): boolean {
    if (!this.sim || Math.abs(ray.direction.z) < 1e-6) return false;
    const t = (this.zMid - ray.origin.z) / ray.direction.z; if (t < 0) return false;
    const x = ray.origin.x + ray.direction.x * t, y = ray.origin.y + ray.direction.y * t;
    if (x < this.xr[0] || x > this.xr[1] || y < this.yr[0] || y > this.yr[1]) return false;
    this.sim.startle(x, y, this.zMid); this.onStartle?.(x, y, this.zMid); return true;
  }
  /** BR2: what fish `id` is doing, for the tap label: the words, the sim's act code and, for a rush between a flagged pair, the verdict's sentence (`why`). Null before the sim runs or for an unknown fish. Computed on demand only. */
  actOf(id: number, meshes: THREE.Object3D[]): { act: number; text: string; why?: string; kind: string } | null {
    if (!this.sim) return null;
    const mesh = meshes.find(m => (m.userData.roam as RoamData | undefined)?.spec.id === id); if (!mesh) return null;
    const rd = mesh.userData.roam as RoamData, kind = rd.spec.kind ?? '', sp = getSpecies(kind); if (!sp) return null;
    const act = this.sim.act(id); if (act < 0) return null;
    const tid = this.sim.actTarget(id), other = tid >= 0 ? meshes.find(m => (m.userData.roam as RoamData | undefined)?.spec.id === tid) : undefined;
    const ok = other ? (other.userData.roam as RoamData).spec.kind ?? '' : '', os = ok ? getSpecies(ok) : undefined;
    let why: string | undefined;
    if (os && (act === ACT.chase || act === ACT.flee)) {
      const tl = youngLengths(rd.world.S.fish), r = act === ACT.chase ? foeReason(sp, os, tl) : foeReason(os, sp, tl);
      if (r) why = act === ACT.chase ? `${sp.name} ${r}.` : `${os.name} ${r}.`;
    }
    return { act, kind, why, text: actLabel(sp.name, act, kind, os?.name) };
  }
  /** BR: rushes and random alarms on or off (off while something is selected or dragged in edit mode). */
  setEvents(on: boolean) { this.sim?.setEvents(on); this.eventsOn = on; }
  private eventsOn = true;
  /** BR: counts of rushes / alarms since the sim was made, for the debug page. */
  get events() { return this.sim?.events; }
  /** `on` = move them; off puts them home. `paused` = hold where they are (a fish is selected). */
  update(meshes: THREE.Object3D[], dt: number, on: boolean, paused: boolean) {
    if (!on || !meshes.length) { this.home(); return; }
    const specs: SwimmerSpec[] = [], world = (meshes[0].userData.roam as RoamData).world;
    for (const m of meshes) specs.push((m.userData.roam as RoamData).spec);
    const wf = swimFieldFor(world), jets = (meshes[0].userData.flowJets as FlowJet[] | undefined) ?? [];
    const bhAny = specs.some(s => bhOnFor(s.kind)); // R322: any species of this tank on the new system (review switch or behaviorLive.json)
    const key = specs.map(s => `${s.id}|${s.len}|${s.zone}|${s.pace ?? 1}|${s.style ? [s.style.rate, s.style.tau, s.style.turn, s.style.mix] : ''}|${s.rest ?? ''}|${s.hover ? [s.hover.w, s.hover.pec, s.hover.caudal] : ''}|${s.dig ? [s.dig.k, s.dig.dark, s.dig.rest, s.dig.rate] : ''}|${s.habit ? [s.habit.home, s.habit.post, s.habit.leash, s.habit.act, s.habit.dart, s.habit.peck, s.habit.patrol, s.habit.flick, s.habit.hop] : ''}|${s.gulp ? [s.gulp.perHour, s.gulp.dart] : ''}|${s.band}|${s.tall ?? ''}|${s.kind ?? ''}|${s.foes ?? ''}|${s.guard ?? ''}|${s.pair ?? ''}|${s.group?.key}|${s.home.x},${s.home.y},${s.home.z},${s.home.yaw},${s.home.pitch},${s.home.roll}`).join(';') + '#' + wf.key + '#' + jetsKey(jets) + (bhAny ? '#bh' : '');
    if (key !== this.key || !this.sim) {
      const t0 = performance.now();
      // the outlets' current (scene/flow.ts): the field answers flow() too; still water without outlets
      const field = jets.length ? Object.assign(Object.create(wf.field) as typeof wf.field, { flow: (x: number, y: number, z: number, out: [number, number, number]) => flowAt(jets, x, y, z, out) }) : wf.field;
      if (specs.some(sp => sp.habit && sp.habit.peck > 0)) attachHard(field, world);
      if (levelsOn()) { const Lv = lvLib(); if (!Lv) return; Lv.applyLevels(specs, k => getSpecies(k)?.level); } // R326 `?levels` (default off): the schoolers' water-column bands from behavior/levels.ts
      const L = bhAny ? bhLib() : null;
      if (bhAny && !L) return; // the behavior code is still loading (a separate chunk): the fish stay where they are for a moment
      this.sim = L ? L.makeMixedSim(specs, field, this.seed, world, bhOnFor) : makeSwimSim(specs, field, this.seed, liveSimFlags()); this.key = key;
      if (bhAny) (window as unknown as { __bhSim?: unknown }).__bhSim = this.sim; // dev: the mixed sim, for minds and startle tests in the console
      if (gulpOn()) (window as unknown as { __swimSim?: unknown }).__swimSim = this.sim; // R145 dev (?bhgulp only): __swimSim.gulp(id) sends a fish up for air now, for screenshots
      if (!this.eventsOn) this.sim.setEvents(false);
      this.zMid = (wf.field.min[2] + wf.field.max[2]) / 2; this.xr = [wf.field.min[0], wf.field.max[0]]; this.yr = [wf.field.min[1], wf.field.waterTop];
      this.ms = performance.now() - t0;
    }
    if (!paused && dt > 0) { this.sim.step(Math.min(dt, 0.2)); this.t += Math.min(dt, 0.2); }
    for (const m of meshes) {
      const p = this.sim.pose((m.userData.roam as RoamData).spec.id); if (!p) continue;
      let h = this.homes.get(m); if (!h) { h = { p: m.position.clone(), q: m.quaternion.clone(), sp: (m.userData.shadow as THREE.Object3D | undefined)?.position.clone() }; this.homes.set(m, h); }
      m.position.set(p.x, p.y, p.z); m.quaternion.setFromEuler(_e.set(p.roll * D2R, p.yaw * D2R, p.pitch * D2R, 'YXZ'));
      const sp = (m.userData.roam as RoamData).spec, fan = p.fan ?? 0;
      if (STRIKE.on) { feedStrike(m.userData, p.breath ?? 0, STRIKE.now()); const ac = this.sim.act((m.userData.roam as RoamData).spec.id); actStrike(m.userData, ac === ACT.chase ? 'chase' : ac === ACT.forage ? 'forage' : ac === ACT.swim || ac === ACT.hover ? 'idle' : 'none', STRIKE.now()); } // BV1: one strike per forage bite; RV3: act-driven strikes for fish with no peck event (flag off: not reached)
      m.userData.breath = p.breath ?? 0; m.userData.bend = p.bend ?? 0; m.userData.und = p.und ?? 0; m.userData.curl = p.curl ?? 0; m.userData.ss = p.ss ?? 0; m.userData.dip = p.dip ?? 0; m.userData.fold = p.fold ?? 0; m.userData.flare = p.flare ?? 0; m.userData.thrust = p.thrust; m.userData.finAmp = p.finAmp; m.userData.pelvicAmp = p.pelvicAmp; m.userData.finCalm = (p as { finCalm?: number }).finCalm; m.userData.headWhip = p.headWhip ?? 0; m.userData.headWhipHz = p.headWhipHz; m.userData.contact = p.contact ?? 0; m.userData.contactN = p.contactN; m.userData.dig = p.dig ?? 0; m.userData.sub = p.sub; m.userData.fanA = fan; m.userData.calm = p.calm ?? 1; // the tail beat of this fish (swim.ts hookCalm)
      if (FINART.on) { const pp = p as { pecBrake?: number; pecTurn?: number; pecRev?: number }; m.userData.pecBrake = pp.pecBrake; m.userData.pecTurn = pp.pecTurn; m.userData.pecRev = pp.pecRev; } // AX1: LO1's pec feed (tailSim, ?finart=1); flag off = main (no writes)
      { const dpf = FIN_FORCE.dfold ?? p.dorsalFold, tgt = p.flare && p.flare > 0.02 ? 0 : dpf ?? DORSAL_REST[sp.kind ?? ''] ?? 0, cur = (m.userData.dfold as number | undefined) ?? (dpf === undefined ? DORSAL_REST[sp.kind ?? ''] ?? 0 : tgt); // R254: eased, fold 0.25 s, erect 0.4 s; a display flare unfolds it
        m.userData.dfold = cur + Math.max(-Math.min(Math.max(dt, 0), 0.2) / 0.4, Math.min(Math.min(Math.max(dt, 0), 0.2) / 0.25, tgt - cur)); }
      m.userData.beatT = ((m.userData.beatT as number | undefined) ?? this.t) + Math.min(Math.max(dt, 0), 0.2) * (p.beat ?? 1); // its own beat clock: quicker against a current, never a jump in phase
      if (fan > 0.01 || m.userData.fanned) { // fanning pectorals: about 2.5-4 Hz, wider for a small fish's quick sculling
        fanPecs(m, fan * 0.42 * (sp.hover?.pec ?? 0), Math.min(4.2, Math.max(2.2, 3.4 * Math.pow(60 / Math.max(20, sp.len), 0.25))), this.t, sp.id);
        m.userData.fanned = fan > 0.01;
      }
      if (HIDE.length) m.children[0]?.children.forEach((c, i) => { c.visible = !HIDE.includes(i); }); // debug: ?hide=2,3
      m.updateMatrix(); m.updateMatrixWorld(true);
      const sh = m.userData.shadow as THREE.Object3D | undefined; // the contact shadow follows along the floor
      if (sh) sh.visible = (p.dig ?? 0) < 1.5; // no shadow from a fish that is under the sand
      if (sh && h.sp) { (sh.userData.fit as ((x: number, y: number, z: number, yaw: number) => void) | undefined)?.(p.x, p.y, p.z, p.yaw); sh.updateMatrixWorld(true); }
      this.moved.add(m);
    }
  }
  private home() {
    for (const m of this.moved) {
      const h = this.homes.get(m); if (!h) continue;
      m.position.copy(h.p); m.quaternion.copy(h.q); m.userData.calm = 1; m.userData.breath = 0; m.userData.bend = 0; m.userData.und = 0; m.userData.curl = 0; m.userData.ss = 0; m.userData.dip = 0; m.userData.fold = 0; if (m.userData.fanned) { fanPecs(m, 0, 1, 0, 0); m.userData.fanned = false; } m.updateMatrix(); m.updateMatrixWorld(true);
      const sh = m.userData.shadow as THREE.Object3D | undefined; if (sh) sh.visible = true; if (sh && h.sp) { const ft = sh.userData.fit as ((x: number, y: number, z: number, yaw: number) => void) | undefined; if (ft) ft(h.p.x, h.p.y, h.p.z, sh.rotation.y / D2R); else sh.position.copy(h.sp); sh.updateMatrixWorld(true); }
    }
    this.moved.clear();
  }
}
