// Aquascape items (scene v9): the library of placeable rocks, wood, caves and plants, the pure shape skeletons the
// renderer builds them from (so placement code can find a branch to tie a fern to without three.js), and the starter
// sets that replace the old fixed layouts. All sizes physical (mm): a bigger tank gets more pieces, not bigger ones.
import { aquariumOnly } from '../scope';
import { drawnUids, itemKey } from './uid';
import { rng } from '../art/paint';
import { PLANT3D, PLANT_ASPECT, grownSize, growthLen, growthOf, isCarpet, isClump, isFloat, isPatch, type PlantType } from '../art/plants';
import { fitItems, fitInputs, gateFits, plantFit } from './plantfit';
import { backdropDepth, clamp, clearOfWall, D2R } from './physics';
import { bowlDims, bowlRadius, clampIn, footprint, shapeOf } from './shape';
import { clampGround, groundHeight, radialTerrain, type Ground } from './terrain';
import type { CompId, HardStyle, Item, ItemKind, LayerDens, LayoutId, Tank, TankSetup } from './types';
import { genWood, isGenWood, tallK, woodBox, type Limb } from './hardgen';

/** `salt`: offered in a saltwater tank only (live rock, corals). */
export interface Variant { kind: ItemKind; label: string; hint: string; size: number; min: number; max: number; salt?: true; fake?: Fake;
  /** limestone: dissolves, so it raises pH and hardness (right for rift lakes and brackish water, wrong for soft or blackwater tanks; lane BL1) */ hardens?: true }
/** Artificial plants (lane P4, 2026-10-20): the material (silk: soft fabric leaves that drape; plastic: stiff, glossy,
 *  moulded) and the form. They never grow, need no light, CO2 or fertiliser and take up no nitrate: a decoration bought once. */
export type FakeTint = 'pink' | 'purple' | 'red' | 'blue' | 'orange';
/** `tint` (lane DS3): a dyed colour instead of the greens, as sold (pink, purple, red, blue, orange silk and plastic plants). */
export interface Fake { mat: 'silk' | 'plastic'; form: 'stem' | 'rosette' | 'mat'; tint?: FakeTint }
/** An artificial plant's width per height (a mat: its height per width). */
export const FAKE_ASPECT: Record<Fake['form'], number> = { stem: 0.5, rosette: 0.95, mat: 0.2 };
export const isFake = (it: Pick<Item, 'kind'>) => it.kind === 'artificial';
export const LIBRARY: Record<string, Variant> = {
  river: { kind: 'stone', label: 'River stone', hint: 'Smooth, rounded, brown-grey.', size: 110, min: 15, max: 600 },
  seiryu: { kind: 'stone', label: 'Seiryu', hint: 'Upright blue-grey crag with pale veins.', size: 130, min: 20, max: 600 },
  dragon: { kind: 'stone', label: 'Dragon stone', hint: 'Clay-brown, pitted with holes.', size: 140, min: 20, max: 600 },
  holey: { kind: 'stone', label: 'Texas holey limestone', hint: 'Pale cream limestone, pitted and riddled with holes; buffers pH and hardness up (rift lakes, not soft water).', size: 140, min: 20, max: 600, hardens: true },
  lace: { kind: 'stone', label: 'Lace rock', hint: 'Dark grey-brown, rough and lacy with fine holes; a limestone, so it buffers pH and hardness up.', size: 130, min: 20, max: 600, hardens: true },
  lava: { kind: 'stone', label: 'Lava rock', hint: 'Dark red-brown, rough and porous.', size: 90, min: 15, max: 500 },
  shale: { kind: 'stone', label: 'Iron-stained shale', hint: 'Dark blue-grey broken chunks and slabs with flat fractured faces, streaked gold and rust where the iron has oxidised.', size: 140, min: 20, max: 600 },
  slate: { kind: 'stone', label: 'Slate', hint: 'Flat layered slab; stack them into ledges.', size: 150, min: 30, max: 600 },
  ledge: { kind: 'stone', label: 'Rock ledge', hint: 'A thick flat slab with a level top: lift it and set it against the glass or the 3D wall as a shelf.', size: 200, min: 60, max: 600 },
  liverock: { kind: 'stone', label: 'Live rock', hint: 'Porous reef rock crusted with pink and purple coralline algae; stack it and set corals on it.', size: 180, min: 30, max: 600, salt: true },
  branch: { kind: 'wood', label: 'Driftwood branch', hint: 'A rising trunk with side branches.', size: 380, min: 80, max: 1500 },
  spider: { kind: 'wood', label: 'Spider wood', hint: 'Thin pale roots spreading from a knot.', size: 320, min: 80, max: 1200 },
  manzanita: { kind: 'wood', label: 'Manzanita', hint: 'A red-brown tree that forks into fine twigs. Size = height.', size: 300, min: 80, max: 1200 },
  mopani: { kind: 'wood', label: 'Mopani', hint: 'A chunky two-tone piece, dark and honey.', size: 200, min: 60, max: 800 },
  malaysian: { kind: 'wood', label: 'Malaysian driftwood', hint: 'Dense, dark and heavy: a gnarled body with stubby, broken-off limbs. Sinks at once; tints the water a little.', size: 300, min: 80, max: 1000 },
  redmoor: { kind: 'wood', label: 'Redmoor root', hint: 'A red-brown root with many fine, twisting roots reaching out and up.', size: 400, min: 100, max: 1200 },
  cholla: { kind: 'wood', label: 'Cholla wood', hint: 'The hollow skeleton of a cholla cactus: a tube cut through with a lattice of holes (shrimp love it). Size = length.', size: 180, min: 60, max: 450 },
  climb: { kind: 'wood', label: 'Climbing branch', hint: 'A thin, dry, pale branch, leaning or upright, for frogs and lizards to perch on. Size = length.', size: 400, min: 100, max: 1200 },
  corkflat: { kind: 'wood', label: 'Cork bark flat', hint: 'A curved slab of cork bark: lay it over as a shelter, or stand it up as a panel to climb. Size = length.', size: 300, min: 80, max: 900 },
  corktube: { kind: 'wood', label: 'Cork tube', hint: 'A hollow cork round: lay it down as a hide, or stand it up as a climbing volume. Size = length.', size: 250, min: 60, max: 800 },
  arch: { kind: 'cave', label: 'Stone arch', hint: 'A rock arch to swim through.', size: 170, min: 50, max: 600 },
  planter: { kind: 'cave', label: 'Rim planter', hint: 'Open-top tanks: a riparium planter that sits on the glass edge, filled with clay pebbles (hydroton) for a houseplant (peace lily, anthurium, pothos, philodendron, cat palm, calathea). Its roots hang down into the water; the crown and leaves stay in the air, never under water. Size = width; raise it to the rim.', size: 170, min: 80, max: 400 },
  tube: { kind: 'cave', label: 'Clay tube', hint: 'A terracotta spawning tube (plecos, cichlids).', size: 130, min: 40, max: 400 },
  coconut: { kind: 'cave', label: 'Coconut cave', hint: 'Half a coconut shell with a doorway.', size: 110, min: 50, max: 250 },
  halflog: { kind: 'cave', label: 'Half-log hide', hint: 'Half a hollow log, bark outside, open at both ends: a hide for frogs, geckos and other small animals.', size: 200, min: 60, max: 500 },
  dish: { kind: 'cave', label: 'Water dish (ceramic)', hint: 'A shallow glazed bowl holding clear water: a drinking and soaking dish for reptiles, amphibians and small mammals. Size = width.', size: 120, min: 40, max: 400 },
  stonedish: { kind: 'cave', label: 'Water dish (stone)', hint: 'A shallow bowl of grey stone holding clear water: a drinking dish or a feeding bowl. Size = width.', size: 120, min: 40, max: 400 },
  shipwreck: { kind: 'ornament', label: 'Sunken sailing ship', hint: 'A three-masted wooden ship settled on the bottom, canvas in tatters. Size = hull length: typical products are 6 in (small), 10 in (medium) and 15 in (large).', size: 254, min: 100, max: 900 },
  castle: { kind: 'ornament', label: 'Resin castle', hint: 'A moulded resin castle: corner towers with battlements and cone roofs, a keep, and a gate arch fish swim through. Size = width: typical products are 6 in (small), 10 in (medium) and 14 in (large).', size: 254, min: 100, max: 700 },
  treasurechest: { kind: 'ornament', label: 'Treasure chest', hint: 'An oak sea chest with iron bands, lid open on a heap of gold coins. Size = width.', size: 110, min: 50, max: 300 },
  fern: { kind: 'plant', label: 'Java fern', hint: 'Grows on wood and rock.', size: 150, min: 30, max: 450 },
  anubias: { kind: 'plant', label: 'Anubias', hint: 'Grows on wood and rock.', size: 90, min: 25, max: 300 },
  sword: { kind: 'plant', label: 'Amazon sword', hint: 'A big rosette.', size: 250, min: 50, max: 600 },
  grass: { kind: 'plant', label: 'Vallisneria', hint: 'Tall grass-like leaves.', size: 280, min: 40, max: 900 },
  stem: { kind: 'plant', label: 'Stem plant', hint: 'Upright stems of paired green leaves.', size: 220, min: 40, max: 900 },
  stemred: { kind: 'plant', label: 'Red stem plant', hint: 'Upright stems, red toward the top.', size: 220, min: 40, max: 900 },
  crypt: { kind: 'plant', label: 'Cryptocoryne', hint: 'A low rosette of wavy bronze-green leaves (C. wendtii).', size: 110, min: 30, max: 300 },
  buce: { kind: 'plant', label: 'Bucephalandra', hint: 'A small, slow rhizome plant for wood and rock: dark leaves with a blue or wine cast.', size: 70, min: 20, max: 200 },
  rotala: { kind: 'plant', label: 'Rotala', hint: 'A fine-leaved stem plant with pink tops.', size: 240, min: 40, max: 900 },
  ludwigia: { kind: 'plant', label: 'Ludwigia', hint: 'A stem plant with broad oval leaves, deep red at the top.', size: 220, min: 40, max: 900 },
  balansae: { kind: 'plant', label: 'Crypt balansae', hint: 'Tall, narrow crinkled leaves for the back.', size: 320, min: 60, max: 700 },
  ozelot: { kind: 'plant', label: "Echinodorus 'Ozelot'", hint: 'A mid-sized sword with maroon-spotted leaves.', size: 200, min: 50, max: 500 },
  sagittaria: { kind: 'plant', label: 'Dwarf sagittaria', hint: 'A low run of grassy tufts that spreads into a lawn.', size: 70, min: 30, max: 150 },
  moss: { kind: 'plant', label: 'Java moss', hint: 'A low mound of moss: on the ground, or raise it onto wood or rock.', size: 45, min: 15, max: 150 },
  marimo: { kind: 'plant', label: 'Marimo moss ball', hint: 'A soft green ball of algae (Aegagropila): sits loose on the substrate, alone or a few together. Size = height.', size: 40, min: 15, max: 120 },
  redroot: { kind: 'plant', label: 'Red root floaters', hint: 'Small round leaves floating at the water line, red roots hanging below.', size: 200, min: 60, max: 600 },
  salvinia: { kind: 'plant', label: 'Salvinia', hint: 'Floating chains of cupped oval leaves at the water line.', size: 200, min: 60, max: 600 },
  frogbit: { kind: 'plant', label: 'Amazon frogbit', hint: 'Round glossy leaves floating at the water line, long fine roots hanging below.', size: 200, min: 70, max: 700 },
  lettuce: { kind: 'plant', label: 'Water lettuce', hint: 'Pale velvety rosettes floating at the water line, feathery roots below.', size: 250, min: 90, max: 700 },
  lotus: { kind: 'plant', label: 'Tiger lotus', hint: 'Broad red leaves blotched dark maroon; grown on, it sends lily pads up to the surface.', size: 120, min: 40, max: 250 },
  carpet: { kind: 'plant', label: 'Carpet patch', hint: 'A low carpet plant.', size: 160, min: 60, max: 400 },
  // land plants (lane T2): for terrariums, grown above the water
  pothos: { kind: 'plant', label: 'Pothos', hint: 'Terrarium: long vines of gold-streaked heart leaves that climb, trail along the ground and hang off wood. Size = vine length.', size: 450, min: 80, max: 1800 },
  bromeliad: { kind: 'plant', label: 'Bromeliad', hint: 'Terrarium: a stiff rosette with a red heart; raise it onto wood or cork like an epiphyte.', size: 150, min: 50, max: 320 },
  tropfern: { kind: 'plant', label: 'Tropical fern', hint: 'Terrarium: arching fronds of fine leaflets, a soft midground mass.', size: 260, min: 60, max: 480 },
  fittonia: { kind: 'plant', label: 'Fittonia', hint: 'Terrarium: a low mound of dark leaves netted with pink veins, for the foreground.', size: 90, min: 35, max: 160 },
  sphagnum: { kind: 'plant', label: 'Sphagnum moss', hint: 'Terrarium: soft pale-green cushions; spread them over the ground or raise them onto wood.', size: 40, min: 15, max: 90 },
  creeper: { kind: 'plant', label: 'Creeping fig', hint: 'Terrarium: a flexible vine of small leaves that climbs flat up the back wall. Size = vine length.', size: 450, min: 60, max: 1400 },
  hairgrass: { kind: 'plant', label: 'Dwarf hairgrass', hint: 'Needle-fine tufts that spread on runners into a fine lawn.', size: 60, min: 25, max: 140 },
  // succulents (lane CP): drought plants for the arid terrarium, slow growing
  echeveria: { kind: 'plant', label: 'Echeveria', hint: 'Terrarium: a tight rosette of thick blue-grey leaves with pink tips. Slow; wants bright light and little water.', size: 90, min: 30, max: 220 },
  haworthia: { kind: 'plant', label: 'Haworthia', hint: 'Terrarium: a small rosette of stiff dark leaves banded with white. Slow; takes less sun than most succulents.', size: 70, min: 25, max: 150 },
  jade: { kind: 'plant', label: 'Jade plant', hint: 'Terrarium: a thick trunk with fat, glossy oval leaves. Slow; bright light, sparing water. Size = height.', size: 200, min: 50, max: 500 },
  aloe: { kind: 'plant', label: 'Small aloe', hint: 'Terrarium: upright, fleshy grey-green spears flecked cream. Slow; bright light, sparing water.', size: 150, min: 40, max: 360 },
  burrotail: { kind: 'plant', label: "Burro's tail", hint: 'Terrarium: trailing stems of plump blue-green leaves; raise it onto a rock or wood and let it hang. Size = stem length.', size: 220, min: 50, max: 600 },
  barrel: { kind: 'plant', label: 'Barrel cactus', hint: 'Terrarium: a squat ribbed green ball with pale spines. Very slow; full sun, almost no water.', size: 90, min: 30, max: 240 },
  sansevieria: { kind: 'plant', label: 'Snake plant', hint: 'Terrarium: stiff upright sword leaves, banded dark green with yellow rims. Very tough; tolerates dim light and dry soil.', size: 220, min: 50, max: 520 },
  agave: { kind: 'plant', label: 'Agave', hint: 'Terrarium: a tight rosette of thick blue-grey spears. Slow; full sun, very little water.', size: 130, min: 40, max: 320 },
  columnar: { kind: 'plant', label: 'Columnar cactus', hint: 'Terrarium: a tall ribbed blue-green column with pale spines. Very slow; full sun, almost no water. Size = height.', size: 220, min: 60, max: 520 },
  peacelily: { kind: 'plant', label: 'Peace lily', hint: 'Riparium houseplant for a rim planter: glossy dark leaves on long arching stalks, a swamp and stream-bank plant that stands with its roots in water (the easiest and most forgiving riparium plant; 10 in to over 3 ft). Crown above the water. Size = height.', size: 300, min: 80, max: 700 },
  anthurium: { kind: 'plant', label: 'Anthurium', hint: 'Riparium houseplant for a rim planter: glossy heart-shaped leaves, a stream-rock plant that does well with roots in flowing water (planted in hydroton, potting mix rinsed out). Crown above the water. Size = height.', size: 260, min: 70, max: 520 },
  calathea: { kind: 'plant', label: 'Calathea (prayer plant)', hint: 'Riparium houseplant for a rim planter: broad striped leaves, purple underneath. Mixed results: some of its family are swamp plants, it is fussy in dry air (a covered, humid tank helps). Crown above the water. Size = height.', size: 240, min: 60, max: 460 },
  catpalm: { kind: 'plant', label: 'Cat palm', hint: 'Riparium houseplant for a rim planter: Chamaedorea cataractarum, a stream-bank palm that tolerates wet roots (the ordinary parlour palm does not). Arching fronds on bare stalks, in a clump. Crown above the water. Size = height.', size: 380, min: 100, max: 900 },
  philodendron: { kind: 'plant', label: 'Heartleaf philodendron', hint: 'Riparium houseplant for a rim planter: long soft vines of glossy heart leaves that root in water like pothos, run out over the glass and hang down its sides. Roots in the water, leaves in the air. Size = vine length.', size: 450, min: 80, max: 1800 },
  monstera: { kind: 'plant', label: 'Monstera', hint: 'Riparium houseplant for a rim planter: big glossy heart leaves (dark veins stand for the splits of a grown leaf). An aroid climber like pothos; roots in the water, crown in the air. Size = height.', size: 320, min: 80, max: 800 },
  begonia: { kind: 'plant', label: 'Begonia (polka dot)', hint: 'Houseplant for a rim planter: olive wing leaves with white spots, wine-red underneath. Likes moist, not waterlogged, roots: a hydroton planter with the roots touching the water, in humid air. Crown above the water. Size = height.', size: 240, min: 60, max: 600 },
  bamboo: { kind: 'plant', label: 'Lucky bamboo', hint: 'Riparium / open top: bare green canes standing in the water with a tuft of long leaves at the top. Roots and the lower canes stay wet; it grows up out of the tank. Size = cane height.', size: 350, min: 100, max: 1200 },
  hornwort: { kind: 'plant', label: 'Hornwort', hint: 'Bushy stems of whorled needle leaves; fast, trails along the surface.', size: 300, min: 60, max: 900 },
  anacharis: { kind: 'plant', label: 'Anacharis', hint: 'Long stems densely set with whorls of small bright leaves; fast.', size: 300, min: 60, max: 900 },
  // artificial plants (lane P4, 2026-10-20): size = height (a moss mat: width)
  silkstem: { kind: 'artificial', label: 'Silk stem plant', hint: 'Artificial: soft fabric leaves in pairs up wired stems, on a weighted base. Drapes and moves; safe for long-finned fish (betta). Never grows, needs no light.', size: 200, min: 80, max: 600, fake: { mat: 'silk', form: 'stem' } },
  plasticstem: { kind: 'artificial', label: 'Plastic stem plant', hint: 'Artificial: stiff moulded stems in whorls of glossy leaves, on a weighted base. Never grows, needs no light; hard edges can tear long fins.', size: 200, min: 80, max: 600, fake: { mat: 'plastic', form: 'stem' } },
  silksword: { kind: 'artificial', label: 'Silk sword plant', hint: 'Artificial: a rosette of long fabric sword leaves that arch over, on a weighted base. Never grows, needs no light.', size: 200, min: 80, max: 600, fake: { mat: 'silk', form: 'rosette' } },
  plasticsword: { kind: 'artificial', label: 'Plastic sword plant', hint: 'Artificial: a stiff rosette of glossy moulded sword leaves, on a weighted base. Never grows, needs no light.', size: 200, min: 80, max: 600, fake: { mat: 'plastic', form: 'rosette' } },
  silkmoss: { kind: 'artificial', label: 'Silk moss mat', hint: 'Artificial: a flat mat tufted with soft fabric moss. Lay it on the ground or raise it onto wood or rock. Size = width.', size: 180, min: 40, max: 300, fake: { mat: 'silk', form: 'mat' } },
  // tinted artificial plants (lane DS3, 2026-11-13): real product colours
  silkstempink: { kind: 'artificial', label: 'Pink silk plant', hint: 'Artificial: soft fabric leaves in pink up wired stems, on a weighted base. A colourful decoration; never grows, needs no light; safe for long-finned fish.', size: 200, min: 80, max: 600, fake: { mat: 'silk', form: 'stem', tint: 'pink' } },
  silkstemred: { kind: 'artificial', label: 'Red silk plant', hint: 'Artificial: soft fabric leaves in red up wired stems, on a weighted base. A colourful decoration; never grows, needs no light; safe for long-finned fish.', size: 200, min: 80, max: 600, fake: { mat: 'silk', form: 'stem', tint: 'red' } },
  plasticswordpurple: { kind: 'artificial', label: 'Purple plastic sword plant', hint: 'Artificial: a stiff rosette of glossy purple moulded sword leaves, on a weighted base. Never grows, needs no light.', size: 200, min: 80, max: 600, fake: { mat: 'plastic', form: 'rosette', tint: 'purple' } },
  plasticstemblue: { kind: 'artificial', label: 'Blue plastic plant', hint: 'Artificial: stiff moulded stems in whorls of glossy blue leaves, on a weighted base. Never grows, needs no light; hard edges can tear long fins.', size: 200, min: 80, max: 600, fake: { mat: 'plastic', form: 'stem', tint: 'blue' } },
  silkswordorange: { kind: 'artificial', label: 'Orange silk sword plant', hint: 'Artificial: a rosette of long orange fabric sword leaves that arch over, on a weighted base. Never grows, needs no light.', size: 200, min: 80, max: 600, fake: { mat: 'silk', form: 'rosette', tint: 'orange' } },
  plasticstemred: { kind: 'artificial', label: 'Red plastic plant', hint: 'Artificial: stiff moulded stems in whorls of glossy red leaves, on a weighted base. Never grows, needs no light; hard edges can tear long fins.', size: 200, min: 80, max: 600, fake: { mat: 'plastic', form: 'stem', tint: 'red' } },
  plasticmoss: { kind: 'artificial', label: 'Plastic moss mat', hint: 'Artificial: a flat mat bristling with short stiff plastic blades. Lay it on the ground or raise it onto wood or rock. Size = width.', size: 180, min: 40, max: 300, fake: { mat: 'plastic', form: 'mat' } },
  // corals (2026-10-14): size = width
  acropora: { kind: 'coral', label: 'Branching coral', hint: 'An Acropora-style colony of branches with pale tips. Size = width.', size: 160, min: 40, max: 500, salt: true },
  montipora: { kind: 'coral', label: 'Plate coral', hint: 'A whorl of thin cupped plates. Size = width.', size: 180, min: 40, max: 500, salt: true },
  mushroom: { kind: 'coral', label: 'Mushroom corals', hint: 'A cluster of flat discs on a small rock. Size = width.', size: 110, min: 40, max: 300, salt: true },
  leather: { kind: 'coral', label: 'Leather coral', hint: 'A toadstool leather: a pale stalk under a folded cap. Size = width.', size: 150, min: 40, max: 450, salt: true },
  // lane T4 (2026-10-16): new reef forms
  acrofine: { kind: 'coral', label: 'Acropora, fine', hint: 'A bushy Acropora of many slim branchlets with pale tips. Size = width.', size: 180, min: 40, max: 500, salt: true },
  zoanthid: { kind: 'coral', label: 'Zoanthids', hint: 'A low mat of small polyps packed over a rock; colour morphs by seed. Size = width.', size: 120, min: 30, max: 300, salt: true },
  hammer: { kind: 'coral', label: 'Hammer coral', hint: 'Euphyllia heads of short fleshy tentacles with anchor-shaped tips. Size = width.', size: 150, min: 40, max: 400, salt: true },
  torch: { kind: 'coral', label: 'Torch coral', hint: 'Euphyllia heads of long flowing tentacles with round pale tips. Size = width.', size: 150, min: 40, max: 400, salt: true },
  anemone: { kind: 'coral', label: 'Bubble-tip anemone', hint: 'Not a coral: a disc of tentacles each swelling into a bulb; clownfish host in it. Size = width.', size: 150, min: 50, max: 350, salt: true },
  montiplate: { kind: 'coral', label: 'Plating Montipora', hint: 'Broad thin shelves held nearly flat, stacked in tiers to one side. Size = width.', size: 200, min: 50, max: 500, salt: true },
  seafan: { kind: 'coral', label: 'Sea fan', hint: 'A gorgonian: a fine fan of branches in one upright plane. Size = width.', size: 180, min: 50, max: 500, salt: true },
  macroalgae: { kind: 'coral', label: 'Macroalgae', hint: 'Marine algae for a planted reef: feather or grape caulerpa, or red ogo (by seed). Size = width.', size: 160, min: 40, max: 450, salt: true },
};
export const KINDS: Record<ItemKind, string> = { stone: 'Stones', wood: 'Wood', cave: 'Caves', plant: 'Plants', coral: 'Corals', artificial: 'Artificial plants', ornament: 'Decor' };
export const MAX_ITEMS = 600;
/** A floater's density range (times the species' own rosettes per area). */
export const DENS = [0.1, 3] as const;
/** Most stems or crowns one clump may have (a stem is about 1.5 k triangles). */
export const MAX_STEMS = 40;
/** Carpet cards, mm (about 3 cm tall, like a trimmed Monte Carlo carpet). */
export const CARPET_W = 100, CARPET_H = CARPET_W * PLANT_ASPECT.carpet;

