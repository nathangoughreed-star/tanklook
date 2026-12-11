// QA20 (R351, LJ1 04C): the ?propcost flag, default OFF. On: while a proposal (Discover's preview) is shown, the header's cost figure is labelled as the current tank's and the proposal's
// set-up cost, monthly cost and weekly time (and the change) stand beside it, priced exactly as Apply will price the result. `window.__propCost` overrides the URL (tests, the preview harness).
export function propCostOn(search: string = typeof location === 'undefined' ? '' : location.search): boolean {
  if (typeof window !== 'undefined') { const w = (window as unknown as { __propCost?: boolean }).__propCost; if (w !== undefined) return w; }
  const v = new URLSearchParams(search).get('propcost');
  return v !== null && v !== '0' && v !== 'false' && v !== 'off';
}
