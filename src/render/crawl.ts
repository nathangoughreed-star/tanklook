// Crawlers, the viewer's side (R90): runs the crawl sim (scene/crawlSim.ts) for shrimp, crabs and snails against the shared
// collision field and puts each animal's pose on its mesh. Same rules as roam.ts: the placed spot is the truth, remembered per
// mesh and put back when the motion is off (exports, picking, the setting off, Reset). Nothing here is saved.
import * as THREE from 'three';
import { swimFieldFor, type SwimWorld } from './swimWorld';
import { makeCrawlSim, type CrawlPlane, type CrawlSim, type CrawlSpec } from '../scene/crawlSim';
import type { SwimField, V3 } from '../scene/swimTypes';
import { bhOnFor } from '../behavior/params';
import { bhLib } from '../behavior/lazy';
import type { CrawlSim as BhCrawlSim } from '../behavior/crawlSim';

/** What build.ts leaves on a crawler's mesh. `plane` (glass): the card's own axes at spin 0; bounds and the water side are worked out here. */
export interface CrawlData { spec: Omit<CrawlSpec, 'plane'> & { plane?: { u: V3; v: V3 } }; world: SwimWorld; /** species id and sex (R208 S2: the behavior system picks Amano and nerite by it) */ sid?: string; sex?: 'f' }
interface Home { p: THREE.Vector3; q: THREE.Quaternion; sp?: THREE.Vector3; ex: number; ey: number }
const D2R = Math.PI / 180, _e = new THREE.Euler();
interface Limb { m: THREE.Object3D; i: number; rx: number; ry: number }
const limbsOf = new WeakMap<THREE.Object3D, Limb[]>();
/** Swing a frog's limbs about their root joints: limb 0 (hind) by `hind`, limb 1 (fore) by `fore` radians, about the body's side axis. */
function poseLimbs(root: THREE.Object3D, hind: number, fore: number) {
  let ls = limbsOf.get(root);
  if (!ls) { ls = []; root.traverse(o => { const l = o.userData.limb; if (l) ls!.push({ m: o, i: l.i, rx: l.rx, ry: l.ry }); }); limbsOf.set(root, ls); }
  for (const l of ls) { const a = l.i === 0 ? hind : fore, c = Math.cos(a), sn = Math.sin(a); l.m.rotation.z = a; l.m.position.set(l.rx - (l.rx * c - l.ry * sn), l.ry - (l.rx * sn + l.ry * c), 0); }
}

const snailOf = new WeakMap<THREE.Object3D, THREE.Group | null>();
/** R208 S2: a nerite drawing foot, head and tentacles into its shell (0 out .. 1 in): the soft parts shrink toward the shell's seat. The shell (child 0) stays. */
function retractSnail(root: THREE.Object3D, r: number) {
  let b = snailOf.get(root);
  if (b === undefined) { b = null; root.traverse(o => { if (!b && o.userData.pivot && o.children.length >= 5) b = o as THREE.Group; }); snailOf.set(root, b); }
  if (!b) return;
  const piv = b.userData.pivot as THREE.Vector3, sx = 1 - 0.78 * r, sy = 1 - 0.55 * r;
  for (let i = 1; i < b.children.length; i++) { const c = b.children[i]; c.scale.set(sx, sy, sx); c.position.set(piv.x * (1 - sx), piv.y * (1 - sy) * 0.4, 0); c.updateMatrix(); }
}

