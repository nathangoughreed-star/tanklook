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
export const PATCH_FLOAT = data.floaters as unknown as Record<string, Row & { mat: number }>;

/** Tank-tier scale on the established density, against a CO2 + ferts tank (1.0). GUESS: the square root of the species'
 *  growth-rate ratio at that feeding (GROW_RATE), so a fast grower in a low-tech tank (rate 2 against 5) tops out at
 *  0.63 of the CO2 patch and a slow one (1 against 1.5) at 0.82. Light and CO2 limit the standing biomass, not just the
 *  speed, but no source gives the ratio; the fit state (PG1) is not wired in. */
export const tierScale = (variant: string, feed: GrowFeed) => { const sp = speedOf(variant); return Math.sqrt(GROW_RATE[feed][sp] / GROW_RATE.co2[sp]); };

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
