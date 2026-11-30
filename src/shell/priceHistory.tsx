// R230: the "Price history" toggle placed under a tank / bundle / gear price. Tiny and static; the chart and its data are a lazy chunk (priceChart.tsx),
// so nothing here loads before the first tank (scripts/size-budget.mjs).
import { useState } from 'preact/hooks';
import type { ComponentType } from 'preact';

type ChartC = ComponentType<{ url: string }>;
let chart: Promise<ChartC> | undefined;
const loadChart = () => (chart ??= import('./priceChart').then(m => m.default, e => { chart = undefined; throw e; }));

export function PriceHistory({ url }: { url?: string }) {
  const [C, setC] = useState<ChartC | undefined>();
  const [open, setOpen] = useState(false);
  if (!url) return null;
  const toggle = (e: Event) => {
    e.stopPropagation();
    if (!open && !C) void loadChart().then(c => setC(() => c), () => setOpen(false));
    setOpen(!open);
  };
  return <div class="pricehist" onClick={e => e.stopPropagation()}>
    <button type="button" class="btn ghost sm pricehist-btn" aria-expanded={open} onClick={toggle} title="What this page showed on each weekly price check">{open ? 'Hide price history' : 'Price history'}</button>
    {open ? (C ? <C url={url} /> : <div class="m">Loading price history…</div>) : null}
  </div>;
}
