// UI2 shell step 7 (lane S7, 2026-11-14): the Plants section: the library greyed by light with P3's one-line reason, placed plants, and
// growth over time (the Time preview, with its keep / undo question). Components only draw logic/plants.ts.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Store } from '../scene/store';
import type { Viewer } from '../render/viewer';
import { canPrebuild, plantWarm, prebuildHooks, prebuildPlants } from '../render/items';
import { placedView } from './logic/scape';
import { hasStill } from './logic/gallery';
import { plantLibrary, setPlantsGate, setPlantsFit, setPlantsOpen, growthView, createGrowth, type Growth } from './logic/plants';
import { Placed, PieceEditor, Search, SliderRow, sealer } from './scape';
import { plantPick, plantDetail, type PlantGroup } from './logic/plantcards';
import { addPiece } from './logic/scape';
import { Group } from './ui';
import { isSalt } from '../scene/stockEdit';
import { addPiece as addCoral } from './logic/scape';
import { coralCards } from './logic/corals';
import { dragPiece } from './drag';

/** The plant's picture: the baked still (public/gallery/plants/<id>.webp), else drawn live from the 3D model, else nothing. */
const live = new Map<string, string>();
export function PlantArt({ id, big }: { id: string; big?: boolean }) {
  // QA9: only a plant with a baked file is requested (src/shell/logic/gallery.ts); the rest are drawn live straight away, no 404 first
  const has = hasStill('plants', id), baked = has ? `${import.meta.env.BASE_URL}gallery/plants/${id}.webp` : '';
  const [src, setSrc] = useState(baked);
  const fallback = () => {
    if (live.has(id)) { const u = live.get(id)!; if (u) setSrc(u); return; }
    void import('../render/plantStill').then(m => { let u = ''; try { u = m.plantStill(id) ?? ''; } catch { /* no WebGL */ } live.set(id, u); if (u) setSrc(u); });
  };
  useEffect(() => { setSrc(baked); if (!has) fallback(); }, [baked, id]);
  return <img class={`fishart plantart${big ? ' big' : ''}`} src={src || undefined} alt="" loading={big ? 'eager' : 'lazy'} draggable={false} onError={fallback} />;
}

