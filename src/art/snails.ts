// Snail cards in the house style, three views per species (same unit frame as the fish: u = 0 rear .. 1 head tip
// across W == crawling length, v = offset in widths from the card centre, + down):
//   side  - crawling on the substrate, seen from the side (card stands upright on the surface);
//   foot  - stuck to a glass pane, seen THROUGH that pane: the sole of the foot, head and tentacles, shell rim around it;
//   shell - the same snail seen from inside the tank: the back of the shell, head poking out at the front.
import { type Ctx, type Proj, type Pt, blob, body, hexA, soft } from './paint';

export type SnailView = 'side' | 'foot' | 'shell';
type Kind = 'nerite' | 'mystery' | 'ramshorn' | 'trumpet' | 'turbo' | 'trochus';
export interface SnailSpec { kind: Kind; shell: [string, string, string]; foot: [string, string]; mark: string }

export const SNAILS: Record<string, SnailSpec> = {
  // IV1 2026-12-01, snails rebuilt from photos (research/invert-model-method.md, 'Snail rebuild'). Zebra nerite: glossy egg-dome,
  // many thin black stripes on bright gold, pale grey-cream foot. Commons: 'Zebra Nerite Snail (Neritina natalensis sp. zebra).jpg',
  // 'Zebra Nerite Snail 1.jpg', 'Neritina natalensis.jpg' (gold ~#c89a2c, black ~#16120a)
  nerite: { kind: 'nerite', shell: ['#3a2c10', '#c0902a', '#e0b845'], foot: ['#8a8478', '#cfc8b8'], mark: '#120e08' },
  // golden mystery: bright butter-gold shell with fine growth lines, cream-tan body. Commons: 'Pomacea bridgesii MdE 1.jpg',
  // 'Caracol de aquário tropical.jpg', 'GoldeneAS.jpg' (shell ~#e2b83a, body ~#e8d5a0)
  mystery: { kind: 'mystery', shell: ['#a8781c', '#dcae34', '#f0d060'], foot: ['#b8a47a', '#ebdcb0'], mark: '#9a6c18' },
  // red ramshorn: a translucent red-brown shell over a brighter red body
  // glossy orange-brown shell over a bright red body. Commons: 'Planorbella duryi 01.jpg', '... 04.jpg', '... - Posthornschnecke.jpg'
  ramshorn: { kind: 'ramshorn', shell: ['#6a2a10', '#b8581c', '#e08a3c'], foot: ['#c0382a', '#ec6a50'], mark: '#7a3010' },
  // Commons: 'Melanoides tuberculata (I2021) 0315 (40797377851).jpg' (cream-orange, red-brown dashes), 'Melanoides tuberculata ... upper view - iNaturalist.org.jpg' (tan-grey, dark flecks)
  trumpet: { kind: 'trumpet', shell: ['#8a6a44', '#c0a070', '#e2cc98'], foot: ['#7a7468', '#b4ac9c'], mark: '#7a3a1c' },
  // Mexican turbo snail, Turbo (Marmarostoma) fluctuosus; IV2 2026-12-02, from photos. Written look: heavy shell about 1.2 x as tall
  // as wide, big rounded body whorl under a short stepped spire (about a third of the height), fine beaded spiral cords all over,
  // grey-brown to olive-green ground broken by cream-white zigzag flames running down each whorl, cream-white aperture; foot
  // dark grey-green, mottled. Commons: 'Turbo fluctuosus 01.JPG' (ground ~#7a6a50 with olive ~#7c7c58, flames ~#ece8dc),
  // 'Wavy Turban Snail - Megastraea undosa (29525889878).jpg' (the sibling hobby species: brown ~#4a2c18, cream ~#f0e8dc).
  turbo: { kind: 'turbo', shell: ['#2e2418', '#5a4c36', '#7c7254'], foot: ['#3c4038', '#6e7266'], mark: '#e4e0d0' },
  // banded trochus (Trochus histrio / maculatus), build C pilot 2026-11-28 (research/invert-model-method.md): colours
  // sampled from Commons photos Trochus_histrio_01/02 and Trochus_maculatus_01 (cream ground ~#baa089, flames ~#9c685c)
  trochus: { kind: 'trochus', shell: ['#a8987c', '#c4b294', '#dccdb0'], foot: ['#5e5a50', '#9a9484'], mark: '#94524a' },
};

