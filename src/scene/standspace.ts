// The room inside the stand a sump stands in (lane SF, Nathan 2026-10-26: "just say it wont fit in the stand and dont allow both
// the sump and stand. no sticking out of the stand walls"). The sizes follow how render/build.ts draws each stand style.
import { glassThickness } from './physics';
import { TABLE_TOP } from './table';
import { sumpOf } from './tech';
import { standOf } from '../data/stands';
import { shapeOf } from './shape';
import type { TankSetup } from './types';

/** A cabinet's panel thickness, mm (sides, back, top; the doors stand proud of the carcass, build.ts DOOR_T). */
export const STAND_PANEL = 18;
/** A frame stand's square tube, mm (build.ts TUBE). */
const TUBE = 38;

export interface Room { L: number; D: number; H: number }
type Box = { L: number; D: number; H: number };

/** The open bay of a catalogue cabinet with an open shelf (R268; the same arithmetic as render/standModel.ts cabinet()): its inside faces in tank x (mm), the room
 *  under the shelf (`lowerH`, above the gear's floor line), the shelf's top above the floor (`shelfTop`) and the room over it (`upperH`). The closed half or the doors' side are not
 *  bays. Undefined for a stand with no open shelf, or one not drawn from its look (not a rectangle's, or the doors open and the generic cabinet drawn). */
export interface Bay {
  x0: number; x1: number; lowerH: number; shelfTop: number; upperH: number; kick: number; frame?: boolean;
  /** The closed half of a half-open cabinet (Seapora Roman, Marineland Modern mirrored): its inside faces in tank x (mm) and its height above the gear's floor line. The product data has no
   *  shelf or interior for it (stands.json look has `halfW`, `halfClosed`, `halfDoor` only; render/standModel.ts draws one slab), so it is ONE full-height space. A piece in it is
   *  behind the panel or door and simply not seen, as in a closed-door cabinet. Absent for a stand with no closed half. */
  closed?: { x0: number; x1: number; H: number };
}
export function standBay(S: TankSetup): Bay | undefined {
  if (!S.stand.show || (S.stand.style !== 'cabinet' && S.stand.style !== 'frame')) return undefined;
  const p = standOf(S), look = p?.look;
  if (p?.kind === 'frame' && look && shapeOf(S.tank) === 'rect') { // a frame's bottom shelf (solid or mesh): the room under it is the bay; the pieces that stand taller go beside (a second level on the shelf when the piece fits there: R268, Nathan 12-02 via C42)
    const lv = look.shelfAt?.[0] ?? (look.shelf && look.shelf !== 'none' ? 0.3 : 0), s = look.tubeMm ?? 22, h = S.stand.height; if (!lv || !look.shelf || look.shelf === 'none') return undefined;
    const W = S.tank.L + 10, low = 10 + h * lv - (look.shelf === 'solid' ? 4 : 2.5); return { x0: S.tank.L / 2 - W / 2 + s, x1: S.tank.L / 2 + W / 2 - s, lowerH: low, shelfTop: low + 8, upperH: Math.max(0, h - s - (low + 8)), kick: 12, frame: true };
  }
  if (!p || p.kind !== 'cabinet' || !look || (look.open !== 'half' && look.open !== 'center' && look.open !== 'arch') || shapeOf(S.tank) !== 'rect') return undefined;
  const h = S.stand.height, L = S.tank.L, W = L + 2 * (look.overhangMm ?? 12), inset = 6;
  const baseH = look.baseMm ?? ({ feet: 32, poles: 40, block: 70 } as Record<string, number>)[look.base ?? ''] ?? Math.min(70, h * 0.1)
  const topT = look.topMm ?? Math.min(28, h * 0.06), bodyH = h - baseH - topT, kick = Math.min(70, h * 0.12) + 2;
  let a: number, b: number;
  if (look.open === 'half') { const sw = W * (look.halfW ?? 0.4), m = look.halfClosed === 'left' ? -1 : 1; [a, b] = m > 0 ? [-(W / 2 - inset - 18), W / 2 - sw - inset] : [-(W / 2 - sw - inset), W / 2 - inset - 18]; }
  else { const sideW = look.open === 'arch' ? Math.max(45, W * 0.1) : Math.max(60, W * 0.36), openW = W - 2 * (sideW + inset); [a, b] = [-openW / 2, openW / 2]; }
  const thick = look.open === 'half' ? 14 : 18, mid = baseH + bodyH * (look.openShelf ?? (look.open === 'arch' ? 0.12 : 0.5));
  let closed: Bay['closed'];
  if (look.open === 'half') { // the closed half: the slab standModel.ts draws on the far side, less its panels (STAND_PANEL each side) and the top
    const sw = W * (look.halfW ?? 0.4), m = look.halfClosed === 'left' ? -1 : 1, lo = m > 0 ? W / 2 - sw - inset : -(W / 2 - inset), hi = m > 0 ? W / 2 - inset : -(W / 2 - sw - inset);
    closed = { x0: L / 2 + lo + STAND_PANEL, x1: L / 2 + hi - STAND_PANEL, H: h - topT - STAND_PANEL };
  }
  return { x0: L / 2 + a, x1: L / 2 + b, lowerH: mid - thick / 2, shelfTop: mid + thick / 2, upperH: h - topT - (mid + thick / 2), kick, closed };
}

