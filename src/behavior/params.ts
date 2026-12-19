// R208 BH-S1: the URL switches of the behavior work. `?bh` turns the new behavior system on for review (later steps), `&places`
// draws the affordance map as coloured dots, `?scene=bh1` opens the review tank. Nothing here changes a visitor's tank.
import behaviorLive from '../data/behaviorLive.json';
export interface BhParams { on: boolean; places: boolean; scene: string }
export function bhParams(search: string = typeof location === 'undefined' ? '' : location.search): BhParams {
  const q = new URLSearchParams(search);
  const scene = q.get('scene') ?? '';
  return { on: q.has('bh') || (scene === 'bh1' && !q.has('bhsp')), places: q.has('places'), scene };
}

/** BH4 flagged pilot (R278): short curvature-pulse turns for danio. OFF by default; `?pulse` in the URL or `window.__pulseTurn = true` before the tank builds turns it on. */
export const pulseOn = (): boolean => (typeof window !== 'undefined' && (window as unknown as { __pulseTurn?: boolean }).__pulseTurn === true) || bhParams().on && typeof location !== 'undefined' && new URLSearchParams(location.search).has('pulse');

/** R322 B-34 flagged: tail-beat rate follows speed in the live sim (scene/beatSpeed.ts). OFF by default; `?beatspeed` in the URL or `window.__beatSpeed = true` turns it on. */
export const beatSpeedOn = (): boolean => typeof window !== 'undefined' && ((window as unknown as { __beatSpeed?: boolean }).__beatSpeed === true || (typeof location !== 'undefined' && new URLSearchParams(location.search).has('beatspeed')));

/** R322 B-35: reversible school patch (personal delays + school / shoal state) in the live sim (scene/shoalPatch.ts). DEFAULT ON in the browser (Nathan 2026-12-06, via C35: 'D1 yes'; he checks it from the dogfood list); off-ramp: `?shoal=0` in the URL or `window.__shoal = false`. Off outside a browser (node tests, scripts), where the sim keeps its old behavior unless a test passes opts.shoal. */
export const shoalOn = (): boolean => { if (typeof window === 'undefined') return false; const w = (window as unknown as { __shoal?: boolean }).__shoal; if (w !== undefined) return w; const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('shoal') : null; return !(q === '0' || q === 'false' || q === 'off'); };
/** LO2 (R327): `?cbend` (default OFF) draws the startle dart's one-step 60 % yaw turn as a body C-bend that straightens (behavior/tailSim.ts). `window.__cbend = true` does the same. Estimated parameters, see tailSim.ts. */
export const cbendOn = (): boolean => typeof window !== 'undefined' && ((window as unknown as { __cbend?: boolean }).__cbend === true || (typeof location !== 'undefined' && new URLSearchParams(location.search).has('cbend')));

/** LO2 (R327): `?gaitdart` (default OFF) lets the kuhli's startle dart last the gait's `startle.dartT` (gait.ts, 4 s for a cruiser) instead of the fixed 5 s undSim has always used. `window.__gaitDart = true` does the same. */
export const gaitDartOn = (): boolean => typeof window !== 'undefined' && ((window as unknown as { __gaitDart?: boolean }).__gaitDart === true || (typeof location !== 'undefined' && new URLSearchParams(location.search).has('gaitdart')));

/** LO2 (R327), RR-LO-1 (gh#8): active-gait tail-beat policy (scene/beatPolicy.ts), a sub-flag of the B-34 experiment. OFF by default. `?beatpolicy` (or `?beatpolicy=active`) turns it on; `&beatb=0.5..1.0` is the frequency exponent, `&beatamp=0.08..0.25` the cruise peak-to-peak tail excursion in body lengths (engineering sensitivity cases, not measured biology). `window.__beatPolicy = { b, aPP }` does the same from the console. */
export const beatPolicyCfg = (): { b: number; aPP: number | null } | null => {
  if (typeof window === 'undefined') return null;
  const w = (window as unknown as { __beatPolicy?: { b?: number; aPP?: number | null } }).__beatPolicy;
  if (w) return { b: w.b ?? 0.75, aPP: w.aPP ?? null };
  if (typeof location === 'undefined') return null;
  const q = new URLSearchParams(location.search), v = q.get('beatpolicy'); if (v === null || v === '0' || v === 'false' || v === 'off') return null;
  const num = (k: string): number | null => { const x = parseFloat(q.get(k) ?? ''); return Number.isFinite(x) ? x : null; };
  return { b: Math.min(1.5, Math.max(0.2, num('beatb') ?? 0.75)), aPP: num('beatamp') === null ? null : Math.min(0.4, Math.max(0.03, num('beatamp')!)) };
};
/** The flags the live swim sim reads (SwimOpts); undefined when all are off, so the default path is untouched. */
export const liveSimFlags = (): { beatSpeed?: boolean; shoal?: boolean; beatPolicy?: { b: number; aPP: number | null } } | undefined => { const bp = beatPolicyCfg(); return beatSpeedOn() || shoalOn() || bp ? { ...(beatSpeedOn() ? { beatSpeed: true } : {}), ...(shoalOn() ? { shoal: true } : {}), ...(bp ? { beatPolicy: bp } : {}) } : undefined; };

