// B-22 (R313, 2026-12-05; L2 R7): the published findings the group, betta and nitrate lines rest on, said in one place. Text only: no
// number, band or verdict reads these. What was actually read is recorded in provenance.ts and sources.json (abstract or full text).

/** Nitrate: the 40 ppm (9 mg N/L) target is a hobby ceiling, not a safe level. Camargo et al. 2005 (Chemosphere 58:1255, abstract read):
 *  10 mg NO3-N/l "can adversely affect, at least during long-term exposures" freshwater invertebrates, fishes and amphibians, and "a maximum
 *  level of 2 mg NO3-N/l would be appropriate for protecting the most sensitive freshwater species" (2 mg N/L = about 9 ppm NO3; 10 = about 44 ppm). */
export const NITRATE_EVIDENCE = 'The 40 ppm target is a ceiling, not a safe level: a review (Camargo et al. 2005) found that about 44 ppm (10 mg N/L) can harm freshwater invertebrates, fish and amphibians over long exposures, and suggests about 9 ppm (2 mg N/L) for the most sensitive species.';

/** Neon tetra and white cloud: Saxby et al. 2010 (Appl. Anim. Behav. Sci. 125:195, abstract read): they "displayed reduced aggression and
 *  darting and spent more time shoaling in larger groups". It makes no such finding for tiger barbs or angelfish, so those lines carry nothing. */
const SHOAL = new Set(['neon', 'neonb', 'whitecloud', 'whitecloudb']);
export const SHOAL_EVIDENCE = 'Saxby et al. 2010 found neon tetras and white clouds showed less aggression and darting, and shoaled more, in larger groups.';
export const groupEvidence = (id: string): string | undefined => SHOAL.has(id) ? SHOAL_EVIDENCE : undefined;

/** Betta: Oldfield & Murphy 2024 (Animal Welfare 33:e1, abstract read): "at least a 10-L aquarium is required to ensure full expression of
 *  swimming behaviour" and "even the use of very large aquaria cannot guarantee peaceful cohabitation between two males". */
const BETTAS = new Set(['betta', 'bettab']);
export const BETTA_EVIDENCE = 'Oldfield & Murphy 2024: even very large tanks (tested up to 378 L, 100 gal) cannot guarantee two males live peacefully, and at least 10 L (2.6 gal) is needed for a male to swim normally.';
export const bettaEvidence = (id: string): string | undefined => BETTAS.has(id) ? BETTA_EVIDENCE : undefined;