export const LAYOUTS: Record<LayoutId, { label: string; hint: string }> = {
  none: { label: 'Bare tank', hint: 'No rocks, wood or plants.' },
  stones: { label: 'River stones', hint: 'A pile of smooth stones in the centre.' },
  driftwood: { label: 'Driftwood', hint: 'Branchy wood with java fern and anubias.' },
  planted: { label: 'Dense planted', hint: 'Stem plants and grasses at the back, swords, a carpet in front.' },
  iwagumi: { label: 'Iwagumi', hint: 'Angular stones on a low carpet.' },
  swamp: { label: 'Swamp / paludarium', hint: 'Land rising out of the water around one or two pools; fish stay in the water. Lowers the water when chosen.' },
  reef: { label: 'Reef', hint: 'Live rock stacked into islands, corals on the rock and the sand. Saltwater tanks only.' },
  nature: { label: 'Nature aquarium', hint: 'Amano style: wood and stone together, moss on the wood, mixed plants behind, an open midground.' },
  dutch: { label: 'Dutch', hint: 'Terraced streets of stem plants in contrasting colours, little or no hardscape, no carpet.' },
  jungle: { label: 'Jungle', hint: 'Thick and wild: tall vallisneria and crypts, roots, floating plants shading the water.' },
  forest: { label: 'Forest', hint: 'Thin upright wood like tree trunks, a moss canopy, a fine carpet, often a sand path.' },
  // lane SS2 (2026-10-16): terrariums (the water is switched off), freshwater biotopes, marine sub-styles
  rainforest: { label: 'Rainforest (crested gecko)', hint: 'A tall humid vivarium: climbing branches and cork panels, vines up the back, bromeliads on the wood, leaf litter. Turns the water off.' },
  arid: { label: 'Arid (leopard gecko)', hint: 'Dry desert terrarium: sand and clay, stacked rock ledges to bask on, a hide at each end. Turns the water off.' },
  jumper: { label: 'Jumping spider cage', hint: 'A small planted cage with branches and cork to climb, vines and bromeliads. Turns the water off.' },
  python: { label: 'Ball python enclosure', hint: 'Bark floor, a hide at each end (warm side and cool side), a basking ledge and a climbing branch. Turns the water off.' },
  burrow: { label: 'Tarantula burrow', hint: 'Deep soil with a cork-tube burrow and a bark roof, a few dry tufts. Turns the water off.' },
  frogs: { label: 'Tree frog terrarium', hint: 'Planted and humid: ferns, pothos and bromeliads on branches and cork for tree frogs to perch on. Turns the water off.' },
  paludarium: { label: 'Paludarium (land + pools)', hint: 'Land rising round one or two pools, planted with tropical foliage on cork and branches; frogs on land, small fish in the water. Lowers the water when chosen.' },
  blackwater: { label: 'Amazon blackwater', hint: 'Tea-stained water, tangled roots and branches, a floor of leaf litter, floating plants for shade. Tints the water.' },
  malawi: { label: 'Lake Malawi rock tank', hint: 'Stacked rock caves and arches on pale sand, almost no plants.' },
  stream: { label: 'Southeast Asian planted stream', hint: 'River stones and wood along a sand bed, crypts, ferns and vallisneria in the current.' },
  hillstream: { label: 'Hillstream', hint: 'Heaps of rounded stones and slate, ferns and moss on the rock, gravel and bare sand.' },
  softreef: { label: 'Soft-coral reef', hint: 'Low live rock, leathers, mushrooms, zoanthids, hammer and torch corals and macroalgae. Saltwater tanks only.' },
  spsreef: { label: 'SPS reef', hint: 'Tall stacked live rock with branching Acropora and plating Montipora. Saltwater tanks only.' },
  clownnano: { label: 'Clownfish and anemone nano', hint: 'A small live rock arch, a bubble-tip anemone for the clownfish pair, a few corals. Saltwater tanks only.' },
};
/** Where each style belongs in the picker (lane SS2): freshwater only, saltwater only, or a terrarium (turns the water
 *  off; `paludarium` keeps water in its pools). Styles not listed here (the first nine) suit any water. */
export type StyleKind = 'any' | 'fresh' | 'salt' | 'land';
export const STYLE_KIND: Partial<Record<LayoutId, StyleKind>> = {
  reef: 'salt', softreef: 'salt', spsreef: 'salt', clownnano: 'salt',
  blackwater: 'fresh', malawi: 'fresh', stream: 'fresh', hillstream: 'fresh',
  rainforest: 'land', arid: 'land', jumper: 'land', python: 'land', burrow: 'land', frogs: 'land',
};
/** The terrarium styles: drawn with the water off. */
export const isLandStyle = (id: LayoutId) => STYLE_KIND[id] === 'land';
/** Styles with pools and land in one tank (the swamp's terrain). */
export const isSwampy = (id: LayoutId) => id === 'swamp' || id === 'paludarium';
export const isReefy = (id: LayoutId) => STYLE_KIND[id] === 'salt';
/** AQ1 (src/scope.ts): library pieces only a terrarium / herp enclosure uses (land plants and succulents, the climbing branch, the half-log hide, the water dish). */
const LAND_ONLY: ReadonlySet<string> = new Set(['climb', 'halflog', 'dish', 'stonedish']);
export const variantInScope = (id: string): boolean => id !== 'anemone' && (!aquariumOnly() || !(LAND_ONLY.has(id) || (LIBRARY[id]?.hint ?? '').startsWith('Terrarium:')));
/** A style (layout) offered in this scope: no terrarium styles and no swamp / paludarium while only aquariums are in scope. */
export const styleInScope = (id: LayoutId): boolean => !aquariumOnly() || !(isLandStyle(id) || isSwampy(id));
/** The picker's groups, in order. */
export const ALL_STYLE_GROUPS: { label: string; ids: LayoutId[] }[] = [
  { label: 'Freshwater', ids: ['stones', 'driftwood', 'planted', 'iwagumi', 'nature', 'dutch', 'jungle', 'forest'] },
  { label: 'Freshwater biotopes', ids: ['blackwater', 'malawi', 'stream', 'hillstream'] },
  { label: 'Marine', ids: ['reef', 'softreef', 'spsreef', 'clownnano'] },
  { label: 'Terrarium', ids: ['rainforest', 'arid', 'jumper', 'python', 'burrow', 'frogs', 'swamp', 'paludarium'] },
];
/** The groups offered in this scope (no Terrarium group, no swamp / paludarium). */
export const styleGroups = (): { label: string; ids: LayoutId[] }[] => ALL_STYLE_GROUPS.map(g => ({ ...g, ids: g.ids.filter(styleInScope) })).filter(g => g.ids.length);
export const STYLE_GROUPS = ALL_STYLE_GROUPS;
/** The Composition picker (lane SS, 2026-10-15): where the weight of any style sits. */
export const COMPS: Record<CompId, { label: string; hint: string }> = {
  any: { label: 'Any', hint: 'Shuffle picks where the groups go.' },
  mound: { label: 'Centred mound', hint: 'One group in the middle, low at both ends.' },
  side: { label: 'One side (triangle)', hint: 'High on one side, sloping down to open water on the other.' },
  u: { label: 'U / concave', hint: 'High at both ends, open in the middle.' },
  v: { label: 'V / two islands', hint: 'Two groups of different sizes, a valley between.' },
  scattered: { label: 'Scattered', hint: 'Three or four smaller groups across the tank.' },
};

type V3 = [number, number, number];
export type { Limb };

/** Stone length, height and width (mm) for its variant and seed. */
export function stoneDims(variant: string, seed: number, size: number, hs?: HardStyle): V3 {
  const r = rng(seed * 31 + 7);
  const [h0, h1, w0, w1] = ({ river: [0.45, 0.65, 0.7, 0.85], seiryu: [0.9, 1.4, 0.55, 0.75], dragon: [0.55, 0.9, 0.6, 0.8], holey: [0.55, 0.95, 0.6, 0.85], lace: [0.5, 0.85, 0.55, 0.8], lava: [0.5, 0.8, 0.65, 0.85], shale: [0.4, 0.8, 0.5, 0.8], slate: [0.12, 0.24, 0.5, 0.8], ledge: [0.12, 0.5, 0.55, 0.72], liverock: [0.5, 0.75, 0.6, 0.85] } as Record<string, number[]>)[variant] ?? [0.6, 0.6, 0.7, 0.7];
  return [size, size * (h0 + r() * (h1 - h0)) * tallK(hs), size * (w0 + r() * (w1 - w0))];
}

const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const norm3 = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** The point a fraction t along a polyline (by length). */
export function along(pts: V3[], t: number): V3 {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2])), total = seg.reduce((a, b) => a + b, 0);
  let s = clamp(t, 0, 1) * total;
  for (let i = 0; i < seg.length; i++) {
    if (s <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, s / seg[i]) : 0; return pts[i].map((v, j) => v + (pts[i + 1][j] - v) * k) as V3; }
    s -= seg[i];
  }
  return pts[pts.length - 1];
}

/** Bark shells (cork flat and tube, the half-log hide), lying along x: outer radius, arc (radians round the top), wall
 *  thickness, all for size s. The renderer builds them from this; animals sit on their top. */
export const SHELLS: Record<string, { R: number; arc: number; t: number }> = {
  corkflat: { R: 0.24, arc: 2.5, t: 0.075 },
  corktube: { R: 0.2, arc: 2 * Math.PI, t: 0.07 },
  halflog: { R: 0.27, arc: Math.PI, t: 0.07 },
};
/** Wood drawn as limbs (woodLimbs); the cork pieces are shells. */
export const isLimbWood = (variant: string) => !(variant in SHELLS);
/** A shell's [length, height, width] for size s (lying: the arc's chord is its width, its rise its height). */
function shellDims(variant: string, s: number): V3 {
  const { R, arc } = SHELLS[variant], a = Math.min(arc, 2 * Math.PI) / 2;
  return arc >= Math.PI ? [s, (arc >= 2 * Math.PI ? 2 : 1) * R * s, 2 * R * s] : [s, R * (1 - Math.cos(a)) * s, 2 * R * Math.sin(a) * s];
}

/** The limbs of a piece of wood, in its own frame: length along x, centred, base on y = 0. */
const limbMemo = new Map<string, Limb[]>();
export function woodLimbs(variant: string, seed: number, size: number, hs?: HardStyle): Limb[] {
  if (isGenWood(variant)) { // HG1: the generated types (scene/hardgen.ts), memoised: the scene asks for them on every drag step
    const k = `${variant}|${seed}|${size}|${hs ? JSON.stringify(hs) : ''}`, had = limbMemo.get(k);
    if (had) return had;
    const ls = genWood(variant, seed, size, hs);
    if (limbMemo.size > 300) limbMemo.delete(limbMemo.keys().next().value!);
    limbMemo.set(k, ls);
    return ls;
  }
  const r = rng(seed * 17 + 3), s = size, j = (k: number) => (r() - 0.5) * k * s;
  if (variant in SHELLS) { // a bark shell: its ridge, for anything that looks for a limb to sit on or tie to
    const [l, h] = shellDims(variant, s);
    return [{ pts: [[-0.42 * l, h, 0], [0, h, 0], [0.42 * l, h, 0]], r0: 0.02 * s, r1: 0.02 * s, tone: 0 }];
  }
  if (variant === 'climb') {
    // a thin, dry branch leaning up from its foot (40-70° off the floor), gently bowed, one or two forks near the top half
    const lean = (40 + r() * 30) * D2R, dir = norm3([Math.cos(lean), Math.sin(lean), (r() - 0.5) * 0.25]), rad = 0.02 * s;
    const bow: V3 = norm3([-Math.sin(lean), Math.cos(lean), (r() - 0.5) * 0.5]), b = (r() - 0.3) * 0.06 * s;
    const foot: V3 = [-0.25 * s * Math.cos(lean), 0, 0];
    const main: V3[] = [0, 0.33, 0.66, 1].map(t => add3(add3(foot, dir, t * s), bow, Math.sin(t * Math.PI) * b + j(0.015) * (t > 0 ? 1 : 0)));
    const out: Limb[] = [{ pts: main, r0: rad, r1: rad * 0.45, tone: 0 }];
    const forks = 1 + (r() < 0.6 ? 1 : 0);
    for (let k = 0; k < forks; k++) {
      const t = 0.45 + r() * 0.3, p0 = along(main, t), side = k % 2 ? -1 : 1, len = (0.22 + r() * 0.14) * s;
      const fd = norm3(add3(add3(dir, bow, side * (0.9 + r() * 0.5)), [0, 0.35, (r() - 0.5) * 0.8]));
      const p1 = add3(p0, fd, len * 0.5), p2 = add3(add3(p0, fd, len), [0, 0.03 * s, 0]);
      out.push({ pts: [p0, add3(p1, [j(0.02), 0, j(0.02)]), p2], r0: rad * (0.62 - 0.4 * (t - 0.45)), r1: rad * 0.28, tone: 0 });
    }
    return out;
  }
  // 'climb' is the only hand-drawn limb wood left; the rest are generated (scene/hardgen.ts). An unknown one: a plain stick
  return [{ pts: [[-0.5 * s, 0.02 * s, 0], [0, 0.05 * s, 0], [0.5 * s, 0.02 * s, 0]], r0: 0.03 * s, r1: 0.02 * s, tone: 0 }];
}

/** The extent of a set of limbs: [length (x), height (y), width (z)], mm. */
function limbBox(ls: Limb[]): V3 {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const l of ls) for (const p of l.pts) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i] - l.r0); hi[i] = Math.max(hi[i], p[i] + l.r0); }
  return [hi[0] - lo[0], hi[1] - Math.max(0, lo[1]), hi[2] - lo[2]];
}

/** Overall size of a piece: [length, height, width] in its own frame, mm (plants: card width, height, width). */
/** Plants with a Spread: clumps (with a count) and floaters (with a density instead). */
export const hasSpread = (v: string) => isClump(v) || isFloat(v);
/** A floater with its own spread: how wide its patch is at growth g (all of the spread at growth 1). */
export const floatWidth = (it: Pick<Item, 'variant' | 'size' | 'spread' | 'growth'>) =>
  it.spread! * growthLen(it.variant as PlantType, it.growth ?? growthOf(it.variant as PlantType, it.size)) / growthLen(it.variant as PlantType, 1);
/** The most a spread may be (mm across): enough from anywhere in the tank to reach its far corner (Nathan 2026-10-15:
 *  "all the way to fill the entire tank area regardless of where the plant sits"); from (x, depth) when given (the
 *  slider), else from the worst spot (clampItem). A bowl keeps the old rule (its glass closes in above). */
export function spreadMax(T: Tank, x?: number, depth?: number) {
  if (shapeOf(T) === 'bowl') return Math.max(10, Math.min(T.L, T.D) - 6);
  const ring = footprint(T).ring;
  let m = 0;
  for (const p of ring) for (const q of x == null ? ring : [[x, depth!]]) m = Math.max(m, Math.hypot(p[0] - q[0], p[1] - q[1]));
  return Math.ceil(2 * m + 2);
}

/** Bounding box of each ornament per unit size (x length, y height, z depth), measured from the built shape (test/ds2-ornament.test.ts keeps it honest). */
export const ORNAMENT_ASPECT: Record<string, [number, number, number]> = { shipwreck: [1.11, 0.745, 0.4], treasurechest: [1.02, 0.9, 1], castle: [1.05, 1.073, 0.715] };
export function itemDims(it: Pick<Item, 'kind' | 'variant' | 'seed' | 'size' | 'spread' | 'growth' | 'hs'>): V3 {
  const s = it.kind === 'plant' ? grownSize(it.variant as PlantType, it.size, it.growth) : it.size; // a plant at its growth
  if (it.kind === 'stone') return stoneDims(it.variant, it.seed, s, it.hs);
  // an upright plant grown past its saved size gets longer much faster than its footprint widens (long leaves and stems
  // lie over at the surface), so its width follows its length only up to 1.4x the saved size
  const sw = Math.min(s, it.size * 1.4);
  if (it.kind === 'plant') return isCarpet(it.variant) ? [s, CARPET_H, s] : isFloat(it.variant) ? ((w: number) => [w, s * PLANT_ASPECT[it.variant as PlantType], w])(it.spread ? floatWidth(it) : s) : ((w: number) => [w, s, w])(it.spread ? Math.max(it.spread, sw / PLANT_ASPECT[it.variant as PlantType]) : sw / PLANT_ASPECT[it.variant as PlantType]) as [number, number, number];
  if (it.kind === 'artificial') { const f = LIBRARY[it.variant]?.fake?.form ?? 'stem', k = FAKE_ASPECT[f]; return f === 'mat' ? [s, s * k, s * 0.85] : [s * k, s, s * k]; }
  if (it.kind === 'coral') return [s, s * ({ acropora: 0.6, montipora: 0.45, mushroom: 0.4, leather: 0.6, acrofine: 0.55, zoanthid: 0.3, hammer: 0.4, torch: 0.55, anemone: 0.4, montiplate: 0.35, seafan: 0.8, macroalgae: 0.55 } as Record<string, number>)[it.variant], s];
  if (it.kind === 'ornament') { const a = ORNAMENT_ASPECT[it.variant] ?? [1, 0.6, 0.6]; return [s * a[0], s * a[1], s * a[2]]; }
  if (it.kind === 'cave' && it.variant in SHELLS) return shellDims(it.variant, s);
  if (it.kind === 'cave' && (it.variant === 'dish' || it.variant === 'stonedish')) return [s, 0.2 * s, s];
  if (it.kind === 'cave' && it.variant === 'planter') return [s, 0.4 * s, 0.45 * s];
  if (it.kind === 'cave') return it.variant === 'arch' ? [s, 0.5 * s, 0.45 * s] : it.variant === 'tube' ? [s, 0.42 * s, 0.42 * s] : [s, 0.5 * s, s];
  if (it.variant in SHELLS) return shellDims(it.variant, s);
  if (isGenWood(it.variant)) return woodBox(it.variant, s, it.hs);
  if (it.variant === 'climb') { const b = limbBox(woodLimbs(it.variant, it.seed, s)); return [b[0], b[1], b[2]]; }
  return [s, 0.65 * s, 0.45 * s];
}