/** Inside the stand (mm): a cabinet less its panels and kick plate, a frame less its tubes, under a table top and apron between
 *  its legs. Undefined when no stand is shown: the tank sits on the floor and a sump stands beside it. */
export function standInside(S: TankSetup): Room | undefined {
  if (!S.stand.show) return undefined;
  const T = S.tank, h = S.stand.height, t = glassThickness(T, S.render.glass), tb = S.stand.table;
  // the outline: the tank's outer glass (cabinet, frame) or the table top (table, custom); a round top holds its inscribed square
  const [L, D] = S.stand.style === 'table' || S.stand.style === 'custom' ? (tb.shape === 'round' ? [tb.L / Math.SQRT2, tb.L / Math.SQRT2] : [tb.L, tb.D]) : [T.L + 2 * t, T.D + 2 * t];
  if (S.stand.style === 'frame') { const s = Math.min(TUBE, h / 6); return { L: L - 2 * s, D: D - 2 * s, H: h - 2 * s }; }
  if (S.stand.style === 'table') {
    const topT = Math.min(TABLE_TOP, h / 4), apronH = Math.min(90, h / 6), leg = Math.min(60, h / 8), inset = Math.min(50, tb.L / 8, tb.D / 8);
    return { L: L - 2 * (inset + leg), D: D - 2 * (inset + leg), H: h - topT - apronH };
  }
  return { L: L - 2 * STAND_PANEL, D: D - 2 * STAND_PANEL, H: h - STAND_PANEL - Math.min(70, h * 0.12) };
}

/** Does a box this size stand inside the stand (any box fits with no stand: it goes beside the tank)? */
export function fitsInStand(S: TankSetup, z: Box): boolean {
  const r = standInside(S);
  return !r || (z.L <= r.L && z.D <= r.D && z.H <= r.H);
}

/** The tank's sump fits inside its stand (true with no sump, or no stand). */
export const sumpFitsStand = (S: TankSetup): boolean => { const z = sumpOf(S); return !z || fitsInStand(S, z); };

/** Where a box is too big for the stand: each side that does not fit, the box's size and the room inside (mm). */
export function standMisfit(S: TankSetup, z: Box): { side: 'long' | 'deep' | 'tall'; size: number; room: number }[] {
  const r = standInside(S); if (!r) return [];
  return ([['long', 'L'], ['deep', 'D'], ['tall', 'H']] as const).filter(([, k]) => z[k] > r[k]).map(([side, k]) => ({ side, size: z[k], room: r[k] }));
}
