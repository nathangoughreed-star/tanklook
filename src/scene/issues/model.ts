// QA40 (R373) step 1: the one shared issue model behind the "System Evaluation" screen (research/chatgpt/QA40-system-evaluation-manager-proposal-2026-12-13.md).
// Step 1 only NORMALISES what today's surfaces say: every issue keeps the placements the old surfaces gave it (`legacy`), so a parity test can project the list
// back and prove it equals today's output. Severity here is provisional (read off the old placement); step 2 puts R371 in one table and merges same-need issues.
export type Severity = 'red' | 'yellow' | 'grey';
export type Area = 'animals' | 'plants' | 'equipment' | 'tank' | 'water' | 'care' | 'climate';
export const AREAS: Area[] = ['animals', 'plants', 'equipment', 'tank', 'water', 'care', 'climate'];

/** where an old surface put this issue; `pos` is its index in that surface's own order */
export type Placement =
  | { surface: 'habitat'; cat: string; pos: number; tone: string; text: string }
  | { surface: 'habitat-warning'; pos: number; tone: string; text: string }
  | { surface: 'notes'; group: string; pos: number; id: string; text: string }
  | { surface: 'report'; pos: number; level: string; text: string }
  | { surface: 'support'; pos: number; raw: unknown }
  | { surface: 'need'; pos: number; raw: unknown };

export interface Issue {
  /** stable across edits that do not change the problem; step 1 derives it from the surface id or the text */
  id: string;
  area: Area; topic: string;
  severity: Severity;
  /** step 1: read off the old placement, not yet the R371 table */
  provisional: boolean;
  message: string;
  /** step 2: everyone this one issue concerns (species names), unioned when same-need issues merge */
  who?: string[];
  legacy: Placement[];
}

export interface CatMeta { label: string; word: string; tone: string }
export interface Evaluation {
  issues: Issue[];
  byArea: Record<Area, Issue[]>;
  counts: { red: number; yellow: number; grey: number; perArea: Record<Area, { red: number; yellow: number; grey: number }> };
  /** old surfaces' non-list parts, copied verbatim so a projection is complete */
  meta: { cats: CatMeta[]; notes: { count: number; tone: string; info: string; groupOrder: string[] }; habitatPill: { tone: string; word: string } };
}
