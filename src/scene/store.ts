// Holds the scene, the selection and undo/redo history. Every mutation goes through update().
import { effectiveTank, kitViolations, type Violation } from './locks';
import { keepGuard } from './keepGuard';
import { releaseKeeps } from './keepTree';
import { keepTreeOn } from './keepFlag';
import { emptyScene } from './defaults';
import { parseScene } from './validate';
import { clearCams, eyeClear, limitOrbit } from './orbit';
import { fitTable } from './table';
import { setGlassUnits } from './physics';
import { sameGrid, sampleTerrain } from './terrain';
import { keepInWater } from './water';
import { clearTopGear } from './topgear';
import { clampItem, keepCoralsSeated, keepEpiphytesSeated, keepHardscapeSeated } from './items';
import { holdIntegrated } from './integrated';
import { reconcileGearAfterApply } from './gearSync';
/** QA19 (#3): a kit tank puts its own light / filter / heater back over whatever an edit set; the equipment model, when there is one, follows what the design really holds. */
function holdKitAndModel(t: TankSetup): void {
  if (!t.integrated || !t.brief?.project?.gear) { holdIntegrated(t); return; }
  const pre = structuredClone(t); holdIntegrated(t); reconcileGearAfterApply(pre, t);
}
import { prunePairs } from './pairs';
import { ensureUids } from './uid';
import { groupSize, type Group } from './duplicate';
import type { BrushState } from './brush';
import { POUR_DEFAULT, type PourState } from './pour';
import type { CameraSettings, Fish, Item, Scene, TankSetup } from './types';

/** 'scene' = 3D content changed (rebuild), 'view' = camera only (redraw), 'select' = selection only. */
export type ChangeKind = 'scene' | 'view' | 'select' | 'load';
export type Listener = (kind: ChangeKind) => void;

export interface UpdateOptions {
  kind?: ChangeKind;
  /** false = not undoable (camera moves). Default true for 'scene'. */
  history?: boolean;
  /** Consecutive updates with the same key within COALESCE_MS form one undo step (slider drags, pointer drags). */
  coalesce?: string;
}

const COALESCE_MS = 1200, MAX_HISTORY = 200;
export const STORAGE_KEY = 'tanklook.scene';
/** SG1 (R303): where an autosave the parser rejected is kept (byte for byte) before anything writes over the slot. */
export const UNREADABLE_KEY = 'tanklook.scene.unreadable';
/** SG1: the camera of the autosave, written alone when only the camera moved (a camera move must never rewrite the design: another tab may have saved a newer one). */
export const CAMERA_KEY = 'tanklook.scene.cam';
/** SG1: a tab that was closed while another tab's save stood in its way leaves its own version here (never overwrites the slot). */
export const OTHER_TAB_KEY = 'tanklook.scene.other-tab';

/** The page's localStorage, or undefined when the browser blocks it (with site data blocked, reading the property itself throws). */
export function storageOf(): Storage | undefined { try { return globalThis.localStorage ?? undefined; } catch { return undefined; } }