/** The new behavior system for the pilot species (S2 onward): on with `?bh` or `?scene=bh1`; `__bhSet(false)` (dev console) flips it for an old-vs-new comparison. */
let override: boolean | null = null;
export const bhActive = (): boolean => override ?? bhParams().on;
/** R322 go-live gate (research/behavior/bh1-first-slice.md S6): a species runs on the new behavior system for every visitor only when its id is in src/data/behaviorLive.json
 *  (empty = nobody; Nathan approves species one at a time). `?bh` / `?scene=bh1` still turns it on for all pilots for review; `__bhSet(false)` forces it off everywhere. */
const LIVE: Record<string, unknown> = (behaviorLive as { live: Record<string, unknown> }).live;
/** R326 per-species review switch: `?bhsp=pandacory,kuhli` puts only those species on the new system in any tank (default OFF; unlike `?bh` it leaves every other species and the rest of the tank alone, so one candidate for the go-live gate can be judged in a normal tank). Parsed once per search string. */
let spKey = '', spSet: ReadonlySet<string> = new Set();
export const bhSpecies = (search: string = typeof location === 'undefined' ? '' : location.search): ReadonlySet<string> => {
  if (search !== spKey) { spKey = search; spSet = new Set((new URLSearchParams(search).get('bhsp') ?? '').split(',').map(t => t.trim()).filter(Boolean)); }
  return spSet;
};
const bhspGiven = (): boolean => typeof location !== 'undefined' && new URLSearchParams(location.search).has('bhsp');
/** A `?bhsp` list replaces the live list, so `?bhsp=none` is the off switch for live species (R409, Nathan 2026-12-17: "the flag stays as an off switch"). */
export const bhOnFor = (kind: string | undefined): boolean => override ?? (bhParams().on || (!!kind && (bhspGiven() ? bhSpecies().has(kind) : Object.prototype.hasOwnProperty.call(LIVE, kind))));
export const setBhActive = (on: boolean | null) => { override = on; };
if (typeof window !== 'undefined') (window as unknown as { __bhSet?: (on: boolean | null) => void }).__bhSet = setBhActive;

/** R326 leaf drape (S2c, first part): `?bhleaf` (or `__bhLeaf(true)` in the dev console) lets kuhli lie along a broad leaf as along a root. OFF by default; the weight is an estimated parameter until RR-BV-3 is answered. */
let leafOverride: boolean | null = null;
export const leafOn = (): boolean => leafOverride ?? (typeof location !== 'undefined' && new URLSearchParams(location.search).has('bhleaf'));
export const setLeafOn = (on: boolean | null) => { leafOverride = on; };
if (typeof window !== 'undefined') (window as unknown as { __bhLeaf?: (on: boolean | null) => void }).__bhLeaf = setLeafOn;

/** R251-2 rest offset learning (tailSim settle): `?bhrest` (or `__bhRest(true)`) stops resting hoverers buzzing against hardscape. OFF by default: it moves default trajectories (golden hashes, turn-back bound), so it ships as a flag. */
let restOverride: boolean | null = null;
export const restOffOn = (): boolean => restOverride ?? (typeof location !== 'undefined' && new URLSearchParams(location.search).has('bhrest'));
export const setRestOffOn = (on: boolean | null) => { restOverride = on; };
if (typeof window !== 'undefined') (window as unknown as { __bhRest?: (on: boolean | null) => void }).__bhRest = setRestOffOn;

