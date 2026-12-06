// UI2 shell: the ONE event for "open that section (and a group inside it)". Limit lines, the Cost drawer and Equipment all call this.
import { askOpen, type SectionId } from './logic/sections';

export const OPEN_EVENT = 'ui2:open';
/** The tank picker event (App listens): open Tank at its list (the landing's doors; B-14's "Tanks that fit"). */
export const PICKER_EVENT = 'ui2:tankpicker';
export function openSection(section: SectionId, group?: string): void {
  askOpen(section, group);
  dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { section, group } }));
}