const NO_CAMERA = (k: string, v: unknown) => (k === 'camera' || k === 'camLock' ? undefined : v);
/** A saved text without its cameras: what stays the same while only the camera moves. null = not JSON. */
export function contentKeyOf(text: string): string | null { try { return JSON.stringify(JSON.parse(text), NO_CAMERA); } catch { return null; } }
/** The cameras of `text` as the camera record; `sig` ties it to the design in the autosave slot (`slot`, default `text` itself), so a design saved afterwards makes it stale. null = nothing to record. */
export function cameraRecordOf(text: string, slot: string = text): string | null {
  try {
    const o = JSON.parse(text) as { tanks?: { camera?: unknown }[]; camLock?: unknown }, key = contentKeyOf(slot);
    if (!key || !Array.isArray(o.tanks)) return null;
    return JSON.stringify({ sig: sigOf(key), lock: o.camLock === true, cams: o.tanks.map(t => t.camera ?? null) });
  } catch { return null; }
}
/** A short fingerprint (FNV-1a plus the length) of a content key. */
export function sigOf(key: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36) + key.length.toString(36);
}
/** The saved text with the camera record laid over its cameras, when the record was taken with exactly this design (and still parses); else the text itself. */
function withCamera(txt: string, st: Storage | undefined): string {
  try {
    const raw = st?.getItem(CAMERA_KEY); if (!raw) return txt;
    const rec = JSON.parse(raw) as { sig?: unknown; lock?: unknown; cams?: unknown }, key = contentKeyOf(txt);
    if (!key || rec.sig !== sigOf(key)) return txt;
    const o = JSON.parse(txt) as { tanks: { camera?: unknown }[]; camLock?: unknown };
    if (!Array.isArray(rec.cams) || rec.cams.length !== o.tanks.length) return txt;
    o.tanks.forEach((t, i) => { if (rec.cams && (rec.cams as unknown[])[i]) t.camera = (rec.cams as unknown[])[i]; });
    if (typeof rec.lock === 'boolean') o.camLock = rec.lock;
    const out = JSON.stringify(o);
    return parseScene(out).warnings.length === parseScene(txt).warnings.length ? out : txt;   // the cameras go through the parser's own checks
  } catch { return txt; }
}
/** Keep the raw text of an unreadable autosave under UNREADABLE_KEY; true only when it is there, byte for byte. */
function quarantine(st: Storage | undefined, txt: string): boolean {
  try {
    if (!st) return false;
    if (st.getItem(UNREADABLE_KEY) !== txt) st.setItem(UNREADABLE_KEY, txt);
    return st.getItem(UNREADABLE_KEY) === txt;
  } catch { return false; }
}
export interface LocalLoad {
  scene: Scene | null;
  /** why the autosave could not be opened (a missing save is not an error) */
  error?: string;
  /** what the parser changed or dropped on the way in (unknown species, retired pieces ...): shown to the person, not discarded */
  warnings: string[];
  /** the autosave's text as found (null = nothing there, or storage unreadable) */
  raw: string | null;
  /** an unreadable save was copied to UNREADABLE_KEY (byte for byte) */
  quarantined?: boolean;
  /** an unreadable save could NOT be copied (storage full): the slot must keep it, see Store.holdSlot */
  held?: boolean;
}

/** Custom terrain (a swamp's land, since 2026-10-16) is drawn in the substrate, so it always has its substrate shown:
 *  the Substrate panel then says what you see, not "Bare bottom" (audit #15). */
const swampGround = (t: TankSetup) => { if (t.terrain.on) t.substrate.show = true; };

export class Store {
  scene: Scene;
  selId: number | null = null;
  /** The selected aquascape item (rock, wood, cave, plant); at most one of selId / selItem is set. */
  selItem: number | null = null;
  /** More animals / pieces selected along with the one above (lane MS): the group is selId / selItem plus these. */
  extraFish: number[] = [];
  extraItems: number[] = [];
  /** Painted patches in the selection (lane SB); cleared by a plain select. */
  selPatches: number[] = [];
  /** Scatter brush (lane SB): the brush tool's state; a UI state, never saved. */
  brush: BrushState = { on: false, erase: false, target: null, id: 'leaf', size: 60, density: 60, leaf: 'mixed' };
  setBrush(b: Partial<BrushState>) { Object.assign(this.brush, b); if (b.on) { this.multi = false; this.pour.on = false; } this.emit('select'); }
  /** Pour brush (lane SP2, 2026-11-27): shapes the custom terrain by pouring / scooping; a UI state, never saved. */
  pour: PourState = { ...POUR_DEFAULT };
  setPour(b: Partial<PourState>) { Object.assign(this.pour, b); if (b.on) { this.multi = false; this.brush.on = false; } this.emit('select'); }
  /** Multi mode (the Multi button, for touch): a plain tap adds to or takes from the group, an empty drag draws a box. */
  multi = false;
  /** Per view: does the panel's editing apply to that tank (the "Edit" box on each view's tab). UI state, not saved. */
  editOn: boolean[] = [true, false];
  private undoStack: string[] = [];
  /** SG3 (R304, D6): how many entries have ever been shifted out of the front of undoStack at the history cap. A mark is `undoBase + length`, a sequence number that stays true when the cap drops the oldest step. */
  private undoBase = 0;
  private redoStack: string[] = [];
  private lastKey: string | null = null;
  private lastTime = 0;
  private listeners = new Set<Listener>();
  /** The view whose camera moved last (UI state): re-locking copies its camera to the other view. */
  lastCam = 0;
  /** What the last 'load' was: a new scene (open, new, a start) or undo / redo stepping through history. */
  loadedBy: 'replace' | 'history' = 'replace';
  /** SG3 (R304, D5): the growth Time preview, while one is open (the shell's createGrowth sets it, clears it when the preview ends). `base` is the design as it was before the preview: it is what the autosave writes while the preview is open, so a reload or a closed tab comes back to the committed design and a preview daughter or a half-grown plant is never serialized. `keep` / `discard` close the preview (Save and Share ask which first); Undo and replace discard it. */
  preview: { base: string; keep(): void; discard(): void; label: string } | null = null;
  /** Project revision (DX0): bumped by every design change (update of kind 'scene' / 'load', replace, undo, redo); never rewound by undo, so a proposal made against an earlier rev can never match again. Camera moves and selection do not count. A proposal is session state: it is not saved. */
  rev = 0;