/** R326 height levels (L4-R5, `levels.ts`): `?levels` (or `__bhLevels(true)`) puts the common schoolers into their own part of the water column. OFF by default. */
let levelsOverride: boolean | null = null;
export const levelsOn = (): boolean => levelsOverride ?? (typeof location !== 'undefined' && new URLSearchParams(location.search).has('levels'));
export const setLevelsOn = (on: boolean | null) => { levelsOverride = on; };
if (typeof window !== 'undefined') (window as unknown as { __bhLevels?: (on: boolean | null) => void }).__bhLevels = setLevelsOn;

/** Debug: `?hide=2,3` hides those layers (children of each fish's body group, numbered as in the console listing) on every fish, so a ghost can be traced to its layer by changing the URL only. */
export const hiddenLayers = (search: string = typeof location === 'undefined' ? '' : location.search): number[] =>
  (new URLSearchParams(search).get('hide') ?? '').split(',').map(t => t.trim()).filter(t => /^\d+$/.test(t)).map(Number);

/** R326 L4-R7 (`stress.ts`): `?stress` (or `__bhStress(true)`) lets the stocking verdict show in behavior (overcrowded tanks hide more, display less, school tighter). OFF by default. `__bhStressLevel(k)` forces a 0..1 level (strips, tests). */
let stressOverride: boolean | null = null, stressForced: number | null = null;
export const stressOn = (): boolean => stressOverride ?? (typeof location !== 'undefined' && new URLSearchParams(location.search).has('stress'));
export const stressForcedLevel = (): number | null => stressForced ?? urlStressLevel();
/** `?stress=0.8` forces the level from the URL (strips); a bare `?stress` reads the real verdict. */
const urlStressLevel = (): number | null => { if (typeof location === 'undefined') return null; const v = new URLSearchParams(location.search).get('stress'); const n = v === null || v === '' ? NaN : Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : null; };
export const setStressOn = (on: boolean | null) => { stressOverride = on; };
export const setStressLevel = (k: number | null) => { stressForced = k; };
if (typeof window !== 'undefined') { const W = window as unknown as { __bhStress?: (on: boolean | null) => void; __bhStressLevel?: (k: number | null) => void }; W.__bhStress = setStressOn; W.__bhStressLevel = setStressLevel; }

/** R326 RR-BV-1 (gh#6): independent stochastic air-trip timing for the cory (`mind.ts` `airReset`): `?bhair` (or `__bhAir(true)`) draws each air cycle's interval as a 20 % refractory plus an exponential remainder (same mean) instead of the steady drive fill; `?bhair=<n>` also sets the rate to n trips per hour (the answer's 1/5/10 sweep). OFF by default; the rate is an estimated parameter, not measured (research/bio/pandacory-timing.md). */
let airOverride: boolean | null = null, airRateForced: number | null = null;
export const airOn = (): boolean => airOverride ?? (typeof location !== 'undefined' && new URLSearchParams(location.search).has('bhair'));
export const airRate = (): number | null => airRateForced ?? ((): number | null => { if (typeof location === 'undefined') return null; const v = new URLSearchParams(location.search).get('bhair'); const n = v === null || v === '' ? NaN : Number(v); return Number.isFinite(n) && n > 0 ? Math.min(60, n) : null; })();
export const setAirOn = (on: boolean | null, perHour: number | null = null) => { airOverride = on; airRateForced = perHour; };
if (typeof window !== 'undefined') (window as unknown as { __bhAir?: (on: boolean | null, perHour?: number | null) => void }).__bhAir = (on, perHour = null) => setAirOn(on, perHour);
/** R145 (2026-12-18): `?bhgulp` (or `__bhGulp(true)`) turns on the air-gulp trips still waiting for Nathan's look: the clingers' surface trip
 *  (render/clingGulp.ts: pleco, bristlenose, oto) and the GULP rows marked `trial` (paradise fish). OFF by default; the corys, gouramis, betta,
 *  kuhli, clown knife and bichir already gulp for every visitor (R145 first round, merged 11-30). */
let gulpOverride: boolean | null = null;
export const gulpOn = (): boolean => gulpOverride ?? (typeof window !== 'undefined' && (window as unknown as { __bhGulp?: boolean }).__bhGulp === true || (typeof location !== 'undefined' && new URLSearchParams(location.search).has('bhgulp')));
export const setGulpOn = (on: boolean | null) => { gulpOverride = on; };
