// LO2 (R327) review tank for `?beatpolicy` (`?scene=lo2&bhsp=kribensis&lo2pace=platy:2.2,angel:4.5`): bare sand, six platy (poeciliids, steady body-caudal cruisers) and three angelfish (labriform / mixed-fin), plus ONE kribensis
// that only exists to open the mixed sim (`bhsp=kribensis`, so the others stay in the old swim sim where the flag lives). `lo2pace` (scene/swimPace.ts) raises the cruise speed of a species so the fixture holds fish above
// 0.8 BL/s (the platy) and above 2.5 BL/s (the angelfish), the speeds where the policy acts. A review fixture, never saved, nothing here is a default.
import { bareSetup, defaultScene } from '../scene/defaults';
import { ensureUids } from '../scene/uid';
import type { Scene } from '../scene/types';

const IN = 25.4;
export function lo2Scene(): Scene {
  const S = bareSetup();
  S.tank = { L: 36 * IN, H: 16 * IN, D: 18 * IN };
  S.customTank = { name: 'LO2 beat-policy review tank (36 x 18 x 16 in)' };
  S.render.bg = 'blue'; S.render.bgSides = ['back'];
  S.substrate = { ...S.substrate, show: true, type: 'aragonite', fl: 2 * IN, fr: 2 * IN, bl: 2 * IN, br: 2 * IN };
  S.camera = { ...S.camera, el: 8 };
  S.items = [];
  const kinds = ['platy', 'platy', 'platy', 'platy', 'platy', 'platy', 'angel', 'angel', 'angel', 'kribensis'];
  S.fish = kinds.map((species, i) => ({ id: i + 1, species, x: 200 + (i * 83) % 520, y: 180 + (i * 47) % 160, depth: 120 + (i * 61) % 200, yaw: (i * 53) % 360, pitch: 0, roll: 0, bend: 0 }));
  ensureUids(S);
  return { ...defaultScene(), name: 'LO2 beat-policy review tank', tanks: [S] };
}
