// Density recipes (lane VD4, 2026-11-02; spec research/design/visual-discovery-spec.md sections 03 and 04): an archetype
// (scene/archetypes.ts) + a density (open / balanced / full) + a tank -> the starting scene the discovery flow shows and
// Make It Your Own opens. Density changes ONLY visual amount: the hardscape and plant / coral layers' density stops
// (items.ts `LayerDens`, `STYLES`, drawn by `starterItems`). The tank, its gear, light, background, water, the
// composition (seed + `CompId`) and the focal animals come from one build and stay fixed across the trio, so the person
// chooses density and not lighting or livestock (spec 03 "Art-direction requirement"). No art of its own and no engine
// numbers: the scene is the look's starter set through scapes.ts `scapeSetup`, as Create a look draws it. Archetypes
// without a mapped look stay coming-soon (no recipe).
import { emptyBuild, buildsFor, type Build } from './builds';
import { itemDims, layerOf, LIBRARY, makeItem, seatHook, STYLES } from './items';
import { GARDEN_SEED as SPROUT_SEED, isGardenPiece, isOpenTop } from './openTop';
import { waterY } from './physics';
import { groundHeight } from './terrain';

import { getSpecies } from '../data/species';
import { groupMinimum } from './groupMin';
import { scapeSetup, tintFakes, type PlantMode } from './scapes';
import { eaterSafe } from './eaterSafe';
import { withChoice } from './tech';
import { pieceKg } from './setupsheet';
import { catalogueSizes, fitIn, type AnimalCount } from './tankfit';
import { archetype as archetypeById, type Archetype, type Density } from './archetypes';
import type { TankModel } from '../data/tanks';
import type { Background, CompId, Item, LayerDens, LayoutId, SubstrateBlend, SubstrateType, TankSetup } from './types';

export const DENSITIES: readonly Density[] = ['open', 'balanced', 'full'];
type Stops = Pick<LayerDens, 'hard' | 'plant'>;
type Trio = Record<Density, Stops>;
/** The most hardscape a Full level asks for (stop 2 = the set as designed). Past about 2.8 the starter layers stop adding "a bit more" and start
 *  piling: one level above, rocks go from a few pieces to a wall (VD6, Nathan 2026-11-02), so Full stays within one step of the designed set. */
const HARD_FULL = 2.6;
/** Density slider stops (items.ts DENS_RANGE: -1 one piece .. 2 the set as designed .. 6 far too much) per level. */
const t = (o: [number, number], b: [number, number], f: [number, number]): Trio =>
  ({ open: { hard: o[0], plant: o[1] }, balanced: { hard: b[0], plant: b[1] }, full: { hard: Math.min(f[0], HARD_FULL), plant: f[1] } });

/**
 * The stops per look (spec 04 where it names the archetype; the archetype's own `density` notes otherwise). Balanced is
 * always the set as designed (2 / 2); full stays at or under Packed (4) so dense still reads as the archetype.
 */
const BY_LOOK: Partial<Record<Exclude<LayoutId, 'none'>, Trio>> = {
  // Iwagumi: 3 / 5 / 7 stones (STYLES.iwagumi.stones), a richer stone composition and a fuller carpet, never a jungle
  iwagumi: t([0, 1], [2, 2], [4, 3.5]),
  // Dutch: no hardscape at any level; fuller groups, still distinct streets (not Packed)
  dutch: t([0, 0.5], [2, 2], [2, 3.5]),
  // Blackwater Creek: one main branch / several roots / a tangle of roots, swimming space kept
  blackwater: t([-1, 0], [2, 2], [4, 3]),
  // Underwater Forest: few isolated trees / woodland + clearings / interconnected forest
  forest: t([0, 0.5], [2, 2], [3.5, 3.5]),
  // African Cichlid Rockscape: one stable rock pile / several caves / layered stone end to end
  malawi: t([0, 0.5], [2, 2], [4, 2.5]),
  // coral: separate focal points / spaced colonies / rich cover with safe spacing (coral at Full, not Packed)
  reef: t([1, 0], [2, 2], [2.5, 3]), softreef: t([1, 0], [2, 2], [2.5, 3]), spsreef: t([1, 0], [2, 2], [2.5, 3]), clownnano: t([1, 0], [2, 2], [2.5, 3]),
  // shore and paludarium: the land keeps some structure even when open (animals use it)
  swamp: t([1, 0.5], [2, 2], [3, 3.5]), paludarium: t([1, 0.5], [2, 2], [3, 3.5]),
};
/** Terrarium looks: open never removes hides, climbing or thermal structure (spec 03), so hardscape stays as designed
 *  at open and balanced; open thins only the plants, full adds both. */
const LAND: Trio = t([2, 0.5], [2, 2], [3, 3.5]);
const WATER: Trio = t([0.5, 0.5], [2, 2], [3.5, 3.5]);

/** Fine tan sand (a custom substrate) for the clean tanks that are not white. */
const SAND: SubstrateBlend = { grains: [{ grain: 'sand', color: '#cdb994', share: 100 }], mix: 0 };

/** Per-archetype choices on top of the look: the composition that tells siblings sharing one look apart (fixed across
 *  the trio), and archetypes whose recipe is not the look's own plants. */
interface Tweak {
  comp?: CompId; seed?: number; noPlants?: boolean; dens?: Trio;
  /** Bare and clean presets (lane BC1, 2026-11-02), existing options only: the floor ('bare' = no substrate, bare glass; a type or a custom blend
   *  = plain sand), flat (no hills), the stones kept per level (their sizes as shares of the biggest: one feature rock and pebbles), hides added
   *  per level (stone arches), plants cut to these variants (the few big swords of a showcase). */
  /** Open-top garden (lane OG1): no lid, the water line lowered, and the stem / sword plants grown past it (`overgrow`); `dens` carries the amount per level. */
  openTop?: boolean;
  /** Decor pieces per level (lane DS2): ornament variants placed along the tank, ship first. */
  ornaments?: Record<Density, string[]>;
  /** Artificial plants dyed (pink, red, blue, purple, orange) and an air stone bubbling (lane DS3): the colourful decorative look. */
  tint?: boolean; air?: boolean;
  /** Artificial stems and rosettes kept per level on a 36 in-long tank (scaled by length; moss mats dropped): the decorative look steps up by plants, not only by pieces. */
  fakes?: Record<Density, number>;
  ground?: 'bare' | { type: SubstrateType; custom?: SubstrateBlend }; flat?: boolean; rocks?: Record<Density, number[]>; wood?: Record<Density, number>; caves?: Record<Density, number>; plantsOnly?: string[];
}
const TWEAKS: Record<string, Tweak> = {
  // Themed Scene (lane DS2, 2026-11-13): a sunken pirate ship and a treasure chest on natural gravel, the plants of the planted look around them
  'themed-scene': { seed: 1, ground: { type: 'gravel' },
    ornaments: { open: ['shipwreck'], balanced: ['shipwreck', 'treasurechest'], full: ['shipwreck', 'treasurechest'] } },
  // Castle & Coloured Gravel (lane DS3, 2026-11-13): a resin castle on mixed colour gravel, dyed plastic / silk plants, a bubbling air stone
  'castle-coloured-gravel': { seed: 1, ground: { type: 'clown' }, tint: true, air: true, fakes: { open: 4, balanced: 9, full: 16 }, dens: t([-1, 0.15], [-1, 0.6], [-1, 1.2]), rocks: { open: [], balanced: [], full: [] }, wood: { open: 0, balanced: 0, full: 0 },
    ornaments: { open: ['castle'], balanced: ['castle'], full: ['castle', 'treasurechest'] } },
  // Overflowing Garden: a calm hardscape-forward nature aquascape under an open top; the plant stop sets only how many rim planters and houseplants grow above it (lane OG2)
  'overgrown-garden': { openTop: true, seed: 8, dens: t([1.6, 0.4], [2, 0.9], [2.2, 1.4]) },
  // reef siblings (one 'reef' look): the shape of the rock is the archetype
  'reef-arches': { comp: 'v' }, 'reef-islands': { comp: 'u' },   'mixed-reef': { comp: 'scattered', seed: 2 }, 'blue-glow-reef': { comp: 'mound', seed: 3 },
  // driftwood siblings
  'betta-retreat': { comp: 'side' }, 'puffer-den': { comp: 'mound' }, 'brackish-planted': { comp: 'u' },
  // shore: open mud / beach kept to one side
  'mudskipper-mudflat': { comp: 'side' }, 'fiddler-crab-beach': { comp: 'side', seed: 2 }, 'riverbank-shore': { comp: 'side' },
  'basking-scrubland': { comp: 'mound' }, 'cascade-wall': { comp: 'u' },
  // Big Fish Showcase: bare floor / one rock / sand, rocks and a root, no plants (big fish uproot them)
  'big-fish-showcase': { noPlants: true, dens: t([-1, -1], [-1, -1], [0, -1]), ground: { type: 'custom', custom: SAND }, flat: true, rocks: { open: [], balanced: [1], full: [1, 0.6] } },
  // bare and clean (lane BC1): plain floor, flat, one feature rock; the density only adds a few small companions
  'white-sand-stone': { noPlants: true, dens: t([0, 0], [2, 0], [2.6, 0]), ground: { type: 'white' }, flat: true, rocks: { open: [1], balanced: [1, 0.2, 0.15], full: [1, 0.4, 0.17, 0.14, 0.12, 0.1] } },
  'discus-showcase': { dens: t([0, 0], [1.2, 0.5], [2, 1.2]), ground: { type: 'custom', custom: SAND }, flat: true, plantsOnly: ['sword', 'ozelot'], rocks: { open: [], balanced: [], full: [] }, wood: { open: 1, balanced: 2, full: 2 } },
  'axolotl-den': { dens: t([0, 0], [1, 0.5], [1.6, 1.5]), ground: { type: 'custom', custom: SAND }, flat: true, rocks: { open: [], balanced: [0.5], full: [0.5, 0.3] }, caves: { open: 1, balanced: 2, full: 3 } },
  'stone-wood-sculpture': { noPlants: true, dens: t([0, 0], [1.2, 0], [2.6, 0]), ground: { type: 'custom', custom: SAND }, flat: true, wood: { open: 1, balanced: 1, full: 2 }, rocks: { open: [], balanced: [1, 0.5], full: [1, 0.6, 0.4, 0.3] } },
  'reef-rock-art': { comp: 'mound', flat: true, rocks: { open: [1, 0.65, 0.45], balanced: [1, 0.65, 0.5, 0.35, 0.3], full: [1, 0.7, 0.55, 0.45, 0.35, 0.3, 0.25] } },
  'reef-skyline': { comp: 'scattered', ground: 'bare', rocks: { open: [1, 0.9], balanced: [1, 0.9, 0.8], full: [1, 0.9, 0.8, 0.6, 0.45, 0.35] } },
};

