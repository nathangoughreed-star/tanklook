// QA40 (R373) step 3: the System Evaluation drawer (behind ?checkmgr). One list of issues by area, the tank gauges inside it, a fix button where one exists.
// It reads ChecksModel.system (scene/issues); Habitat and Notes stay as they are beside it until step 8.
import { useState } from 'preact/hooks';
import type { ChecksModel } from './logic/checks';
import { systemView, type AreaView } from './logic/systemEval';
import type { FixPlan } from './logic/noteFixes';
import { Meter } from './ui';
import { Who } from './drawers';

const WORD = { red: 'Red', yellow: 'Yellow', grey: 'Tip' } as const;

function IssueCard({ i, onFix }: { i: AreaView['issues'][number]; onFix?: (p: FixPlan) => void }) {
  return (
    <div class={`sevcard ${i.severity}`} data-sev={i.severity} data-issue={i.id}>
      <div class="sevword">{WORD[i.severity]}</div>
      <div class="sevmsg">{i.message}</div>
      {i.who?.length ? <div class="sevwho">{i.who.map(w => <span class="sevchip">{w}</span>)}</div> : null}
      {i.fix && onFix ? <div class="sevfix"><button type="button" class="btn primary fixgo" data-fix={i.fix.kind} onClick={() => onFix(i.fix!)}><b>{i.fix.label}</b>{i.fix.what && i.fix.what !== i.fix.label ? <span>{i.fix.what}</span> : null}</button></div> : null}
    </div>
  );
}

export function SystemEval({ m, onFix }: { m: ChecksModel; onFix?: (p: FixPlan) => void }) {
  const [only, setOnly] = useState<string | null>(null);
  if (!m.system) return <div class="hint">The System Evaluation is off (add ?checkmgr to the address).</div>;
  const v = systemView(m.system, m), shown = only ? v.areas.filter(a => a.area === only) : v.areas;
  return (
    <>
      <div class="hint" data-verdict>{v.verdict}</div>
      <div class="sevchips"><span class="sevchip red">{v.red} red</span><span class="sevchip yellow">{v.yellow} yellow</span>{v.tips ? <span class="hint"> {v.tips} tip{v.tips === 1 ? '' : 's'} (not counted)</span> : null}</div>
      <div class="hint sevmail"><b>Alert mailbox.</b> These stay here until the need is met or the animal is removed. A missing thing is a warning, never a block.</div>
      <div class="sevareas" role="tablist" aria-label="Areas">
        <button type="button" class={`areabtn${only === null ? ' on' : ''}`} onClick={() => setOnly(null)}>All</button>
        {v.areas.map(a => <button type="button" class={`areabtn ${a.worst}${only === a.area ? ' on' : ''}`} onClick={() => setOnly(only === a.area ? null : a.area)}>{a.title}{a.red + a.yellow ? <span class="bdg">{a.red + a.yellow}</span> : <span class="bdg ok">ok</span>}</button>)}
      </div>
      {shown.map(a => (
        <section class="sevarea" data-area={a.area}>
          <div class="drow"><b>{a.title}</b><span class="hint">{a.about}</span></div>
          {a.issues.length ? a.issues.map(i => <IssueCard i={i} onFix={onFix} />) : <div class="hint">Nothing to fix here.</div>}
          {a.area === 'tank' && m.habitat.bars.length ? (
            <div class="sevgauges" data-gauges><div class="cap">Tank gauges</div>
              {m.habitat.bars.map(b => (
                <div class="dbar"><div class="drow"><span>{b.label}</span><b>{b.bar.text}</b></div><Meter fill={b.bar.fill} tone={b.tone} label={b.label} ticks={b.key === 'water'} />
                  {b.topLines.length ? <ul class="dlist">{b.topLines.map(t => <li>{t}</li>)}</ul> : null}{b.room?.headroom ? <div class="hint">{b.room.headroom}</div> : null}<Who b={b} /></div>
              ))}
            </div>
          ) : null}
        </section>
      ))}
    </>
  );
}
