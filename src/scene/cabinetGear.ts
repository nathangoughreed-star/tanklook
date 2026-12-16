// Where the stand-housed gear stands inside a cabinet (lane CB1, Nathan 2026-11-12: "no overlap ... shift them, or move one out
// and flag it"). Pure numbers (no three.js), shared by the drawing (render/gear/*) and the Checks strip (scene/verdict.ts).
// The pieces stand in a row along the cabinet's inside: canister filter, sump, CO2 cylinder. When the row is longer than the
// inside, the canister then the cylinder stand beside the stand on the floor instead (the sump already must fit: tech.ts).
import { FILTER_MODELS } from '../demand/gear';
import { filterProduct } from '../data/gearCatalog';
import { glassThickness } from './physics';
import { sumpOf, techParts, filterState } from './tech';
import { standInside, standBay, STAND_PANEL, type Bay } from './standspace';
import type { TankSetup } from './types';

export const CO2_CYL_R = 68, CO2_CYL_H = 430, CAN_GAP = 30, PUMP_W = 80, PUMP_H = 60, UV_W = 70, UV_H = 330; // mm: the cylinder's radius and its tallest body; clear space between pieces

export interface CabinetGear {
  /** Centre x (world mm, tank x 0..L) of each piece inside the cabinet; undefined = not in the cabinet (the sump: none; the others: beside it). */
  canisterX?: number; co2X?: number; sumpX?: number; pumpX?: number; uvX?: number;
  /** R268: in a stand with an open shelf, the pieces standing on the shelf (not the floor) and its top above the floor (mm) */
  up?: { can?: boolean; co2?: boolean; pump?: boolean; uv?: boolean }; shelfTop?: number;
  canisterBeside: boolean; co2Beside: boolean; pumpBeside: boolean; uvBeside: boolean;
  /** Plain-language flags for the Checks strip. */
  notes: string[];
}

/** The canister's body (mm): radius and height, from its product or its size class (as render/gear/filter.ts draws it). */
export function canisterBody(S: TankSetup): { r: number; h: number } | undefined {
  if (S.stockFirst && filterState(S) !== 'chosen') return undefined;
  const p = techParts(S).find(q => q.gear === 'filter' && q.model && FILTER_MODELS.find(m => m.id === q.model)?.kind === 'canister'); if (!p) return undefined;
  const m = FILTER_MODELS.find(x => x.id === p.model)!, prod = filterProduct(p.product), s = Math.cbrt(m.gph / 265);
  const pr = prod?.kind === 'canister' ? prod : undefined;
  return { r: pr ? pr.bodyMm.w / 2 : 95 * s, h: pr?.bodyMm.h ?? 380 * s };
}

/** The air pump is in the tech list (render/gear/pump.ts airPump stands it on the floor beside the tank; in a cabinet it goes inside, lane CB3). */
const hasPump = (S: TankSetup) => techParts(S).some(p => p.gear === 'airpump');
/** An inline UV steriliser stands in the stand (render/gear/reef.ts uv): beside a canister or a sump, or with no filter; a HOB's UV is a submersible one on the glass. */
function hasInlineUv(S: TankSetup, sump: boolean) {
  const parts = techParts(S); if (!parts.some(p => p.gear === 'uv')) return false;
  const f = parts.find(p => p.gear === 'filter' && p.model), kind = f && FILTER_MODELS.find(m => m.id === f.model)?.kind;
  return sump || !kind || kind === 'canister';
}
const hasCo2 = (S: TankSetup) => techParts(S).some(p => p.gear === 'co2kit' || p.gear === 'diyco2' || p.gear === 'co2cart' || p.gear === 'co2bscit');

/** The gear's places in a cabinet stand (style 'cabinet'); undefined for no stand or another style, which keep their own layout. */
export function cabinetGear(S: TankSetup): CabinetGear | undefined {
  const room = standInside(S), bay0 = standBay(S); if (!room || (S.stand.style !== 'cabinet' && !bay0?.frame)) return undefined;
  const T = S.tank, t = glassThickness(T, S.render.glass), x0 = -t + STAND_PANEL, notes: string[] = [];
  const can = canisterBody(S), sump = S.water.on ? sumpOf(S) : undefined, co2 = hasCo2(S), bay = bay0;
  if (bay) return bayGear(S, bay, can, sump, co2, room.D);
  const canFits = !can || (can.h + 60 <= room.H && 2 * can.r + 20 <= room.L);
  const items: { k: 'can' | 'sump' | 'co2' | 'uv' | 'pump'; w: number }[] = [];
  if (can && canFits) items.push({ k: 'can', w: 2 * can.r });
  if (sump) items.push({ k: 'sump', w: sump.L });
  if (hasInlineUv(S, !!sump) && UV_H + 20 <= room.H) items.push({ k: 'uv', w: UV_W });
  if (hasPump(S)) items.push({ k: 'pump', w: PUMP_W });
  if (co2) items.push({ k: 'co2', w: 2 * CO2_CYL_R });
  const row = (list: typeof items) => list.reduce((a, i) => a + i.w, 0) + CAN_GAP * Math.max(0, list.length - 1);
  let canisterBeside = !!can && !canFits, co2Beside = false, pumpBeside = false, uvBeside = hasInlineUv(S, !!sump) && UV_H + 20 > room.H;
  // too long for the inside: the canister goes out first, then the cylinder
  if (row(items) > room.L && items.some(i => i.k === 'can')) { items.splice(items.findIndex(i => i.k === 'can'), 1); canisterBeside = true; }
  if (row(items) > room.L && items.some(i => i.k === 'co2')) { items.splice(items.findIndex(i => i.k === 'co2'), 1); co2Beside = true; }
  if (row(items) > room.L && items.some(i => i.k === 'uv')) { items.splice(items.findIndex(i => i.k === 'uv'), 1); uvBeside = true; }
  if (row(items) > room.L && items.some(i => i.k === 'pump')) { items.splice(items.findIndex(i => i.k === 'pump'), 1); pumpBeside = true; }
  // spread the row over the inside with equal gaps at both ends and between
  const free = Math.max(0, room.L - items.reduce((a, i) => a + i.w, 0)), gap = free / (items.length + 1), out: CabinetGear = { canisterBeside, co2Beside, pumpBeside, uvBeside, notes };
  let x = x0 + gap;
  // order: canister, sump, cylinder (the canister's hoses on the left, as before)
  for (const i of items) { const c = x + i.w / 2; if (i.k === 'can') out.canisterX = c; else if (i.k === 'sump') out.sumpX = c; else if (i.k === 'co2') out.co2X = c; else if (i.k === 'pump') out.pumpX = c; else out.uvX = c; x += i.w + gap; }
  if (canisterBeside) notes.push('The canister filter does not fit in the stand with the rest of the gear, so it stands beside the stand.');
  if (co2Beside) notes.push('The CO2 cylinder does not fit in the stand with the rest of the gear, so it stands beside the stand.');
  if (uvBeside) notes.push('The UV steriliser does not fit in the stand with the rest of the gear, so it stands beside the stand.');
  if (pumpBeside) notes.push('The air pump does not fit in the stand with the rest of the gear, so it stands beside the stand.');
  return out;
}

