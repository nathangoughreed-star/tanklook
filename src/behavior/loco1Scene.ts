// BH4 locomotion test tank (`?scene=loco1&bh&fish=<species>`): the bh1 tank size, bare sand, no decor, ONE fish, so ordinary swimming and turns can be measured
// and compared with reference footage without plants, rocks or other fish steering it. Never saved. scripts/bh4-loco.mjs steps it by hand (deterministic).
import { bareSetup, defaultScene } from '../scene/defaults';
import { ensureUids } from '../scene/uid';
import type { Scene } from '../scene/types';

const IN = 25.4;
export function loco1Scene(species = 'danio'): Scene {
  const S = bareSetup();
  S.tank = { L: 36 * IN, H: 16 * IN, D: 18 * IN };
  S.customTank = { name: 'LOCO1 test tank (36 x 18 x 16 in)' };
  S.render.bg = 'blue'; S.render.bgSides = ['back'];
  S.substrate = { ...S.substrate, show: true, type: 'aragonite', fl: 2 * IN, fr: 2 * IN, bl: 2 * IN, br: 2 * IN };
  S.camera = { ...S.camera, el: 8 };
  S.items = [];
  S.fish = [{ id: 1, species, x: 450, y: 220, depth: 230, yaw: 0, pitch: 0, roll: 0, bend: 0 }];
  ensureUids(S);
  return { ...defaultScene(), name: 'LOCO1 test tank', tanks: [S] };
}