/** Card aspect (height / width) per view, and the side view's resting offset (v of the sole). */
export const SNAIL_META: Record<Kind, { side: number; glass: number }> = {
  nerite: { side: 0.62, glass: 0.8 },
  mystery: { side: 0.92, glass: 0.86 },
  ramshorn: { side: 0.86, glass: 0.62 },
  trumpet: { side: 0.5, glass: 0.34 },
  turbo: { side: 0.92, glass: 0.86 },
  trochus: { side: 0.92, glass: 0.86 },
};
/**
 * 3D snail (render/snail3d.ts), one generator for every shell: a logarithmic spiral, an aperture ellipse swept round
 * the coil axis, growing `grow` times per turn and sliding `drop` (share of the whorl radius) down the axis, so 0 is a
 * flat coil and a large drop a tall spire. `ap` = aperture [radial, axial] (shares of the whorl radius); `axis` =
 * where the spire points (x forward, y up, z to the side); `size` / `tall` = shell length / height at most (as on the side card), `at` = shell centre along the body,
 * `foot` = where the foot starts (all widths / card u, as on the side card); `tent` = tentacle length; `mark` = the
 * shell pattern: axial (zebra stripes along the growth lines), spiral (bands along the coil), growth (fine growth
 * lines), spots.
 */
// open: the way the aperture faces (default down and a little forward, onto the foot; a hermit crab's shell opens forward);
// tilt: then turned this many degrees about the side axis (+ leans the spire back);
// incl: the aperture's plane turned this many degrees from the whorl's cross-section toward the shell's base (default 0),
// as a real aperture faces down rather than straight along the coil; lip: how far its last stretch flares (default 0.12);
// footEnd / footW: where the foot ends (card u, default 0.97) and its half-width (share of its half-length, default 0.32);
// footH: the foot's height (default 0.22); head: the head's radius (default from the foot's width); ph: samples around the whorl (default 24); seam: false = no painted suture
// (a nerite's body whorl envelops the earlier ones, so a seam along it would be a false crease); fillCut: rows where the
// aperture plane misses the whorl take their cut from the rows either side instead of a clamp (see rawShell)
export interface Shell3D { turns: number; grow: number; drop: number; ap: [number, number]; axis: [number, number, number]; size: number; tall: number; at: number; foot: number; tent: number; mark: 'axial' | 'spiral' | 'growth' | 'spots' | 'flames'; open?: [number, number, number]; tilt?: number; incl?: number; lip?: number; footEnd?: number; footW?: number; footH?: number; head?: number; ph?: number; seam?: boolean; fillCut?: boolean;
  /** build C: section squareness, outer-face lean, beaded cords, coil samples, texture width, flames per turn (research/invert-model-method.md) */
  stripes?: number; stripeW?: number; sq?: number; shear?: number; cords?: { n: number; beads: number; h: number }; nth?: number; texW?: number; flames?: number }
