// Lane PL1 (R331, 2026-12-06): plant geometry fixes that need no new texture, behind a switch that is OFF by default.
// `?pl1=all` or `?pl1=lotus,lettuce` on the page URL turns them on (read in render/plant3d.ts); with it off every plant is built
// exactly as before (plantGeometry gets the species row untouched). Each entry overrides parts of the species' row in art/plants.ts.
// The reason for each is recorded in research/programs/plant-visual.md and the strips under research/screens/PL1/.
import type { Leaf3D, Plant3D, PlantType } from './plants';

type Fix = Partial<Omit<Plant3D, 'leaf' | 'pads'>> & { leaf?: Partial<Leaf3D>; pads?: Partial<Omit<NonNullable<Plant3D['pads']>, 'leaf'>> & { leaf?: Partial<Leaf3D> } };

export const PL1_FIX: Partial<Record<PlantType, Fix>> = {
  // Tiger lotus: the leaves were teardrops (widest a quarter along) with too few rows, which showed as one crumpled red lump.
  // A tiger lotus leaf is a broad, nearly round blade with a wavy edge, held out on a long stalk.
  lotus: {
    leaf: { len: [0.55, 1], wid: 1, prof: [0.9, 0.45], rise: [0.25, 0.7], arch: 1, twist: 0.08, fold: 0.1, wave: [0.025, 6], pet: 0.62, seg: [18, 15] },
    pads: { leaf: { wid: 1, prof: [0.85, 0.5], seg: [14, 13] } },
  },
  // Water lettuce: wave of 9 half-periods over 9 rows aliased into random facets. Finer rows, fewer, slower ripples.
  lettuce: { leaf: { wave: [0.04, 3.5], seg: [16, 13] } },
};

/** The species row with its PL1 fix merged in (or the row itself when the switch is off or the type has no fix). */
export function withPL1(type: PlantType, P: Plant3D, on: string): Plant3D {
  const fx = on && (on === 'all' || on.split(',').includes(type)) ? PL1_FIX[type] : undefined;
  if (!fx) return P;
  const { leaf, pads, ...rest } = fx;
  return { ...P, ...rest, leaf: { ...P.leaf, ...leaf }, ...(P.pads ? { pads: { ...P.pads, ...pads, leaf: { ...P.pads.leaf, ...pads?.leaf } } } : {}) };
}
