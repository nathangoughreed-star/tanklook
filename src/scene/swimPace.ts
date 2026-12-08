// Per-species swim pace (R88): a multiplier on cruise speed for the free-roam sim. 1 = a tetra / danio. Slow hoverers
// (labyrinth fish: gouramis feel their way with the pectoral feelers) cruise well below that, glide and pause.
// Add a species id here and every fish of it inherits the pace.
export const SLOW_PACE: Record<string, number> = {
  gourami: 0.4, dwarfgourami: 0.4, honeygourami: 0.4,
  sparklinggourami: 0.35, croakinggourami: 0.4, // Trichopsis (FS1 R89): "sluggish environments" (Seriously Fish)
};
/** LO2 review fixture only (`?lo2pace=platy:2.2,angel:4.5`, with ?scene=lo2): a per-species pace override so a tank can hold fish at speeds the beat policy acts on. No query = the table above, unchanged. */
const reviewPace = (speciesId: string): number | undefined => {
  if (typeof location === 'undefined') return undefined;
  const v = new URLSearchParams(location.search).get('lo2pace'); if (!v) return undefined;
  for (const t of v.split(',')) { const [k, x] = t.split(':'); if (k === speciesId && Number.isFinite(+x) && +x > 0) return Math.min(8, +x); }
  return undefined;
};
export const swimPace = (speciesId: string): number => reviewPace(speciesId) ?? SLOW_PACE[speciesId] ?? 1;
export const SWIM_PACE = SLOW_PACE; // FS1 test name
