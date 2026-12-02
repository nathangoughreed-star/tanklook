// Dev server only (lane BU1): the default tank with an airline end / CO2 / sponge filter, a picture per setup. Driven by scripts/bu1-shots.mjs.
// shot(name, { bub, air, co2, sponge, az, el, zoom, t }) -> shots/bu1_<name>.png (bub = a data/gear/bubblers.json id, '' = the plain stone)
const wait = ms => new Promise(r => setTimeout(r, ms));
export async function shot(name, o = {}) {
  const { store, viewer } = window.__gb;
  const te = { ...(await import('/src/scene/techEdit.ts')), ...(await import('/src/scene/tech.ts')) };
  store.edit(S => {
    let t = { rows: { heater: 'none', filter: 'none' }, heaters: [], filters: [] };
    if (o.air) { t = te.withChoice({ ...S, tech: t }, 'air', 'airstone'); }
    if (o.air && o.bub) t = te.setBubbler({ ...S, tech: t }, o.bub ?? '');
    if (o.sponge) t = te.addFilter({ ...S, tech: t }, 'sponge');
    if (o.co2) t = te.withChoice({ ...S, tech: t }, 'co2', 'pressurized');
    S.tech = t;
  });
  store.cam(c => { c.az = o.az ?? 12; c.el = o.el ?? 8; c.zoom = o.zoom ?? 1; });
  store.select(null);
  await wait(2500); await viewer.buildNow?.(); await wait(1200);
  const blob = await viewer.exportPNG(1);
  await fetch('/__shot?name=bu1_' + name, { method: 'POST', body: blob });
  return name;
}
