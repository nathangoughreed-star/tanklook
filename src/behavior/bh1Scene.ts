// R208 BH-S1: the review tank of the behavior slice (bh1-first-slice.md): 36 x 18 x 16 in (45 gal), 2 in of sand, one cave, one wood piece
// with an overhang, a rock pile with crevices, a root mass, a sword, and the five pilots. Opened by `?scene=bh1`; never saved.
import { bareSetup } from '../scene/defaults';
import { defaultScene } from '../scene/defaults';
import { makeItem } from '../scene/items';
import { addPile } from '../scene/rockPile';
import { ensureUids } from '../scene/uid';
import type { Fish, Scene } from '../scene/types';

const IN = 25.4;
export function bh1Scene(): Scene {
  const S = bareSetup();
  S.tank = { L: 36 * IN, H: 16 * IN, D: 18 * IN };
  S.customTank = { name: 'BH1 review tank (36 x 18 x 16 in)' };
  S.render.bg = 'blue'; S.render.bgSides = ['back'];
  S.substrate = { ...S.substrate, show: true, type: 'aragonite', fl: 2 * IN, fr: 2 * IN, bl: 2 * IN, br: 2 * IN };
  S.camera = { ...S.camera, el: 8 };
  let id = 1;
  const T = S.tank, it = (v: string, seed: number, x: number, depth: number, extra = {}) => makeItem(T, v, id++, seed, x, depth, extra);
  S.items = [
    it('coconut', 3, 150, 260, { size: 190, yaw: 20 }),
    it('branch', 5, 400, 230, { size: 430 }),
    it('spider', 7, 810, 300, { size: 260 }),
    it('sword', 1, 470, 330, { size: 230 }),
    it('anubias', 2, 700, 110, { size: 150 }), it('anubias', 4, 90, 120, { size: 130 }), it('stem', 6, 900, 160, { size: 330 }), // S2 lane A: broad leaves to perch on, stems for the angels
  ];
  addPile(S, id, 11, { x: 640, depth: 190, count: 7, size: 140 }); id += 7; // R212: a rock pile (ring, lid, bridges) with pockets and crevices
  let fid = 1;
  const fish = (species: string, x: number, y: number, depth: number, extra: Partial<Fish> = {}): Fish => ({ id: fid++, species, x, y, depth, yaw: 0, pitch: 0, roll: 0, bend: 0, ...extra });
  S.fish = [
    ...[[300, 120], [340, 90], [520, 100], [560, 140]].map(([x, d], i) => fish('pandacory', x, 70, d, i >= 2 ? { sex: 'f' } : {})), // two females: the males follow them (S5)
    fish('kribensis', 330, 90, 200), fish('kribensis', 300, 90, 215, { sex: 'f' }),
    ...[[780, 270], [840, 330], [880, 290]].map(([x, d]) => fish('kuhli', x, 70, d)),
    fish('peacockgudgeon', 180, 100, 190), fish('peacockgudgeon', 215, 110, 170), fish('peacockgudgeon', 250, 100, 210, { sex: 'f' }), // two males (dominance) and a female (courting, S5)
    fish('bristlenose', 120, 70, 300),
    fish('betta', 600, 200, 120), fish('angel', 850, 300, 200), fish('angel', 900, 320, 230), // S2 lane A
    ...Array.from({ length: 8 }, (_, i) => fish('neon', 420 + (i % 4) * 30, 250 + (i >> 2) * 40, 150 + (i * 23) % 90)), ...Array.from({ length: 6 }, (_, i) => fish('harlequin', 700 + (i % 3) * 35, 330 + (i >> 1) * 25, 120 + (i * 31) % 100)), // V31 (BH4): two old-sim schools to judge their bend, roll and fins
  ];
  // R208 BH-S2 lane B: the surface grazers (otocinclus, Amano shrimp, nerite snails): all on the floor, they walk onto glass, rock and wood themselves
  S.fish.push(...[[300, 110], [340, 130], [390, 100]].map(([x, d], i) => fish('oto', x, 60, d, i === 2 ? { sex: 'f' } : {})), ...[[330, 70], [380, 85], [430, 75]].map(([x, d]) => fish('amano', x, 60, d)),
    ...[[470, 60], [520, 75]].map(([x, d]) => fish('nerite', x, 60, d)));
  { const nd = typeof location !== 'undefined' ? +(new URLSearchParams(location.search).get('danio') ?? 0) : 0; // BH5: ?danio=N replaces the five pilots with N zebra danios in this planted, hardscaped tank (continuous-swimming review of the pulse turn)
    if (nd > 0) S.fish = Array.from({ length: Math.min(40, nd) }, (_, i) => fish('danio', 250 + (i * 83) % 450, 90 + (i * 47) % 250, 80 + (i * 61) % 260)); }
  ensureUids(S);
  return { ...defaultScene(), name: 'BH1 review tank', tanks: [S] };
}