  constructor(scene: Scene = emptyScene()) {
    this.scene = scene;
    this.editOn = [0, 1].map(k => k === scene.active);
    setGlassUnits(scene.units);   // D10: a tank saved in centimetres uses its own glass table from the first build
    // nothing starts selected (Nathan 2026-10-13: a refresh or an opened tank showed a fish highlighted)
  }

  subscribe(fn: Listener) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  private emit(kind: ChangeKind) { for (const fn of this.listeners) fn(kind); }

  /** The tank the panel shows (one of the tanks being edited, when any is). The selection always refers to a fish in this tank. */
  get tank(): TankSetup { return this.scene.tanks[this.scene.active] ?? this.scene.tanks[0]; }
  /** PS1: the design as Discovery sees it (the working design with its Discovery-held lock values laid over it). Never written back; the same object as `tank` when nothing is held. */
  get effTank(): TankSetup {
    const t = this.tank, held = t.locks?.objects.some(o => o.held); if (!held) return t;
    const key = this.rev + '|' + this.scene.active + '|' + JSON.stringify(t.locks);
    if (!this.effMemo || this.effMemo.key !== key || this.effMemo.src !== t) this.effMemo = { key, src: t, out: effectiveTank(t) };
    return this.effMemo.out;
  }
  private effMemo: { key: string; src: TankSetup; out: TankSetup } | undefined;
  get split() { return this.scene.tanks.length > 1; }
  get selected(): Fish | undefined { return this.tank.fish.find(f => f.id === this.selId); }
  get selectedItem(): Item | undefined { return this.tank.items.find(it => it.id === this.selItem); }
  /** Everything selected, of the shown tank (the lead one first; ids that no longer exist are dropped). */
  get group(): Group {
    const T = this.tank, uniq = (a: (number | null)[]) => [...new Set(a.filter((v): v is number => v != null))];
    return {
      fish: uniq([this.selId, ...this.extraFish]).filter(id => T.fish.some(f => f.id === id)),
      items: uniq([this.selItem, ...this.extraItems]).filter(id => T.items.some(it => it.id === id)),
      ...(this.selPatches.length ? { patches: this.selPatches.filter(id => T.patches?.some(p => p.id === id)) } : {}),
    };
  }
  get groupCount() { return groupSize(this.group); }
  inGroup(kind: 'fish' | 'item', id: number) { return (kind === 'fish' ? this.group.fish : this.group.items).includes(id); }

  /** Indices of the tanks the panel edits (the views with "Edit" ticked); the shown tank first. A single tank is
   *  always edited; split, it is empty while no box is ticked (the panel is then closed). */
  get targets(): number[] {
    const n = this.scene.tanks.length, a = this.scene.active;
    if (n === 1) return [0];
    return [...Array(n).keys()].filter(i => this.editOn[i]).sort((x, y) => +(y === a) - +(x === a));
  }
  isEditing(i: number) { return this.targets.includes(i); }

  /** Mutate every tank being edited (same options as update), all in one undo step. */
  edit(fn: (t: TankSetup, s: Scene) => void, opts: UpdateOptions = {}) {
    const ts = this.targets;
    this.update(s => { for (const i of ts) if (s.tanks[i]) fn(s.tanks[i], s); }, opts);
  }

  /** Mutate tank i only (direct manipulation in its view: dragging a fish or a terrain dot). */
  editTank(i: number, fn: (t: TankSetup, s: Scene) => void, opts: UpdateOptions = {}) {
    this.update(s => { if (s.tanks[i]) fn(s.tanks[i], s); }, opts);
  }

  /** R386: what a tool's change to tank i would break among the Keeps, judged on the design as it WILL land (the same normalizing as update). Changes nothing. `release` names keeps dropped for this one change (releaseKeeps). Empty = allowed. Flag off = always allowed. */
  guardCheck(i: number, fn: (t: TankSetup, s: Scene) => void, o: { release?: readonly string[]; addLocks?: boolean } = {}): Violation[] {
    if (!keepTreeOn() || !this.scene.tanks[i]) return [];
    const draft = structuredClone(this.scene); fn(draft.tanks[i], draft); Store.settle(draft);
    return keepGuard(this.scene.tanks[i], draft.tanks[i], o);
  }
  /** R386: a TOOL's edit (Fix, Fix all, a bundle), through the Keep guard. Refused whole, nothing changed, when it would break a Keep (the violations name them). With `release` the named keeps are dropped and the edit made as ONE update, so one undo step restores them. Hand edits never come through here. Flag off = editTank exactly as before. */
  guardedEdit(i: number, fn: (t: TankSetup, s: Scene) => void, o: UpdateOptions & { release?: readonly string[] } = {}): { ok: true } | { ok: false; violations: Violation[] } {
    const { release, ...opts } = o, v = this.guardCheck(i, fn, { release });
    if (v.length) return { ok: false, violations: v };
    this.update(s => { const t = s.tanks[i]; if (!t) return; if (release?.length) releaseKeeps(t, release); fn(t, s); }, opts);
    return { ok: true };
  }

