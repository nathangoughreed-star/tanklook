// Visual-fidelity switches (plan VF, research: prompts/plan-VF-visual-fidelity.md). One flag per effect so each can be
// compared and dropped on its own:
//   caustics  moving light pattern on surfaces facing up under water (render/caustics.ts, lighting.ts aqPatch)
//   depth     colour shifts toward the water hue with distance from the front glass (aqPatch)
//   contact   soft contact shadows under hardscape and plants (render/contact.ts, lane VF-C)
//   ground    substrate colour patches, clustered flecks, coarse grains by the hardscape (render/grains.ts, lane VF-C)
//   tonemap   0 = none (the clamp the app always had), 1 = AgX, 2 = ACES (aqPatch, every lit material)
//   variety   per-plant / per-leaf variation (render/plant3d.ts, lane VF-B)
//   embed     hardscape sunk into the bed, a berm and spilled grains round its base, a wet ring (render/contact.ts, lane VF-C2)
//   mix       mixed grain sizes sorted by hollow / foot, per-grain colour variation (render/grains.ts, scatter.ts, lane VF-C2)
//   sand      a fine detail layer in the painted-only sand tiles (render/textures.ts, lane VF-C2)
//   shadows   cast shadows from the fixture onto the scape, the gear and the fish (render/castShadow.ts, castPass.ts, lane SH1)
//   hue       hue kept through the fish saturation boost and the tone map (lighting.ts aqHueKeep, lane VF2-A R195): saturated
//             red-orange no longer clips to pure red (flame angel 14 deg read 357 deg)
//   waterline the bright band and meniscus at the water surface, and the front pane's reflection (lighting.ts, items.ts)
//   roomtex   real surfaces outside the water: stand grain / satin, wall paint noise, a wood / carpet / tile floor (render/roomTex.ts, plan RR3; build-time)
//   mirror    the underside of the water surface reflects the scape from a low front view (render/surface.ts, plan VF2 S4; Full quality only)
//   roomlight the tank is the light (plan RR1): the room dimmer, more of the fixture's light spilling onto wall, stand and floor
//             (lighting.ts setLightUniforms: uniform values only, no shader change)
//   sheen     shine on glossy room surfaces: a small shared reflection texture with Fresnel, faint (plan RR4, render/sheen.ts)
//   roomcontact contact shadows in the room (plan RR2): stand on the floor, against the wall, tank-on-stand seam, wall-floor
//             corner (render/roomLight.ts, one mesh)
//   noink     (ER1, R387; ON, Nathan 2026-12-15 "yes all four") no ink lines on room furniture (crease lines, silhouette hull), no wall-corner seam, no black glass edge lines
//   roomform  (ER1; ON, same) soft daylight form baked into the room parts' vertex colours (window key, ceiling fill, floor bounce, contact darkening) instead of fixed per-face factors
//   roomwood  (ER1; ON, same) calmer wood: lower grain and plank-seam contrast, believable plank width, grain along each part
//   roomsoft  (ER1; ON, same) wall and floor contact shadows fall off gradually from the contact (no panel edge)
//   roomshader / roomstd / roombevel  (ER2 experiment E1, all OFF, research/programs/env-realism-2/E1-design.md): arm B = a dedicated minimal room shader (render/roomShader.ts)
//             for opaque room materials, arm C = a room-only MeshStandardMaterial path with one curated env (roomstd wins if both are on), roombevel = small real bevels on stand boxes,
//             the table top and trim (render/roomBevel.ts), independent of the arm. Build-time: a change rebuilds the scene.
// Set from the page address: `?fx=caustics,depth,tonemap` (on), `?fx=tonemap:aces`, `?fx=-caustics` (off), `?fx=none`.
// Shader effects read uniforms (FXU, shared by every lit program): switching them never recompiles. Build-time effects
// (contact, ground, variety) are read when the scene is built; a change calls the listeners (the viewer rebuilds).
// Dev server: `window.__fx` (get / set) for the A/B scripts (scripts/vf-shots.mjs).
export type FxKey = 'caustics' | 'depth' | 'contact' | 'ground' | 'tonemap' | 'variety' | 'waterline' | 'embed' | 'mix' | 'sand' | 'shadows' | 'hue' | 'mirror' | 'relief' | 'roomlight' | 'roomcontact' | 'roomtex' | 'sheen' | 'absorb' | 'noink' | 'roomform' | 'roomwood' | 'roomsoft' | 'roomshader' | 'roomstd' | 'roombevel';
export interface Fx { caustics: boolean; depth: boolean; contact: boolean; ground: boolean; tonemap: 0 | 1 | 2; variety: boolean; waterline: boolean; embed: boolean; mix: boolean; sand: boolean; shadows: boolean; hue: boolean; mirror: boolean; relief: boolean; roomlight: boolean; roomcontact: boolean; roomtex: boolean; sheen: boolean; absorb: boolean; noink: boolean; roomform: boolean; roomwood: boolean; roomsoft: boolean; roomshader: boolean; roomstd: boolean; roombevel: boolean }

