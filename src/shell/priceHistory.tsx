// R230: the "Price history" toggle placed under a tank / bundle / gear price. Tiny, static and hook-free (the Bundles tests call components as plain functions);
// the chart and its data are a lazy chunk (priceChart.tsx) mounted into the <details> when it is first opened, so nothing loads before the first tank (scripts/size-budget.mjs).
export function PriceHistory({ url }: { url?: string }) {
  if (!url) return null;
  const toggle = (e: Event) => {
    e.stopPropagation();
    const d = e.currentTarget as HTMLDetailsElement, box = d.querySelector('.pricehist-box') as HTMLElement | null;
    if (d.open && box && !box.dataset.on) {
      box.dataset.on = '1'; box.textContent = 'Loading price history…';
      void import('./priceChart').then(m => m.mountChart(box, url), () => { box.textContent = 'Price history would not load.'; delete box.dataset.on; });
    }
  };
  return <details class="pricehist" onToggle={toggle} onClick={e => e.stopPropagation()}>
    <summary class="btn ghost sm pricehist-btn" title="What this page showed on each weekly price check">Price history</summary>
    <div class="pricehist-box m" />
  </details>;
}