/** The back-glass background each family is drawn on (existing engine options; the person changes it in the editor's Background control). A
 *  COMPLEMENT, not a match (Nathan 2026-11-02): each is chosen against the scene's dominant colours so plants, wood, stone, fish and coral stand out,
 *  dark enough to read the silhouettes and never muddy. The line beside each says what it sets off. */
const FAMILY_BG: Record<string, { bg: Background; color?: string }> = {
  'fw-gardens': { bg: 'blue' },            // green and red stems against deep blue pop more than green on green
  'fw-sculpted': { bg: 'abyss' },          // pale sand, grey stone and tan wood against a blue-to-black fade: a gallery wall
  'fw-wild': { bg: 'black' },              // cichlid blues and yellows, river stone and bark all read cleanest against black
  'fw-minimal': { bg: 'black' },           // white sand and a few stones: the sparest scene gets the strongest contrast
  'fw-playful': { bg: 'black' },           // neon, glow and bright decor against black
  'fw-showcase': { bg: 'blue' },           // orange goldfish, red betta, oscar: warm bodies against deep blue
  'sw-coral': { bg: 'black' },             // coral colours against black
  'sw-fish': { bg: 'blue' },               // orange clowns and yellow tangs against deep blue
  'sw-habitat': { bg: 'abyss' },           // pale sand, green seagrass and kelp against a deep-sea fade
  'sw-sculpted': { bg: 'blue' },           // pale live-rock arches and islands against deep blue
  'sw-glow': { bg: 'black' },              // fluorescent corals and neon against black
  'bk-mangrove': { bg: 'abyss' },          // brown roots and green leaves against a blue-black fade
  'bk-shore': { bg: 'blue' },              // tan mud and sand against deep blue
  'bk-rocky': { bg: 'lightblue' },         // dark rock and shell are the silhouettes here: a light back shows them
  'bk-fish': { bg: 'blue' },               // silver shoals and yellow archers against deep blue
  'bk-planted': { bg: 'black' },           // green fern on brown wood against black
  'te-rainforest': { bg: 'custom', color: '#33223a' }, // greens and bromeliad reds against dark plum, the opposite of green
  'te-desert': { bg: 'custom', color: '#14414a' },     // orange sand and tan rock against deep teal
  'te-woodland': { bg: 'custom', color: '#22303f' },   // bark, moss and red toadstools against slate blue
  'te-climb': { bg: 'black' },             // grey rock, cork and green against black
  'te-botanical': { bg: 'blue' },          // succulent greens and pale pots against deep blue
  'te-creature': { bg: 'blue' },           // tan and brown animals and bark against deep blue
  'pa-waterfall': { bg: 'black' },         // mossy rock, falling water and green against black
  'pa-riverbank': { bg: 'blue' },          // brown mud and green growth against deep blue
  'pa-swamp': { bg: 'custom', color: '#14414a' },      // tea-brown water and cypress against deep teal
  'pa-stream': { bg: 'abyss' },            // grey boulders and moss against a blue-black fade
  'pa-fantasy': { bg: 'black' },           // glow and colour against black
  'pa-creature': { bg: 'blue' },           // green and brown shells and shore against deep blue
};
/** Per-archetype exceptions to its family's background. */
const ARCH_BG: Record<string, { bg: Background; color?: string }> = {
  // QP4 (2026-11-10): one background per quick-preference style, so the style cards (and the Explore candidates for their layouts) read as different places.
  'driftwood-nature': { bg: 'riverscene' }, 'rocky-river-stream': { bg: 'riverscene' }, // Nature / River: a stream-bank photo
  'overgrown-jungle': { bg: 'custom', color: '#12301d' }, 'overgrown-garden': { bg: 'custom', color: '#12301d' }, // Jungle: deep foliage green (never the green / plant-scene presets: the family test keeps those out)
  'iwagumi-stone-garden': { bg: 'grey' },   // Iwagumi: a plain neutral grey wall behind the stones and lawn
  'blackwater-creek': { bg: 'custom', color: '#2a1a0f' }, // Blackwater: tea-dark warm brown, the water's own colour
  'white-sand-stone': { bg: 'white' }, 'stone-wood-sculpture': { bg: 'white' }, // Clean & minimal: plain white
  'mixed-reef': { bg: 'reefscene' }, 'lps-coral-garden': { bg: 'reefscene' }, // classic mixed reef: a reef photo
  'sps-reef': { bg: 'blue' },              // SPS: deep blue, the showpiece colours against open water
  'soft-coral-garden': { bg: 'sand' },    // soft corals: warm natural sand wall, gentle colours
  'reef-rock-art': { bg: 'abyss' }, 'reef-skyline': { bg: 'abyss' }, 'reef-arches': { bg: 'abyss' }, 'reef-islands': { bg: 'abyss' }, // rock sculpture: blue-to-black fade, a gallery wall
  'blue-glow-reef': { bg: 'custom', color: '#1a1033' }, // blue glow: deep violet-black, the fluorescence stands out
  'dutch-garden': { bg: 'black' }, 'planted-community': { bg: 'black' }, // Dutch: black, the stems' colours do the work
  'clownfish-anemone': { bg: 'lightblue' }, // clownfish nano: bright open water
  'dart-frog-rainforest': { bg: 'custom', color: '#16301f' }, 'rainforest-canopy': { bg: 'custom', color: '#16301f' }, // frog jungle / canopy: dark leaf green
  'rocky-desert-canyon': { bg: 'sand' }, 'basking-scrubland': { bg: 'sand' }, // desert: warm sand
  'snake-hideaway': { bg: 'custom', color: '#26262c' }, 'tarantula-burrow': { bg: 'custom', color: '#26262c' }, 'jumping-spider-loft': { bg: 'custom', color: '#26262c' }, // animal hideaway: dark neutral
  'rainforest-waterfall': { bg: 'rockscene' }, 'cascade-wall': { bg: 'rockscene' }, // waterfall: a rock-face photo
  'riverbank-shore': { bg: 'sky' },        // sandy riverbank: open sky
  'cypress-swamp': { bg: 'custom', color: '#1d2a1c' }, // cypress swamp: murky green-brown
  'african-cichlid-rockscape': { bg: 'black' }, // blue and yellow cichlids against black
  'betta-retreat': { bg: 'black' },        // a blue or red betta must not vanish into blue
  'big-fish-showcase': { bg: 'custom', color: '#1d2b3a' },   // an orange or dark oscar against a solid dark blue-slate
};
/** The background an archetype's recipe draws on (a family default; never none, so a render always has one). */
export const recipeBg = (a: Archetype): { bg: Background; color?: string } => ARCH_BG[a.id] ?? FAMILY_BG[a.familyId] ?? { bg: 'black' };
/** A scene with the archetype's background on the back glass. */
export function withBg(a: Archetype, S: TankSetup): TankSetup {
  const { bg, color } = recipeBg(a);
  S.render = { ...S.render, bg, bgSides: ['back'] }; if (color) S.render.bgColor = color; else delete S.render.bgColor;
  if (TWEAKS[a.id]?.openTop) overgrow(S); // every path that dresses a scene for an archetype (the pictures and Make It Your Own) gets the open top
  return S;
}

