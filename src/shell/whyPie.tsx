// R242: "Who fills it?" as a pie. One slice per species (its own stable colour), thin divider lines inside a slice for each animal, the unused part of
// the bar grey. Tap a slice or a legend row for that species' numbers. Small inline SVG, no chart library.
import { useState } from 'preact/hooks';
import { plural } from '../scene/stocking';
import type { WhyData, WhyRow } from './logic/why';

const PALETTE = ['#4f9dde', '#e0a030', '#5bbf8a', '#d6617a', '#9b7fd6', '#d9824a', '#49b5b5', '#b5c04a', '#c46fb0', '#7a8fa6'];
/** A species' colour: its hash into the palette, stepped on to the next free colour when another species in the same pie already holds it (stable for a given set of species). */
export const coloursOf = (ids: string[]) => { const used = new Set<number>(), out = new Map<string, string>(); for (const id of [...ids].sort()) { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; let k = h % PALETTE.length; for (let t = 0; t < PALETTE.length && used.has(k); t++) k = (k + 1) % PALETTE.length; used.add(k); out.set(id, PALETTE[k]); } return out; };

const R = 62, C = 70;
const at = (deg: number, r = R) => [C + r * Math.sin(deg * Math.PI / 180), C - r * Math.cos(deg * Math.PI / 180)] as const;
const wedge = (a0: number, a1: number) => {
  if (a1 - a0 >= 359.99) return `M${C} ${C - R}A${R} ${R} 0 1 1 ${C - 0.01} ${C - R}Z`;
  const [x0, y0] = at(a0), [x1, y1] = at(a1);
  return `M${C} ${C}L${x0.toFixed(2)} ${y0.toFixed(2)}A${R} ${R} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}Z`;
};

export function WhyPie({ w, barText }: { w: WhyData; barText: string }) {
  const [sel, setSel] = useState<string | undefined>(), col = coloursOf(w.rows.map(r => r.id)), colourOf = (id: string) => col.get(id)!;
  const used = w.rows.reduce((t, r) => t + r.pts, 0), whole = Math.max(100, used);
  let a = 0;
  const slices = w.rows.map(r => { const span = r.pts / whole * 360, s = { r, a0: a, a1: a + span }; a += span; return s; });
  const pick = (r: WhyRow) => setSel(sel === r.id ? undefined : r.id);
  const cur = w.rows.find(r => r.id === sel);
  return (
    <div class="whypie" data-whypie>
      <svg viewBox="0 0 140 140" width="140" height="140" role="img" aria-label={`Who fills the bar: ${w.rows.map(r => `${plural(r.n, r.name)} ${Math.round(r.pts)}%`).join(', ')}`}>
        <circle cx={C} cy={C} r={R} class="pieempty" />
        {slices.map(({ r, a0, a1 }) => (
          <g data-slice={r.id} class={sel === r.id ? 'sel' : ''} onClick={() => pick(r)} style="cursor:pointer">
            <path d={wedge(a0, a1)} fill={colourOf(r.id)} />
            {r.n > 1 ? Array.from({ length: r.n - 1 }, (_, k) => { const d = a0 + (a1 - a0) * (k + 1) / r.n, [x, y] = at(d); return <line x1={C} y1={C} x2={x.toFixed(2)} y2={y.toFixed(2)} class="pieanimal" />; }) : null}
          </g>
        ))}
        <circle cx={C} cy={C} r={R} class="pieedge" />
      </svg>
      <ul class="pielegend">
        {w.rows.map(r => (
          <li><button type="button" class={`btn sm legend${sel === r.id ? ' on' : ''}`} data-legend={r.id} aria-pressed={sel === r.id} onClick={() => pick(r)}>
            <i style={`background:${colourOf(r.id)}`} /> <span>{plural(r.n, r.name)}</span> <b>{Math.round(r.pts)}%</b></button></li>
        ))}
        {used < 99.5 ? <li class="hint"><i class="empty" /> Room left <b>{Math.round(100 - used)}%</b></li> : <li class="hint">{used > 100.5 ? `Over full: ${barText}` : 'No room left'}</li>}
      </ul>
      {cur ? (
        <div class="piedetail" data-piedetail>
          <b>{plural(cur.n, cur.name)}: {Math.round(cur.pts)} of the {barText}</b>{cur.grownPts !== undefined ? <> (about {Math.round(cur.grownPts)} when grown)</> : null}
          <ul class="dlist">{cur.notes.map(t => <li>{t}</li>)}{cur.n > 1 ? <li>Each line in the slice is one animal, drawn equal. Past 10 schooling animals each counts a little less, so a big school's lines sit closer together.</li> : null}</ul>
        </div>
      ) : <div class="hint">Tap a slice or a name for its numbers.</div>}
      {w.grown ? <div class="hint" data-why-grown>{w.grown}.</div> : null}
      <div class="hint">{w.how}</div>
    </div>
  );
}
