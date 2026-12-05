// R300 / PO1 experiment switches (owner-approved objective, 2026-12-04). ALL DEFAULT OFF: a variant exists only when its name is in the
// page address, `?po1=grain8,...`; nothing here changes what ships. Names:
//   grain8   gravel / sand grains under 8 mm (the far, non-close ones that are 20 triangles each) are 8-triangle octahedra instead
//            of 20-triangle icosahedra: a visible-tradeoff experiment (silhouette of single grains), render/grains.ts stoneGeos.
// Read once at load, like `?fx=`; tests and node import this module with no location, so every switch is then off.
const fromPage = () => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('po1'); } catch { return null; } };
const set = new Set((fromPage() ?? '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean));
//   unicache skip re-sending a vector uniform identical to what its program location already holds (render/uniformCache.ts): an invisible
//            CPU optimization candidate, exact compare, pixels identical.
//   gov<N>   the motion-time governor's frame budget in ms (default 26, e.g. gov20: steps resolution down earlier, aiming near 50 fps). The
//            existing governor with another number; no second governor.
//   cad      settled swim/sway redraws at least every 25 ms and at 2x their cost (default floor 33 ms, 3x): smoother pacing, more GPU work.
const num = (re: RegExp) => { for (const n of set) { const m = re.exec(n); if (m) return +m[1]; } return 0; };
export const PO1 = { grain8: set.has('grain8'), unicache: set.has('unicache'), gov: num(/^gov(\d+)$/), cad: set.has('cad') };
