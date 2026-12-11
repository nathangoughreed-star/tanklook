// PL4 (R356): the ?roundstalk flag, default OFF. On: a leaf with a petiole (render/plant3d.ts leaf(), pet > 0) draws its bare stalk as a thin tapered round
// tube (5 sides) instead of the narrow strip of the flat leaf sheet, which vanishes edge-on. `window.__roundStalk` overrides the URL (tests, the harness).
export function roundStalkOn(search: string = typeof location === 'undefined' ? '' : location.search): boolean {
  const w = (globalThis as unknown as { __roundStalk?: boolean }).__roundStalk; if (w !== undefined) return w;
  const v = new URLSearchParams(search).get('roundstalk');
  return v !== null && v !== '0' && v !== 'false' && v !== 'off';
}
