// GZ1 (R220): test-only scene `?scene=gz1`: one driftwood branch and one open rock in open water with a syno and an mbuna next to them,
// so a peck can be photographed with nothing in the way. Never saved.
import { bareSetup, defaultScene } from '../scene/defaults';
import { makeItem } from '../scene/items';
import { ensureUids } from '../scene/uid';
import type { Fish, Scene } from '../scene/types';

const IN = 25.4;
export function gz1Scene(): Scene {
  const S = bareSetup();
  S.tank = { L: 36 * IN, H: 16 * IN, D: 18 * IN };
  S.customTank = { name: 'GZ1 peck test tank' };
  S.render.bg = 'blue'; S.render.bgSides = ['back'];
  S.substrate = { ...S.substrate, show: true, type: 'aragonite', fl: 2 * IN, fr: 2 * IN, bl: 2 * IN, br: 2 * IN };
  const T = S.tank;
  S.items = [makeItem(T, 'branch', 1, 5, 330, 230, { size: 430 }), makeItem(T, 'holey', 2, 3, 650, 230, { size: 200 })];
  let fid = 1; const fish = (species: string, x: number, y: number, depth: number): Fish => ({ id: fid++, species, x, y, depth, yaw: 0, pitch: 0, roll: 0, bend: 0 });
  S.fish = [fish('syno', 330, 80, 200), fish('demasoni', 650, 120, 200), ...[[300, 230], [360, 235], [420, 232], [250, 228]].map(([x, d]) => ({ ...fish('bristlenose', x, 150, d), surface: 'hardscape' as const }))];
  ensureUids(S);
  return { ...defaultScene(), name: 'GZ1 peck test tank', tanks: [S] };
}
