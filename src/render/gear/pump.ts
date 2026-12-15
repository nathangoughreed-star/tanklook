// Air pump, airstone and powerhead / wavemaker. (render/gear3d.ts split per type, lane GM1, 2026-10-29: moved as is, no behaviour change).
import * as THREE from 'three';
import { type PumpProduct, bubblerProduct, type BubblerProduct } from '../../data/gearCatalog';
import { pumpFor, techOf, filterUnits } from '../../scene/tech';
import type { TankSetup } from '../../scene/types';
import { clamp } from '../../scene/physics';
import { UP, V, along, C, hexOr, Frame, Spot, lerp, line, overRim, behind, lineCutout, cutoutY, addJets } from './common';
import { cabinetGear, PUMP_H } from '../../scene/cabinetGear';

export function airPump(f: Frame, u: number, to: THREE.Vector3, bIn: number) {
  const { kit, t } = f, pu = -60, pb = 50, cg = cabinetGear(f.S);
  if (cg?.pumpX != null) { cabinetPump(f, u, to, bIn, cg.pumpX); return; } // in a cabinet: on its floor, the line in through a cut-out in the back panel (lane CB3)
  // on the floor at the back corner, beside the tank (a check valve on its line)
  const xs = f.side === 'left' ? -f.t - 90 : f.T.L + f.t + 90, z = f.P(0, 0, 0).z + pb;
  const pc = V(xs, f.floor + 30, z);
  kit.box('room', pc, 130, 60, 75, C.charcoal, 14, Math.PI / 2);
  for (const k of [-1, 1]) for (const j of [-1, 1]) kit.box('room', pc.clone().add(V(j * 26, -32, k * 50)), 14, 4, 14, C.black, 4);
  const nip = pc.clone().add(V(0, 30, -38));
  kit.rod('room', nip, nip.clone().add(V(0, 6, 0)), 3, C.grey);
  const route = overRim(f, u, to, bIn, f.H - 80, -t - 10);
  const last = route[route.length - 1];
  line(f, [...route, last.clone().add(V(0, -80, -10)), V(xs, f.floor + 80, z - 40), nip.clone().add(V(0, 6, 0))]);
  const cv = route[5]; kit.rod('room', cv.clone().add(V(0, -14, 0)), cv.clone().add(V(0, 14, 0)), 5, C.lightGrey); // check valve
  void pu;
}

/** The pump on the floor of the cabinet at x, its airline down the back of the tank and in through a small cut-out in the back panel. */
function cabinetPump(f: Frame, u: number, to: THREE.Vector3, bIn: number, x: number) {
  const { kit, t } = f, kick = Math.min(70, f.S.stand.height * 0.12), z = -f.T.D * 0.5, cg = cabinetGear(f.S), pc = V(x, f.floor + (cg?.up?.pump ? cg.shelfTop! : kick) + 2 + PUMP_H / 2, z); // R268: or on the open shelf
  kit.box('room', pc, 80, PUMP_H, 130, C.charcoal, 14);
  for (const k of [-1, 1]) for (const j of [-1, 1]) kit.box('room', pc.clone().add(V(j * 26, -PUMP_H / 2 - 1, k * 50)), 14, 4, 14, C.black, 4);
  const nip = pc.clone().add(V(0, PUMP_H / 2, -50));
  kit.rod('room', nip, nip.clone().add(V(0, 6, 0)), 3, C.grey);
  const route = overRim(f, u, to, bIn, f.H - 80, -t - 10), uh = lineCutout(f, u), hy = cutoutY(f);
  const o = behind(f, uh, hy, -12), inside = behind(f, uh, hy, 50);
  const pts = [...route, behind(f, u, (f.H - 80 + hy) / 2, -12), behind(f, uh, hy + 40, -12), o, inside, V(nip.x, nip.y + 30, inside.z + 20), nip.clone().add(V(0, 6, 0))];
  kit.hoseRoutes.push(pts); line(f, pts);
  const cv = route[5]; kit.rod('room', cv.clone().add(V(0, -14, 0)), cv.clone().add(V(0, 14, 0)), 5, C.lightGrey); // check valve
}

