// UI2 shell step 1: the four check drawers, READ-ONLY (screen map §2a "Drawers"). They draw the view-models of logic/checks.ts;
// editing (Set my space, feeding, limits) comes with the sections that own those settings (§3: one home per setting).
import { useState } from 'preact/hooks';
import { atPlantingOn, onAtPlanting } from './logic/planting';
import type { LimitGroup } from './logic/constraints';
const openLimit = (group: LimitGroup) => openSection('constraints', group);   // was imported from ./constraints, which pulled the whole Constraints screen into the cold chunk (lane SZ1)
import { openSection } from './open';
import { DEAL_NOTE, type ApplyPlan } from './logic/deals';
import { goTargetOf, type FixPlan, type GoTarget } from './logic/noteFixes';
import type { ChecksModel, CheckId, HabitatView, CostView, WaterView, NotesView } from './logic/checks';
import { CHECKS } from './logic/checks';
import { Icon, Meter, Pill } from './ui';
import { useEffect, useState as useS } from 'preact/hooks';
import { aqView, aqCheck, onAq } from './logic/aq';
import type { TankSetup } from '../scene/types';
import { WhyPie } from './whyPie';

/** R117: "Fix it" takes the user to the section where the problem is fixed by hand. It navigates only: nothing is applied. */
function GoButton({ to, label = 'Fix it' }: { to: GoTarget; label?: string }) {
  return <button type="button" class="btn fixit" data-goto={`${to.section}:${to.group}`} title={`Open ${to.label}`} onClick={() => openSection(to.section, to.group)}>{label}</button>;
}

/** HV: the AqAdvisor Check lives here, under our own reasons (it was on the animals panel): our number first, theirs beside it. */
function AqRow({ S }: { S: TankSetup }) {
  const [, bump] = useS(0);
  useEffect(() => onAq(() => bump(n => n + 1)), []);
  const aq = aqView(S);
  if (!aq.show) return aq.note ? <div class="hint">{aq.note}</div> : null;
  return (
    <div class="aqrow"><span class="lbl">AqAdvisor</span>
      {aq.canCheck ? <button type="button" class="btn sm" disabled={aq.busy} title="Ask AqAdvisor for this tank's stocking level (one request; only when the site is up)" onClick={() => void aqCheck(S)}>Check</button> : null}
      <span class={aq.bad ? 'bad' : ''} role="status">{aq.text}</span>
      <a href={aq.url} target="_blank" rel="noopener" title="Open this tank and stocking in AqAdvisor's calculator for the full report">AqAdvisor ↗</a>
      {aq.note ? <div class="hint">{aq.note}</div> : null}</div>
  );
}

