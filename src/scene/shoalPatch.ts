// R322 B-35: reversible school patch for the live sim (scene/swimSim.ts, flag opts.shoal, default off; behavior/params.ts shoalOn).
// A school (tight group) used to be one on/off switch: gSub (pulse-glide / cruise / hover) was copied to every member each step and every member aligned to the
// group heading at weight 1, so 29 % of frames had 8+ of 10 danios nearly stopped at once and polarization never fell below 0.5 (research/sprint-2026-12-04/L4-fish-behavior.md D2, D3).
// The patch gives each group a school / shoal state on a 20-60 s clock: a school follows the group style after a personal delay of 0-3 s, a shoal lets every fish run its own style
// clock and keeps its own heading (alignment weight 1 -> 0.2). An alarm forces school at once. Miller & Gerlai 2012 (zebrafish): groups switch between polarized schools and weakly
// polarized shoals within seconds.
/** Share of the time a group spends as a shoal. Danio-like fast schoolers high; the tight "ball" species low. */
export const SHOAL_SHARE: Record<string, number> = { danio: 0.7, whitecloud: 0.6, cpd: 0.7, neon: 0.5, cardinal: 0.3, rummynose: 0.3, harlequin: 0.5 };
export const SHOAL_DEFAULT = 0.55;
export const shoalShare = (kind: string | undefined): number => (kind !== undefined && SHOAL_SHARE[kind] !== undefined ? SHOAL_SHARE[kind] : SHOAL_DEFAULT);
