// The profile on screen, split out of demandPanel.ts (lane SZ1, 2026-12-02: first-tank size budget) so the shell boot reads it
// without pulling the whole demand panel (deals, tier box, make-it-fit) into the cold-load chunk. demandPanel.ts re-exports it.
import { profileSkill } from '../demand/experience';
import { profileOf } from '../demand/limitsHome';
import type { UserProfile } from '../demand';
import { getBrief } from './setupBrief';

/** P5: the profile is the brief's (demand/limitsHome.ts); `loadProfile()` = the setup on screen. P10: experience lives in demand/experience.ts (off = an average keeper, 'Some'). */
export const loadProfile = (): UserProfile => profileOf(getBrief(), profileSkill());
