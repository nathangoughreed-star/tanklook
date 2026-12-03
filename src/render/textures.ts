import * as THREE from 'three';
import { BLEND_TILE_IDS, LECA, blendTile, drawBlendTile, drawFishCard, drawLook, drawPerson, drawSubstrate, substrateField, substrateFine, type BlendTileId, type PresetSubstrate } from '../art/placeholder';
import { drawPairedFin, type FinPlan, type PairedFin } from '../art/fishgen';
import { drawScene, isPainted, scenePhoto, type BgScene } from '../art/bgscenes';
import { drawPainted } from '../art/bgpaint';
import { FX } from './fx';
import { SUBSTRATES } from '../art/placeholder';
import { rng } from '../art/paint';
import { FIN_A, FIN_A2C, style } from '../art/paint';
import type { Species } from '../data/species';
import { blendOrder } from '../scene/blend';
import type { BgFit, EdgeMode, SubstrateBlend } from '../scene/types';

let anisotropy = 1;
export function setMaxAnisotropy(a: number) { anisotropy = a; }

const texCache = new Map<string, THREE.Texture>();
function finish(c: HTMLCanvasElement, repeat = false) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anisotropy;
  return t;
}
function cached(key: string, make: () => THREE.Texture) {
  let t = texCache.get(key); if (!t) { t = make(); texCache.set(key, t); }
  return t;
}

/**
 * Per edge mode: alpha-to-coverage gets clearer fins (cutout needs fin alpha above its 0.5 test). `solid` = the card
 * of a 3D fish: only the median fins (paired fins are their own meshes; the body is cut out, as it showed past the solid).
 */
export const fishTexture = (sp: Species, edge: EdgeMode = 'cutout', solid = false, hollow = solid) => cached(`fish:${sp.look}:${edge}:${solid}:${hollow}`, () => {
  return finish(drawFishCard(sp.art, sp.aspect, 1024, edge === 'a2c' ? FIN_A2C : undefined, true, !solid, hollow));
});
/** The 3D body's texture: the card painting without eye, gill and mouth (fins are hidden inside the solid anyway). */
export const fishBodyTexture = (sp: Species) => cached(`fishbody:${sp.look}`, () => {
  return finish(drawFishCard(sp.art, sp.aspect, 1024, undefined, false, false));
});
/** A 3D fish's paired fin as its own small texture (drawn at the card's resolution); `box` = its extent in card units. */
/** Photo-fin species (fish model method, row 26): the paired fins are cut out of the sheet's own side card (the unerased one, axis on the card's middle row) inside the plan's fin polygon, instead of being painted. */
export const PHOTO_FINS: Record<string, { img: CanvasImageSource & { width: number; height: number } }> = {};
/**
 * Fin membrane (2026-11-23, blue tang review: "a thick, opaque yellow oval"): a photo-cut paired fin is see-through toward its
 * edge, the way a thin membrane is. Opacity x MEMBRANE.core inside, easing to x MEMBRANE.edge at the outline over
 * MEMBRANE.feather of the fin's shorter side. Because the fish stand-out line is fainter on see-through fin pixels, the
 * dark rim thins with it. scripts/fish-glb-assemble.py applies the same numbers to the generated fish's fin cut-outs.
 */
