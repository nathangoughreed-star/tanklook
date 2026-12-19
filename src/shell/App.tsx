// UI2 shell step 1 (lane S1, 2026-11-13): header, rail, panel host, the existing viewer, the view cluster, the check bar and
// the right drawer (screen map §2a, §5, §6). Every later shell step adds a section body or a drawer to this frame.
import type { ComponentChildren } from 'preact';
import { PlantingBar } from './planting';
import { setAtPlanting } from './logic/planting';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Store } from '../scene/store';
import type { TankSetup } from '../scene/types';
import { loadLibrary } from '../scene/customTanks';
import { TankSection, TankPicker, pickerPending, type MakerHow } from './tank';
import type { MakerInit } from './maker';
import { lazyC } from './lazy';
import { startSpec, specOfEntry } from './logic/tank';
import type { UserProfile } from '../demand';
import { propCostOn } from '../scene/propcostFlag';
import { proposalCost, onProposalView, proposalOnView, ideaUpdate, type PropCost } from './logic/propCost';
import type { Proposal } from '../scene/proposal';
import { checksModel, CHECKS, type CheckId, type ChecksModel } from './logic/checks';
import { closeLightMap } from './logic/lighting';
import { applyPlan, applyBundle, bundleBlockers, bundleClears, type ApplyPlan } from './logic/deals';
import { applyFix, applyFixes, judgePlan, refusalWords } from './logic/keepFix';
import { KeepCard } from './keepTree';
import { keepTreeOn } from '../scene/keepFlag';
import { isSalt } from '../scene/stockEdit';
import { SECTIONS, PHONE_TABS, MORE, COMES_IN, sectionOf, titleOf, railClick, escape, type SectionId } from './logic/sections';
import type { Viewer } from '../render/viewer';
import { Drawer } from './drawers';
import { SystemModal } from './systemEval';
import { checkMgrOn } from '../scene/issues/checkmgr';
import { evaluateTank } from '../scene/issues/evaluate';
import { systemEvaluation } from '../scene/issues/merge';
import { ViewCluster } from './view';
import { PlumbSwitch, PlumbingView } from './plumbing';
import { FsExit, useFs } from './fullscreen';
import { FishLabel, OPEN_CHECK } from './fishLabel';
import { exitWatch, onWatchChange, watchOn } from './watch';
// AI1 / R299: the assistant panel is an opt-in experiment: its chunk loads only when the URL carries ?assistant, and it draws only while the local bridge answers
const AssistantPanel = lazyC(() => import('./assistant'), m => m.AssistantPanel, 'the assistant', true);
const SettingsSection = lazyC(() => import('./settings'), m => m.SettingsSection, 'Settings');
const PrintSection = lazyC(() => import('./print'), m => m.PrintSection, 'Print');
const PrintPaper = lazyC(() => import('./print'), m => m.PrintPaper, 'the print preview', true);
import { AnimalsSection, SelectionDrawer, pickable } from './animals';
import { ScapeBars, pickItems } from './scape';
const ScapeWorkspace = lazyC(() => import('./scapeWs'), m => m.ScapeWorkspace, 'the scape workspace', true);
const SectionWorkspace = lazyC(() => import('./sectionWs'), m => m.SectionWorkspace, 'this workspace', true);
import { isWorkspace } from './logic/workspace';
import { PlantsSection } from './plants';
import { Icon, Pill } from './ui';
import { ProjectName, FileMenu, FileLayer, type Files } from './files';
import { IdeasButton } from './ideasButton';
const DiscoverSection = lazyC(() => import('./discover'), m => m.DiscoverSection, 'Discover');
const AnimalDoor = lazyC(() => import('./discover'), m => m.AnimalDoor, 'the animal chooser', true);
import { ChecklistDock } from './checklist';
import { ANIMAL_DOOR_EVENT, PICKER_EVENT } from './start';
import { landing, landingOnEmit, LANDED_EVENT } from './logic/start';
import { getResult, setResult, subscribeResult } from './logic/result';
import { ResultCard } from './result';
import { BuildingBar } from './loading';
import { QualityNotice } from './qualityNotice';
import { resetChecklist, nextUndoneSection } from './logic/checklist';
const ConstraintsSection = lazyC(() => import('./constraints'), m => m.ConstraintsSection, 'Constraints');
const PreferencesSection = lazyC(() => import('./prefs'), m => m.PreferencesSection, 'Preferences');
const Maker = lazyC(() => import('./maker'), m => m.Maker, 'the Maker', true);
import { EquipmentSection } from './equipment';
import { OPEN_EVENT, openSection } from './open';
import { keepingSelection } from './clickOpen';
import { scopeOf } from './logic/discoverLite';
import type { Tab } from '../scene/scope';
import { CompareButtons, CompareLayer, CompareStrip, CompareDrawer, EditingBar } from './compare';