/** R268: a cabinet with an open shelf (half / center / arch): the gear stands in the open bay (on the floor under the shelf when it fits there, else on top of the shelf), else in
 *  the closed half when its inside height, width and depth take the piece (behind the panel: not seen), only then beside the stand (and the Checks strip says so). Each level is its own row. */
function bayGear(S: TankSetup, bay: Bay, can: ReturnType<typeof canisterBody>, sump: ReturnType<typeof sumpOf>, co2: boolean, depth: number): CabinetGear {
  const notes: string[] = [], bw = bay.x1 - bay.x0, ceil = { lo: bay.lowerH, up: bay.shelfTop + bay.upperH };
  type K = 'can' | 'sump' | 'co2' | 'uv' | 'pump';
  const want: { k: K; w: number; h: number; base0: boolean }[] = [];
  if (can) want.push({ k: 'can', w: 2 * can.r, h: can.h + 60, base0: true });
  if (hasInlineUv(S, !!sump)) want.push({ k: 'uv', w: UV_W, h: UV_H + 20, base0: false });
  if (hasPump(S) && !bay.frame) want.push({ k: 'pump', w: PUMP_W, h: PUMP_H + 10, base0: false });
  if (co2) want.push({ k: 'co2', w: 2 * CO2_CYL_R, h: CO2_CYL_H + 20, base0: true });
  const rows: Record<'lo' | 'up' | 'cl', { k: K; w: number }[]> = { lo: sump && !bay.frame ? [{ k: 'sump', w: sump.L }] : [], up: [], cl: [] }, out: CabinetGear = { canisterBeside: false, co2Beside: false, pumpBeside: false, uvBeside: false, notes, up: {}, shelfTop: bay.shelfTop };
  const FLAG = { can: 'canisterBeside', co2: 'co2Beside', uv: 'uvBeside', pump: 'pumpBeside' } as const, NAME = { can: 'canister filter', co2: 'CO2 cylinder', uv: 'UV steriliser', pump: 'air pump' };
  const beside = (k: Exclude<K, 'sump'>) => { out[FLAG[k]] = true; notes.push(`The ${NAME[k]} does not fit in the stand's open bay${bay.closed ? ' or its closed side' : ''}, so it stands beside the stand.`); };
  const len = (l: { w: number }[]) => l.reduce((a, i) => a + i.w, 0) + CAN_GAP * Math.max(0, l.length - 1);
  for (const p of want) {
    // the order: the open bay (under the shelf, then on it), then the closed half if its inside height, width and depth take the piece, only then beside the stand
    const cw = bay.closed ? bay.closed.x1 - bay.closed.x0 : 0;
    const lvl = (['lo', 'up'] as const).find(v => (v === 'up' ? bay.shelfTop + 2 : p.base0 ? 0 : bay.kick) + p.h <= ceil[v] && p.w + 20 <= bw && len([...rows[v], p]) <= bw)
      ?? (bay.closed && (p.base0 ? 0 : bay.kick) + p.h <= bay.closed.H && p.w + 20 <= cw && p.w + 20 <= depth && len([...rows.cl, p]) <= cw ? 'cl' as const : undefined);
    if (lvl) { rows[lvl].push(p); if (lvl === 'up') (out.up as Record<string, boolean>)[p.k] = true; } else beside(p.k as Exclude<K, 'sump'>);
  }
  for (const lvl of ['lo', 'up', 'cl'] as const) {
    const [lx0, lx1] = lvl === 'cl' ? [bay.closed?.x0 ?? 0, bay.closed?.x1 ?? 0] : [bay.x0, bay.x1];
    const list = rows[lvl], gap = Math.max(0, lx1 - lx0 - list.reduce((a, i) => a + i.w, 0)) / (list.length + 1); let x = lx0 + gap;
    for (const i of list) { const c = x + i.w / 2; if (i.k === 'can') out.canisterX = c; else if (i.k === 'sump') out.sumpX = c; else if (i.k === 'co2') out.co2X = c; else if (i.k === 'pump') out.pumpX = c; else out.uvX = c; x += i.w + gap; }
  }
  return out;
}