export const MEMBRANE = { core: 0.9, edge: 0.4, feather: 0.15 };
function membrane(c: HTMLCanvasElement, poly: [number, number][]) {
  const W = c.width, H = c.height; if (W < 4 || H < 4 || poly.length < 3) return;
  const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
  // feather from the fin's shorter side; a thin streamer (angelfish pelvic filament, 2026-11-24) has a big bounding box but is only a
  // few px wide, so that feather swallowed all of it and it rendered as a faint ghost: there use twice its mean width (2 x area / perimeter)
  const short = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  let area = 0, per = 0;
  poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; area += p[0] * q[1] - q[0] * p[1]; per += Math.hypot(q[0] - p[0], q[1] - p[1]); });
  const wMean = Math.abs(area) / per;   // the shoelace sum is 2 x area, so this is 2 x area / perimeter: a strip's width, half a square's side
  const r = Math.max(1, MEMBRANE.feather * (wMean < 0.25 * short ? 2 * wMean : short));
  const m = document.createElement('canvas'); m.width = W; m.height = H; const mx = m.getContext('2d')!;
  mx.filter = `blur(${(r / 2).toFixed(1)}px)`; mx.fillStyle = '#fff';
  mx.beginPath(); poly.forEach((p, i) => i ? mx.lineTo(p[0], p[1]) : mx.moveTo(p[0], p[1])); mx.closePath(); mx.fill();
  const ctx = c.getContext('2d')!, img = ctx.getImageData(0, 0, W, H), mk = mx.getImageData(0, 0, W, H).data, d = img.data;
  for (let i = 3; i < d.length; i += 4) {
    const t = Math.min(1, Math.max(0, (mk[i] / 255 - 0.5) * 2)), f = t * t * (3 - 2 * t);   // 0 at the outline .. 1 inside
    d[i] = Math.round(d[i] * (MEMBRANE.edge + (MEMBRANE.core - MEMBRANE.edge) * f));
  }
  ctx.putImageData(img, 0, 0);
}
/**
 * Fin opacity maps (method row 61; review "Method B: fin transparency", 2026-11-24): photo fish built with a spec `fin_opacity`
 * (scripts/fish-fin-opacity.py) carry a grey map per card, `card` aligned with the body card (median fins) and `fin` with the fin
 * card (paired fins). The card's own alpha stays the COVERAGE (where a fin is), the map is the MATERIAL OPACITY (how much light it
 * lets through: membrane, the sheet's painted rays, root to tip), so a fin can go well below 50 % without its outline moving. Those
 * fins are drawn with true blending (finMaterial), not alpha-to-coverage or the 0.5 cutout.
 */