export function airstone(f: Frame, sp: Spot) {
  const bp = bubblerProduct(techOf(f.S).pumps?.bubbler);
  if (bp) { bubbler(f, sp, bp); return; }
  const { kit } = f, b = Math.max(26, sp.b ?? 0), u = f.slot(sp.fixed ? sp.u : sp.u + 20, 44, 0, 40, 0, 52, sp.fixed), g = f.ground(u, b);
  kit.put('wet', new THREE.CylinderGeometry(12, 12, 38, 18, 4), C.stone, along(f.P(u, g + 10, b), f.along.clone().add(V(0, 0, 0.3)).normalize(), 0), 0, 0.3);
  bubbles(f, f.P(u, g + 22, b), f.wy, 26, 3);
  airPump(f, u, f.P(u, g + 14, b), b);
}

/** BU1: a real end for the airline (data/gear/bubblers.json), drawn in its own colour, bubbling in its own pattern. */
function bubbler(f: Frame, sp: Spot, bp: BubblerProduct) {
  const { kit } = f, { len, dia } = bp.dimsMm, line_ = bp.layout === 'line', b = Math.max(26, sp.b ?? 0), wide = line_ ? len + 12 : bp.kind === 'disc' ? dia + 8 : 44;
  const u = f.slot(sp.fixed ? sp.u : sp.u + wide / 2, wide, 0, 40, 0, line_ ? 30 : 52, sp.fixed), g = f.ground(u, b), c = hexOr(bp.colors.body, C.stone), r = dia / 2, pt = bp.pattern;
  const at = (du: number, dy: number) => f.P(u + du, g + dy, b);
  const bpos: THREE.Vector3[] = [];
  let feed = at(0, r);
  switch (bp.kind) {
    case 'cylinder': case 'ceramic':
      kit.put('wet', new THREE.CylinderGeometry(r, r, len, 20, 4), c, along(at(0, r), f.along.clone().add(V(0, 0, 0.3)).normalize(), 0), 0, 0.3);
      kit.rod('wet', at(len / 2, r), at(len / 2 + 5, r), 2.2, C.grey, { seg: 8 }); bpos.push(at(0, r * 1.8)); feed = at(len / 2 + 5, r); break;
    case 'ball':
      kit.put('wet', new THREE.SphereGeometry(r, 18, 12), c, new THREE.Matrix4().makeTranslation(...at(0, r).toArray()), 0, 0.3);
      kit.rod('wet', at(r * 0.8, r * 1.1), at(r + 6, r * 1.1), 2.2, C.grey, { seg: 8 }); bpos.push(at(0, r * 2)); feed = at(r + 6, r * 1.1); break;
    case 'disc':
      kit.rod('wet', at(0, 0), at(0, 14), r, c, { seg: 32 }); kit.rod('wet', at(0, 14), at(0, 16), r * 0.8, C.lightGrey, { seg: 32 });
      for (let i = 0; i < (pt.sources ?? 6); i++) { const a = (i / (pt.sources ?? 6)) * Math.PI * 2, x = Math.cos(a) * r * 0.55, z = Math.sin(a) * r * 0.55; bpos.push(at(x, 16).add(f.inward.clone().multiplyScalar(z))); }
      feed = at(r, 6); break;
    default: { // wand / curtain bar: a tube lying along the glass, holes along its top
      const tr = bp.kind === 'wand' ? r : r * 0.5;
      kit.rod('wet', at(-len / 2, tr), at(len / 2, tr), tr, c, { seg: 14 }); kit.rod('wet', at(-len / 2 - 3, tr), at(-len / 2, tr), tr * 1.05, C.black, { seg: 14 }); kit.rod('wet', at(len / 2, tr), at(len / 2 + 3, tr), tr * 1.05, C.black, { seg: 14 });
      const n = pt.sources ?? 12; for (let i = 0; i < n; i++) bpos.push(at(-len / 2 + len * (i + 0.5) / n, tr * 2));
      feed = at(len / 2 + 3, tr);
    }
  }
  // each source is its own stream, so the pattern of the end (one column, a ring, a sheet, a mist) is the sum of them
  const share = 1 / bpos.length, fine = !pt.rings;
  for (const p of bpos) f.kit.streams.push({ p: p.clone(), top: f.wy, rate: Math.max(0.6, pt.per100 * 2.3 * (bpos.length > 1 ? Math.max(share * 2.4, 0.18) : 1)), rmax: pt.rmax, spread: pt.spread, k: airShare(f.S), riseK: pt.rise, ...(fine ? { rings: false } : {}) });
  airPump(f, u, feed, b);
}
const airShare = (S: TankSetup) => { const air = pumpFor(techOf(S), 'airpump'), cols = Math.max(1, airColumns(S)); return air?.airGph ? clamp(air.airGph / (40 * cols), 0.45, 1.4) : 1; };

