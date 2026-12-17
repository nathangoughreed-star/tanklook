// R413: an animal of a species whose sex the app does not show (data/dimorphism.ts showsSex) still gets a sex when it is added, chosen
// at random but fixed by the species and the animal's id (so a share link and a reopened tank agree), and stored the way a chosen sex is
// stored today (`gender`, and `sex` 'f' where the species has a female record). Nothing reads it: one look, one size, no ratio.
import { SEX_HIDDEN } from '../data/care';
import { randomSexOf } from '../data/dimorphism';
import type { Species } from '../data/species';
import type { Fish } from './types';

/** Give `f` its random sex if its species hides sex and no sex is recorded yet (a stored sex is never changed). */
export function giveRandomSex(f: Fish, sp: Species | undefined): void {
  if (!sp || !(sp.sexHidden || SEX_HIDDEN.has(sp.id)) || f.gender || f.sex) return;
  const g = randomSexOf(sp.id, f.id);
  f.gender = g;
  if (g === 'f' && sp.sexHidden) f.sex = 'f';
}
