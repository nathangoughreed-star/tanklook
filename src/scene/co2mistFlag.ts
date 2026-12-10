// BB1 (R350): the ?co2mist flag, default OFF. On: a CO2 diffuser's mist is an animated stream (gear/bubbles.ts, a fine, dense, slow "mist" variant of the
// airstone stream) rising and drifting with the flow, instead of 60 still grains. `window.__co2Mist` overrides the URL (tests, the preview harness).
export function co2MistOn(search: string = typeof location === 'undefined' ? '' : location.search): boolean {
  const w = (globalThis as unknown as { __co2Mist?: boolean }).__co2Mist; if (w !== undefined) return w;
  const v = new URLSearchParams(search).get('co2mist');
  return v !== null && v !== '0' && v !== 'false' && v !== 'off';
}
