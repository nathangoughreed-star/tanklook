// R208 BH-S1: the URL switches of the behavior work. `?bh` turns the new behavior system on for review (later steps), `&places`
// draws the affordance map as coloured dots, `?scene=bh1` opens the review tank. Nothing here changes a visitor's tank.
export interface BhParams { on: boolean; places: boolean; scene: string }
export function bhParams(search: string = typeof location === 'undefined' ? '' : location.search): BhParams {
  const q = new URLSearchParams(search);
  const scene = q.get('scene') ?? '';
  return { on: q.has('bh') || scene === 'bh1', places: q.has('places'), scene };
}

/** The new behavior system for the pilot species (S2 onward): on with `?bh` or `?scene=bh1`; `__bhSet(false)` (dev console) flips it for an old-vs-new comparison. */
let override: boolean | null = null;
export const bhActive = (): boolean => override ?? bhParams().on;
export const setBhActive = (on: boolean | null) => { override = on; };
if (typeof window !== 'undefined') (window as unknown as { __bhSet?: (on: boolean | null) => void }).__bhSet = setBhActive;

/** Debug: `?hide=2,3` hides those layers (children of each fish's body group, numbered as in the console listing) on every fish, so a ghost can be traced to its layer by changing the URL only. */
export const hiddenLayers = (search: string = typeof location === 'undefined' ? '' : location.search): number[] =>
  (new URLSearchParams(search).get('hide') ?? '').split(',').map(t => t.trim()).filter(t => /^\d+$/.test(t)).map(Number);
