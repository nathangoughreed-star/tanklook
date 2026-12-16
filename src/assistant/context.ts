// AI1 phase 2: read-only adapters. `tankContext` is the compact design snapshot sent with a request (no per-frame state, no save history);
// `searchCatalog` answers the model's bounded catalog queries from the REAL catalogs (tanks.json, stands.json), so every id it can
// propose exists. Both only read; neither touches the store.
import { TANK_MODELS, modelGallons, getTankModel, nominalGalOf } from '../data/tanks';
import { standOf, standsFor, standCheck, standLabel } from '../data/stands';
import { filledLb } from '../shell/logic/tank';
import { volume } from '../scene/physics';
import { IN } from '../units';
import { GEN_STYLES } from './commands';
import type { Store } from '../scene/store';

export interface TankContext {
  revision: number;
  tank: { presetId: string | null; name: string | null; gallons: number; sizeIn: string };
  stand: { shown: boolean; standId: string | null; label: string | null; finish: string };
  layout: string;
  counts: { fish: number; pieces: number };
  species: { id: string; n: number }[];
  locks: { objects: number; roster: number };
  /** true when the design is empty enough that a new tank or style replaces nothing the person made */
  empty: boolean;
}

export function tankContext(store: Store): TankContext {
  const T = store.tank, m = T.product?.model ? getTankModel(T.product.model) : undefined, sp = standOf(T);
  const by = new Map<string, number>(); for (const f of T.fish) by.set(f.species, (by.get(f.species) ?? 0) + 1);
  const tk = T.tank as { L: number; D: number; H: number };
  return {
    revision: store.rev,
    tank: { presetId: m?.id ?? null, name: m?.name ?? null, gallons: +volume(T.tank).gallons.toFixed(1), sizeIn: [tk.L, tk.D, tk.H].map(v => +(v / IN).toFixed(1)).join('x') },
    stand: { shown: T.stand.show, standId: sp?.id ?? T.stand.product ?? null, label: sp ? standLabel(sp) : null, finish: T.stand.finish },
    layout: T.layout.id,
    counts: { fish: T.fish.length, pieces: T.items.length },
    species: [...by].slice(0, 12).map(([id, n]) => ({ id, n })),
    locks: { objects: T.locks?.objects.length ?? 0, roster: T.locks?.roster.length ?? 0 },
    empty: !T.fish.length && !T.items.length,
  };
}

export type SearchKind = 'tank_preset' | 'stand' | 'style';
export interface SearchQuery { kind: SearchKind; query?: string; limit?: number }
export interface SearchHit { id: string; label: string; [k: string]: unknown }
export interface SearchResult { kind: SearchKind; total: number; hits: SearchHit[]; note?: string }
const MAX_HITS = 8;

/** Bounded, read-only. Tank presets match on name / tags / gallons ("40 breeder"); stands list only those that fit the CURRENT tank and its filled weight. */
export function searchCatalog(store: Store, q: SearchQuery): SearchResult {
  const limit = Math.max(1, Math.min(MAX_HITS, Math.floor(q.limit ?? MAX_HITS)));
  const words = (q.query ?? '').toLowerCase().split(/[^a-z0-9.]+/).filter(Boolean).slice(0, 8);
  const score = (hay: string) => words.length ? words.filter(w => hay.includes(w)).length : 1;
  if (q.kind === 'style') {
    const all = GEN_STYLES.map(id => ({ id, label: id })).filter(h => score(h.id) > 0);
    return { kind: q.kind, total: all.length, hits: all.slice(0, limit), note: 'Freshwater styles the generator can draw.' };
  }
  if (q.kind === 'tank_preset') {
    const rows = TANK_MODELS.filter(m => !m.terrarium).map(m => {
      const hay = `${m.name} ${(m.tags ?? []).join(' ')} ${m.ratedGal} gal ${m.id}`.toLowerCase();
      return { m, s: score(hay) + (words.includes(String(m.ratedGal)) ? 2 : 0) };
    }).filter(r => r.s > 0).sort((a, b) => b.s - a.s || a.m.ratedGal - b.m.ratedGal);
    return { kind: q.kind, total: rows.length, hits: rows.slice(0, limit).map(({ m }) => ({ id: m.id, label: m.name, ratedGal: m.ratedGal, gallons: +modelGallons(m).toFixed(1), tags: m.tags ?? [], sizeIn: [m.outer.L, m.outer.D, m.outer.H].map(v => +(v / IN).toFixed(1)).join('x') })) };
  }
  const T = store.tank, gal = volume(T.tank).gallons, lb = filledLb(T);
  const sold = nominalGalOf(T.tank), fit = standsFor(T.tank, true, { lb, gal, ...(sold !== undefined ? { sold } : {}) }).map(p => ({ p, s: score(`${p.brand} ${p.line} ${p.color} ${p.finish} ${p.kind}`.toLowerCase()) })).filter(r => r.s > 0).sort((a, b) => b.s - a.s || a.p.priceUsd - b.p.priceUsd);
  return { kind: 'stand', total: fit.length, hits: fit.slice(0, limit).map(({ p }) => ({ id: p.id, label: standLabel(p), kind: p.kind, finish: p.finish, color: p.color, priceUsd: Math.round(p.priceUsd), warn: standCheck(p, lb, gal, nominalGalOf(T.tank))?.text ?? null })),
    note: fit.length ? 'Only stands that fit the current tank.' : 'No stand product fits the current tank size; the budget uses a generic estimate.' };
}
