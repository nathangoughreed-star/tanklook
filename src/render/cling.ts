// Clingers, the viewer's side (R92): runs the cling sim (scene/clingSim.ts) for otocinclus, bristlenose and hillstream loaches
// against the shared collision field and puts each fish's pose (a quaternion that follows the surface) on its mesh.
// Same rules as roam.ts / crawl.ts: the placed spot is the truth, remembered per mesh and put back when the motion is off.
import * as THREE from 'three';
import { swimFieldFor, type SwimWorld } from './swimWorld';
import { makeClingSim, type ClingSim, type ClingSpec } from '../scene/clingSim';
import { bhOnFor, gulpOn } from '../behavior/params';
import { GulpTrips } from './clingGulp';
import { gulpFor } from '../scene/fishBehavior';
import { hasTankLight } from '../scene/roomlight';
import { bhLib } from '../behavior/lazy';
import type { CrawlSim } from '../behavior/crawlSim';
import { hookCalm } from './swim';

/** What build.ts leaves on a clinger's mesh. */
export interface ClingData { spec: ClingSpec; world: SwimWorld }
interface Home { p: THREE.Vector3; q: THREE.Quaternion; sp?: THREE.Vector3 }

export class Cling {
  private sim: ClingSim | null = null;
  private crawl: CrawlSim | null = null;
  private ckey = '';
  private key = '';
  private homes = new WeakMap<THREE.Object3D, Home>();
  private moved = new Set<THREE.Object3D>();
  private seed = 777;
  private gulps = new GulpTrips(); // R145: surface trips, behind ?bhgulp
  reset() { this.sim?.reset(); this.seed++; this.key = ''; this.gulps.reset(); }
  /** R208 S4: an alarm at a point (mm) clamps the crawler down. */
  startle(x: number, y: number, z: number, r?: number) { this.crawl?.startle(x, y, z, r); }
  update(meshes: THREE.Object3D[], dt: number, on: boolean, paused: boolean) {
    if (!on || !meshes.length) { this.home(); return; }
    const world = (meshes[0].userData.cling as ClingData).world, wf = swimFieldFor(world);
    // R208 S3: the bristlenose runs on the new surface crawler when the behavior switch is on; the other clingers keep the cling sim
    const L = meshes.some(m => bhOnFor((m.userData.cling as ClingData).spec.kind)) ? bhLib() : null; // null while the behavior chunk loads: the pleco keeps the old cling sim for those frames
    const isCrawler = (m: THREE.Object3D) => !!L && bhOnFor((m.userData.cling as ClingData).spec.kind) && L.CRAWLERS.includes((m.userData.cling as ClingData).spec.kind ?? '');
    const mine = meshes.filter(isCrawler), old = meshes.filter(m => !isCrawler(m));
    const key = old.map(m => { const s = (m.userData.cling as ClingData).spec, h = s.home; return `${s.id}|${s.len}|${s.off}|${s.creep}|${h.surf}|${h.x},${h.y},${h.z}`; }).join(';') + '#' + wf.key;
    if (key !== this.key || (old.length && !this.sim)) { this.sim = old.length ? makeClingSim(old.map(m => (m.userData.cling as ClingData).spec), wf.field, this.seed) : null; this.key = key; }
    const ckey = mine.map(m => { const s = (m.userData.cling as ClingData).spec, h = s.home; return `${s.id}|${s.len}|${s.off}|${h.x},${h.y},${h.z}`; }).join(';') + '#' + wf.key;
    if (ckey !== this.ckey || (mine.length && !this.crawl)) { this.crawl = mine.length ? L!.makeCrawlerSim(mine.map(m => (m.userData.cling as ClingData).spec), L!.buildAffordance(world.S, world.T), this.seed, L!.sharedColony(world.S)) : null; this.ckey = ckey; }
    if (!paused && dt > 0) { this.sim?.step(Math.min(dt, 0.2)); this.crawl?.step(Math.min(dt, 0.2)); }
    const gulp = gulpOn(), W = typeof window !== 'undefined' ? window as unknown as { __clingGulpNow?: boolean } : null, force = gulp && !!W?.__clingGulpNow; // dev / screenshots: send every clinger up now
    if (force) W!.__clingGulpNow = false;
    for (const m of meshes) {
      const d = m.userData.cling as ClingData, crawler = mine.includes(m), p0 = crawler ? this.crawl?.pose(d.spec.id) : this.sim?.pose(d.spec.id); if (!p0) continue;
      const p = { ...p0 };
      if (gulp) { const g = gulpFor(d.spec.kind ?? '', true, !hasTankLight(d.world.S.light)); if (g && force) this.gulps.force(d.spec.id, p, d.spec.len, wf.field); if (g) this.gulps.step(d.spec.id, p, d.spec.len, g.perHour, wf.field, paused ? 0 : Math.min(dt, 0.2)); }
      let h = this.homes.get(m); if (!h) { h = { p: m.position.clone(), q: m.quaternion.clone(), sp: (m.userData.shadow as THREE.Object3D | undefined)?.position.clone() }; this.homes.set(m, h); }
      m.position.set(p.x, p.y, p.z); m.quaternion.set(p.qx, p.qy, p.qz, p.qw);
      if (crawler) { if (!m.userData.crawlHooked) { hookCalm(m); m.userData.crawlHooked = true; } m.userData.calm = 0; m.userData.breath = (p as { breath?: number }).breath ?? 0; m.userData.flare = (p as { flare?: number }).flare ?? 0; m.userData.fanned = false; } // no tail wag while attached; the mouth works
      m.updateMatrix(); m.updateMatrixWorld(true);
      const sh = m.userData.shadow as THREE.Object3D | undefined; // the contact shadow follows along the floor
      if (sh && h.sp) { sh.position.set(h.sp.x + p.x - h.p.x, h.sp.y, h.sp.z + p.z - h.p.z); sh.updateMatrixWorld(true); }
      this.moved.add(m);
    }
  }
  private home() {
    for (const m of this.moved) {
      const h = this.homes.get(m); if (!h) continue;
      m.position.copy(h.p); m.quaternion.copy(h.q); if (m.userData.crawlHooked) { m.userData.calm = 1; m.userData.breath = 0; m.userData.flare = 0; } m.updateMatrix(); m.updateMatrixWorld(true);
      const sh = m.userData.shadow as THREE.Object3D | undefined; if (sh && h.sp) { sh.position.copy(h.sp); sh.updateMatrixWorld(true); }
    }
    this.moved.clear();
  }
}
