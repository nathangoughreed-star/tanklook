// QA33 (R357, Nathan 12-12: "add the nitrate and water-change rows to the Habitat drawer behind an off flag; I will dogfood and decide if we keep or not").
//  ?nitrate  adds a "Nitrate and water changes" block to the Habitat drawer: the modeled nitrate rise, the nitrate-only weekly water change (with the routine 10 % a week and the
//            ammonia note kept apart, QA29 wording) and the rough-figures caveat. Default OFF: with it off the drawer is DOM-identical to before.
//  The numbers are the stocking engine's own (`stockingMemo(S).nitrogen`), the ones the never-mounted Habitat tile (ui/fullnessTile.ts) read. They follow `?nitrogen`: the old nitrogen model by default, the B-18 model only when `?nitrogen` is on. This flag never turns `?nitrogen` on.
// `window.__nitrate` overrides the URL (tests, the preview harness), modelled on scene/fitgearFlag.ts.
type W = { __nitrate?: boolean };
export function nitrateRowsOn(search: string = typeof location === 'undefined' ? '' : location.search): boolean {
  if (typeof window !== 'undefined') { const o = (window as unknown as W).__nitrate; if (o !== undefined) return o; }
  const v = new URLSearchParams(search).get('nitrate');
  return v !== null && v !== '0' && v !== 'false' && v !== 'off';
}
