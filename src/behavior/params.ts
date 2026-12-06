// R208 BH-S1: the URL switches of the behavior work. `?bh` turns the new behavior system on for review (later steps), `&places`
// draws the affordance map as coloured dots, `?scene=bh1` opens the review tank. Nothing here changes a visitor's tank.
export interface BhParams { on: boolean; places: boolean; scene: string }
export function bhParams(search: string = typeof location === 'undefined' ? '' : location.search): BhParams {
  const q = new URLSearchParams(search);
  const scene = q.get('scene') ?? '';
  return { on: q.has('bh') || scene === 'bh1', places: q.has('places'), scene };
}

/** BH4 flagged pilot (R278): short curvature-pulse turns for danio. OFF by default; `?pulse` in the URL or `window.__pulseTurn = true` before the tank builds turns it on. */
export const pulseOn = (): boolean => (typeof window !== 'undefined' && (window as unknown as { __pulseTurn?: boolean }).__pulseTurn === true) || bhParams().on && typeof location !== 'undefined' && new URLSearchParams(location.search).has('pulse');

/** R322 B-34 flagged: tail-beat rate follows speed in the live sim (scene/beatSpeed.ts). OFF by default; `?beatspeed` in the URL or `window.__beatSpeed = true` turns it on. */
export const beatSpeedOn = (): boolean => typeof window !== 'undefined' && ((window as unknown as { __beatSpeed?: boolean }).__beatSpeed === true || (typeof location !== 'undefined' && new URLSearchParams(location.search).has('beatspeed')));

/** R322 B-35 flagged: reversible school patch (personal delays + school / shoal state) in the live sim (scene/shoalPatch.ts). OFF by default; `?shoal` in the URL or `window.__shoal = true` turns it on. */
export const shoalOn = (): boolean => typeof window !== 'undefined' && ((window as unknown as { __shoal?: boolean }).__shoal === true || (typeof location !== 'undefined' && new URLSearchParams(location.search).has('shoal')));
/** The flags the live swim sim reads (SwimOpts); undefined when all are off, so the default path is untouched. */
export const liveSimFlags = (): { beatSpeed?: boolean; shoal?: boolean } | undefined => (beatSpeedOn() || shoalOn() ? { ...(beatSpeedOn() ? { beatSpeed: true } : {}), ...(shoalOn() ? { shoal: true } : {}) } : undefined);

/** The new behavior system for the pilot species (S2 onward): on with `?bh` or `?scene=bh1`; `__bhSet(false)` (dev console) flips it for an old-vs-new comparison. */
let override: boolean | null = null;
export const bhActive = (): boolean => override ?? bhParams().on;
export const setBhActive = (on: boolean | null) => { override = on; };
if (typeof window !== 'undefined') (window as unknown as { __bhSet?: (on: boolean | null) => void }).__bhSet = setBhActive;

/** Debug: `?hide=2,3` hides those layers (children of each fish's body group, numbered as in the console listing) on every fish, so a ghost can be traced to its layer by changing the URL only. */
export const hiddenLayers = (search: string = typeof location === 'undefined' ? '' : location.search): number[] =>
  (new URLSearchParams(search).get('hide') ?? '').split(',').map(t => t.trim()).filter(t => /^\d+$/.test(t)).map(Number);
