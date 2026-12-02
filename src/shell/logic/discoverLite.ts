// The light half of logic/discover.ts (lane SZ1, 2026-12-02: first-tank size budget): the "Ideas for ..." scope and the door's pick list.
// App, the animals section and the section headers read only these, and importing them from discover.ts pulled the whole Discover engine
// (candidates, pairGen, breadth, reeval) into the cold-load chunk. discover.ts re-exports it all.
import type { Tab } from '../../scene/scope';
import { getSpecies } from '../../data/species';
import { startPick, bump, type Pk } from '../../ui/stockPlanLogic';
import type { SectionId } from './sections';

/** The section whose header carries an "Ideas for ..." button, and the engine tabs that button scopes Discover to. Equipment has no tab in the engine (plan decision 2): no button. */
export const SCOPE: Partial<Record<SectionId, { label: string; tabs: Tab[] }>> = {
  tank: { label: 'Tank', tabs: ['tank'] },
  scape: { label: 'Hardscape', tabs: ['hardscape', 'substrate'] },
  plants: { label: 'Plants', tabs: ['plants'] },
  animals: { label: 'Animals', tabs: ['animals'] },
};
export const ideasLabel = (s: SectionId | null): string | undefined => s && SCOPE[s] ? `Ideas for ${SCOPE[s]!.label}` : undefined;
export const scopeOf = (s: SectionId | null): Tab[] | undefined => s ? SCOPE[s]?.tabs : undefined;

/** The pick list of the door: one row per species, the species' own starting count (sexed groups in their ratio). */
export function addPick(picks: Pk[], id: string, albino = false): Pk[] { return picks.some(p => p.id === id) || !getSpecies(id) ? picks : [...picks, { ...startPick(id), ...(albino && getSpecies(id)?.albino ? { albino: true as const } : {}) }]; }
export const removePick = (picks: Pk[], id: string): Pk[] => picks.filter(p => p.id !== id);
export const bumpPick = (picks: Pk[], id: string, d: number): Pk[] => picks.map(p => p.id === id ? bump(p, 'n', d) : p);