const cheliOf = new WeakMap<THREE.Object3D, THREE.Object3D[]>();
// One pick stroke of a feeding arm (Nathan 2026-11-29: shrimp constantly pick at surfaces): phase, shoulder lift (+ up), shoulder
// swing in toward the midline, elbow fold (+ folds the pincer up and back). At the mouth, out and down to the surface, a short
// pinch and scrape there, then folded back up to the mouth where it works the bite while the other arms take their turn.
const PICK: [number, number, number, number][] = [[0, 0.25, 0.4, 2.0], [0.12, 0.12, 0.1, 0.9], [0.3, -0.75, -0.12, -0.5], [0.38, -0.8, -0.04, -0.35], [0.46, -0.68, 0, -0.1], [0.68, 0.25, 0.4, 2.0], [1, 0.25, 0.4, 2.0]];
const _pk = [0, 0, 0];
function pickPose(ph: number) {
  let k = 1; while (k < PICK.length - 1 && PICK[k][0] < ph) k++;
  const a = PICK[k - 1], b = PICK[k], u = Math.min(1, Math.max(0, (ph - a[0]) / (b[0] - a[0]))), e = u * u * (3 - 2 * u);
  for (let j = 0; j < 3; j++) _pk[j] = a[j + 1] + (b[j + 1] - a[j + 1]) * e;
  return _pk;
}
/** Work a shrimp's feeding arms: each of the four small front arms picks on its own stroke (~1.7 a second, a little
 *  irregular), left and right alternating and the two pairs a quarter stroke apart, so food is always on the way to the
 *  mouth. `amt` 0..1 blends from the resting pose (walking) to full picking (sitting). */
function workClaws(root: THREE.Object3D, amt: number, t: number, id: number) {
  let cs = cheliOf.get(root);
  if (!cs) { cs = []; root.traverse(o => { if (o.userData.cheli) cs!.push(o); }); cheliOf.set(root, cs); }
  for (const c of cs) {
    const { side, i, elbow } = c.userData.cheli as { side: number; i: number; elbow: THREE.Object3D }, seed = id * 0.37 + i * 0.25 + (side > 0 ? 0 : 0.5);
    const rate = 1.7 + 0.2 * Math.sin(id * 2.1 + i * 1.3 + side), ph = (t * rate + seed + 0.12 * Math.sin(t * 0.9 + seed * 7)) % 1;
    const [lift, inw, fold] = pickPose(ph), chew = ph > 0.68 ? 0.18 * Math.sin(t * 31 + seed * 5) : 0; // working the bite at the mouth
    c.rotation.set(0, side * inw * amt, lift * amt); elbow.rotation.z = (fold + chew) * amt;
    c.updateMatrix(); elbow.updateMatrix();
  }
}

/** Bounds of a flat vertical pane for a body of `size`, and which way is into the water; null if the pane is not flat (bowl, relief wall). */
function paneOf(field: SwimField, home: { x: number; y: number; z: number }, u: V3, v: V3, size: number): CrawlPlane | null {
  if (Math.abs(v[1]) < 0.99) return null;
  const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0]; // n = u x v
  if (Math.abs(ny) > 0.05 || (Math.abs(nx) < 0.99 && Math.abs(nz) < 0.99)) return null;
  const a = field.clearance(home.x + nx * 40, home.y, home.z + nz * 40, undefined, 80), b = field.clearance(home.x - nx * 40, home.y, home.z - nz * 40, undefined, 80);
  const into: V3 = a >= b ? [nx, 0, nz] : [-nx, 0, -nz];
  const m = size * 0.5 + 2, cs = [[field.min[0], field.min[2]], [field.max[0], field.min[2]], [field.min[0], field.max[2]], [field.max[0], field.max[2]]].map(c => c[0] * u[0] + c[1] * u[2]);
  let fl = 0;
  for (let k = 0; k <= 10; k++) fl = Math.max(fl, field.floorAt(field.min[0] + (field.max[0] - field.min[0]) * k / 10, field.min[2] + (field.max[2] - field.min[2]) * k / 10));
  return { u, v, into, u0: Math.min(...cs) + m, u1: Math.max(...cs) - m, v0: fl + m, v1: field.waterTop - m };
}

