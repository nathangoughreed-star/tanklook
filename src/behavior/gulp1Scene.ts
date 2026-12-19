// R145 round 2: test-only scene `?scene=gulp1&bhgulp`: a pleco, a bristlenose and two otos on an open sand floor, a paradise fish and a bronze cory
// (first-round reference), nothing above them, so the surface trips can be photographed. Never saved. `window.__clingGulpNow = true` sends every clinger up.
import { bareSetup, defaultScene } from '../scene/defaults';
import { ensureUids } from '../scene/uid';
import type { Fish, Scene } from '../scene/types';

const IN = 25.4;
export function gulp1Scene(): Scene {
  const S = bareSetup();
  S.tank = { L: 36 * IN, H: 16 * IN, D: 18 * IN };
  S.customTank = { name: 'R145 air-gulp test tank' };
  S.render.bg = 'blue'; S.render.bgSides = ['back'];
  S.substrate = { ...S.substrate, show: true, type: 'tsand', fl: 2 * IN, fr: 2 * IN, bl: 2 * IN, br: 2 * IN };
  S.items = [];
  let fid = 1; const fish = (species: string, x: number, y: number, depth: number): Fish => ({ id: fid++, species, x, y, depth, yaw: 0, pitch: 0, roll: 0, bend: 0 });
  S.fish = [fish('pleco', 200, 60, 230), fish('bristlenose', 400, 60, 200), fish('oto', 560, 60, 220), fish('oto', 640, 60, 260), fish('paradisefish', 450, 250, 230), fish('bronzecory', 760, 60, 220)];
  ensureUids(S);
  return { ...defaultScene(), name: 'R145 air-gulp test tank', tanks: [S] };
}