export const FIN_OPACITY: Record<string, { card: CanvasImageSource & { width: number; height: number }; fin: CanvasImageSource & { width: number; height: number } }> = {};
const dataTexture = (c: HTMLCanvasElement | CanvasImageSource) => { const t = new THREE.CanvasTexture(c as HTMLCanvasElement); t.colorSpace = THREE.NoColorSpace; t.anisotropy = anisotropy; return t; };
/** The body card's opacity map, or undefined for every fish without one (drawn as before). */
export const finOpacityTexture = (art: string) => FIN_OPACITY[art] ? cached(`finop:${art}`, () => dataTexture(FIN_OPACITY[art].card)) : undefined;
/** A paired fin's opacity, cut from the fin card's map like its colour (pairedFinTexture); outside the fin 0.75 (only the stand-out line reads it there). */
export const pairedFinOpacity = (art: string, f: PairedFin, box: { u0: number; v0: number; w: number; h: number }) => {
  const op = FIN_OPACITY[art]; if (!op) return undefined;
  return cached(`finop:${art}:${f.kind}`, () => {
    const R = 1024, c = document.createElement('canvas'); c.width = Math.ceil(box.w * R); c.height = Math.ceil(box.h * R);
    const ctx = c.getContext('2d')!, k = R / op.fin.width, X = (u: number) => (u - box.u0) * R, Y = (v: number) => (v - box.v0) * R;
    ctx.fillStyle = 'rgb(191,191,191)'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.save(); ctx.beginPath(); f.pts.forEach((q, i) => i ? ctx.lineTo(X(q[0]), Y(q[1])) : ctx.moveTo(X(q[0]), Y(q[1]))); ctx.closePath(); ctx.clip();
    ctx.drawImage(op.fin, -box.u0 * R, -box.v0 * R - op.fin.height * k / 2, R, op.fin.height * k);
    if (f.fill) { ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = 'rgb(200,200,200)'; ctx.fillRect(0, 0, c.width, c.height); }   // widened feeler: the strip added round the sheet's thread is opaque-ish
    ctx.restore();
    return dataTexture(c);
  });
};
/** Paints the transparent pixels inside a widened thread fin's polygon with the mean colour of its opaque pixels. */
function fillThread(c: HTMLCanvasElement, poly: [number, number][]) {
  const ctx = c.getContext('2d')!, d = ctx.getImageData(0, 0, c.width, c.height).data; let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
  if (n < 8) return;
  ctx.save(); ctx.beginPath(); poly.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.clip();
  ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = `rgb(${Math.round(r / n)},${Math.round(g / n)},${Math.round(b / n)})`; ctx.fillRect(0, 0, c.width, c.height); ctx.restore();
}
export const pairedFinTexture = (art: string, f: PairedFin, box: { u0: number; v0: number; w: number; h: number }, edge: EdgeMode) =>
  cached(`fin:${art}:${f.kind}:${edge}`, () => {
    const R = 1024, c = document.createElement('canvas'); c.width = Math.ceil(box.w * R); c.height = Math.ceil(box.h * R);
    const ctx = c.getContext('2d')!; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const ph = PHOTO_FINS[art];
    if (ph) {
      const k = R / ph.img.width, X = (u: number) => (u - box.u0) * R, Y = (v: number) => (v - box.v0) * R;
      ctx.save(); ctx.beginPath(); f.pts.forEach((q, i) => i ? ctx.lineTo(X(q[0]), Y(q[1])) : ctx.moveTo(X(q[0]), Y(q[1]))); ctx.closePath(); ctx.clip();
      ctx.drawImage(ph.img, -box.u0 * R, -box.v0 * R - ph.img.height * k / 2, R, ph.img.height * k); ctx.restore();
      if (f.fill) fillThread(c, f.pts.map(q => [X(q[0]), Y(q[1])] as [number, number]));   // feelers widened by photofish.ts: the added strip takes the thread's colour
      if (!FIN_OPACITY[art]) membrane(c, f.pts.map(q => [X(q[0]), Y(q[1])] as [number, number])); // with an opacity map the alpha stays coverage
      return finish(c);
    }
    style.finA = edge === 'a2c' ? FIN_A2C : FIN_A;
    drawPairedFin({ ...f, a: f.kind === 'pectoral' && !f.edge ? undefined : f.a }, ctx, (u, v) => [(u - box.u0) * R, (v - box.v0) * R], R);
    style.finA = FIN_A;
    return finish(c);
  });
/**
 * A flat (planform) paired fin's paint (fish3d planFin; hillstream loach's ventral disc): the sheet's side view sees the fin edge-on-ish,
 * its rays running from the root along the body to the rim below. Each column of the texture is one column of the fin card's fin, front
 * to rear, stretched from the fin's top edge (the root, row 0) to its bottom edge (the rim, last row), so the rays and their bands fan out
 * across the disc from the root. Opaque, fading a little over the outer 15 % like a membrane edge.
 */