/** A rising column of bubbles from p to the surface (animated: gear/bubbles.ts). `n` = bubbles per 100 mm of column wide open on a
 *  generic pump (the old still column's density), up to radius rmax; `spread` = how far it wanders by the top, mm. The pump's
 *  strength: a picked air pump's output (gal/h of air) against a generic one's ~40 gal/h, shared by the columns it feeds. */
export function bubbles(f: Frame, p: THREE.Vector3, top: number, n: number, rmax: number, spread = 22) {
  const air = pumpFor(techOf(f.S), 'airpump'), cols = Math.max(1, airColumns(f.S));
  const k = air?.airGph ? clamp(air.airGph / (40 * cols), 0.45, 1.4) : 1;
  // the still column showed n per 100 mm; at 230 mm/s that is n * 2.3 bubbles a second
  f.kit.streams.push({ p: p.clone(), top, rate: n * 2.3, rmax, spread, k });
}

/** A powerhead / wavemaker on the frame's glass at u, aimed into the tank and a little along it. A catalogue pump (lane GP) is drawn
 *  at its listed size (its longest side = the length from the mount to the cage, the middle one = the diameter) and its photo's colours. */
export function powerhead(f: Frame, sp: Spot, big: boolean, prod?: PumpProduct) {
  const dims = prod?.bodyMm ? [prod.bodyMm.w, prod.bodyMm.d, prod.bodyMm.h].sort((a, b) => b - a) : undefined;
  const mc = hexOr(prod?.colors.body, C.charcoal), cc = prod ? mc : C.black, hub = hexOr(prod?.colors.accent, C.grey);
  const { kit } = f, r = dims ? clamp(dims[1] / 2, 12, 45) : big ? 32 : 26, len = dims ? clamp((dims[0] - 10) / 1.5, 24, 150) : big ? 50 : 42, u = f.slot(sp.u, 2 * r + 6, 0, f.H, 0, len + 10, true);
  const y = lerp(f.ground(u, 30) + r + 30, f.wy - r - 20, sp.y ?? 0.7), p0 = f.P(u, y, 0);
  const dir = f.inward.clone().addScaledVector(f.along, f.wall === 'back' ? 0.12 : -0.12).normalize();
  addJets(kit, 'powerhead', prod?.gph ?? (big ? 1500 : 600), p0.clone().addScaledVector(dir, 10 + len), dir); // its current (scene/flow.ts)
  // the magnet mount on the glass, the motor body, the cage with its bars and the propeller hub inside
  kit.put('wet', new THREE.CylinderGeometry(r * 0.85, r * 0.85, 10, 28), C.black, along(p0, dir, 5));
  kit.rod('wet', p0.clone().addScaledVector(dir, 10), p0.clone().addScaledVector(dir, 10 + len * 0.5), r, mc, { seg: 28 });
  const cg = p0.clone().addScaledVector(dir, 10 + len * 0.5), ce = p0.clone().addScaledVector(dir, 10 + len);
  kit.put('wet', new THREE.TorusGeometry(r - 1.5, 1.8, 6, 32), cc, along(ce, dir, 0).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, o = V(Math.cos(a) * (r - 1.5), 0, Math.sin(a) * (r - 1.5)).applyQuaternion(q);
    kit.rod('wet', cg.clone().add(o), ce.clone().add(o), 1.4, cc, { seg: 5 });
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2, o = V(Math.cos(a) * (r - 2), 0, Math.sin(a) * (r - 2)).applyQuaternion(q);
    kit.rod('wet', ce.clone().addScaledVector(o, -0.04), ce.clone().add(o), 1.2, C.black, { seg: 4 });
  }
  kit.rod('wet', cg, cg.clone().addScaledVector(dir, len * 0.3), r * 0.3, hub, { seg: 16, r2: r * 0.2 });
  // the cord, up the glass and over the rim
  kit.tube('room', overRim(f, u, p0.clone().addScaledVector(dir, 12).add(V(0, r * 0.7, 0)), 6, f.top + 30), 2.4, C.black, 0, 6);
}


/** How many bubble columns the air pump feeds: the airstone and each sponge filter. */
function airColumns(S: TankSetup) {
  const t = techOf(S);
  return (t.rows.air === 'airstone' ? 1 : 0) + filterUnits(t).filter(u => u.kind === 'sponge').length;
}