  /** Move a camera (not undoable): view i's (orbit / zoom in that view), or else every edited tank's (panel sliders).
   *  While the cameras are locked, both views move together. */
  cam(fn: (c: CameraSettings) => void, i?: number) {
    if (this.frozen) {   // Discovery's pair is drawn with the first tank's camera, unless the padlock is open (side B then has its own, kept by the viewer)
      if (i != null && this.sideCamEdit?.(i, fn)) { this.lastCam = i; this.emit('view'); return; }
      i = undefined;
    }
    this.lastCam = i ?? this.scene.active;
    this.update(s => {
      for (const k of s.camLock ? [i ?? s.active] : i != null ? [i] : this.targets) {
        const A = s.tanks[k]; if (!A) continue;
        const prev = { ...A.camera }; fn(A.camera);
        // the eye stops at the room wall (every locked tank's wall, since they share the view)
        // Discovery's pair is drawn in ITS tanks' rooms, so the wall limit comes from those, never from the frozen working design (AB12: a tight working room stopped the orbit after a pixel)
        const room = this.frozen ? this.pairTanks?.() : null;
        const ok = (c: CameraSettings) => (room ?? (s.camLock ? s.tanks : [A])).every(t => eyeClear(t, c));
        const c = A.camera = limitOrbit(prev, A.camera, ok);
        if (s.camLock) for (const t of s.tanks) t.camera = { ...c };
      }
    }, { kind: 'view' });
  }

  /** Make tank i the one the panel shows (it must be one being edited). Keeps the selection when the same fish id exists there. */
  setActive(i: number) {
    if (i === this.scene.active || !this.scene.tanks[i] || !this.editOn[i]) return;
    this.scene.active = i; this.seal();
    if (!this.tank.fish.some(f => f.id === this.selId)) this.selId = null;
    if (!this.tank.items.some(it => it.id === this.selItem)) this.selItem = null;
    this.emit('select');
  }

  /** Tick / untick view i's "Edit" box. The panel shows a ticked tank: ticking one while the shown tank is unticked
   *  shows it; unticking the shown tank shows the other if that one is ticked. */
  setEditing(i: number, on: boolean) {
    const n = this.scene.tanks.length; if (i >= n) return;
    this.editOn[i] = on; this.seal();
    const a = this.scene.active;
    if (on && !this.editOn[a]) this.scene.active = i;
    if (!on && i === a) { const o = this.editOn.findIndex((v, k) => v && k < n); if (o >= 0) this.scene.active = o; }
    if (!this.tank.fish.some(f => f.id === this.selId)) this.selId = null;
    if (!this.tank.items.some(it => it.id === this.selItem)) this.selItem = null;
    this.emit('select');
  }

  /** A fish id free in every tank, so a fish added to both tanks gets the same id (the selection then covers both). */
  nextId() { return Math.max(...this.scene.tanks.map(t => t.fish.reduce((m, f) => Math.max(m, f.id), 0))) + 1; }
  /** An item id free in every tank (the same item added to both tanks shares it, like fish). */
  nextItemId() { return Math.max(...this.scene.tanks.map(t => t.items.reduce((m, it) => Math.max(m, it.id), 0))) + 1; }

  /** Split: copy the current tank into a second, independent one, which becomes active. Undoable. */
  splitTank() {
    if (this.split) return;
    this.editOn = [false, true]; // before update(), so listeners see the new targets
    this.update(s => { s.tanks.push(structuredClone(s.tanks[0])); s.active = 1; });
  }

  /** Split with Tank B built from tank A by `make` (lane DM: A with a bundle's gear swapped in), in one undo step. */
  splitTankWith(make: (a: TankSetup) => TankSetup) {
    if (this.split) return;
    this.editOn = [false, true];
    this.update(s => { s.tanks.push(make(structuredClone(s.tanks[0]))); s.active = 1; });
  }