const land = (a: Archetype) => a.env === 'terrarium';
/** The look an archetype's scene is drawn in (its first mapped look); 'none' (bare) is drawn as plain stones. */
export function recipeLook(a: Archetype): Exclude<LayoutId, 'none'> | undefined {
  const l = a.recipe.looks[0];
  return l === undefined ? undefined : l === 'none' ? 'stones' : l;
}
/** The density stops of one level of an archetype. */
export function recipeDens(a: Archetype, d: Density): Stops {
  const look = recipeLook(a), trio = TWEAKS[a.id]?.dens ?? (land(a) ? LAND : (look && BY_LOOK[look]) ?? WATER);
  return { ...trio[d] };
}

/** The smallest catalogue tank the archetype's own `minGallons` allows (terrariums for terrarium archetypes). */
export function minTank(a: Archetype): TankModel {
  const all = catalogueSizes(land(a)), g = a.tags.minGallons ?? 0;
  return (all.find(c => c.m.ratedGal >= g) ?? all[all.length - 1]).m;
}

/** The animal an archetype is named for, where it has one (the look's pool leads with a community fish otherwise). */
const FOCAL: Record<string, string> = {
  'goldfish-palace': 'goldfish', 'big-fish-showcase': 'oscar', 'betta-retreat': 'betta', 'clownfish-anemone': 'ocellaris',
  'african-cichlid-rockscape': 'labeo', 'blackwater-creek': 'cardinal', 'snake-hideaway': 'ballpython', 'rocky-desert-canyon': 'leopardgecko',
  'basking-scrubland': 'leopardgecko', 'tarantula-burrow': 'chacogoldenknee', 'jumping-spider-loft': 'regaljumper',
  'dart-frog-rainforest': 'dartfrog', 'rainforest-canopy': 'crestedgecko', 'discus-showcase': 'discus', 'axolotl-den': 'axolotl',
};
/** The focal animals that stay fixed across the trio: the archetype's own animal, else the first species of the look's
 *  pool (its headliner), at its recommended minimum group and only if it fits the tank. None when nothing fits, and none
 *  by default for brackish archetypes (their looks' pools are freshwater animals; the brief brings its own). */
export function focalAnimals(a: Archetype, tank: TankModel): AnimalCount[] {
  const look = recipeLook(a), own = FOCAL[a.id];
  const pool = own ? [own] : !look || a.recipe.looks[0] === 'none' || a.water === 'brackish' ? [] : STYLES[look].animals;
  for (const id of pool) {
    const sp = getSpecies(id), n = sp ? groupMinimum(sp)?.n ?? 1 : 0, fit = sp && fitIn([{ species: id, n }], tank);
    if (fit && !fit.fails.length) return [{ species: id, n }];
  }
  return [];
}

/** Hides and climbing: caves (half-logs, burrows) and wood (branches, cork) a terrarium's open level must keep. */
export const shelterCount = (S: TankSetup) => S.items.filter(it => (it.kind === 'cave' && it.variant !== 'planter') || it.kind === 'wood').length;

/** One archetype in one tank, ready for its three densities: the build (tank, gear, animals) every level shares, and the
 *  composition seed the trio is drawn with. */
export interface RecipeBase { archetype: Archetype; tank: TankModel; animals: AnimalCount[]; build: Build; seed: number; scenes: Record<Density, TankSetup>; /** the in-between stops 1 and 3, drawn on first use (`stopScene`) */ mids: (TankSetup | undefined)[] }

