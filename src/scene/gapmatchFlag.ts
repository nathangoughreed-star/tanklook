// QA23 (R355): two experimental flags for the 3D gravel, both default OFF (off = the shipped look, byte for byte).
//  ?gapmatch        the ground under coarse 3D grains is one flat colour matched to the grains' own mean colour, darkened by a
//                   shadow factor, instead of the painted tile (dark base + blurry painted stones) dimmed to 0x707070.
//  ?grainmax=60000  raises the 30000 cap on the top layer's grain count (and the packed bed's); anything under 30000 is ignored.
// `window.__gapMatch` / `window.__grainMax` override the URL (tests, the preview harness).
export function gapMatchOn(search: string = typeof location === 'undefined' ? '' : location.search): boolean {
  const w = (globalThis as unknown as { __gapMatch?: boolean }).__gapMatch; if (w !== undefined) return w;
  const v = new URLSearchParams(search).get('gapmatch');
  return v !== null && v !== '0' && v !== 'false' && v !== 'off';
}
export const GRAIN_CAP = 30000;
export function grainCap(search: string = typeof location === 'undefined' ? '' : location.search): number {
  const w = (globalThis as unknown as { __grainMax?: number }).__grainMax;
  const n = Number(w ?? new URLSearchParams(search).get('grainmax'));
  return Number.isFinite(n) && n > GRAIN_CAP ? Math.min(250000, Math.round(n)) : GRAIN_CAP;
}
