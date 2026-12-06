// B-19 (R321, 2026-12-06): a default predation Caution for fish with no `prey` rule, by diet class and size. ON BY DEFAULT since
// Nathan's ruling "D3 add with your rec" (12-06, relayed by C35; research/decisions.md): ?predation=off in the URL, or
// setDefaultPredation(false) in tests, restores the old silent output exactly (test/predationDefault.test.ts).
// Not a blocker: it only ever adds a Caution, because one care page saying "tankmates too large to swallow" is not proof a given
// neon is eaten. Species with a care.ts `prey` rule or `preyChecked` mark are never touched.

/** 'piscivore' hunts fish as its main food; 'carnivore' eats fish and shrimp that fit its mouth when it meets them. Anything else
 *  (herbivores, grazers, micro-predators that take fry or eggs only) is not listed, so it stays as before. Each class below was read
 *  on a care page (research/chatgpt/HN1-B19-predation-lines-2026-12-06.md, sources in provenance.ts PREDATOR_DIET). */
export const PREDATOR_DIET: Record<string, 'piscivore' | 'carnivore'> = {
  arowana: 'piscivore',
  firemouth: 'carnivore', electricblueacara: 'carnivore', syno: 'carnivore',
  // goldfish and comet are held out: their only evidence is an RSPCA line (tankmates larger than the mouth) and an uncited Wikipedia
  // sentence, and their pairs with tropical fish already read Problem on temperature. Add them when a care page is read.
};

/** The longest prey, as a share of the predator's length, a piscivore takes: Mihalitsis & Bellwood 2017 (PLoS ONE 12(9):e0184679)
 *  measured maximum prey length at 0.56 (Cephalopholis urodeta) and 0.41 (Paracirrhites forsteri) of the predator's standard length;
 *  0.5 sits between. Two reef ambush predators in an aquarium, so a stand-in for a silver arowana, not a measurement of one. */
export const PISCIVORE_SHARE = 0.5;
/** The same for a 'carnivore' (eats fish and shrimp that fit when it meets them). ASSUMPTION: an opportunist takes a smaller share
 *  than a specialist; no paper was read for it, so it is a placeholder for the Nathan decision, and the Caution text says "estimate". */
export const CARNIVORE_SHARE = 0.33;
const PREY_LENGTH_SHARE = { piscivore: PISCIVORE_SHARE, carnivore: CARNIVORE_SHARE } as const;
export const preyLengthShare = (d: 'piscivore' | 'carnivore'): number => PREY_LENGTH_SHARE[d];

/** Armored and bottom-dwelling catfish and loaches: a mid-water cichlid (IGNORES_ARMORED_BOTTOM) is not expected to eat them, so the
 *  default Caution skips these prey. Nathan's rec D3, 12-06: the weak class of the hand-check list (research/chatgpt/HN1-B19-predation-lines-2026-12-06.md),
 *  including the one implausible line (firemouth + panda cory). A judgment from the lists above, no paper read. */
export const ARMORED_BOTTOM_PREY: ReadonlySet<string> = new Set([
  'bronzecory', 'pepperedcory', 'pandacory', 'pygmycory', 'sterbai', 'saltpepper', 'falsejulii', 'pleco', 'clownpleco', 'bristlenose', 'oto', 'hillstream',
  'yoyoloach', 'clownloach', 'dwarfchainloach', 'kuhli',
]);
export const IGNORES_ARMORED_BOTTOM: ReadonlySet<string> = new Set(['firemouth', 'electricblueacara']);

const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('predation') : null;
let on = q !== 'off' && q !== '0';
/** Is the default predation Caution on? On unless the page was opened with ?predation=off. */
export const defaultPredationOn = (): boolean => on;
/** Tests and the matrix script switch it. */
export const setDefaultPredation = (v: boolean): void => { on = v; };
