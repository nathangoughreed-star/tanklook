// Load-time validation and migration. Untrusted JSON in, a complete valid Scene out (plus warnings), or an error.
import { cleanHs } from './hardgen';
import { fishTL, getSpecies, hasForm, hasSpecies } from '../data/species';
import { defaultSetup } from './defaults';
import { migrateBlend } from './blend';
import { parsePatches } from './brush';
import { ANIMAL_RANGE, DENS_RANGE, LIBRARY, MAX_ITEMS, MAX_STEMS, clampItem, legacyDens, seatHook, starterItems } from './items';
import { CEILING_H, CEILING_MAX, CEILING_MIN, WALL_GAP, WALL_GAP_MAX, clamp, mapToTank } from './physics';
import { MH_BULBS, TECH_IDS, fitFixture } from './lightout';
import { clearTopGear } from './topgear';
import { lightProduct } from '../data/gearCatalog';
import { standProduct } from '../data/stands';
import { normTank } from './shape';
import { migrateCustomRef } from './customTankName';
import { TABLE_MAX, fitTable } from './table';
import { GROW_RATE_MAX } from './growtime';
import { keepInWater } from './water';
import { pieSize, radialSize, sameGrid, sampleTerrain, swampTerrain, type Ground } from './terrain';
import { isBrandId } from '../data/substrateBrands';
import { SCENE_VERSION, type BrandSub, type BgImage, type BgSide, type Fish, type Item, type LightTech, type Scene, type Tank, type CustomTankRef, type TankSetup } from './types';
import { adoptImages, sidesTouch } from './images';
import { ownParse, parseTech } from './tech';
import { pairRule } from '../data/groups';
import { prunePairs } from './pairs';
import { parseConstraints } from './constraints';
import { parseBrief, roomTempC, withRoomTempC, type Brief } from './brief';
import { parseLocks, rosterLocksFromBrief } from './locks';
import { parseDiscoverOn } from './discoverScope';
import { mirrorSpace } from './spaceStore';
import { ensureUids } from './uid';
import { migrateAnemoneItems } from './sessileMigrate';
import { parseIntegrated, parseProduct } from './integrated';
import { parseSpace } from './space'; // lane P3: layout.space


/** D10: ids are small integers; a crafted file or link with an id near 2^53 would make `id + 1` equal `id` and every later add a duplicate. */
const ID_MAX = 2 ** 31 - 1;
export class SceneError extends Error {}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

const BG_SIDES = ['back', 'left', 'right', 'front'] as const;

export const LIMITS = {
  tankMin: 50, tankMax: 5000,     // mm, per interior dimension
  dist: [400, 5000] as const,
  bgArc: [20, 360] as const,
  bgScale: [10, 200] as const,    // a tiled background picture's height, % of the tank height      // degrees of a round tank's shell the background covers
  az: [-180, 180] as const,
  el: [-20, 85] as const,
  zoom: [0.05, 12] as const, // 0.05 since 2026-11-07 (lane ST3: a 2 gal tank in the Sandbox room needs 0.085); below 0.5 the eye steps back (scene/orbit.ts eyeDist); was 0.5 before 2026-10-14, 0.25 before 2026-10-15; older readers clamp
  count: [1, 12] as const,                   // above 6 only reachable with the optimised spot pattern
  rows: [1, 4] as const,
  spacing: [0, 1500] as const,     // mm, 0 = auto
  cone: [15, 120] as const,        // degrees, full beam angle
  bright: [0.2, 16] as const,       // above 2.5 only as Exposure (watts set; was 2.5 before 2026-10-15)
  kelvin: [2700, 20000] as const,
  room: [0, 0.8] as const /* the slider stops at 0.3, where the renderer is already full; older files may hold more */,
  lampH: [20, 900] as const,
  watts: [0, 2000] as const,
  par: [0, 2500] as const,
  yaw: [-180, 180] as const,
  tilt: [-30, 30] as const,
  bend: [-1, 1] as const,
  maxFish: 500,
  stand: [12 * 25.4, 48 * 25.4] as const, // mm
  person: [900, 2100] as const,            // mm
  backdrop: [20, 100] as const,            // mm, 3D back wall depth
  size: [0.15, 1.3] as const,              // custom fish length, fraction of the adult length
  level: [0.1, 1] as const,
  terrainCols: [3, 49] as const,             // custom terrain grid points along the length
  terrainMax: 0.95,                        // highest point, fraction of interior height                // water level, fraction of full
  opacity: [0, 0.95] as const,             // water tint after 300 mm
};
export const SURFACES = ['floor', 'glass', 'hardscape'] as const;
/** The v7 rectangle panes a glass snail could be on, with the coordinate that put it on that pane. */
const OLD_PANES: Record<string, (f: Obj, T: Tank) => void> = {
  front: f => { f.depth = 0; }, back: (f, T) => { f.depth = T.D; }, left: f => { f.x = 0; }, right: (f, T) => { f.x = T.L; },
};
export const LAYOUT_IDS = ['none', 'stones', 'driftwood', 'planted', 'iwagumi', 'swamp', 'reef', 'nature', 'dutch', 'jungle', 'forest',
  'rainforest', 'arid', 'jumper', 'python', 'burrow', 'frogs', 'paludarium', 'blackwater', 'malawi', 'stream', 'hillstream', 'softreef', 'spsreef', 'clownnano'] as const;
export const COMP_IDS = ['any', 'mound', 'side', 'u', 'v', 'scattered'] as const;
export const GLASS_CHOICES = [4, 5, 6, 8, 10, 12, 15, 19];

