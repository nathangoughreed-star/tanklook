// AI1 (2026-12-03): the assistant's command boundary, step A. Pure types + a strict parser; no store, no DOM, no network.
// A model (or a fixture) proposes a CommandBatch; nothing here trusts it: parseBatch checks shape and bounds, execute.ts checks every id
// against the real catalogs and the real design. See research/assistant/discovery.md.
export const SCHEMA_VERSION = 1;
export const MAX_ACTIONS = 8;

/** Menus the assistant may open: the shell's SectionId destinations that exist today, and (tank only) the groups of that section. */
export const MENU_SECTIONS = ['tank', 'scape', 'plants', 'animals', 'equipment', 'preferences', 'constraints'] as const;
export type MenuSection = typeof MENU_SECTIONS[number];
export const TANK_GROUPS = ['model', 'sits', 'lid', 'bg', 'water'] as const;

/** Freshwater styles the assistant may ask for (LAYOUT_IDS, src/scene/validate.ts). */
export const GEN_STYLES = ['planted', 'dutch', 'nature', 'jungle', 'iwagumi', 'driftwood', 'stones', 'blackwater'] as const;
export type GenStyle = typeof GEN_STYLES[number];

export type Action =
  /** presetId = a TankModel id from src/data/tanks.json (e.g. "g40b"). confirm = the person agreed to the refit of a design that already has animals or pieces. */
  | { type: 'set_tank_preset'; presetId: string; confirm?: boolean }
  /** standId = a StandProduct id (src/data/gear/stands.json), or "none" for the floor. */
  | { type: 'set_stand'; standId: string }
  /** Redraw the starter set in a freshwater style (plants, hardscape) with the existing generator; the person's own animals stay. scope 'plants' keeps the hardscape. confirm as above. */
  | { type: 'generate_aquarium'; style: GenStyle; scope?: 'all' | 'plants'; confirm?: boolean }
  | { type: 'open_menu'; section: MenuSection; group?: string };
export interface CommandBatch { schemaVersion: 1; expectedRevision: number; requestId?: string; actions: Action[] }

export type Parsed = { ok: true; batch: CommandBatch } | { ok: false; error: string };
const ID = /^[A-Za-z0-9_.-]{1,64}$/;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const only = (o: Record<string, unknown>, keys: string[]) => Object.keys(o).every(k => keys.includes(k));

/** Validate untrusted input (parsed JSON). Unknown keys, unknown action types, oversize lists and malformed ids are all refused. */
export function parseBatch(input: unknown): Parsed {
  if (!isObj(input)) return { ok: false, error: 'batch must be an object' };
  if (!only(input, ['schemaVersion', 'expectedRevision', 'requestId', 'actions'])) return { ok: false, error: 'unknown batch field' };
  if (input.schemaVersion !== SCHEMA_VERSION) return { ok: false, error: `unsupported schemaVersion (this build reads ${SCHEMA_VERSION})` };
  const rev = input.expectedRevision;
  if (typeof rev !== 'number' || !Number.isInteger(rev) || rev < 0) return { ok: false, error: 'expectedRevision must be a non-negative integer' };
  if (input.requestId !== undefined && (typeof input.requestId !== 'string' || !ID.test(input.requestId))) return { ok: false, error: 'bad requestId' };
  const list = input.actions;
  if (!Array.isArray(list) || !list.length) return { ok: false, error: 'actions must be a non-empty list' };
  if (list.length > MAX_ACTIONS) return { ok: false, error: `at most ${MAX_ACTIONS} actions per batch` };
  const actions: Action[] = [];
  for (const [i, a] of list.entries()) {
    const at = `action ${i + 1}`;
    if (!isObj(a)) return { ok: false, error: `${at}: must be an object` };
    switch (a.type) {
      case 'set_tank_preset':
        if (!only(a, ['type', 'presetId', 'confirm'])) return { ok: false, error: `${at}: unknown field` };
        if (typeof a.presetId !== 'string' || !ID.test(a.presetId)) return { ok: false, error: `${at}: bad presetId` };
        if (a.confirm !== undefined && typeof a.confirm !== 'boolean') return { ok: false, error: `${at}: confirm must be true or false` };
        actions.push({ type: 'set_tank_preset', presetId: a.presetId, ...(a.confirm !== undefined ? { confirm: a.confirm } : {}) }); break;
      case 'set_stand':
        if (!only(a, ['type', 'standId'])) return { ok: false, error: `${at}: unknown field` };
        if (typeof a.standId !== 'string' || !ID.test(a.standId)) return { ok: false, error: `${at}: bad standId` };
        actions.push({ type: 'set_stand', standId: a.standId }); break;
      case 'generate_aquarium':
        if (!only(a, ['type', 'style', 'scope', 'confirm'])) return { ok: false, error: `${at}: unknown field` };
        if (!(GEN_STYLES as readonly unknown[]).includes(a.style)) return { ok: false, error: `${at}: style not allowed` };
        if (a.scope !== undefined && a.scope !== 'all' && a.scope !== 'plants') return { ok: false, error: `${at}: bad scope` };
        if (a.confirm !== undefined && typeof a.confirm !== 'boolean') return { ok: false, error: `${at}: confirm must be true or false` };
        actions.push({ type: 'generate_aquarium', style: a.style as GenStyle, ...(a.scope ? { scope: a.scope } : {}), ...(a.confirm !== undefined ? { confirm: a.confirm } : {}) }); break;
      case 'open_menu': {
        if (!only(a, ['type', 'section', 'group'])) return { ok: false, error: `${at}: unknown field` };
        if (!(MENU_SECTIONS as readonly unknown[]).includes(a.section)) return { ok: false, error: `${at}: menu not allowed` };
        const section = a.section as MenuSection;
        if (a.group !== undefined && (section !== 'tank' || !(TANK_GROUPS as readonly unknown[]).includes(a.group))) return { ok: false, error: `${at}: group not allowed` };
        actions.push({ type: 'open_menu', section, ...(a.group !== undefined ? { group: a.group as string } : {}) }); break;
      }
      default: return { ok: false, error: `${at}: unknown action type` };
    }
  }
  return { ok: true, batch: { schemaVersion: 1, expectedRevision: rev, ...(input.requestId ? { requestId: input.requestId as string } : {}), actions } };
}