export const SHELL3D: Record<Kind, Shell3D> = {
  nerite: { turns: 1.7, grow: 12, drop: 0.2, ap: [1.0, 0.8], incl: 15, open: [0.05, -1, 0], lip: 0.03, axis: [-0.6, 0.3, 0.6], size: 0.78, tall: 0.5, at: 0.46, foot: 0.3, footEnd: 0.96, footW: 0.5, footH: 0.11, head: 0.075, ph: 48, seam: false, fillCut: true, tent: 0.07, mark: 'axial', stripes: 64, stripeW: 0.4 },
  mystery: { turns: 3.6, grow: 3.6, drop: 1.25, ap: [0.82, 1.0], incl: 30, open: [0.5, -1, 0], axis: [-0.7, 0.8, 0.15], size: 0.64, tall: 0.78, at: 0.4, foot: 0.04, footEnd: 0.97, footW: 0.42, footH: 0.2, head: 0.09, tent: 0.17, mark: 'growth' },
  // a planorbid: a flat disc of slowly widening round whorls carried upright over the back of a short, plump foot (the
  // shell overhangs behind it), aperture down and forward onto the foot, long thin tentacles
  ramshorn: { turns: 3.6, grow: 1.85, drop: 0, ap: [0.5, 0.72], incl: 0, open: [-0.45, -0.9, 0], lip: 0.04, axis: [0, 0, 1], size: 0.62, tall: 0.7, at: 0.36, foot: 0.26, footEnd: 0.92, footW: 0.3, footH: 0.15, head: 0.07, tent: 0.15, mark: 'growth' },
  trumpet: { turns: 7.5, grow: 1.4, drop: 4.6, ap: [0.5, 1.1], incl: 35, open: [0.75, -0.65, 0], axis: [-0.95, 0.25, 0], size: 0.72, tall: 0.3, at: 0.5, foot: 0.45, footEnd: 0.93, footW: 0.2, footH: 0.1, tent: 0.07, mark: 'spots', stripes: 0 },
  // banded trochus, measured (Commons photos, scripts/invert-lab): height / width 0.84-0.98, apical angle 58-65 deg, a
  // flat base, about 8 flat-sided whorls with 4-5 beaded spiral cords each, aperture low and oblique onto the foot
  trochus: { turns: 7, grow: 1.42, drop: 2.4, ap: [0.34, 0.36], sq: 4, shear: 0.6, cords: { n: 14, beads: 22, h: 0.12 }, nth: 640, ph: 64, texW: 4096, flames: 6, incl: 70, open: [0.2, -1, 0], lip: 0.04, axis: [-0.15, 1, 0.1], size: 0.62, tall: 0.62, at: 0.44, foot: 0.04, footW: 0.32, footH: 0.14, seam: false, tent: 0.11, mark: 'flames' },
  turbo: { turns: 4.5, grow: 1.95, drop: 3.0, ap: [0.62, 0.9], incl: 25, axis: [-0.15, 1, 0.1], size: 0.58, tall: 0.82, at: 0.43, foot: 0.02, footW: 0.3, footH: 0.15, tent: 0.08, cords: { n: 12, beads: 26, h: 0.07 }, nth: 640, ph: 64, texW: 4096, flames: 15, mark: 'flames' },
};
export const shell3D = (art: string) => ({ ...SHELL3D[SNAILS[art].kind], spec: SNAILS[art] });

export const snailAspect = (art: string, view: SnailView) => SNAIL_META[SNAILS[art].kind][view === 'side' ? 'side' : 'glass'];
export const snailRest = (art: string) => SNAIL_META[SNAILS[art].kind].side / 2 - 0.015;

const ellipse = (u: number, v: number, ru: number, rv: number, n = 28): Pt[] =>
  Array.from({ length: n }, (_, i) => [u + ru * Math.cos(i / n * Math.PI * 2), v + rv * Math.sin(i / n * Math.PI * 2)] as Pt);

function tentacles(ctx: Ctx, P: Proj, W: number, u: number, v: number, len: number, spread: number, col: string, up = false) {
  ctx.strokeStyle = hexA(col, 0.9); ctx.lineWidth = 0.014 * W; ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const [x0, y0] = P(u, v), [x1, y1] = up ? P(u + len * 0.6, v - len * (0.5 + 0.25 * (s + 1))) : P(u + len, v + s * spread);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
}