/** Upgrade older saved shapes to the current version, in place. */
function migrate(raw: Obj, warn: (m: string) => void): Obj {
  const v = typeof raw.version === 'number' ? raw.version : 1;
  if (v > SCENE_VERSION) throw new SceneError(`This file was saved by a newer version (scene v${v}); this app reads up to v${SCENE_VERSION}.`);
  if (v < 2) {
    // v1 (the Phase 1 prototype): glass stored as a string, 'soft' edge mode existed, no name.
    if (isObj(raw.render)) {
      const r = raw.render;
      if (typeof r.glass === 'string' && r.glass !== 'auto') r.glass = Number(r.glass);
      if (r.edge === 'soft') { r.edge = 'cutout'; warn('Edge mode "soft blend" was removed; using cutout.'); }
    }
  }
  if (v < 4) {
    // v3: one sample plant card. v4: layout presets; a shown sample plant becomes the planted preset.
    const p = isObj(raw.plant) ? raw.plant : {};
    raw.layout = { id: p.show === false ? 'none' : 'planted', seed: 1 };
    delete raw.plant;
  }
  // v5 adds water (level, colour); older files get the default: full, clear. v6 adds custom terrain (off).
  // v8 adds tank shapes (absent = rect) and glass snails anywhere on the glass (old pane names are mapped in parseSetup).
  // v9 adds aquascape items: a file without them gets its layout's starter set (parseSetup), so it looks much as it did.
  if (v < 7) {
    // v7: split tanks. One flat setup (tankA + contents) becomes tanks[0]; a shown Tank B (v6 mirrored A's contents at
    // B's size) becomes an independent copy of A at B's size, fish at the same relative spots.
    const { version: _v, name, units, tankA, tankB, compare, ...rest } = raw;
    const A: Obj = { ...rest, tank: tankA }, tanks = [A];
    const tA = isObj(tankA) ? tankA as unknown as Tank : null, tB = isObj(tankB) ? tankB as unknown as Tank : null;
    if (compare === true && tA && tB && [tA.L, tA.H, tA.D, tB.L, tB.H, tB.D].every(n => typeof n === 'number' && n > 0)) {
      const B = structuredClone(A); B.tank = tB;
      if (Array.isArray(B.fish)) B.fish = B.fish.map(f => (isObj(f) && typeof f.x === 'number' && typeof f.y === 'number' && typeof f.depth === 'number'
        ? { ...f, ...mapToTank(tA, tB, f as unknown as Fish) } : f));
      tanks.push(B);
    }
    for (const k of Object.keys(raw)) delete raw[k];
    Object.assign(raw, { name, units, tanks, active: 0, camLock: true });
  }
  if (v < 10) {
    // v10 (DX0): uids are filled in after parsing; the brief's locked roster rows become exact roster locks
    for (const t of Array.isArray(raw.tanks) ? raw.tanks : []) {
      if (!isObj(t) || isObj(t.locks)) continue;
      const roster = rosterLocksFromBrief(isObj(t.brief) ? t.brief as unknown as Brief : undefined);
      if (roster.length) t.locks = { objects: [], roster };
    }
  }
  raw.version = SCENE_VERSION;
  return raw;
}

export function parseScene(input: unknown): { scene: Scene; warnings: string[] } {
  const warnings: string[] = [], warn = (m: string) => warnings.push(m);
  if (typeof input === 'string') {
    try { input = JSON.parse(input); } catch { throw new SceneError('Not a valid JSON file.'); }
  }
  if (!isObj(input)) throw new SceneError('Not a scene file (expected a JSON object).');
  if (!(('tankA' in input && 'fish' in input) || Array.isArray(input.tanks))) throw new SceneError('Not a scene file (missing tank or fish).');
  adoptImages(input.images); // a downloaded file's background pictures
  const raw = migrate(structuredClone(input), warn);
  const rawTanks = (Array.isArray(raw.tanks) ? raw.tanks as unknown[] : []).filter(isObj).slice(0, 2);
  if (!rawTanks.length) throw new SceneError('Not a scene file (no tank).');
  const tanks = rawTanks.map((t, i) => parseSetup(t, warn, rawTanks.length > 1 ? `Tank ${'AB'[i]}: ` : ''));
  for (const t of tanks) { t.render.edge = tanks[0].render.edge; t.render.pop = tanks[0].render.pop; } // app preferences, the same everywhere
  const scene: Scene = {
    version: SCENE_VERSION,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 80) : 'My tank',
    units: raw.units === 'cm' ? 'cm' : 'in',
    tanks,
    active: raw.active === 1 && tanks.length > 1 ? 1 : 0,
    camLock: typeof raw.camLock === 'boolean' ? raw.camLock : true,
  };
  if (scene.camLock && tanks.length > 1) tanks[1].camera = { ...tanks[0].camera };
  return { scene, warnings };
}

/** Background pictures: at most 4, each side under one picture only, a picture's sides touching (else it keeps its first). */
/** TankSetup.pairs: known pair species, 'established' or 'unconfirmed' (unknown is never stored), for two fish ids that are exactly the
 *  tank's two animals of that species; anything else (an old save without the field included) loads as unknown. */
/** A tank's pinned bundle (demand/pinned.ts `dealPin`: the deal id and its parts' fingerprint, plain JSON); anything else = none. */
function parseDealPin(v: unknown): { id: string; sig: Record<string, unknown[]> } | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const { id, sig } = v as { id?: unknown; sig?: unknown };
  if (typeof id !== 'string' || !sig || typeof sig !== 'object' || !Object.values(sig).every(Array.isArray)) return undefined;
  return { id, sig: structuredClone(sig as Record<string, unknown[]>) };
}
function parsePairs(v: unknown, fish: Fish[]): TankSetup['pairs'] {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const T: Pick<TankSetup, 'fish' | 'pairs'> = { fish };
  for (const [id, e] of Object.entries(v as Obj)) {
    if (!isObj(e) || !pairRule(id) || (e.status !== 'established' && e.status !== 'unconfirmed') || !Array.isArray(e.ids) || e.ids.length !== 2) continue;
    const ids = (e.ids as unknown[]).map(Number);
    if (!ids.every(Number.isInteger)) continue;
    T.pairs = { ...T.pairs, [id]: { status: e.status, ids: [Math.min(ids[0], ids[1]), Math.max(ids[0], ids[1])] } };
  }
  prunePairs(T);
  return T.pairs;
}
function parseBgImages(v: unknown): BgImage[] {
  if (!Array.isArray(v)) return [];
  const taken = new Set<BgSide>(), out: BgImage[] = [];
  for (const b of v.filter(isObj).slice(0, 4)) {
    if (typeof b.img !== 'string' || !/^[a-z0-9]{1,24}$/.test(b.img)) continue;
    let sides = BG_SIDES.filter(k => Array.isArray(b.sides) && (b.sides as unknown[]).includes(k) && !taken.has(k));
    if (!sidesTouch(sides)) sides = sides.slice(0, 1);
    sides.forEach(k => taken.add(k));
    const fit = (['fill', 'fit', 'stretch', 'tile'] as const).find(f => f === b.fit) ?? 'fill';
    const scale = typeof b.scale === 'number' && Number.isFinite(b.scale) ? clamp(Math.round(b.scale), ...LIMITS.bgScale) : 50;
    out.push({ img: b.img, fit, sides, scale });
  }
  return out;
}