/** The bare and clean presets (`Tweak.ground`, `flat`, `rocks`, `caves`, `plantsOnly`) applied to a drawn level. */
function clean(a: Archetype, d: Density, S: TankSetup): void {
  const tw = TWEAKS[a.id]; if (!tw) return;
  const sub = S.substrate;
  if (tw.ground === 'bare') { sub.show = false; S.terrain = { ...S.terrain, on: false }; } // terrain is drawn in the substrate, so bare glass needs it off too
  else if (tw.ground) { sub.type = tw.ground.type; if (tw.ground.custom) sub.custom = { ...tw.ground.custom, grains: tw.ground.custom.grains.map(g => ({ ...g })) }; delete sub.litter; }
  if (tw.flat) { sub.fl = sub.fr = sub.bl = sub.br = Math.round(Math.min(40, S.tank.H * 0.06)); S.terrain = { ...S.terrain, on: false }; }
  if (tw.plantsOnly) S.items = S.items.filter(it => it.kind !== 'plant' || tw.plantsOnly!.includes(it.variant));
  if (tw.rocks || tw.wood) {
    const freeOf = (k: string) => S.items.filter(it => it.kind === k && it.lift <= 1).sort((x, y) => reach(y) - reach(x));
    const stones = freeOf('stone'), woods = freeOf('wood'), keep = new Set<Item>(), factor = new Map<Item, number>();
    const rel = tw.rocks?.[d] ?? stones.map(() => 1), top = stones.length ? reach(stones[0]) : 0;
    stones.slice(0, rel.length).forEach((it, i) => { keep.add(it); const f = top * rel[i] / reach(it); factor.set(it, f); it.size *= f; });
    woods.slice(0, tw.wood?.[d] ?? woods.length).forEach(it => keep.add(it));
    const bases = [...stones, ...woods];
    S.items = S.items.filter(it => {
      if (it.kind === 'stone' && it.lift > 1) return false;       // no stacked stones in a clean tank
      if (bases.includes(it)) return keep.has(it);
      if (it.lift <= 1 || !bases.length) return true;
      // something resting on a piece (coral, a plant): it stays with its piece or goes with it
      const base = bases.reduce((b, c) => Math.hypot(c.x - it.x, c.depth - it.depth) < Math.hypot(b.x - it.x, b.depth - it.depth) ? c : b), f = factor.get(base) ?? 1;
      if (!keep.has(base)) return false;
      if (isHard(it)) { it.size *= f; it.lift *= f; }
      else if (base.kind === 'stone') it.lift = Math.min(it.lift, itemDims(base)[1] * 0.85); // coral from a stack that was dropped sits on the stone's top, not above it
      return true;
    });
  }
  if (tw.fakes) {
    const keep = Math.max(3, Math.round(tw.fakes[d] * S.tank.L / 914)), all = S.items.filter(it => it.kind === 'artificial' && LIBRARY[it.variant]?.fake?.form !== 'mat').sort((x, y) => x.x - y.x);
    const out = new Set(all.filter((_, i) => Math.floor((i + 0.5) * keep / all.length) === Math.floor((i - 0.5 + 1e-9) * keep / all.length) && keep < all.length));
    S.items = S.items.filter(it => (it.kind !== 'artificial') || (LIBRARY[it.variant]?.fake?.form !== 'mat' && !out.has(it)));
  }
  if (tw.tint) tintFakes(S);
  if (tw.air) S.tech = withChoice(S, 'air', 'airstone');
  if (tw.ornaments) {
    const T = S.tank, list = tw.ornaments[d], ship = Math.round(Math.max(150, Math.min(381, T.L * 0.28)));
    list.forEach((v, i) => {
      const id = 1 + Math.max(0, ...S.items.map(x => x.id)), chest = v === 'treasurechest', yaw = chest ? -14 : v === 'castle' ? 0 : 18, size = chest ? Math.round(ship * 0.5) : ship;
      // the spot with the least hardscape under it (the ship leans toward the left-centre, the chest toward the right)
      let best: Item | null = null, bestHit = Infinity;
      for (const fx of chest ? [0.66, 0.74, 0.58, 0.82] : [0.38, 0.3, 0.46, 0.54, 0.22]) for (const fd of chest ? [0.45, 0.35, 0.55, 0.28] : [0.5, 0.42, 0.6, 0.34]) {
        const o = makeItem(T, v, id, 7 + i, T.L * fx, T.D * fd, { size, yaw }), [w, , dp] = itemDims(o);
        const hit = S.items.filter(it => it.kind !== 'plant' && it.kind !== 'artificial' && Math.abs(it.x - o.x) < (w + itemDims(it)[0]) / 2 && Math.abs(it.depth - o.depth) < (dp + itemDims(it)[2]) / 2).length
          + S.items.filter(it => it.kind === 'ornament' && Math.hypot(it.x - o.x, it.depth - o.depth) < (w + itemDims(it)[0]) / 2).length * 3;
        const lane = S.items.filter(it => (it.kind === 'stone' || it.kind === 'wood') && it.depth < o.depth && Math.abs(it.x - o.x) < Math.max(w, dp) / 2 + itemDims(it)[0] / 2 + 0.6 * (o.depth - it.depth) && itemDims(it)[1] > itemDims(o)[1]).length * 2; // hardscape in the front lane hides it too
        if (hit + lane < bestHit) { best = o; bestHit = hit + lane; }
      }
      const o = best!, [w, , dp] = itemDims(o);
      const plantish = (it: Item) => it.kind === 'plant' || it.kind === 'artificial';
      S.items = S.items.filter(it => !plantish(it) || it.lift > 1 || Math.abs(it.x - o.x) > w / 2 + 15 || Math.abs(it.depth - o.depth) > dp / 2 + 15); // no plant grows through the piece
      // the front lane stays clear: no plant taller than the piece stands between it and the front glass (depth grows toward the BACK wall, so the front lane is the smaller depths)
      const hh = itemDims(o)[1], half = Math.max(w, dp) / 2 + 10;
      S.items = S.items.filter(it => !plantish(it) || it.depth >= o.depth || Math.abs(it.x - o.x) > half + itemDims(it)[0] / 2 + 0.6 * (o.depth - it.depth) || itemDims(it)[1] <= hh); // (a wedge that widens toward the glass, so a 3/4 view is clear too)
      S.items.push(o);
    });
  }
  if (tw.caves) {
    const n = tw.caves[d], T = S.tank, size = Math.min(170, T.H * 0.4);
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0.5 : 0.2 + 0.6 * i / (n - 1), id = 1 + Math.max(0, ...S.items.map(x => x.id));
      S.items.push(makeItem(T, 'arch', id, 7 + i, T.L * u, T.D * (0.3 + 0.1 * (i % 2)), { size, yaw: i % 2 ? 160 : 20 }));
    }
  }
}
/** What every level and step gets after its starter set is drawn: the archetype's own cuts, then its background. */
/** Every raised coral back on the rock under it (CF1): the size caps, the weight budget and the step drawing all resize the rock a coral was planned on. */
const reseat = (S: TankSetup) => { seatHook.corals?.(S); seatHook.epiphytes?.(S); return S; }; // EP1: after the pieces were resized or dropped, the tied plants go back onto them (else they float where the old piece was)
/** EP1: a copy handed out, its tied plants seated on the real surface. Only the copy: the search above measures the
 *  unseated scenes, so seating never changes which design a recipe picks. */
const handOut = (S: TankSetup) => { const c = structuredClone(S); seatHook.epiphytes?.(c); return c; };
function finish(a: Archetype, d: Density, S: TankSetup): TankSetup {
  const tw = TWEAKS[a.id] ?? {};
  if (tw.noPlants) S.items = S.items.filter(it => it.kind !== 'plant' && it.kind !== 'artificial');
  if (a.recipe.looks[0] === 'none' && d === 'open') S.items = [];
  clean(a, d, S);
  return withBg(a, S);
}

/** Plants that grow up out of the water (art/plants.ts overflow 'emerge') and so can be grown past the rim of an open tank. */
const EMERGE: ReadonlySet<string> = new Set(['stem', 'stemred', 'ludwigia']);
/** The water line of an open-top garden, as a share of a full tank: a touch lower, so the roots hanging from the rim planters are seen going into the water (lower costs the animals swimming room: the roster plan is made at a full tank). */
export const GARDEN_LEVEL = 0.96;
/** What grows under the water of the garden (Nathan 2026-11-03, with a collage of tanks with houseplants on the rim: a calm aquascape underneath, not a jungle): a few low and mid plants, a carpet, floaters at the surface. No tall straps, no stems (the few emersed ones are added by `overgrow`). */
const UNDER = new Set(['crypt', 'anubias', 'buce', 'fern', 'moss', 'sagittaria', 'carpet', 'frogbit', 'salvinia', 'redroot', 'lettuce']);
/** The houseplants of the rim planters, in the order the planters take them (height as a share of the tank's height at the sparsest stop; the denser stops grow them up to 1.4 times that). */
const HOUSEPLANTS: [string, number][] = [['peacelily', 0.65], ['anthurium', 0.55], ['catpalm', 0.62], ['monstera', 0.55], ['calathea', 0.5], ['begonia', 0.4], ['bamboo', 0.8]];
/** Open top (lanes OG1, OG2): no lid at any level, the water line lowered, and houseplants growing out of planters on the rim with their roots hanging into the water,
 *  as in Nathan's reference: the aquascape under the water stays calm and hardscape-forward; the plant density stop (0.4 .. 1.4) sets only how much grows above the rim
 *  (`p` 0..1): one planter with a peace lily, then planters along the back with palms and anthuriums, then a canopy with vines pouring over the front and down the sides. */