export const planFinTexture = (art: string, f: PairedFin, q?: FinPlan, polys: PairedFin['pts'][] = [f.pts]) =>
  cached(`planfin:${art}:${f.kind}`, () => {
    const TW = 512, TH = 256, c = document.createElement('canvas'); c.width = TW; c.height = TH;
    const ph = PHOTO_FINS[art], ctx = c.getContext('2d')!;
    if (!ph) { ctx.fillStyle = f.tint; ctx.fillRect(0, 0, TW, TH); return finish(c); }
    const im = ph.img as HTMLCanvasElement, W = im.width, H = im.height;
    const src = im.getContext('2d')!.getImageData(0, 0, W, H).data;
    const mk = document.createElement('canvas'); mk.width = W; mk.height = H; const mx = mk.getContext('2d')!;
    // the mask is every disc fin's outline together: the side map can draw a fin as a thin strip under another (hillstream pelvic: a cyan
    // line under the yellow), and its own strip alone sampled only the pale rim (Nathan 2026-11-27, pelvic washed out)
    mx.fillStyle = '#fff'; for (const pts of polys) { mx.beginPath(); pts.forEach((q, i) => { const x = q[0] * W, y = q[1] * W + H / 2; i ? mx.lineTo(x, y) : mx.moveTo(x, y); }); mx.closePath(); mx.fill(); }
    const m = mx.getImageData(0, 0, W, H).data, span: ([number, number] | null)[] = [];
    for (let x = 0; x < W; x++) { let a = -1, b = -1; for (let y = 0; y < H; y++) if (m[(y * W + x) * 4 + 3] > 127) { if (a < 0) a = y; b = y; } span.push(a < 0 ? null : [a, b]); }
    const xs = span.map((s, x) => s ? x : -1).filter(x => x >= 0), clampX = (x: number) => Math.max(Math.min(...xs), Math.min(Math.max(...xs), Math.round(x)));
    // the fin's own run (plan uF..uR, card u = image x / W): the side map can paint both fins over one run (hillstream), and the pelvic
    // then squeezed the pectoral's rays into its short run as straight stripes (Nathan 2026-11-27)
    const x0 = q ? clampX(q.uF * W) : Math.max(...xs), x1 = q ? clampX(q.uR * W) : Math.min(...xs);   // front (nose side) .. rear
    const out = ctx.createImageData(TW, TH), d = out.data;
    for (let i = 0; i < TW; i++) {
      let x = Math.round(x0 - (x0 - x1) * i / (TW - 1)), k = 0; while (!span[x] && k++ < W) x += x > (x0 + x1) / 2 ? -1 : 1;
      const [a, b] = span[x] ?? [0, 0];
      for (let j = 0; j < TH; j++) {
        const t = j / (TH - 1), y = Math.min(H - 1, Math.round(a + (b - a) * (0.04 + 0.92 * t))), o = (y * W + x) * 4, p = (j * TW + i) * 4;   // 4 % in from each edge: the cut's rim is antialiased
        d[p] = src[o]; d[p + 1] = src[o + 1]; d[p + 2] = src[o + 2]; d[p + 3] = Math.round(255 * (1 - 0.25 * Math.max(0, (t - 0.85) / 0.15)));
      }
    }
    ctx.putImageData(out, 0, 0);
    return finish(c);
  });
/** SB4: window.__SB2.n = 1 restores the pre-SB4 sand (painted blobs only, no grain detail), as it does for SB3's gravel. */
const sbOld = () => !!(globalThis as { __SB2?: { n?: number } }).__SB2?.n;
export const substrateTexture = (type: PresetSubstrate) => cached('sub:' + type + (SUBSTRATES[type].kind === 'sand' && (FX.sand || !sbOld()) ? (sbOld() ? ':d' : ':g4') : ''), () => {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  drawSubstrate(c.getContext('2d')!, 512, type);
  if (SUBSTRATES[type].kind === 'sand') { if (!sbOld()) sandGrains(c.getContext('2d')!, 512, type); else if (FX.sand) sandDetail(c.getContext('2d')!, 512, type); } // SB4 / VF-C2
  return finish(c, true);
});
/**
 * SB4: the sands (white, black, aragonite, crushed coral, terrarium) as grains, drawn from real close-ups (research/visual/sb4/README.md).
 * White silica (Wijk aan Zee, AreiaEZ): translucent grey-white angular grains, about one in six amber / tan, a few dark mineral grains,
 * the odd cream shell flake. Aragonite ooids (Joulter Cays, Bahamas): smooth, rounded, uniform creamy-white grains, satin, warm brown in
 * the pits between them. Black volcanic sand (Punaluu): near-black glassy angular grains, a few brown or olive ones, sparse bright
 * glints. Each grain gets its own soft light (lit corner, shaded side) so it reads as a body, not a dot. A grain is 5-6 px (about 0.4 mm
 * at the tile's scale). Seamless (every grain is stamped at 3 x 3 offsets). The glints come from the ground shader (render/build.ts sandSheen).
 */
