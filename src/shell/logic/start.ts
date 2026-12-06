// SS1 (2026-11-16): the new UI's Start sheet. Pure rules: when it shows by itself, and which doors it offers. No DOM.
import { habitatChoices, kindOfDirection } from '../../ui/startScreenLogic';
import type { SetupKind } from '../../scene/pickerKind';

export const WELCOME_KEY = 'tanklook.ui2.welcomed';
type St = Pick<Storage, 'getItem' | 'setItem'> | undefined;
const store = (st?: St): St => { try { return st ?? localStorage; } catch { return undefined; } };

/** By itself the sheet shows once: a first visit (nothing autosaved, no unreadable save) that has not seen it. New in the header menu shows it again. */
export function shouldWelcome(restored: unknown, error?: string, st?: St): boolean {
  if (error) return false;
  if (restored) return nearEmpty(restored as Parameters<typeof nearEmpty>[0]);   // EV1 (R222): a saved scene with one fish and no scape is the bare box again: show the doors
  try { return store(st)?.getItem(WELCOME_KEY) !== '1'; } catch { return true; }
}
/** EV1: a saved scene that is still the bare box (at most one animal over all its tanks, no rock, wood, cave or plant).
 *  B-26 (2026-12-05): a catalogue tank the visitor deliberately picked counts as work, so a real minimal tank (a 5 gal betta setup) does not bring the doors back on every reload.
 *  Equipment alone does not count (EV1's case: a heater and one angelfish in the default box is still the bare box). */
export function nearEmpty(scene: { tanks?: { fish?: unknown[]; items?: unknown[]; product?: unknown }[] }): boolean {
  const t = scene.tanks;
  if (!t?.length) return false;   // not a scene we can read: leave it be
  return t.reduce((n, k) => n + (k.fish?.length ?? 0), 0) <= 1 && t.every(k => (k.items?.length ?? 0) === 0 && !k.product);
}
export function markWelcomed(st?: St): void { try { store(st)?.setItem(WELCOME_KEY, '1'); } catch { /* private mode: it may show again */ } }

export type DoorId = 'blank' | 'examples' | 'deals' | 'animal' | 'open';
export interface Door { id: DoorId; label: string; hint: string }
/** The doors; Open saved only when this browser has saved tanks. */
export function doorsFor(savedCount: number): Door[] {
  const d: Door[] = [
    { id: 'blank', label: 'Blank tank', hint: 'Pick fresh or salt water, then build it your way' },
    { id: 'examples', label: 'Example tanks', hint: 'Finished tanks to look at or start from' },
    { id: 'deals', label: 'Bundles and sales', hint: 'Kits and discounts' },
    { id: 'animal', label: 'From an animal I want', hint: 'Name a fish or critter and get a tank that suits it' },
  ];
  if (savedCount > 0) d.push({ id: 'open', label: 'Open a saved tank', hint: `${savedCount} saved in this browser` });
  return d;
}
/** The water choices on the Blank door (aquarium scope only, from the old start screen's rules). */
export const blankKinds = (): { kind: SetupKind; label: string; tip: string }[] => habitatChoices().map(c => ({ kind: kindOfDirection(c.id), label: c.label.replace(' aquarium', ''), tip: c.tip }));

/** FD unit 2 (R162): a first visit shows a stocked example behind the sheet. While nothing has been changed in it, the Build my own and I already have a
 *  tank doors start from an empty tank without asking "Replace your project?". boot.tsx sets it; the first edit clears it. */
export const landing = { untouched: false, welcome: false };   // welcome (EV1): the doors are showing, so no panel is open behind them
/** B-8 (2026-12-05): what a store emit does to the landing flag. A scene edit makes the tank the visitor's (boot.tsx also does this); so does an undo or redo
 *  (`load` by 'history'): the tank it brings back is theirs, not the example, share or animal start that set `untouched`, so no result card is drawn over it and
 *  See another / New ask before replacing it. A `load` by 'replace' (an example, a share, New) is what sets the flag again, so it is left alone. */
export function landingOnEmit(kind: string, loadedBy: 'replace' | 'history'): void {
  if (kind === 'scene' || (kind === 'load' && loadedBy === 'history')) landing.untouched = false;
}
/** EV1: a door has put the visitor in a tank; App folds any open panel so the tank fills the view. */
export const LANDED_EVENT = 'ui2:landed';
/** The example behind a first visit's sheet: a house example with only approved fish, priced and checked. */
export const LANDING_EXAMPLE = 'planted';