/** The radius of an upright plant's base, mm: the circle its crowns or stems start in (a clump's own spread, else the
 *  species' share of its width), at least a few mm for the stalk. */
export function plantBaseR(it: Pick<Item, 'kind' | 'variant' | 'seed' | 'size' | 'spread' | 'growth'>) {
  const P = PLANT3D[it.variant as PlantType];
  return Math.max(4, it.spread ? it.spread / 2 : itemDims(it)[0] * (P?.spread ?? 0.5) / 2);
}

/** How far into the ground a piece is set, mm (stones nest in, plants are planted). */
export function itemSink(it: Item): number {
  if (it.kind === 'plant') return 4;
  if (it.kind === 'artificial') return 2; // the weighted base pressed into the substrate
  const h = itemDims(it)[1];
  return it.kind === 'stone' ? 0.08 * h : it.kind === 'cave' ? 0.03 * h : 0;
}

/** How far a piece may be pushed down into the substrate, fraction of the tank height (the deepest substrate is 0.5 H). */
export const LIFT_SINK = 0.5;

/** How far past the tank's depth a plant's card may reach (its leaves curve along the glass; clampItem). */
export const PLANT_OVERHANG = 1.6;
/** The largest a stone may be in this tank, mm (its length): its box at most STONE_FIT of the tank's length, height and
 *  depth (a slab may run longer, as a shelf). One rock no longer fills the tank (Nathan 2026-10-22). */
export const STONE_FIT = { L: 0.6, H: 0.7, D: 0.6, slabL: 0.9 };
export function stoneMax(variant: string, seed: number, T: Tank) {
  const [, h, w] = stoneDims(variant, seed, 1), slab = variant === 'slate' || variant === 'ledge';
  return Math.min(T.L * (slab ? STONE_FIT.slabL : STONE_FIT.L), T.H * STONE_FIT.H / h, T.D * STONE_FIT.D / w);
}

/**
 * Keep a piece's anchor inside the glass (plants by most of their half-width; hardscape may run through it) and its size
 * within its variant's range and the tank. Pass the ground `g` wherever there is one: a bowl's glass at the substrate is
 * wider than its floor disc, and without it a bowl keeps pieces over the floor (the old, too-tight rule).
 */
export function clampItem(it: Item, T: Tank, g?: Ground) {
  const v = LIBRARY[it.variant];
  if (v) {
    let max = v.max;
    // (a plant's leaves may reach past its footprint: they curve along the glass, so its card may be up to PLANT_OVERHANG
    // times the tank's depth. Lane SW 2026-11-27: at 1x an 18 in Amazon sword in Nathan's 12.75 in deep tank loaded as 13.7 in)
    if (it.kind === 'plant' && !isPatch(it.variant)) max = Math.min(max, (Math.min(T.L, T.D) - 6) * PLANT_OVERHANG * PLANT_ASPECT[it.variant as PlantType], T.H * 1.5);
    else if (it.kind === 'artificial' && v.fake?.form !== 'mat') max = Math.min(max, T.H * 1.2, (Math.min(T.L, T.D) - 6) / FAKE_ASPECT[v.fake?.form ?? 'stem']);
    else if (it.kind === 'stone') max = Math.min(max, stoneMax(it.variant, it.seed, T));
    else max = Math.min(max, Math.max(T.L, T.D) * 1.1);
    it.size = Math.round(clamp(it.size, Math.min(v.min, max), max));
  }
  // hardscape may run through the glass (cut off there by the renderer, 2026-10-12): only its anchor stays inside. An
  // upright plant keeps its base (the circle its crowns or stems start in) inside, so it can be planted right against
  // the glass; leaves arching past a pane are cut off there like hardscape (Nathan 2026-10-15). A bowl still keeps the
  // whole plant clear (its glass closes in above)
  // (a plant's own spread does not push it in from the glass: what would land past it is set down inside instead)
  const own = { ...it, spread: shapeOf(T) === 'bowl' ? it.spread : undefined };
  const [l, , w] = itemDims(own), half = it.kind === 'plant' ? (isPatch(it.variant) ? (it.spread && !own.spread ? 20 : Math.max(l, w) * 0.35) : shapeOf(T) === 'bowl' ? l / 2 + 3 : Math.min(plantBaseR(it), plantBaseR(own)) + 2) : 0;
  const inset = Math.min(half, Math.min(T.L, T.D) * 0.45);
  it.x = clamp(it.x, inset, T.L - inset); it.depth = clamp(it.depth, inset, T.D - inset);
  if (g && shapeOf(T) === 'bowl') { // a plant stays clear of the glass over its whole height (the sphere closes in above)
    const lift = clamp(it.lift, 0, T.H), up = it.kind === 'plant' && !isPatch(it.variant) ? itemDims(it)[1] : 0;
    ({ x: it.x, depth: it.depth } = clampGround(g, T, it.x, it.depth, inset, lift, lift + up));
  } else if (shapeOf(T) !== 'rect') ({ x: it.x, depth: it.depth } = clampIn(T, it.x, it.depth, inset));
  // a plant stands in front of the 3D wall (rocks and wood may sink into it, like into the glass)
  const wall = it.kind === 'plant' ? backdropDepth(g?.backdrop, T) : 0;
  if (wall) ({ x: it.x, depth: it.depth } = clearOfWall(T, it.x, it.depth, wall * 0.7 + half * 0.5, g?.render?.bgSides));
  it.lift = clamp(it.lift, -LIFT_SINK * T.H, T.H);
  // a clump's own spread and count, a floater's spread and density (absent = the species' own); dropped elsewhere
  if (it.kind === 'plant' && hasSpread(it.variant) && it.spread != null) it.spread = Math.round(clamp(it.spread, 10, spreadMax(T)));
  else delete it.spread;
  if (it.kind === 'plant' && isClump(it.variant) && it.stems != null) it.stems = Math.round(clamp(it.stems, 1, MAX_STEMS));
  else delete it.stems;
  if (it.kind === 'plant' && isFloat(it.variant) && it.dens != null) it.dens = Math.round(clamp(it.dens, DENS[0], DENS[1]) * 100) / 100;
  else delete it.dens;
  // a plant's growth, 0..1 (absent = back-solved from its size); nothing else has one
  if (it.kind === 'plant' && it.growth != null) it.growth = Math.round(clamp(it.growth, 0, 1) * 1000) / 1000;
  else delete it.growth;
  it.yaw = ((it.yaw + 540) % 360) - 180;
  it.pitch = clamp(it.pitch, -90, 90);
  it.tilt = ((it.tilt + 540) % 360) - 180;
}

/** A point of a piece's own frame in the tank (x, depth, height above the floor), turned by its yaw (pitch and roll ignored). */
export function itemToTank(S: TankSetup, it: Item, p: V3) {
  const c = Math.cos(it.yaw * D2R), s = Math.sin(it.yaw * D2R);
  return { x: it.x + p[0] * c + p[2] * s, depth: it.depth - (-p[0] * s + p[2] * c), y: groundHeight(S, S.tank, it.x, it.depth) + it.lift - itemSink(it) + p[1] };
}

/** Plants with broad leaves an animal can sit on, and how their area counts against the hardscape's tops in Shuffle. */
const LEAFY: Readonly<Record<string, number>> = { crypt: 1, anubias: 0.6, lotus: 0.6, ozelot: 0.5, sagittaria: 0.4, buce: 0.3, sword: 0.3, fern: 0.3, balansae: 0.2 };
const LEAF_SHARE = 0.5;
/**
 * The tops of the solid pieces (stones, wood, caves) as somewhere a clinging animal can sit: their rough upward-facing
 * area (mm²) and a random spot on them in proportion to it, (x, depth) and an estimate of the height there. The renderer
 * finds the exact top under (x, depth); this only has to land on the piece. `perchK` weights the perches (climbing
 * branch, ledge) over their area: a tree frog's Shuffle favours them.
 */
export function hardscape(S: TankSetup, pieces = S.items, perchK = 1, leaves = false) {
  const parts: { area: number; spot: (r: () => number) => { x: number; depth: number; y: number } }[] = [];
  for (const it of pieces) {
    // broad leaves (anubias, swords, ferns...) as somewhere to sit, when asked: a spot on the crown's spread at about half
    // its height; the renderer finds the leaf there (none: the animal lands on the ground under it)
    if (leaves && it.kind === 'plant' && it.variant in LEAFY) { parts.push(leafPart(S, it)); continue; }
    if (it.kind === 'plant' || it.kind === 'coral' || it.kind === 'artificial' || it.variant === 'planter') continue; // no grazing on live coral (Nathan 2026-10-14); a rim planter is up on the glass
    if (it.kind === 'wood' && isLimbWood(it.variant)) {
      for (const l of woodLimbs(it.variant, it.seed, it.size, it.hs)) {
        const len = l.pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - l.pts[i][0], p[1] - l.pts[i][1], p[2] - l.pts[i][2]), 0);
        // a perch counts by its length and a frog's width (on a thin limb its own area would be next to nothing)
        parts.push({ area: it.variant === 'climb' ? len * Math.max(l.r0 + l.r1, 40) * perchK : len * (l.r0 + l.r1), spot: r => { const t = 0.1 + r() * 0.8, p = itemToTank(S, it, along(l.pts, t)); return { ...p, y: p.y + l.r0 + (l.r1 - l.r0) * t }; } });
      }
      continue;
    }
    const [l, h, w] = itemDims(it);
    parts.push({ area: l * w * 0.5 * (it.variant === 'ledge' ? perchK : 1), spot: r => itemToTank(S, it, [(r() - 0.5) * l * 0.4, h, (r() - 0.5) * w * 0.4]) });
  }
  return pickFrom(parts);
}
export type Hardscape = ReturnType<typeof hardscape>;
type SpotPart = { area: number; spot: (r: () => number) => { x: number; depth: number; y: number } };
/** Spots in proportion to the parts' areas. */
const pickFrom = (parts: SpotPart[]) => {
  const area = parts.reduce((a, p) => a + p.area, 0);
  return {
    area,
    spot(r: () => number) {
      let k = r() * area;
      for (const p of parts) { if ((k -= p.area) <= 0) return p.spot(r); }
      return parts.length ? parts[parts.length - 1].spot(r) : null;
    },
  };
};
/** A broad-leaved plant as a part: a spot on its crown's spread at about half its height (the renderer finds the leaf). */
function leafPart(S: TankSetup, it: Item): SpotPart {
  const [l, h, w] = itemDims(it);
  return { area: l * w * 0.35 * LEAF_SHARE * LEAFY[it.variant], spot: r => { const ang = r() * 2 * Math.PI, d = Math.sqrt(r()) * 0.35; return { x: it.x + Math.cos(ang) * d * l, depth: it.depth + Math.sin(ang) * d * w, y: groundHeight(S, S.tank, it.x, it.depth) + h * 0.45 }; } };
}
/** Pieces with an underside to hang from: a ledge's, the roof of a cave, tube, hide or cork round, a cork slab. */
/** How much of a piece's side area counts as somewhere to cling, against the floor and the tops. */
const SIDE_SHARE = 0.6;
const OVERHANGS: ReadonlySet<string> = new Set(['ledge', 'arch', 'tube', 'coconut', 'halflog', 'corkflat', 'corktube']);
/**
 * Somewhere a clinging animal can hang or cling to, as `hardscape` is somewhere to sit on: the broad leaves of the plants, the
 * undersides of ledges and roofs, and the sides of every rock, piece of wood and cave. A spot is only a guess (x, depth, height); the renderer finds the underside nearest it,
 * and the animal rests on the ground if there is none.
 */
export function underside(S: TankSetup, pieces = S.items) {
  const parts: SpotPart[] = [];
  for (const it of pieces) {
    if (it.kind === 'plant') { if (it.variant in LEAFY) parts.push(leafPart(S, it)); continue; }
    if (it.kind === 'coral' || it.kind === 'artificial') continue;
    const [l, h, w] = itemDims(it);
    if (OVERHANGS.has(it.variant)) parts.push({ area: l * w * 0.5, spot: r => itemToTank(S, it, [(r() - 0.5) * l * 0.5, it.variant === 'ledge' || it.variant === 'corkflat' ? 0 : h * 0.4, (r() - 0.5) * w * 0.5]) });
    // the sides: a point just outside the piece at about its half height (the renderer looks sideways from there for the face)
    if (it.kind === 'wood' && isLimbWood(it.variant)) {
      for (const lb of woodLimbs(it.variant, it.seed, it.size, it.hs)) {
        const len = lb.pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - lb.pts[i][0], p[1] - lb.pts[i][1], p[2] - lb.pts[i][2]), 0);
        parts.push({ area: len * (lb.r0 + lb.r1) * 2 * SIDE_SHARE, spot: r => { const t = 0.1 + r() * 0.8, p = itemToTank(S, it, along(lb.pts, t)), a = r() * 2 * Math.PI, o = 1.5 * (lb.r0 + (lb.r1 - lb.r0) * t) + 10; return { x: p.x + Math.cos(a) * o, depth: p.depth + Math.sin(a) * o, y: p.y }; } });
      }
      continue;
    }
    parts.push({ area: (l + w) * h * 0.4 * SIDE_SHARE, spot: r => { const a = r() * 2 * Math.PI; return itemToTank(S, it, [Math.cos(a) * l * 0.53, h * (0.2 + r() * 0.6), Math.sin(a) * w * 0.53]); } });
  }
  return pickFrom(parts);
}

/** Plants grown tied onto wood or rock rather than planted in the substrate (Nathan 2026-10-15: substrate, hardscape,
 *  then plants, some of them attached to the hardscape by type, then animals). */
export const EPIPHYTES: ReadonlySet<string> = new Set(['fern', 'anubias', 'buce', 'moss']);
/**
 * A spot on the stone or wood nearest (x, depth) to tie an epiphyte on: (x, depth) on the piece and the lift above the
 * ground there. `pieces`: where to look (default the tank's). Null when the tank has no stone or wood.
 */
export function perch(S: TankSetup, x: number, depth: number, r: () => number, pieces = S.items) {
  const solid = pieces.filter(it => it.kind === 'stone' || it.kind === 'wood');
  if (!solid.length) return null;
  const near = solid.reduce((a, b) => Math.hypot(b.x - x, b.depth - depth) < Math.hypot(a.x - x, a.depth - depth) ? b : a);
  const hs = hardscape(S, [near]);
  let best: { x: number; depth: number; y: number } | null = null;
  for (let k = 0; k < 6; k++) { const p = hs.spot(r); if (p && (!best || Math.hypot(p.x - x, p.depth - depth) < Math.hypot(best.x - x, best.depth - depth))) best = p; }
  return best && { x: best.x, depth: best.depth, lift: Math.max(0, Math.round(best.y - groundHeight(S, S.tank, best.x, best.depth))) };
}

export const nextItemId = (s: TankSetup) => s.items.reduce((m, it) => Math.max(m, it.id), 0) + 1;

/** A new item of `variant` at (x, depth), its default size (clamped to the tank), facing the glass. */
export function makeItem(T: Tank, variant: string, id: number, seed: number, x: number, depth: number, extra: Partial<Item> = {}, g?: Ground): Item {
  const v = LIBRARY[variant];
  const it: Item = { id, kind: v.kind, variant, seed, x, depth, lift: 0, yaw: 0, pitch: 0, tilt: 0, size: v.size, ...extra };
  clampItem(it, T, g);
  return it;
}

/** One group of a starter set: where it sits (fractions of L and D) and its weight (1 = the main group). */
interface Focus { x: number; d: number; k: number }
/**
 * How a starter set is drawn. Seed 1 is the set as designed; every other seed (Shuffle) rolls a style so a shuffle
 * gives a genuinely different tank, not the same picture nudged (Nathan 2026-10-13): how big the pieces are, where the
 * groups sit (centre, one side, two groups, thirds, scattered) and how far solid pieces lean and tip. How full each
 * layer is no longer comes from the seed (lane SD, 2026-10-15): the density sliders set it (`LayerDens`, `STYLES`).
 * A later composition picker plugs in here, as a choice of `foci`.
 */
export interface Style { classic: boolean; scale: number; foci: Focus[]; wild: number; open: number; comp: CompId }
/** `comp` (the Composition picker, lane SS): any but 'any' fixes the groups (jittered by the seed) and leaves scale and
 *  lean to the seed; it is never the designed set, so seed 1 with a composition is drawn like a shuffle. */
