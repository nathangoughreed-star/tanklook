// R409 royal gramma pilot review tank, `?scene=rg1` (never saved; lazy). New behavior (live for every visitor since 2026-12-17): `?scene=rg1`. Legacy sim: `?scene=rg1&bhsp=none`.
// 36 x 18 x 16 in, 2 in of aragonite, one cave (coconut) and one rock pile with crevices, three royal grammas (two compete for the cave; the rock pile is the second home).
import { bareSetup, defaultScene } from '../scene/defaults';
import { makeItem } from '../scene/items';
import { addPile } from '../scene/rockPile';
import { ensureUids } from '../scene/uid';
import type { Fish, Scene } from '../scene/types';

const IN = 25.4;
export function rg1Scene(): Scene {
  const S = bareSetup();
  S.tank = { L: 36 * IN, H: 16 * IN, D: 18 * IN };
  S.customTank = { name: 'Royal gramma review tank (36 x 18 x 16 in)' };
  S.render.bg = 'blue'; S.render.bgSides = ['back'];
  S.substrate = { ...S.substrate, show: true, type: 'aragonite', fl: 2 * IN, fr: 2 * IN, bl: 2 * IN, br: 2 * IN };
  S.camera = { ...S.camera, el: 6 };
  let id = 1;
  const T = S.tank;
  S.items = [makeItem(T, 'coconut', id++, 3, 250, 250, { size: 200, yaw: 20 })];
  addPile(S, id, 11, { x: 640, depth: 220, count: 7, size: 150 }); id += 7;
  let fid = 1;
  const fish = (species: string, x: number, y: number, depth: number): Fish => ({ id: fid++, species, x, y, depth, yaw: 0, pitch: 0, roll: 0, bend: 0 });
  S.fish = [fish('royalgramma', 300, 160, 200), fish('royalgramma', 330, 180, 230), fish('royalgramma', 600, 200, 200)];
  ensureUids(S);
  return { ...defaultScene(), name: 'Royal gramma review tank', tanks: [S] };
}
