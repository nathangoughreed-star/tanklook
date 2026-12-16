// AI1: executes a parsed CommandBatch against the REAL engine. Reuses, never re-implements:
//   chooseCommercial (shell/logic/tank.ts)  tank preset: size, glass, rim, lid, kit, stand rules, animals / pieces refit
//   setStandProduct / putOnFloor (scene/placement.ts)  the stand
//   standsFor / standProduct (data/stands.ts)  which stands exist and fit this tank and its filled weight
//   checkProposal / applyProposal (scene/proposal.ts)  Discovery lock check, revision check, ONE undo step (invariants 4, 12)
// Everything is validated on a draft first; the store is touched once, or not at all.
import { getTankModel } from '../data/tanks';
import { standProduct, standsFor } from '../data/stands';
import { chooseCommercial, filledLb } from '../shell/logic/tank';
import { putOnFloor, setStandProduct } from '../scene/placement';
import { applyProposal, checkProposal, deltaBetween, type Proposal } from '../scene/proposal';
import { kitViolations } from '../scene/locks';
import { keepTreeOn } from '../scene/keepFlag';
import { refusalWords } from '../shell/logic/keepFix';
import { regenerateKeepingLocks } from '../ui/projectStart';
import { DEFAULT_DENS } from '../scene/items';
import { volume } from '../scene/physics';
import { TABS } from '../scene/scope';
import { parseBatch, type Action } from './commands';
import type { Store } from '../scene/store';
import type { TankSetup } from '../scene/types';
import type { DockOpt } from '../ui/tankDockLogic';

export type ActionStatus = 'applied' | 'rejected' | 'skipped';
export interface ActionResult { type: Action['type']; status: ActionStatus; /** machine reason when not applied */ reason?: string; /** plain sentence, built from what the engine did */ detail: string }
export interface CommandResult {
  /** true only when every action took effect */
  ok: boolean;
  status: 'applied' | 'rejected' | 'duplicate' | 'invalid';
  reason?: string;
  revisionBefore: number; revisionAfter: number;
  /** undo steps the batch added (0 or 1) */
  undoSteps: number;
  actions: ActionResult[];
  /** read back from the store after the edit, not echoed from the request */
  observed?: { presetId?: string; standId?: string; standShown: boolean };
}
export type OpenMenu = (section: string, group?: string) => void;

const seen = new WeakMap<Store, Set<string>>();

