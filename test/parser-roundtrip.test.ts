// @ts-nocheck (uses node:fs; the repo tsconfig has no node types)
// B-6 (R303, 2026-12-05): the loader is a whitelist, so a field the app writes and parseScene does not read changes on every reload, save, open and share
// (L7 D7: the Patch / Mat limits and a deal scene's `bundled`). This test reads the field lists out of types.ts, so adding a field there fails it until the
// fixture sets it and the parser reads it back.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { defaultScene } from '../src/scene/defaults';
import { LIBRARY } from '../src/scene/items';
import { isCarpet, isClump, isFloat } from '../src/art/plants';
import { SPECIES } from '../src/data/species';
import { ALL_LIGHT_PRODUCTS } from '../src/data/gearCatalog';
import { STAND_PRODUCTS } from '../src/data/stands';
import { parseScene } from '../src/scene/validate';
import { DEALS } from '../src/data/deals';
import { sceneFromDeal } from '../src/demand/dealscene';
import { defaultProfile, demandOf } from '../src/demand';
import { basicsOf } from '../src/scene/basics';
import { applyKind } from '../src/scene/pickerKind';
import type { Fish, Item, LightSettings, RenderSettings, Scene, StandSettings, TankSetup, WaterSettings } from '../src/scene/types';

/** The member names of `export interface <name> { ... }` in types.ts (comments dropped, nested braces skipped). */
function fieldsOf(name: string): string[] {
  const src = readFileSync('src/scene/types.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const at = src.indexOf(`export interface ${name} {`);
  if (at < 0) throw new Error(`no interface ${name}`);
  const out: string[] = []; let depth = 0, cur = '';
  const take = () => { const m = /^\s*(?:readonly\s+)?([A-Za-z_]\w*)\??\s*:/.exec(cur); if (m) out.push(m[1]); cur = ''; };
  for (let i = src.indexOf('{', at); i < src.length; i++) {
    const c = src[i];
    if (c === '{') { depth++; if (depth > 1) cur += c; continue; }
    if (c === '}') { depth--; if (depth === 0) { take(); break; } cur += c; continue; }
    if (c === ';' && depth === 1) { take(); continue; }
    cur += c;
  }
  return out;
}

/** Fields the loader drops ON PURPOSE, each with why. */
const NEVER_SAVED: Record<string, string[]> = {
  Item: ['brood'],   // "Never saved: keeping the preview drops it" (types.ts); the Time preview is closed by D5's fix
};

const clump = Object.keys(LIBRARY).find(v => LIBRARY[v].kind === 'plant' && isClump(v))!;
const carpet = Object.keys(LIBRARY).find(v => LIBRARY[v].kind === 'plant' && isCarpet(v))!;
const stone = Object.keys(LIBRARY).find(v => LIBRARY[v].kind === 'stone')!;
type Rec = Record<string, unknown>;

/** Tanks holding EVERY optional field of Fish, Item, LightSettings, RenderSettings, StandSettings and WaterSettings, set to values the parser accepts.
 *  Some fields only live on some kinds (a dimorphic species, a species with forms, a clinging one; a clump, a carpet, a stone), so fish and items are lists. */
function fixture() {
  const scene = defaultScene(), T = scene.tanks[0];
  const base = T.fish[0] as unknown as Rec;
  const withForms = SPECIES.find(s => s.forms?.colour.length && s.forms.fin.length)!;
  const fish: Rec[] = [
    { ...base, id: 1, uid: 'f-a', fin: 0.6, tl: 40, gender: 'f', species: SPECIES.find(s => s.female)!.id, sex: 'f' },
    { ...base, id: 2, uid: 'f-b', species: withForms.id, form: withForms.forms!.colour[0].id, finForm: withForms.forms!.fin[0].id },
    { ...base, id: 4, uid: 'f-d', species: SPECIES.find(s => s.albinoHeld)!.id, albino: true },
    { ...base, id: 3, uid: 'f-c', species: SPECIES.find(s => s.surfaces?.includes('glass'))!.id, surface: 'glass' },
  ];
  const at = { x: T.tank.L / 2, depth: T.tank.D / 2, lift: 0, yaw: 10, pitch: 0, tilt: 0, seed: 7 };
  const items: Rec[] = [
    { ...at, id: 90, uid: 'i-a', kind: 'plant', variant: clump, size: 150, spread: 1.2, stems: 6, stemsMax: 12, growth: 0.7, planted: 0.4, parent: 91, host: 92, hostAt: [1, 2, 3] },
    { ...at, id: 91, uid: 'i-b', kind: 'plant', variant: carpet, size: 100, densMax: 150 },
    { ...at, id: 93, uid: 'i-d', kind: 'plant', variant: Object.keys(LIBRARY).find(v => LIBRARY[v].kind === 'plant' && isFloat(v))!, size: 60, dens: 1.5 },
    { ...at, id: 92, uid: 'i-c', kind: 'stone', variant: stone, size: 200, pile: 2, hs: { tex: 0.3 } },
  ];
  const light: Rec = { ...T.light, bundled: 18, rows: 2, spacing: 100, cone: 40, roomAuto: true, mount: 'hang', pos: 50, hoodLed: 'bar', product: ALL_LIGHT_PRODUCTS[0].id, owned: true, paidUsd: 25,
    watts: 18, tech: 'led-white', bulbW: 150, par: 40, mapUnit: 'lux', mapStep: 15, mapStepLux: 750, mapSlice: 100, mapShells: true, mapShade: true, mapDark: 40, outcomes: true };
  const render: Rec = { ...T.render, bgColor: '#336655', bg: 'custom', brace: { width: 40, thickness: 8 }, bgImages: [] };
  const stand: Rec = { ...T.stand, product: STAND_PRODUCTS[0].id, generic: true, need: 'ask' };
  const water: Rec = { ...T.water, salt: true, tapNitrate: 5 };
  return { scene, fish, items, light, render, stand, water };
}
const roundTrip = (scene: Scene): TankSetup => parseScene(JSON.parse(JSON.stringify(scene))).scene.tanks[0];

describe('B-6 parseScene reads every field the app writes', () => {
  it('the D7 sketch: stemsMax, densMax and bundled survive', () => {
    const { scene, items } = fixture(), T = scene.tanks[0];
    T.items = items.slice(0, 2).map(i => ({ ...i, parent: undefined, host: undefined, hostAt: undefined }) as unknown as Item);
    T.light = { ...T.light, watts: 18, bundled: 18 };
    const back = roundTrip(scene);
    expect(back.items[0].stemsMax).toBe(12);
    expect(back.items[1].densMax).toBe(150);
    expect(back.light.bundled).toBe(18);
  });

  it('clamps the limits to the slider ranges and drops junk', () => {
    const { scene, items } = fixture(), T = scene.tanks[0];
    T.items = [{ ...items[1], id: 1, stemsMax: 9999, densMax: 5 }, { ...items[1], id: 2, uid: 'i-z', stemsMax: 'x', densMax: null }] as unknown as Item[];
    const back = roundTrip(scene);
    expect(back.items[0].stemsMax).toBe(40); expect(back.items[0].densMax).toBe(100);
    expect(back.items[1].stemsMax).toBeUndefined(); expect(back.items[1].densMax).toBeUndefined();
  });

  /** `list`: the objects to check by id; otherwise the one object. */
  const cases: [string, (fx: ReturnType<typeof fixture>) => Rec[], (fx: ReturnType<typeof fixture>) => void, (b: TankSetup) => Rec[]][] = [
    ['Fish', fx => fx.fish, fx => { fx.scene.tanks[0].fish = fx.fish as unknown as Fish[]; }, b => b.fish as unknown as Rec[]],
    ['Item', fx => fx.items, fx => { fx.scene.tanks[0].items = fx.items as unknown as Item[]; }, b => b.items as unknown as Rec[]],
    ['LightSettings', fx => [fx.light], fx => { fx.scene.tanks[0].light = fx.light as unknown as LightSettings; }, b => [b.light as unknown as Rec]],
    ['RenderSettings', fx => [fx.render], fx => { fx.scene.tanks[0].render = fx.render as unknown as RenderSettings; }, b => [b.render as unknown as Rec]],
    ['StandSettings', fx => [fx.stand], fx => { fx.scene.tanks[0].stand = fx.stand as unknown as StandSettings; }, b => [b.stand as unknown as Rec]],
    ['WaterSettings', fx => [fx.water], fx => { fx.scene.tanks[0].water = fx.water as unknown as WaterSettings; }, b => [b.water as unknown as Rec]],
  ];
  for (const [iface, given, put, got] of cases) {
    it(`${iface}: the fixture sets every field, and every field comes back`, () => {
      const fx = fixture();
      const fields = fieldsOf(iface).filter(f => !(NEVER_SAVED[iface] ?? []).includes(f));
      expect(fields.length).toBeGreaterThan(3);
      const list = given(fx);
      expect(fields.filter(f => !list.some(o => o[f] !== undefined)), `add these ${iface} fields to the fixture in this test`).toEqual([]);
      put(fx);
      const back = got(roundTrip(fx.scene));
      const lost = fields.filter(f => list.some((o, i) => o[f] !== undefined && (list.length === 1 ? back[0] : back.find(b => b.id === o.id) ?? back[i])?.[f] === undefined));
      expect(lost, `parseScene drops ${iface} fields: add a line for each in src/scene/validate.ts`).toEqual([]);
    });
  }

  it('a deal scene costs the same set-up after parseScene (bundled keeps the basic-LED price)', () => {
    const setup = (S: TankSetup) => demandOf(S, defaultProfile()).totals.setupUsd;
    let n = 0, jump = 0;
    for (const d of DEALS) {
      const sc = sceneFromDeal(d);
      if (!sc || sc.tanks[0].light.bundled == null) continue;
      n++;
      const before = setup(sc.tanks[0]);
      const back = roundTrip(sc);
      expect(back.light.bundled, d.name).toBe(sc.tanks[0].light.bundled);
      expect(setup(back), d.name).toBeCloseTo(before, 6);
      const cut = structuredClone(back); delete cut.light.bundled;   // what a reload did before this fix
      jump = Math.max(jump, setup(cut) - before);
    }
    expect(n).toBeGreaterThan(0);
    console.log(`B-6: ${n} deal scenes with a bundled light; before the fix a reload raised the set-up price by up to $${jump.toFixed(2)}`);
  });

  it('every row of the tech of a deal scene reads back, and a bundle turned to salt lists the same missing basics after a reload', () => {
    let n = 0;
    for (const d of DEALS) {
      const sc = sceneFromDeal(d);
      if (!sc?.tanks[0].tech) continue;
      n++;
      expect(roundTrip(sc).tech?.rows, d.name).toEqual(sc.tanks[0].tech.rows);   // generic: no row is dropped
      applyKind(sc.tanks[0], 'saltwater');                                        // R184: the salt rows start 'none', for the person to add
      const ids = (S: TankSetup) => basicsOf(S, defaultProfile()).map(b => b.id).sort();
      expect(ids(roundTrip(sc)), d.name).toEqual(ids(sc.tanks[0]));
    }
    expect(n).toBeGreaterThan(0);
    const salt = sceneFromDeal(DEALS.find(d => sceneFromDeal(d)?.tanks[0].tech)!)!; applyKind(salt.tanks[0], 'saltwater');
    expect(basicsOf(salt.tanks[0], defaultProfile()).map(b => b.id)).toEqual(expect.arrayContaining(['saltmix', 'refractometer']));   // so the comparison above has something to lose
  });
});
