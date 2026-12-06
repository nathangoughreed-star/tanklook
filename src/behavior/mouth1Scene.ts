// MG2 gate 1 review tank, `?scene=mouth1` (never saved; lazy, so nothing here is in the first-tank budget): an oscar near the front glass, close camera, with the mouth / jaw / gill channels driven by
// a script. `&mouth=off` = the layer off (A/B against today), `&mouthmode=breathe|strike|threat|mix|hold` (mix = breathe, strike, breathe, threat on a loop; hold = `&g=0.6&o=0.5` fixed).
// Live: `__mouthMode('strike')`, `__mouthHold(g, o, protr, throat)`.
import { bareSetup, defaultScene } from '../scene/defaults';
import { ensureUids } from '../scene/uid';
import { MOUTH, pack, mouthOnFor } from '../data/mouthAnatomy';
import speciesJson from '../data/species.json';
import type { Fish, Scene } from '../scene/types';
import type { Viewer } from '../render/viewer';

const IN = 25.4;
export function mouth1Scene(): Scene {
  const S = bareSetup();
  S.tank = { L: 36 * IN, H: 16 * IN, D: 18 * IN };
  S.customTank = { name: 'MG2 mouth review tank' };
  S.render.bg = 'blue'; S.render.bgSides = ['back'];
  S.camera = { dist: 330, az: 0, el: 4, zoom: 1 };
  const fish = (species: string, x: number, y: number, depth: number): Fish => ({ id: 1, species, x, y, depth, yaw: 0, pitch: 0, roll: 0, bend: 0 });
  S.fish = [fish(new URLSearchParams(location.search).get('sp') ?? 'oscar', 457, 200, 300)]; // MG5: &sp=betta|neon reviews gate 2
  ensureUids(S);
  return { ...defaultScene(), name: 'MG2 mouth review tank', tanks: [S] };
}

type Ch = { g: number; o: number; p: number; t: number };
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Channel mixes (brief: breathing, feeding and threat are the same anatomy, different mixes). t in seconds. */
export const MIXES: Record<string, (t: number) => Ch> = {
  breathe: t => { const ph = 6.2832 * 1.3 * t; return { g: 0.14 * (0.5 + 0.5 * Math.sin(ph)), o: 0.3 * (0.5 + 0.5 * Math.sin(ph - 1.6)), p: 0, t: 0.25 * (0.5 + 0.5 * Math.sin(ph)) }; },
  // suction strike: gape snaps open fast, protrusion and throat follow a beat later, the cover opens as the water leaves, then it closes slower
  strike: t => { const c = t % 3, op = sm(0.2, 0.34, c) * (1 - sm(0.5, 0.95, c)); return { g: 0.9 * op, o: 0.35 * sm(0.45, 0.7, c) * (1 - sm(0.75, 1.2, c)), p: 0.8 * sm(0.28, 0.42, c) * (1 - sm(0.55, 0.9, c)), t: 0.9 * sm(0.3, 0.5, c) * (1 - sm(0.6, 1.1, c)) }; },
  threat: t => { const k = 0.5 + 0.5 * Math.sin(t * 2.2); return { g: 0.4 + 0.08 * k, o: 0.95, p: 0.1, t: 0.4 }; },
};
MIXES.mix = t => { const c = t % 12; return c < 4 ? MIXES.breathe(t) : c < 7 ? MIXES.strike(c - 4) : c < 9 ? MIXES.breathe(t) : MIXES.threat(c - 9); };

/** Drives every oscar in the tank (found by species id) each frame. Returns nothing to undo (a review page). */
export function mouth1Controls(v: Viewer, mode0: string, hold: number[]) {
  let mode = mode0, held: Ch = { g: hold[0], o: hold[1], p: hold[2], t: hold[3] }, ph = -1;
  const W = window as unknown as Record<string, unknown>;
  W.__mouthMode = (m: string) => { mode = m; };
  W.__mouthHold = (g = 0, o = 0, p = 0, t = 0) => { mode = 'hold'; held = { g, o, p, t }; };
  W.__mouthPhase = (s: number) => { ph = s; };   // freeze the mix at second s (stills and clips)
  const SP = new URLSearchParams(location.search).get('sp') ?? 'oscar', TL = (speciesJson as unknown as { species: { id: string; tl?: number }[] }).species.find(x => x.id === SP)?.tl, wm =mouthOnFor((speciesJson as unknown as { species: { id: string; tl?: number }[] }).species.find(x => x.id === SP)?.tl, MOUTH[SP]), pack1 = MOUTH[SP] ? pack(MOUTH[SP], wm) : undefined, /* AX1 run 8: a species with no anatomy entry (pandacory, pleco) no longer crashes the review tank; it just has no mouth channels */ t0 = performance.now();
  const loop = () => {
    const t = ph >= 0 ? ph : (performance.now() - t0) / 1000, c = mode === 'hold' ? held : (MIXES[mode] ?? MIXES.mix)(t);
    for (const vp of (v as unknown as { vps: { scene?: { traverse(f: (o: { userData?: Record<string, unknown> }) => void): void } }[] }).vps) vp.scene?.traverse(o => {
      if (!o.userData?.roam) return;
      if (MOUTH[SP] && !o.userData.moA && !location.search.includes('nocav')) { const g = (o as unknown as { children: { type: string; userData: Record<string, unknown>; children: unknown[] }[] }).children.find(c => c.type === 'Group'); if (g) void import('../render/mouthParts').then(m => m.addMouthParts(g as never, MOUTH[SP], g.children[0] as never, wm)); }
      if (pack1) o.userData.moA = pack1; o.userData.moTl = TL; o.userData.gape = c.g;
       o.userData.oper = c.o; o.userData.branchio = SP === 'betta' ? c.t : 0; // the betta's beard follows the threat / throat channel o.userData.protr = c.p; o.userData.throat = c.t;
    });
    (v as unknown as { dirty: boolean }).dirty = true; requestAnimationFrame(loop);
  };
  loop();
}
