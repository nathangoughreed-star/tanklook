// BB1 (R350) / BB4 (R363): the animated CO2 diffuser mist is the DEFAULT (Nathan 12-12 "default if performance is good"; the BB4 perf check found no cost, research/chatgpt/BB4-co2mist-default-perf-writeup-2026-12-12.md).
// A diffuser's mist is an animated stream (gear/bubbles.ts, a fine, dense, slow "mist" variant of the airstone stream) rising and drifting with the flow.
// `?co2mist=0` (or false / off) is the off override: the still snapshot of the same mist (gear/co2MistStatic.ts). `window.__co2Mist` (true / false) overrides the URL (tests, the preview harness).
export function co2MistOn(search: string = typeof location === 'undefined' ? '' : location.search): boolean {
  const w = (globalThis as unknown as { __co2Mist?: boolean }).__co2Mist; if (w !== undefined) return w;
  const v = new URLSearchParams(search).get('co2mist');
  return v === null || (v !== '0' && v !== 'false' && v !== 'off');
}
