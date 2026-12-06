// LO1 / R327 objective 2: a travel-coupled turn rule for the old (live school) sim, behind a flag, default OFF.
// Problem (research/behavior/loco-findings.md part 2): burst-and-coast fish in MOVE mode turn at the FULL rate (`way` = 1 in swimSim.ts) even while gliding at 0.01-0.03 BL/s, so they spin on the spot
// (turn episodes 1.7-3 s at 150-175 deg/s with essentially no travel; no real routine turn looks like that).
// Rule when on (`?pivot` in the URL, or `window.__pivot = true` before the tank builds): away from obstacles (K < 0.3, not overridden) the allowed turn rate scales with the way the fish has,
//   way = clamp(PIVOT_FLOOR + (1 - PIVOT_FLOOR) x speed / (PIVOT_FULL_BL x length), PIVOT_FLOOR, 1)
// i.e. a fish nearly still can only scull round slowly (floor), the full tuned rate needs PIVOT_FULL_BL body lengths a second. Near something the old fast turn-away is unchanged (collision legality).
// ESTIMATED PARAMETERS, placeholders until RR-LO-3 (research/programs/requests/RR-LO-3.md) is answered:
//   PIVOT_FLOOR 0.3   = about 20-30 deg/s for a 40-60 mm schooler (rotation.md rule 2: pivot by pectoral sculling is order of 30-60 deg/s, "slow");
//   PIVOT_FULL_BL 0.6 = the speed the old code already uses for the non-burst fish (swimSim.ts `0.75 * spd / (L * 0.6)`); a minimum turning radius of 0.4-0.5 BL (tuna) is NOT yet used.
export const PIVOT_FLOOR = 0.3, PIVOT_FULL_BL = 0.6;
let override: boolean | null = null;
export const setPivot = (on: boolean | null) => { override = on; };
export const pivotOn = (): boolean => override ?? ((typeof window !== 'undefined' && (window as unknown as { __pivot?: boolean }).__pivot === true) || (typeof location !== 'undefined' && new URLSearchParams(location.search).has('pivot')));
if (typeof window !== 'undefined') (window as unknown as { __pivotSet?: (on: boolean | null) => void }).__pivotSet = setPivot;

/** The turn-rate fraction a free (burst-and-coast) fish has at this speed (mm/s) and length (mm). */
export const pivotWay = (speed: number, len: number): number => Math.min(1, Math.max(PIVOT_FLOOR, PIVOT_FLOOR + (1 - PIVOT_FLOOR) * speed / (PIVOT_FULL_BL * len)));