/** Run untrusted input. Never throws; a rejected batch leaves the store (design, history, revision) exactly as it was. */
export function runCommands(store: Store, input: unknown, openMenu?: OpenMenu): CommandResult {
  const p = parseBatch(input);
  const none = { revisionBefore: store.rev, revisionAfter: store.rev, undoSteps: 0 };
  if (!p.ok) return { ok: false, status: 'invalid', reason: 'schema', ...none, actions: [{ type: 'open_menu', status: 'rejected', reason: 'schema', detail: p.error }] };
  const b = p.batch, rid = b.requestId;
  if (rid && seen.get(store)?.has(rid)) return { ok: false, status: 'duplicate', reason: 'duplicate_request', ...none, actions: [] };
  const rej = (reason: string, i: number, detail: string): CommandResult => ({
    ok: false, status: 'rejected', reason, ...none,
    actions: b.actions.map((a, k) => k === i ? { type: a.type, status: 'rejected' as const, reason, detail } : { type: a.type, status: 'skipped' as const, reason: 'batch_rejected', detail: 'Not run: the batch was refused, so nothing was changed.' }),
  });
  const firstEdit = b.actions.findIndex(a => a.type !== 'open_menu');
  if (b.expectedRevision !== store.rev) return rej('stale_revision', Math.max(0, firstEdit), 'The design changed since this request was made, so nothing was applied. Ask again.');
  if (store.frozen) return rej('discovery_open', Math.max(0, firstEdit), 'Discovery is open and holds the design; close it first.');

  // 1. validate + stage on a draft of the active tank (the store is not touched)
  const draft: TankSetup = structuredClone(store.tank), acts: ActionResult[] = [], menus: { section: string; group?: string }[] = [];
  const hasStock = draft.fish.length > 0 || draft.items.length > 0;
  for (const [i, a] of b.actions.entries()) {
    if (a.type === 'set_tank_preset') {
      const m = getTankModel(a.presetId);
      if (!m) return rej('unknown_preset', i, `"${a.presetId}" is not a tank in the catalog.`);
      if (hasStock && !a.confirm) return rej('needs_confirmation', i, 'This design already has animals or pieces; a new tank size moves them. Confirm first.');
      chooseCommercial(draft, { m } as DockOpt);
      acts.push({ type: a.type, status: 'applied', detail: `Tank set to ${m.name}.` });
    } else if (a.type === 'set_stand') {
      if (a.standId === 'none') { putOnFloor(draft); acts.push({ type: a.type, status: 'applied', detail: 'Tank on the floor, no stand.' }); continue; }
      const sp = standProduct(a.standId);
      if (!sp || sp.hidden || sp.kitOnly) return rej('unknown_stand', i, `"${a.standId}" is not a stand in the catalog.`);
      if (!standsFor(draft.tank, true, { lb: filledLb(draft), gal: volume(draft.tank).gallons }).some(x => x.id === sp.id)) return rej('stand_does_not_fit', i, `${sp.brand} ${sp.line} does not fit or is not rated for this tank.`);
      setStandProduct(draft, sp);
      acts.push({ type: a.type, status: 'applied', detail: `Stand set to ${sp.brand} ${sp.line}.` });
    } else if (a.type === 'generate_aquarium') {
      if (hasStock && !a.confirm) return rej('needs_confirmation', i, 'This design already has pieces or animals; redrawing the starter set replaces the ones the generator placed. Confirm first.');
      const scope = a.scope ?? 'all';
      draft.layout.id = a.style;
      if (scope === 'all') draft.layout.dens = { ...(draft.layout.dens ?? DEFAULT_DENS), animal: 0 };   // the person's own animals stay; stocking is a separate request
      regenerateKeepingLocks(draft, scope === 'plants' ? 'plant' : 'all', store.nextId());
      acts.push({ type: a.type, status: 'applied', detail: `Drew a ${a.style} ${scope === 'plants' ? 'planting' : 'starter set'} with the existing generator (locked items kept).` });
    } else {
      menus.push({ section: a.section, group: a.group });
      acts.push({ type: a.type, status: 'skipped', reason: 'pending', detail: '' });
    }
  }

  // 2. the real checks, then ONE store update (one undo step)
  const markBefore = store.mark;
  if (firstEdit >= 0) {
    const next = structuredClone(store.scene); next.tanks[next.active] = draft;
    if (kitViolations(store.scene.tanks, next.tanks).length) return rej('kit_locked', firstEdit, 'A kit or bundle locks part of this design; unlock it first.');
    const proposal: Proposal = { baseRev: b.expectedRevision, scope: [...TABS], delta: deltaBetween(store.tank, draft), summary: 'assistant batch' };
    const chk = checkProposal(store.tank, proposal, store.effTank);
    if (!chk.ok) return rej('locked', firstEdit, keepTreeOn() && chk.violations.length ? `${refusalWords(store.tank, chk.violations)[0].toUpperCase()}${refusalWords(store.tank, chk.violations).slice(1)}, so nothing was applied.` : 'A locked item would change; nothing was applied.');   // R386: a kept item that blocks the batch is named (still atomic)
    const r = applyProposal(store, proposal);
    if (!r.ok) return rej(r.reason, firstEdit, 'The engine refused the edit; nothing was applied.');
  }
  if (rid) { const s = seen.get(store) ?? new Set<string>(); s.add(rid); seen.set(store, s); }

  // 3. menus open only after the edits succeeded
  for (const a of acts) if (a.type === 'open_menu') {
    const m = menus.shift()!;
    if (openMenu) { openMenu(m.section, m.group); a.status = 'applied'; delete a.reason; a.detail = `Opened ${m.group ? `${m.section} / ${m.group}` : m.section}.`; }
    else { a.reason = 'no_menu_host'; a.detail = 'No menu host is attached, so no menu was opened.'; }
  }
  const T = store.tank;
  return { ok: acts.every(a => a.status === 'applied'), status: 'applied', revisionBefore: b.expectedRevision, revisionAfter: store.rev, undoSteps: store.mark - markBefore, actions: acts,
    observed: { ...(T.product?.model ? { presetId: T.product.model } : {}), ...(T.stand.product ? { standId: T.stand.product } : {}), standShown: T.stand.show } };
}