export interface AppProps {
  store: Store;
  /** the viewer's host (canvas inside), built once by boot.ts and moved into the view area */
  viewHost: HTMLElement;
  profile: () => UserProfile;
  save: () => void;
  /** the viewer's view-only preview (picker rows, the maker's scratch tank); null = the scene itself */
  preview: (S: TankSetup | null) => void;
  /** the file menu's controller (files.tsx), built by boot.tsx */
  files: Files;
  /** the viewer (built after the first render, so read on demand) */
  viewer: () => Viewer | undefined;
}

/** Re-render on every store change; `slow` (the engines) only once the scene settles, as the old cost panel does. */
function useStore(store: Store) {
  const [, setN] = useState(0);
  const [slowN, setSlowN] = useState(0);
  useEffect(() => {
    let t = 0;
    const off = store.subscribe(kind => {
      setN(n => n + 1);
      landingOnEmit(kind, store.loadedBy);   // B-8: undo / redo hands the visitor their own tank back
      if (kind === 'load' && store.loadedBy === 'replace') resetChecklist();   // NT1: a New or opened project shows the Get started card again
      if (kind === 'view' || kind === 'select') return;
      clearTimeout(t); t = window.setTimeout(() => setSlowN(n => n + 1), 150);
    });
    return () => { off(); clearTimeout(t); };
  }, [store]);
  return slowN;
}

const PHONE = '(max-width: 699px)';
function usePhone() {
  const [m, setM] = useState(() => matchMedia(PHONE).matches);
  useEffect(() => { const q = matchMedia(PHONE), f = () => setM(q.matches); q.addEventListener('change', f); return () => q.removeEventListener('change', f); }, []);
  return m;
}

function Header({ store, files, saved, phone, checks, view }: { store: Store; files: Files; saved: boolean; phone: boolean; /** HB1: the check bar's items, then the View cluster, live in the header row */ checks?: ComponentChildren; view?: ComponentChildren }) {
  return (
    <header class="apphead">
      {phone ? null : <span class="brand">TankLook</span>}
      <ProjectName store={store} files={files} saved={saved} phone={phone} />
      <span class="grow" />
      {checks}
      <span class="grow" />
      {view}
      <button type="button" class="btn icon ghost" title="Undo (Ctrl+Z)" aria-label="Undo" disabled={!store.canUndo} onClick={() => store.undo()}><Icon name="undo" /></button>
      <button type="button" class="btn icon ghost" title="Redo (Ctrl+Y)" aria-label="Redo" disabled={!store.canRedo} onClick={() => store.redo()}><Icon name="redo" /></button>
      <button type="button" class="btn sm" title="Save in this browser (Ctrl+S)" onClick={() => files.save()}><Icon name="save" />{phone ? null : <span class="lb"> Save</span>}</button>
      <FileMenu files={files} />
    </header>
  );
}

function Rail({ open, onPick, salt }: { open: SectionId | null; onPick: (id: SectionId) => void; salt: boolean }) {
  const btn = (id: SectionId) => { const s = { ...sectionOf(id), title: titleOf(id, salt) }; return (
    <button type="button" class={`ritem${open === id ? ' on' : ''}`} aria-pressed={open === id} title={open === id ? `Fold the ${s.title} panel` : s.title} onClick={() => onPick(id)}>
      <span class="ic"><Icon name={s.icon} /></span>{s.title}
    </button>
  ); };
  return (
    <nav class="rail" aria-label="Sections">
      {SECTIONS.filter(s => !s.bottom).map(s => <>{s.gap ? <div class="rsep" /> : null}{btn(s.id)}</>)}
      <div class="sp" />
      {SECTIONS.filter(s => s.bottom).map(s => btn(s.id))}
    </nav>
  );
}

