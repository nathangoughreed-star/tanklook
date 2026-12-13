// The custom blend editor (GB1 and the grain editor), shown in the test dish on a draft blend (shell/testDish.tsx). Its own file so it loads with the dish, not with the shell:
// the first-tank bundle is at its budget (TV1, R265). It imports nothing at run time from the shell (a shared module becomes a shared chunk and costs compression):
// scape.tsx hands it what it uses (`BlendApi`).
import type { ComponentType } from 'preact';
import type { Store } from '../scene/store';
import type { BlendGrain } from '../scene/types';
import type * as Logic from './logic/scape';
import type { PctEdit } from './pctEdit';

export interface BlendApi {
  L: Pick<typeof Logic, 'setBlendGrain' | 'setBlendColor' | 'setBlendShare' | 'setBlendMix' | 'addBlendGrain' | 'removeBlendGrain' | 'shuffleBlend' | 'GRAINS' | 'setBlendShape' | 'blendShapeView'>;
  MAX_GRAINS: number; grain3D: (g: string) => boolean; Icon: ComponentType<{ name: string }>;
  /** The shared typed-percent readout (shell/pctEdit.tsx), handed in so this chunk imports nothing from the shell. */
  Pct: typeof PctEdit;
}
const val = (e: Event) => (e.target as HTMLInputElement).value;
/** Inches for a grain's size, to the nearest 1/100 in (US units; mm in the title). */
const inch = (mm: number) => `${+(mm / 25.4).toFixed(2)}`;
/**
 * Grain editor (Nathan 2026-11-28): one 3D grain's colour range, size range, sphericity, angularity, surface roughness and
 * opacity, folded under its line. Every value starts at its kind's own (scene/blend.ts GRAIN_SHAPE_DEFAULT); Reset clears them.
 */
function GrainShape({ store, i, g, seal, api }: { store: Store; i: number; g: BlendGrain; seal: () => void; api: BlendApi }) {
  const { setBlendColor, setBlendShape, blendShapeView, GRAINS } = api.L;
  const v = blendShapeView(g), [lo, hi] = v.range, step = hi > 20 ? 0.5 : 0.1;
  const set = (k: Parameters<typeof setBlendShape>[2], x: Parameters<typeof setBlendShape>[3]) => setBlendShape(store, i, k, x);
  const edited = g.color2 != null || g.size != null || g.sphere != null || g.angular != null || g.rough != null || g.opacity != null;
  const pct = (k: 'sphere' | 'angular' | 'rough' | 'opacity', left: string, right: string, title: string, min = 0) => (
    <div class="bsrow"><span class="bend">{left}</span>
      <input class="slider" type="range" min={min} max={100} value={Math.round(v[k] * 100)} aria-label={`Grain ${i + 1} ${title}`} title={title} onInput={e => set(k, +val(e) / 100)} onChange={seal} />
      <span class="bend">{right}</span></div>
  );
  return (
    <details class="bshape">
      <summary>Shape and surface{edited ? ' (edited)' : ''}</summary>
      <div class="bsrow"><span class="bend">Colors</span>
        <span class="bcols"><input type="color" class="bswatch" value={g.color} aria-label={`Grain ${i + 1} color, one end`} onInput={e => setBlendColor(store, i, val(e))} onChange={seal} />
          <span class="bend">to</span>
          <input type="color" class="bswatch" value={v.color2} aria-label={`Grain ${i + 1} color, other end`} title="The other end of the color range: each grain is a color between the two" onInput={e => set('color2', val(e))} onChange={seal} /></span>
        <span class="bend">{v.ranged ? 'Range' : 'Shades'}</span></div>
      <div class="bsrow"><span class="bend">Size</span>
        <span class="bsize">
          <input class="slider" type="range" min={lo} max={hi} step={step} value={v.size[0]} aria-label={`Grain ${i + 1} smallest size`} title="Smallest grain" onInput={e => set('size', [Math.min(+val(e), v.size[1]), v.size[1]])} onChange={seal} />
          <input class="slider" type="range" min={lo} max={hi} step={step} value={v.size[1]} aria-label={`Grain ${i + 1} largest size`} title="Largest grain" onInput={e => set('size', [v.size[0], Math.max(+val(e), v.size[0])])} onChange={seal} />
        </span>
        <span class="bend" title={`${v.size[0].toFixed(1)} to ${v.size[1].toFixed(1)} mm`}>{inch(v.size[0])}-{inch(v.size[1])} in</span></div>
      {pct('sphere', 'Flat', 'Round', 'Sphericity: flat and long, or a ball')}
      {pct('angular', 'Smooth', 'Sharp', 'Corners: worn smooth, or sharp broken edges')}
      {pct('rough', 'Polished', 'Rough', 'Surface: polished, or rough and grainy')}
      {pct('opacity', 'Clear', 'Solid', 'Opacity: see-through glass, or solid stone', 20)}
      {edited ? <button type="button" class="btn sm ghost" onClick={() => { for (const k of ['color2', 'size', 'sphere', 'angular', 'rough', 'opacity'] as const) set(k, null); seal(); }}>Reset to {GRAINS.find(o => o.id === g.grain)?.label.toLowerCase()}</button> : null}
    </details>
  );
}

