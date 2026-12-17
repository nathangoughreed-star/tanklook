// R413 (Nathan 2026-12-17): "Do not give warnings (gray is fine) for sex ratio issues on species not sold by sex." For a species not sold by
// sex (data/soldSex.ts) the group lines and care needs below named a sex or a ratio; each is reworded without it (or dropped, where the
// line was only sex advice: the generated band line replaces it). Group-size numbers and pairing lines are not touched. test/r413Dimorphism.test.ts
// fails if a species not sold by sex shows male / female / sex / ratio wording in any line the app prints.
export type SexFreeMsg = Partial<Record<'avoid' | 'ok' | 'good' | 'great', string | null>>;
export const SEX_FREE_MSG: Record<string, SexFreeMsg> = {
  boesemani: { avoid: 'Too few: they harass each other, and sparring has less outlet in small groups' },
  convict: { avoid: 'Best kept as a pair; a lone fish is fine but a pair shows the real behaviour' },
  threespot: { ok: null },
  gourami: { ok: null },
  yellowlab: { avoid: null },
  labeo: { avoid: 'Too few: the dominant fish may harass the others when there are not enough targets', ok: 'Workable with hiding rocks essential' },
  auratus: { avoid: 'Singles and pairs: the dominant fish can be relentless and may kill the other', ok: 'Only in a group of 6 or more; rivals are killed' },
  livingstonii: { good: 'A group of 4 or more if breeding', great: '5 or more, needs a very large tank' },
  afra: { ok: null },
  paradisefish: { ok: 'One alone, or a few in a very large tank; they fight their own kind (Seriously Fish)' },
  frontosa: { avoid: 'A gregarious fish: Seriously Fish advises at least 5 and ideally 10 or more; a lone fish or a small group is stressed and a dominant fish picks on the rest' },
  peapuffer: { good: null },
  dartfrog: { great: 'A pair or a small group; adults may turn on each other' },
  greenanole: { ok: 'Fine alone or as a pair' }, greenanolebrown: { ok: 'Fine alone or as a pair' }, brownanole: { ok: 'Fine alone or as a pair' },
  bicolorblenny: { ok: 'Keep one; it bullies other blennies, small gobies and firefish, and will not share with another bicolor unless a bonded pair' },
};
/** care needs (data/careNeeds.ts): the text starting with `from` becomes `to` (null = dropped) */
export const SEX_FREE_NEEDS: Record<string, [string, string | null][]> = {
  threespot: [['Temperament:', 'Temperament: territorial, and some turn spiteful as they mature; keep with robust tankmates']],
  peacockgudgeon: [['Territory:', 'Territory: they flare and squabble with each other; keep a small group with cover to break sight lines']],
  paradisefish: [['Tankmates:', 'Tankmates: aggressive to their own kind and to fish their size or smaller; never with bettas, guppies, small tetras or similar-shaped fish']],
  frontosa: [['Adult size:', 'Adult size: sold at 1-3 in but the biggest reach about 13 in; a group needs a tank 6-8 ft long and 2 ft front to back'],
    ['Group:', 'Group: keep at least five, so a dominant fish\'s aggression is spread out']],
};