  /** Close tank i; the other one stays as the single tank. Undoable. */
  closeTank(i: number) {
    if (!this.split) return;
    this.editOn = [true, false];
    this.update(s => { s.tanks.splice(i, 1); s.active = 0; });
    if (!this.tank.fish.some(f => f.id === this.selId)) this.selId = null;
  }

  /** Lock / unlock the two cameras. Re-locking snaps the other view to the camera of the view moved last (audit #21;
   *  was always the original tank's, Nathan 2026-10-08), so the view you were working in keeps its angle. */
  setCamLock(on: boolean) {
    const side = on && this.frozen ? this.sideCam?.(this.lastCam) : null;   // read before the lock closes (the viewer drops side B's camera then)
    this.update(s => {
      s.camLock = on; if (!on) return;
      const c = { ...(side || (s.tanks[this.lastCam] ?? s.tanks[0]).camera) };
      for (const t of s.tanks) t.camera = { ...c };
      clearCams(s.tanks, true);
    }, { kind: 'view' });
  }

  /** Discovery is on (lane AB5): the working DESIGN is immutable. An ordinary design edit is refused (`onBlocked` says so); what Discovery itself keeps (locks, the Discovery switches, the brief and constraints) and the camera still change, with no undo step. */
  /** AB8: the viewer's own camera for Discovery's pair side B (padlock open); false = use the working camera. */
  pairTanks: (() => TankSetup[] | null) | undefined;
  sideCamEdit: ((i: number, fn: (c: CameraSettings) => void) => boolean) | undefined; sideCam: ((i: number) => CameraSettings | null) | undefined;
  /** The camera view i is drawn with (Discovery's pair side B has its own while the padlock is open). */
  camOf(i: number): CameraSettings { return (this.frozen && this.sideCam?.(i)) || (this.scene.tanks[i] ?? this.scene.tanks[0]).camera; }
  frozen = false; onBlocked: (() => void) | undefined;
  /** The design of every tank, without the requirements Discovery may change (locks, switches, brief, constraints) and the viewer (camera, render). */
  static designKey(s: Scene): string {
    return JSON.stringify([s.tanks.map(t => { const { locks, discoverOn, brief, constraints, camera, render, ...d } = t as unknown as Record<string, unknown>; void locks; void discoverOn; void brief; void constraints; void camera; void render; return d; }), s.active]);
  }
  /** R125: asked when an edit would change a part a kit / bundle locked. The shell shows "Unlock this locked item to continue"; `go(true)` unlocks those parts and applies the edit; `go(false)` drops it. Unset (tests, old UI) = no gate. */
  kitGate?: (hit: { name: string }[], go: (unlock: boolean) => void) => void;
  /** The normalizing every scene edit ends with (terrain regrid, uids, kit and model holds, seating, fitting). Pure on the scene it is given: Store.update runs it on the live scene, the Keep guard on a draft. */
  static settle(s: Scene) {
    const regrid = (t: TankSetup) => { const te = t.terrain; if (te.h.length && !sameGrid(te, t.tank)) t.terrain = { ...sampleTerrain(t, t.tank, te.cols), on: te.on }; };
    for (const t of s.tanks) { ensureUids(t); holdKitAndModel(t); prunePairs(t); regrid(t); swampGround(t); keepInWater(t); keepHardscapeSeated(t); keepCoralsSeated(t); fitTable(t); clearTopGear(t); for (const it of t.items) clampItem(it, t.tank, t); keepEpiphytesSeated(t); }
    clearCams(s.tanks, s.camLock);
  }
  private kitAsking = false; private kitOff = false;
  update(fn: (s: Scene) => void, opts: UpdateOptions = {}) {
    if (this.kitGate && !this.kitOff && (opts.kind ?? 'scene') === 'scene' && this.scene.tanks.some(t => t.locks?.objects.some(o => o.kit))) {
      const draft = structuredClone(this.scene); fn(draft);
      const hit = kitViolations(this.scene.tanks, draft.tanks);
      if (hit.length) {
        if (this.kitAsking) return;   // a slider keeps firing while the question is open: drop it
        this.kitAsking = true;
        this.kitGate([...new Set(hit.map(h => h.name))].map(name => ({ name })), unlock => {
          this.kitAsking = false; if (!unlock) return; this.kitOff = true;
          try { this.update(s => { for (const h of hit) { const L = s.tanks[h.tank]?.locks; if (L) L.objects = L.objects.filter(o => !(o.kit && o.target === h.target)); } fn(s); }, opts); } finally { this.kitOff = false; }
        });
        return;
      }
    }
    let reqOnly = false;   // PS1: a requirement change (a lock, a switch, the brief) while Discovery is open: the design, its undo history and its revision stay exactly as they were
    if (this.frozen && (opts.kind ?? 'scene') === 'scene') {
      const draft = structuredClone(this.scene); fn(draft);
      if (Store.designKey(draft) !== Store.designKey(this.scene)) { this.onBlocked?.(); return; }
      opts = { ...opts, history: false }; reqOnly = true;
    }
    const kind = opts.kind ?? 'scene', history = opts.history ?? kind === 'scene';
    if (history) {
      const now = performance.now();
      const merge = opts.coalesce != null && opts.coalesce === this.lastKey && now - this.lastTime < COALESCE_MS;
      if (!merge) this.pushUndo();
      this.lastKey = opts.coalesce ?? null; this.lastTime = now;
    }
    fn(this.scene);
    if (kind !== 'view' && kind !== 'select' && !reqOnly) this.rev++;
    if (kind === 'scene') Store.settle(this.scene);
    if (this.selId != null && !this.tank.fish.some(f => f.id === this.selId)) this.selId = null;
    if (this.selItem != null && !this.tank.items.some(it => it.id === this.selItem)) this.selItem = null;
    this.pruneExtras();
    setGlassUnits(this.scene.units);
    this.emit(kind);
  }