function TabBar({ open, onPick, salt }: { open: SectionId | 'more' | null; onPick: (id: SectionId | 'more') => void; salt: boolean }) {
  return (
    <nav class="tabbar" aria-label="Sections">
      {PHONE_TABS.map(id => { const s = sectionOf(id); return <button type="button" class={open === id ? 'on' : ''} onClick={() => onPick(id)}><Icon name={s.icon} />{titleOf(id, salt)}</button>; })}
      <button type="button" class={open === 'more' || (open && MORE.includes(open as SectionId)) ? 'on' : ''} onClick={() => onPick('more')}><Icon name="more" />More</button>
    </nav>
  );
}

interface TankHost { store: Store; picker: boolean; setPicker: (on: boolean) => void; /** a tank was chosen: back to the main view */ leave: () => void; maker: (h: MakerHow) => void; preview: (S: TankSetup | null) => void; libN: number }
interface S8Host { store: Store; profile: () => UserProfile; getViewer: () => Viewer | undefined; phone: boolean }
interface S5Host { onSurprise: () => void }
interface DiscHost { scope: Tab[] | undefined; onScope: (t: Tab[] | undefined) => void; say: (t: string, bad?: boolean) => void }
function Panel({ id, more, salt, onPick, onClose, tank, s8, disc, s5 }: { id: SectionId | null; more: boolean; salt: boolean; onPick: (id: SectionId) => void; onClose: () => void; tank: TankHost; s8: S8Host; disc: DiscHost; s5: S5Host }) {
  if (more) return (
    <section class="panel" aria-label="More sections">
      <div class="sec-head"><h2>More</h2><button type="button" class="btn icon ghost" aria-label="Close" onClick={onClose}><Icon name="x" /></button></div>
      <div class="sec-body">{MORE.map(m => { const s = sectionOf(m); return <button type="button" class="card media morerow" onClick={() => onPick(m)}><span class="ic"><Icon name={s.icon} /></span><span class="t">{titleOf(m, salt)}</span><Icon name="chev" /></button>; })}</div>
    </section>
  );
  if (!id || isWorkspace(id)) return null;   // WS2 / WS3: a workspace section draws itself next to the viewer (see WsBody in App), not as a side panel
  const s = sectionOf(id);
  if (id === 'tank' && tank.picker) return <TankPicker store={tank.store} preview={tank.preview} onClose={() => tank.setPicker(false)} onChosen={tank.leave} onMaker={tank.maker} libN={tank.libN} />;
  if (id === 'tank') return (
    <section class="panel" aria-label="Tank">
      <div class="sec-head"><h2>Tank</h2><button type="button" class="btn icon ghost" title="Fold the panel (Esc)" aria-label="Fold the panel" onClick={onClose}><Icon name="x" /></button></div>
      <div class="sec-body"><TankSection store={tank.store} onPicker={() => tank.setPicker(true)} onMaker={tank.maker} libN={tank.libN} /></div>
    </section>
  );
  if (id === 'animals') return (
    <section class="panel" aria-label="Animals">
      <div class="sec-head"><h2>Animals</h2><button type="button" class="btn icon ghost" title="Fold the panel (Esc)" aria-label="Fold the panel" onClick={onClose}><Icon name="x" /></button></div>
      <div class="sec-body"><AnimalsSection store={s8.store} getViewer={s8.getViewer} /></div>
    </section>
  );
  if (id === 'plants') return (
    <section class="panel" aria-label={s.title}>
      <div class="sec-head"><h2>{s.title}</h2><button type="button" class="btn icon ghost" title="Fold the panel (Esc)" aria-label="Fold the panel" onClick={onClose}><Icon name="x" /></button></div>
      <div class="sec-body"><PlantsSection store={s8.store} getViewer={s8.getViewer} /></div>
    </section>
  );
  if (id === 'equipment') return (
    <section class="panel" aria-label="Equipment">
      <div class="sec-head"><h2>Equipment</h2><button type="button" class="btn icon ghost" title="Fold the panel (Esc)" aria-label="Fold the panel" onClick={onClose}><Icon name="x" /></button></div>
      <div class="sec-body"><EquipmentSection store={s8.store} units={s8.store.scene.units} /></div>
    </section>
  );
  if (id === 'print' || id === 'settings') return (
    <section class={`panel${id === 'print' ? ' printpanel' : ''}`} aria-label={s.title}>
      <div class="sec-head"><h2>{s.title}</h2>{id === 'print' ? <span class="hint printsub">one page builder, three presets</span> : null}<button type="button" class="btn icon ghost" title="Fold the panel (Esc)" aria-label="Fold the panel" onClick={onClose}><Icon name="x" /></button></div>
      <div class="sec-body">{id === 'print' ? <PrintSection {...s8} /> : <SettingsSection store={s8.store} getViewer={s8.getViewer} />}</div>
    </section>
  );
  if (id === 'constraints' || id === 'preferences') return (
    <section class="panel" aria-label={s.title}>
      <div class="sec-head"><h2>{s.title}</h2><button type="button" class="btn icon ghost" title="Fold the panel (Esc)" aria-label="Fold the panel" onClick={onClose}><Icon name="x" /></button></div>
      <div class="sec-body">{id === 'constraints' ? <ConstraintsSection store={s8.store} profile={s8.profile} /> : <PreferencesSection store={s8.store} onSurprise={s5.onSurprise} />}</div>
    </section>
  );
  if (id === 'discover') return (
    <section class="panel" aria-label="Discover">
      <div class="sec-head"><h2>Discover</h2><button type="button" class="btn icon ghost" title="Fold the panel (Esc)" aria-label="Fold the panel" onClick={onClose}><Icon name="x" /></button></div>
      <div class="sec-body"><DiscoverSection store={s8.store} getViewer={s8.getViewer} profile={s8.profile} phone={s8.phone} {...disc} /></div>
    </section>
  );
  return (
    <section class="panel" aria-label={s.title}>
      <div class="sec-head"><h2>{s.title}</h2><button type="button" class="btn icon ghost" title="Fold the panel (Esc)" aria-label="Fold the panel" onClick={onClose}><Icon name="x" /></button></div>
      <div class="sec-body"><div class="empty"><Icon name={s.icon} /><div>{s.title} moves here in shell step {COMES_IN[id]}.</div><div class="hint">Until then the current app (without <code>?ui=2</code>) has it.</div></div></div>
    </section>
  );
}

