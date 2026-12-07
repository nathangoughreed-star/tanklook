// Lane PL1 (R331, 2026-12-06): plant geometry fixes that need no new texture, behind a switch that is OFF by default.
// `?pl1=all` or `?pl1=lotus,lettuce` on the page URL turns them on (read in render/plant3d.ts); with it off every plant is built
// exactly as before (plantGeometry gets the species row untouched). Each entry overrides parts of the species' row in art/plants.ts.
// The reason for each is recorded in research/programs/plant-visual.md and the strips under research/screens/PL1/.
import type { Leaf3D, Plant3D, PlantType } from './plants';

type Fix = Partial<Omit<Plant3D, 'leaf' | 'pads'>> & { leaf?: Partial<Leaf3D>; pads?: Partial<Omit<NonNullable<Plant3D['pads']>, 'leaf'>> & { leaf?: Partial<Leaf3D> } };

export const PL1_FIX: Partial<Record<PlantType, Fix>> = {
  // Tiger lotus (PL2): the leaves were teardrop strips, which showed as one crumpled red lump. A tiger lotus leaf is a nearly round blade
  // with a narrow notch to the stalk and a wavy rim, on its own long stalk, the plant a bushy dome (Commons Nymphaea_zenkeri_kz01.jpg,
  // Egyptiantigerlotus.jpg). `disc` builds that round blade (plant3d leaf()); colours are the species row's, untouched.
  lotus: {
    n: [11, 15],
    leaf: { len: [0.5, 1], wid: 1.5, prof: [1, 1], rise: [0.45, 1.1], arch: 0.1, twist: 0.12, fold: 0.1, wave: [0.05, 1], pet: 0.5, stalkW: 0.3, rib: undefined, seg: [8, 28],
      disc: { sinus: 0.22, tilt: [0.15, 0.6], ruffle: 7 } },
    pads: { leaf: { wid: 1, prof: [1, 1], fold: 0.03, wave: [0.03, 1], seg: [7, 28], disc: { sinus: 0.2, tilt: [0, 0], ruffle: 9 } } },
  },
  // Water lettuce: wave of 9 half-periods over 9 rows aliased into random facets. Finer rows, almost no transverse ripple, ridges along the
  // blade (`ridge`) as in the real leaf (Commons Pistia_stratiotes0.jpg).
  lettuce: { leaf: { wave: [0.015, 3.5], fold: 0.8, ridge: [4, 0.03], seg: [16, 17] } },
};

/** The species row with its PL1 fix merged in (or the row itself when the switch is off or the type has no fix). */
export function withPL1(type: PlantType, P: Plant3D, on: string): Plant3D {
  const fx = on && (on === 'all' || on.split(',').includes(type)) ? PL1_FIX[type] : undefined;
  if (!fx) return P;
  const { leaf, pads, ...rest } = fx;
  return { ...P, ...rest, leaf: { ...P.leaf, ...leaf }, ...(P.pads ? { pads: { ...P.pads, ...pads, leaf: { ...P.pads.leaf, ...pads?.leaf } } } : {}) };
}
