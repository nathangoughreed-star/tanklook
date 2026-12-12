// QA7 (R343, DQA-02 O4 / O5), split by QA30 (2026-12-11); QA34 (Nathan 2026-12-12, R360) turned A ON by default.
//  ?fitpick  (A) DEFAULT ON. "Fits this tank" judges a species by the tank and the animals, never by something that is simply missing (a filter, heater, lid or cover not chosen yet is a note on the Habitat card, not a reason to hold an animal back). `?fitpick=0` turns it off for a visit.
//  B and the ?fitgear alias stay OFF by default.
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
/** The explicit setting of one switch: a `window` override, else the URL; undefined when neither names it. `=0 / off / false` is false. */
const explicit = (search: string, name: string, w: keyof W): boolean | undefined => {
  if (typeof window !== 'undefined') { const o = (window as unknown as W)[w]; if (o !== undefined) return o; }
  const v = new URLSearchParams(search).get(name);
  return v === null ? undefined : v !== '0' && v !== 'false' && v !== 'off';
};
/** A: the picker ignores what is simply missing (QA34: ON unless `?fitpick=0` / `window.__fitPick = false`; the old `?fitgear=0` alias also turns it off). */
export function fitPickOn(search: string = loc()): boolean { return explicit(search, 'fitpick', '__fitPick') ?? explicit(search, 'fitgear', '__fitGear') ?? true; }
/** B: does the door start gear on a new tank? `freshwater` is whether the tank is freshwater-only water (not salt, not land, not mixed). */
export function fitStartOn(freshwater: boolean, search: string = loc()): boolean { return fitGearOn(search) || (freshwater && on(search, 'fitstart', '__fitStart')); }