/** WS3: the workspace body of Tank, Plants, Animals and Equipment: the section's own component, wide. */
function WsBody({ id, tank, s8 }: { id: SectionId; tank: TankHost; s8: S8Host }) {
  if (id === 'tank') return tank.picker ? <TankPicker store={tank.store} preview={tank.preview} onClose={() => tank.setPicker(false)} onChosen={tank.leave} onMaker={tank.maker} libN={tank.libN} /> : <TankSection store={tank.store} onPicker={() => tank.setPicker(true)} onMaker={tank.maker} libN={tank.libN} />;
  if (id === 'animals') return <AnimalsSection store={s8.store} getViewer={s8.getViewer} />;
  if (id === 'plants') return <PlantsSection store={s8.store} getViewer={s8.getViewer} />;
  return <EquipmentSection store={s8.store} units={s8.store.scene.units} />;
}

function CheckBar({ m, on, onPick, head, pc, previewing }: { m: ChecksModel; on: CheckId | null; onPick: (id: CheckId) => void; head?: boolean; pc?: PropCost | null; previewing?: boolean }) {
  const c = (id: CheckId, body: ComponentChildren) => (
    <button type="button" class={`check${on === id ? ' on' : ''}`} aria-pressed={on === id} title={id === 'system' ? 'System Evaluation' : CHECKS.find(x => x.id === id)!.title} onClick={() => onPick(id)}>{body}</button>
  );
  const bar = (
    <div class={`checkbar${head ? ' head' : ' glass'}`} role="toolbar" aria-label="Checks">
      {m.system ? <>{c('system', <><span class="lb">System Evaluation </span><Pill tone={m.system.counts.red ? 'bad' : m.system.counts.yellow ? 'warn' : 'ok'}>{m.system.counts.red || m.system.counts.yellow ? `${m.system.counts.red ? `${m.system.counts.red} red` : ''}${m.system.counts.red && m.system.counts.yellow ? ' · ' : ''}${m.system.counts.yellow ? `${m.system.counts.yellow} yellow` : ''}` : 'all clear'}</Pill></>)}<div class="vsep" /></> : null}
      {m.system ? null : <>{c('habitat', <><span class="lb">Habitat </span><Pill tone={m.habitat.pill.tone}>{m.habitat.pill.word}</Pill></>)}<div class="vsep" /></>}
      {c('cost', m.cost && pc ? <><span class="pcfull"><span class="lb">This tank now </span><b>{m.cost.setup}</b><span class="dim"> · {m.cost.monthly} · {m.cost.minutes}</span><span class="lb"> · With this idea </span><b>{pc.setup}</b><span class="dim"> · {pc.monthly} · {pc.minutes} ({pc.dSetup}, {pc.dMonthly}, {pc.dMinutes})</span></span><span class="pccompact" title={`Now ${m.cost.setup}; with this idea ${pc.setup} (${pc.dSetup}), ${pc.monthly}, ${pc.minutes}`}>{m.cost.setup} → <b>{pc.setup}</b></span></> : m.cost ? <><b>{m.cost.setup}</b>{m.cost.bundle?.more ? <span class="dim kitpart" title={m.cost.bundleNote}> (kit {m.cost.bundle.price})</span> : null}<span class="dim"> · {m.cost.monthly} · {m.cost.minutes}</span>{previewing ? <span class="dim" data-cost-current title="A Discover idea is on view. This is the cost of the design you have now; Apply would change it."> (current design)</span> : null}</> : <span class="dim">No price yet</span>)}<div class="vsep" />
      {c('water', <><Icon name="drop" /> {m.water.temp} <Pill tone={m.water.pill.tone}>{m.water.pill.word}</Pill></>)}{m.system ? null : <div class="vsep" />}
      {m.system ? null : c('notes', <><Icon name="note" /><span class="lb"> Notes</span> <Pill tone={m.notes.tone}>{m.notes.count}</Pill></>)}
    </div>
  );
  return head ? bar : <div class="ov checkwrap">{bar}</div>;
}