/** R236 (Nathan 2026-11-30): in a saltwater tank this section is Corals, and corals are not listed under Animals. A coral is a reef piece, so Add places it on the open spot (select it to move it); each card says its care level, light and height. */
function CoralsPicker({ store, q, setQ }: { store: Store; q: string; setQ: (q: string) => void }) {
  const S = store.tank, cards = coralCards(S, q, store.scene.units);
  return (
    <div class="pgroup corals" data-corals>
      <Search q={q} onQ={setQ} placeholder="Search corals" />
      <div class="cap">Add corals <span class="n">{cards.length}</span></div>
      <div class="hint">Corals are placed pieces. Each wants its own light: the verdict checks it against the light you set. Macroalgae is listed last.</div>
      <div class="pgrid">
        {cards.map(c => (
          <div class="ptile coral" data-coral={c.id} title={c.hint}>
            <div class="tart"><PlantArt id={c.id} /></div>
            <div class="tname">{c.label}</div>
            <div class="tmeta"><span>{c.size}</span>{c.care ? <span class="care" data-lvl={c.care}>{c.care}</span> : null}</div>
            <div class="tmeta"><span>{c.light}</span></div>
            <small class="why">{c.place}</small>
            <button type="button" class="btn sm" onClick={() => addCoral(store, c.id)}>Add</button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PlantsSection({ store, getViewer }: { store: Store; getViewer: () => Viewer | undefined }) {
  sealer.store = store;
  const S = store.tank;
  const [q, setQ] = useState('');
  const [role, setRole] = useState<PlantGroup | null>(null);
  const [pvId, setPvId] = useState<string | null>(null);
  const [, setN] = useState(0);
  const [open, setOpen] = useState({ growth: true });
  const grow = useRef<Growth | null>(null);
  if (!grow.current) grow.current = createGrowth(store, () => setN(n => n + 1), { warm: plantWarm, worker: canPrebuild, prebuild: prebuildPlants });
  const g = grow.current;
  useEffect(() => () => g.dispose(), []);
  // build every plant's full growth ahead (in a worker) while this section is open, so Time moves smoothly
  useEffect(() => {
    const v = getViewer(); if (v) prebuildHooks.renderer = v.renderer;
    let t = 0; const soon = () => { clearTimeout(t); t = window.setTimeout(() => prebuildPlants(store.scene.tanks), 300); };
    soon(); const off = store.subscribe(kind => { if (kind !== 'select') soon(); });
    return () => { clearTimeout(t); off(); };
  }, [store]);

  const units = store.scene.units, lib = plantLibrary(S, q), pick = plantPick(S, q, units, role), gv = growthView(S, g.state);
  const placed = placedView(S, 'plants', null, new Set());
  if (isSalt(S)) return (<div class="plants reef"><PieceEditor store={store} sec="plants" /><Placed store={store} sec="plants" pv={placed} onPick={id => store.selectItem(id)} /><CoralsPicker store={store} q={q} setQ={setQ} /></div>);
  const gate = lib.gate;
  const detail = pvId ? plantDetail(S, pvId, units, lib.rows.flatMap(r => r.chips).find(c => c.id === pvId)?.why ?? '') : null;

  return (
    <div class="plants">
      <PieceEditor store={store} sec="plants" />
      <Placed store={store} sec="plants" pv={placed} onPick={id => store.selectItem(id)} />

      <Group title="Growth over time" sum={gv.plants ? `${gv.timeText} · ${gv.over} of ${gv.plants} overgrown` : 'no plants'} open={open.growth} onToggle={() => setOpen({ growth: !open.growth })}>
        <SliderRow label="Time" title="Grow the whole tank, from now or from planting. No days or weeks: how fast plants really grow depends on light, CO2 and ferts. Each plant grows at its own speed."
          min={0} max={100} value={gv.time} text={gv.timeText} disabled={!gv.plants} onInput={v => g.move(v)} onDone={() => g.release()} />
        <div class="row"><span class="lbl">Feeding</span>
          <select class="select" aria-label="Feeding" value={gv.feed} disabled={!gv.plants} onChange={e => g.setFeed((e.target as HTMLSelectElement).value as never)}>{gv.feeds.map(f => <option value={f.id}>{f.label}</option>)}</select><span /></div>
        <div class="row"><span class="lbl">Grow from</span>
          <div class="seg" role="group" aria-label="Grow from">
            <button type="button" class={gv.mode === 'rel' ? 'on' : ''} disabled={!gv.plants} title="Time 0 is the tank as it is now" onClick={() => g.setMode('rel')}>Now</button>
            <button type="button" class={gv.mode === 'abs' ? 'on' : ''} disabled={!gv.plants} title="Time 0 is every plant just planted" onClick={() => g.setMode('abs')}>Planting</button>
          </div><span /></div>
        <div class="hint" role="status">{gv.hint}</div>
        {gv.ask ? (
          <div class="growask card" role="group" aria-label="Keep this growth?">
            <div>Keep these plants at this growth? Leaving this panel, Save and Share ask first; an unanswered preview is never saved.</div>
            <div class="btns"><button type="button" class="btn sm" onClick={() => g.keep()}>Keep</button><button type="button" class="btn sm" onClick={() => g.discard()}>Discard</button></div>
          </div>
        ) : null}
      </Group>

      {pvId && detail ? (
        <div class="detail">
          <button type="button" class="btn sm ghost back" onClick={() => setPvId(null)}>← Back to the list</button>
          <div class="dart"><PlantArt id={detail.id} big /></div>
          <div class="dname">{detail.label}{detail.fake ? <b class="tag">Artificial</b> : null}</div>
          <div class="hint">{detail.hint}</div>
          <div class="rundown">{detail.rows.map(([k, v]) => <div class="drow"><span>{k}</span><b>{v}</b></div>)}</div>
          {detail.why ? <div class="fitbox caution"><b>Caution</b> {detail.why}</div> : null}
          <div class="acts-row"><button type="button" class={`btn${detail.why ? ' ghost' : ' primary'}`} onClick={() => addPiece(store, detail.id)}>{detail.why ? 'Add anyway' : 'Add one'}</button></div>
        </div>
      ) : (<>
      <div class="cap">Add plants</div>
      {isSalt(S) ? <div class="hint" data-salt-plants>Saltwater tank: freshwater plants do not live in the sea, so none are offered. Macroalgae is the plant of a reef; corals are under Animals.</div> : null}
      <Search q={q} onQ={setQ} placeholder="Search plants" />
      <button type="button" class="tglrow" role="switch" aria-checked={gate.on} onClick={() => setPlantsGate(store, !gate.on)}>
        <span class={`toggle${gate.on ? ' on' : ''}`} />Show only plants that suit the tank{lib.greyed ? <span class="hint"> · {lib.greyed} greyed</span> : null}
      </button>
      {gate.on ? <div class="hint">{gate.hint} <span class="dim">{gate.careLine}.</span></div> : <div class="hint">Greyed plants do not suit the tank's light and care, each with its reason. They can still be added.</div>}
      <button type="button" class="tglrow" role="switch" aria-checked={lib.fit.on} title="Greys the plants that will not do well with this light and what you are open to adding. Off by default." onClick={() => setPlantsFit(store, !lib.fit.on)}>
        <span class={`toggle${lib.fit.on ? ' on' : ''}`} />Show plants that fit (light, CO2, ferts)
      </button>
      {lib.fit.on ? (
        <div class="fitopen">
          <div class="hint">{lib.fit.hint}</div>
          <label class="drow"><span>Open to CO2</span><select aria-label="Open to CO2" value={lib.fit.co2} onChange={e => setPlantsOpen(store, 'co2', ((e.target as HTMLSelectElement).value || null) as 'liquid' | 'inject' | null)}><option value="">No CO2</option><option value="liquid">Liquid carbon</option><option value="inject">CO2 injection</option></select></label>
          <button type="button" class="tglrow" role="switch" aria-checked={lib.fit.liquid} onClick={() => setPlantsOpen(store, 'liquid', !lib.fit.liquid)}><span class={`toggle${lib.fit.liquid ? ' on' : ''}`} />Open to liquid ferts</button>
          <button type="button" class="tglrow" role="switch" aria-checked={lib.fit.tabs} title="Root tabs feed the roots (swords, crypts, vallisneria). Aqua soil counts as root tabs." onClick={() => setPlantsOpen(store, 'tabs', !lib.fit.tabs)}><span class={`toggle${lib.fit.tabs ? ' on' : ''}`} />Open to root tabs</button>
        </div>
      ) : null}
      <div class="chips">{pick.chips.map(c => <button type="button" class={`chip${role === c.id ? ' on' : ''}`} aria-pressed={role === c.id} onClick={() => setRole(c.id)}>{c.label} <span class="n">{c.n}</span></button>)}</div>
      {pick.none ? <div class="hint">{pick.none}</div> : null}
      {pick.groups.map(g => (
        <div class="pgroup">
          {role ? null : <div class="cap">{g.label} <span class="n">{g.cards.length}</span></div>}
          <div class="pgrid">
            {g.cards.map(c => (
              <div class={`ptile${c.why ? ' gated' : ''}`} data-plant={c.id} title={c.why ? `${c.why}. Still addable: Add anyway.` : c.hint} onPointerDown={e => { if (!(e.target as HTMLElement).closest('button')) dragPiece(e, c.id, getViewer, store); }}>
                <div class="tart"><PlantArt id={c.id} /><button type="button" class="pinfo" aria-label={`${c.label}: details`} title="Details" onClick={() => setPvId(c.id)}>i</button></div>
                <div class="tname">{c.label}</div>
                <div class="tmeta"><span>{c.size}</span>{c.care ? <span class="care" data-lvl={c.care}>{c.care}</span> : null}</div>
                {c.light ? <div class="tmeta"><span>{c.light}</span></div> : null}
                {c.why ? <small class="why warn">{c.why}</small> : null}
                <button type="button" class={`btn sm${c.why ? ' ghost' : ''}`} onClick={() => addPiece(store, c.id)}>{c.why ? 'Add anyway' : 'Add'}</button>
              </div>
            ))}
          </div>
        </div>
      ))}
      {pick.shown ? <div class="endnote hint">{pick.shown} {pick.shown === 1 ? 'plant' : 'plants'} shown{pick.inTank ? `, ${pick.inTank} already in the tank` : ''}.</div> : null}
      </>)}
    </div>
  );
}