function overgrow(S: TankSetup): void {
  S.lid = 'open';
  S.water.level = Math.min(S.water.level, GARDEN_LEVEL);
  const T = S.tank, depth = waterY(T, S.water.level), p = Math.max(0, Math.min(1, ((S.layout.dens?.plant ?? 0.9) - 0.4) / 1.0));
  S.items = S.items.filter(it => it.kind !== 'plant' || UNDER.has(it.variant) || isGardenPiece(it));
  if (S.items.some(isGardenPiece)) return;
  const id = () => 1 + Math.max(0, ...S.items.map(x => x.id));
  // the planters: wide enough to read from across the room, as many as the tank's length and the stop allow
  const w = Math.max(110, Math.min(230, T.L * 0.17)), pd = w * 0.45, rim = T.H - 8, fit = Math.max(1, Math.floor(T.L * 0.88 / (w * 1.08)));
  const nBack = Math.min(fit, Math.max(1, Math.round((1 + 3.5 * p) * Math.max(0.7, Math.min(1.4, T.L / 800))))), nFront = p < 0.2 ? 0 : p < 0.6 ? 1 : 2, nEnd = p < 0.8 ? 0 : 2;
  const pseed = (i: number) => SPROUT_SEED + 3 * i + 2 + (i % 4 === 3 ? 1 : 0); // black (seed % 3 = 0), every fourth white
  let k = 0, ps = 40;
  const plant = (variant: string, x: number, d: number, size: number, lift: number, extra: Partial<Item> = {}) => {
    const it = makeItem(T, variant, id(), SPROUT_SEED + ps++, x, d, { lift, ...extra }); it.size = Math.round(size); // (a vine is longer than the footprint's cap: set after)
    S.items.push(it); return it;
  };
  const planter = (x: number, d: number, yaw = 0) => {
    const it = makeItem(T, 'planter', id(), pseed(k++), x, d, { size: w, yaw }), ground = groundHeight(S, T, it.x, it.depth);
    it.lift = Math.round(rim - ground); S.items.push(it);
    return { x: it.x, d: it.depth, top: it.lift + 0.4 * w * 1.02 + 4 };
  };
  const grow = 1 + 0.4 * p, jit = (i: number) => 0.9 + 0.2 * ((i * 0.618034) % 1);
  for (let i = 0; i < nBack; i++) {
    const x = nBack === 1 ? T.L * 0.74 : T.L * (0.16 + 0.68 * i / (nBack - 1)), at = planter(x, T.D - pd / 2 - 5);
    const [main, hk] = HOUSEPLANTS[(i + (nBack === 1 ? 0 : 1)) % HOUSEPLANTS.length];
    plant(main, at.x, at.d, T.H * hk * grow * jit(i), at.top);
    // a second, smaller plant beside it once the stop is past the sparsest
    if (p >= 0.25 || nBack === 1) { const [m2, h2] = HOUSEPLANTS[(i + 2) % HOUSEPLANTS.length]; plant(m2, at.x + w * (i % 2 ? -0.28 : 0.28), at.d - pd * 0.1, T.H * h2 * 0.8 * grow * jit(i + 1), at.top); }
    // vines from the back planters trail over the back rim and down the outside of the glass
    if (p >= 0.5 && i % 2 === 0) plant(i % 4 ? 'philodendron' : 'pothos', at.x, at.d, T.H * (0.45 + 0.3 * p), at.top, { yaw: 180 });
  }
  // the vines that hang over the front: a planter at each front corner (the sparsest stop has one small planter and a pothos over the front)
  const tail = (i: number, n: number) => T.H * (0.5 + 0.35 * p) * jit(i + n);
  if (!nFront) { const at = planter(T.L * 0.3, pd / 2 + 5); plant('pothos', at.x, at.d, T.H * 0.4, at.top); }
  else [0.14, 0.86].slice(0, nFront).forEach((fx, i) => { const at = planter(T.L * fx, pd / 2 + 5); plant(i ? 'philodendron' : 'pothos', at.x, at.d, tail(i, 1), at.top); plant('calathea', at.x + w * 0.1, at.d + pd * 0.2, T.H * 0.28 * grow, at.top); });
  // ends of the tank: a planter on each side rim, its vine hanging down the side glass (the yaw turns the vine's out-heading to the side)
  for (let i = 0; i < nEnd; i++) { const left = i === 0, at = planter(left ? pd / 2 + 5 : T.L - pd / 2 - 5, T.D * 0.6, left ? 90 : -90); plant(left ? 'pothos' : 'philodendron', at.x, at.d, tail(i, 5), at.top, { yaw: left ? -90 : 90 }); }
  // perches (Nathan 2026-11-04: "both": plants on rock and wood as well as in planters, as in his reference where wood and rock break the surface): a rock island, a seiryu tower
  // with a flat ledge on top that reaches the rim, houseplants on the ledge with a vine hanging over its edge; and a branching manzanita rising through the surface with a vine tied on at the waterline
  const solve = (variant: string, seed: number, height: number) => height / itemDims({ kind: variant === 'manzanita' ? 'wood' : 'stone', variant, seed, size: 1 })[1]; // the size whose height is `height`
  const island = (x: number, d: number, onTop: [string, number][], vine: string) => {
    const g = groundHeight(S, T, x, d), top = T.H - 6, seed = SPROUT_SEED + ps++;
    let sl = w * 0.9, lh = itemDims({ kind: 'stone', variant: 'ledge', seed: seed + 1, size: sl })[1], baseH = (top - g - 0.92 * lh) / 0.92, size = solve('seiryu', seed, baseH);
    if (size * 0.6 > sl) { sl = size * 0.7; lh = itemDims({ kind: 'stone', variant: 'ledge', seed: seed + 1, size: sl })[1]; baseH = (top - g - 0.92 * lh) / 0.92; size = solve('seiryu', seed, baseH); }
    const base = makeItem(T, 'seiryu', id(), seed, x, d); base.size = Math.round(size); S.items.push(base);
    const cap = makeItem(T, 'ledge', id(), seed + 1, x, d, { size: sl }); cap.size = Math.round(sl); cap.lift = Math.round(0.92 * baseH); S.items.push(cap);
    const seat = cap.lift + 0.92 * lh + 4;
    onTop.forEach(([v, h], i) => plant(v, x + (i - (onTop.length - 1) / 2) * sl * 0.3, d - sl * 0.05 * i, T.H * h * grow, seat));
    plant(vine, x, d + sl * 0.1, T.H * (0.4 + 0.3 * p), seat);
  };
  if (p >= 0.25) island(T.L * 0.3, T.D * 0.5, [['anthurium', 0.4], ['begonia', 0.3]], 'philodendron');
  if (p >= 0.75) island(T.L * 0.68, T.D * 0.55, [['monstera', 0.4]], 'pothos');
  if (p >= 0.5) { // the wood: a manzanita through the surface, a pothos tied on just above the waterline, its vines running up the twigs
    const x = T.L * 0.5, d = T.D * 0.45, g = groundHeight(S, T, x, d), seed = SPROUT_SEED + ps++;
    const wood = makeItem(T, 'manzanita', id(), seed, x, d); wood.size = Math.round(solve('manzanita', seed, 0.95 * T.H - g)); S.items.push(wood);
    plant('pothos', x + 20, d + 12, T.H * 0.9, Math.round(depth - g + 12));
  }
  // a few emersed stems standing in the water, breaking the surface at the denser stops (the reference tanks have a handful)
  const stems = Math.round(4 * p) + (p >= 0.25 ? 1 : 0);
  for (let i = 0; i < stems; i++) {
    const u = (i * 0.618034 + 0.2) % 1;
    S.items.push(makeItem(T, ['ludwigia', 'stemred', 'stem', 'ludwigia'][i % 4], id(), SPROUT_SEED + 80 + i, T.L * (0.2 + 0.6 * u), T.D * (0.55 + 0.25 * ((i * 0.37) % 1))));
  }
  for (const it of S.items) {
    if (it.kind !== 'plant' || !EMERGE.has(it.variant)) continue;
    const want = depth * (1.1 + 0.4 * p) * (0.8 + 0.4 * (((it.seed * 2654435761) >>> 0) % 1000) / 1000);
    let lo = 0.05, hi = 1;
    for (let q = 0; q < 14; q++) { const m = (lo + hi) / 2; (itemDims({ ...it, growth: m })[1] < want ? lo = m : hi = m); }
    it.growth = Math.round(hi * 1000) / 1000;
  }
}

function draw(a: Archetype, b: Build, seed: number, d: Density): TankSetup {
  const tw = TWEAKS[a.id] ?? {}, setup = structuredClone(b.setup);
  setup.layout = { ...setup.layout, seed, comp: tw.comp ?? 'any' };
  delete setup.layout.plantSeed; delete setup.layout.animalSeed;
  const mode: PlantMode = a.recipe.plantMode ?? 'live';
  const S = scapeSetup(b, recipeLook(a)!, mode, setup, { dens: recipeDens(a, d) });
  return finish(a, d, S);
}
/** The trio reads as a progression: each level visibly fuller than the one before (by `margin`, a share of the level
 *  below), and a terrarium's open level keeps every hide and climb the balanced one has. */