  /** End any coalescing group, so the next update starts a new undo step (call at gesture end). */
  seal() { this.lastKey = null; }

  select(id: number | null) {
    if (id === this.selId && (id != null || this.selItem == null) && !this.extraFish.length && !this.extraItems.length && !this.selPatches.length) return;
    this.selId = id; this.selItem = null; this.extraFish = []; this.extraItems = []; this.selPatches = []; this.emit('select');
  }
  selectItem(id: number | null) {
    if (id === this.selItem && this.selId == null && !this.extraFish.length && !this.extraItems.length && !this.selPatches.length) return;
    this.selItem = id; this.selId = null; this.extraFish = []; this.extraItems = []; this.selPatches = []; this.emit('select');
  }
  /** Select exactly this group (the lead is the first animal, else the first piece). */
  selectGroup(g: Group) {
    const [lf, ...rf] = g.fish, [li, ...ri] = g.items;
    this.selId = lf ?? null; this.selItem = lf == null ? li ?? null : null;
    this.extraFish = rf; this.extraItems = lf == null ? ri : g.items; this.selPatches = [...(g.patches ?? [])];
    this.emit('select');
  }
  /** Add an animal / piece to the group, or take it out if it is in (shift-click, the Multi button). */
  toggle(kind: 'fish' | 'item', id: number) {
    const g = this.group, list = kind === 'fish' ? g.fish : g.items, at = list.indexOf(id);
    if (at >= 0) list.splice(at, 1); else list.push(id);
    this.selectGroup(g);
  }
  /** Select exactly this painted patch (a click on it). */
  selectPatch(id: number | null) { this.selectGroup({ fish: [], items: [], ...(id != null ? { patches: [id] } : {}) }); }
  /** Add a painted patch to the selection, or take it out. */
  togglePatch(id: number) {
    const g = this.group, list = g.patches ?? [], at = list.indexOf(id);
    if (at >= 0) list.splice(at, 1); else list.push(id);
    this.selectGroup({ ...g, patches: list });
  }
  /** Make a member of the group the lead (the one the panel shows and a drag follows) without changing the group. */
  lead(kind: 'fish' | 'item', id: number) {
    const g = this.group; if (!(kind === 'fish' ? g.fish : g.items).includes(id)) return;
    const rest = (a: number[]) => a.filter(v => v !== id);
    this.selId = null; this.selItem = null;
    if (kind === 'fish') { this.selId = id; this.extraFish = rest(g.fish); this.extraItems = g.items; }
    else { this.selItem = id; this.extraItems = rest(g.items); this.extraFish = g.fish; }
    this.emit('select');
  }
  /** Add these to the group (a box select with shift held). */
  addToGroup(g: Group) {
    const cur = this.group;
    this.selectGroup({ fish: [...new Set([...cur.fish, ...g.fish])], items: [...new Set([...cur.items, ...g.items])], patches: [...new Set([...(cur.patches ?? []), ...(g.patches ?? [])])] });
  }
  setMulti(on: boolean) { if (this.multi !== on) { this.multi = on; if (on) { this.brush.on = false; this.pour.on = false; } this.emit('select'); } }