interface SandLook { dens: number; rad: [number, number]; round: number; tints: [string, number][]; pit: string; lit: number; shade: number; var: number }
const SAND_LOOK: Partial<Record<PresetSubstrate, SandLook>> = {
  white: { dens: 1.05, rad: [2, 3.4], round: 0.55, tints: [['#d6b27a', 0.1], ['#4a4036', 0.03], ['#f4ecd8', 0.04]], pit: 'rgba(70,58,42,0.55)', lit: 0.22, shade: 0.2, var: 0.12 },
  aragonite: { dens: 1.1, rad: [2.4, 3.2], round: 0.85, tints: [['#efe0c8', 0.12], ['#c9b69a', 0.04]], pit: 'rgba(96,70,44,0.5)', lit: 0.16, shade: 0.17, var: 0.05 },
  black: { dens: 1.0, rad: [1.8, 3.2], round: 0.4, tints: [['#5a4636', 0.05], ['#53583a', 0.03], ['#6b6e74', 0.05]], pit: 'rgba(0,0,0,0.6)', lit: 0.55, shade: 0.35, var: 0.25 },
  coral: { dens: 0.9, rad: [2.5, 4.5], round: 0.45, tints: [['#f2ece0', 0.2], ['#a89a82', 0.1]], pit: 'rgba(60,48,36,0.5)', lit: 0.2, shade: 0.2, var: 0.15 },
  tsand: { dens: 1.0, rad: [2, 3.4], round: 0.55, tints: [['#8a5f34', 0.1], ['#d6b583', 0.1]], pit: 'rgba(60,40,20,0.5)', lit: 0.2, shade: 0.2, var: 0.12 },
};
function sandGrains(x: CanvasRenderingContext2D, W: number, type: PresetSubstrate) {
  const t = SUBSTRATES[type], L = SAND_LOOK[type]; if (!L) return;
  const r = rng(41), at = (f: (dx: number, dy: number) => void) => { for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) f(dx, dy); };
  // the pits first: a dark warm speckle under everything, so the gaps between grains read shaded
  x.fillStyle = L.pit; const pits = Math.round(W * W / 22);
  for (let i = 0; i < pits; i++) { const px = r() * W, py = r() * W; at((dx, dy) => { x.beginPath(); x.arc(px + dx, py + dy, 0.8 + r() * 0.9, 0, 7); x.fill(); }); }
  const n = Math.round(W * W * L.dens / (Math.PI * ((L.rad[0] + L.rad[1]) / 2) ** 2));
  const tint = (hex: string) => hexRgbL(hex), shades = t.shades.map(hexRgbL);
  for (let i = 0; i < n; i++) {
    const px = r() * W, py = r() * W, rad = L.rad[0] + r() * (L.rad[1] - L.rad[0]), ry = rad * (L.round + (1 - L.round) * r()), a = r() * 3.14;
    let c = shades[Math.floor(r() * shades.length)], u = r(); for (const [h, share] of L.tints) { if (u < share) { c = tint(h); break; } u -= share; }
    const k = 1 + (r() - 0.5) * 2 * L.var, f = (m: number) => `rgb(${Math.max(0, Math.min(255, c[0] * k * m)) | 0},${Math.max(0, Math.min(255, c[1] * k * m)) | 0},${Math.max(0, Math.min(255, c[2] * k * m)) | 0})`;
    // dark side first, then the lit body offset toward the light (upper left), then a small bright facet
    at((dx, dy) => {
      if (px + dx > W + 8 || px + dx < -8 || py + dy > W + 8 || py + dy < -8) return;
      x.fillStyle = f(1 - L.shade); x.beginPath(); x.ellipse(px + dx + 0.5, py + dy + 0.6, rad, ry, a, 0, 7); x.fill();
      x.fillStyle = f(1); x.beginPath(); x.ellipse(px + dx - 0.2, py + dy - 0.3, rad * 0.88, ry * 0.88, a, 0, 7); x.fill();
      x.fillStyle = f(1 + L.lit); x.beginPath(); x.ellipse(px + dx - rad * 0.3, py + dy - ry * 0.3, rad * 0.4, ry * 0.35, a, 0, 7); x.fill();
    });
  }
}
/**
 * VF-C2 (fx sand): the painted-only sands (white, black, aragonite, crushed coral, terrarium) are blobs of three or four
 * shades; up close that is one flat colour. Over the base tile, per pixel-scale: single grains (a dot a pixel or two,
 * light and dark, in the bed's shades), a few mineral specks (dark heavy grains in pale sands, pale ones in dark), soft
 * ripple streaks (slightly lighter and darker, drifting), and for the crushed coral the odd shell fragment. Tiles seamlessly
 * (everything is stamped at 3 x 3 offsets).
 */