function progresses(a: Archetype, s: Record<Density, TankSetup>, margin: number) {
  const [o, b, f] = DENSITIES.map(d => coverOf(s[d]));
  return o * (1 + margin) < b && b * (1 + margin) < f && (!land(a) || shelterCount(s.open) >= shelterCount(s.balanced));
}
/** The most the covered share of the tank by hardscape may rise from one level to the next (see `coverOf`: boxes, a relative measure). */
export const COVER_STEP = 0.3;
/** The largest side of a hardscape piece, mm. */
const reach = (it: Item) => Math.max(...itemDims(it));
export const isHard = (it: Item) => layerOf(it) === 'hard' && !isGardenPiece(it); // (the garden's own rock island and wood are placed to reach the rim: no resizing)
/**
 * Rock weight budget (lane RK1, Nathan 2026-11-03: eleven dragon stones in a 60 gal breeder came to ~450 lb and $1,797 of a $1,000 set-up).
 * Real rockwork runs about 1-2.5 lb per gallon of tank (glass, stand and floor load, and a rock pile is bought by the pound). Per family:
 * rock-pile looks (Malawi, coast, creek, reef rock art, Iwagumi...) sit at `HEAVY_LB` at Balanced, everything else (live-rock reef, planted, terrarium) at `LIGHT_LB`; Open is
 * `LB_STEP.open` of it, Full `LB_STEP.full`, never above `LB_CAP`. A level over its budget is brought down by shrinking all its stones and caves
 * together (weight goes as size cubed), so the large / mid / small mix and the cover steps stay; nothing is dropped. Never grown.
 */
export const HEAVY_LB = 2.0, LIGHT_LB = 1.4, LB_CAP = 3.0;
export const LB_STEP: Record<Density, number> = { open: 0.55, balanced: 1, full: 1.4 };
const HEAVY = new Set(['african-cichlid-rockscape', 'brackish-rocky-coast', 'boulder-creek', 'rocky-river-stream', 'iwagumi-stone-garden', 'reef-rock-art', 'reef-skyline', 'stone-wood-sculpture', 'rocky-desert-canyon']);
/** The most hardscape weight (lb per gallon of tank) an archetype's level may have. */
export const lbBudget = (a: Archetype, d: Density) => Math.min(LB_CAP, (HEAVY.has(a.id) ? HEAVY_LB : LIGHT_LB) * LB_STEP[d]);
const rockLb = (S: TankSetup) => S.items.filter(it => isHard(it) && (it.kind === 'stone' || it.kind === 'cave')).reduce((t, it) => t + pieceKg(it), 0) * 2.2046;
function fitWeight(a: Archetype, d: Density | [Density, Density], S: TankSetup): void {
  const gal = S.tank.L * S.tank.H * S.tank.D / 3.785e6 * 0.93, max = (Array.isArray(d) ? (lbBudget(a, d[0]) * 0.65 + lbBudget(a, d[1]) * 0.35) : lbBudget(a, d)) * gal;
  const rocks = S.items.filter(it => isHard(it) && it.kind !== 'wood'), top = rocks.filter(it => it.lift <= 1).sort((x, y) => reach(y) - reach(x))[0];
  const scale = (set: Item[], f: number) => { for (const it of set) { it.size *= f; it.lift *= f; } };
  // the biggest stone is the level's feature and the step to the next level: shrink the rest first (down to 40 % of their size), then everything
  for (let k = 0; k < 6 && rockLb(S) > max; k++) {
    const others = rocks.filter(it => it !== top), wTop = top ? pieceKg(top) * 2.2046 : 0, wOther = rockLb(S) - wTop;
    if (others.length && wOther > 0 && k < 3) scale(others, Math.max(0.4, Math.pow(Math.max(0.05, (max - wTop) / wOther), 1 / 3)));
    else scale(rocks, Math.pow(max / rockLb(S), 1 / 3) * 0.995);
  }
}
/** The most a piece may grow from one level to the next (its longest side, as a share of the biggest piece the lower levels have). */
export const PIECE_GROWTH = 1.25;
/** With no hardscape below, the biggest piece a level may add, as a share of the tank height (a first accent, not a wall). */
const FIRST_PIECE = 0.3;
/** A preset's listed rock sizes (`Tweak.rocks`) against the biggest stone as it now stands (the caps may have brought it down); what rests on a shrunk stone is lowered with it. */
function relSizes(a: Archetype, d: Density, S: TankSetup): void {
  const rel = TWEAKS[a.id]?.rocks?.[d]; if (!rel) return;
  const free = S.items.filter(it => it.kind === 'stone' && it.lift <= 1 && !isGardenPiece(it)).sort((x, y) => reach(y) - reach(x)); if (!free.length) return;
  const top = reach(free[0]), factor = new Map<Item, number>();
  free.forEach((it, i) => { const f = Math.min(1, top * (rel[i] ?? 1) / reach(it)); factor.set(it, f); it.size *= f; });
  for (const it of S.items) {
    if (it.lift <= 1) continue;
    const base = free.reduce((b, c) => Math.hypot(c.x - it.x, c.depth - it.depth) < Math.hypot(b.x - it.x, b.depth - it.depth) ? c : b), f = factor.get(base) ?? 1;
    it.lift *= f; if (isHard(it)) it.size *= f;
  }
}
/** Which way an archetype's rock mix leans (Nathan 2026-11-02): few big stones, mostly mid-small, or both. */
type Lean = 'large' | 'small' | 'both';
const LEAN: Record<string, Lean> = { 'iwagumi-stone-garden': 'large', 'rocky-river-stream': 'small', 'boulder-creek': 'small', 'brackish-rocky-coast': 'small', 'african-cichlid-rockscape': 'large', 'stone-wood-sculpture': 'large' };
const hashOf = (id: string) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const leanOf = (a: Archetype): Lean => LEAN[a.id] ?? (['large', 'both', 'small'] as const)[hashOf(a.id) % 3];
/** Share of a level's free stones in each size tier (large / mid / small): Open = a few large + mid, Balanced = a mix, Full = many small + a few large. */
const TIERS: Record<Density, [number, number, number]> = { open: [0.5, 0.35, 0.15], balanced: [0.2, 0.4, 0.4], full: [0.12, 0.23, 0.65] };
/** Tier sizes as a share of the level's biggest stone (a band each, so two stones of one tier still differ). */
const TIER_SIZE: [number, number][] = [[0.9, 1], [0.5, 0.65], [0.27, 0.35]];
/** The fewest free stones a level needs for a size spread to mean anything (fewer = a hero and an accent, left as drawn). */
export const MIX_MIN = 4;
/**
 * Piece sizes follow a spread, not one repeated size: the level's stones, biggest first, are dealt into large / mid / small tiers by `TIERS` (leaning to
 * larger or smaller by archetype) and set to a size in the tier's band of the biggest stone, which stays the biggest and so keeps `PIECE_GROWTH` and
 * the cover step. Stones stacked on another go with the one beneath.
 */