/** What ships (noink, roomform, roomwood, roomsoft: Nathan 2026-12-15 on sheet research/visual/er1/strip-fig1.jpg, lane ER1; each switches on once Nathan has seen it and said yes; roomlight and roomcontact: Nathan 2026-11-29 ("Yes, both on", sheet research/visual/rr/rr12-sheet.png), lane RR; mirror: Nathan 2026-11-27, lane VF2-B; hue: Nathan 2026-11-27, lane VF2-A; variety on: Nathan 2026-11-11, lane VF-B; tonemap ACES and caustics (animated), depth and waterline: Nathan 2026-11-12, lane VF-A; contact and ground: Nathan 2026-11-12, lane VF-C; embed: Nathan 2026-11-12 blind test, lane VF-C2). */
export const FX_DEFAULT: Readonly<Fx> = { caustics: true, depth: true, contact: true, ground: true, tonemap: 2, variety: true, waterline: true, embed: true, mix: false, sand: false, shadows: true, hue: true, mirror: true, relief: true, roomlight: true, roomcontact: true, roomtex: true, sheen: true, absorb: false, noink: true, roomform: true, roomwood: true, roomsoft: true, roomshader: false, roomstd: false, roombevel: false };   // absorb: the V18 experiment, off until Nathan says yes (FM1/B-30, 2026-12-06: it was flipped on by 559173402 with no decision on record)

const TONE: Record<string, 0 | 1 | 2> = { none: 0, off: 0, agx: 1, aces: 2 };

/** Parses `?fx=` (the comma list above) over the defaults. Unknown names are ignored. */
export function parseFx(q: string | null | undefined, base: Fx = { ...FX_DEFAULT }): Fx {
  const fx = { ...base };
  if (!q) return fx;
  for (const raw of q.split(',').map(s => s.trim().toLowerCase()).filter(Boolean)) {
    // B-30: `none` and `all` cover EVERY flag by walking FX_DEFAULT's keys (they were hand-listed: `none` left embed on, `all` left absorb as it was), so no later flag can be missed
    if (raw === 'none') { for (const k of Object.keys(FX_DEFAULT)) (fx as unknown as Record<string, boolean | number>)[k] = typeof FX_DEFAULT[k as FxKey] === 'number' ? 0 : false; continue; }
    if (raw === 'all') { const tone = fx.tonemap || 1; for (const k of Object.keys(FX_DEFAULT)) (fx as unknown as Record<string, boolean | number>)[k] = typeof FX_DEFAULT[k as FxKey] === 'number' ? tone : true; continue; }
    const off = raw.startsWith('-'), [k, v] = raw.replace(/^[-+]/, '').split(/[:=]/);
    if (k === 'tonemap') fx.tonemap = off ? 0 : v != null ? TONE[v] ?? 1 : 1;
    else if (k === 'agx' || k === 'aces') fx.tonemap = off ? 0 : TONE[k];
    else if (k in fx) (fx as unknown as Record<string, boolean>)[k] = !off;
  }
  return fx;
}

