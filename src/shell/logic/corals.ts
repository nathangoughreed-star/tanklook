// EV3 (R224, 2026-11-30): corals in the Animals picker (saltwater only). No DOM. Every coral is a placed reef piece (LIBRARY kind 'coral', as the Reef example uses them),
// so adding one places the piece (addPiece); the card shows what a reef keeper decides on: how hard it is to keep, how much light it wants, and how high on the rock it goes.
// Light comes from scene/lightneeds NEEDS (the one table); care and placement are keeper-reference estimates (Coral Magazine, Tropic Marin and Live Aquaria keeper guides: mushrooms, zoanthids and
// leathers are the usual first corals; Euphyllia and Montipora are intermediate; branching Acropora is expert). Macroalgae stays under Plants (it is an alga, not an animal).
import { LIBRARY, HIGH_CORAL, variantInScope } from '../../scene/items';
import { NEEDS, isCoralNeed, parRange } from '../../scene/lightneeds';
import { DIFFICULTY_NAME, type Difficulty } from '../../data/plantCare';
import { fmtLen } from '../../scene/physics';
import { isSalt } from '../../scene/stockEdit';
import type { TankSetup, Units } from '../../scene/types';

export const CORAL_CARE: Record<string, Difficulty> = { mushroom: 1, zoanthid: 1, leather: 1, hammer: 2, torch: 2, montipora: 2, montiplate: 2, seafan: 2, acropora: 3, acrofine: 3 };
/** Where on the rock it goes (the scatter rule: branching and plating corals up high, soft corals low). */
export const CORAL_PLACE: Record<string, string> = {
  mushroom: 'Low: on the sand or the lower rock, in dim shade', zoanthid: 'Low to middle: on a rock face', leather: 'Low to middle: on the sand or a rock',
  hammer: 'Middle: on rock or sand, an inch or two clear of its neighbours (it stings)', torch: 'Middle: on rock or sand, an inch or two clear of its neighbours (it stings)',
  montipora: 'High: on top of the rock, near the light', montiplate: 'High: on top of the rock, near the light', acropora: 'High: on top of the rock, in strong light', acrofine: 'High: on top of the rock, in strong light',
  seafan: 'High: on the rock in moving water, open to the flow',
};
const TIER_OF = { soft: 'Soft coral', lps: 'LPS', sps: 'SPS' } as const;

export interface CoralCard { id: string; label: string; hint: string; care: string; /** "Medium: 30-100 PAR" */ light: string; place: string; size: string; high: boolean }
/** The corals this tank offers, narrowed by the search; none outside saltwater. Macroalgae and the (old) anemone item are not corals here. */
export function coralCards(s: TankSetup, q: string, units: Units): CoralCard[] {
  if (!isSalt(s)) return [];
  const needle = q.trim().toLowerCase(), out: CoralCard[] = [];
  for (const [id, v] of Object.entries(LIBRARY)) {
    if (v.kind !== 'coral' || id === 'macroalgae' || !variantInScope(id)) continue;
    if (needle && !`${v.label} ${v.hint} coral`.toLowerCase().includes(needle)) continue;
    const n = NEEDS[id], cn = n && isCoralNeed(n) ? n : undefined, [lo, hi] = cn ? parRange(cn) : [0, 0], tier = cn ? TIER_OF[cn.band as keyof typeof TIER_OF] ?? '' : '';
    out.push({ id, label: v.label, hint: v.hint, care: CORAL_CARE[id] ? DIFFICULTY_NAME[CORAL_CARE[id]] : '', light: cn ? `${tier ? tier + ': ' : ''}${lo}-${hi} PAR` : '', place: CORAL_PLACE[id] ?? '', size: `to ${fmtLen(v.size, units)} wide`, high: HIGH_CORAL.has(id) });
  }
  return out.sort((a, b) => (a.care === b.care ? 0 : (a.care || 'z') < (b.care || 'z') ? -1 : 1) || a.label.localeCompare(b.label));
}
/** The coral pieces already in the tank, as rows (variant label, how many). */
export function coralsInTank(s: TankSetup): { id: number; label: string }[] { return s.items.filter(i => i.kind === 'coral' && i.variant !== 'macroalgae' && i.variant !== 'anemone').map(i => ({ id: i.id, label: LIBRARY[i.variant]?.label ?? i.variant })); }