export class Crawl {
  private sim: CrawlSim | null = null;
  private bh: BhCrawlSim | null = null; // R208 S2: Amano and nerite on the behavior crawler (behind ?bh)
  private bkey = '';
  private bhIds = new Set<number>();
  private key = '';
  private homes = new WeakMap<THREE.Object3D, Home>();
  private moved = new Set<THREE.Object3D>();
  private seed = 4242;
  private t = 0;
  reset() { this.sim?.reset(); this.bh?.reset(); this.seed++; this.key = ''; this.bkey = ''; }
  /** R208 S2: an alarm at a point (mm) startles the behavior crawlers. */
  startle(x: number, y: number, z: number, r?: number) { this.bh?.startle(x, y, z, r); }
  private ft = 0;
  private fed = new Set<THREE.Object3D>();
  /** Shrimp perched where they do not crawl (on hardscape, under an overhang): they stay put but keep picking (userData.feeder from build.ts). */
  feed(meshes: THREE.Object3D[], dt: number, on: boolean, paused: boolean) {
    if (!on) { for (const m of this.fed) workClaws(m, 0, 0, 0); this.fed.clear(); return; }
    if (!paused && dt > 0) this.ft += Math.min(dt, 0.2);
    for (const m of meshes) { workClaws(m, 1, this.ft, (m.userData.feeder as { id: number }).id); m.updateMatrixWorld(true); this.fed.add(m); }
  }
  update(meshes: THREE.Object3D[], dt: number, on: boolean, paused: boolean) {
    if (!on || !meshes.length) { this.home(); return; }
    const world = (meshes[0].userData.crawl as CrawlData).world, { field, key: wk } = swimFieldFor(world);
    const L = meshes.some(m => bhOnFor((m.userData.crawl as CrawlData).sid)) ? bhLib() : null; // null while the behavior chunk loads: they keep the old sim for those frames
    const isBh = (m: THREE.Object3D) => { const d = m.userData.crawl as CrawlData; return !!L && !d.spec.plane && !!d.sid && bhOnFor(d.sid) && L.CRAWLERS.includes(d.sid) && d.spec.kind !== 'crab'; };
    const mine = L ? meshes.filter(isBh) : [], old = L ? meshes.filter(m => !isBh(m)) : meshes;
    if (!mine.length) { if (this.bh) { this.bh = null; this.bkey = ''; this.bhIds.clear(); } } else {
      for (const m of mine) this.homeOf(m);
      const bk = mine.map(m => { const s = (m.userData.crawl as CrawlData).spec; return `${s.id}|${s.len}|${s.rest}|${s.home.x},${s.home.y},${s.home.z},${s.home.yaw}`; }).join(';') + '#' + wk;
      if (bk !== this.bkey || !this.bh) {
        const U = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
        const specs = mine.map(m => {
          const d = m.userData.crawl as CrawlData, h = this.homes.get(m)!, n = U.clone().applyQuaternion(h.q), hd = X.clone().applyQuaternion(h.q);
          return { id: d.spec.id, kind: d.sid, sex: d.sex, len: d.spec.len, off: Math.max(3, d.spec.rest), creep: 0, dart: 0, dartEvery: 0, still: 0, rect: true,
            home: { surf: 'floor' as const, x: h.p.x, y: h.p.y, z: h.p.z, n: [n.x, n.y, n.z] as V3, h: [hd.x, hd.y, hd.z] as V3 } };
        });
        this.bh = L!.makeCrawlerSim(specs, L!.buildAffordance(world.S, world.T), this.seed, L!.sharedColony(world.S)); this.bkey = bk; this.bhIds = new Set(specs.map(q => q.id));
      }
      if (!paused && dt > 0) this.bh!.step(Math.min(dt, 0.2));
      for (const m of mine) {
        const d = m.userData.crawl as CrawlData, p = this.bh!.pose(d.spec.id); if (!p) continue;
        m.position.set(p.x, p.y, p.z); m.quaternion.set(p.qx, p.qy, p.qz, p.qw);
        if (d.spec.kind === 'shrimp') { const a = this.bh!.act(d.spec.id); workClaws(m, a.startsWith('graze') || a.startsWith('rest') ? 1 : 0.15, this.t, d.spec.id); }
        else if (d.spec.kind === 'snail') retractSnail(m, p.retract);
        m.updateMatrix(); m.updateMatrixWorld(true);
        const sh = m.userData.shadow as THREE.Object3D | undefined, h = this.homes.get(m)!;
        if (sh && h.sp) { sh.position.set(h.sp.x + p.x - h.p.x, h.sp.y, h.sp.z + p.z - h.p.z); sh.updateMatrixWorld(true); }
        this.moved.add(m);
      }
      this.t += !paused && dt > 0 ? Math.min(dt, 0.2) : 0;
    }
    if (!old.length) return;
    meshes = old;
    const key = meshes.map(m => { const s = (m.userData.crawl as CrawlData).spec; return `${s.id}|${s.len}|${s.kind}|${s.speed}|${s.rest}|${s.plane ? 'p' : ''}|${s.home.x},${s.home.y},${s.home.z},${s.home.yaw}`; }).join(';') + '#' + wk;
    if (key !== this.key || !this.sim) {
      const specs: CrawlSpec[] = [];
      for (const m of meshes) {
        const d = (m.userData.crawl as CrawlData).spec; let plane: CrawlPlane | undefined;
        if (d.plane) { const p = paneOf(field, d.home, d.plane.u, d.plane.v, d.len); if (!p) continue; plane = p; } // a bowl or a relief wall: it stays where it was placed
        specs.push({ ...d, plane });
      }
      this.sim = makeCrawlSim(specs, field, this.seed); this.key = key;
    }
    if (!paused && dt > 0) { this.sim.step(Math.min(dt, 0.2)); this.t += Math.min(dt, 0.2); }
    for (const m of meshes) {
      const d = m.userData.crawl as CrawlData, p = this.sim.pose(d.spec.id); if (!p) continue;
      const h = this.homeOf(m);
      m.position.set(p.x, p.y, p.z);
      if (d.spec.plane) m.quaternion.setFromEuler(_e.set(h.ex, h.ey, p.yaw * D2R, 'YXZ')); // spin about the pane normal
      else m.quaternion.setFromEuler(_e.set(p.roll * D2R, p.yaw * D2R, p.pitch * D2R, 'YXZ'));
      if (d.spec.kind === 'frog') poseLimbs(m, p.hind, p.fore);
      else if (d.spec.kind === 'shrimp') workClaws(m, p.fore, this.t, d.spec.id);
      m.updateMatrix(); m.updateMatrixWorld(true);
      const sh = m.userData.shadow as THREE.Object3D | undefined;
      if (sh && h.sp) { sh.position.set(h.sp.x + p.x - h.p.x, h.sp.y, h.sp.z + p.z - h.p.z); sh.rotation.y = p.yaw * D2R; sh.updateMatrixWorld(true); }
      this.moved.add(m);
    }
  }
  private homeOf(m: THREE.Object3D): Home {
    let h = this.homes.get(m);
    if (!h) { _e.setFromQuaternion(m.quaternion, 'YXZ'); h = { p: m.position.clone(), q: m.quaternion.clone(), sp: (m.userData.shadow as THREE.Object3D | undefined)?.position.clone(), ex: _e.x, ey: _e.y }; this.homes.set(m, h); }
    return h;
  }
  private home() {
    for (const m of this.moved) {
      const h = this.homes.get(m); if (!h) continue;
      if ((m.userData.crawl as CrawlData).spec.kind === 'snail') retractSnail(m, 0);
      if ((m.userData.crawl as CrawlData).spec.kind === 'frog') poseLimbs(m, 0, 0); else if ((m.userData.crawl as CrawlData).spec.kind === 'shrimp') workClaws(m, 0, 0, 0);
      m.position.copy(h.p); m.quaternion.copy(h.q); m.updateMatrix(); m.updateMatrixWorld(true);
      const sh = m.userData.shadow as THREE.Object3D | undefined; if (sh && h.sp) { sh.position.copy(h.sp); sh.updateMatrixWorld(true); }
    }
    this.moved.clear();
  }
}