/** SX1 (R152): "Who fills it?" under a bar: each species' points of the bar, biggest first, with the plain-words reasons. Built only when opened. */
export function Who({ b }: { b: HabitatView['bars'][number] }) {
  const [open, setOpen] = useState(false);
  if (!b.why) return null;
  const w = open ? b.why() : undefined;
  return (
    <details class="who pie" data-who={b.key} onToggle={e => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
      <summary>Who fills it?</summary>
      {w ? <WhyPie w={w} barText={b.bar.text} /> : null}
    </details>
  );
}

function Habitat({ v, aq, onFix }: { v: HabitatView; aq?: boolean; onFix?: (p: FixPlan) => void }) {
  return (
    <>
      <div class="drow"><span class="cap">Verdict</span><Pill tone={v.pill.tone}>{v.pill.word}</Pill></div>
      <div class="hint">{v.sizeLine}</div>
      {v.empty ? <div class="hint">No animals in the water yet: the check fills in as you add them.</div> : null}
      {v.warnings.map(w => <details class={`dwarn concern ${w.tone}`} data-concern><summary>{w.short}</summary><div class="hint">{w.text}</div>{w.how.length ? <ul class="dlist" data-how>{w.how.map(h => <li>{h}</li>)}</ul> : null}</details>)}
      {v.bars.map(b => (
        <div class="dbar">
          <div class="drow"><span>{b.label}</span><b>{b.bar.text}</b></div>
          <Meter fill={b.bar.fill} tone={b.tone} label={b.label} ticks={b.key === 'water'} />
          {b.key === 'water' ? <div class="zones" aria-hidden="true"><span>Comfortable (under 75%)</span><span>Full (Over past 100%)</span></div> : null}
          {b.topLines.length ? <ul class="dlist">{b.topLines.map(t => <li>{t}</li>)}</ul> : null}
          {b.room?.countAs.length ? <ul class="dlist" data-countas>{b.room.countAs.map(t => <li>{t}</li>)}</ul> : null}
          {b.room?.headroom ? <div class="hint" data-headroom>{b.room.headroom}</div> : null}
          <Who b={b} />
        </div>
      ))}
      {v.waterNotes.map(t => <div class="hint" data-waternote>{t}</div>)}
      {v.nitrate ? (
        <div class="dbar" data-nitrate>
          <div class="cap">Nitrate and water changes</div>
          <div class="drow"><span>{v.nitrate.change.label}</span><b data-nitrate-value>{v.nitrate.change.value}</b></div>
          {v.nitrate.change.note ? <div class="hint" data-nitrate-note>{v.nitrate.change.note}</div> : null}
          <div class="hint" data-nitrate-rise>{v.nitrate.rise}</div>
          <div class="hint" data-nitrate-caveat>{v.nitrate.caveat}</div>
        </div>
      ) : null}
      {v.cats.length ? <div class="cap">By topic</div> : null}
      {v.cats.map(c => (
        <div class="dcat">
          <div class="drow"><span>{c.label}</span><Pill tone={c.tone}>{c.word}</Pill></div>
          {c.items.length ? <ul class="dlist">{c.items.map(t => <li><details class="concern" data-concern><summary>{t.short}</summary><div class="hint">{t.text}</div>{t.how.length ? <><div class="cap">What would change it</div><ul class="dlist" data-how>{t.how.map(h => <li>{h}</li>)}</ul></> : null}{' '}{t.fix && onFix ? <> <button type="button" class="btn sm primary fixit" data-lifefix={t.fix.ids[0]} title={t.fix.describe} onClick={() => onFix(t.fix!)}>{t.fix.what}</button>{t.go ? <> <GoButton to={t.go} label="Choose yourself" /></> : null}</> : t.go ? <> <GoButton to={t.go} /></> : null}</details></li>)}</ul> : null}
        </div>
      ))}
      {v.reason ? <div class="hint">{v.reason}</div> : null}
      {aq && !v.empty ? <AqRow S={v.tank} /> : null}
    </>
  );
}

type Fig = 'setup' | 'upkeep' | 'minutes' | 'risk';
/** R138: the "Lower it?" button by the time estimate: a short list of what would cut the weekly time. Information only; nothing is applied. */
function LowerIt({ v }: { v: CostView }) {
  const [open, setOpen] = useState(false);
  const items = open ? v.lower() : [];
  return (
    <div class="lowerit">
      <button type="button" class="btn sm" aria-expanded={open} onClick={() => setOpen(!open)}>Lower it?</button>
      {open ? (items.length ? (
        <ul class="dlist money lowerlist">{items.map(i => (
          <li class="dbrk" data-lower={i.id}><span>{i.title}</span><b>{i.savesText.replace('saves about ', '−')}</b>
            <div class="hint dswap">{i.detail} {i.costText.charAt(0).toUpperCase() + i.costText.slice(1)}.{i.section ? <> <button type="button" class="spLink" onClick={() => openSection(i.section!)}>See it in Equipment</button></> : null}</div></li>
        ))}</ul>
      ) : <div class="hint">Nothing in this build would cut the time by a noticeable amount: it is already about as light as it gets.</div>) : null}
      {open && items.length ? <div class="hint">Best guesses to the nearest 5 minutes a week. Information only: nothing is applied or required.</div> : null}
    </div>
  );
}
/** R136: what Apply on the bundle card does, one line per swapped part; nothing changes until Apply is pressed in the confirm. */
export interface BundleApply { plan: (id: string) => ApplyPlan | undefined; apply: (p: ApplyPlan) => void; /** R386 (`?keeptree`): why the bundle cannot be applied now (a kept item it may not change), and every keep it clears by tree name */ blocked?: (p: ApplyPlan) => string | undefined; clears?: (p: ApplyPlan) => string[] }
function ApplyConfirm({ plan, onYes, onNo, bundle }: { plan: ApplyPlan; onYes: () => void; onNo: () => void; bundle?: BundleApply }) {
  const blocked = bundle?.blocked?.(plan), clears = bundle?.clears?.(plan), loses = clears ?? plan.loses;
  return (
    <div class="scrim" onClick={e => { if (e.target === e.currentTarget) onNo(); }}>
      <div class="dlg" role="dialog" aria-modal="true" aria-label="Apply this bundle" data-applybundle={plan.deal.id}>
        <div class="sec-head"><h2>Apply this bundle?</h2></div>
        <div class="sec-body">
          <div>{plan.title}, {plan.price}: saves about {plan.saving} against buying the parts.</div>
          <div class="cap">Swapped into your build</div>
          <ul class="dlist">{plan.lines.map(l => <li>{l}</li>)}</ul>
          {plan.worse.length ? <><div class="cap">Also worse for this build</div><ul class="dlist">{plan.worse.map(l => <li>{l}</li>)}</ul></> : null}
          {loses.length ? <><div class="cap">{clears ? 'Keeps it clears' : 'What you lose'}</div><ul class="dlist">{loses.map(l => <li>{l}</li>)}</ul></> : null}
          {blocked ? <div class="hint warn" role="alert" data-applyblocked>This bundle cannot be applied: {blocked}. A bundle never changes what you kept, other than the light, filter and heater it replaces. Release that in Keep (Discover), then apply it again.</div> : null}
          <div class="hint">The bundle's parts are held like a kit start (unlock one to change it), and Cost and time prices the bundle. Undo puts your parts back. Your animals, plants and hardscape do not change.</div>
          <div class="dacts"><button type="button" class="btn" data-applycancel onClick={onNo}>Cancel</button><button type="button" class="btn primary" data-applyyes disabled={!!blocked} onClick={onYes}>Apply</button></div>
        </div>
      </div>
    </div>
  );
}

/** PP1 (R232): the at-planting plant price and a count the keeper can overwrite per kind (blank = our guess). */
function Planting({ v, onBuy, onShow }: { v: NonNullable<CostView['planting']>; onBuy?: (variant: string, n: number | undefined) => void; onShow?: (on: boolean) => void }) {
  const [, bump] = useState(0);
  useEffect(() => onAtPlanting(() => bump(n => n + 1)), []);
  const showing = atPlantingOn();
  return (
    <div class="plantbuy" data-plantbuy>
      <div class="hint" data-plantbuy-line>{v.line}</div>
      {onShow ? <button type="button" class="btn sm" data-show-planting aria-pressed={showing} onClick={() => onShow(!showing)}>{showing ? 'Back to grown in' : 'Show at planting'}</button> : null}
      <details>
        <summary>Plants to buy at planting</summary>
        <div class="hint">Our guess of how many you need on day one. Type your own count; blank puts the guess back. Counts are retail pots, bunches or portions.</div>
        {v.rows.map(r => (
          <label class="plantrow" style="display:flex;gap:6px;align-items:center;margin:2px 0">
            <span style="flex:1">{r.label}{r.own ? ' (yours)' : ''}</span>
            <input type="number" min="0" max={r.grown} step="1" value={r.own ? String(r.buy) : ''} placeholder={String(r.buy)} data-plantbuy-input={r.variant} aria-label={`${r.label} to buy at planting`} style="width:56px"
              onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
              onChange={e => { const t = (e.target as HTMLInputElement).value.trim(); onBuy?.(r.variant, t === '' || !Number.isFinite(Number(t)) ? undefined : Math.max(0, Math.round(Number(t)))); }} />
            <span class="hint">of {r.grown}</span>
          </label>
        ))}
      </details>
    </div>
  );
}

/** PR1 (R315, B-16): every priced line takes the keeper's own figure (the whole line, dollars); the total uses it and says "your figure"; blank or "Use guess" puts our estimate back. */
function Prices({ v, onPrice }: { v: CostView['prices']; onPrice?: (key: string, usd: number | undefined) => void }) {
  if (!v.length || !onPrice) return null;
  const n = v.filter(p => p.yours).length;
  return (
    <details class="ownprices" data-ownprices>
      <summary>{n ? `Your own prices (${n} set)` : 'Your own prices'}</summary>
      <div class="hint">Our guess for each line is the grey number. Type what you really pay for the whole line, in dollars; the total uses it and marks the line "your figure". Blank puts our guess back.</div>
      {v.map(p => (
        <label class={'priceown' + (p.yours ? ' yours' : '')} style="display:flex;gap:6px;align-items:center;margin:2px 0" data-priceown={p.key}>
          <span style="flex:1">{p.label}{p.yours ? <b> (your figure)</b> : null}</span>
          <span>$</span>
          <input type="number" min="0" max="1000000" step="1" value={p.yours ? String(p.usd) : ''} placeholder={String(p.guess)} data-price-input={p.key} aria-label={`Your price for ${p.label}`} style="width:72px;color:#14181f;background:#fff"
            onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
            onChange={e => { const t = (e.target as HTMLInputElement).value.trim().replace(/^\$/, '').replace(/,/g, ''), x = Number(t); onPrice(p.key, t === '' || !Number.isFinite(x) || x < 0 ? undefined : Math.round(Math.min(x, 1e6) * 100) / 100); }} />
          {p.yours ? <button type="button" class="btn sm ghost" data-price-reset={p.key} title={`Put our guess ($${p.guess}) back`} onClick={() => onPrice(p.key, undefined)}>Use guess ${p.guess}</button> : null}
        </label>
      ))}
    </details>
  );
}

function Cost({ v, bundle, onBuy, onPrice, onShow }: { v: CostView | null; bundle?: BundleApply; onBuy?: (variant: string, n: number | undefined) => void; onPrice?: (key: string, usd: number | undefined) => void; onShow?: (on: boolean) => void }) {
  const [sel, setSel] = useState<Fig>('setup');
  const [ask, setAsk] = useState<ApplyPlan | null>(null);
  if (!v) return <div class="hint">No price yet: choose a tank first.</div>;
  const d = sel === 'setup' ? null : v.detail(sel);
  const fig = (id: Fig, cap: string, big: string) => (
    <button type="button" class={'dfig' + (sel === id ? ' on' : '')} aria-pressed={sel === id} onClick={() => setSel(id)}>
      <span class="cap">{cap}</span><span class="big">{big}</span>
    </button>
  );
  return (
    <>
      <div class="dnums">
        {fig('setup', 'To set up', v.setup)}{fig('upkeep', 'Upkeep', v.monthly)}{fig('minutes', 'Time', v.minutes)}
      </div>
      {fig('risk', 'Relative difficulty', `${v.risk} / 10 · ${v.riskWord}`)}
      <div class="hint">Difficulty uses your Experience constraint (off means an average keeper). <button type="button" class="spLink" onClick={() => openLimit('experience')}>Edit in Constraints</button></div>
      <div class="hint">Budget and monthly limit live in <button type="button" class="spLink" onClick={() => openLimit('money')}>Constraints</button>. Time is a best guess to the nearest 5 min, never a limit.</div>
      {v.deal ? (
        <div class="dealbox" data-deal={v.deal.id}>
          <span class="t">A bundle close to your build</span>
          <span><a href={v.deal.url} target="_blank" rel="noopener" title="A plain retailer link, not sponsored">{v.deal.retailer} {v.deal.name} ↗</a></span>
          <span class="m"><b>{v.deal.price}</b>{v.deal.was ? <> <s>{v.deal.was}</s></> : null} · saves about {v.deal.saving} against buying the parts</span>
          {v.deal.worse.length ? <span class="hint warn">Worse for this build: {v.deal.worse.join('; ')}.</span> : null}
          <span class="hint">Comes with: {v.deal.includes}. As of {v.deal.asOfText}{v.deal.guessed ? ' (some details guessed)' : ''}; {DEAL_NOTE}.</span>
          {bundle ? <button type="button" class="btn sm applybundle" data-applybundle-open onClick={() => setAsk(bundle.plan(v.deal!.id) ?? null)}>Apply</button> : null}
        </div>
      ) : null}
      {v.planting ? <Planting v={v.planting} onBuy={onBuy} onShow={onShow} /> : null}
      <Prices v={v.prices} onPrice={onPrice} />
      {ask && bundle ? <ApplyConfirm plan={ask} bundle={bundle} onNo={() => setAsk(null)} onYes={() => { bundle.apply(ask); setAsk(null); }} /> : null}
      {v.gearSales ? <div class="hint">{v.gearSales.n === 1 ? '1 gear sale fits' : `${v.gearSales.n} gear sales fit`} this tank{v.gearSales.first ? `, such as ${v.gearSales.first.title} (${v.gearSales.first.off}% off)` : ''}: see On sale now in Equipment.</div> : null}
      {v.bundleNote ? <div class="hint" data-bundle>{v.bundleNote}</div> : null}
      {v.notChosen ? <div class="hint warn" data-notchosen>{v.notChosen}. The price above leaves {v.notChosen.includes(' and ') ? 'them' : 'it'} out.</div> : null}
      {v.basics?.length ? <div class="hint warn" data-incomplete><b>{v.incomplete}.</b> The price above leaves them out:<ul class="dlist money">{v.basics.map(b => <li><span>{b.label}: not chosen yet</span><b>{b.usd ? `about ${`$${b.usd}`}` : 'with water changes'}</b></li>)}</ul></div> : null}
      <LowerIt v={v} />
      <div class="cap">{d ? d.title : 'Costs most to set up'}</div>
      {d ? (
        <>
          {d.rhythm ? <div class="hint" title={d.rhythm.note}>Rhythm: {d.rhythm.text} <em>(estimate)</em>{d.rhythm.away ? <><br />Can be left: {d.rhythm.away}</> : null}</div> : null}
          {d.rows.length ? <ul class="dlist money">{d.rows.map(r => (
            <li class="dbrk"><span>{r.label}</span><b>{r.value}</b>{r.swaps.map(s => <div class="hint dswap">{s}</div>)}</li>
          ))}</ul> : <div class="hint">{d.empty}</div>}
          {d.warnings.length ? <><div class="cap">Why</div>{d.warnings.map(w => <div class="dwarn warn">{w}</div>)}</> : null}
        </>
      ) : (
        <>
          <ul class="dlist money">{v.rows.map(r => <li><span>{r.label}</span><b>{r.setup}</b></li>)}</ul>
          {v.detail('setup').rows.some(r => r.swaps.length) ? <div class="cap">Swaps that lower it</div> : null}
          <ul class="dlist money">{v.detail('setup').rows.filter(r => r.swaps.length).map(r => (
            <li class="dbrk"><span>{r.label}</span><b>{r.value}</b>{r.swaps.map(x => <div class="hint dswap">{x}</div>)}</li>
          ))}</ul>
        </>
      )}
    </>
  );
}

function Water({ v }: { v: WaterView }) {
  if (!v.rows.length) return <div class="hint">Nothing to say about the water yet.</div>;
  return (
    <>
      {v.rows.map(r => (
        <div class="dcat">
          <div class="drow"><b>{r.label}</b></div>
          <div>{r.line}</div>
          {r.note ? <div class="hint">{r.note}</div> : null}
          {r.chart ? <div class="clwrap" dangerouslySetInnerHTML={{ __html: r.chart }} />
            : r.per.length ? <ul class="dlist money">{r.per.map(p => <li><span>{p.name}</span><Pill tone={p.tone}>{p.word}</Pill></li>)}</ul>
            : <div class="hint">No animals with temperature data yet: the default range is shown.</div>}
        </div>
      ))}
    </>
  );
}

/** NF1: one button per kind of fix. The hover / focus tooltip says exactly what it changes; on touch (no hover) the same text always shows under the button. */
function FixButtons({ fixes, onFix }: { fixes: FixPlan[]; onFix: (p: FixPlan) => void }) {
  return (
    <div class="fixes">
      {fixes.map(p => (
        <div class="fixbtn" data-fix={p.kind}>
          <button type="button" class="btn primary fixgo" aria-describedby={`fixtip-${p.kind}`} onClick={() => onFix(p)}><b>{p.label}</b><span>{p.what}</span></button>
          <div class="fixtip" role="tooltip" id={`fixtip-${p.kind}`}>{p.describe}</div>
        </div>
      ))}
    </div>
  );
}

function Notes({ v, onFix }: { v: NotesView; onFix?: (p: FixPlan) => void }) {
  if (!v.count) return <div class="hint">No notes: nothing in this design is over a limit or against advice.</div>;
  return (
    <>
      {v.info ? <div class="hint">{v.info}</div> : null}
      {v.groups.map(g => (
        <div class="dcat"><div class="cap">{g.title}</div><ul class="dlist">{g.items.map(i => <li>{i.text}{i.relax ? <i class="hint"> Smallest change: {i.relax}.</i> : null}{goTargetOf(i.id) ? <> <GoButton to={goTargetOf(i.id)!} /></> : null}{onFix && v.rowFixes[i.text] ? <> <button type="button" class="btn sm primary fixit" data-rowfix={v.rowFixes[i.text].kind} title={v.rowFixes[i.text].describe} onClick={() => onFix(v.rowFixes[i.text])}>{v.rowFixes[i.text].what}</button></> : null}</li>)}</ul></div>
      ))}
      {onFix && v.fixes.length ? <FixButtons fixes={v.fixes} onFix={onFix} /> : null}
    </>
  );
}

/** One check's read-only content (also drawn once per tank by Compare's drawer). */
export function DrawerBody({ id, model }: { id: CheckId; model: ChecksModel }) {
  return id === 'habitat' ? <Habitat v={model.habitat} /> : id === 'cost' ? <Cost v={model.cost} /> : id === 'water' ? <Water v={model.water} /> : <Notes v={model.notes} />;
}

export function Drawer({ id, model, onClose, onFix, bundle, onBuy, onPrice, onShowPlanting, propNote }: { propNote?: string; id: CheckId; model: ChecksModel; onClose: () => void; onFix?: (p: FixPlan) => void; bundle?: BundleApply; onBuy?: (variant: string, n: number | undefined) => void; onPrice?: (key: string, usd: number | undefined) => void; onShowPlanting?: (on: boolean) => void }) {
  const title = id === 'system' ? 'System Evaluation' : CHECKS.find(c => c.id === id)!.title;
  return (
    <aside class="drawer" aria-label={title}>
      <div class="sec-head"><h2>{title}</h2><button type="button" class="btn icon ghost" title="Close (Esc)" aria-label="Close" onClick={onClose}><Icon name="x" /></button></div>
      <div class="sec-body">
        {propNote && id === 'cost' ? <div class="hint" role="status"><b>This tank now.</b> {propNote}</div> : null}
        {id === 'habitat' ? <Habitat v={model.habitat} aq onFix={onFix} /> : id === 'cost' ? <Cost v={model.cost} bundle={bundle} onBuy={onBuy} onPrice={onPrice} onShow={onShowPlanting} /> : id === 'water' ? <Water v={model.water} /> : <Notes v={model.notes} onFix={onFix} />}
        <div class="hint dro">{id === 'notes' ? (model.notes.fixes.length && onFix ? 'Each button makes one change and is one undo step. A note with no button has no exact fix: change it in its own section.' : 'These notes have no exact one-click fix: change each in its own section.') : 'Read-only for now: each setting is changed in its own section.'}</div>
        {id === 'habitat' ? <div class="hint dro"><a href="./how-we-calculate.html" target="_blank" rel="noopener" data-method>How we calculate</a>: the rules, the numbers and how sure we are of each.</div> : null}
      </div>
    </aside>
  );
}