function sandDetail(x: CanvasRenderingContext2D, W: number, type: PresetSubstrate) {
  const t = SUBSTRATES[type], r = rng(23), dark = (hexLum(t.base) < 90);
  const at = (f: (dx: number, dy: number) => void) => { for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) f(dx, dy); };
  // broad ripples: long, thin, faint streaks along one drift direction, tilted a little by position
  for (let i = 0; i < 46; i++) {
    const px = r() * W, py = r() * W, len = 60 + r() * 150, th = 1.5 + r() * 3.5, tilt = (r() - 0.5) * 0.25, light = r() < 0.5;
    x.strokeStyle = light ? 'rgba(255,248,232,0.07)' : 'rgba(30,22,12,0.08)'; x.lineWidth = th; x.lineCap = 'round';
    at((dx, dy) => { x.beginPath(); x.moveTo(px + dx, py + dy); x.lineTo(px + dx + len, py + dy + len * tilt); x.stroke(); });
  }
  // single grains in the bed's shades, light and dark of them
  const n = Math.round(W * W / 9);
  for (let i = 0; i < n; i++) {
    const px = r() * W, py = r() * W, sh = t.shades[Math.floor(r() * t.shades.length)], k = 0.78 + r() * 0.45, rad = 0.5 + r() * 0.9;
    const [R, G, B] = hexRgbL(sh); x.fillStyle = `rgba(${Math.min(255, R * k) | 0},${Math.min(255, G * k) | 0},${Math.min(255, B * k) | 0},${0.35 + r() * 0.4})`;
    at((dx, dy) => { x.beginPath(); x.ellipse(px + dx, py + dy, rad, rad * (0.65 + r() * 0.35), r() * 3, 0, 7); x.fill(); });
  }
  // mineral specks and, in the coral, fragments of shell
  const specks = Math.round(W * W / 420);
  for (let i = 0; i < specks; i++) {
    const px = r() * W, py = r() * W, rad = 0.6 + r() * 1.1;
    x.fillStyle = dark ? `rgba(225,215,200,${0.3 + r() * 0.3})` : `rgba(40,32,26,${0.28 + r() * 0.35})`;
    at((dx, dy) => { x.beginPath(); x.arc(px + dx, py + dy, rad, 0, 7); x.fill(); });
  }
  if (type === 'coral') for (let i = 0; i < 60; i++) {
    const px = r() * W, py = r() * W, a = r() * 3, l = 3 + r() * 5, th = 1.2 + r() * 1.6;
    x.strokeStyle = r() < 0.5 ? 'rgba(250,246,236,0.7)' : 'rgba(205,192,168,0.65)'; x.lineWidth = th; x.lineCap = 'round';
    at((dx, dy) => { x.beginPath(); x.moveTo(px + dx, py + dy); x.lineTo(px + dx + Math.cos(a) * l, py + dy + Math.sin(a) * l); x.stroke(); });
  }
}
const hexRgbL = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hexLum = (h: string) => { const [r, g, b] = hexRgbL(h); return (r + g + b) / 3; };
/** The clay-ball drainage layer of 'layered' ground (its cross-section at the glass). */
export const lecaTexture = () => cached('sub:leca', () => {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  drawLook(c.getContext('2d')!, 512, LECA);
  return finish(c, true);
});
/** The mesh sheet between the drainage layer and the soil: a fine dark weave. */
export const meshTexture = () => cached('sub:mesh', () => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!;
  x.fillStyle = '#1c1e1b'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#4a4f47';
  for (let i = 0; i < 64; i += 8) { x.fillRect(i, 0, 3, 64); x.fillRect(0, i, 64, 3); }
  return finish(c, true);
});
/**
 * Custom substrate tiles ('a' / 'b' each grain alone, 'm' mixed grain by grain). Only the inputs a tile depends on
 * are in its key; kept in a small cache of their own (dragging a colour makes a new tile per step), the oldest disposed.
 */