export function starterStyle(seed: number, comp: CompId = 'any'): Style {
  const st = rolledStyle(seed);
  if (comp === 'any') return st;
  const q = rng(seed * 104729 + 31), j = () => (q() - 0.5) * 0.08, side = q() < 0.5 ? 1 : -1, s = (f: number) => 0.5 + side * (f - 0.5);
  const foci: Focus[] = {
    mound: () => [{ x: 0.5 + j(), d: 0.55 + j(), k: 1 }],
    side: () => [{ x: s(0.22) + j(), d: 0.6 + j(), k: 1 }, { x: s(0.45) + j(), d: 0.45 + j(), k: 0.35 + q() * 0.15 }],
    u: () => [{ x: 0.15 + j(), d: 0.62 + j(), k: 1 }, { x: 0.85 + j(), d: 0.62 + j(), k: 0.75 + q() * 0.2 }],
    v: () => [{ x: s(0.28) + j(), d: 0.52 + j(), k: 1 }, { x: s(0.73) + j(), d: 0.48 + j(), k: 0.55 + q() * 0.25 }],
    // groups zig-zag between the back and the front (not one row across the middle), so a deep or round tank fills
    scattered: (n = 3 + Math.floor(q() * 2), flip = Math.floor(q() * 2)) => Array.from({ length: n }, (_, i) => ({ x: (i + 0.5 + (q() - 0.5) * 0.5) / n, d: ((i + flip) % 2 ? 0.72 : 0.28) + (q() - 0.5) * 0.14, k: 0.4 + q() * 0.35 })),
  }[comp]();
  const open = comp === 'side' ? s(0.8) : comp === 'u' ? 0.5 : comp === 'v' ? (foci[0].x + foci[1].x) / 2 : -1;
  return { ...st, classic: false, foci, open, comp };
}
/** The groups of a set as designed (seed 1, Medium), where a style places its own instead of the centred one. */
const DESIGNED_FOCI: Partial<Record<LayoutId, Focus[]>> = {
  reef: [{ x: 0.3, d: 0.55, k: 1 }, { x: 0.73, d: 0.5, k: 0.7 }],
  nature: [{ x: 0.3, d: 0.6, k: 1 }, { x: 0.68, d: 0.45, k: 0.4 }],
  dutch: [{ x: 0.3, d: 0.6, k: 1 }, { x: 0.76, d: 0.6, k: 0.8 }],
  jungle: [{ x: 0.25, d: 0.62, k: 1 }, { x: 0.74, d: 0.55, k: 0.7 }],
  forest: [{ x: 0.28, d: 0.62, k: 1 }, { x: 0.74, d: 0.58, k: 0.7 }],
  iwagumi: [{ x: 0.38, d: 0.55, k: 1 }],
  // lane SS2
  softreef: [{ x: 0.22, d: 0.55, k: 0.7 }, { x: 0.5, d: 0.45, k: 0.55 }, { x: 0.8, d: 0.55, k: 0.7 }],
  spsreef: [{ x: 0.3, d: 0.55, k: 1 }, { x: 0.74, d: 0.5, k: 0.75 }],
  clownnano: [{ x: 0.45, d: 0.55, k: 1 }],
  rainforest: [{ x: 0.25, d: 0.6, k: 1 }, { x: 0.74, d: 0.55, k: 0.7 }],
  jumper: [{ x: 0.3, d: 0.6, k: 1 }, { x: 0.72, d: 0.55, k: 0.7 }],
  frogs: [{ x: 0.3, d: 0.6, k: 1 }, { x: 0.75, d: 0.55, k: 0.6 }],
  arid: [{ x: 0.7, d: 0.6, k: 1 }],
  python: [{ x: 0.3, d: 0.65, k: 1 }],
  burrow: [{ x: 0.3, d: 0.6, k: 1 }],
  paludarium: [{ x: 0.3, d: 0.7, k: 1 }, { x: 0.78, d: 0.65, k: 0.6 }],
  blackwater: [{ x: 0.3, d: 0.6, k: 1 }, { x: 0.72, d: 0.5, k: 0.7 }],
  malawi: [{ x: 0.27, d: 0.6, k: 1 }, { x: 0.74, d: 0.55, k: 0.85 }],
  stream: [{ x: 0.28, d: 0.6, k: 1 }, { x: 0.7, d: 0.5, k: 0.6 }],
  hillstream: [{ x: 0.35, d: 0.6, k: 1 }, { x: 0.72, d: 0.5, k: 0.5 }],
};
/** Coral mixes of the reef sub-styles (lane SS2; the plain reef keeps its own rolled mixes). */
const REEF_MIX: Record<string, Record<string, number>> = {
  softreef: { leather: 2, mushroom: 2, zoanthid: 2, hammer: 1.2, torch: 1.2, macroalgae: 1, seafan: 0.4 },
  spsreef: { acropora: 2, acrofine: 2, montiplate: 1.5, montipora: 1.5, mushroom: 0.3 },
  clownnano: { zoanthid: 1.5, mushroom: 1.5, hammer: 1, montipora: 1, macroalgae: 0.5 },
};
/** Corals that stand up high on the rock (the rest sit low and on the sand). */
export const HIGH_CORAL: ReadonlySet<string> = new Set(['acropora', 'montipora', 'acrofine', 'montiplate', 'seafan']);
/** Where a set's groups stand (fractions of L and D, weight k): what the substrate's hills follow (scene/scapeground.ts). */
export function styleFoci(id: LayoutId, seed: number, comp?: CompId): readonly Focus[] {
  const st = starterStyle(seed, comp);
  return (st.classic && DESIGNED_FOCI[id]) || st.foci;
}
/** Plant height across the tank for a composition: tallest at the groups (by weight), down to 0.35 between them. */
export const heightAt = (foci: readonly Focus[], xf: number) => 0.35 + 0.65 * Math.max(0, ...foci.map(f => Math.sqrt(f.k) * Math.exp(-(((xf - f.x) / 0.24) ** 2))));
function rolledStyle(seed: number): Style {
  const q = rng(seed * 104723 + 17), pick = <T>(a: T[]) => a[Math.floor(q() * a.length) % a.length];
  if (seed === 1) return { classic: true, scale: 1, foci: [{ x: 0.5, d: 0.5, k: 1 }], wild: 0, open: 0.5, comp: 'any' };
  q(); q(); // the density roll before lane SD: still drawn, so every older seed keeps its composition, scale and lean
  const scale = 0.65 + q() * 0.8, j = () => (q() - 0.5) * 0.1, side = q() < 0.5 ? 1 : -1, s = (f: number) => 0.5 + side * (f - 0.5);
  const foci: Focus[] = pick<() => Focus[]>([
    () => [{ x: 0.5 + j(), d: 0.5 + j(), k: 1 }],                                          // centre
    () => [{ x: s(0.28) + j(), d: 0.55 + j(), k: 1 }],                                     // one side, open water on the other
    () => [{ x: s(0.24) + j(), d: 0.55 + j(), k: 1 }, { x: s(0.76) + j(), d: 0.5 + j(), k: 0.55 + q() * 0.4 }], // two groups, a valley between
    () => [{ x: s(0.36) + j(), d: 0.55 + j(), k: 1 }, { x: s(0.7) + j(), d: 0.4 + j(), k: 0.35 + q() * 0.2 }], // thirds: main + a smaller one
    (n = 3 + Math.floor(q() * 2)) => Array.from({ length: n }, (_, i) => ({ x: (i + 0.5 + (q() - 0.5) * 0.6) / n, d: 0.3 + q() * 0.45, k: 0.4 + q() * 0.4 })), // scattered
  ])();
  const open = foci.length === 1 ? 1 - foci[0].x : foci.length === 2 ? (foci[0].x + foci[1].x) / 2 : -1; // open water (fraction of L), -1 none
  return { classic: false, scale, foci, wild: q(), open, comp: 'any' };
}

/**
 * The density sliders (lane SD; continuous and widened 2026-10-15, Nathan: "from a single plant / rock / fish all the
 * way up to a level where it no longer looks good at all"). A value is in stop units: 0..4 are the old stops (Sparse ..
 * Packed, animals None .. Full), hardscape and plants run on down to -1 (one piece) and up to 6 (far too dense), animals
 * up to 6 (well past a safe bioload). `DENS_NAMES[i]` names value i - 1; `ANIMAL_NAMES[i]` names value i.
 */
export const DENS_RANGE = [-1, 6] as const, ANIMAL_RANGE = [0, 6] as const;
export const DENS_NAMES = ['One piece', 'Sparse', 'Light', 'Medium', 'Full', 'Packed', 'Overgrown', 'Far too much'] as const;
export const ANIMAL_NAMES = ['None', 'Few', 'Some', 'Many', 'Full', 'Overstocked', 'Far overstocked'] as const;
/** A slider value shown as 1..10 (Nathan 2026-10-15: numbers, not names); animals at 0 are None. */
export function densName(k: 'hard' | 'plant' | 'animal', v: number) {
  if (k === 'animal') return v <= 0 ? 'None' : String(clamp(Math.round(v / ANIMAL_RANGE[1] * 10), 1, 10));
  return String(1 + Math.round((clamp(v, ...DENS_RANGE) - DENS_RANGE[0]) / (DENS_RANGE[1] - DENS_RANGE[0]) * 9));
}
/** Medium hardscape and plants (the set as designed), no animals: what a new tank and an old file's seed 1 get. */
export const DEFAULT_DENS: LayerDens = { hard: 2, plant: 2, animal: 0 };
/** The layers a starter set is drawn in, each from its own random stream: hardscape first, plants and corals placed
 *  round it, then animals (scene/starter.ts). */
export type Layer = 'hard' | 'plant' | 'animal';
/** A rim planter (lane OG2) belongs to the plant layer: it goes and comes with the houseplants it carries, and the hardscape's resizing never reaches it. */
export const layerOf = (it: Pick<Item, 'kind'> & { variant?: string }): Layer => it.kind === 'plant' || it.kind === 'coral' || it.kind === 'artificial' || it.variant === 'planter' ? 'plant' : 'hard';

/**
 * What each starter style allows (lane SD). `hard` / `plant`: the density at Sparse and at Packed; Medium is 1, the set
 * as designed, and the stops between are even steps (`stopDens`). `stones`: a style that counts its stones (iwagumi:
 * odd numbers, 7 at most) gives the count per stop instead. `animals`: the species pool (scene/starter.ts) a full tank
 * is stocked from. A new style adds a row here and a branch in `starterItems`.
 */
export interface StyleSpec { hard: [number, number]; plant: [number, number]; stones?: readonly number[]; animals: readonly string[] }
export const STYLES: Record<Exclude<LayoutId, 'none'>, StyleSpec> = {
  stones: { hard: [0.3, 2.4], plant: [0.3, 2.2], animals: ['danio', 'tigerbarb', 'cherrybarb', 'kribensis', 'bronzecory', 'bristlenose', 'platy', 'nerite', 'kuhli'] },
  driftwood: { hard: [0.35, 2.2], plant: [0.4, 2.2], animals: ['cardinal', 'rummynose', 'angel', 'honeygourami', 'bolivianram', 'gbr', 'pandacory', 'bristlenose', 'kuhli', 'amano', 'nerite', 'exclamation', 'merah', 'dwarfrasbora'] },
  planted: { hard: [0.3, 2], plant: [0.6, 2.4], animals: ['neon', 'cardinal', 'rummynose', 'harlequin', 'ember', 'cherrybarb', 'dwarfgourami', 'betta', 'honeygourami', 'bolivianram', 'pandacory', 'oto', 'amano', 'cherryshrimp', 'nerite', 'exclamation', 'merah', 'dwarfrasbora'] },
  iwagumi: { hard: [0.55, 1.8], plant: [0.4, 2], stones: [3, 3, 5, 5, 7], animals: ['ember', 'chili', 'harlequin', 'rummynose', 'cpd', 'neon', 'oto', 'amano', 'cherryshrimp', 'nerite'] },
  swamp: { hard: [0.3, 2.5], plant: [0.5, 2], animals: ['dartfrog', 'treefrog', 'firetoad', 'firenewt', 'guppy', 'ember', 'ramshorn'] },
  reef: { hard: [0.4, 2], plant: [0.4, 2.2], animals: ['ocellaris', 'royalgramma', 'firefish', 'banggai', 'chromis', 'sixline', 'watchman', 'coralbeauty', 'yellowtang', 'cleanershrimp', 'turbo', 'hermit'] },
  // lane SS (2026-10-15). Dutch: no hardscape up to Medium, a stone or a small piece of wood or two past it
  nature: { hard: [0.4, 2], plant: [0.4, 2.2], animals: ['cardinal', 'rummynose', 'harlequin', 'ember', 'cpd', 'betta', 'honeygourami', 'pandacory', 'oto', 'amano', 'cherryshrimp', 'nerite', 'exclamation', 'merah', 'dwarfrasbora'] },
  dutch: { hard: [0.2, 1.6], plant: [0.5, 2.2], animals: ['neon', 'cardinal', 'rummynose', 'harlequin', 'platy', 'dwarfgourami', 'bolivianram', 'sae', 'oto', 'amano', 'cherryshrimp', 'nerite'] },
  jungle: { hard: [0.4, 2], plant: [0.6, 2.4], animals: ['angel', 'cardinal', 'rummynose', 'hatchet', 'gbr', 'bolivianram', 'pandacory', 'bronzecory', 'bristlenose', 'kuhli', 'honeygourami', 'nerite', 'exclamation', 'merah', 'dwarfrasbora'] },
  forest: { hard: [0.4, 2], plant: [0.4, 2], animals: ['ember', 'chili', 'cpd', 'harlequin', 'neon', 'pandacory', 'oto', 'amano', 'cherryshrimp', 'nerite', 'exclamation', 'merah', 'dwarfrasbora'] },
  // lane SS2 (2026-10-16)
  rainforest: { hard: [0.4, 2], plant: [0.4, 2.2], animals: ['crestedgecko', 'crestedharlequin'] },
  arid: { hard: [0.4, 2], plant: [0.3, 2], animals: ['leopardgecko'] },
  jumper: { hard: [0.4, 2], plant: [0.4, 2.2], animals: ['regaljumper'] },
  python: { hard: [0.5, 2], plant: [0.3, 2], animals: ['ballpython'] },
  burrow: { hard: [0.5, 2], plant: [0.3, 2], animals: ['chacogoldenknee'] },
  frogs: { hard: [0.4, 2], plant: [0.4, 2.2], animals: ['treefrog', 'dartfrog'] },
  paludarium: { hard: [0.3, 2.5], plant: [0.5, 2.2], animals: ['dartfrog', 'treefrog', 'firetoad', 'firenewt', 'chili', 'ember', 'guppy', 'ramshorn'] },
  blackwater: { hard: [0.5, 2.2], plant: [0.3, 1.8], animals: ['cardinal', 'rummynose', 'harlequin', 'ember', 'angel', 'bolivianram', 'pandacory', 'bristlenose', 'kuhli', 'hatchet', 'exclamation', 'merah', 'dwarfrasbora'] },
  malawi: { hard: [0.5, 2], plant: [0.2, 1.4], animals: ['yellowlab', 'peacock', 'demasoni', 'kadango', 'labeo', 'auratus', 'afra', 'syno', 'nerite'] }, // lane AQ: livingstonii left out (eats demasoni / nerite)
  stream: { hard: [0.4, 2], plant: [0.5, 2.2], animals: ['danio', 'whitecloud', 'tigerbarb', 'cherrybarb', 'chili', 'ember', 'kuhli', 'oto', 'amano', 'nerite', 'exclamation', 'merah', 'dwarfrasbora'] },
  hillstream: { hard: [0.5, 2.2], plant: [0.3, 1.8], animals: ['hillstream', 'danio', 'whitecloud', 'oto', 'nerite', 'cherryshrimp'] },
  softreef: { hard: [0.4, 2], plant: [0.4, 2.2], animals: ['ocellaris', 'royalgramma', 'firefish', 'banggai', 'chromis', 'watchman', 'cleanershrimp', 'turbo', 'hermit'] },
  spsreef: { hard: [0.4, 2], plant: [0.4, 2.2], animals: ['royalgramma', 'firefish', 'chromis', 'sixline', 'coralbeauty', 'yellowtang', 'cleanershrimp', 'turbo', 'hermit'] },
  clownnano: { hard: [0.4, 1.8], plant: [0.4, 2], animals: ['bta', 'ocellaris', 'royalgramma', 'firefish', 'cleanershrimp', 'turbo', 'hermit'] },
};
/** A slider value as a density within a style's [Sparse, Packed] range: Medium (2) is 1, smooth in between. Past
 *  Packed it keeps climbing, to three times Packed at 6; below Sparse it stays Sparse (the layer is then thinned to a
 *  share of its pieces, `keepShare`). */
export function stopDens(stop: number, [lo, hi]: readonly [number, number]) {
  const s = clamp(stop, 0, 6);
  return s <= 2 ? lo + (1 - lo) * s / 2 : s <= 4 ? 1 + (hi - 1) * (s - 2) / 2 : hi * (1 + (s - 4));
}
/** Below Sparse (value -1..0): the share of the Sparse layer's pieces kept, down to one piece at -1. */
export const keepShare = (stop: number) => stop >= 0 ? 1 : clamp(stop + 1, 0, 1);
/** A file from before lane SD: the stops nearest the density its seed rolled then (sparse 0.3-0.6, medium 0.8-1.2,
 *  packed 1.5-2.4), no animals (the starter sets never placed any). */
export function legacyDens(seed: number): LayerDens {
  if (seed === 1) return { ...DEFAULT_DENS };
  const q = rng(seed * 104723 + 17), b = q(), dens = b < 0.34 ? 0.3 + q() * 0.3 : b < 0.67 ? 0.8 + q() * 0.4 : 1.5 + q() * 0.9;
  const stop = dens < 0.45 ? 0 : dens < 0.7 ? 1 : dens < 1.3 ? 2 : dens < 1.9 ? 3 : 4;
  return { hard: stop, plant: stop, animal: 0 };
}
/** Stone height over size, per stone (an iwagumi stone is sized from the height it should stand). */
const STONE_RATIO: Record<string, number> = { seiryu: 0.62, river: 1.1 };

/**
 * Starter set: the old preset layouts, now placing ordinary editable items, drawn in the seed's `starterStyle` at the
 * layout's density stops. Deterministic in (layout, seed, stops, tank, ground). Each layer draws from its own random
 * stream (seed x layer), so a plant-stop change leaves every rock where it was. `keepHard`: the hardscape to keep (a
 * plants-only regenerate); plants are then placed round those pieces, wherever they now stand.
 */