const fromPage = () => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('fx'); } catch { return null; } };

/** The current switches. Read it; change it only through setFx. */
export const FX: Fx = parseFx(fromPage());

/** Uniforms for the shader effects, merged into every lit program (render/lighting.ts aqPatch). */
export const FXU = {
  uFxTone: { value: FX.tonemap as number },
  uFxCaus: { value: FX.caustics ? 1 : 0 },
  uFxDepth: { value: FX.depth ? 1 : 0 },
  uFxLine: { value: FX.waterline ? 1 : 0 },
  uFxHue: { value: FX.hue ? 1 : 0 },
  /** Hardscape relief (lane HS, unit 1): the grit's height field bends the lighting normal of rock and wood. */
  uFxRelief: { value: FX.relief ? 1 : 0 },
  /** Shine on room surfaces and the front pane (plan RR4, render/sheen.ts). */
  uFxSheen: { value: FX.sheen ? 1 : 0 },
  /** V18 experiment (lane VW, fx absorb; off by default; Nathan approved it 2026-12-03 ("i approved it"), its own check is next): per-channel absorption exp(-sigma * path) replaces the VF6 depth shift and the flat water filter + veil. */
  uFxAbs: { value: FX.absorb ? 1 : 0 },
  /** Caustic clock, seconds (render/viewer.ts advances it while caustics are on; `freezeFx` holds it for the A/B scripts). */
  uFxTime: { value: 0 },
};
/** A fixed caustic time (s) for repeatable pictures and A/B frames, or null to let it run. */
export const fxClock = { frozen: null as number | null };
/** How fast the water light moves (VF8, Nathan 2026-11-13: "approximately double"): scales the running clock, which drives both the
 *  caustic scroll (lighting.ts) and the surface shimmer (build.ts). 1 = the VF5 / VF6 speed. A frozen clock is used as given. */
export const WATER_MOTION_SPEED = 2;
/** Advance the caustic clock to `ms` (performance.now) unless frozen; true when the value changed. */
export function tickFx(ms: number) {
  const t = fxClock.frozen ?? (ms / 1000) * WATER_MOTION_SPEED;
  if (t === FXU.uFxTime.value) return false;
  FXU.uFxTime.value = t; return true;
}
const syncU = () => { FXU.uFxTone.value = FX.tonemap; FXU.uFxCaus.value = FX.caustics ? 1 : 0; FXU.uFxDepth.value = FX.depth ? 1 : 0; FXU.uFxLine.value = FX.waterline ? 1 : 0; FXU.uFxHue.value = FX.hue ? 1 : 0; FXU.uFxRelief.value = FX.relief ? 1 : 0; FXU.uFxSheen.value = FX.sheen ? 1 : 0; FXU.uFxAbs.value = FX.absorb ? 1 : 0; };

const listeners = new Set<(fx: Fx, changed: FxKey[]) => void>();
/** Called after a change, with the keys that changed (build-time effects: rebuild; shader ones: just redraw). */
export function onFx(f: (fx: Fx, changed: FxKey[]) => void) { listeners.add(f); return () => listeners.delete(f); }

export function setFx(patch: Partial<Fx>) {
  const changed = (Object.keys(patch) as FxKey[]).filter(k => patch[k] !== undefined && patch[k] !== FX[k]);
  if (!changed.length) return;
  Object.assign(FX, patch); syncU();
  for (const f of listeners) f(FX, changed);
}

if ((import.meta.env?.DEV || import.meta.env?.VITE_GB_HANDLE) && typeof window !== 'undefined') (window as unknown as { __fx: unknown }).__fx = { get: () => ({ ...FX }), set: setFx, parse: parseFx, time: (t: number | null) => { fxClock.frozen = t; if (t != null) FXU.uFxTime.value = t; for (const f of listeners) f(FX, []); } };
