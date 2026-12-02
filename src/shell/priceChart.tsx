// R230 price history: the small chart (lazy chunk: this file AND src/data/price-history.json load only when someone opens one).
// Readings are what the store's page showed on each weekly sweep; they are history, not a quote. A price the user typed over still wins everywhere else.
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';

type Pt = [number, number, number?];
interface History { dates: string[]; s: Record<string, Pt[]> }
let loaded: Promise<History> | undefined;
const load = () => (loaded ??= import('../data/price-history.json').then(m => (m.default ?? m) as unknown as History, e => { loaded = undefined; throw e; }));
const keyOf = (url: string) => url.replace(/^https?:\/\//, '');
const usd = (n: number) => '$' + (n >= 100 ? Math.round(n).toLocaleString('en-US') : n.toFixed(2));
const short = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** Pure: the chart's numbers for one series (tested without a DOM). */
export const RANGES: [string, string, number][] = [['1m', '1 month', 31], ['3m', '3 months', 92], ['1y', 'Year', 366], ['all', 'All', 0]];
/** days = 0: every reading; otherwise only readings within that many days before `now`. */
export function summarize(h: History, url: string, days = 0, now = Date.now()) {
  const pts = h.s[keyOf(url)];
  if (!pts?.length) return undefined;
  const rows = pts.map(p => ({ date: h.dates[p[0]], usd: p[1], list: p[2] })).filter(r => !days || now - new Date(r.date + 'T12:00:00').getTime() <= days * 864e5);
  if (!rows.length) return { rows, empty: true as const };
  const low = rows.reduce((a, r) => (r.usd < a.usd ? r : a)), high = rows.reduce((a, r) => (r.usd > a.usd ? r : a)), last = rows[rows.length - 1];
  return { rows, low, high, last };
}

function Chart({ h, url }: { h: History; url: string }) {
  const [range, setRange] = useState('all');
  const m = summarize(h, url, RANGES.find(r => r[0] === range)![2]);
  if (!m) return <div class="pricechart m">No history for this page: a script cannot read it, so it is not tracked.</div>;
  const chips = <div class="pricerange" role="group" aria-label="Time frame">{RANGES.map(([k, label]) => <button type="button" class={`chip${range === k ? ' on' : ''}`} aria-pressed={range === k} onClick={() => setRange(k)}>{label}</button>)}</div>;
  if ('empty' in m) return <div class="pricechart" data-testid="price-chart">{chips}<div class="m">No readings in this period.</div></div>;
  const { rows, low, high, last } = m, W = 260, H = 70, P = 6;
  const vals = rows.flatMap(r => [r.usd, r.list ?? r.usd]), lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
  const di = rows.map(r => h.dates.indexOf(r.date)), d0 = di[0], dN = di[di.length - 1] || 1;
  const x = (i: number) => P + (rows.length === 1 ? (W - 2 * P) / 2 : ((i - d0) / Math.max(1, dN - d0)) * (W - 2 * P));
  const y = (v: number) => H - P - ((v - lo) / span) * (H - 2 * P);
  const line = rows.map((r, i) => `${i ? 'L' : 'M'}${x(di[i]).toFixed(1)} ${y(r.usd).toFixed(1)}`).join(' ');
  const listLine = rows.some(r => r.list) ? rows.map((r, i) => `${i ? 'L' : 'M'}${x(di[i]).toFixed(1)} ${y(r.list ?? r.usd).toFixed(1)}`).join(' ') : '';
  return (
    <div class="pricechart" data-testid="price-chart">
      {chips}
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Price history, ${rows.length} readings, from ${usd(low.usd)} to ${usd(high.usd)}`}>
        {listLine ? <path d={listLine} fill="none" stroke="var(--text-3)" stroke-width="1" stroke-dasharray="3 3" /> : null}
        <path d={line} fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" />
        {rows.map((r, i) => <circle cx={x(di[i])} cy={y(r.usd)} r="3" fill="var(--accent)"><title>{`${short(r.date)}: ${usd(r.usd)}${r.list ? `, list ${usd(r.list)}` : ''}`}</title></circle>)}
      </svg>
      <div class="m pricechart-cap">
        {rows.length < 2 ? `One reading so far: ${usd(last.usd)} on ${short(last.date)}. The line starts with the next weekly sweep.`
          : `${short(rows[0].date)} to ${short(last.date)} · now ${usd(last.usd)} · low ${usd(low.usd)} (${short(low.date)}) · high ${usd(high.usd)}`}
        {listLine ? ' · dashed = store list price' : ''}
      </div>
      <div class="m pricechart-note"><i>Store prices read each week, not a quote. Your own price override still wins.</i></div>
    </div>
  );
}

/** The chart for one product page: loads the history on first render. */
export default function PriceChart({ url }: { url: string }) {
  const [h, setH] = useState<History | undefined>();
  const [err, setErr] = useState(false);
  useEffect(() => { void load().then(setH, () => setErr(true)); }, []);
  if (err) return <div class="pricechart m">Price history would not load.</div>;
  return h ? <Chart h={h} url={url} /> : <div class="pricechart m">Loading price history…</div>;
}

/** Draws the chart into a box (the toggle in priceHistory.tsx calls this once, on first open). */
export const mountChart = (box: HTMLElement, url: string) => { box.textContent = ''; render(<PriceChart url={url} />, box); };
