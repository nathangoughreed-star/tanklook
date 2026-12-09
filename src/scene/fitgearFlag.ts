// QA7 (R343, DQA-02 O4 / O5): the ?fitgear flag, default OFF. On: "Fits this tank" judges a species by the tank and the animals, never by gear that is simply not chosen yet
// (an unchosen filter or heater is the Habitat card's "Not chosen yet" line, not a reason to hold an animal back), and the animal door starts the tank with the lid, filter and
// heater the animals need, so the first reading is not "Problem". `window.__fitGear` overrides the URL (tests, the preview harness).
export function fitGearOn(search: string = typeof location === 'undefined' ? '' : location.search): boolean {
  if (typeof window !== 'undefined') { const w = (window as unknown as { __fitGear?: boolean }).__fitGear; if (w !== undefined) return w; }
  const v = new URLSearchParams(search).get('fitgear');
  return v !== null && v !== '0' && v !== 'false' && v !== 'off';
}
