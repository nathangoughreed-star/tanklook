// SG1 (R303): what the autosave tells the person. One small observable (the header's dot and the notice bar both read it);
// src/shell/autosave.ts writes it. Pure: no DOM, no storage.
import type { SaveProblem } from './files';

export interface NoticeAction { label: string; run: () => void; primary?: boolean }
/** A message that stays until it is dealt with. `problem` notices (the autosave is not in storage) have no dismiss. */
export interface SaveNotice { id: 'full' | 'blocked' | 'held' | 'stale' | 'unreadable' | 'other-tab'; text: string; actions: NoticeAction[]; dismissible: boolean }

let problem: SaveProblem | null = null;
let notice: SaveNotice | null = null;
const subs = new Set<() => void>();

export const saveProblem = () => problem;
export const saveNotice = () => notice;
export function setSaveState(p: { problem?: SaveProblem | null; notice?: SaveNotice | null }) {
  if (p.problem !== undefined) problem = p.problem;
  if (p.notice !== undefined) notice = p.notice;
  subs.forEach(f => f());
}
export function subscribeSave(fn: () => void) { subs.add(fn); return () => { subs.delete(fn); }; }
export const resetSaveState = () => { problem = null; notice = null; subs.clear(); };