  /** Drop group members that no longer exist (deleted, undone, another tank). */
  private pruneExtras() {
    const T = this.tank;
    this.extraFish = this.extraFish.filter(id => T.fish.some(f => f.id === id));
    this.extraItems = this.extraItems.filter(id => T.items.some(it => it.id === id));
    this.selPatches = this.selPatches.filter(id => T.patches?.some(p => p.id === id));
  }

  private pushUndo() {
    this.undoStack.push(JSON.stringify(this.scene));
    if (this.undoStack.length > MAX_HISTORY) { this.undoStack.shift(); this.undoBase++; this.loadDepth = Math.max(0, this.loadDepth - 1); }
    this.redoStack = [];
  }
  /** Undo depth right after the last whole-scene replace (open, new, shared link): history at or below it is another tank, not an edit. */
  private loadDepth = 0;
  /** The active tank as it was one undo step ago (for Find solutions' undo lever); undefined until a real edit has been made since the scene was opened. */
  get previousTank(): TankSetup | undefined {
    if (this.undoStack.length <= this.loadDepth) return undefined;
    const snap = this.undoStack[this.undoStack.length - 1];
    try { return snap ? (JSON.parse(snap) as Scene).tanks[this.scene.active] : undefined; } catch { return undefined; }
  }
  get canUndo() { return this.undoStack.length > 0; }
  get canRedo() { return this.redoStack.length > 0; }
  undo() { if (this.frozen) { this.onBlocked?.(); return; } if (this.preview) { this.preview.discard(); return; } this.step(this.undoStack, this.redoStack); }
  redo() { if (this.frozen) { this.onBlocked?.(); return; } this.step(this.redoStack, this.undoStack); }
  /** The undo depth now, for squash / rollback: a preview (the growth Time slider) that is kept or undone as a whole. */
  get mark() { return this.undoBase + this.undoStack.length; }
  /** Every step since `mark` becomes one undo step (the preview kept). A mark that the history cap has since dropped is refused (console error): the steps stay as they are. */
  squash(mark: number) {
    const m = mark - this.undoBase;
    if (m < 0) { console.error('squash: the undo mark fell off the history cap'); return; }
    if (this.undoStack.length > m + 1) this.undoStack.length = m + 1;
    this.seal();
  }
  /** Back to the scene at `mark`, the steps since dropped from history (the preview undone). true = done; false = nothing to roll back to (no step since the mark, or the mark fell off the history cap). */
  rollback(mark: number): boolean {
    const m = mark - this.undoBase;
    if (m < 0) { console.error('rollback: the undo mark fell off the history cap'); return false; }
    if (this.undoStack.length <= m) return false;
    const snap = this.undoStack[m]; this.undoStack.length = m;
    this.restore(snap);
    return true;
  }
  /** Put the design back to this exact text (a scene as `JSON.stringify` wrote it) without touching history: the way out when a mark is gone. */
  revertTo(snap: string) { this.restore(snap); }
  /** The whole editable state (scene + both history stacks), for a session that borrows the design and must give it back exactly (Discovery, AB9). */
  snapshotAll() { return { scene: JSON.stringify(this.scene), undo: [...this.undoStack], redo: [...this.redoStack], loadDepth: this.loadDepth, base: this.undoBase }; }
  /** Put the design and its undo / redo history back exactly as `snapshotAll` saw them (the view / camera is not part of it). */
  restoreAll(s: { scene: string; undo: string[]; redo: string[]; loadDepth: number; base?: number }) {
    this.undoStack = [...s.undo]; this.redoStack = [...s.redo]; this.loadDepth = s.loadDepth; this.undoBase = s.base ?? 0; this.restore(s.scene);
  }
  private step(from: string[], to: string[]) {
    const snap = from.pop(); if (!snap) return;
    to.push(JSON.stringify(this.scene));
    this.restore(snap);
  }
  private restore(snap: string) {
    const cams = this.scene.tanks.map(t => t.camera), lock = this.scene.camLock; // the view is not part of history
    this.scene = JSON.parse(snap) as Scene;
    this.scene.tanks.forEach((t, i) => { if (cams[i]) t.camera = cams[i]; });
    this.scene.camLock = lock;
    if (lock) for (const t of this.scene.tanks) t.camera = { ...this.scene.tanks[0].camera };
    this.scene.active = Math.min(this.scene.active, this.scene.tanks.length - 1);
    this.syncEditOn();
    // D8: the tank the panel shows is always one of the tanks it edits (the snapshot's `active` may be the one that was un-ticked since)
    if (this.scene.tanks.length > 1 && this.editOn.some(Boolean) && !this.editOn[this.scene.active]) this.scene.active = this.editOn.findIndex(Boolean);
    setGlassUnits(this.scene.units);   // D10: undoing a units switch brings the old glass table back
    this.seal();
    if (this.selId != null && !this.tank.fish.some(f => f.id === this.selId)) this.selId = this.tank.fish.at(-1)?.id ?? null;
    if (this.selItem != null && !this.tank.items.some(it => it.id === this.selItem)) this.selItem = null;
    this.pruneExtras();
    this.rev++; this.loadedBy = 'history'; this.emit('load');
  }

