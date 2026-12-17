// QA40 (R373): the System Evaluation, a large popup behind ?checkmgr (Nathan 12-15: "full size screen or a popup window that takes up the majority of the screen",
// "clean visuals with minimal words organized into tabs", a fix button each or fix all, and a confirm screen saying what it will do and what it costs).
// It reads ChecksModel.system (scene/issues). Habitat and Notes stay beside it until the cut-over step.
import { useMemo, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { ChecksModel } from './logic/checks';
import { systemView, shortOf, consequenceOf, sumConsequences, combinePlans, fixesOfIssues, type AreaView } from './logic/systemEval';
import type { FixPlan } from './logic/noteFixes';
import type { TankSetup } from '../scene/types';
import type { UserProfile } from '../demand/types';
import { Icon, Meter } from './ui';
import type { IconName } from './icons';
import type { Area } from '../scene/issues/model';
import { Who } from './drawers';

/** the same icons the left menu uses for the same things */
const AREA_ICON: Record<Area | 'gauges', IconName> = { plants: 'plants', animals: 'animals', equipment: 'gear', tank: 'tank', water: 'drop', care: 'prefs', climate: 'sun', gauges: 'limits' };
const WORD = { red: 'Red', yellow: 'Yellow', grey: 'Tip' } as const;
const usd = (v: number) => `${v < 0 ? '-' : '+'}$${Math.abs(Math.round(v)).toLocaleString('en-US')}`;
const mins = (v: number) => `${v < 0 ? '-' : '+'}${Math.abs(Math.round(v))} min/week`;

export interface SystemHost { S: TankSetup; P: UserProfile; active: number; onFix: (p: FixPlan) => void; /** R386: with the Keep tree on, Fix all judges each plan on its own and names the ones a kept item blocks */ onFixMany?: (ps: FixPlan[], release?: ReadonlyMap<FixPlan, readonly string[]>) => void; /** R386 C3: why a plan is blocked by a keep right now (with `release` already released); undefined = allowed */ judge?: (p: FixPlan, release: readonly string[]) => { words: string; names: string[]; targets: string[] } | undefined; /** R386 C3: the Keep card, shown in the confirm so a kept item can be released without leaving it */ renderKeep?: (open: boolean, onOpen: (open: boolean) => void, onChange: () => void) => ComponentChildren; onClose: () => void }

function Confirm({ plans, host, title, onNo }: { plans: FixPlan[]; host: SystemHost; title: string; onNo: () => void }) {
  /** R386 C3: the keeps each plan has been told to release (Release X, then checked again); a plan a keep blocks starts unticked */
  const [rel, setRel] = useState<string[][]>(() => plans.map(() => [])), [relNames, setRelNames] = useState<string[][]>(() => plans.map(() => []));
  const [kOpen, setKOpen] = useState(false), [ver, setVer] = useState(0);
  const block = useMemo(() => plans.map((p, n) => host.judge?.(p, rel[n])), [plans, rel, ver]);
  const [on, setOn] = useState<boolean[]>(() => plans.map(p => !host.judge?.(p, [])));
  const cons = useMemo(() => plans.map(p => consequenceOf(host.S, p, host.P, host.active)), [plans]);
  const okAt = (n: number) => on[n] && !block[n];
  const chosen = plans.filter((_, n) => okAt(n)), total = sumConsequences(cons.filter((_, n) => okAt(n)));
  const release = () => { const m = new Map<FixPlan, readonly string[]>(); plans.forEach((p, n) => { if (okAt(n) && rel[n].length) m.set(p, rel[n]); }); return m; };
  const go = () => { if (!chosen.length) return; if (host.onFixMany) host.onFixMany(chosen, release()); else host.onFix(chosen.length === 1 ? chosen[0] : combinePlans(chosen)); onNo(); };
  return (
    <div class="sysconfirm" role="alertdialog" aria-label={title} data-confirm>
      <div class="sysconfirm-card">
        <h3>{title}</h3>
        <div class="cap">What it will do</div>
        <ul class="sysdo">{plans.map((p, n) => (
          <li>{plans.length > 1 ? <label><input type="checkbox" checked={okAt(n)} disabled={!!block[n]} onChange={() => setOn(on.map((v, k) => k === n ? !v : v))} /> <b>{p.label}</b></label> : <b>{p.label}</b>}
            <div class="hint">{p.describe}</div>
            {block[n] ? <div class="hint warn" role="alert" data-blocked>Not possible: {block[n]!.words}.{block[n]!.targets.length ? <> <button type="button" class="btn sm" data-release onClick={() => { setRel(rel.map((r, k) => k === n ? [...new Set([...r, ...block[n]!.targets])] : r)); setRelNames(relNames.map((r, k) => k === n ? [...new Set([...r, ...block[n]!.names])] : r)); setOn(on.map((v, k) => k === n ? true : v)); }}>Release {block[n]!.names.join(' and ')}, then check again</button></> : null}</div>
              : rel[n].length ? <div class="hint" data-releasing>Releases {relNames[n].join(' and ')} when you confirm; undo puts it back.</div> : null}
            {cons[n].known ? <div class="hint sysc">{usd(cons[n].setup)} to buy · {usd(cons[n].upkeep)}/month · {mins(cons[n].minutes)}</div> : null}</li>
        ))}</ul>
        <div class="cap">What it costs you</div>
        <div class="systotal" data-total>{total.known ? <><b>{usd(total.setup)}</b> to buy · <b>{usd(total.upkeep)}</b>/month · <b>{mins(total.minutes)}</b></> : 'The cost could not be worked out.'}</div>
        <div class="hint">Prices are our guesses; you can enter your own in the Cost screen. It is one undo step.</div>
        {host.renderKeep ? host.renderKeep(kOpen, setKOpen, () => setVer(v => v + 1)) : null}
        <div class="sysbtns"><button type="button" class="btn" onClick={onNo}>Cancel</button><button type="button" class="btn primary" data-confirm-go disabled={!chosen.length} onClick={go}>Confirm{chosen.length > 1 ? ` (${chosen.length})` : ''}</button></div>
      </div>
    </div>
  );
}

function Card({ i, m, ask }: { i: AreaView['issues'][number]; m: ChecksModel; ask: (p: FixPlan[], t: string) => void }) {
  return (
    <div class={`sevcard ${i.severity}`} data-sev={i.severity} data-issue={i.id}>
      <span class="sevicon" aria-hidden="true"><Icon name={AREA_ICON[i.area]} /></span>
      <div class="sevtext">
        <div class="sevmsg">{shortOf(i, m)}</div>
        {i.why ? <details class="sevwhy"><summary>Why</summary><div class="hint">{i.why.text}</div>{i.why.how.length ? <ul class="dlist">{i.why.how.map(h => <li>{h}</li>)}</ul> : null}</details> : null}
        {i.who?.length ? <div class="sevwho">{i.who.map(w => <span class="sevchip">{w}</span>)}</div> : null}
      </div>
      <span class="sevword">{WORD[i.severity]}</span>
      {!i.fix && i.noFix ? <span class="sevnofix" title={i.noFix} data-nofix>{i.noFix}</span> : null}
      {i.fix ? <button type="button" class="btn primary sevgo" data-fix={i.fix.kind} onClick={() => ask([i.fix!], i.fix!.label)}>Fix</button> : null}
    </div>
  );
}

export function SystemModal({ m, host }: { m: ChecksModel; host: SystemHost }) {
  const v = useMemo(() => m.system ? systemView(m.system, m) : null, [m]);
  const [tab, setTab] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ plans: FixPlan[]; title: string } | null>(null);
  if (!v) return null;
  const current = tab ?? (v.areas.find(a => a.red + a.yellow)?.area ?? 'gauges');
  const area = v.areas.find(a => a.area === current);
  const allFixes = fixesOfIssues(v.areas.flatMap(a => a.issues)), tabFixes = area ? fixesOfIssues(area.issues) : [];
  const ask = (plans: FixPlan[], title: string) => setConfirm({ plans, title });
  const gauges = m.habitat.bars;
  return (
    <div class="sysmodal-back" onClick={e => { if (e.target === e.currentTarget) host.onClose(); }}>
      <div class="sysmodal" role="dialog" aria-modal="true" aria-label="System Evaluation" data-system-modal>
        <div class="sysmodal-head">
          <div><h2>System Evaluation</h2><div class="sysverdict" data-verdict>{v.verdict}</div><div class="sysmini"><span class="sevchip red">{v.red} red</span><span class="sevchip yellow">{v.yellow} yellow</span></div></div>
          <div class="sysmodal-actions">
            {allFixes.length > 1 ? <button type="button" class="btn primary" data-fixall="all" onClick={() => ask(allFixes, `Fix everything (${allFixes.length})`)}>Fix all ({allFixes.length})</button> : null}
            <button type="button" class="btn icon ghost" aria-label="Close" title="Close (Esc)" onClick={host.onClose}><Icon name="x" /></button>
          </div>
        </div>
        <div class="systabs" role="tablist" aria-label="Areas">
          {v.areas.map(a => <button type="button" role="tab" aria-selected={current === a.area} class={`systab ${a.worst}${current === a.area ? ' on' : ''}`} data-tab={a.area} onClick={() => setTab(a.area)}><Icon name={AREA_ICON[a.area]} /><span class="tabname">{a.title}</span>{a.red + a.yellow ? <span class="bdg">{a.red + a.yellow}</span> : null}</button>)}
          {gauges.length ? <button type="button" role="tab" aria-selected={current === 'gauges'} class={`systab${current === 'gauges' ? ' on' : ''}`} data-tab="gauges" onClick={() => setTab('gauges')}><Icon name={AREA_ICON.gauges} /><span class="tabname">Gauges</span></button> : null}
        </div>
        <div class="sysbody" role="tabpanel">
          {current === 'gauges' ? gauges.map(b => (
            <div class="dbar"><div class="drow"><span>{b.label}</span><b>{b.bar.text}</b></div><Meter fill={b.bar.fill} tone={b.tone} label={b.label} ticks={b.key === 'water'} />
              {b.topLines.length ? <ul class="dlist">{b.topLines.map(t => <li>{t}</li>)}</ul> : null}{b.room?.headroom ? <div class="hint">{b.room.headroom}</div> : null}<Who b={b} /></div>
          )) : area ? (
            <>
              {area.issues.length ? area.issues.map(i => <Card i={i} m={m} ask={ask} />) : <div class="sysempty">Nothing to fix here.</div>}
              {tabFixes.length > 1 ? <div class="sysfoot"><button type="button" class="btn" data-fixall={area.area} onClick={() => ask(tabFixes, `Fix all in ${area.title} (${tabFixes.length})`)}>Fix all in {area.title} ({tabFixes.length})</button></div> : null}
            </>
          ) : null}
          {v.tips ? <div class="hint systips">{v.tips} tip{v.tips === 1 ? '' : 's'} not counted. They stay, with the rest of the care notes.</div> : null}
        </div>
        {confirm ? <Confirm plans={confirm.plans} title={confirm.title} host={host} onNo={() => setConfirm(null)} /> : null}
      </div>
    </div>
  );
}