/** A tank's shape and dimensions from untrusted JSON (also the custom tank library's: scene/customTanks.ts). */
export function parseTank(v: unknown, def: Tank): Tank {
  const num = (x: unknown, d: number, lo = -Infinity, hi = Infinity) => typeof x === 'number' && Number.isFinite(x) ? clamp(x, lo, hi) : d;
  const o = isObj(v) ? v : {};
  const T: Tank = { L: num(o.L, def.L, LIMITS.tankMin, LIMITS.tankMax), H: num(o.H, def.H, LIMITS.tankMin, LIMITS.tankMax), D: num(o.D, def.D, LIMITS.tankMin, LIMITS.tankMax) };
  const shape = (['rect', 'bow', 'round', 'poly', 'bowl', 'pie', 'arch'] as const).find(k => k === o.shape) ?? 'rect'; // v8; older files: rect
  if (shape === 'rect') return T;
  return normTank({ ...T, shape, ...(shape === 'poly' ? { sides: Math.round(num(o.sides, 6, 3, 24)), ...(Array.isArray(o.sideLens) && o.sideLens.length === Math.round(num(o.sides, 6, 3, 24)) && o.sideLens.every(x => typeof x === 'number' && Number.isFinite(x) && x > 0 && x < 1e5) ? { sideLens: o.sideLens as number[] } : {}) } : {}), ...(shape === 'bow' ? { bowMin: num(o.bowMin, T.D * 0.75, 0, T.D) } : {}),
    ...(shape === 'bowl' ? { bowlFloor: num(o.bowlFloor, T.L * 0.6, 0, T.L), bowlTop: num(o.bowlTop, T.L * 0.6, 0, T.L) } : {}),
    ...(shape === 'pie' ? { pieDeg: num(o.pieDeg, 90, 30, 360) } : {}), ...(shape === 'arch' ? { frontBulge: num(o.frontBulge, T.D * 0.08, 0, T.D) } : {}) });
}

/** P9: a saved `customTank` ref; anything unusable = none. */
export function parseCustomRef(v: unknown): CustomTankRef | undefined {
  if (!isObj(v)) return undefined;
  const name = typeof v.name === 'string' ? v.name.trim().slice(0, 80) : '';
  if (!name) return undefined;
  return { name, ...(typeof v.id === 'string' && v.id ? { id: v.id.slice(0, 64) } : {}),
    ...(typeof v.version === 'number' && Number.isInteger(v.version) && v.version >= 1 ? { version: v.version } : {}),
    ...(typeof v.priceUsd === 'number' && Number.isFinite(v.priceUsd) && v.priceUsd >= 0 ? { priceUsd: Math.round(Math.min(v.priceUsd, 1e7) * 100) / 100 } : {}),
    ...(v.owned === true ? { owned: true } : {}) };
}

