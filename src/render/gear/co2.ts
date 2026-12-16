// CO2 regulator, cylinder and drop checker. (render/gear3d.ts split per type, lane GM1, 2026-10-29: moved as is, no behaviour change).
import * as THREE from 'three';
import { backdropDepth, clamp } from '../../scene/physics';
import { co2MistOn } from '../../scene/co2mistFlag';
import { MIST, mistSnapshot, mistGeometry } from './co2MistStatic';
import { cabinetGear } from '../../scene/cabinetGear';
import { GearPick, V, along, C, DROP_COLOURS, Frame, GearWall, Spot, lerp, sucker, line, overRim, behind, lineCutout, cutoutY } from './common';

/** `f` is the wall the diffuser hangs on; `fr` gives the frame of any wall (the drop checker picks its own glass, far from the diffuser; the line and cylinder run from the back frame). */
export function co2(f: Frame, sp: Spot, level: GearPick['co2'], fr: (w: GearWall) => Frame, inline = false) {
  const mist = co2MistOn();
  let staticMist = false; // BB3: the one merged part of the still mist, left out of the selection box
  const { kit, t } = f, bk = fr('back'), b = 26, g0 = f.ground(sp.u, b);
  // diffuser low under the filter's outlet: a glass cup round a white ceramic disc, on a glass stem with a suction cup
  const y = lerp(g0 + 40, f.wy - 60, sp.y ?? 0.15), u = f.slot(sp.u, 40, y - 40, y + 40, 0, 50, sp.fixed);
  const c = f.P(u, y, b);
  if (!inline) { // an in-line diffuser or reactor on the canister's return stands in for this one (lane IL1): nothing in the tank but the filter's own outflow
  kit.rod('clear', c.clone().add(V(0, -8, 0)), c.clone().add(V(0, 10, 0)), 15, C.glass, { base: 0.1, seg: 24 });
  kit.rod('wet', c.clone().add(V(0, 6, 0)), c.clone().add(V(0, 8, 0)), 13, C.white, { seg: 24 });
  kit.tube('clear', [c.clone().add(V(0, -8, 0)), c.clone().add(V(0, -18, 0)), f.P(u, y - 18, 8), f.P(u, y + 30, 6)], 3, C.glass, 0.12, 8);
  sucker(f, u, y + 10, 4);
  // the fine mist rising from the disc toward the outlet's flow
  const drift: [number, number] = [f.along.x * 45 + f.inward.x * 15, f.along.z * 45 + f.inward.z * 15], top = Math.min(f.wy - 20, c.y + MIST.column);
  if (mist) { // the default since BB4 (R363), BB1's animated mist: one animated stream, grains about 0.02-0.07 in, rising about 3 in/s, carried along the glass by the flow, gone by about 12 in up
    kit.streams.push({ p: c.clone().add(V(0, 12, 0)), top, rate: MIST.rate, rmax: MIST.rmax, spread: MIST.spread, k: 1, mist: { rise: MIST.rise, drift } });
  } else { // BB3 (R361): with ?co2mist=0 the mist is a frozen snapshot of that same stream (gear/co2MistStatic.ts), as dense as the animated one, merged into the clear gear mesh: no draw call
    const grains = mistSnapshot(c.clone().add(V(0, 12, 0)), top, drift);
    if (grains.length) { kit.put('clear', mistGeometry(grains), 0xd6ebf5, undefined, 0.03); staticMist = true; }
  }
  }
  const skipBox = (bk: 'clear' | 'wet', n: number) => kit.parts[bk].slice(-n).forEach(g => kit.lines.add(g)); // parts that are not the diffuser: the selection box leaves them out (lane GD1)
  if (staticMist) skipBox('clear', 1); // the static mist
  // the line up out of the tank, the bubble counter outside the rim, down to the cylinder
  const route = inline ? [f.P(u, f.H - 10, -t - 18), f.P(u, f.H - 60, -t - 18)] : overRim(f, u, f.P(u, y + 30, 6), 6, f.H - 60, -t - 18); // an in-line unit's CO2 line starts outside the glass, at the hose
  line(f, route, 0xc9d6d8);
  const bc = route[route.length - 1];
  kit.rod('clear', bc.clone().add(V(0, -60, 0)), bc.clone(), 10, C.glass, { base: 0.1, seg: 18 });
  kit.rod('clear', bc.clone().add(V(0, -58, 0)), bc.clone().add(V(0, -22, 0)), 8.5, 0xcfe8ee, { base: 0.35, seg: 18 });
  skipBox('clear', 2); // the bubble counter, outside the rim
  kit.rod('room', bc, bc.clone().add(V(0, 6, 0)), 10.5, C.black, { seg: 18 });
  const cg = cabinetGear(f.S), inStand = f.S.stand.show && !cg?.co2Beside; // a cabinet's gear row decides the place (scene/cabinetGear.ts)
  const cyl = inStand ? V(cg?.co2X ?? bk.P(clamp(bk.T.L * 0.7, 80, bk.T.L - 80), 0, 0).x, f.floor + (cg?.up?.co2 ? cg.shelfTop! : 0), -f.T.D * 0.5) : V(f.side === 'left' ? -f.t - 110 : f.T.L + f.t + 110, f.floor, -f.T.D + 100);
  const ch = Math.min(430, (inStand ? f.top - f.floor : 600) - 140);
  kit.rod('room', cyl, cyl.clone().add(V(0, ch - 60, 0)), 68, C.black, { seg: 28 });
  kit.rod('room', cyl.clone().add(V(0, ch - 60, 0)), cyl.clone().add(V(0, ch, 0)), 68, C.black, { seg: 28, r2: 20 });
  const rg = cyl.clone().add(V(0, ch + 30, 0));
  kit.rod('room', cyl.clone().add(V(0, ch, 0)), rg, 14, C.brass, { seg: 16 });
  kit.box('room', rg, 70, 34, 34, C.brass, 4);
  for (const k of [-1, 1]) {
    const gp = rg.clone().add(V(k * 36, 18, 0));
    kit.put('room', new THREE.CylinderGeometry(22, 22, 12, 24), C.black, along(gp, V(0, 0, 1), 0));
    kit.put('glow', new THREE.CircleGeometry(19, 24), C.gauge, new THREE.Matrix4().makeTranslation(gp.x, gp.y, gp.z + 6.2));
  }
  kit.box('room', rg.clone().add(V(0, 0, 38)), 34, 34, 40, C.black, 5); // solenoid
  // down the back of the tank, then (in a cabinet) in through a grommeted hole in its back panel to the regulator (lane CB1)
  const b0 = bc.clone().add(V(0, -60, 0)), st = f.S.stand, cab = inStand && (st.style === 'cabinet' || st.style === 'custom');
  if (cab) {
    const ub = (b0.x - bk.P(0, 0, 0).x) * bk.along.x, uh = lineCutout(bk, ub), hy = cutoutY(f), o = behind(bk, uh, hy, -12), inn = behind(bk, uh, hy, 50); // a cut-out in the back panel for the line (lane CB3)
    const pts = [b0, b0.clone().add(V(0, -40, -6)), behind(bk, ub, (f.H - 140 + hy) / 2, -12), behind(bk, uh, hy + 40, -12), o, inn, V(rg.x, hy - 30, inn.z + 25), rg.clone().add(V(0, 40, 30))];
    kit.hoseRoutes.push(pts); line(f, pts, 0xc9d6d8);
  } else {
    const low = V(b0.x, f.top - 60, b0.z - 10);
    line(f, [b0, b0.clone().add(V(0, -40, -6)), V(b0.x, f.top + 30, b0.z - 10), low, V(rg.x, f.top - 80, low.z + 40), rg.clone().add(V(0, 40, 30))], 0xc9d6d8);
  }
  // drop checker (lane GM8): on glass, never on a 3D backdrop, as far from the diffuser as the tank allows (plan view), mid-depth to low
  const bd3 = backdropDepth(f.S.backdrop, f.T) > 0, T = f.T, Db = T.D - backdropDepth(f.S.backdrop, T);
  const cands: { f: Frame; u: number; d: number }[] = [];
  for (const w of ['back', 'left', 'right'] as GearWall[]) {
    if (w === 'back' && bd3) continue;
    const cf = fr(w);
    for (const u of w === 'back' ? [60, T.L - 60] : [Db * 0.5, Db * 0.25]) {
      const p0 = cf.P(u, 0, 0); cands.push({ f: cf, u, d: Math.hypot(p0.x - c.x, p0.z - c.z) - (w === 'back' ? 0 : 0.01 * u) });
    }
  }
  cands.sort((a, b) => b.d - a.d);
  const cd = cands[0], cf = cd.f, ud = cf.slot(cd.u, 40, f.wy * 0.3, f.wy * 0.8, 0, 50), g1 = cf.ground(ud, 10), yd = g1 + (f.wy - g1 - 50) * 0.4, pd = cf.P(ud, yd, 22);
  kit.lathe('clear', [[0, 30], [8, 29], [13, 22], [15, 10], [15, 0], [14, -1]], pd, V(0, 1, 0), C.glass, 0.1, 24);
  kit.lathe('clear', [[0, 2], [13.5, 2], [13.5, 8], [10, 12], [0, 12]], pd, V(0, 1, 0), DROP_COLOURS[level ?? 'ok'], 0.62, 24);
  kit.tube('clear', [pd.clone().add(V(0, 30, 0)), pd.clone().add(V(0, 44, 0).addScaledVector(cf.inward, -6)), cf.P(ud, yd + 44, 6)], 2.5, C.glass, 0.12, 8);
  skipBox('clear', 3);
  sucker(cf, ud, yd + 44, 6);
  skipBox('clear', 1);
}
