// BH4 locomotion test tank (`?scene=loco1&bh&fish=<species>`): the bh1 tank size, bare sand, no decor, ONE fish, so ordinary swimming and turns can be measured
// and compared with reference footage without plants, rocks or other fish steering it. Never saved. scripts/bh4-loco.mjs steps it by hand (deterministic).
import { bareSetup, defaultScene } from '../scene/defaults';
import { ensureUids } from '../scene/uid';
import type { Scene } from '../scene/types';
import { addPile } from '../scene/rockPile';

const IN = 25.4;
export function loco1Scene(species = 'danio'): Scene {
  const S = bareSetup();
  S.tank = { L: 36 * IN, H: 16 * IN, D: 18 * IN };
  S.customTank = { name: 'LOCO1 test tank (36 x 18 x 16 in)' };
  S.render.bg = 'blue'; S.render.bgSides = ['back'];
  S.substrate = { ...S.substrate, show: true, type: 'aragonite', fl: 2 * IN, fr: 2 * IN, bl: 2 * IN, br: 2 * IN };
  S.camera = { ...S.camera, el: 8 };
  S.items = [];
  const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams(), cnt = Math.max(1, Math.min(40, +(q.get('n') ?? 1) || 1));
  if (q.get('decor') === '1') addPile(S, 11, 11, { x: 640, depth: 190, count: 7, size: 140 }); // BH5: a rock pile in the bare tank, for the hardscape-avoidance check (?decor=1), and ?n=<fish> for a school
  S.fish = Array.from({ length: cnt }, (_, i) => ({ id: i + 1, species, x: 450 + (i ? ((i * 97) % 500) - 250 : 0), y: 220 + (i ? ((i * 53) % 200) - 100 : 0), depth: 230 + (i ? ((i * 71) % 160) - 80 : 0), yaw: 0, pitch: 0, roll: 0, bend: 0 }));
  ensureUids(S);
  return { ...defaultScene(), name: 'LOCO1 test tank', tanks: [S] };
}

/** The lab bench: a small panel to run PRESCRIBED turns on the flagged fish (`&pulse`), top / side / free view, reset, normal / slow playback, and a trace overlay (centre path, heading ticks).
 *  Also `window.__loco = { run(dphi, speedBL, yawDeg), reset(), release(), slow(f), view(name) }` for scripts/bh4-loco-pack.mjs. Dev tool only; nothing here runs outside ?scene=loco1. */
import type { Viewer } from '../render/viewer';
import type { Store } from '../scene/store';
type LabSim = { step(dt: number): void; pose(id: number): { x: number; y: number; z: number; yaw: number } | null; lab?(id: number, o: { x?: number; z?: number; y?: number; yawDeg: number; speedBL: number; dphi?: number } | null): boolean };
export function loco1Controls(v: Viewer, store: Store) {
  const W = window as unknown as { __bhSim?: LabSim; __loco?: unknown; __locoSlow?: number };
  let slow = 1, last = { dphi: 40, v: 2, yaw: 0 }, trail: [number, number, number, number][] = [], wrapped: LabSim | null = null;
  const sim = () => W.__bhSim ?? null;
  const attach = () => { const s = sim(); if (s && s !== wrapped) { const orig = s.step.bind(s); s.step = (dt: number) => orig(dt * slow); wrapped = s; } };
  const place = (dphi: number | undefined, speed: number, yaw: number) => { const s = sim(); if (!s?.lab) return false; trail = []; last = { dphi: dphi ?? 0, v: speed, yaw }; return s.lab(1, { x: 360, z: -229, y: 220, yawDeg: yaw, speedBL: speed, dphi }); };
  const api = {
    run: (dphi: number, speed = 2, yaw = 0) => place(dphi, speed, yaw),
    reset: () => place(undefined, last.v, last.yaw),
    release: () => { trail = []; return sim()?.lab?.(1, null) ?? false; },
    slow: (f: number) => { slow = f; attach(); },
    view: (name: string) => store.cam(c => { if (name === 'top') { c.el = 89; c.az = 0; c.zoom = 3; } else if (name === 'side') { c.el = 0; c.az = 0; c.zoom = 3; } else { c.el = 8; c.az = 0; } }),
  };
  W.__loco = api;
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:50;font:13px system-ui;background:rgba(0,0,0,.72);color:#fff;padding:8px 10px;border-radius:6px;display:flex;flex-wrap:wrap;gap:6px;max-width:560px';
  const btn = (t: string, f: () => void) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'font:12px system-ui;padding:3px 8px;cursor:pointer'; b.onclick = () => { attach(); f(); }; box.append(b); return b; };
  const sel = (opts: number[], def: number, unit: string) => { const e = document.createElement('select'); for (const o of opts) { const op = document.createElement('option'); op.value = String(o); op.textContent = o + unit; if (o === def) op.selected = true; e.append(op); } e.style.cssText = 'font:12px system-ui'; box.append(e); return e; };
  const sp = sel([0.5, 1, 2, 3, 5], 2, ' BL/s'), hd = sel([0, 90, 180, 270], 0, ' deg');
  for (const d of [-120, -80, -40, -20, 20, 40, 80, 120]) btn((d < 0 ? 'R ' : 'L ') + Math.abs(d), () => api.run(d, +sp.value, +hd.value)); // yaw sign: + = yaw increasing (L here is a label)
  btn('Reset', () => api.reset()); btn('Free', () => api.release()); btn('Normal', () => api.slow(1)); btn('Slow 0.1x', () => api.slow(0.1));
  btn('Top', () => api.view('top')); btn('Side', () => api.view('side')); btn('3/4', () => api.view('free'));
  document.body.append(box);
  const ov = document.createElement('canvas'); ov.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:40'; document.body.append(ov);
  const draw = () => {
    requestAnimationFrame(draw); const s = sim(); const vp = (v as unknown as { vps: { meshById: Map<number, { getWorldPosition(t: unknown): { project(c: unknown): { x: number; y: number } } }>; cam: { position: unknown } }[]; renderer: { domElement: HTMLElement } }).vps?.[0];
    if (!s || !vp) return; const m = vp.meshById.get(1), p = s.pose(1); if (!m || !p) return;
    const b = (v as unknown as { renderer: { domElement: HTMLElement } }).renderer.domElement.getBoundingClientRect(); ov.width = innerWidth; ov.height = innerHeight; const g = ov.getContext('2d')!;
    const q = m.getWorldPosition(vp.cam.position as never).project(vp.cam); const X = b.left + (q.x + 1) / 2 * b.width, Y = b.top + (1 - q.y) / 2 * b.height;
    if (!trail.length || Math.hypot(X - trail[trail.length - 1][0], Y - trail[trail.length - 1][1]) > 1.5) { trail.push([X, Y, p.yaw, performance.now()]); if (trail.length > 400) trail.shift(); }
    g.strokeStyle = '#ff3b30'; g.lineWidth = 2; g.beginPath(); trail.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    g.strokeStyle = '#ffd60a'; g.lineWidth = 1; trail.forEach(([x, y, yaw], i) => { if (i % 6) return; const a = yaw * Math.PI / 180; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 14, y - Math.sin(a) * 14 * 0.35); g.stroke(); });
  };
  draw();
}