/** Spiral whorl line around (u, v), turns from the outer radius r inward. */
function spiral(c: Ctx, P: Proj, W: number, u: number, v: number, r: number, turns: number, col: string, a: number, sq = 1) {
  c.strokeStyle = hexA(col, a); c.lineWidth = 0.012 * W; c.beginPath();
  for (let i = 0; i <= 120; i++) {
    const t = i / 120, ang = t * turns * Math.PI * 2, rr = r * (1 - t * 0.92), [x, y] = P(u + rr * Math.cos(ang), v + rr * Math.sin(ang) * sq);
    if (i) c.lineTo(x, y); else c.moveTo(x, y);
  }
  c.stroke();
}

function zebra(c: Ctx, P: Proj, W: number, s: SnailSpec, u0: number, u1: number, v0: number, v1: number) {
  c.strokeStyle = hexA(s.mark, 0.85); c.lineWidth = 0.028 * W;
  for (let i = 0; i < 9; i++) {
    const u = u0 + (u1 - u0) * (i + 0.5) / 9, [x0, y0] = P(u + 0.04, v0), [xm, ym] = P(u - 0.05, (v0 + v1) / 2), [x1, y1] = P(u + 0.03, v1);
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(xm, ym, x1, y1); c.stroke();
  }
}

function footSide(ctx: Ctx, P: Proj, W: number, s: SnailSpec, b: number, u0: number) {
  const pts: Pt[] = [[1, b - 0.035, 'c'], [0.96, b - 0.09], [0.86, b - 0.08], [0.5, b - 0.065], [u0 + 0.08, b - 0.045], [u0, b - 0.008, 'c'], [u0 + 0.1, b], [0.5, b], [0.92, b], [0.985, b - 0.012]];
  body(ctx, P, W, pts, b - 0.09, b, [[0, s.foot[0]], [1, s.foot[1]]], 0.02, () => {});
}

function drawSide(s: SnailSpec, ctx: Ctx, P: Proj, W: number, A: number) {
  const b = A / 2 - 0.015, sh = s.shell;
  const S3 = (top: number, bot: number, pts: Pt[], paint: (l: Ctx) => void) =>
    body(ctx, P, W, pts, top, bot, [[0, sh[2]], [0.5, sh[1]], [1, sh[0]]], 0.06, paint);
  if (s.kind === 'trumpet') {
    footSide(ctx, P, W, s, b, 0.32);
    tentacles(ctx, P, W, 0.93, b - 0.07, 0.06, 0, s.foot[0], true);
    const pts: Pt[] = [[0.7, b - 0.05], [0.66, b - 0.2], [0.42, b - 0.24], [0, b - 0.34, 'c'], [0.3, b - 0.12], [0.5, b - 0.05]];
    S3(b - 0.34, b - 0.04, pts, l => {
      l.strokeStyle = hexA(s.mark, 0.5); l.lineWidth = 0.01 * W;
      for (let i = 1; i < 7; i++) { const u = 0.66 - i * 0.09, k = u / 0.66; const [x0, y0] = P(u + 0.03, b - 0.05 - 0.12 * (1 - k) - 0.02), [x1, y1] = P(u - 0.02, b - 0.2 - 0.14 * (1 - k)); l.beginPath(); l.moveTo(x0, y0); l.lineTo(x1, y1); l.stroke(); }
      for (let i = 0; i < 18; i++) blob(l, P, W, 0.1 + (i * 0.031) % 0.55, b - 0.1 - ((i * 0.053) % 0.15), 0.012, 0.008, s.mark, 0.6);
    });
    return;
  }
  footSide(ctx, P, W, s, b, 0.02);
  tentacles(ctx, P, W, 0.93, b - 0.07, s.kind === 'mystery' ? 0.1 : 0.06, 0, s.foot[0], true);
  if (s.kind === 'nerite') {
    const pts: Pt[] = [[0.86, b - 0.05], [0.84, b - 0.24], [0.62, b - 0.42], [0.36, b - 0.44], [0.12, b - 0.32], [0.06, b - 0.08], [0.12, b - 0.04]];
    S3(b - 0.44, b - 0.04, pts, l => { zebra(l, P, W, s, 0.1, 0.84, b - 0.46, b - 0.03); soft(l, P, 0.3, 0.7, b - 0.43, b - 0.32, '#ffffff', 0.18, [0.1, 0.1], [0.02, 0.05]); });
  } else if (s.kind === 'mystery' || s.kind === 'turbo' || s.kind === 'trochus') { // turbo: the same globose outline, a lower spire
    const cu = 0.44, cv = b - 0.34, r = 0.32;
    S3(cv - 0.42, cv + r, [...ellipse(0.27, cv - 0.25, 0.13, 0.14, 16)], l => spiral(l, P, W, 0.27, cv - 0.25, 0.12, 1.5, s.mark, 0.5));
    S3(cv - r, cv + r, ellipse(cu, cv, r, r), l => {
      for (const dv of [-0.12, 0.05, 0.18]) soft(l, P, 0.1, 0.8, cv + dv, cv + dv + 0.03, s.mark, 0.4, [0.05, 0.05], [0.01, 0.01]);
      spiral(l, P, W, cu - 0.12, cv - 0.12, 0.2, 0.8, s.mark, 0.35);
      soft(l, P, 0.3, 0.62, cv - 0.28, cv - 0.1, '#ffffff', 0.18, [0.1, 0.1], [0.04, 0.06]);
    });
  } else {
    const cu = 0.44, cv = b - 0.36, r = 0.34;
    S3(cv - r, cv + r, ellipse(cu, cv, r, r), l => {
      for (let i = 1; i < 5; i++) { l.strokeStyle = hexA(s.mark, 0.5); l.lineWidth = 0.014 * W; l.beginPath(); const [x, y] = P(cu + 0.03 * i, cv); l.arc(x, y, (r - i * 0.075) * W, 0, 7); l.stroke(); }
      soft(l, P, 0.25, 0.6, cv - 0.3, cv - 0.15, '#ffffff', 0.16, [0.1, 0.1], [0.04, 0.05]);
    });
  }
}