const blendTex = new Map<string, THREE.Texture>();
export function blendTexture(b: SubstrateBlend, which: BlendTileId) {
  // a grain's tile depends on the grain, its colour and the tile span (the coarsest grain's); 'm' on every grain and share
  const ord = blendOrder(b), g = ord[Math.max(0, BLEND_TILE_IDS.indexOf(which))] ?? ord[0], tile = blendTile(b);
  const key = which === 'm' ? `m:${b.grains.map(x => `${x.grain}:${x.color}:${x.share}`).join(':')}` : `${which === 'a' || which === 'b' ? which : 'g'}:${g.grain}:${g.color}:${tile}`;
  let t = blendTex.get(key);
  if (t) { blendTex.delete(key); blendTex.set(key, t); return t; } // most recent last
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  drawBlendTile(c.getContext('2d')!, 1024, b, which);
  t = finish(c, true); t.userData.keep = true; blendTex.set(key, t);
  if (blendTex.size > 18) { const [k0, t0] = blendTex.entries().next().value!; blendTex.delete(k0); t0.dispose(); }
  return t;
}
/** The blend's ratio field (R drifts, G pockets; see placeholder `substrateField`) and its grain-by-grain threshold noise. */
let fieldTex: THREE.DataTexture | undefined, fineTex: THREE.DataTexture | undefined;
export function substrateFieldTexture() {
  if (fieldTex) return fieldTex;
  const t = new THREE.DataTexture(substrateField(), 256, 256);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; t.userData.keep = true;
  return (fieldTex = t);
}
export function substrateFineTexture() {
  if (fineTex) return fineTex;
  const t = new THREE.DataTexture(substrateFine(), 256, 256);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; t.userData.keep = true;
  return (fineTex = t);
}
export const personTexture = () => cached('person', () => {
  const c = document.createElement('canvas'); c.height = 1536; c.width = Math.round(1536 * 0.34);
  drawPerson(c.getContext('2d')!, c.width, c.height);
  return finish(c);
});
/** Top-to-bottom colour stops of the gradient backgrounds (render/build.ts BACKGROUNDS.gradient). */
export const BG_GRADIENTS = {
  ocean: [[0, '#7fc0e3'], [0.55, '#2f7fb3'], [1, '#123a5e']],
  abyss: [[0, '#1d5a8c'], [0.5, '#0d2c4a'], [1, '#03080f']],
  sky: [[0, '#f2f8fc'], [0.5, '#bfe0f2'], [1, '#86c3e6']],
} as const satisfies Record<string, readonly (readonly [number, string])[]>;
export type BgGradient = keyof typeof BG_GRADIENTS;
export const gradientTexture = (kind: BgGradient = 'ocean') => cached(kind === 'ocean' ? 'bg-gradient' : 'bg-gradient-' + kind, () => {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const ctx = c.getContext('2d')!, g = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [at, col] of BG_GRADIENTS[kind]) g.addColorStop(at, col);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 4, 256);
  return finish(c);
});

/** A printed-scene background, drawn at the sheet's aspect (rounded, so a resize does not repaint every frame). */
export function sceneTexture(kind: BgScene, aspect: number) {
  const a = Math.min(5, Math.max(1, Math.round(aspect * 2) / 2)), h = 640;
  return cached(`bg-scene-${kind}-${a}`, () => {
    const c = document.createElement('canvas'); c.height = h; c.width = Math.round(h * a);
    const ctx = c.getContext('2d')!, t = finish(c);
    if (isPainted(kind)) { c.height = 512; c.width = Math.round(512 * a); drawPainted(ctx, kind, c.width, 512); return t; }
    const paint = () => { drawScene(ctx, kind, c.width, h, img); t.needsUpdate = true; };
    const img = scenePhoto(kind, () => { paint(); for (const fn of pictureListeners) fn(); });
    paint();
    return t;
  });
}

