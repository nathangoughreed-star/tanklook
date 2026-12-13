// QA34 (Nathan 2026-12-12, R360): "not having a filter or heater or plants or whatever should never be a problem. If you add a fish that needs something,
// you simply get a warning message that then stays in the alert mailbox." The one list of MISSING-THING needs (equipment, lid, cover): not an
// incompatibility between animals and not "the tank is too small", but "the animals want X and the tank has none yet".
//  - The picker (ui/pickerStrict.ts, default ON since QA34) ignores these lines when it judges whether an animal fits.
//  - `?needwarn` (default ON since QA35; `window.__needWarn` overrides the URL) turns them into a persistent Notes warning group and never a red Problem.
// The app's persistent alert surface is the Notes drawer (the "Notes N" pill; shell/logic/checks.ts notesView): derived from the live tank, so a warning
// stays until the need is met or the animal is removed, across reloads and undo.
import { openTopProblem } from '../data/lidNeed';
import { lifeSupportOf } from './lifeSupport';
import { coverAdvice } from './territory';
import type { TankSetup } from './types';

type W = { __needWarn?: boolean };
/** `?needwarn` (default ON since QA35, Nathan 12-12 "yes this is the intended behavior"). `?needwarn=0 / off / false` or window.__needWarn=false is off for a visit. */
export function needWarnOn(search: string = typeof location === 'undefined' ? '' : location.search): boolean {
  if (typeof window !== 'undefined') { const o = (window as unknown as W).__needWarn; if (o !== undefined) return o; }
  const v = new URLSearchParams(search).get('needwarn');
  return v === null || (v !== '0' && v !== 'false' && v !== 'off');
}

export type NeedKind = 'heater' | 'filter' | 'lid' | 'cover';
export interface MissingNeed { kind: NeedKind; /** the line as the stocking summary words it (the same text, so the picker and the Notes group match it) */ text: string }

/** What the stocked animals need that the tank has not got: a heater or filter not chosen (scene/lifeSupport.ts), an open top for an animal that needs a lid (data/lidNeed.ts),
 *  plants or a cave the animals want for cover (scene/territory.ts). Texts equal the stocking summary's lines. Empty for a tank with no animals. */
export function missingNeedsOf(S: TankSetup, us = true): MissingNeed[] {
  const out: MissingNeed[] = lifeSupportOf(S, us).map(m => ({ kind: m.kind, text: m.text }));
  const lid = openTopProblem(S); if (lid) out.push({ kind: 'lid', text: lid.text });
  for (const t of coverAdvice(S)) out.push({ kind: 'cover', text: t.replace(/\.$/, '') });
  return out;
}
