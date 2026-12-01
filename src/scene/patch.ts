// Established-patch density limit (lane PD1, R234, Nathan 2026-11-30): "the max density should be a fully established patch
// of it (maybe final old-growth density is determined by nutrients/light/co2)". The Stems / Density slider of a placed plant
// stops at what a fully established patch of that species holds: data/plant-patch.json (a sourced guess per species) times
// a tank-tier scale (labelled guess, below), unless the plant has its own override (Item.stemsMax / Item.densMax).
// A plant's own auto look is always allowed (the limit never drops under what the species draws by itself).
import data from '../data/plant-patch.json';
import { clumpAuto } from '../render/plant3d';
import { GROW_RATE, speedOf } from './growtime';
import { MAX_STEMS } from './items';
import type { PlantType } from '../art/plants';
import type { GrowFeed, Item, TankSetup } from './types';

interface Row { conf: string; src: string; url: string }
export const PATCH_STEMS = data.stems as unknown as Record<string, Row & { perSqIn: number }>;
export const PATCH_TIME = data.timeline as unknown as Record<string, { start: number; wexp: number; conf: string; src: string; daughters?: number; daughtersSrc?: string }>;
export const PATCH_FLOAT = data.floaters as unknown as Record<string, Row & { mat: number }>;

/** How much the tank's feeding changes the END density of an established patch (0 = none, 1 = the full guess below).
 *  PD1 research (2026-11-30, Nathan: "whatever is more realistic based on our research"): no source separates a low-tech
 *  patch's final density from its speed (McFarland, Barko & Smart 1991: vallisneria shoot density FELL as biomass rose; the
 *  CO2 effect is on growth and allocation; hobbyist accounts say low-tech fills slowly, not thinner), so the end density is
 *  the same in every tank and feeding only sets the speed (GROW_RATE, already in the growth timeline). The knob stays so a
 *  sourced factor can be dropped in. Notes: research/plant-patch-density.md. */
export const DENSITY_TIER_EFFECT = 0;
/** Tank-tier scale on the established density, against a CO2 + ferts tank (1.0): at full effect the square root of the
 *  species' growth-rate ratio at that feeding (a fast grower in low-tech 0.63, a slow one 0.82), a GUESS; now scaled by
 *  DENSITY_TIER_EFFECT, so 1.0 until a source says otherwise. The fit state (PG1) is not wired in. */
export const tierScale = (variant: string, feed: GrowFeed) => { const sp = speedOf(variant), full = Math.sqrt(GROW_RATE[feed][sp] / GROW_RATE.co2[sp]); return 1 - DENSITY_TIER_EFFECT * (1 - full); };

const areaSqIn = (spreadMm: number) => Math.PI * (spreadMm / 25.4 / 2) ** 2;

/** The most stems / crowns a clump of `variant` with `spreadMm` across holds when established; undefined = no limit. */
export function stemLimit(it: Item, s: TankSetup, spreadMm?: number): number | undefined {
  const row = PATCH_STEMS[it.variant]; if (!row) return undefined;
  const auto = clumpAuto(it.variant as PlantType, it.seed, it.size), sp = spreadMm ?? it.spread ?? auto.spread;
  if (it.stemsMax != null) return Math.min(MAX_STEMS, Math.max(1, Math.round(it.stemsMax)));
  const est = Math.round(row.perSqIn * tierScale(it.variant, s.grow.feed) * areaSqIn(sp));
  return Math.min(MAX_STEMS, Math.max(1, auto.stems, est));
}
/** A floater's densest mat, % of the species' own. */
export function densLimit(it: Item, s: TankSetup): number | undefined {
  const row = PATCH_FLOAT[it.variant]; if (!row) return undefined;
  if (it.densMax != null) return Math.min(300, Math.max(100, Math.round(it.densMax)));
  return Math.max(100, Math.round(row.mat * tierScale(it.variant, s.grow.feed) * 100 / 5) * 5);
}

/** R235 (Nathan 2026-11-30, "B"): a patch the user placed (own spread or count) below its limit fills in toward it AND
 *  widens as it reproduces. `fill` = stems or crowns by growth 1, `reach` = the circle (mm) they spread over. The patch
 *  widens by the square root of how far under its limit it is planted (at most 2.5x), then holds the established density
 *  over that wider circle. undefined = nothing to grow into (no limit for the species, or the look is the species' own). */
export function patchTarget(it: Item, s: TankSetup): { fill: number; reach: number; start: number; wexp: number } | undefined {
  if (it.spread == null && it.stems == null) return undefined;
  if (!PATCH_STEMS[it.variant]) return undefined;
  const auto = clumpAuto(it.variant as PlantType, it.seed, it.size), n0 = it.stems ?? auto.stems, sp = it.spread ?? auto.spread;
  const lim0 = stemLimit(it, s, sp); if (lim0 == null) return undefined;
  const R = Math.max(1, lim0 / Math.max(1, n0)), reach = Math.round(sp * Math.min(2.5, Math.sqrt(R)));
  let fill = Math.max(n0, stemLimit(it, s, reach) ?? n0), wide = reach;
  // crypts / balansae spread by few daughters per mother: at most (1 + daughters) x the planted count (a user's own limit wins)
  const dau = PATCH_TIME[it.variant]?.daughters;
  if (dau != null && it.stemsMax == null && fill > n0 * (1 + dau)) { fill = n0 * (1 + dau); wide = Math.min(reach, Math.round(sp * Math.sqrt(1 + dau))); }
  const tl = PATCH_TIME[it.variant];
  return { fill, reach: wide, start: tl?.start ?? 0, wexp: tl?.wexp ?? 1 };
}