/** One tank's setup from untrusted JSON. `pre` prefixes warnings (which tank). */
function parseSetup(raw: Obj, warn0: (m: string) => void, pre: string): TankSetup {
  const d = defaultSetup(), warn = (m: string) => warn0(pre + m);

  const num = (v: unknown, def: number, lo = -Infinity, hi = Infinity) =>
    typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : def;
  const bool = (v: unknown, def: boolean) => (typeof v === 'boolean' ? v : def);
  const pick = <T extends string>(v: unknown, opts: readonly T[], def: T): T =>
    (typeof v === 'string' && (opts as readonly string[]).includes(v) ? (v as T) : def);
  const sub = (k: string) => (isObj(raw[k]) ? raw[k] as Obj : {});
  const tank = parseTank;

  const tankA = tank(raw.tank, d.tank);
  const c = sub('camera'), r = sub('render'), l = sub('light'), s = sub('substrate'), lay = sub('layout');
  const te = sub('terrain'), wa = sub('water'), st = sub('stand'), w = sub('wall'), pe = sub('person'), bd = sub('backdrop'), gw = sub('grow'), cd = sub('condition');
  const glass = r.glass === 'auto' ? 'auto' : typeof r.glass === 'number' && r.glass >= 3 && r.glass <= 25 ? +r.glass.toFixed(2) : 'auto'; // a maker's own thickness (9.5, 15.9 mm) is kept too
  const subMax = tankA.H * 0.5;

  const fish: Fish[] = [], seen = new Set<number>();
  let nextId = 1;
  const takeId = () => { while (seen.has(nextId)) nextId++; return nextId++; };   // D10: a generated id is never one already used
  const rawFish = Array.isArray(raw.fish) ? raw.fish : [];
  for (const f of rawFish) if (isObj(f) && typeof f.id === 'number' && f.id <= ID_MAX) nextId = Math.max(nextId, f.id + 1);
  let unknown = 0;
  for (const f of rawFish.slice(0, LIMITS.maxFish)) {
    if (!isObj(f)) continue;
    if (typeof f.surface === 'string' && f.surface in OLD_PANES) { OLD_PANES[f.surface](f, tankA); f.surface = 'glass'; } // v7 pane -> v8 glass
    if (typeof f.species !== 'string' || !hasSpecies(f.species)) { unknown++; continue; }
    const id = typeof f.id === 'number' && Number.isInteger(f.id) && f.id > 0 && f.id <= ID_MAX && !seen.has(f.id) ? f.id : takeId();
    seen.add(id);
    const base = getSpecies(f.species)!, sex = f.sex === 'f' && (base.female || base.sexHidden) ? 'f' as const : undefined, adult = fishTL({ sex }, base), tl = typeof f.tl === 'number' ? Math.round(num(f.tl, adult, adult * LIMITS.size[0], adult * LIMITS.size[1])) : adult;
    fish.push({
      id, species: base.id, // base.id: an alias (a deleted review row's id, R267) is stored as its species
      uid: typeof f.uid === 'string' && f.uid && f.uid.length <= 64 ? f.uid : `f${id}`, // (key order is part of the saved form: always here)
      x: num(f.x, tankA.L / 2, 0, tankA.L), y: num(f.y, tankA.H / 2, 0, tankA.H), depth: num(f.depth, tankA.D / 2, 0, tankA.D),
      yaw: num(f.yaw, 0, ...LIMITS.yaw), pitch: num(f.pitch, 0, ...LIMITS.tilt), roll: num(f.roll, 0, ...LIMITS.tilt),
      bend: num(f.bend, 0, ...LIMITS.bend),
      ...(getSpecies(f.species)!.surfaces ? { surface: pick(f.surface, getSpecies(f.species)!.surfaces!, 'floor') } : {}),
      ...(typeof f.fin === 'number' && Number.isFinite(f.fin) ? { fin: Math.round(Math.min(1, Math.max(0, f.fin)) * 100) / 100 } : {}),
      ...(tl !== adult ? { tl } : {}),
      ...(sex ? { sex } : {}),
      ...(f.gender === 'm' || f.gender === 'f' ? { gender: f.gender } : {}),
      ...(f.albino === true && (base.albino || base.albinoHeld) ? { albino: true as const } : {}),   // R267 E2: kept for the held species too (drawn normal, warned below)
      ...(typeof f.form === 'string' && hasForm(base.id, 'colour', f.form) ? { form: f.form } : {}),
      ...(typeof f.finForm === 'string' && hasForm(base.id, 'fin', f.finForm) ? { finForm: f.finForm } : {}),
    });
  }
  if (unknown) warn(`${unknown} fish of unknown species were skipped.`);
  const heldAlbino = fish.filter(f => f.albino && !getSpecies(f.species)?.albino).length;
  if (heldAlbino) warn(`${heldAlbino} albino animal${heldAlbino === 1 ? ' is' : 's are'} shown in normal colour until their new models are ready.`);
  if (rawFish.length > LIMITS.maxFish) warn(`Only the first ${LIMITS.maxFish} fish were loaded.`);

  const setup: TankSetup = {
    tank: tankA,
    camera: {
      dist: num(c.dist, d.camera.dist, ...LIMITS.dist), az: num(c.az, 0, ...LIMITS.az),
      el: num(c.el, 0, ...LIMITS.el), zoom: num(c.zoom, 1, ...LIMITS.zoom),
    },
    render: {
      edge: pick(r.edge, ['cutout', 'a2c'] as const, d.render.edge), grid: bool(r.grid, d.render.grid), rim: bool(r.rim, d.render.rim), edges: bool(r.edges, d.render.edges), beams: bool(r.beams, false), pop: num(r.pop, 0.15, 0, 1),
      bg: pick(r.bg, ['black', 'blue', 'lightblue', 'gradient', 'abyss', 'sky', 'grey', 'white', 'green', 'sand', 'reefscene', 'riverscene', 'plantscene', 'rockscene', 'reefpaint', 'riverpaint', 'plantpaint', 'rockpaint', 'frosted', 'custom', 'none'] as const, d.render.bg), glass,
      ...(typeof r.bgColor === 'string' && /^#[0-9a-f]{6}$/i.test(r.bgColor) ? { bgColor: r.bgColor.toLowerCase() } : {}),
      // added 2026-10-12 (no version bump); older files: the side the background then followed, the room wall's
      bgSides: Array.isArray(r.bgSides)
        ? BG_SIDES.filter(k => (r.bgSides as unknown[]).includes(k))
        : [bool(w.show, d.wall.show) && (w.side === 'left' || w.side === 'right' || w.side === 'peninsula') ? (w.side === 'left' ? 'left' : 'right') : 'back'],
      bgArc: Math.round(num(r.bgArc, 145, ...LIMITS.bgArc)),
      bgImages: parseBgImages(r.bgImages), // added 2026-10-14 (no version bump); older files: none
      glassType: pick(r.glassType, ['standard', 'lowiron'] as const, 'standard'),
      ...parseRenderBrace(r.brace), // added 2026-11-14 (lane CT1, no version bump): kept only when valid
    },
    light: {
      type: pick(l.type, ['flat', 'spot', 'tube', 'led'] as const, 'flat'), count: Math.round(num(l.count, 2, ...LIMITS.count)), rows: Math.round(num(l.rows, 1, ...LIMITS.rows)),
      // added 2026-10-09 (no version bump); older files: the old filled grid and 52° beam
      pattern: pick(l.pattern, ['grid', 'tri', 'fit'] as const, 'grid'), spacing: Math.round(num(l.spacing, 0, ...LIMITS.spacing)), cone: Math.round(num(l.cone, 52, ...LIMITS.cone)),
      bright: num(l.bright, 1, ...LIMITS.bright), kelvin: num(l.kelvin, 6500, ...LIMITS.kelvin), room: num(l.room, 0.15, ...LIMITS.room),
      ...(l.roomAuto === true ? { roomAuto: true } : {}), // added 2026-11-06 (UI4, no version bump): kept only when present, so older files load with the room light they stored
      height: num(l.height, 50, ...LIMITS.lampH), // added 2026-10-08; older files: the old fixed 50 mm
      // light output (added 2026-10-14, no version bump): kept only when present, so older files load unchanged
      ...(l.watts != null ? { watts: Math.round(num(l.watts, 0, ...LIMITS.watts) * 10) / 10 } : {}),
      // a deal scene's own light (B-6, 2026-12-05): priced as a basic LED bar only while it equals the watts, so it must read back with them, rounded the same way
      ...(typeof l.bundled === 'number' && Number.isFinite(l.bundled) ? { bundled: Math.round(num(l.bundled, 0, ...LIMITS.watts) * 10) / 10 } : {}),
      // tubes no longer take a white LED (2026-10-15): that is now the LED tube; pendants never sit in a hood
      ...(l.type === 'tube' && l.tech === 'led-white' ? { tech: 'led-tube' as LightTech }
        : (l.tech === 'mh' || l.tech === 'mh-20k') && raw.lid === 'hood' ? { tech: 'led-white' as LightTech }
        : typeof l.tech === 'string' && (TECH_IDS as readonly string[]).includes(l.tech) ? { tech: l.tech as LightTech } : {}),
      ...(l.bulbW != null ? { bulbW: (MH_BULBS as readonly number[]).includes(Number(l.bulbW)) ? Number(l.bulbW) : 150 } : {}),
      ...(l.par != null ? { par: Math.round(num(l.par, 0, ...LIMITS.par)) } : {}),
      ...(l.mount === 'legs' || l.mount === 'hang' ? { mount: l.mount } : {}),
      ...(l.hoodLed === 'strips' || l.hoodLed === 'bar' ? { hoodLed: l.hoodLed } : {}), // B-6: how a hood's LED looks (render/lighting.ts); was dropped on load
      // a catalogued light (added 2026-10-20, no version bump): kept only when it is still in the catalogue and not in a hood
      ...(typeof l.product === 'string' && lightProduct(l.product) && raw.lid !== 'hood' ? { product: l.product } : {}),
      ...ownParse(l),
      ...(l.pos != null && Number(l.pos) !== 0 ? { pos: Math.round(num(l.pos, 0, -1500, 1500)) } : {}),
      ...(l.mapUnit === 'par' || l.mapUnit === 'lux' ? { mapUnit: l.mapUnit } : {}),
      ...(l.mapStep != null ? { mapStep: Math.round(num(l.mapStep, 10, 5, 100) / 5) * 5 } : {}),
      ...(l.mapShells === true ? { mapShells: true } : {}),
      ...(l.mapShade === true ? { mapShade: true } : {}),
      ...(l.outcomes === true ? { outcomes: true } : {}),
      ...(l.mapDark != null ? { mapDark: Math.round(num(l.mapDark, 30, 5, 100) / 5) * 5 } : {}),
      ...(l.mapSlice != null && Number(l.mapSlice) > 0 ? { mapSlice: Math.round(num(l.mapSlice, 0, 0, tankA.H)) } : {}),
      ...(l.mapStepLux != null ? { mapStepLux: Math.round(num(l.mapStepLux, 500, 250, 5000) / 250) * 250 } : {}),
    },
    substrate: {
      show: bool(s.show, d.substrate.show), type: typeof s.type === 'string' && isBrandId(s.type) ? s.type as BrandSub : pick(s.type, ['gravel', 'pea', 'clown', 'blue', 'onyx', 'black', 'white', 'red', 'pink', 'green', 'wgrav', 'aragonite', 'coral', 'soil', 'tsand', 'clay', 'bark', 'layered', 'custom'] as const, 'gravel'),
      ...(typeof s.priceLb === 'number' && Number.isFinite(s.priceLb) && s.priceLb >= 0 ? { priceLb: Math.round(Math.min(500, s.priceLb) * 100) / 100 } : {}), // SB1: the user's own $/lb, absent stays absent
      // leaf litter (lane T1, 2026-10-16, no version bump): absent stays absent
      ...(s.litter && typeof s.litter === 'object' ? { litter: (() => { const l = s.litter as Record<string, unknown>; return {
        leaf: pick(l.leaf, ['mixed', 'oak', 'magnolia', 'catappa'] as const, 'mixed'), density: Math.round(num(l.density, 50, 0, 100)), seed: Math.round(num(l.seed, 1, 1, 1e6)) }; })() } : {}),
      ...(typeof s.rough === 'number' && Number.isFinite(s.rough) ? { rough: Math.round(num(s.rough, 0, 0, 100)) } : {}), // surface roughness (2026-11-03): absent stays absent (reads as ROUGH_DEFAULT); an explicit 0 is kept (smooth)
      custom: migrateBlend(s.custom, d.substrate.custom), // added 2026-10-13 (no version bump); GB1: a list of grains, the two-grain fields of older files read into it (scene/blend.ts); absent: the default blend
      fl: num(s.fl, d.substrate.fl, 0, subMax), fr: num(s.fr, d.substrate.fr, 0, subMax),
      bl: num(s.bl, d.substrate.bl, 0, subMax), br: num(s.br, d.substrate.br, 0, subMax),
    },
    layout: (() => {
      const seed = Math.round(num(lay.seed, 1, 1, 1e9)), ld = isObj(lay.dens) ? lay.dens as Obj : null, old = legacyDens(seed); // before lane SD: the stops nearest the seed's rolled density
      const stop = (v: unknown, k: keyof typeof old) => Math.round(num(v, old[k], k === 'animal' ? ANIMAL_RANGE[0] : DENS_RANGE[0], k === 'animal' ? ANIMAL_RANGE[1] : DENS_RANGE[1]) * 100) / 100; // continuous since 2026-10-15
      const own = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? { v: Math.round(num(v, seed, 1, 1e9)) } : null;
      const po = isObj(lay.plantOpen) ? lay.plantOpen as Obj : null, ps = own(lay.plantSeed), as = own(lay.animalSeed), comp = pick(lay.comp, COMP_IDS, 'any');
      return { id: pick(lay.id, LAYOUT_IDS, d.layout.id), seed, ...(ps ? { plantSeed: ps.v } : {}), ...(as ? { animalSeed: as.v } : {}), ...(own(lay.gSeed) ? { gSeed: own(lay.gSeed)!.v } : {}), ...(own(lay.gFoc) ? { gFoc: own(lay.gFoc)!.v } : {}), ...(own(lay.tSeed) ? { tSeed: own(lay.tSeed)!.v } : {}), dens: ld ? { hard: stop(ld.hard, 'hard'), plant: stop(ld.plant, 'plant'), animal: stop(ld.animal, 'animal') } : old, ...(comp !== 'any' ? { comp } : {}), ...(lay.ground === true ? { ground: true } : {}), ...(lay.fit === 'low' || lay.fit === 'medium' || lay.fit === 'high' ? { fit: lay.fit } : {}), ...(lay.careSet === true ? { careSet: true as const } : {}), ...(lay.gatePlants === true ? { gatePlants: true as const } : {}), ...(lay.gateFit === true ? { gateFit: true as const } : {}), ...(po && (po.co2 === 'liquid' || po.co2 === 'inject' || po.liquid === true || po.tabs === true) ? { plantOpen: { ...(po.co2 === 'liquid' || po.co2 === 'inject' ? { co2: po.co2 } : {}), ...(po.liquid === true ? { liquid: true as const } : {}), ...(po.tabs === true ? { tabs: true as const } : {}) } } : {}), ...(lay.expertise === 1 || lay.expertise === 2 || lay.expertise === 3 ? { expertise: lay.expertise } : {}), ...(lay.gateAnimals === true ? { gateAnimals: true as const } : {}), ...(lay.gateStock === true ? { gateStock: true as const } : {}), ...(lay.kind === 'freshwater' || lay.kind === 'saltwater' || lay.kind === 'terrarium' || lay.kind === 'vivarium' ? { kind: lay.kind } : {}), ...(parseSpace(lay.space) ? { space: parseSpace(lay.space)! } : {}) };
    })(),
    water: {
      on: bool(wa.on, true), level: num(wa.level, d.water.level, ...LIMITS.level), opacity: num(wa.opacity, d.water.opacity, ...LIMITS.opacity),
      color: typeof wa.color === 'string' && /^#[0-9a-f]{6}$/i.test(wa.color) ? wa.color.toLowerCase() : d.water.color,
      ...(bool(wa.salt, false) ? { salt: true } : {}),
      ...(typeof wa.tapNitrate === 'number' && Number.isFinite(wa.tapNitrate) && wa.tapNitrate > 0 ? { tapNitrate: Math.min(1000, wa.tapNitrate) } : {}), // the person's own tap nitrate, ppm as NO3 (lane NB; fullnessTile): was dropped on load (B-6)
    },
    terrain: (() => {
      const cols = Math.round(num(te.cols, d.terrain.cols, ...LIMITS.terrainCols)), rows = Math.round(num(te.rows, 0, 0, 49)); // 49: the Pour brush's grid (SP2)
      const radial = te.radial === true, arc = radial && typeof te.arc === 'number' ? Math.round(clamp(te.arc, 45, 180)) : 0;
      const size = radial ? (rows >= 1 ? (arc ? pieSize(rows, arc) : radialSize(rows)) : -1) : rows >= 2 ? cols * rows : -1;
      const h = Array.isArray(te.h) && te.h.length === size && te.h.every(v => typeof v === 'number' && Number.isFinite(v))
        ? (te.h as number[]).map(v => clamp(v, 0, tankA.H * LIMITS.terrainMax)) : [];
      // pools (2026-10-16): clamped to the tank; a file saved before them has none (its swamp land is converted below)
      const pools = (Array.isArray(te.pools) ? te.pools : []).filter(isObj).slice(0, 12).map(p => {
        const q = p as Obj, f = (v: unknown, lo: number, hi: number, dv: number) => Math.round(num(v, dv, lo, hi) * 1e4) / 1e4;
        return { x: f(q.x, 0, 1, 0.5), d: f(q.d, 0, 1, 0.5), rx: f(q.rx, 0.02, 1, 0.2), rd: f(q.rd, 0.02, 1, 0.2), bank: f(q.bank, 0.05, 1, 0.35) };
      });
      return h.length ? { on: bool(te.on, false), cols, rows, h, ...(radial ? { radial } : {}), ...(arc ? { arc } : {}), pools } : { on: false, cols, rows: 0, h: [], pools };
    })(),
    lid: pick(raw.lid, ['open', 'glass', 'hood', 'mesh'] as const, d.lid),
    ...(typeof raw.bundleLid === 'string' && raw.lid !== 'open' ? { bundleLid: raw.bundleLid } : {}),
    ...(typeof raw.hoodProduct === 'string' && raw.lid === 'hood' ? { hoodProduct: raw.hoodProduct } : {}),
    ...(typeof raw.lidProduct === 'string' && (raw.lid === 'glass' || raw.lid === 'mesh') ? { lidProduct: raw.lidProduct } : {}),
    ...(raw.doors === 'hinged' || raw.doors === 'sliding' ? { doors: raw.doors } : {}),
    stand: { // no `show` = a file older than stands: off (new tanks start with one on, audit #29)
      ...(typeof st.product === 'string' && standProduct(st.product) ? { product: st.product } : {}), // SP1 (no version bump): kept only while it is still in the catalogue
      ...(st.generic === true ? { generic: true } : {}), // R183 (B-6, 2026-12-05): a deal's own stand with no product: priced as the generic, so it must read back
      ...(st.need === 'ask' || st.need === 'none' || st.need === 'added' ? { need: st.need } : {}), // whether the budget counts a stand (placement.ts, dealscene.ts): read back, or New's floor tank gets a stand priced after a reload
      show: bool(st.show, false), height: num(st.height, d.stand.height, ...LIMITS.stand),
      finish: pick(st.finish, ['black', 'white', 'oak'] as const, d.stand.finish),
      style: pick(st.style, ['cabinet', 'frame', 'table', 'custom'] as const, d.stand.style),
      table: (() => { // added 2026-10-09 (no version bump); fitTable below grows it to the tank and keeps the tank on it
        const tb = isObj(st.table) ? st.table as Obj : {}, dt = d.stand.table, shape = pick(tb.shape, ['rect', 'round'] as const, 'rect');
        const L = num(tb.L, dt.L, 0, TABLE_MAX), D = shape === 'round' ? L : num(tb.D, dt.D, 0, TABLE_MAX);
        return { shape, L, D, x: num(tb.x, 0, -TABLE_MAX, TABLE_MAX), z: num(tb.z, 0, -TABLE_MAX, TABLE_MAX) };
      })(),
    },
    backdrop: { // added 2026-10-15; older files: none
      kind: pick(bd.kind, ['none', 'rock', 'rockblock', 'river', 'reef', 'cork', 'corkplate', 'moss', 'jungle'] as const, d.backdrop.kind),
      depth: Math.round(num(bd.depth, d.backdrop.depth, ...LIMITS.backdrop)), seed: Math.round(num(bd.seed, 1, 1, 1e9)),
    },
    grow: { // added 2026-10-15 (lane GR3); older files: low-tech, Time 0
      feed: pick(gw.feed, ['low', 'ferts', 'co2'] as const, 'low'), time: Math.round(num(gw.time, 0, 0, 1) * 1000) / 1000,
      mode: pick(gw.mode, ['rel', 'abs'] as const, 'rel'), // added 2026-10-15; older files: from now
    },
    condition: { level: Math.round(num(cd.level, 0, 0, 1) * 1000) / 1000 }, // added 2026-10-15 (lane AL); older files: pristine
    person: {
      show: bool(pe.show, d.person.show), height: num(pe.height, d.person.height, ...LIMITS.person),
      side: pick(pe.side, ['left', 'right'] as const, d.person.side),
    },
    wall: {
      show: bool(w.show, d.wall.show), side: pick(w.side === 'peninsula' ? 'right' : w.side, ['back', 'left', 'right', 'corner'] as const, d.wall.side), // 'peninsula' (session 3) was the right end
      color: typeof w.color === 'string' && /^#[0-9a-f]{6}$/i.test(w.color) ? w.color.toLowerCase() : d.wall.color,
      ...(w.gap !== undefined ? { gap: num(w.gap, WALL_GAP, 0, WALL_GAP_MAX) } : {}),
      ...(w.height !== undefined ? { height: num(w.height, CEILING_H, CEILING_MIN, CEILING_MAX) } : {}),
    },
    fish,
    items: [],
  };
  // a swamp saved before its land was terrain data (2026-10-16; no pools list): its land, drawn from the seed then, is
  // written into the terrain now, the same ground (test/swampground.test.ts). A swamp that had custom terrain on kept
  // only the grid then, so it stays as it is.
  if (setup.layout.id === 'swamp' && !Array.isArray(te.pools) && !setup.terrain.on) {
    setup.substrate.show = true; // the old swamp always showed its substrate (audit #15)
    setup.terrain = swampTerrain(setup, setup.tank, setup.layout.seed);
  }
  setup.items = Array.isArray(raw.items) ? parseItems(raw.items, tankA, warn, setup) : starterItems(setup);
  // a grid saved before its tank's shape had its own kind (a pie slice before 2026-10-13 kept the rectangular grid):
  // resample the same surface onto the tank's grid, as changing the shape in the panel does
  const te2 = setup.terrain;
  if (te2.h.length && !sameGrid(te2, setup.tank)) setup.terrain = { ...sampleTerrain(setup, setup.tank, te2.cols), on: te2.on };
  { const pt = parsePatches(raw.patches); if (pt) setup.patches = pt; } // lane SB 2026-10-16: painted scatter, absent = none
  { const ig = parseIntegrated(raw.integrated); if (ig) setup.integrated = ig; } // 2026-10-20: an integrated kit (an all-in-one run on its own gear)
  { const pd = parseProduct(raw.product); if (pd) setup.product = pd; } // 2026-10-26: the library product the tank is (absent = a custom size)
  { const ct = parseCustomRef(raw.customTank) ?? migrateCustomRef(setup); if (ct) setup.customTank = ct; } // P9 2026-11-13: a custom tank's name / library id / own price; an old hand-edited or product-less tank becomes a named custom copy
  if (raw.plantBuy && typeof raw.plantBuy === 'object' && !Array.isArray(raw.plantBuy)) { const pb: Record<string, number> = {}; for (const [k, v] of Object.entries(raw.plantBuy as Record<string, unknown>)) if (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 999 && /^[a-z0-9_-]{1,24}$/i.test(k)) pb[k] = Math.round(v); if (Object.keys(pb).length) setup.plantBuy = pb; } // lane PP1 2026-11-30: own at-planting counts
  if (raw.priceOverrides && typeof raw.priceOverrides === 'object' && !Array.isArray(raw.priceOverrides)) { const po: Record<string, number> = {}; for (const [k, v] of Object.entries(raw.priceOverrides as Record<string, unknown>)) if (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1e6 && /^[a-z0-9_:+.-]{1,64}$/i.test(k)) po[k] = Math.round(v * 100) / 100; if (Object.keys(po).length) setup.priceOverrides = po; } // lane PR1 2026-12-05: the user's own price per line, USD (demand/engine.ts)
  { const tc = parseTech(raw.tech); if (tc) setup.tech = tc; } // lane TM 2026-10-19: tech level, absent = inferred gear
  if (raw.feeding === 'light' || raw.feeding === 'heavy') setup.feeding = raw.feeding; // lane SE2 2026-10-20, absent = normal
  if (raw.stockFirst === true) setup.stockFirst = true; // 2026-10-21: path 1 tank, no filter drawn until one is added
  { const cn = parseConstraints(raw.constraints); if (cn) setup.constraints = cn; } // lane C1 2026-10-27: Guardrails, absent = none set
  { const br = parseBrief(raw.brief); if (br) setup.brief = br; } // lane U1 2026-10-28: the setup brief, absent = none yet
  if (setup.tech?.roomC !== undefined) { // P5 2026-11-14: the room temperature is stored once, in the brief; an old save's tech.roomC moves there when the brief has none
    if (roomTempC(setup.brief) === undefined) setup.brief = withRoomTempC(setup.brief, setup.tech.roomC);
    const { roomC: _r, ...rest } = setup.tech, tc2 = parseTech(rest); if (tc2) setup.tech = tc2; else delete setup.tech; // a tech that held only the room is gone
  }
  { const dp = parseDealPin(raw.dealPin); if (dp) (setup as TankSetup & { dealPin?: typeof dp }).dealPin = dp; } // lane GV9 2026-10-30: the bundle the tank is priced as (demand/pinned.ts), absent = none
  { const pr = parsePairs(raw.pairs, setup.fish); if (pr) setup.pairs = pr; } // 2026-10-22: pairing per pair species, absent = unknown
  { const lk = parseLocks(raw.locks); if (lk) setup.locks = lk; } // DX0 2026-11-09: persistent locks, absent = none
  { const dv = parseDiscoverOn(raw.discoverOn); if (dv) setup.discoverOn = dv; } // DX7 2026-11-09: the Discovery switches, absent = all on
  mirrorSpace(setup); // DX7: the brief's space and layout.space are one value
  migrateAnemoneItems(setup); // 2026-11-28: the bubble-tip anemone is a stocked animal now (scene/sessileMigrate.ts)
  ensureUids(setup, true); // DX0: a stable uid on every animal and item (an older file gets them here)
  keepInWater(setup); fitTable(setup);
  fitFixture(setup.light, setup.tank, false); // 2026-10-15: older lights clamped into their fixture's usual ranges
  seatHook.epiphytes?.(setup); // EP1 (R197): tied plants onto the real surface (an older file's tie spots were guessed against the pre-HG1 shapes)
  clearTopGear(setup); // lane S231 2026-10-26: a light over a dry tank clears its lid gear
  return setup;
}

function parseItems(raw: unknown[], T: Tank, warn: (m: string) => void, g: Ground): Item[] {
  const out: Item[] = [], seen = new Set<number>(), fin = (v: unknown, def: number) => (typeof v === 'number' && Number.isFinite(v) ? v : def);
  let nextId = 1, bad = 0;
  const takeId = () => { while (seen.has(nextId)) nextId++; return nextId++; };   // D10
  for (const o of raw) if (isObj(o) && typeof o.id === 'number' && o.id <= ID_MAX) nextId = Math.max(nextId, o.id + 1);
  for (let o of raw.slice(0, MAX_ITEMS)) {
    // the retired equipment pieces (lane GM3, 2026-10-29: gear is drawn from the Tech menu now): a saved one loads as a plain river stone
    if (isObj(o) && o.kind === 'equip' && typeof o.variant === 'string') o = { ...o, kind: 'stone', variant: 'river', size: Math.min(fin(o.size, 100), 120) };
    const v = isObj(o) && typeof o.variant === 'string' && Object.hasOwn(LIBRARY, o.variant) ? LIBRARY[o.variant] : null;
    if (!isObj(o) || !v) { bad++; continue; }
    if (o.brood != null) continue;   // SG3 (D5): a growth-preview daughter (written by a save from before the fix) is a what-if, never a plant of the design
    const id = typeof o.id === 'number' && Number.isInteger(o.id) && o.id > 0 && o.id <= ID_MAX && !seen.has(o.id) ? o.id : takeId();
    seen.add(id);
    const it: Item = {
      id, uid: typeof o.uid === 'string' && o.uid && o.uid.length <= 64 ? o.uid : `i${id}`, kind: v.kind, variant: o.variant as string, seed: Math.round(clamp(fin(o.seed, 1), 1, 2e9)),
      x: fin(o.x, T.L / 2), depth: fin(o.depth, T.D / 2), lift: fin(o.lift, 0),
      yaw: Math.round(fin(o.yaw, 0)), pitch: Math.round(fin(o.pitch, 0)), tilt: Math.round(fin(o.tilt, 0)), size: fin(o.size, v.size),
      ...(typeof o.spread === 'number' && Number.isFinite(o.spread) ? { spread: o.spread } : {}),
      ...(typeof o.stems === 'number' && Number.isFinite(o.stems) ? { stems: o.stems } : {}),
      ...(typeof o.dens === 'number' && Number.isFinite(o.dens) ? { dens: o.dens } : {}),
      // the person's own patch / mat limits (PD1; B-6, 2026-12-05): same ranges as the sliders (itemEdit iStemsMax / iDensMax)
      ...(typeof o.stemsMax === 'number' && Number.isFinite(o.stemsMax) ? { stemsMax: Math.round(clamp(o.stemsMax, 1, MAX_STEMS)) } : {}),
      ...(typeof o.densMax === 'number' && Number.isFinite(o.densMax) ? { densMax: Math.round(clamp(o.densMax, 100, 300)) } : {}),
      ...(typeof o.growth === 'number' && Number.isFinite(o.growth) ? { growth: o.growth } : {}),
      ...(v.kind === 'stone' && typeof o.pile === 'number' && Number.isInteger(o.pile) && o.pile > 0 ? { pile: o.pile } : {}),
      ...((v.kind === 'stone' || v.kind === 'wood') && cleanHs(o.hs) ? { hs: cleanHs(o.hs) } : {}),
      ...(v.kind === 'plant' && typeof o.parent === 'number' && Number.isInteger(o.parent) && o.parent > 0 && o.parent !== id ? { parent: o.parent } : {}),
      ...(v.kind === 'plant' && typeof o.host === 'number' && Number.isInteger(o.host) && o.host > 0 && o.host !== id && Array.isArray(o.hostAt) && o.hostAt.length === 3 && o.hostAt.every(n => typeof n === 'number' && Number.isFinite(n)) ? { host: o.host, hostAt: (o.hostAt as number[]).map(n => Math.round(n * 10) / 10) as [number, number, number] } : {}),
      ...(v.kind === 'plant' && typeof o.planted === 'number' && Number.isFinite(o.planted) ? { planted: Math.round(clamp(o.planted, -GROW_RATE_MAX, 1) * 1000) / 1000 } : {}),
    };
    clampItem(it, T, g); out.push(it);
  }
  // a parent that is gone (or never was) is just no parent
  const ids = new Set(out.map(it => it.id));
  for (const it of out) if (it.parent != null && !ids.has(it.parent)) delete it.parent;
  for (const it of out) if (it.host != null && !ids.has(it.host)) { delete it.host; delete it.hostAt; } // EP1: a host that is gone is reseated from where the plant is
  if (bad) warn(`${bad} unknown aquascape items were skipped.`);
  if (raw.length > MAX_ITEMS) warn(`Only the first ${MAX_ITEMS} aquascape items were loaded.`);
  return out;
}

export const nextFishId = (s: TankSetup) => s.fish.reduce((m, f) => Math.max(m, f.id), 0) + 1;

/** The brace of a saved scene's render settings (lane CT1), as spread-able fields; nothing when absent or out of range. */
function parseRenderBrace(raw: unknown): { brace?: NonNullable<TankSetup['render']['brace']> } {
  if (!raw || typeof raw !== 'object') return {};
  const b = raw as Record<string, unknown>, ok = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
  if (!ok(b.width, 10, 400) || !ok(b.thickness, 2, 60)) return {};
  return { brace: { width: b.width, thickness: b.thickness, ...(ok(b.cross, 1, 6) ? { cross: Math.round(b.cross) } : {}), ...(ok(b.crossWidth, 10, 400) ? { crossWidth: b.crossWidth } : {}) } };
}