export function starterItems(S: TankSetup, keepHard?: Item[]): Item[] {
  const out = starterItemsRaw(S, keepHard);
  return drawnUids(out, 'i', itemKey); // DX0: every drawn piece has an identity, the same for the same draw
}
function starterItemsRaw(S: TankSetup, keepHard?: Item[]): Item[] {
  const T = S.tank, { L, H, D } = T, id = S.layout.id, out: Item[] = keepHard ? keepHard.map(it => ({ ...it })) : [];
  if (id === 'none') return out;
  const spec = STYLES[id], DS = S.layout.dens ?? DEFAULT_DENS, sub = (x: number, d: number) => groundHeight(S, T, x, d);
  const st = starterStyle(S.layout.seed, S.layout.comp), designed = st.classic; // designed: seed 1, the set's own materials and groups
  const stream = (k: number, sd = S.layout.seed) => rng(sd * 7919 + id.length * 104729 + k * 1000003);
  // the layer being drawn: its random stream, a second one for style picks (so a pick does not shift with the count of
  // pieces drawn before it), its density, and `classic` = the set exactly as designed (seed 1 at Medium)
  let r = stream(1), q = stream(11), dens = 1, classic = false, nid = out.reduce((m, it) => Math.max(m, it.id), 0) + 1;
  const pick = <T>(a: T[]) => a[Math.floor(q() * a.length) % a.length];
  const layer = (k: 'hard' | 'plant', draw: () => void) => {
    if (k === 'hard' && keepHard) return;
    const stop = DS[k], n0 = out.length; const sd = k === 'plant' ? S.layout.plantSeed ?? S.layout.seed : S.layout.seed; r = stream(k === 'hard' ? 1 : 2, sd); q = stream(k === 'hard' ? 11 : 12, sd);
    dens = stopDens(stop, spec[k]); classic = designed && stop === 2;
    if (k === 'plant' && id === 'malawi' && stop <= 0) return; // V34: a Malawi rock tank at plant density 0 or below is plant-free; Sparse (above 0) keeps its few anubias and ferns
    draw();
    if (k === 'hard' && dens > 1 && !classic && id !== 'iwagumi' && id !== 'dutch' && shapeOf(T) === 'rect') fillFloor(n0);
    if (stop < 0) { // below Sparse: keep the first pieces the layer placed (the main ones come first), one at the least
      const mine = out.slice(n0).filter(it => layerOf(it) === k), keep = new Set(mine.slice(0, Math.max(1, Math.round(mine.length * keepShare(stop)))));
      out.splice(n0, out.length - n0, ...out.slice(n0).filter(it => layerOf(it) !== k || keep.has(it)));
    }
  };
  const seed = () => 1 + Math.floor(r() * 1e9);
  /**
   * Past Medium the hardscape fills the floor (Nathan 2026-10-20: on a small tank the pieces, sized for a big one, piled
   * up in the middle and the slider did nothing). Pieces from index `n0` on are eased apart (clipping through each other
   * is fine, through the glass is not), the oversized ones are cut down to the tank, and the holes left are filled with
   * pieces of the same kinds resized to the hole, until the share of floor covered reaches the density's target.
   */
  const fillFloor = (n0: number) => {
    const rad0 = (it: Item) => { const [l, , w] = itemDims(it); return 0.5 * Math.max(l, w) * 0.7; }, memo = new Map<Item, number>();
    const rad = (it: Item) => { let v = memo.get(it); if (v == null) memo.set(it, v = rad0(it)); return v; };
    const mine = () => out.slice(n0).filter(it => layerOf(it) === 'hard' && !it.lift && it.variant !== 'climb' && it.kind !== 'cave');
    let ps = mine();
    if (!ps.length) return;
    const cap = Math.min(L, D) * (0.4 - 0.04 * Math.min(dens - 1, 3));
    for (const it of ps) { const k = cap / rad(it); if (k < 1) { it.size = Math.max(LIBRARY[it.variant]?.min ?? 10, Math.round(it.size * k)); memo.delete(it); } }
    const inside = (it: Item) => { const m = Math.min(rad(it) * 0.6, Math.min(L, D) * 0.45); it.x = clamp(it.x, m, L - m); it.depth = clamp(it.depth, m, D - m); };
    for (let pass = 0; pass < 14; pass++) {
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
        const a = ps[i], b = ps[j], want = (rad(a) + rad(b)) * 0.55;
        let dx = b.x - a.x, dd = b.depth - a.depth, d = Math.hypot(dx, dd);
        if (d >= want) continue;
        if (d < 1) { dx = 1; dd = 0; d = 1; }
        const push = (want - d) / 2, ux = dx / d, ud = dd / d;
        a.x -= ux * push; a.depth -= ud * push; b.x += ux * push; b.depth += ud * push;
      }
      ps.forEach(inside);
    }
    // holes: the open floor point farthest from every piece's edge and from the glass, then a piece sized to it
    const target = clamp(0.3 + 0.22 * (dens - 1), 0.3, 0.92), step = Math.max(12, Math.sqrt(L * D / 1200)), kinds = [...new Set(ps.map(it => it.variant))];
    for (let added = 0; added < 30; added++) {
      let best = { x: 0, d: 0, free: 0 }, hit = 0, cells = 0;
      const n = ps.length, px = ps.map(it => it.x), pd = ps.map(it => it.depth), pr = ps.map(it => rad(it) * 0.8);
      for (let x = step / 2; x < L; x += step) for (let d = step / 2; d < D; d += step) {
        cells++;
        let free = Math.min(x, L - x, d, D - d) * 1.6;
        for (let i = 0; i < n; i++) free = Math.min(free, Math.sqrt((x - px[i]) ** 2 + (d - pd[i]) ** 2) - pr[i]);
        if (free <= 0) hit++;
        if (free > best.free) best = { x, d, free };
      }
      if (hit / cells >= target || best.free < 18) break;
      const v = kinds[Math.floor(r() * kinds.length)], probe = makeItem(T, v, 0, 1, 0, 0, { size: 100 }, S), k = 100 / rad0(probe);
      const it = put(v, best.x, best.d, clamp(best.free * 1.15 * k, LIBRARY[v]?.min ?? 10, LIBRARY[v]?.max ?? 400), tip(v, 0.5), true);
      inside(it); ps = [...ps, it];
    }
  };
  const many = (n: number, k = 1) => Math.max(0, Math.round(n * dens * k + (classic ? 0 : r() - 0.5)));
  // The layouts are drawn on the L x D box. A round tank or bowl squeezes the box onto its disc of ground (elliptical
  // grid mapping) instead of clamping each piece in, which piled a whole layout onto one ring round the middle
  // (2026-10-12): the back row stays at the back, the corners land at the rim. A bowl's disc is the glass at the ground.
  const bowl = shapeOf(T) === 'bowl', disc = radialTerrain(T);
  const map = (x: number, d: number) => {
    if (!disc) return { x, d };
    const u = clamp(2 * x / L - 1, -1, 1), v = clamp(2 * d / D - 1, -1, 1), a = u * Math.sqrt(1 - v * v / 2), b = v * Math.sqrt(1 - u * u / 2);
    let rx = L / 2, rd = D / 2;
    if (bowl) for (let k = 0; k < 3; k++) rx = rd = bowlRadius(T, sub(L / 2 + a * rx, D / 2 + b * rd)) - 3;
    return { x: L / 2 + a * rx, d: D / 2 + b * rd };
  };
  /** A piece at (x, d) on the box (`raw`: already a spot in the tank, e.g. on a piece placed before). */
  const put = (variant: string, x: number, d: number, size: number, o: Partial<Item> = {}, raw = false) => {
    const p = raw ? { x, d } : map(x, d);
    const it = makeItem(T, variant, nid++, seed(), p.x, p.d, { yaw: Math.round((r() - 0.5) * 360), size: Math.round(size), ...o }, S);
    out.push(it); return it;
  };
  /** The hardscape pieces placed so far (or kept), e.g. the wood to tie ferns on. */
  const solids = () => out.filter(it => layerOf(it) === 'hard');
  /** Lean and tip for a solid piece in this style (none for a designed set or a round river stone). */
  /** VH (R273): a rock stacked on another stays over it. Pulls (x, d) to within 0.2 of the lower rock's length of its centre, so the upper rock's
   *  middle is over what holds it (VR0 scoring: the stacked rocks were the only ones whose centre fell outside their support). Same rng draws. */
  const over = (u: Item, x: number, d: number): [number, number] => { const m = 0.2 * u.size, dx = x - u.x, dd = d - u.depth, h = Math.hypot(dx, dd); return h > m ? [u.x + dx * m / h, u.depth + dd * m / h] : [x, d]; };
  const tip = (variant: string, k = 1): Partial<Item> => designed || variant === 'river' ? {} : { pitch: Math.round((r() - 0.5) * 50 * st.wild * k), tilt: Math.round((r() - 0.5) * 40 * st.wild * k) };
  const room = (x: number, d: number, lift = 0) => H - sub(x, d) - lift - 15; // headroom to the water line
  /** A plant (facing the glass give or take 15°); too little headroom = left out. In a bowl it is cut
   *  down to fit under the sphere where it stands (to half its height at most; clampItem eases the rest in off the
   *  glass), so plants rise towards the middle instead of all moving there. */
  const plant = (type: PlantType, x: number, d: number, h: number, lift = 0, raw = false) => {
    const p = raw ? { x, d } : map(x, d);
    // a fern, anubias, buce or moss set on the floor goes onto the nearest stone or wood instead
    if (!lift && EPIPHYTES.has(type)) { const at = perch({ ...S, items: out }, p.x, p.d, r, solids()); if (at) { p.x = at.x; p.d = at.depth; lift = at.lift; } }
    let hh = Math.min(h, room(p.x, p.d, lift), (Math.min(L, D) - 6) * PLANT_ASPECT[type]);
    if (bowl) {
      const { R, c } = bowlDims(T), y0 = sub(p.x, p.d) + lift, q0 = Math.hypot(p.x - L / 2, p.d - D / 2);
      const h0 = hh;
      for (let k = 0; k < 3; k++) { const q = q0 + hh / PLANT_ASPECT[type] / 2 + 3; hh = Math.max(h0 / 2, Math.min(hh, (q < R ? c + Math.sqrt(R * R - q * q) : 0) - y0)); }
    }
    if (hh > 15) put(type, p.x, p.d, hh, { yaw: Math.round((r() - 0.5) * 30), lift }, true);
  };
  /** Carpet from depth d0 to d1 (fractions of D, 0 = front glass). A carpet over most of the floor (iwagumi) is a
   *  jittered grid with a ragged back edge; a band along the front read as a strip by the glass (Nathan 2026-10-13),
   *  so a narrow one is laid as round patches instead, mostly towards the front but free to wander back (in a round tank
   *  spread from side to side, so the carpet reaches the rim, not one patch in the middle). Off a classic
   *  set, a sparse style leaves bare patches. */
  const carpet = (d0: number, d1: number, skip?: (x: number, d: number) => boolean, step = 1) => {
    const ph = [r() * 6, r() * 6, 0.004 + r() * 0.006], patchy = !classic && dens < 1 ? 0.9 - dens : -2;
    if (d1 - d0 < 0.6) {
      const n = Math.max(2, Math.round(L * D * (d1 - d0 + 0.2) / 45000 * clamp(dens, 0.5, 1.5) / (step * step)));
      for (let i = 0; i < n; i++) {
        const cx = disc ? L * (i + 0.2 + r() * 0.6) / n : L * (0.04 + r() * 0.92), cd = D * Math.min(0.85, d0 + (d1 - d0 + 0.35) * r() ** 1.5), rad = 60 + r() * 120;
        for (let k = 0, m = Math.max(1, Math.round((rad / 55) ** 2)); k < m; k++) {
          const a = r() * 6.28, q = k ? rad * Math.sqrt(r()) : 0, p = map(clamp(cx + Math.cos(a) * q, 40, L - 40), clamp(cd + Math.sin(a) * q * 0.8, 30, D - 30));
          if (!skip?.(p.x, p.d)) put('carpet', p.x, p.d, 120 + r() * 50, {}, true);
        }
      }
      return;
    }
    const soft = D * 0.18;
    for (let d = D * d0 + 45; d <= D * d1 + soft; d += 95 * step) for (let x = 60 + r() * 60; x < L - 40; x += 115 * step) {
      const xx = x + (r() - 0.5) * 100, dd = Math.min(d + (r() - 0.5) * 85, D - 30);
      if (dd > D * d1 && r() < (dd - D * d1) / soft) continue;
      if (Math.sin(xx * ph[2] + ph[0]) + Math.sin(dd * ph[2] * 1.7 + ph[1]) < patchy * 2 - 0.6) continue;
      const p = map(clamp(xx, 40, L - 40), Math.max(dd, 30));
      if (!skip?.(p.x, p.d)) put('carpet', p.x, p.d, 140 + r() * 30, {}, true);
    }
  };
  /**
   * Plants scattered in clumps over the floor, with no rows (Nathan 2026-10-13: rows of short plants in front and tall
   * ones behind "look like a farm"). Depth only sets the odds: each kind has a heat zone (anubias front, ferns and
   * swords in the middle, stems and grass behind) and the height a clump may reach rises front to back, but any clump
   * lands at a random spot. `w` weights the kinds, `n` clumps (before density), between depths d0..d1; inside the
   * open-water `gap` (fraction of L, the front 60 %) a clump is mostly turned away. Clumps keep off the hardscape.
   */
  const ZONE: Partial<Record<PlantType, [number, number]>> = { anubias: [0.2, 0.35], fern: [0.4, 0.38], sword: [0.5, 0.35], grass: [0.78, 0.4], stem: [0.75, 0.38], stemred: [0.78, 0.36],
    crypt: [0.3, 0.35], buce: [0.2, 0.3], rotala: [0.78, 0.36], ludwigia: [0.72, 0.36], balansae: [0.85, 0.35], ozelot: [0.45, 0.35], sagittaria: [0.08, 0.25], lotus: [0.5, 0.3],
    tropfern: [0.5, 0.4], fittonia: [0.2, 0.3], bromeliad: [0.35, 0.3], sphagnum: [0.2, 0.3], hairgrass: [0.3, 0.3] };
  const CAP: Partial<Record<PlantType, number>> = { anubias: clamp(H * 0.22, 60, 130), fern: clamp(H * 0.4, 90, 240), sword: clamp(H * 0.6, 120, 380),
    crypt: clamp(H * 0.25, 60, 160), buce: clamp(H * 0.15, 40, 100), ozelot: clamp(H * 0.45, 100, 300), sagittaria: clamp(H * 0.12, 40, 80), lotus: clamp(H * 0.35, 80, 220),
    tropfern: clamp(H * 0.3, 80, 200), fittonia: clamp(H * 0.12, 40, 90), bromeliad: clamp(H * 0.14, 45, 95), sphagnum: 50, hairgrass: 80 };
  const STEMLIKE = new Set<PlantType>(['stem', 'stemred', 'rotala', 'ludwigia']);
  const scatter = (w: Partial<Record<PlantType, number>>, n: number, o: { d0?: number; d1?: number; gap?: number; half?: number; prof?: readonly Focus[]; low?: number; crowd?: number } = {}) => {
    const { d0 = 0.08, d1 = 0.96, gap = -1, half = 0, prof, low = 0, crowd = 0 } = o, hs = designed ? 1 : 0.75 + 0.25 * st.scale;
    const solid = solids().map(it => [it.x, it.depth, itemDims(it)[0] * 0.4] as const);
    const centres: [number, number][] = [];
    for (let c = 0, tries = 0, want = Math.max(1, Math.round(n * dens)); c < want && tries < want * 12; tries++) {
      // best of 3 candidates (farthest from the clumps so far): spread out, not even
      let best: [number, number] | null = null, bd = -1;
      for (let k = 0; k < 3; k++) {
        const x = L * (0.03 + r() * 0.94), t = d0 + r() * (d1 - d0), d = D * t;
        if (r() > 0.65 + 0.35 * t) continue;                                    // the back fills up a little more than the front
        if (crowd && prof && r() < crowd * (1 - heightAt(prof, x / L))) continue; // `crowd`: clumps gather at the composition's groups
        if (gap >= 0 && t < 0.6 && Math.abs(x / L - gap) < half && r() < 0.85) continue;
        if (solid.some(([sx, sd, sr]) => Math.hypot(x - sx, d - sd) < sr)) continue;
        const dist = Math.min(1e6, ...centres.map(([cx, cd]) => Math.hypot(x - cx, d - cd)));
        if (dist > bd) { bd = dist; best = [x, d]; }
      }
      if (!best) continue;
      centres.push(best); c++;
      const [x, d] = best, t = d / D;
      // the kind: its weight times how well this depth suits it (a soft bump, so strays happen)
      const odds = (Object.keys(w) as PlantType[]).map(k => { const [m, s] = ZONE[k] ?? [0.5, 0.3]; return [k, w[k]! * (0.2 + Math.exp(-(((t - m) / s) ** 2)))] as const; });
      let pickK = r() * odds.reduce((a, [, v]) => a + v, 0), type = odds[0][0];
      for (const [k, v] of odds) if ((pickK -= v) <= 0) { type = k; break; }
      const p = map(x, d), reach = (H - sub(p.x, p.d)) * (0.3 + 0.7 * Math.min(1, Math.max(0, t) ** 1.1)) * (0.75 + r() * 0.45) * hs * (prof ? low + (1 - low) * heightAt(prof, x / L) : 1);
      const h0 = Math.min(CAP[type] ? CAP[type]! * (0.7 + r() * 0.4) : Infinity, reach);
      const m = STEMLIKE.has(type) ? 2 + Math.floor(r() * 4) : type === 'grass' || type === 'balansae' ? 2 + Math.floor(r() * 3) : type === 'sword' ? (r() < 0.25 ? 2 : 1) : 1 + Math.floor(r() * 2);
      const rad = type === 'sword' ? 55 : type === 'anubias' ? 30 : 38;
      for (let k = 0; k < m; k++) {
        const a = r() * 6.28, q = k ? rad * Math.sqrt(r()) : 0, dx = Math.cos(a) * q, dd = Math.sin(a) * q;
        plant(type, clamp(x + dx, 15, L - 15), clamp(d + dd, 15, D - 15), h0 * (0.85 + r() * 0.2 + 0.15 * dd / rad));
      }
    }
  };
  /** An explicit composition (the picker) shapes plant heights in the older sets too; 'any' leaves them as they were. */
  const compProf = st.comp !== 'any' ? st.foci : undefined;
  /** A plant tied onto limb k of a piece of wood, t along it. */
  const limbsOf = (w: Item) => woodLimbs(w.variant, w.seed, w.size);
  const onLimb = (w: Item, type: PlantType, k: number, t: number, h: number) => {
    const limbs = limbsOf(w), p = itemToTank(S, w, along(limbs[k].pts, t));
    plant(type, p.x, p.depth, h, Math.max(0, p.y + limbs[k].r0 * 0.2 - sub(p.x, p.depth)), true);
  };
  /** Wood sized for its kind (manzanita by height; the others by length, kept inside the tank). */
  const woodSize = (v: string, g: number) => v === 'manzanita' ? H * (0.6 + r() * 0.3) * g : v === 'mopani' ? Math.min(L * 0.35, D * 1.2) * g : v === 'spider' ? Math.min(L * 0.55, D * 1.6) * g : Math.min(L * 0.7, H * 0.82 / 0.68, D * 2.2) * g;
  /** A floating plant patch (rides the water line wherever it is put). */
  const floater = (v: PlantType, x: number, d: number, spread: number) => put(v, x, d, LIBRARY[v].size, { spread: Math.round(spread) });
  /** A small stone group (an accent for planted / wood sets). */
  const rocks = (f: Focus, variant: string, s0: number) => {
    put(variant, L * f.x, D * f.d, s0 * 1.3, tip(variant));
    for (let i = 0, n = many(3, f.k); i < n; i++) { const a = r() * 6.28, dd = s0 * (0.7 + r() * 0.5); put(variant, L * f.x + Math.cos(a) * dd, D * f.d + Math.sin(a) * dd * 0.6, s0 * (0.4 + r() * 0.4), tip(variant)); }
  };

  if (id === 'stones') {
    const base = clamp(Math.min(L, D * 1.6, H * 1.4) * 0.22, 50, 180) * st.scale;
    layer('hard', () => {
      const mats = designed ? ['river'] : pick([['river'], ['river'], ['seiryu'], ['dragon'], ['lava'], ['slate'], ['river', 'lava'], ['seiryu', 'dragon'], ['dragon', 'lava']]);
      const mat = () => mats[Math.floor(r() * mats.length)];
      for (const f of st.foci) {
        const s0 = base * Math.sqrt(f.k), cx = L * f.x * (classic ? 0.9 + r() * 0.2 : 1), cz = D * f.d, v0 = mat();
        const main = put(v0, cx, cz, s0 * 1.4, tip(v0, 0.6));
        for (let i = 0, n = many(7, f.k); i < n; i++) {
          const a = (i / n) * Math.PI * 2 + r() * 0.5, s = s0 * (0.4 + r() * 0.35), dist = s0 * (0.65 + r() * 0.35) * (classic ? 1 : 0.7 + 0.5 / dens), v = mat();
          put(v, cx + Math.cos(a) * dist, clamp(cz + Math.sin(a) * dist * 0.7, s * 0.5, D - s * 0.5), s * (1 + r() * 0.4), tip(v));
        }
        // stones resting on the main one; slate stacks into a ledge of shrinking slabs
        let top = itemDims(main)[1] * (v0 === 'slate' ? 0.95 : 0.8), under = main;
        for (let i = 0, n = v0 === 'slate' ? 2 + Math.floor(r() * 3) : dens < 0.5 ? 0 : 2; i < n; i++) {
          const s = v0 === 'slate' ? s0 * 1.4 * (0.85 - 0.12 * i) : s0 * (0.35 + r() * 0.15) * 1.1;
          const [ox, od] = over(under, cx + (r() - 0.5) * s0 * 0.5, cz + (r() - 0.5) * s0 * 0.3), it = put(v0, ox, od, s, { lift: top, ...(v0 === 'slate' ? { pitch: Math.round((r() - 0.5) * 8) } : tip(v0, 0.4)) }); under = it;
          if (v0 === 'slate') top += itemDims(it)[1] * 0.95;
        }
        for (let i = 0, n = many(16, f.k); i < n; i++) {
          const a = r() * Math.PI * 2, dist = s0 * (1.1 + r() * (classic ? 1 : 0.6 + 1.2 / dens)), s = 12 + r() * 16;
          put(mat(), clamp(cx + Math.cos(a) * dist, 20, L - 20), clamp(cz + Math.sin(a) * dist * 0.6, 20, D - 20), s * 1.2);
        }
      }
    });
    // off the designed set, now and then a few plants tucked round the foot of a group (more often, more of them, the
    // fuller the plant stop)
    layer('plant', () => {
      if (!classic) for (const f of st.foci) if (r() < clamp(0.2 + 0.25 * dens, 0, 0.85)) for (let i = 0, n = many(3, f.k); i < n; i++) {
        const s0 = base * Math.sqrt(f.k), cx = L * f.x, cz = D * f.d, a = r() * 6.28, dd = s0 * (0.9 + r() * 0.4);
        plant(r() < 0.5 ? 'anubias' : 'fern', cx + Math.cos(a) * dd, cz + Math.abs(Math.sin(a)) * dd * 0.6, clamp(H * (0.15 + r() * 0.15), 50, 160));
      }
    });
  } else if (id === 'iwagumi') {
    const mh = clamp(H * 0.5, 70, 330) * st.scale;
    layer('hard', () => {
      // a main stone and satellites stepping out to alternate sides, each smaller; the stop sets how many stones in all
      // (odd, 7 at most: the style's rule) and how far apart they stand. The designed set: 5 in fixed spots.
      const stone = designed ? 'seiryu' : pick(['seiryu', 'seiryu', 'dragon', 'lava', 'river']), side = (st.foci[0].x <= 0.5 ? 1 : -1) * (classic && r() < 0.5 ? -1 : 1);
      const lean = designed ? 7 : Math.round(4 + st.wild * 22), ratio = STONE_RATIO[stone] ?? 0.8; // size from the wanted height
      const total = DS.hard > 4 ? 7 + 2 * Math.round(DS.hard - 4) : spec.stones![clamp(Math.round(DS.hard), 0, 4)] ?? 5, foci = st.foci.slice(0, total), sk = foci.reduce((a, f) => a + f.k, 0);
      const share = foci.map(f => Math.floor((total - foci.length) * f.k / sk));
      share[0] += total - foci.length - share.reduce((a, b) => a + b, 0);
      foci.forEach((f, fi) => {
        const mx = classic ? L * (side > 0 ? 0.38 : 0.62) : L * f.x, md = D * f.d, k0 = Math.sqrt(f.k), n = share[fi];
        const spots: V3[] = classic ? [[mx, D * 0.55, 1], [mx + side * L * 0.2, D * 0.45, 0.6], [mx - side * L * 0.16, D * 0.7, 0.45], [mx + side * L * 0.36, D * 0.3, 0.3], [mx - side * L * 0.3, D * 0.35, 0.22]]
          : [[mx, md, k0], ...Array.from({ length: n }, (_, i): V3 => {
            const sg = i % 2 ? -side : side, dist = L * (0.05 + 0.045 * (i + 1)) * (0.7 + 0.6 * r()) * k0 * (0.6 + 0.5 / Math.sqrt(dens));
            return [mx + sg * dist, md + (r() - 0.5) * D * 0.45, k0 * 0.62 * Math.pow(0.8, i) * (0.75 + 0.5 * r())];
          })];
        for (const [x, d, k] of spots) {
          const h = mh * k;
          put(stone, clamp(x, h * 0.4, L - h * 0.4), clamp(d, h * 0.3, D - h * 0.3), h * ratio, { tilt: side * lean, ...(designed ? {} : { pitch: Math.round((r() - 0.3) * 20 * st.wild) }) });
        }
      });
    });
    layer('plant', () => {
      // round the stones where they stand now (kept or just placed): the carpet keeps off them, hair grass at their feet
      const placed = solids().map(it => [it.x, it.depth, it.size / (STONE_RATIO[it.variant] ?? 0.8) * 0.45] as const);
      const front = !classic && r() < 0.3; // carpet only in front of the stones, sand behind
      carpet(0.05, front ? 0.5 : 0.95, (x, d) => placed.some(([px, pd, rr]) => Math.hypot(x - px, (d - pd) * 1.3) < rr + 40));
      for (const [px, pd, rr] of placed) for (let i = 0, n = classic ? 3 : many(3); i < n; i++) plant('grass', px + (r() - 0.5) * rr * 2.4, pd + rr * 0.8 + r() * 20, (60 + r() * 40) * (designed ? 1 : 0.8 + 0.4 * st.scale), 0, true);
      if (!classic && dens > 1 && r() < 0.3 + 0.4 * (dens - 1)) scatter({ grass: 1 }, L * D / 60000, { d0: 0.65 });
    });
  } else if (id === 'driftwood') {
    const kinds = ['branch', 'branch', 'spider', 'manzanita', 'mopani'];
    layer('hard', () => {
      if (classic) {
        const flip = r() < 0.5, size = Math.min(L * 0.78, H * 0.82 / 0.68, D * 2.2), X = (f: number) => (flip ? 1 - f : f) * L;
        put('branch', L * 0.47, D * 0.62, size, { yaw: (flip ? 180 : 0) + Math.round((r() - 0.5) * 16) });
        for (let i = 0; i < 8; i++) { const s = 12 + r() * 18; put('river', X(0.1 + r() * 0.3), D * (0.6 + r() * 0.3), s * 1.2); }
        return;
      }
      // one piece of wood per group (three at most; one at the sparsest stop), pebbles round it; mostly one kind of wood
      const same = q() < 0.65, k0 = designed ? 'branch' : pick(kinds), pebble = designed ? 'river' : pick(['river', 'river', 'lava', 'dragon']);
      const vs = st.foci.map(() => same || designed ? k0 : pick(kinds));
      const groups = st.foci.slice(0, dens < 0.5 ? 1 : 3);
      const woodSize = (v: string, g: number) => v === 'manzanita' ? H * (0.6 + r() * 0.3) * g : v === 'mopani' ? Math.min(L * 0.35, D * 1.2) * g : v === 'spider' ? Math.min(L * 0.55, D * 1.6) * g : Math.min(L * 0.7, H * 0.82 / 0.68, D * 2.2) * g;
      groups.forEach((f, fi) => {
        put(vs[fi], L * f.x, D * (f.d + 0.08), woodSize(vs[fi], Math.sqrt(f.k) * st.scale), { yaw: Math.round((r() - 0.5) * 360) });
        for (let i = 0, n = many(5, f.k); i < n; i++) { const s = 12 + r() * 22; put(pebble, L * (f.x + (r() - 0.5) * 0.3), D * (f.d + (r() - 0.3) * 0.35), s * 1.2, tip(pebble)); }
      });
      // above Medium the wood itself thickens too (Nathan 2026-10-15: "far too much" looked like Medium): smaller pieces
      // piled round each group, drawn after the main ones so those stay put
      for (let j = groups.length, n = Math.min(16, Math.round(groups.length * dens)); j < n; j++) {
        const fi = j % groups.length, f = groups[fi], v = same || designed ? vs[fi] : pick(kinds);
        put(v, L * clamp(f.x + (r() - 0.5) * 0.45, 0.08, 0.92), D * clamp(f.d + (r() - 0.5) * 0.45, 0.15, 0.9), woodSize(v, Math.sqrt(f.k) * st.scale * (0.4 + r() * 0.3)), { yaw: Math.round((r() - 0.5) * 360), ...tip(v, 0.5) });
      }
    });
    layer('plant', () => {
      // ferns and anubias tied onto the wood, wherever it stands now
      const woods = solids().filter(it => it.kind === 'wood'), limbsOf = (w: Item) => woodLimbs(w.variant, w.seed, w.size);
      const tieOn = (w: Item, type: PlantType, k: number, t: number, h: number, dd = 0) => {
        const limbs = limbsOf(w), p = itemToTank(S, w, along(limbs[k].pts, t)), g = sub(p.x, p.depth + dd);
        plant(type, p.x, p.depth + dd, h, Math.max(0, p.y + limbs[k].r0 * 0.2 - g), true);
      };
      if (classic) {
        const wood = woods[0], flip = wood ? Math.abs(wood.yaw) > 90 : false, X = (f: number) => (flip ? 1 - f : f) * L;
        if (wood) {
          const n = limbsOf(wood).length;
          for (const t of [0.25, 0.55]) tieOn(wood, 'fern', 0, t, clamp(H * 0.4, 90, 220));
          for (const t of [0.4, 0.75]) tieOn(wood, 'anubias', n - 1, t, clamp(H * 0.22, 60, 130), 10);
        }
        plant('anubias', X(0.2), D * 0.55, clamp(H * 0.25, 60, 140));
        for (const fx of [0.04, 0.1, 0.9, 0.96]) plant('grass', X(fx), D * (0.85 + r() * 0.1), H * (0.8 + r() * 0.15));
        return;
      }
      woods.forEach((w, wi) => {
        const f = st.foci[wi] ?? { k: 0.6 }, limbs = limbsOf(w);
        for (let i = 0, n = many(4, f.k); i < n; i++) {
          const k = Math.floor(r() * limbs.length), t = 0.2 + r() * 0.6, p = itemToTank(S, w, along(limbs[k].pts, t)), fern = k === 0 ? r() < 0.7 : r() < 0.3;
          plant(fern ? 'fern' : 'anubias', p.x, p.depth, fern ? clamp(H * 0.35, 80, 220) * (0.7 + 0.4 * r()) : clamp(H * 0.2, 55, 130), Math.max(0, p.y + limbs[k].r0 * 0.2 - sub(p.x, p.depth)), true);
        }
      });
      scatter(pick<Partial<Record<PlantType, number>>>([{ grass: 1 }, { stem: 1, stemred: 1, anubias: 0.4 }, { grass: 1, stem: 1, fern: 0.5 }]), L * D / (dens > 1.2 ? 30000 : 70000), { d0: 0.15, prof: compProf });
      if (r() < 0.3 + 0.2 * dens) carpet(0.04, 0.3);
    });
  } else if (id === 'planted' && disc) {
    // round tank or bowl: a planted mound, not rows along the back glass, which on a disc left the middle bare
    // (2026-10-12). Tall stems in a cluster just behind the centre (tallest in its middle), swords, ferns and grass
    // round it from side to side, anubias at the front sides, carpet across the front; the front middle stays open.
    layer('plant', () => {
      const cx = L / 2, cd = D / 2, rg = bowl ? bowlRadius(T, sub(cx, cd)) - 3 : Math.min(L, D) / 2;
      const at = (a: number, k: number) => [cx + Math.sin(a) * k * rg, cd + Math.cos(a) * k * rg] as const; // a = 0: straight back
      const STEMS: PlantType[] = designed ? ['stem', 'stemred', 'stem', 'grass', 'stem'] : pick<PlantType[]>([['stem', 'stemred', 'stem', 'grass', 'stem'], ['stemred', 'stem'], ['grass', 'stem'], ['stem']]);
      const mr = 0.5 * rg * (classic ? 1 : 0.7 + 0.3 * Math.min(dens, 1.4)), md = cd + 0.15 * rg;
      const n = Math.max(5, Math.round(Math.PI * mr * mr / 3400 * dens)), turn = r() * 6;
      for (let i = 0; i < n; i++) { // a sunflower spiral, jittered: evenly filled, no rows
        const k = Math.sqrt((i + 0.5) / n), a = turn + i * 2.39996, x = cx + Math.sin(a) * k * mr + (r() - 0.5) * 25, d = md + Math.cos(a) * k * mr + (r() - 0.5) * 25;
        plant(STEMS[(i + Math.floor(r() * 2)) % STEMS.length], x, d, (H - sub(x, d)) * (0.95 - 0.3 * k) * (0.9 + r() * 0.1) * (designed ? 1 : 0.7 + 0.3 * st.scale), 0, true);
      }
      const ring = 0.76 * rg, m = Math.max(dens < 0.5 ? 2 : 4, Math.round(1.5 * Math.PI * ring / 120 * dens));
      for (let i = 0; i < m; i++) {
        const a = -0.75 * Math.PI + 1.5 * Math.PI * (i + 0.5) / m + (r() - 0.5) * 0.15, [x, d] = at(a, ring / rg + (r() - 0.5) * 0.1), k = r();
        const t: PlantType = k < 0.45 ? 'sword' : k < 0.7 ? 'fern' : 'grass';
        plant(t, x, d, t === 'sword' ? clamp(H * 0.5, 100, 320) : t === 'fern' ? clamp(H * 0.35, 80, 220) : H * (0.35 + r() * 0.15), 0, true);
      }
      for (const s of [-1, 1]) { const [x, d] = at(s * 0.68 * Math.PI, 0.82); plant('anubias', x, d, clamp(H * 0.2, 60, 130), 0, true); }
      if (classic || r() < 0.75) carpet(0.04, 0.34);
    });
  } else if (id === 'planted') {
    // a rock group or a piece of wood in the front of a planted tank (none in the designed set or at the sparsest
    // stop, more often the fuller the stop; at the fullest a second on the other side). Placed first: plants keep off it.
    layer('hard', () => {
      if (classic) return;
      const pAcc = clamp((dens - 0.3) / 1.2, 0, 1), gx = st.open >= 0 ? st.open : -1, x0 = gx >= 0 ? gx + (gx < 0.5 ? 0.18 : -0.18) : 0.3 + q() * 0.4;
      const accents = (r() < pAcc ? 1 : 0) + (dens > 1.6 ? 1 : 0);
      for (let i = 0; i < accents; i++) {
        const f = { x: i ? clamp(1 - x0, 0.15, 0.85) : x0, d: 0.32, k: 0.6 }, w = r();
        if (w < 0.6) rocks(f, pick(['seiryu', 'dragon', 'river', 'lava']), clamp(H * 0.18, 30, 90) * st.scale);
        else put(pick(['mopani', 'spider', 'branch']), L * f.x, D * 0.45, Math.min(L * 0.35, D * 1.2) * st.scale);
      }
    });
    layer('plant', () => {
      // open water where the style has one (mid-front in the designed set), unless the tank is packed
      const gap = st.open < 0 || dens > 1.9 ? -1 : st.open, half = classic ? 0.12 : 0.1 + 0.1 / dens;
      const mix: Partial<Record<PlantType, number>> = designed ? { stem: 3, stemred: 2, grass: 1, sword: 1.2, anubias: 0.5, fern: 0.3 }
        : pick<Partial<Record<PlantType, number>>>([
          { stem: 2, stemred: 1.5, grass: 1, sword: 1, anubias: 0.5, fern: 0.4 },
          { grass: 3, sword: 1.5, anubias: 0.5 },                               // vallisneria jungle
          { stem: 2, stemred: 2, fern: 1, anubias: 0.6 },                       // Dutch-style stems
          { stemred: 2, stem: 1, sword: 1.5 },
          { grass: 1.5, stem: 1, fern: 1.5, anubias: 1 },                       // low-tech ferns and anubias
        ]);
      scatter(mix, L * D / 16000, { gap, half, prof: compProf });
      const solid = solids();
      if (classic || r() < 0.5 + 0.25 * dens) carpet(0.04, 0.34, (x, d) => solid.some(it => Math.hypot(x - it.x, d - it.depth) < itemDims(it)[0] * 0.4));
    });
  } else if (id === 'swamp') {
    // land: emersed grasses, swords, ferns and a few stones; pools: stems and grass growing up out of the water
    const land = (x: number, d: number) => { const p = map(x, d); return sub(p.x, p.d) > H * 0.3; }, hs0 = designed ? 1 : st.scale;
    /** Walk the ground in jittered steps (closer the denser) and hand each spot to `at`. */
    const walk = (at: (x: number, d: number) => void) => {
      const step = 1 / Math.sqrt(dens);
      for (let x = 25; x < L - 25; x += (45 + r() * 35) * step) for (let d = D * 0.08; d < D * 0.97; d += (50 + r() * 30) * step) at(x + (r() - 0.5) * 30, d + (r() - 0.5) * 25);
    };
    layer('hard', () => {
      const stone = designed ? 'river' : pick(['river', 'dragon', 'lava', 'seiryu']), pRock = classic ? 0.06 : 0.03 + q() * 0.12;
      walk((x, d) => { if (r() < pRock && land(x, d)) put(stone, x, d, (14 + r() * 26) * 1.2 * (designed ? 1 : 0.6 + st.scale), tip(stone)); });
    });
    layer('plant', () => walk((xx, dd) => {
      const k = r(), hs = hs0 * (compProf ? heightAt(compProf, xx / L) : 1);
      if (land(xx, dd)) { // the spots past 0.78 stay bare ground
        if (k < 0.45) plant('grass', xx, dd, clamp(H * (0.15 + r() * 0.2), 40, 160) * hs);
        else if (k < 0.6) plant('fern', xx, dd, clamp(H * (0.15 + r() * 0.1), 50, 140) * hs);
        else if (k < 0.7) plant('anubias', xx, dd, clamp(H * 0.1, 35, 90));
        else if (k < 0.78) plant('sword', xx, dd, clamp(H * (0.2 + r() * 0.1), 60, 200) * hs);
      } else if (k < 0.3) plant(r() < 0.5 ? 'stem' : 'grass', xx, dd, (H - sub(xx, dd)) * (0.6 + r() * 0.3));
    }));
  } else if (id === 'reef' || isReefy(id)) {
    // live rock islands (two in the designed set, a channel between), a few rocks stacked on each; branching and plate
    // corals up on the rock, mushrooms and leathers lower down and on the sand. Offered in a saltwater tank only (the UI).
    const foci = designed ? DESIGNED_FOCI[id]! : st.foci;
    // a long tank gets wider islands of more rocks, not bigger rocks
    const base = clamp(Math.min(L, D * 1.5, H * 1.3) * 0.3, 60, 240) * st.scale, wide = clamp(L / (base * 3.5), 1, 2.5);
    layer('hard', () => {
      for (const f of foci) {
        const s0 = base * Math.sqrt(f.k), cx = L * f.x, cz = D * f.d, rocks: Item[] = [];
        rocks.push(put('liverock', cx, cz, s0 * 1.3, tip('liverock', 0.4)));
        for (let i = 0, n = Math.max(2, many(4 * wide, f.k)); i < n; i++) {
          const a = (i / n) * Math.PI * 2 + r() * 0.6, dist = s0 * (0.55 + r() * 0.3) * (1 + (wide - 1) * r());
          rocks.push(put('liverock', clamp(cx + Math.cos(a) * dist, 20, L - 20), clamp(cz + Math.sin(a) * dist * 0.55 / Math.sqrt(wide), 20, D - 20), s0 * (0.6 + r() * 0.35), tip('liverock')));
        }
        // stacked: one or two rocks up on the base, smaller as they go, and more until the main island stands about half
        // the water deep (a smaller island a little less), so a big tank's reef is not a low strip (Nathan 2026-10-14)
        const want = ((S.water.on ? H * S.water.level : H) - sub(cx, cz)) * ({ spsreef: 0.68, softreef: 0.34, clownnano: 0.45 }[id as string] ?? 0.5) * (f.k < 1 ? 0.85 : 1);
        let top = itemDims(rocks[0])[1] * 0.75, under = rocks[0];
        for (let i = 0, n = dens < 0.5 ? 1 : 1 + Math.floor(r() * 2); i < 6 && (i < n || top < want) && room(cx, cz, top) > 60; i++) {
          const [ox, od] = over(under, rocks[0].x + (r() - 0.5) * s0 * 0.4, rocks[0].depth + (r() - 0.5) * s0 * 0.2), it = put('liverock', ox, od, s0 * Math.max(0.45, 0.75 - 0.1 * i), { lift: Math.round(top), ...tip('liverock', 0.5) }, true);
          under = it; top += itemDims(it)[1] * 0.7;
        }
      }
      // rubble: small live rock pieces scattered on the sand
      for (let i = 0, n = many(5); i < n; i++) put('liverock', L * (0.05 + r() * 0.9), D * (0.1 + r() * 0.8), 30 + r() * 25);
    });
    layer('plant', () => {
      const mix: Record<string, number> = REEF_MIX[id] ?? (designed ? { acropora: 2, montipora: 1.5, mushroom: 1, leather: 1 }
        : pick([{ acropora: 2, montipora: 1.5, mushroom: 1, leather: 1 }, { acropora: 3, montipora: 2, mushroom: 0.5, leather: 0.3 }, // SPS
          { mushroom: 2, leather: 2, acropora: 0.5, montipora: 0.5 }, { montipora: 3, acropora: 1, mushroom: 1, leather: 0.5 }]));    // soft, plates
      const coral = (high: boolean) => { // weighted pick, branching and plates preferred up high, soft corals down low
        const w = Object.entries(mix).map(([v, n]) => [v, n * (HIGH_CORAL.has(v) === high ? 1.6 : 0.6)] as const);
        let k = r() * w.reduce((a, [, n]) => a + n, 0);
        for (const [v, n] of w) if ((k -= n) <= 0) return v;
        return w[0][0];
      };
      /** A coral at (x, d), standing at `lift`, shrunk to the headroom under the water line (left out under 30 mm). */
      const grow = (v: string, x: number, d: number, size: number, lift: number) => {
        const k = itemDims({ kind: 'coral', variant: v, seed: 1, size: 1 })[1], s = Math.min(size, room(x, d, lift) / k, LIBRARY[v].max);
        if (s >= 30) put(v, x, d, s, { lift: Math.round(lift) }, true);
      };
      // each island's rocks, wherever they stand now: the hardscape nearest its centre, within the island's reach
      const island = foci.map(() => [] as Item[]);
      for (const rk of solids()) {
        let bi = 0, bd = Infinity;
        foci.forEach((f, i) => { const dd = Math.hypot(rk.x - L * f.x, rk.depth - D * f.d); if (dd < bd) { bd = dd; bi = i; } });
        if (bd < base * Math.sqrt(foci[bi].k) * (1 + wide)) island[bi].push(rk);
      }
      foci.forEach((f, fi) => {
        const s0 = base * Math.sqrt(f.k), cx = L * f.x, cz = D * f.d, rks = island[fi];
        // corals on the rock: each on a rock's top (the stacked ones first), a little off its middle
        const tops = rks.map(rk => ({ rk, y: rk.lift + itemDims(rk)[1] * 0.8 })).sort((a, b) => b.y - a.y);
        if (tops.length) for (let i = 0, n = Math.max(2, many(3 + wide, f.k)); i < n; i++) {
          const { rk, y } = tops[i % tops.length], [rl, , rw] = itemDims(rk), high = i < tops.length / 2;
          grow(coral(high), rk.x + (r() - 0.5) * rl * 0.35, rk.depth + (r() - 0.5) * rw * 0.3, s0 * (0.55 + r() * 0.35), y);
        }
        // and one or two at the foot, on the sand in front
        for (let i = 0, n = many(1.5, f.k); i < n; i++) {
          const a = Math.PI * (0.15 + r() * 0.7);
          grow(coral(false), clamp(cx + Math.cos(a) * s0 * 1.1, 30, L - 30), clamp(cz - Math.sin(a) * s0 * 0.75, 30, D - 30), s0 * (0.45 + r() * 0.3), 0);
        }
        // (the nano's bubble-tip anemone is a stocked animal now, species 'bta': scene/starter.ts starterAnimals pins one)
      });
    });
  } else if (id === 'nature') {
    // Nature aquarium (Amano): wood and stone together, the stones stepping down in front of the main one and the wood
    // rising over them (the substrate slopes up to the back already); moss, ferns and buce on the wood and stone, crypts
    // at their feet, mixed stems and grasses behind (tallest behind the main group), an open midground of carpet.
    const F = designed ? DESIGNED_FOCI.nature! : st.foci, open = designed ? 0.55 : st.open;
    const sb = clamp(Math.min(L, D * 1.6, H * 1.4) * 0.15, 30, 130) * st.scale;
    layer('hard', () => {
      const stone = designed ? 'seiryu' : pick(['seiryu', 'seiryu', 'dragon', 'river']), wood = designed ? 'branch' : pick(['branch', 'branch', 'spider', 'manzanita']);
      F.forEach((f, fi) => {
        const k0 = Math.sqrt(f.k), cx = L * f.x, cz = D * f.d;
        put(stone, cx, cz, sb * 1.5 * k0, tip(stone, 0.5));
        for (let i = 0, n = many(4, f.k); i < n; i++) {
          const a = -Math.PI * (0.1 + r() * 0.8) * (r() < 0.75 ? 1 : -1), dist = sb * k0 * (0.9 + r() * 0.7); // mostly in front
          put(stone, cx + Math.cos(a) * dist * 1.3, cz + Math.sin(a) * dist * 0.6, sb * k0 * (0.45 + r() * 0.4), tip(stone));
        }
        if (fi < 2) put(wood, cx + L * (r() - 0.5) * 0.06, cz + D * 0.08, woodSize(wood, k0 * st.scale * 0.75), { yaw: (r() < 0.5 ? 0 : 180) + Math.round((r() - 0.5) * 40), ...tip(wood, 0.4) });
      });
      // past Medium, smaller wood piles in round the groups
      for (let j = 0, n = Math.round(F.length * Math.max(0, dens - 0.9) * 1.2); j < n; j++) {
        const f = F[j % F.length], v = pick(['spider', 'branch', 'manzanita']);
        put(v, L * clamp(f.x + (r() - 0.5) * 0.3, 0.08, 0.92), D * clamp(f.d + (r() - 0.3) * 0.3, 0.2, 0.9), woodSize(v, Math.sqrt(f.k) * st.scale * (0.35 + r() * 0.25)), { yaw: Math.round((r() - 0.5) * 360), ...tip(v, 0.5) });
      }
    });
    layer('plant', () => {
      const sol = solids();
      for (const w of sol.filter(it => it.kind === 'wood')) {
        const limbs = limbsOf(w);
        for (let i = 0, n = many(5); i < n; i++) {
          const v: PlantType = r() < 0.55 ? 'moss' : r() < 0.6 ? 'fern' : 'buce';
          onLimb(w, v, Math.floor(r() * limbs.length), 0.15 + r() * 0.75, v === 'moss' ? clamp(H * 0.08, 25, 60) : v === 'fern' ? clamp(H * 0.32, 70, 200) * (0.7 + 0.4 * r()) : clamp(H * 0.12, 35, 90));
        }
      }
      for (const it of sol.filter(it => it.kind === 'stone')) {
        const [sl, , sw] = itemDims(it);
        if (r() < 0.3 * dens) plant(r() < 0.5 ? 'buce' : 'moss', it.x, it.depth, clamp(H * 0.1, 30, 80), 0, true); // perched on it
        for (let i = 0, n = many(1); i < n; i++) plant('crypt', it.x + (r() - 0.5) * sl * 1.4, it.depth - sw * 0.6 - r() * 25, clamp(H * 0.18, 45, 130) * (0.8 + 0.4 * r()), 0, true);
      }
      scatter({ rotala: 2, stem: 1.5, stemred: 0.8, ludwigia: 0.8, grass: 1, crypt: 0.8, fern: 0.4 }, L * D / 20000, { d0: 0.3, gap: open, half: 0.14, prof: F });
      carpet(0.03, 0.3, (x, d) => sol.some(it => Math.hypot(x - it.x, d - it.depth) < itemDims(it)[0] * 0.4), dens > 1 ? 1 / Math.sqrt(dens) : 1);
    });
  } else if (id === 'dutch') {
    // Dutch: no carpet and little or no hardscape. Streets of one species each run back at a slant, neighbours in
    // contrasting colours (red / green), cut in terraces that step up from front to back; the composition sets where the
    // terraces stand tallest; now and then a specimen plant (an Ozelot sword) on a low terrace.
    const F = designed ? DESIGNED_FOCI.dutch! : st.foci;
    layer('hard', () => {
      for (let i = 0, n = Math.floor(dens * 1.2 - 0.3); i < n; i++) {
        const v = pick(['river', 'dragon', 'mopani', 'lava']), x = L * (0.15 + r() * 0.7), d = D * (0.2 + r() * 0.35);
        put(v, x, d, v === 'mopani' ? Math.min(L * 0.18, D * 0.6) : clamp(H * 0.14, 30, 80) * (0.8 + r() * 0.5), tip(v, 0.5));
      }
    });
    layer('plant', () => {
      const RED: PlantType[] = ['stemred', 'rotala', 'ludwigia'], GREEN: PlantType[] = ['stem', 'stem', 'balansae'];
      const nb = Math.max(4, Math.round(L / 170)), slope = (q() < 0.5 ? 1 : -1) * (0.3 + q() * 0.4), red0 = q() < 0.5 ? 1 : 0;
      const kinds = Array.from({ length: nb }, (_, b) => { const g = (b + red0) % 2 ? RED : GREEN; return g[Math.floor(q() * g.length)]; });
      const wd = kinds.map(() => 0.6 + q() * 0.8), tot = wd.reduce((a, b) => a + b, 0);
      let acc = 0; const edge = wd.map(w => (acc += w / tot));
      const sol = solids().map(it => [it.x, it.depth, itemDims(it)[0] * 0.5] as const);
      const gap = st.open, sp = 58 / Math.sqrt(dens);
      for (let d = D * 0.1; d < D * 0.97; d += sp * 0.85) for (let x = 15 + r() * sp * 0.5; x < L - 15; x += sp * (0.85 + r() * 0.3)) {
        const xx = x + (r() - 0.5) * sp * 0.4, dd = d + (r() - 0.5) * sp * 0.4, t = dd / D;
        if (sol.some(([sx, sd, sr]) => Math.hypot(xx - sx, dd - sd) < sr)) continue;
        if (gap >= 0 && t < 0.45 && Math.abs(xx / L - gap) < 0.07) continue; // a sand path in front where the style opens up
        const b = Math.max(0, edge.findIndex(e => clamp(xx / L + slope * (t - 0.5) * 0.6, 0, 0.999) < e)), tier = Math.min(3, Math.floor(t * 4)), red = (b + red0) % 2 === 1;
        let type = kinds[b];
        if (tier === 0) type = red ? 'ludwigia' : 'crypt';
        else if (tier === 1 && r() < 0.03) type = 'ozelot';
        const room0 = H - sub(xx, dd);
        plant(type, xx, dd, room0 * (0.16 + 0.24 * tier) * heightAt(F, xx / L) ** 0.8 * (0.95 + r() * 0.08));
      }
    });
  } else if (id === 'jungle') {
    // Jungle: thick and wild. Big wood with tangled roots (spider wood), tall vallisneria and crypt balansae up to the
    // surface, crypts and swords filling the floor so little sand shows, ferns and anubias on the wood, floating plants
    // over part of the surface for the dim, shaded look.
    const F = designed ? DESIGNED_FOCI.jungle! : st.foci;
    layer('hard', () => {
      const wood = designed ? 'branch' : pick(['branch', 'branch', 'spider', 'mopani']), stone = designed ? 'river' : pick(['river', 'lava']);
      F.forEach((f, fi) => {
        const k0 = Math.sqrt(f.k);
        if (fi < 3) put(wood, L * f.x, D * f.d, woodSize(wood, k0 * st.scale * 0.85), { yaw: (r() < 0.5 ? 0 : 180) + Math.round((r() - 0.5) * 60), ...tip(wood, 0.6) });
        for (let i = 0, n = many(2, f.k); i < n; i++) put('spider', L * (f.x + (r() - 0.5) * 0.2), D * clamp(f.d + (r() - 0.5) * 0.3, 0.15, 0.9), woodSize('spider', k0 * st.scale * (0.35 + r() * 0.3)), { yaw: Math.round((r() - 0.5) * 360), ...tip('spider', 0.8) });
        for (let i = 0, n = many(2, f.k); i < n; i++) put(stone, L * (f.x + (r() - 0.5) * 0.25), D * clamp(f.d - 0.15 + (r() - 0.5) * 0.2, 0.1, 0.9), clamp(H * 0.12, 25, 70) * (0.7 + r() * 0.6), tip(stone));
      });
    });
    layer('plant', () => {
      for (const w of solids().filter(it => it.kind === 'wood')) {
        const limbs = limbsOf(w);
        for (let i = 0, n = many(3); i < n; i++) {
          const v: PlantType = r() < 0.5 ? 'fern' : r() < 0.5 ? 'anubias' : 'moss';
          onLimb(w, v, Math.floor(r() * limbs.length), 0.2 + r() * 0.7, v === 'fern' ? clamp(H * 0.35, 80, 220) * (0.7 + 0.4 * r()) : v === 'anubias' ? clamp(H * 0.2, 55, 130) : clamp(H * 0.08, 25, 60));
        }
      }
      scatter({ grass: 4, balansae: 3, crypt: 1.2, sword: 1.5, ozelot: 0.6, fern: 0.6, lotus: 0.3, stem: 0.5 }, L * D / 13000, { d0: 0.05, prof: F, low: 0.6, crowd: 0.6 });
      scatter({ crypt: 2, sagittaria: 1.5, anubias: 0.5 }, L * D / 50000, { d0: 0.02, d1: 0.4 }); // the floor in front: little sand shows
      if (!bowl) { // floating plants drifting over the groups, more the fuller the stop
        const fl: PlantType[] = designed ? ['frogbit', 'salvinia'] : [pick<PlantType>(['frogbit', 'salvinia', 'redroot', 'lettuce']), pick<PlantType>(['frogbit', 'salvinia', 'redroot'])];
        for (let i = 0, n = many(4); i < n; i++) floater(fl[i % fl.length], L * clamp(F[i % F.length].x + (r() - 0.5) * 0.3, 0.1, 0.9), D * (0.2 + r() * 0.6), Math.min(L, D) * (0.45 + r() * 0.4));
      }
    });
  } else if (id === 'forest') {
    // Forest: thin upright wood (manzanita) standing like trunks in one stand per group, moss tied high in the twigs as a
    // canopy, ferns and buce at the feet, a fine carpet over the floor and, most of the time, a sand path winding back
    // between the stands. The path comes from its own stream, so the hardscape and the plant layer agree on it.
    const F = designed ? DESIGNED_FOCI.forest! : st.foci;
    const pr = rng(S.layout.seed * 7919 + 4243), hasPath = designed || pr() < 0.7;
    const p0 = designed ? 0.52 : st.open >= 0 ? st.open : 0.3 + pr() * 0.4, p1 = clamp(p0 + (pr() - 0.5) * 0.3, 0.2, 0.8);
    const pathX = (t: number) => p0 + (p1 - p0) * t + 0.04 * Math.sin(t * 5 + p0 * 9);
    const onPath = (x: number, d: number) => hasPath && Math.abs(x / L - pathX(d / D)) < 0.075 - 0.04 * d / D;
    layer('hard', () => {
      const stone = designed ? 'river' : pick(['river', 'seiryu', 'dragon']);
      F.forEach(f => {
        const k0 = Math.sqrt(f.k), rad = L * 0.07 * k0;
        for (let i = 0, n = 1 + many(4, f.k); i < n; i++) {
          let x = L * f.x + (r() - 0.5) * 2 * rad;
          const d = D * clamp(f.d + (r() - 0.5) * 0.35, 0.2, 0.92);
          if (onPath(x, d)) x += (x / L < pathX(d / D) ? -1 : 1) * L * 0.08;
          put('manzanita', x, d, H * (0.7 + r() * 0.3) * (0.75 + 0.25 * k0) * (designed ? 1 : 0.85 + 0.15 * st.scale), { yaw: Math.round((r() - 0.5) * 360), pitch: Math.round((r() - 0.5) * 12), tilt: Math.round((r() - 0.5) * 12) });
        }
        for (let i = 0, m = many(3, f.k); i < m; i++) put(stone, L * f.x + (r() - 0.5) * rad * 2.4, D * clamp(f.d - 0.1 - r() * 0.12, 0.08, 0.9), clamp(H * 0.1, 25, 70) * (0.7 + r() * 0.6), tip(stone));
      });
    });
    layer('plant', () => {
      const sol = solids();
      for (const w of sol.filter(it => it.kind === 'wood')) {
        const limbs = limbsOf(w);
        for (let i = 0, n = many(4); i < n; i++) onLimb(w, 'moss', Math.floor(r() * limbs.length), 0.55 + r() * 0.45, clamp(H * 0.08, 25, 60));
      }
      for (const f of F) for (let i = 0, n = many(2, f.k); i < n; i++) plant(r() < 0.5 ? 'buce' : 'fern', L * f.x + (r() - 0.5) * L * 0.12, D * (f.d - 0.05), r() < 0.5 ? clamp(H * 0.12, 35, 90) : clamp(H * 0.28, 70, 180));
      scatter({ rotala: 1, grass: 1.5, stem: 1, fern: 0.5 }, L * D / 45000, { d0: 0.7, prof: F });
      carpet(0.03, 0.95, (x, d) => onPath(x, d) || sol.some(it => it.kind === 'stone' && Math.hypot(x - it.x, d - it.depth) < itemDims(it)[0] * 0.45), dens > 1 ? 1 / Math.sqrt(dens) : 1);
    });
  } else if (isLandStyle(id) && (id === 'rainforest' || id === 'jumper' || id === 'frogs')) {
    // Humid climbing terrariums (lane SS2): the crested gecko's rainforest, the jumping spider's cage and the tree frogs'
    // planted terrarium share one skeleton: climbing branches leaning from the groups, cork panels and tubes stood
    // against the back wall, a hide on the floor, vines up the back and over the wood, bromeliads tied on the limbs, ferns
    // and low foliage on the floor. They differ in weights: tall and open (rainforest), small and crowded (spider cage),
    // lush and leafy under a few big perches (frogs).
    const F = designed ? DESIGNED_FOCI[id]! : st.foci, back = D - 26;
    const cfg = { rainforest: { br: 1, tall: 1.05, panels: 2, tubes: 1, hide: 1, vines: 3, brom: 4, fern: 1, low: 1 },
      jumper: { br: 1.4, tall: 0.85, panels: 2, tubes: 1, hide: 0, vines: 4, brom: 5, fern: 0.6, low: 1.4 },
      frogs: { br: 0.8, tall: 0.95, panels: 1, tubes: 0, hide: 1, vines: 3, brom: 3, fern: 2, low: 1.6 } }[id];
    layer('hard', () => {
      // climbing branches lean every which way: each new heading keeps at least 35 degrees (mod 180) off the others, so
      // two sticks are very unlikely to stand parallel; lean and roll vary too
      const heads: number[] = [];
      const heading = () => {
        let best = 0, bd = -1;
        for (let k = 0; k < 12; k++) { const y = r() * 360, d = Math.min(180, ...heads.map(h => { const e = Math.abs(y - h) % 180; return Math.min(e, 180 - e); })); if (d > bd) { bd = d; best = y; } if (d >= 35 && k >= 2) break; }
        heads.push(best); return Math.round(best);
      };
      F.forEach(f => {
        const k0 = Math.sqrt(f.k), n = Math.max(1, many(cfg.br, f.k));
        for (let b = 0; b < n; b++) {
          const len = clamp(H * cfg.tall * (0.75 + 0.3 * k0) / (b ? 1.35 : 1), 150, 1000) * (designed ? 1 : 0.85 + 0.2 * st.scale);
          put('climb', L * clamp(f.x + (r() - 0.5) * 0.25, 0.1, 0.9), D * clamp(f.d + (r() - 0.5) * 0.3, 0.3, 0.8), len, { yaw: heading(), pitch: Math.round((r() - 0.5) * 36), tilt: Math.round((r() - 0.5) * 24) });
        }
      });
      for (let i = 0, n = Math.max(1, many(cfg.panels)); i < n; i++) put('corkflat', L * (0.18 + 0.64 * (n === 1 ? 0.5 + (r() - 0.5) * 0.4 : (i + r() * 0.5) / n)), back, clamp(H * (0.5 + r() * 0.3), 90, 600), { tilt: 90, yaw: Math.round((r() - 0.5) * 16) });
      for (let i = 0, n = many(cfg.tubes); i < n; i++) put('corktube', L * (0.2 + r() * 0.6), D * (0.55 + r() * 0.25), clamp(H * (0.35 + r() * 0.25), 70, 360), { tilt: 90 });
      for (let i = 0, n = many(cfg.hide); i < n; i++) put('halflog', L * (0.15 + r() * 0.7), D * (0.16 + r() * 0.15), clamp(Math.min(L, D * 2) * 0.28, 70, 220), { yaw: Math.round((r() - 0.5) * 60) });
    });
    layer('plant', () => {
      const wood = solids().filter(it => it.kind === 'wood');
      // vines gather round the wood (T2 sends them along its limbs), the creeping fig climbs the back wall
      for (const w of wood.filter(it => it.variant === 'climb')) for (let i = 0, n = Math.max(1, many(cfg.vines / 2)); i < n; i++) plant(i % 2 ? 'creeper' : 'pothos', w.x + (r() - 0.5) * 70, w.depth + (r() - 0.5) * 60, clamp(H * (0.9 + r() * 0.5), 200, 1100));
      for (let i = 0, n = Math.max(1, many(cfg.vines / 2)); i < n; i++) plant('creeper', L * (0.12 + r() * 0.76), back - 6, clamp(H * (0.8 + r() * 0.5), 200, 1100));
      for (const w of wood) {
        const limbs = limbsOf(w);
        for (let i = 0, n = many(cfg.brom / Math.max(1, wood.length / 3)); i < n; i++) onLimb(w, 'bromeliad', Math.floor(r() * limbs.length), 0.2 + r() * 0.6, clamp(H * (0.09 + r() * 0.05), 45, 100));
        if (r() < 0.6 * dens) onLimb(w, 'sphagnum', Math.floor(r() * limbs.length), 0.1 + r() * 0.8, 45);
      }
      scatter({ tropfern: 1.2 * cfg.fern, fittonia: 1.6 * cfg.low, sphagnum: 0.8 * cfg.low, bromeliad: 0.4 }, L * D / 40000 * cfg.low, { d0: 0.25, prof: compProf ?? F, low: 0.6 });
    });
  } else if (id === 'arid') {
    // Leopard-gecko desert: a stack of rock ledges on the warm side to bask on, a hide at each end (warm and cool), a few
    // lumps of rock and dry tufts; the plants are succulents (lane CP) and a few dry tufts.
    const F = designed ? DESIGNED_FOCI.arid! : st.foci, warm = F[0].x < 0.5 ? 1 : -1;
    layer('hard', () => {
      const f = F[0], base = clamp(Math.min(L * 0.3, D * 1.2), 90, 320) * (designed ? 1 : 0.85 + 0.25 * st.scale), mat = designed ? 'ledge' : 'ledge';
      const low = put(mat, L * f.x, D * clamp(f.d, 0.45, 0.8), base, { yaw: Math.round((r() - 0.5) * 30) });
      let top = itemDims(low)[1] * 0.8;
      for (let i = 0, n = Math.max(1, many(2, f.k)); i < n; i++) {
        const it = put(mat, low.x + (r() - 0.5) * base * 0.3, low.depth + (r() - 0.5) * base * 0.15, base * (0.78 - 0.14 * i), { lift: Math.round(top), yaw: Math.round((r() - 0.5) * 30) }, true);
        top += itemDims(it)[1] * 0.8;
      }
      const rock = designed ? 'dragon' : pick(['dragon', 'lava', 'slate']);
      for (let i = 0, n = many(4); i < n; i++) put(rock, L * (0.1 + r() * 0.8), D * (0.12 + r() * 0.75), clamp(H * (0.1 + r() * 0.1), 30, 130), tip(rock));
      const hide = clamp(Math.min(L * 0.22, D * 0.9), 70, 200);
      put('halflog', L * (warm > 0 ? 0.2 : 0.8), D * 0.3, hide, { yaw: Math.round((r() - 0.5) * 40) });
      if (dens > 0.5) put('corktube', L * (warm > 0 ? 0.82 : 0.18), D * 0.3, hide * 1.1, { yaw: Math.round((r() - 0.5) * 40) });
      put('stonedish', L * 0.5, D * 0.22, clamp(Math.min(L * 0.12, D * 0.45), 60, 140)); // drinking water in the middle, between the hides
    });
    layer('plant', () => {
      // succulents (lane CP): each kind with the height it reaches in a desert tank; a few dry hairgrass tufts between
      const SUCC: [PlantType, number][] = [['echeveria', 0.17], ['haworthia', 0.12], ['aloe', 0.22], ['echeveria', 0.2], ['barrel', 0.16], ['burrotail', 0.2]];
      for (let i = 0, n = many(6); i < n; i++) {
        const [t, k] = SUCC[Math.floor(r() * SUCC.length)];
        put(t, L * (0.08 + r() * 0.84), D * (0.3 + r() * 0.6), clamp(H * k, 40, 160) * (0.75 + r() * 0.5));
      }
      for (let i = 0, n = many(2); i < n; i++) put('hairgrass', L * (0.08 + r() * 0.84), D * (0.35 + r() * 0.55), clamp(H * 0.12, 40, 90) * (0.7 + r() * 0.6));
    });
  } else if (id === 'python') {
    // Ball python: bark floor, a hide at each end (warm side and cool side), a ledge to bask on under a branch, the rest
    // open, a water dish on the cool side.
    const F = designed ? DESIGNED_FOCI.python! : st.foci, warm = F[0].x < 0.5 ? 1 : -1;
    layer('hard', () => {
      const hide = clamp(Math.min(L * 0.26, D * 1.1), 120, 340);
      put('halflog', L * (warm > 0 ? 0.15 : 0.85), D * 0.32, hide, { yaw: Math.round((r() - 0.5) * 30) });
      put(dens < 0.5 ? 'halflog' : 'corktube', L * (warm > 0 ? 0.85 : 0.15), D * 0.3, hide, { yaw: Math.round((r() - 0.5) * 30) });
      put('dish', L * (warm > 0 ? 0.6 : 0.4), D * 0.25, clamp(Math.min(L * 0.16, D * 0.6), 100, 260));
      const f = F[0], base = clamp(Math.min(L * 0.28, D * 1.1), 100, 340);
      const ledge = put('ledge', L * (warm > 0 ? 0.3 : 0.7), D * 0.7, base, { yaw: warm > 0 ? 0 : 180 });
      put('climb', ledge.x + (warm > 0 ? 0.05 : -0.05) * L, D * clamp(f.d, 0.55, 0.8), clamp(H * 1.1, 200, 900), { yaw: warm > 0 ? 25 : 155 });
      for (let i = 0, n = many(2); i < n; i++) put('branch', L * (0.3 + r() * 0.4), D * (0.55 + r() * 0.3), clamp(L * 0.3, 200, 500), { yaw: Math.round((r() - 0.5) * 80) });
      for (let i = 0, n = many(2); i < n; i++) put('corkflat', L * (0.25 + r() * 0.5), D - 26, clamp(H * 0.6, 120, 500), { tilt: 90 });
    });
    layer('plant', () => {
      for (const w of solids().filter(it => it.variant === 'climb')) plant('pothos', w.x + (r() - 0.5) * 60, w.depth + 25, clamp(H * (0.8 + r() * 0.5), 200, 900));
      scatter({ tropfern: 1, bromeliad: 0.6, fittonia: 0.6 }, L * D / 90000, { d0: 0.6, prof: compProf ?? F, low: 0.5 });
    });
  } else if (id === 'burrow') {
    // Tarantula burrow: deep soil, a half-log burrow in a back corner with a cork roof laid across it and stones at the
    // mouth, dry tufts and a bromeliad. The tarantula takes the hide (Shuffle's hide rule).
    const F = designed ? DESIGNED_FOCI.burrow! : st.foci;
    layer('hard', () => {
      const f = F[0], size = clamp(Math.min(L * 0.32, D * 1.3), 120, 300), x = L * clamp(f.x, 0.2, 0.8), d = D * clamp(f.d, 0.45, 0.75);
      const log = put('halflog', x, d, size, { yaw: Math.round((r() - 0.5) * 40) });
      put('corkflat', x + (r() - 0.5) * 20, d, size * 1.15, { lift: Math.round(itemDims(log)[1] * 0.95), yaw: log.yaw + Math.round((r() - 0.5) * 20), tilt: Math.round((r() - 0.5) * 16) }, true);
      for (let i = 0, n = many(3); i < n; i++) { const a = r() * 6.28; put(pick(['dragon', 'lava', 'slate']), x + Math.cos(a) * size * 0.75, d - Math.abs(Math.sin(a)) * size * 0.5, clamp(H * (0.07 + r() * 0.07), 28, 100)); }
      put('stonedish', L * (f.x < 0.5 ? 0.78 : 0.22), D * 0.25, clamp(Math.min(L * 0.1, D * 0.4), 50, 100));
      if (dens > 0.7) put('climb', L * (f.x < 0.5 ? 0.75 : 0.25), D * 0.72, clamp(H * 0.8, 150, 600), { yaw: f.x < 0.5 ? 160 : 20 });
    });
    layer('plant', () => {
      for (let i = 0, n = many(6); i < n; i++) put('hairgrass', L * (0.06 + r() * 0.88), D * (0.15 + r() * 0.75), clamp(H * 0.14, 40, 100) * (0.7 + r() * 0.6));
      for (let i = 0, n = many(2); i < n; i++) plant('bromeliad', L * (0.1 + r() * 0.8), D * (0.55 + r() * 0.35), clamp(H * 0.12, 45, 100));
      for (let i = 0, n = many(2); i < n; i++) put('sphagnum', L * (0.1 + r() * 0.8), D * (0.2 + r() * 0.3), 40);
    });
  } else if (id === 'paludarium') {
    // Land round the swamp's pools (its terrain, scene/terrain.ts), planted with the terrarium kit: wood and cork on the
    // land, vines and bromeliads on them, ferns and fittonia on the ground, a creeping-fig back wall; a few stems and
    // grasses grow in the pools.
    const land = (x: number, d: number) => { const p = map(x, d); return sub(p.x, p.d) > H * 0.3; };
    const F = designed ? DESIGNED_FOCI.paludarium! : st.foci;
    const walk = (at: (x: number, d: number) => void) => {
      const step = 1 / Math.sqrt(dens);
      for (let x = 25; x < L - 25; x += (45 + r() * 35) * step) for (let d = D * 0.08; d < D * 0.97; d += (50 + r() * 30) * step) at(x + (r() - 0.5) * 30, d + (r() - 0.5) * 25);
    };
    layer('hard', () => {
      for (const f of F) {
        const x = L * f.x, d = D * clamp(f.d, 0.5, 0.88), len = clamp(H * 0.9, 150, 800) * Math.sqrt(f.k);
        if (land(x, d)) put('climb', x, d, len, { yaw: Math.round(r() * 360) });
      }
      for (let i = 0, n = Math.max(1, many(1)); i < n; i++) put('corkflat', L * (0.2 + r() * 0.6), D - 26, clamp(H * 0.5, 90, 450), { tilt: 90 });
      const stone = designed ? 'river' : pick(['river', 'dragon', 'lava']);
      walk((x, d) => { if (r() < 0.04 && land(x, d)) put(stone, x, d, (14 + r() * 24) * 1.2, tip(stone)); });
    });
    layer('plant', () => {
      const wood = solids().filter(it => it.variant === 'climb');
      for (const w of wood) { plant('pothos', w.x + (r() - 0.5) * 60, w.depth + 20, clamp(H * (0.7 + r() * 0.4), 200, 900)); onLimb(w, 'bromeliad', 0, 0.3 + r() * 0.4, clamp(H * 0.14, 50, 130)); }
      plant('creeper', L * (0.2 + r() * 0.6), D - 30, clamp(H * 0.9, 200, 900));
      walk((xx, dd) => {
        const k = r();
        if (land(xx, dd)) {
          if (k < 0.3) plant('tropfern', xx, dd, clamp(H * (0.2 + r() * 0.15), 60, 260));
          else if (k < 0.5) plant('fittonia', xx, dd, clamp(H * 0.1, 40, 110));
          else if (k < 0.58) plant('bromeliad', xx, dd, clamp(H * 0.12, 45, 110));
          else if (k < 0.66) put('sphagnum', xx, dd, 40);
        } else if (k < 0.28) plant(r() < 0.5 ? 'stem' : 'grass', xx, dd, (H - sub(xx, dd)) * (0.55 + r() * 0.3));
      });
    });
  } else if (id === 'blackwater') {
    // Amazon blackwater: a tangle of roots and branches piled over each other on a floor of fallen leaves (the ground's
    // litter), a few crypts and swords in the lee of the wood, floating plants thick enough to shade it. The tea-coloured
    // water is set by the picker, not drawn here.
    const F = designed ? DESIGNED_FOCI.blackwater! : st.foci;
    layer('hard', () => {
      for (const f of F) {
        const k0 = Math.sqrt(f.k), cx = L * f.x, cz = D * f.d, kinds = designed ? ['branch', 'spider', 'mopani', 'branch'] : [pick(['branch', 'spider']), pick(['branch', 'mopani', 'spider']), pick(['spider', 'mopani'])];
        const base = put(kinds[0], cx, cz, woodSize(kinds[0], k0) * 0.9, { yaw: Math.round((r() - 0.5) * 80), ...(designed ? {} : { tilt: Math.round((r() - 0.5) * 20) }) });
        for (let i = 0, n = Math.max(1, many(3, f.k)); i < n; i++) {
          const v = kinds[(i + 1) % kinds.length], a = r() * 6.28, dd = woodSize(v, k0) * 0.3;
          put(v, cx + Math.cos(a) * dd, clamp(cz + Math.sin(a) * dd * 0.6, 40, D - 40), woodSize(v, k0) * (0.6 + r() * 0.3), { yaw: Math.round(r() * 360), lift: i % 2 ? Math.round(itemDims(base)[1] * 0.4) : 0 });
        }
      }
    });
    layer('plant', () => {
      const sol = solids();
      for (const w of sol.filter(it => it.kind === 'wood' && it.variant !== 'mopani')) for (let i = 0, n = many(2); i < n; i++) plant(i ? 'fern' : 'anubias', w.x + (r() - 0.5) * 60, w.depth + (r() - 0.5) * 40, i ? clamp(H * 0.15, 45, 120) : clamp(H * 0.1, 30, 70));
      scatter({ crypt: 2, sword: 1, ozelot: 0.5, anubias: 0.4 }, L * D / 90000, { d0: 0.3, prof: compProf ?? F, low: 0.5 });
      for (let i = 0, n = Math.max(1, many(3)); i < n; i++) floater(pick<PlantType>(['frogbit', 'redroot', 'frogbit', 'salvinia']), L * (0.1 + r() * 0.8), D * (0.2 + r() * 0.65), 220 + r() * 200);
    });
  } else if (id === 'malawi') {
    // Lake Malawi: rockwork in two or three tall stacks and a loose wall along the back, with arches and holes to dive into,
    // pale sand open in front, a few anubias and ferns tucked in the rock (a cichlid tank has almost no plants).
    const F = designed ? DESIGNED_FOCI.malawi! : st.foci, mat = designed ? 'dragon' : pick(['dragon', 'seiryu', 'lava', 'dragon']);
    layer('hard', () => {
      const base = clamp(Math.min(L * 0.2, H * 0.85, D * 1.2), 90, 300) * (designed ? 1 : 0.85 + 0.25 * st.scale);
      for (const f of F) {
        const s0 = base * Math.sqrt(f.k), cx = L * f.x, cz = D * clamp(f.d, 0.5, 0.85), main = put(mat, cx, cz, s0 * 1.4, tip(mat, 0.5));
        let top = itemDims(main)[1] * 0.75, under = main;
        for (let i = 0, n = Math.max(1, many(2, f.k)); i < n && room(cx, cz, top) > 60; i++) { const [ox, od] = over(under, cx + (r() - 0.5) * s0 * 0.5, cz + (r() - 0.5) * s0 * 0.3), it = put(mat, ox, od, s0 * (0.95 - 0.2 * i), { lift: Math.round(top), ...tip(mat, 0.5) }, true); under = it; top += itemDims(it)[1] * 0.7; }
        for (let i = 0, n = many(4, f.k); i < n; i++) { const a = r() * 6.28, dist = s0 * (0.8 + r() * 0.5); put(mat, clamp(cx + Math.cos(a) * dist, 30, L - 30), clamp(cz + Math.sin(a) * dist * 0.6, 30, D - 30), s0 * (0.5 + r() * 0.4), tip(mat)); }
        if (dens > 0.5) put('arch', cx + (r() < 0.5 ? -1 : 1) * s0 * 1.1, clamp(cz - s0 * 0.4, 40, D - 40), s0 * 1.2, { yaw: Math.round((r() - 0.5) * 50) });
      }
      for (let i = 0, n = many(5); i < n; i++) put(mat, L * (0.05 + r() * 0.9), D * (0.78 + r() * 0.17), base * (0.5 + r() * 0.4), tip(mat));
      for (let i = 0, n = many(8); i < n; i++) put(mat, L * (0.05 + r() * 0.9), D * (0.15 + r() * 0.6), 20 + r() * 20, tip(mat));
    });
    layer('plant', () => {
      scatter({ anubias: 2, fern: 1.5 }, L * D / 130000, { d0: 0.35, prof: compProf ?? F, low: 0.5 });
    });
  } else if (id === 'stream') {
    // Southeast Asian stream: rounded river stones heaped in drifts down the bed, a branch or two lying in the current,
    // ferns and buce on the wood and stone, crypts among the stones, stands of vallisneria on the far side, a low lawn.
    const F = designed ? DESIGNED_FOCI.stream! : st.foci;
    layer('hard', () => {
      for (const f of F) {
        const s0 = clamp(Math.min(L * 0.13, H * 0.45), 50, 170) * Math.sqrt(f.k) * (designed ? 1 : 0.8 + 0.3 * st.scale), cx = L * f.x, cz = D * f.d;
        put('river', cx, cz, s0 * 1.4, tip('river'));
        for (let i = 0, n = many(8, f.k); i < n; i++) { const a = r() * 6.28, dist = s0 * (0.6 + r() * 1.3); put('river', clamp(cx + Math.cos(a) * dist * 1.4, 30, L - 30), clamp(cz + Math.sin(a) * dist * 0.6, 30, D - 30), s0 * (0.3 + r() * 0.6), tip('river')); }
      }
      for (let i = 0, n = Math.max(1, many(1.5)); i < n; i++) { const f = F[i % F.length]; put(pick(['branch', 'spider']), L * clamp(f.x + (r() - 0.5) * 0.2, 0.1, 0.9), D * clamp(f.d + 0.15, 0.3, 0.85), woodSize('branch', 0.8), { yaw: Math.round((r() - 0.5) * 30) }); }
      for (let i = 0, n = many(14); i < n; i++) put('river', L * (0.04 + r() * 0.92), D * (0.08 + r() * 0.85), 14 + r() * 14, tip('river'));
    });
    layer('plant', () => {
      for (const it of solids()) if (r() < 0.3 * dens && (it.kind === 'wood' || itemDims(it)[0] > 70)) plant(pick<PlantType>(['fern', 'buce', 'anubias']), it.x, it.depth, clamp(H * 0.13, 40, 110));
      scatter({ crypt: 2, grass: 1.6, sagittaria: 1, sword: 0.4, fern: 0.5 }, L * D / 40000, { d0: 0.2, prof: compProf ?? F, low: 0.5 });
      carpet(0.05, 0.4, (x, d) => solids().some(it => it.kind === 'stone' && Math.hypot(x - it.x, d - it.depth) < itemDims(it)[0] * 0.5), 1.4);
    });
  } else if (id === 'hillstream') {
    // Hillstream: heaps of river stones piled high against the back with flat slate slabs stacked among them, gravel and
    // bare sand in front, ferns, anubias and moss on the rock.
    const F = designed ? DESIGNED_FOCI.hillstream! : st.foci;
    layer('hard', () => {
      for (const f of F) {
        const s0 = clamp(Math.min(L * 0.14, H * 0.5), 55, 190) * Math.sqrt(f.k) * (designed ? 1 : 0.8 + 0.3 * st.scale), cx = L * f.x, cz = D * clamp(f.d, 0.45, 0.85);
        const main = put('river', cx, cz, s0 * 1.5, tip('river'));
        let top = itemDims(main)[1] * 0.7, under = main;
        for (let i = 0, n = Math.max(1, many(3, f.k)); i < n && room(cx, cz, top) > 60; i++) { const [ox, od] = over(under, cx + (r() - 0.5) * s0 * 0.7, cz + (r() - 0.5) * s0 * 0.3), it = put(i % 2 ? 'river' : 'slate', ox, od, s0 * (1.1 - 0.15 * i), { lift: Math.round(top), pitch: Math.round((r() - 0.5) * 14) }, true); under = it; top += itemDims(it)[1] * 0.75; }
        for (let i = 0, n = many(9, f.k); i < n; i++) { const a = r() * 6.28, dist = s0 * (0.7 + r() * 1.1); put(r() < 0.25 ? 'slate' : 'river', clamp(cx + Math.cos(a) * dist * 1.4, 30, L - 30), clamp(cz + Math.sin(a) * dist * 0.6, 30, D - 30), s0 * (0.35 + r() * 0.6), tip('river')); }
      }
      for (let i = 0, n = many(10); i < n; i++) put('river', L * (0.04 + r() * 0.92), D * (0.08 + r() * 0.5), 12 + r() * 14, tip('river'));
    });
    layer('plant', () => {
      for (const it of solids()) if (r() < 0.35 * dens && itemDims(it)[0] > 60) plant(pick<PlantType>(['fern', 'anubias', 'moss', 'buce']), it.x, it.depth, clamp(H * 0.12, 35, 100));
      scatter({ anubias: 1, fern: 1 }, L * D / 120000, { d0: 0.3, prof: compProf ?? F, low: 0.5 });
    });
  }
  let items = out.slice(0, MAX_ITEMS);
  if (S.layout.fit) items = fitItems(items, S.layout.fit, S.grow.feed, !!S.water.salt, LIBRARY, S.layout.gateFit ? (v, par) => gateFits(plantFit(v, fitInputs(S, par)).state) : undefined); // lane PG step 4: only plants that fit the light and care
  seatHook.corals?.({ ...S, items });
  return items;
}