function mixSizes(a: Archetype, d: Density | 'mid', S: TankSetup, cap: number, o: { B?: number; tiers?: [number, number, number] } = {}) {
  const free = S.items.filter(it => it.kind === 'stone' && it.lift <= 1 && !isGardenPiece(it)).sort((x, y) => reach(y) - reach(x));
  if (free.length < MIX_MIN || TWEAKS[a.id]?.rocks) return; // a preset that lists its own rock sizes keeps them
  const lean = leanOf(a), n = free.length, B = o.B ?? (d === 'open' ? reach(free[0]) : Math.min(cap, reach(free[0]) * PIECE_GROWTH)); // a fuller level may bring its biggest stone up to the growth limit
  let [pl, pm, ps] = o.tiers ?? TIERS[d as Density];
  if (lean === 'large') { pl *= 1.4; ps *= 0.8; } else if (lean === 'small') { pl *= 0.6; ps *= 1.15; }
  const tot = pl + pm + ps, nl = Math.max(1, Math.round(n * pl / tot)), ns = Math.min(n - nl - 1, Math.round(n * ps / tot)), h = hashOf(a.id + d);
  const factor = new Map<Item, number>();
  free.forEach((it, i) => {
    const tier = i < nl ? 0 : i < n - ns ? 1 : 2, [lo, hi] = TIER_SIZE[tier], j = ((h + i * 2654435761) >>> 0) % 1000 / 1000;
    const f = B * (i === 0 ? 1 : lo + (hi - lo) * j) / reach(it);
    factor.set(it, f); it.size *= f;
  });
  for (const it of S.items) {
    if (it.lift <= 1 || layerOf(it) !== 'hard' || isGardenPiece(it)) continue;
    const base = free.reduce((b, c) => Math.hypot(c.x - it.x, c.depth - it.depth) < Math.hypot(b.x - it.x, b.depth - it.depth) ? c : b), f = factor.get(base) ?? 1;
    it.size *= f; it.lift *= f;
  }
}
/**
 * The starter layers re-roll their pieces at every stop, so one stop up can swap a few small stones for a single huge one or add a whole rock
 * wall (Nathan 2026-11-02: a planted tank with no rock at Open and Balanced had boulders over half the tank at Full). A level reads as the
 * same scape a bit fuller only when its pieces are the same size as the level below's, so the pieces of a fuller level are brought down to
 * `PIECE_GROWTH` times the biggest piece below (`FIRST_PIECE` of the tank height where there is none): counts still rise, scale does not jump.
 * Anything stacked on a shrunk piece is lowered with it.
 */
function evenScale(a: Archetype, s: Record<Density, TankSetup>, mix = true): Record<Density, TankSetup> {
  // stones and the other pieces (wood, caves) are capped each against their own kind below: a stone must not grow to the size of a branch
  const kinds = [(it: Item) => it.kind === 'stone', (it: Item) => it.kind !== 'stone'], below = [0, 0];
  for (const d of DENSITIES) {
    const S = s[d], capOf = (k: number) => below[k] > 0 ? below[k] * PIECE_GROWTH : S.tank.H * FIRST_PIECE;
    const capTo = () => kinds.forEach((of, k) => {
      const hard = S.items.filter(it => isHard(it) && of(it)), cap = capOf(k), t = Math.max(0, ...hard.map(reach));
      if (d !== 'open' && t > cap) { const f = cap / t; for (const it of hard) { const m = reach(it) > cap ? cap / reach(it) : 1; it.size *= m; it.lift *= f; } }
    });
    capTo(); if (mix) { mixSizes(a, d, S, capOf(0)); capTo(); }
    relSizes(a, d, S);
    fitWeight(a, d, S);
    // a still-too-big step in covered share (a rock group where there was one stone): drop the biggest new pieces, and anything stacked on them, until it is gradual
    const share = (T: TankSetup) => coverOf({ ...T, items: T.items.filter(isHard) }), prev = d === 'full' ? s.balanced : d === 'balanced' ? s.open : undefined;
    if (prev && d !== 'open') {
      const base = share(prev), n0 = prev.items.filter(isHard).length;
      while (share(S) - base > COVER_STEP && S.items.filter(isHard).length > n0) {
        const big = S.items.filter(it => isHard(it) && it.lift <= 1).sort((x, y) => reach(y) - reach(x))[0]; if (!big) break;
        S.items = S.items.filter(it => it !== big && !(isHard(it) && it.lift > 1 && Math.abs(it.x - big.x) < reach(big) && Math.abs(it.depth - big.depth) < reach(big)));
      }
    }
    reseat(S);
    kinds.forEach((of, k) => { below[k] = Math.max(below[k], ...S.items.filter(it => isHard(it) && of(it)).map(reach), 0); });
  }
  return s;
}
/** No seed progresses: the one whose smaller step between levels is the biggest (else the archetype's own). */
function bestStep(trios: Record<Density, TankSetup>[], seeds: number[], own: number): number {
  const gap = (t: Record<Density, TankSetup>) => Math.min(coverOf(t.balanced) - coverOf(t.open), coverOf(t.full) - coverOf(t.balanced));
  const i = trios.reduce((b, t, k) => gap(t) > gap(trios[b]) ? k : b, 0);
  return gap(trios[i]) > 0 ? seeds[i] : own;
}
/** Composition seeds tried, after the archetype's own (seed 1 = the set as designed). */
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/**
 * The shared build, then the trio. A starter set is a random draw, and at one seed a sparser level can happen to cover
 * more than a fuller one (a carpet patch landing big); the density step must show a real progression, so the trio is
 * drawn at the first seed (the archetype's own first) where each level is clearly fuller than the last, else where it is
 * fuller at all, else at the archetype's own seed. The seed is one composition for all three levels.
 */
export function recipeBase(a: Archetype | string, tank: TankModel, animals?: AnimalCount[], now = Date.now()): RecipeBase | undefined {
  const arch = typeof a === 'string' ? archetypeById(a) : a;
  if (!arch || arch.support === 'coming-soon' || !recipeLook(arch)) return undefined;
  const roster = animals ?? focalAnimals(arch, tank);
  const build = roster.length ? buildsFor(roster, tank, now)[2] : emptyBuild(tank, now);
  if (isOpenTop(arch)) build.setup.lid = 'open';
  const own = TWEAKS[arch.id]?.seed ?? 1, seeds = [own, ...SEEDS.filter(s => s !== own)];
  // the size spread comes first; a composition where it leaves the levels no fuller than each other (a tank with almost no stone) keeps the plain caps instead
  const trio = (seed: number, mix: boolean) => evenScale(arch, { open: draw(arch, build, seed, 'open'), balanced: draw(arch, build, seed, 'balanced'), full: draw(arch, build, seed, 'full') }, mix);
  const tried = new Map<string, Record<Density, TankSetup>>(), at = (s: number, mix = true) => { const k = `${s}:${mix}`; return tried.get(k) ?? (tried.set(k, trio(s, mix)), tried.get(k)!); };
  const pick = (mix: boolean) => seeds.find(s => progresses(arch, at(s, mix), 0.08)) ?? seeds.find(s => progresses(arch, at(s, mix), 0));
  const seedMixed = pick(true), seedPlain = seedMixed === undefined ? pick(false) : undefined, mixed = seedPlain === undefined;
  const seed = seedMixed ?? seedPlain ?? bestStep(seeds.map(s => at(s, true)), seeds, own);
  const scenes = at(seed, mixed);
  for (const d of Object.keys(scenes) as Density[]) eaterSafe(scenes[d], roster.map(r => r.species)); // B-12: a plant-eater tank is drawn with only what survives it (Whole tank, Fill Plants, the style sheet)
  return { archetype: arch, tank, animals: roster, build, seed, scenes, mids: [undefined, undefined] };
}

/** The density slider's stops: 0 Open, 2 A Bit of Both (Balanced), 4 Full, and a step between each pair. */
export const STOPS = 5;
export type Stop = 0 | 1 | 2 | 3 | 4;
export const STOP_OF: Record<Density, Stop> = { open: 0, balanced: 2, full: 4 };
/** The named level a stop belongs to: its own, or for the steps between, the one nearer the middle (the saved `density`). */
export const densityOfStop = (s: number): Density => s <= 0 ? 'open' : s >= 4 ? 'full' : s === 1 ? 'open' : s === 3 ? 'full' : 'balanced';
const lerp = (x: number, y: number, t: number) => x + (y - x) * t;
const hardShare = (T: TankSetup) => coverOf({ ...T, items: T.items.filter(isHard) });
/**
 * The step between two named levels (stop 1 = Open..Balanced, 3 = Balanced..Full), same build, seed and composition. Its layer stops sit part way between
 * its neighbours'; the draw is then brought between them like the named levels are: each kind's biggest piece about the geometric mean of its neighbours'
 * (never past the upper one), the same size spread, hardscape cover no higher than the upper level's. A random draw can still land outside its neighbours'
 * total cover, so positions along the way are tried and the first strictly between them wins (else the nearest).
 */