  /** Untick every view (the panel was closed). */
  clearEditing() {
    if (!this.editOn.some(Boolean)) return;
    this.editOn = [false, false]; this.seal(); this.emit('select');
  }

  /** A tank that no longer exists is not ticked. */
  private syncEditOn() {
    const n = this.scene.tanks.length;
    this.editOn = [0, 1].map(k => k < n && !!this.editOn[k]);
  }

  /** Replace the whole scene (open file, new). Undoable. */
  replace(scene: Scene) {
    this.preview?.discard();   // SG3: an open growth preview is closed first, so the undo step holds the committed design, not the half-grown one
    this.pushUndo(); this.seal();
    this.loadDepth = this.undoStack.length;
    this.scene = scene; this.rev++; for (const t of scene.tanks) ensureUids(t);
    this.editOn = [0, 1].map(k => k === scene.active);
    this.selId = null; this.selItem = null; this.extraFish = []; this.extraItems = []; this.selPatches = [];
    this.loadedBy = 'replace'; setGlassUnits(this.scene.units); this.emit('load');
  }

  // ---------- Persistence ----------
  /** IV1: while Discovery is open this holds the design as it was found (Store.snapshotAll().scene). Autosave then persists THAT design, plus the requirements (locks, switches, brief, constraints) as they are now, so a reload or crash mid-Discovery never stores a preview write. */
  persistBase: string | undefined;
  persistText(): string {
    const pv = this.preview?.base, from = pv ?? this.persistBase;   // SG3: an open growth preview persists the design from before it (see `preview`)
    if (!from) return JSON.stringify(this.scene);
    try {
      const base = JSON.parse(from) as Scene;
      if (base.tanks.length !== this.scene.tanks.length) return from;
      const keys = pv ? ['locks', 'discoverOn', 'brief', 'constraints', 'camera'] : ['locks', 'discoverOn', 'brief', 'constraints'];   // (the framing is remembered through a preview; the camera is not part of the design)
      base.tanks.forEach((t, i) => { const c = this.scene.tanks[i] as unknown as Record<string, unknown>, b = t as unknown as Record<string, unknown>; for (const k of keys) { if (k in c) b[k] = c[k]; else delete b[k]; } });
      if (pv) base.camLock = this.scene.camLock;
      return JSON.stringify(base);
    } catch { return from; }
  }
  /** SG1: set while an unreadable autosave could not be copied aside (storage full): the slot still holds the only copy, so no save may overwrite it until the person has downloaded it or chosen to replace it. */
  slotHold: string | null = null;
  /** Write the autosave. true = it is in storage. false = it is NOT (storage blocked or full, or the slot is held): the caller must not say "saved". */
  saveLocal(storage?: Storage, text: string = this.persistText()): boolean {
    if (this.slotHold != null) return false;
    try { const st = storage ?? storageOf(); if (!st) return false; st.setItem(STORAGE_KEY, text); return true; } catch { return false; }
  }
  /** SL2 / SG1: like loadLocal, but tells a missing save (first visit) from a corrupt or incompatible one (error = the reason; the raw text is first copied to UNREADABLE_KEY) and returns the parser's warnings. */
  static loadLocalChecked(storage?: Storage): LocalLoad {
    const st = storage ?? storageOf();
    let txt: string | null = null;
    try { txt = st?.getItem(STORAGE_KEY) ?? null; } catch { return { scene: null, warnings: [], raw: null }; }
    if (!txt) return { scene: null, warnings: [], raw: null };
    try {
      const r = parseScene(txt);
      let scene = r.scene;
      const laid = withCamera(txt, st); if (laid !== txt) scene = parseScene(laid).scene;
      return { scene, warnings: r.warnings, raw: txt };
    } catch (e) {
      const quarantined = quarantine(st, txt);
      return { scene: null, error: e instanceof Error ? e.message : 'unreadable', warnings: [], raw: txt, quarantined, held: !quarantined };
    }
  }
  static loadLocal(storage?: Storage): Scene | null {
    try {
      const txt = (storage ?? storageOf())?.getItem(STORAGE_KEY);
      return txt ? parseScene(withCamera(txt, storage ?? storageOf())).scene : null;
    } catch { return null; }
  }
}
