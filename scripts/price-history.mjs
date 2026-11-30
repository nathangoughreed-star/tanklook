// Price history store (lane PH1, R230, Nathan 2026-11-30: "we might as well show the price history of everything if we are getting the data anyway").
// Rebuilds src/data/price-history.json from every saved weekly sweep: research/price-sweep/<date>/{results,browser-results,gear}.json.
//   node scripts/price-history.mjs            # rewrite src/data/price-history.json
//   node scripts/price-history.mjs --check    # print counts only
// Shape: { dates: ["2026-11-02", ...], s: { "<url without https://>": [[dateIndex, usd, regularUsd?], ...] } }, one series per product page:
// tank variants and bundles (price-sweep.mjs, a browser reading replaces a plain-fetch placeholder) and the free gear stores (gear-deals.py).
// Only pages a script can read are here (Amazon etc. have no readings, so no history). Dead / unreadable readings add no point.
// With 3+ readings, one far from the rest (x0.55..x1.6 of the median, the sweep's own "held" rule) is a different size or kit, so it is dropped.
// The app loads this file lazily (src/shell/priceHistory.ts), never in the first-tank bundle.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SWEEPS = join(ROOT, 'research', 'price-sweep'), OUT = join(ROOT, 'src', 'data', 'price-history.json');
export const HISTORY_FILE = OUT;
export const keyOf = (url) => url.replace(/^https?:\/\//, '');

/** The saved weeks, oldest first: { date, results, browser, gear } (each a possibly empty array). */
export function readWeeks(sweeps = SWEEPS) {
  return readdirSync(sweeps).filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort().map(date => {
    const read = (f) => { const p = join(sweeps, date, f); return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null; };
    return { date, results: read('results.json')?.results ?? [], browser: read('browser-results.json')?.results ?? [], gear: read('gear.json')?.rows ?? [] };
  });
}

export const build = (sweeps = SWEEPS) => buildFrom(readWeeks(sweeps));

/** Pure: the weeks in, the history out (tested without files). */
export function buildFrom(weeks) {
  const dates = [], series = new Map();
  const add = (di, url, usd, regular) => {
    if (!url || !(usd > 0)) return;
    const pts = series.get(keyOf(url)) ?? series.set(keyOf(url), []).get(keyOf(url));
    if (pts.some(p => p[0] === di)) return;
    pts.push(regular && regular > usd ? [di, usd, regular] : [di, usd]);
  };
  for (const w of weeks) {
    if (!w.results.length && !w.gear.length) continue;
    const browser = new Map(w.browser.map(r => [r.key, r])), di = dates.push(w.date) - 1;
    for (const r0 of w.results) {
      const r = r0.status === 'browser' && browser.has(r0.key) ? { ...r0, ...browser.get(r0.key) } : r0;
      if (r.status === 'ok') add(di, r.url, r.price, r.regular);
    }
    for (const g of w.gear) add(di, g.url, g.usd, g.regularUsd);
  }
  const s = {};
  for (const [k, pts] of [...series].sort((a, b) => a[0] < b[0] ? -1 : 1)) {
    const med = [...pts].map(p => p[1]).sort((a, b) => a - b)[Math.floor(pts.length / 2)];
    const kept = pts.length < 3 ? pts : pts.filter(p => p[1] / med <= 1.6 && p[1] / med >= 0.55).sort((a, b) => a[0] - b[0]);
    if (kept.length) s[k] = kept;
  }
  return { dates, s };
}

export function writeHistory() { const h = build(); writeFileSync(OUT, JSON.stringify(h) + '\n'); return h; }

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const h = build(), n = Object.keys(h.s).length, multi = Object.values(h.s).filter(p => p.length > 1).length;
  console.log(`price history: ${h.dates.length} sweeps (${h.dates.join(', ')}), ${n} products, ${multi} with 2+ points`);
  if (!process.argv.includes('--check')) { writeFileSync(OUT, JSON.stringify(h) + '\n'); console.log('wrote', OUT, (JSON.stringify(h).length / 1024).toFixed(0) + ' KB'); }
}