function drawMid(base: RecipeBase, i: 1 | 3): TankSetup {
  const a = base.archetype, [lo, hi] = i === 1 ? ['open', 'balanced'] as const : ['balanced', 'full'] as const, L = base.scenes[lo], H = base.scenes[hi];
  const cl = coverOf(L), ch = coverOf(H), kinds = [(it: Item) => it.kind === 'stone', (it: Item) => it.kind !== 'stone'];
  const maxOf = (S: TankSetup, k: number) => Math.max(0, ...S.items.filter(it => isHard(it) && kinds[k](it)).map(reach));
  const tiers = TIERS[lo].map((x, j) => (x + TIERS[hi][j]) / 2) as [number, number, number];
  const make = (t: number) => {
    const dl = recipeDens(a, lo), dh = recipeDens(a, hi);
    const tw = TWEAKS[a.id] ?? {}, setup = structuredClone(base.build.setup);
    setup.layout = { ...setup.layout, seed: base.seed, comp: tw.comp ?? 'any' }; delete setup.layout.plantSeed; delete setup.layout.animalSeed;
    const S = scapeSetup(base.build, recipeLook(a)!, a.recipe.plantMode ?? 'live', setup, { dens: { hard: lerp(dl.hard, dh.hard, t), plant: lerp(dl.plant, dh.plant, t) } });
    finish(a, lo, S);
    kinds.forEach((of, k) => {
      const lm = maxOf(L, k), hm = maxOf(H, k), own = maxOf(S, k), want = lm > 0 && hm > 0 ? Math.sqrt(lm * hm) : hm * 0.8, cap = hm || S.tank.H * FIRST_PIECE;
      if (!own) return;
      const m = Math.min(cap, want) / own;
      for (const it of S.items) if (isHard(it) && of(it)) { it.size *= m; it.lift *= m; }
      if (k === 0) mixSizes(a, 'mid', S, cap, { B: Math.min(cap, want), tiers });
    });
    relSizes(a, lo, S);
    fitWeight(a, [lo, hi], S);
    // the upper level was brought down by its own weight budget: this step's biggest stone must not end up above it
    const over = maxOf(S, 0) / Math.max(1, maxOf(H, 0));
    if (over > 1) for (const it of S.items) if (isHard(it) && it.kind !== 'wood') { it.size /= over; it.lift /= over; }
    const n0 = L.items.filter(isHard).length;
    while (hardShare(S) > hardShare(H) && S.items.filter(isHard).length > n0) {
      const big = S.items.filter(it => isHard(it) && it.lift <= 1).sort((x, y) => reach(y) - reach(x))[0]; if (!big) break;
      S.items = S.items.filter(it => it !== big && !(isHard(it) && it.lift > 1 && Math.abs(it.x - big.x) < reach(big) && Math.abs(it.depth - big.depth) < reach(big)));
    }
    return reseat(S);
  };
  // the first position whose total cover sits strictly between its neighbours'; else the one nearest to between them
  const off = (S: TankSetup) => Math.max(0, cl - coverOf(S), coverOf(S) - ch) + (coverOf(S) === cl || coverOf(S) === ch ? 1e-6 : 0);
  let best: TankSetup | undefined, bestOff = Infinity;
  for (const t of [0.5, 0.45, 0.55, 0.4, 0.6, 0.35, 0.65, 0.3, 0.7, 0.25, 0.75, 0.2, 0.8, 0.15, 0.85]) {
    const S = make(t), o = off(S);
    if (o < bestOff) { best = S; bestOff = o; }
    if (o === 0) break;
  }
  if (bestOff === 0) return best!;
  // no position landed between them (two levels almost as full as each other): the upper level, thinned until its cover is half way, so the step is nested in it
  const S = structuredClone(H), target = (cl + ch) / 2, area = (it: Item) => { const [l, h, w] = itemDims(it); return l * w + l * h; };
  const plants = S.items.filter(it => !isHard(it)).sort((x, y) => area(y) - area(x));
  while (coverOf(S) > target && plants.length) S.items = S.items.filter(it => it !== plants.shift());
  for (let k = 0; k < 8 && coverOf(S) > target; k++) for (const it of S.items) if (isHard(it)) { it.size *= 0.85; it.lift *= 0.85; }
  return reseat(coverOf(S) > cl && coverOf(S) < ch ? S : best!);
}
/** The layer stops of any slider stop 0..4: the named levels' own, the steps between half way. */
export function recipeDensAt(a: Archetype, stop: number): Stops {
  const x = Math.max(0, Math.min(4, stop)) / 2, i = Math.min(1, Math.floor(x)), t = x - i, [lo, hi] = [DENSITIES[i], DENSITIES[i + 1]], dl = recipeDens(a, lo), dh = recipeDens(a, hi);
  return { hard: lerp(dl.hard, dh.hard, t), plant: lerp(dl.plant, dh.plant, t) };
}
/** The scene of one slider stop 0..4 (a copy). The three named stops come with the base; the two between are drawn here, once. */
export function stopScene(base: RecipeBase, stop: number): TankSetup {
  const s = Math.max(0, Math.min(4, Math.round(stop)));
  if (s % 2 === 0) return handOut(base.scenes[s === 0 ? 'open' : s === 2 ? 'balanced' : 'full']);
  const k = s === 1 ? 0 : 1;
  if (!base.mids[k]) { const m = drawMid(base, s as 1 | 3); eaterSafe(m, base.animals.map(r => r.species)); base.mids[k] = m; }
  return handOut(base.mids[k]!);
}

/** The starting scene of an archetype at a density (a copy: the base can hand it out again). */
export const sceneAt = (base: RecipeBase, d: Density): TankSetup => handOut(base.scenes[d]);

/** `recipeScene(archetype, density, tank)`: the starting scene, or undefined for an archetype without a look (coming soon). */
export function recipeScene(a: Archetype | string, d: Density, tank: TankModel, animals?: AnimalCount[], now = Date.now()): TankSetup | undefined {
  const base = recipeBase(a, tank, animals, now);
  return base && sceneAt(base, d);
}
/** All three densities on one build (what the density step shows side by side). */
export function recipeTrio(a: Archetype | string, tank: TankModel, animals?: AnimalCount[], now = Date.now()): Record<Density, TankSetup> | undefined {
  const base = recipeBase(a, tank, animals, now);
  return base && { open: sceneAt(base, 'open'), balanced: sceneAt(base, 'balanced'), full: sceneAt(base, 'full') };
}

/** Visual amount, 0..1: the share of the floor the items cover seen from above, and of the front glass they fill seen
 *  from the front, averaged (a coarse grid, overlaps counted once, boxes not shapes: a relative measure for comparing the
 *  densities of one scene). */
export function coverOf(S: TankSetup): number {
  const { L, H, D } = S.tank, N = 64, top = new Uint8Array(N * N), front = new Uint8Array(N * N);
  const mark = (g: Uint8Array, x0: number, x1: number, y0: number, y1: number) => {
    const i0 = Math.max(0, Math.floor(x0 * N)), i1 = Math.min(N - 1, Math.floor(x1 * N)), j0 = Math.max(0, Math.floor(y0 * N)), j1 = Math.min(N - 1, Math.floor(y1 * N));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) g[j * N + i] = 1;
  };
  for (const it of S.items) {
    const [l0, h, w0] = itemDims(it), turn = Math.abs(Math.sin(it.yaw * Math.PI / 180)), l = l0 + (w0 - l0) * turn, w = w0 + (l0 - w0) * turn;
    mark(top, (it.x - l / 2) / L, (it.x + l / 2) / L, (it.depth - w / 2) / D, (it.depth + w / 2) / D);
    mark(front, (it.x - l / 2) / L, (it.x + l / 2) / L, Math.max(0, it.lift) / H, (Math.max(0, it.lift) + h) / H);
  }
  const share = (g: Uint8Array) => g.reduce((a, v) => a + v, 0) / g.length;
  return (share(top) + share(front)) / 2;
}