/**
 * Set by the renderer (it has the pieces' real shapes): drops each raised coral onto the actual top of the rock under
 * it. The layouts only guess a rock's top from its box, which left corals floating over a tipped or lumpy rock.
 */
export const seatHook: { corals?: (S: TankSetup) => void; epiphytes?: (S: TankSetup) => number; hardscape?: (S: TankSetup, hold?: Set<number>) => void } = {};

/** Pieces held by the pointer mid-drag (they float with the pointer; they drop on release). Set by interact/pointer.ts. */
export const heldItems = new Set<number>();
const lastRest = new WeakMap<TankSetup, string>();
/**
 * HS-DROP (Nathan 2026-11-28: "They have to lay on something"): after an edit that moved, resized or removed hardscape or
 * reshaped the ground, every raised piece with nothing under it drops straight down onto the piece or ground below
 * (render/items.ts seatHardscape). Runs before keepCoralsSeated so the corals follow.
 */
export function keepHardscapeSeated(t: TankSetup) {
  if (!seatHook.hardscape || !t.items.some(it => isSolid(it) && it.lift > 2)) { lastRest.set(t, supportSig(t)); return; }
  const sig = supportSig(t), prev = lastRest.get(t);
  if (prev !== sig) seatHook.hardscape(t, heldItems); // a tank seen for the first time too: a floating piece is wrong in any scene
  const now = supportSig(t);
  if (now !== sig) seatHook.corals?.(t); // something fell: its corals come down with it (even where keepCoralsSeated has not seen the tank yet)
  lastRest.set(t, now);
}
const isSolid = (it: Item) => it.kind !== 'plant' && it.kind !== 'coral' && it.kind !== 'artificial';

