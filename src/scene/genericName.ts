// R398 (Nathan 2026-12-16): a "generic" item is named with its size and type, from the tank's real numbers or the item's own fields:
// "Generic 20 gallon HOB filter", "Generic 100 W heater", "Generic 20 W LED light". Where a size or type is not stored it is left out, never guessed.
import type { TankSetup } from './types';
import { filterFor, optionDef, type FilterUnit, type HeaterUnit } from './tech';
import { wattsOf, techOf as lampOf } from './lightout';
import { volume } from './physics';

const KIND: Record<string, string> = { hob: 'HOB', canister: 'canister', sponge: 'sponge', internal: 'internal', sump: 'sump' };
const galNum = (g: number) => g < 10 ? +g.toFixed(1) : Math.round(g);

/** "Generic 20 gallon HOB filter": the gallons are the tank's when the model is rated for it, else the model's top rating. Several units: "2 x ...". */
export function genericFilterName(S: TankSetup, u: Pick<FilterUnit, 'kind' | 'model' | 'product'>): string {
  const kind = optionDef('filter', u.kind)?.kind, word = KIND[u.kind] ?? u.kind;
  if (!kind) return `Generic ${word} filter`;
  const f = filterFor(S, kind, u.model, u.product), gal = volume(S.tank).gallons, m = f.model;
  const rated = gal >= m.galMin && gal <= m.galMax ? gal : m.galMax;
  return `${f.n > 1 ? `${f.n} x ` : ''}Generic ${galNum(rated)} gallon ${word} filter`;
}
/** The same for a gear-models.json filter model priced into the cost lines: the tank's gallons when the model is rated for them, else its top rating. */
export function genericModelFilterName(m: { kind: string; galMin: number; galMax: number }, gal: number): string {
  return `Generic ${galNum(gal >= m.galMin && gal <= m.galMax ? gal : m.galMax)} gallon ${KIND[m.kind] ?? m.kind} filter`;
}
export const genericHeaterName = (watts: number | undefined): string => watts && watts > 0 ? `Generic ${Math.round(watts)} W heater` : 'Generic heater (watts not set)';
export const heaterUnitName = (u: Pick<HeaterUnit, 'w'> & { watts?: number }): string => genericHeaterName(u.watts ?? u.w);

const LAMP: Record<string, string> = { 'led-white': 'LED', 'led-planted': 'LED', 'led-reef': 'LED', 'led-tube': 'LED', 'led-bulb': 'LED', 't5-refl': 'T5', 't5-bare': 'T5', t8: 'T8', t12: 'T12', cfl: 'CFL', mh: 'metal halide', 'mh-20k': 'metal halide', halogen: 'halogen' };
/** "Generic 20 W LED light": the lamp is the one the fixture really has (lightout techOf). */
export function genericLightName(S: TankSetup): string {
  const w = Math.round(wattsOf(S)), lamp = LAMP[lampOf(S.light)];
  return w > 0 ? `Generic ${w} W ${lamp ? `${lamp} ` : ''}light` : 'Generic light (watts not set)';
}
/** Categories whose generic stand-in scales with the tank, and the size note that goes with them. */
const SCALES = new Set(['conditioner', 'co2', 'air', 'uv', 'skimmer', 'chiller', 'flow', 'surfskim', 'sump', 'overflow', 'rodi']);
/** Any other generic (conditioner, CO2 kit, ...): "Generic water conditioner (treats 20 gal)", with the chosen option when it names a type. */
export function genericOtherName(S: TankSetup, singular: string, optionLabel: string | undefined, cat: string): string {
  const gal = galNum(volume(S.tank).gallons);
  optionLabel = optionLabel?.replace(/\s*\(.*$/, '').trim();
  const verb = cat === 'conditioner' ? 'treats' : 'for';
  const type = optionLabel && !singular.toLowerCase().includes(optionLabel.toLowerCase()) && !optionLabel.toLowerCase().includes(singular.toLowerCase()) && optionLabel.toLowerCase() !== 'yes' && optionLabel.toLowerCase() !== 'dechlorinator' ? `${optionLabel}, ` : '';
  return SCALES.has(cat) ? `Generic ${singular} (${type}${verb} ${gal} gal)` : type ? `Generic ${singular} (${type.replace(/, $/, '')})` : `Generic ${singular}`;
}
