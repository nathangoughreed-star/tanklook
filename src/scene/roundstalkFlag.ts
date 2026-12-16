// PL4 (R356): the ?roundstalk flag. PL7 (R369): default ON; `?roundstalk=0|off|false` or `window.__roundStalk=false` turns it off. On: a leaf with a petiole (render/plant3d.ts leaf(), pet > 0) draws its bare stalk as a thin tapered round
// tube (5 sides) instead of the narrow strip of the flat leaf sheet, which vanishes edge-on. `window.__roundStalk` overrides the URL (tests, the harness).
export function roundStalkOn(search: string = typeof location === 'undefined' ? '' : location.search): boolean {
  const w = (globalThis as unknown as { __roundStalk?: boolean }).__roundStalk; if (w !== undefined) return w;
  const v = new URLSearchParams(search).get('roundstalk');
  return v === null || (v !== '0' && v !== 'false' && v !== 'off');
}

/** PL6: `window.__roundStalkV1` or `?roundstalkv1` keeps the PL4 tube (linear taper, fixed ratio, flat stalk colour) for the before/after pictures. */
export function roundStalkV1(search: string = typeof location === 'undefined' ? '' : location.search): boolean {
  const w = (globalThis as unknown as { __roundStalkV1?: boolean }).__roundStalkV1; if (w !== undefined) return w;
  return new URLSearchParams(search).has('roundstalkv1');
}

/**
 * PL6: the stalk tube's diameters (mm). Base from the leaf length and the preset's stalk thickness (min 1/16 in = 1.6 mm, never over 30 % of the blade),
 * top = the blade's width at its first row (`wBase`), kept between 40 % and 85 % of the base so it always tapers and never closes to a hairline.
 */
export function stalkDims(L: number, W: number, stalkW: number, wBase: number): { d0: number; d1: number } {
  const d0 = Math.max(1.6, Math.min(L * 0.018 * stalkW, Math.max(1.6, W * 0.3)));
  const d1 = Math.max(0.4 * d0, Math.min(0.85 * d0, wBase));
  return { d0, d1 };
}
/** Diameter along the stalk, s = 0 crown .. 1 blade: widest at the crown, narrowing smoothly (never increasing). */
export function stalkDia(d0: number, d1: number, s: number): number { return d1 + (d0 - d1) * (1 - s) ** 0.75; }