/** What a coral rests on: the hardscape pieces' poses and the ground's shape (a coral is not part of it). */
const supportSig = (t: TankSetup) => t.items.filter(it => it.kind !== 'plant' && it.kind !== 'coral' && it.kind !== 'artificial').map(it => [it.id, it.variant, it.seed, it.hs ? JSON.stringify(it.hs) : '', it.x, it.depth, it.size, it.lift, it.pitch ?? 0, it.tilt ?? 0, it.yaw].join()).join('|')
  + '#' + t.terrain.on + t.terrain.h.reduce((a, v, i) => a + v * (1 + (i % 7)), 0)
  + '#' + [t.substrate.show, t.substrate.fl, t.substrate.fr, t.substrate.bl, t.substrate.br].join(); // VP: the substrate's corners are the ground wherever there is no terrain
const lastSupport = new WeakMap<TankSetup, string>();
/**
 * CF1 (2026-11-03): corals rest on rock or ground, never in open water. After an edit that moved, resized or removed a piece
 * of hardscape or reshaped the ground (the size and tilt sliders, a numeric edit, a Shuffle, a delete), every raised coral is
 * seated again: it follows a rock that is still under it, and drops to the ground where its rock is gone. Called by the store
 * after every edit; a tank it has not seen yet is only noted (a loaded scene is left as it is).
 */