export function App({ store, viewHost, profile, preview, files, viewer }: AppProps) {
  const slow = useStore(store);
  const phone = usePhone();
  const fs = useFs();
  const [watching, setWatching] = useState(watchOn());
  useEffect(() => onWatchChange(() => setWatching(watchOn())), []);
  useEffect(() => { if (!fs.tankOnly) exitWatch(); }, [fs.tankOnly]); // the bare tank ended some other way: so does Watch
  useEffect(() => { const f = () => { setSection(null); setMore(false); setDrawer('habitat'); }; addEventListener(OPEN_CHECK, f); return () => removeEventListener(OPEN_CHECK, f); }, []); // BR2: the tap label's "See the stocking check"
  const [section, setSection] = useState<SectionId | null>(phone || landing.untouched || landing.welcome ? null : 'tank');
  const [more, setMore] = useState(false);
  const [drawer, setDrawer] = useState<CheckId | 'selection' | null>(null);
  const [saved, setSaved] = useState(true);
  const [picker, setPicker] = useState(false);
  const [maker, setMaker] = useState<MakerInit | null>(null);
  const [libN, setLibN] = useState(0);
  const [scope, setScope] = useState<Tab[] | undefined>(undefined);   // S10: "Ideas for Plants" scopes Discover
  const [plumb, setPlumb0] = useState(() => { try { return localStorage.getItem('tanklook.plumbView') === 'on'; } catch { return false; } });   // PB1: the Plumbing view over the viewer; PB3: remembered per browser, one state for the viewer switch and the Equipment workspace's toggle
  const setPlumb = (v: boolean) => { setPlumb0(v); try { localStorage.setItem('tanklook.plumbView', v ? 'on' : 'off'); } catch { /* not remembered */ } };
  const [, bumpResult] = useState(0);
  useEffect(() => subscribeResult(() => bumpResult(n => n + 1)), []);
  const result = landing.untouched ? getResult() : null;   // FD: the result card shows until the first edit
  useEffect(() => { if (result) { setSection(null); setPicker(false); setMore(false); setDrawer(null); } }, [result]);   // full-width: no panel open behind it
  useEffect(() => { const f = () => { setSection(null); setPicker(false); setMore(false); setDrawer(null); }; addEventListener(LANDED_EVENT, f); return () => removeEventListener(LANDED_EVENT, f); }, []);   // EV1: a door landed the visitor in a tank: fold the panel
  const [door, setDoor] = useState(false);   // S10: the start door "From an animal I want"
  useEffect(() => { const f = () => setDoor(true); addEventListener(ANIMAL_DOOR_EVENT, f); return () => removeEventListener(ANIMAL_DOOR_EVENT, f); }, []);   // SS1: the Start sheet's animal door
  useEffect(() => { const f = () => { setMore(false); setSection('tank'); setPicker(true); if (phone) setDrawer(null); }; addEventListener(PICKER_EVENT, f); return () => removeEventListener(PICKER_EVENT, f); }, [phone]);   // FD: the landing's Build my own and I already have a tank doors open the tank picker
  const openMaker = (h: MakerHow) => {
    const lib = loadLibrary();
    if (h.how === 'lib') { const e = lib.find(x => x.id === h.id); if (e) setMaker({ spec: specOfEntry(e), libId: e.id }); }
    else setMaker(startSpec(store.tank, h.how, lib));
  };
  const viewRef = useRef<HTMLElement>(null);
  // step 9: Compare = the Store's two tanks; each side gets its own checks (phone: one side's at a time)
  const split = store.scene.tanks.length > 1, [cmpSide, setCmpSide] = useState(0);
  const models = useMemo(() => split ? [0, 1].map(i => checksModel(store.scene.tanks[i], i, store.scene.units, profile())) : [], [slow, store, split]);
  const model = useMemo(() => {
    const m = checksModel(store.tank, store.scene.active, store.scene.units, profile());
    if (checkMgrOn()) try { m.system = systemEvaluation(evaluateTank(store.scene, store.scene.active, { units: store.scene.units, P: profile() }), store.scene, store.scene.active); } catch { /* the old surfaces still work */ }   // QA40: ?checkmgr only
    return m;
  }, [slow, store]);
  // QA20 (?propcost): the proposal on view (Discover) priced as Apply will price it; null with the flag off, so nothing else changes
  const [onView, setOnView] = useState<Proposal | null>(null);
  const keepIdea = useRef(false);   // QA28: opening the cost drawer on a phone closes Discover, which clears the proposal on view; the drawer keeps it until it closes or a new one is shown
  useEffect(() => onProposalView(p => { const r = ideaUpdate(p, keepIdea.current); keepIdea.current = r.keep; if (r.set) setOnView(p); }), []);
  useEffect(() => { if (drawer !== 'cost' && keepIdea.current) { keepIdea.current = false; setOnView(proposalOnView()); } }, [drawer]);   // the cost drawer closed: back to whatever Discover really has on view (nothing, once it is closed)
  const propCost = useMemo(() => propCostOn() && onView ? proposalCost(store, onView, profile()) : null, [slow, store, onView]);

  useEffect(() => { if (!maker) viewRef.current?.prepend(viewHost); }, [viewHost, maker]);
  // step 4: animals can be picked in the view while Animals is open; picking one opens the Selection drawer, clearing it closes it
  useEffect(() => { if (section !== 'equipment') closeLightMap(store); }, [section, store]); // the light map lives in Equipment (R86)
  useEffect(() => { pickable.fish = section === 'animals'; if (section !== 'animals' && !keepingSelection() && !(phone && section === null && store.selId != null)) store.select(null); }, [section, store]);
  // step 7: pieces can be picked in the view while Scape (hardscape, decor) or Plants (plants, corals) is open
  useEffect(() => { pickItems.sec = section === 'scape' ? 'hardscape' : section === 'plants' ? 'plants' : null; if (section !== 'scape' && section !== 'plants') { if (!keepingSelection() && !(phone && section === null && store.selId != null)) store.select(null); store.setBrush({ on: false, target: null }); } }, [section, store]);
  useEffect(() => store.subscribe(kind => {
    if (kind !== 'select') return;
    if (store.selId != null) { setDrawer('selection'); if (phone) { setSection(null); setMore(false); } } else setDrawer(d => (d === 'selection' ? null : d));
  }), [store, phone]);
  // the saved dot: off from an edit until its autosave (boot.ts) lands
  useEffect(() => store.subscribe(kind => { if (kind !== 'select') setSaved(false); }), [store]);
  useEffect(() => { const f = () => setSaved(true); addEventListener('ui2:saved', f); return () => removeEventListener('ui2:saved', f); }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement | null)?.closest?.('input, textarea, select');
      if (maker) return; // the maker handles its own Esc (Cancel)
      if (e.key === 'Escape' && picker && section === 'tank') { setPicker(false); return; }
      if (e.key === 'Escape') { const n = escape({ drawer, section }); setDrawer(n.drawer as CheckId | 'selection' | null); if (drawer === 'selection') store.select(null); setSection(n.section); setMore(false); return; }
      if (typing || !(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); store.undo(); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); store.redo(); } else if (k === 's') { e.preventDefault(); files.save(); }
    };
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey);
  }, [drawer, section, store, files, maker, picker]);

  // SC: the one "open a section (at a group)" event, sent by openSection (limit lines, Cost drawer, Equipment)
  useEffect(() => { const f = (e: Event) => { const d = (e as CustomEvent<{ section?: SectionId }>).detail; if (d?.section) { setMore(false); setPicker(false); setSection(d.section); if (phone) setDrawer(null); } }; addEventListener(OPEN_EVENT, f); return () => removeEventListener(OPEN_EVENT, f); }, [phone]);

  const pick = (id: SectionId) => { setResult(null); setMore(false); setPicker(false); if (id === 'discover' && section !== 'discover') setScope(undefined); setSection(railClick(section, id)); if (phone) setDrawer(null); };
  const ideas = (id: SectionId) => { setScope(scopeOf(id)); setMore(false); setPicker(false); setSection('discover'); if (phone) setDrawer(null); };
  const tab = (id: SectionId | 'more') => { if (id === 'more') { setSection(null); setMore(!more); setDrawer(null); } else pick(id); };
  const check = (id: CheckId) => { if (propCostOn() && id === 'cost' && drawer !== id && onView) keepIdea.current = true; if (drawer === 'selection') store.select(null); setDrawer(drawer === id ? null : id); if (phone) { setSection(null); setMore(false); } };
  const ws = isWorkspace(section) && !more;   // WS2: the open section is a full-screen workspace
  const inEquipment = ws && section === 'equipment';   // R128: the Plumbing view and its toggle exist only while the Equipment workspace is open (the choice is remembered for next time)
  const panelOpen = (!!section && !ws) || more;
  const cmpDrawer = drawer === 'selection' ? null : drawer;
  const cls = ['ui2app', ws ? 'ws-on' : panelOpen ? 'panel-on' : 'panel-off', drawer ? 'drawer-on' : '', phone ? 'phone' : '', split ? 'split' : '', fs.tankOnly ? 'tankonly' : ''].filter(Boolean).join(' ');

  return (
    <div class={cls}>
      <Header store={store} files={files} saved={saved} phone={phone}
        checks={phone || split ? null : <CheckBar head m={model} on={drawer === 'selection' ? null : drawer} onPick={check} pc={propCost} previewing={!!onView} />}
        view={<ViewCluster store={store} getViewer={viewer} phone={phone} compare={<CompareButtons store={store} phone={phone} say={files.say} />} />} />
      {phone ? null : <Rail open={section} onPick={pick} salt={isSalt(store.tank)} />}
      <Panel id={section} more={more} salt={isSalt(store.tank)} onPick={pick} onClose={() => { setSection(null); setMore(false); setPicker(false); }} tank={{ store, picker, setPicker, leave: () => { setSection(null); setPicker(false); }, maker: openMaker, preview, libN }} s8={{ store, profile, getViewer: viewer, phone }} disc={{ scope, onScope: setScope, say: files.say }} s5={{ onSurprise: () => { setScope(undefined); setSection('discover'); } }} />
      {ws && section && section !== 'scape' ? <SectionWorkspace key={section} id={section} store={store} profile={profile} phone={phone} onDone={() => { pickerPending.choose?.(); setSection(null); setPicker(false); }} onIdeas={() => ideas(section)}><WsBody id={section} tank={{ store, picker, setPicker, leave: () => { setSection(null); setPicker(false); }, maker: openMaker, preview, libN }} s8={{ store, profile, getViewer: viewer, phone }} /></SectionWorkspace> : null}
      {ws && section === 'scape' ? <ScapeWorkspace store={store} getViewer={viewer} phone={phone} onDone={() => setSection(null)} onIdeas={() => ideas('scape')} /> : null}
      <IdeasButton section={more || ws ? null : section} onIdeas={ideas} />
      {split && panelOpen && !phone ? <EditingBar store={store} /> : null}
      <main class="viewer" ref={viewRef}>
        {section === 'print' && !phone ? <PrintPaper store={store} profile={profile} getViewer={viewer} /> : null}
        {split ? <CompareLayer store={store} models={models} drawer={cmpDrawer} onPick={check} phone={phone} say={files.say} /> : null}
        {plumb && inEquipment ? <PlumbingView store={store} phone={phone} /> : null}
        {split || !inEquipment ? null : <PlumbSwitch on={plumb} onChange={setPlumb} />}
        <BuildingBar />
        <QualityNotice />
        <PlantingBar store={store} getViewer={viewer} />
        {result ? <ResultCard store={store} model={model} result={result} onMine={() => { landing.untouched = false; setResult(null); pick(nextUndoneSection(store.tank)); }} onFix={to => { landing.untouched = false; setResult(null); openSection(to.section, to.group); }} onAnother={r => r.kind === 'example' ? void files.peekExample(r.i) : r.kind === 'animal' ? setDoor(true) : files.openStart()} /> : null}
        <ChecklistDock tank={store.tank} open={section} onOpen={pick} onAnimal={() => setDoor(true)} phone={phone} on={!result && !!section && !more} />
        <ScapeBars store={store} getViewer={viewer} />
      </main>
      {phone && !ws ? <div class="checkstrip">{split ? <CompareStrip store={store} models={models} side={cmpSide} setSide={setCmpSide} drawer={cmpDrawer} onPick={check} /> : <CheckBar m={model} on={drawer === 'selection' ? null : drawer} onPick={check} pc={propCost} previewing={!!onView} />}</div> : null}
      {drawer === 'system' && model.system ? <SystemModal m={model} host={{ S: store.tank, P: profile(), active: store.scene.active, onFix: p => void applyFix(store, p, files.say), onFixMany: keepTreeOn() ? (ps, rel) => void applyFixes(store, ps, files.say, rel) : undefined, judge: keepTreeOn() ? (p, rel) => judgePlan(store, p, rel) : undefined, renderKeep: keepTreeOn() ? (open, onOpen, onChange) => <KeepCard store={store} say={files.say} open={open} onOpen={onOpen} onChange={onChange} /> : undefined, onClose: () => setDrawer(null) }} /> : drawer === 'selection' ? <SelectionDrawer store={store} getViewer={viewer} onClose={() => setDrawer(d => (d === 'selection' ? null : d))} /> : drawer && split ? <CompareDrawer id={drawer} models={models} onClose={() => setDrawer(null)} /> : drawer ? <Drawer id={drawer} model={model} propNote={propCost ? `These figures are the tank as it is now. With the idea on view: ${propCost.setup} to set up, ${propCost.monthly}, ${propCost.minutes} (${propCost.dSetup}, ${propCost.dMonthly}, ${propCost.dMinutes}).` : undefined} onClose={() => setDrawer(null)} onFix={p => void applyFix(store, p, files.say)} bundle={{ plan: id => applyPlan(store.tank, profile(), id), apply: p => void applyBundle(store, p, files.say), ...(keepTreeOn() ? { blocked: (p: ApplyPlan) => { const v = bundleBlockers(store, p); return v.length ? refusalWords(store.tank, v) : undefined; }, clears: (p: ApplyPlan) => bundleClears(store.tank, p) } : {}) }} onShowPlanting={on => setAtPlanting(store, viewer(), on)} onPrice={(k, usd) => store.editTank(store.scene.active, t => { if (usd === undefined) { if (t.priceOverrides) { Reflect.deleteProperty(t.priceOverrides, k); if (!Object.keys(t.priceOverrides).length) Reflect.deleteProperty(t, 'priceOverrides'); } } else (t.priceOverrides ??= {})[k] = usd; })} onBuy={(v, n) => store.editTank(store.scene.active, t => { if (n === undefined) { if (t.plantBuy) { delete t.plantBuy[v]; if (!Object.keys(t.plantBuy).length) delete t.plantBuy; } } else (t.plantBuy ??= {})[v] = n; })} /> : null}
      {phone && !ws ? <TabBar open={more ? 'more' : section} onPick={tab} salt={isSalt(store.tank)} /> : null}
      <FileLayer store={store} files={files} />
      {door ? <AnimalDoor store={store} say={files.say} onClose={() => setDoor(false)} /> : null}
      {fs.tankOnly ? <FsExit full={fs.viaApi} /> : null}
      <FishLabel getViewer={viewer} watch={watching} />
      {new URLSearchParams(location.search).has('assistant') ? <AssistantPanel store={store} /> : null}
      {maker ? <Maker store={store} init={maker} viewHost={viewHost} getViewer={viewer} preview={preview} onEnd={() => { setMaker(null); setLibN(n => n + 1); }} /> : null}
    </div>
  );
}