/** Glass views share an outline: the shell's footprint centred on the card, head + tentacles at u -> 1. */
const GLASS: Record<Kind, { su: number; ru: number; rv: number; fu: number; fru: number; frv: number }> = {
  nerite: { su: 0.44, ru: 0.44, rv: 0.37, fu: 0.52, fru: 0.37, frv: 0.24 },
  mystery: { su: 0.46, ru: 0.46, rv: 0.41, fu: 0.52, fru: 0.4, frv: 0.28 },
  ramshorn: { su: 0.44, ru: 0.44, rv: 0.28, fu: 0.55, fru: 0.32, frv: 0.13 },
  trumpet: { su: 0.4, ru: 0.4, rv: 0.15, fu: 0.62, fru: 0.3, frv: 0.11 },
  turbo: { su: 0.46, ru: 0.46, rv: 0.41, fu: 0.52, fru: 0.4, frv: 0.28 },
  trochus: { su: 0.46, ru: 0.46, rv: 0.41, fu: 0.52, fru: 0.4, frv: 0.28 },
};

function drawFoot(s: SnailSpec, ctx: Ctx, P: Proj, W: number) {
  const g = GLASS[s.kind];
  // shell rim seen past the edge of the foot (darker: its underside)
  body(ctx, P, W, s.kind === 'trumpet' ? [[0.78, -0.12], [0.4, -0.15], [0, 0, 'c'], [0.4, 0.15], [0.78, 0.12]] : ellipse(g.su, 0, g.ru, g.rv), -g.rv, g.rv,
    [[0, s.shell[0]], [0.5, s.shell[1]], [1, s.shell[0]]], 0.05, l => soft(l, P, 0, 1, -1, 1, '#000000', 0.25, [0, 0], [0, 0]));
  // head and tentacles reaching the front edge
  tentacles(ctx, P, W, g.fu + g.fru * 0.8, 0, 1 - (g.fu + g.fru * 0.8), g.frv * 0.7, s.foot[0]);
  // sole: pale, with the faint transverse waves a crawling foot shows on glass
  body(ctx, P, W, ellipse(g.fu, 0, g.fru, g.frv), -g.frv, g.frv, [[0, s.foot[0]], [0.5, s.foot[1]], [1, s.foot[0]]], 0.03, l => {
    l.strokeStyle = hexA(s.foot[0], 0.35); l.lineWidth = 0.01 * W;
    for (let i = 0; i < 7; i++) { const u = g.fu - g.fru * 0.8 + i * g.fru * 0.26, [x0, y0] = P(u, -g.frv), [xm, ym] = P(u + 0.03, 0), [x1, y1] = P(u, g.frv); l.beginPath(); l.moveTo(x0, y0); l.quadraticCurveTo(xm, ym, x1, y1); l.stroke(); }
    blob(l, P, W, g.fu + g.fru * 0.78, 0, 0.03, 0.03, '#3a2a22', 0.6); // mouth
  });
}

