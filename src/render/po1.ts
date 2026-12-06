// R300 / PO1: the one experiment the owner picked (Nathan 2026-12-05, "gov20 only"). `?po1=gov20` lowers the motion-time governor's
// frame budget from 26 ms to 20 ms (the existing governor, Viewer.govBudget; no second governor): the camera drops resolution earlier
// while moving, the rest frame stays sharp. OFF unless named in the page address; nothing else about rendering changes, nothing is saved.
// Other PO1 variants (grain8, cad, gov16, unicache, shadows) are deliberately NOT here; they stay on branch exp/po1-r300.
export const GOV_DEFAULT_MS = 26;
export const GOV_PO1_MS = 20;
/** The governor budget for a page address search string: 20 only for exactly `po1=...gov20...`, else the default 26. */
export function govBudgetFor(search: string | null | undefined): number {
  const v = new URLSearchParams(search ?? '').get('po1');
  return v && v.split(',').some(s => s.trim().toLowerCase() === 'gov20') ? GOV_PO1_MS : GOV_DEFAULT_MS;
}
const fromPage = () => { try { return globalThis.location?.search ?? ''; } catch { return ''; } };
export const PO1_GOV_MS = govBudgetFor(fromPage());
/** True for exactly `po1=...fishu...` in a page address search string (PX1 option A, per-fish uniform dedupe in swim.ts; default off). */
export function fishuFor(search: string | null | undefined): boolean {
  const v = new URLSearchParams(search ?? '').get('po1');
  return !!v && v.split(',').some(s => s.trim().toLowerCase() === 'fishu');
}
export const PO1_FISHU = fishuFor(fromPage());