/** Custom blend editor (GB1), shown in the test dish on a draft: a bar of the mix in its colours, one compact line per grain (colour dot, kind, share, remove), how mixed, and Shuffle. */
export function BlendEditor({ store, api }: { store: Store; api: BlendApi }) {
  const { setBlendGrain, setBlendColor, setBlendShare, setBlendMix, addBlendGrain, removeBlendGrain, shuffleBlend, GRAINS } = api.L, { MAX_GRAINS, grain3D, Icon, Pct } = api;
  const c = store.tank.substrate.custom, n = c.grains.length, mix = Math.round(c.mix * 100);
  const seal = () => store.seal();
  return (
    <div class="blend2">
      <div class="bhead">
        <b>Your blend</b>
        <button type="button" class="btn sm" title="Lay the same blend out afresh: same grains, colors, shares and mix" onClick={() => shuffleBlend(store)}><Icon name="shuffle" />Shuffle</button>
      </div>
      <div class="bbar" aria-hidden="true">{c.grains.map(g => <span style={{ flexGrow: Math.max(g.share, 0.001), background: g.color }} />)}</div>
      <div class="bgrains">
        {c.grains.map((g, i) => (
          <div class="bgrain" key={i}>
            <input type="color" class="bswatch" value={g.color} aria-label={`Grain ${i + 1} color`} title="Color" onInput={e => setBlendColor(store, i, val(e))} onChange={seal} />
            <select class="select" value={g.grain} aria-label={`Grain ${i + 1}`} onChange={e => setBlendGrain(store, i, val(e))}>{GRAINS.map(o => <option value={o.id}>{o.label}</option>)}</select>
            {n > 1
              ? <input class="slider" type="range" min={0} max={100} value={g.share} aria-label={`Grain ${i + 1} share`} title="Its share: the others adjust to fill 100 %" onInput={e => setBlendShare(store, i, +val(e))} onChange={seal} />
              : <span class="hint">The whole floor</span>}
            {n > 1 ? <Pct class="bpct" value={g.share} label={`Grain ${i + 1} share`} onCommit={v => setBlendShare(store, i, v)} onDone={seal} /> : <span class="bpct">{g.share}%</span>}
            {n > 1
              ? <button type="button" class="btn icon sm ghost" aria-label={`Remove grain ${i + 1}`} title="Remove this grain" onClick={() => removeBlendGrain(store, i)}><Icon name="x" /></button>
              : <span />}
            {grain3D(g.grain) ? <GrainShape store={store} i={i} g={g} seal={seal} api={api} /> : null}
          </div>
        ))}
      </div>
      {n < MAX_GRAINS
        ? <button type="button" class="badd" onClick={() => addBlendGrain(store)}><Icon name="plus" />Add grain</button>
        : <div class="hint">Five grains is the most.</div>}
      {n > 1 ? (
        <div class="bmix">
          <span class="lbl">Mixed</span>
          <span class="bend">Patches</span>
          <input class="slider" type="range" min={0} max={100} value={mix} aria-label="Mixed" title="Low: the grains lie in drifts and patches. High: evenly stirred together" onInput={e => setBlendMix(store, +val(e))} onChange={seal} />
          <span class="bend">Even</span>
          <Pct class="bpct" value={mix} label="Mixed" onCommit={v => setBlendMix(store, v)} onDone={seal} />
        </div>
      ) : null}
    </div>
  );
}