/** What a tied epiphyte rests on, and where the tied ones are (a dragged or pasted one is tied again from where it is). */
const tiedSig = (t: TankSetup) => supportSig(t) + '#' + t.items.filter(it => it.kind === 'plant' && EPIPHYTES.has(it.variant) && (it.host != null || it.lift > 2)).map(it => [it.id, it.x, it.depth, it.lift, it.host ?? ''].join()).join('|');
const lastTied = new WeakMap<TankSetup, string>();
/**
 * EP1 (R197, 2026-11-27): tied epiphytes sit on their piece, never in the water over it. After any edit that moved a piece
 * of hardscape, the ground or a tied plant, and the first time a tank is seen (an older file, whose tie spots were guessed
 * against the pre-HG1 shapes), every tied plant is seated on the real surface (render/epiphytes.ts).
 */
export function keepEpiphytesSeated(t: TankSetup) {
  if (!seatHook.epiphytes) return;
  const sig = tiedSig(t);
  if (lastTied.get(t) === sig) return;
  seatHook.epiphytes(t);
  lastTied.set(t, tiedSig(t));
}
export function keepCoralsSeated(t: TankSetup) {
  if (!t.items.some(it => it.kind === 'coral')) { lastSupport.delete(t); return; }
  const sig = supportSig(t), prev = lastSupport.get(t);
  lastSupport.set(t, sig);
  if (prev !== undefined && prev !== sig) seatHook.corals?.(t);
}