/** Card materials are shared across rebuilds (marked cached so scene disposal leaves them alone). */
const matCache = new Map<string, THREE.MeshBasicMaterial>();
export function cardMaterial(key: string, map: THREE.Texture, edge: EdgeMode, side: THREE.Side = THREE.DoubleSide, opacity?: THREE.Texture) {
  const k = key + '|' + edge + '|' + side + (opacity ? '|op' : '');
  let m = matCache.get(k);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ map, side });
    // fin opacity map (FIN_OPACITY): coverage in the map's alpha, material opacity in alphaMap, true blending whatever the edge mode. The
    // stand-out line is drawn from the map's alpha alone (lighting.ts AQ_MAP, before alphaMap), so it stays on the real outline. Depth is
    // written (alphaTest drops the empty texels): a fin seen through a nearer fin of another mesh drawn out of order is then hidden, not drawn over it
    if (opacity) { m.alphaMap = opacity; m.transparent = true; m.alphaTest = 0.02; }
    else if (edge === 'cutout') m.alphaTest = 0.5; else m.alphaToCoverage = true;
    m.userData.cached = true;
    matCache.set(k, m);
  }
  return m;
}

/** Decoded background pictures by id, and who to tell when one finishes decoding (the viewer redraws). */
const pictures = new Map<string, HTMLImageElement>();
const pictureListeners: (() => void)[] = [];
export const onPictureLoad = (fn: () => void) => { pictureListeners.push(fn); };

/**
 * A background picture laid on a sheet `aspect` wide per unit of height (Nathan 2026-10-14): fill = cover and crop the
 * middle, fit = whole picture on `pad`, stretch = to the sheet, tile = repeats `scale` % of the sheet tall. Composed on a
 * canvas the sheet's shape, so the sheet's own 0..1 UVs need nothing else. Not cached: disposed with the scene.
 */
export function pictureTexture(id: string, data: string, fit: BgFit, scale: number, aspect: number, pad: string) {
  const M = 2048, a = Math.max(0.02, aspect);
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(a >= 1 ? M : M * a)); c.height = Math.max(1, Math.round(a >= 1 ? M / a : M));
  const t = finish(c);
  const paint = (img: HTMLImageElement) => {
    const ctx = c.getContext('2d')!, W = c.width, H = c.height, iw = img.naturalWidth || 1, ih = img.naturalHeight || 1;
    ctx.fillStyle = pad; ctx.fillRect(0, 0, W, H);
    if (fit === 'stretch') ctx.drawImage(img, 0, 0, W, H);
    else if (fit === 'tile') {
      const h = Math.max(4, H * scale / 100), w = h * iw / ih;
      for (let y = H - h; y > -h; y -= h) for (let x = 0; x < W; x += w) ctx.drawImage(img, x, y, w, h); // rows from the floor up
    } else {
      const k = fit === 'fill' ? Math.max(W / iw, H / ih) : Math.min(W / iw, H / ih);
      ctx.drawImage(img, (W - iw * k) / 2, (H - ih * k) / 2, iw * k, ih * k);
    }
    t.needsUpdate = true;
  };
  let img = pictures.get(id);
  if (img?.complete && img.naturalWidth) paint(img);
  else {
    const ctx = c.getContext('2d')!; ctx.fillStyle = pad; ctx.fillRect(0, 0, c.width, c.height);
    if (!img) { img = new Image(); img.src = data; pictures.set(id, img); }
    img.addEventListener('load', () => { paint(img!); for (const fn of pictureListeners) fn(); }, { once: true });
  }
  return t;
}