function drawShell(s: SnailSpec, ctx: Ctx, P: Proj, W: number) {
  const g = GLASS[s.kind];
  // foot edge peeking out around the shell, head and tentacles in front
  body(ctx, P, W, ellipse(g.fu, 0, g.fru * 1.05, g.frv * 1.15), -g.frv, g.frv, [[0, s.foot[1]], [1, s.foot[0]]], 0.02, () => {});
  tentacles(ctx, P, W, g.fu + g.fru * 0.85, 0, 1 - (g.fu + g.fru * 0.85), g.frv * 0.7, s.foot[0]);
  const pts = s.kind === 'trumpet' ? [[0.78, -0.12], [0.4, -0.15], [0, 0, 'c'], [0.4, 0.15], [0.78, 0.12]] as Pt[] : ellipse(g.su, 0, g.ru * 0.97, g.rv);
  body(ctx, P, W, pts, -g.rv, g.rv, [[0, s.shell[2]], [0.5, s.shell[1]], [1, s.shell[0]]], 0.07, l => {
    if (s.kind === 'nerite') zebra(l, P, W, s, 0.02, 0.86, -g.rv, g.rv);
    else if (s.kind === 'mystery' || s.kind === 'turbo' || s.kind === 'trochus') spiral(l, P, W, g.su - 0.08, -0.03, g.ru * 0.85, 2.2, s.mark, 0.55, g.rv / g.ru);
    else if (s.kind === 'ramshorn') {
      l.strokeStyle = hexA(s.mark, 0.45); l.lineWidth = 0.012 * W;
      for (let i = 0; i < 14; i++) { const u = 0.04 + i * 0.062, [x0, y0] = P(u, -g.rv), [x1, y1] = P(u + 0.02, g.rv); l.beginPath(); l.moveTo(x0, y0); l.lineTo(x1, y1); l.stroke(); }
    } else {
      l.strokeStyle = hexA(s.mark, 0.5); l.lineWidth = 0.012 * W;
      for (let i = 1; i < 8; i++) { const u = 0.78 - i * 0.1, h = 0.15 * (u / 0.78 + 0.1), [x0, y0] = P(u + 0.03, -h), [x1, y1] = P(u - 0.03, h); l.beginPath(); l.moveTo(x0, y0); l.lineTo(x1, y1); l.stroke(); }
    }
    soft(l, P, g.su - g.ru * 0.5, g.su + g.ru * 0.4, -g.rv * 0.7, -g.rv * 0.1, '#ffffff', 0.18, [0.08, 0.08], [0.04, 0.05]);
  });
}

export function drawSnailCard(art: string, view: SnailView, W = 512): HTMLCanvasElement {
  const s = SNAILS[art], A = snailAspect(art, view), c = document.createElement('canvas'), H = Math.round(W * A);
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const P: Proj = (u, v) => [u * W, H / 2 + v * W];
  if (view === 'side') drawSide(s, ctx, P, W, A); else if (view === 'foot') drawFoot(s, ctx, P, W); else drawShell(s, ctx, P, W);
  return c;
}
