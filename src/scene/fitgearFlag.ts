// QA7 (R343, DQA-02 O4 / O5), split by QA30 (2026-12-11). All default OFF.
//  ?fitpick  (A) "Fits this tank" judges a species by the tank and the animals, never by gear that is simply not chosen yet (an unchosen filter or heater is the Habitat card's "Not chosen yet" line).
//  ?fitstart (B) the animal door starts a FRESHWATER tank with the lid, filter and heater its animals need. Marine, land and mixed tanks get nothing from ?fitstart (marine is on hold).
//  ?fitgear  the old flag, kept as an alias: both A and B, and B on every kind of tank (today's behaviour), so existing links keep working.
// `window.__fitGear` (alias), `__fitPick`, `__fitStart` override the URL (tests, the preview harness).
type W = { __fitGear?: boolean; __fitPick?: boolean; __fitStart?: boolean };
const on = (search: string, name: string, w: keyof W): boolean => {
  if (typeof window !== 'undefined') { const o = (window as unknown as W)[w]; if (o !== undefined) return o; }
  const v = new URLSearchParams(search).get(name);
  return v !== null && v !== '0' && v !== 'false' && v !== 'off';
};
const loc = () => typeof location === 'undefined' ? '' : location.search;
/** The ?fitgear alias (both parts, every tank kind). */
export function fitGearOn(search: string = loc()): boolean { return on(search, 'fitgear', '__fitGear'); }
/** A: the picker ignores gear that is not chosen yet. */
export function fitPickOn(search: string = loc()): boolean { return fitGearOn(search) || on(search, 'fitpick', '__fitPick'); }
/** B: does the door start gear on a new tank? `freshwater` is whether the tank is freshwater-only water (not salt, not land, not mixed). */
export function fitStartOn(freshwater: boolean, search: string = loc()): boolean { return fitGearOn(search) || (freshwater && on(search, 'fitstart', '__fitStart')); }
