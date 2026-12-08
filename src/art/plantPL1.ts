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
    leaf: { len: [0.5, 1], wid: 1.5, prof: [1, 1], rise: [0.45, 1.1], arch: 0.1, twist: 0.12, fold: 0.1, wave: [0.05, 1], pet: 0.5, stalkW: 0.3, rib: undefined, seg: [7, 24],
      disc: { sinus: 0.22, tilt: [0.15, 0.6], ruffle: 7 } },
    pads: { leaf: { wid: 1, prof: [1, 1], fold: 0.03, wave: [0.03, 1], seg: [6, 24], disc: { sinus: 0.2, tilt: [0, 0], ruffle: 9 } } },
  },
  // Water lettuce: wave of 9 half-periods over 9 rows aliased into random facets. Finer rows, almost no transverse ripple, ridges along the
  // blade (`ridge`) as in the real leaf (Commons Pistia_stratiotes0.jpg).
  lettuce: { leaf: { wave: [0.015, 3.5], fold: 0.8, ridge: [3, 0.03], seg: [13, 15] } },
  // Hornwort (PL2; Commons Ceratophyllum_demersum_(8443788275).jpg): bushy, many short stems thick with whorls of long forked needles that
  // read as foxtails. More, fuller stems, longer needles; colours untouched.
  hornwort: { n: [7, 10], lean: 2, leaf: { len: [0.09, 0.12], wid: 0.055, seg: [4, 3] } },
  // Anacharis (PL2; Commons Egeria_densa_detail.jpeg): whorls of long narrow lance leaves spread wide on a pale stem, a bushy mass of stems.
  anacharis: { n: [7, 10], lean: 2, leaf: { len: [0.08, 0.11], wid: 0.2 } },
  // Dwarf sagittaria (PL2; Commons Poda01.JPG): a few long, thin, drooping pale-green ribbons per crown; a lawn is many crowns. More crowns,
  // thinner and more arching blades.
  sagittaria: { crowns: [10, 16], leaf: { wid: 0.04, arch: 0.55 } },
  // Salvinia (PL2; Commons Salvinia_natans_(leaves).jpg): oblong oval leaves in pairs lying nearly flat on the water with a faint central fold, not
  // cupped angular clusters. Rounder mesh (the 3x5 grid read as facets), flatter.
  salvinia: { leaf: { len: [9, 14], wid: 0.62, prof: [1, 0.5], fold: 0.18, seg: [5, 8] } },
  // Red root floater (PL2; Commons Phyllanthus_fluitans_clusters.jpg): round, flat, smooth discs with a faint midline, green to reddish rims.
  redroot: { leaf: { wid: 1, fold: 0.15, seg: [5, 8] } },
  // Textured stem plants (PL2): a default plant read as a couple of sprigs; a bunch is what is planted. More stems per clump (leaf, texture and colour untouched).
  stem: { n: [6, 9] },
  stemred: { n: [6, 9] },
  ludwigia: { n: [6, 8] },
  // Dwarf hairgrass (PL2; Commons Eleocharis_acicularis_-_underthesea_-_560557930.jpeg): small tufts of needle blades on a creeping runner;
  // the lawn is many tufts. More crowns.
  hairgrass: { crowns: [18, 28] },
};

const lerpI = (a: number, b: number, d: number) => Math.round(a + (b - a) * d);
const lerpT = (a: [number, number], b: [number, number], d: number): [number, number] => [lerpI(a[0], b[0], d), lerpI(a[1], b[1], d)];

/**
 * The species row with its PL1 fix merged in (or the row itself when the switch is off or the type has no fix).
 * `detail` (PL2, 0..1, default 1) is the cost knob: the fix's LOOK (shape, length, width, tilt, ruffles) always applies in full, but the
 * counts it raises (stems n, crowns, nodes, whorl, mesh seg) are interpolated between the species row (0) and the fix (1), so a lower
 * detail builds fewer vertices without changing what a leaf looks like. Detail changes at a scene rebuild, never per frame.
 */
export function withPL1(type: PlantType, P: Plant3D, on: string, detail = 1): Plant3D {
  const fx = on && (on === 'all' || on.split(',').includes(type)) ? PL1_FIX[type] : undefined;
  if (!fx) return P;
  const d = Math.max(0, Math.min(1, detail));
  const { leaf, pads, ...rest } = fx;
  const out: Plant3D = { ...P, ...rest, leaf: { ...P.leaf, ...leaf }, ...(P.pads ? { pads: { ...P.pads, ...pads, leaf: { ...P.pads.leaf, ...pads?.leaf } } } : {}) };
  if (d < 1) {
    if (rest.n) out.n = lerpT(P.n, rest.n, d);
    if (rest.crowns && P.crowns) out.crowns = lerpT(P.crowns, rest.crowns, d);
    if (rest.nodes != null && P.nodes != null) out.nodes = lerpI(P.nodes, rest.nodes, d);
    if (rest.whorl != null && P.whorl != null) out.whorl = lerpI(P.whorl, rest.whorl, d);
    // (a mesh the fix makes COARSER than the species' is a saving, applied in full; only a finer one is scaled by detail)
    if (leaf?.seg && leaf.seg[0] * leaf.seg[1] > P.leaf.seg[0] * P.leaf.seg[1]) out.leaf = { ...out.leaf, seg: lerpT(P.leaf.seg, leaf.seg, d) };
    if (pads?.leaf?.seg && P.pads) out.pads = { ...out.pads!, leaf: { ...out.pads!.leaf, seg: lerpT(P.pads.leaf.seg, pads.leaf.seg, d) } };
  }
  return out;
}

/** PL2 size/count gate: the detail a scene of `plants` plants builds ?pl1 at. Full `base` up to PL1_GATE_FULL plants, easing
 *  linearly to 0 at PL1_GATE_ZERO (the look of every fix still applies; only the extra stems / crowns / mesh rows go), in 0.05
 *  steps so it is a cache key, not a per-plant noise. Set when a plant is planned (a scene rebuild), never per frame. */
export const PL1_GATE_FULL = 8, PL1_GATE_ZERO = 30;
export function pl1Gate(plants: number, base: number, gate = true): number {
  if (!gate) return base;
  const k = Math.max(0, Math.min(1, (PL1_GATE_ZERO - plants) / (PL1_GATE_ZERO - PL1_GATE_FULL)));
  return Math.round(base * k * 20) / 20;
}

/**
 * PL3 deterministic detail tiers: the detail a species is built at under ?pl1, a multiple of the `?pl1d` base (0.4), the SAME whatever else is in the
 * tank. The PL2 count gate above made the detail depend on how many plants were in the scene when each plant was planned, so a tank built by edits
 * differed from the same tank loaded fresh, and Compare / thumbnails / preview switches (which rebuild everything) re-keyed the plants visibly.
 * A tier needs no count: lotus keeps the base (its silhouette is the look and it is cheap, about 8k vertices a plant), every other species builds
 * at 0 (the fix's LOOK still applies in full; only the extra stems / crowns / mesh rows go), which is what the count gate gave at 30 plants and
 * what hornwort, the heaviest, shows no visible change at (PX2 rebuild probe). Rationale and numbers: research/chatgpt/PL3-pl1-deterministic-2026-12-08.md.
 */
export const PL1_TIER: Partial<Record<PlantType, number>> = { lotus: 1 };
export function pl1Tier(type: PlantType, base: number): number {
  return Math.round(base * (PL1_TIER[type] ?? 0) * 20) / 20;
}
