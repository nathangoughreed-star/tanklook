// AX1 objective 4: pectoral braking flare is opt-in. Off = uniform 0 and no state written (parity); on = a fast fall in calm raises the brake, it decays, explicit pecBrake wins; plus a per-call timing.
import { describe, it, expect, beforeEach } from 'vitest';
import { FINART, FINART_U, finDraw } from '../src/render/finArt';
import { mouthDraw } from '../src/render/mouth';
import fishSrc from '../src/render/fish3d.ts?raw';
import roamSrc from '../src/render/roam.ts?raw';

let T = 0;
beforeEach(() => { FINART.on = false; FINART.force = null; FINART.turn = null; FINART.rev = null; FINART_U.uPecTurn.value = 0.4; FINART_U.uPecRev.value = 0.4; FINART.now = () => T; T = 1; FINART_U.uPecBrk.value = 0.7; });

describe('finArt', () => {
  it('default is off', () => { expect(FINART.on).toBe(false); });

  it('off: uniform 0, userData untouched, even with a calm drop and an explicit pecBrake', () => {
    const ud: Record<string, unknown> = { calm: 1, pecBrake: 1 }; finDraw(ud); T = 1.05; ud.calm = 0; finDraw(ud);
    expect(FINART_U.uPecBrk.value).toBe(0); expect(Object.keys(ud).sort()).toEqual(['calm', 'pecBrake']);
  });

  it('off: mouthDraw (which calls finDraw) leaves fish without anatomy untouched too', () => { mouthDraw({ calm: 0 }); expect(FINART_U.uPecBrk.value).toBe(0); });

  it('on: calm falling fast raises the brake, then it relaxes to near 0', () => {
    FINART.on = true; const ud: Record<string, unknown> = { calm: 1 }; finDraw(ud); expect(FINART_U.uPecBrk.value).toBe(0);
    T = 1.1; ud.calm = 0.2; finDraw(ud); const peak = FINART_U.uPecBrk.value; expect(peak).toBeGreaterThan(0.4); expect(peak).toBeLessThanOrEqual(1);
    let prev = peak; for (let i = 0; i < 30; i++) { T += 0.1; finDraw(ud); expect(FINART_U.uPecBrk.value).toBeLessThanOrEqual(prev + 1e-9); prev = FINART_U.uPecBrk.value; }
    expect(prev).toBeLessThan(0.01);
  });

  it('on: cruise wobble (calm 0.85-1.0 at 60 ms steps) and a slow coast-down (1 to 0.1 over 4 s) never brake', () => {
    FINART.on = true; const w: Record<string, unknown> = { calm: 1 }; let m = 0;
    for (let i = 0; i < 100; i++) { T += 0.06; w.calm = i % 2 ? 0.86 : 1; finDraw(w); m = Math.max(m, FINART_U.uPecBrk.value); }
    expect(m).toBe(0);
    const c: Record<string, unknown> = { calm: 1 }; for (let i = 0; i <= 80; i++) { T += 0.05; c.calm = 1 - 0.9 * i / 80; finDraw(c); m = Math.max(m, FINART_U.uPecBrk.value); }
    expect(m).toBe(0);
  });

  it('on: steady or rising calm never brakes; explicit pecBrake and force win by max()', () => {
    FINART.on = true; const ud: Record<string, unknown> = { calm: 0.3 };
    for (let i = 0; i < 20; i++) { T += 0.05; ud.calm = Math.min(1, 0.3 + i * 0.03); finDraw(ud); expect(FINART_U.uPecBrk.value).toBe(0); }
    ud.pecBrake = 0.6; finDraw(ud); expect(FINART_U.uPecBrk.value).toBe(0.6);
    FINART.force = 0.9; finDraw(ud); expect(FINART_U.uPecBrk.value).toBe(0.9);
  });

  it('shader: flag off compiles the new terms OUT (the default program is main text); flag on adds them', () => {
    const src: string = fishSrc;
    expect(src).toContain("'mix(-0.08, 0.3, flO);'"); expect(src).toContain("flexVert(FINART.on)");
    expect(src).toContain("(FINART.on ? ' uniform float uPecBrk, uPecTurn, uPecRev;' : '')"); expect(src).toContain('FINART.on ? { uPecBrk: FINART_U.uPecBrk, uPecTurn: FINART_U.uPecTurn, uPecRev: FINART_U.uPecRev } : {}');
    expect(src).toContain('mix(mix(mix(-0.08, 0.3, flO), 0.55, uPecBrk), 0.55, max(0.0, -aFin.y * uPecTurn)) + 0.15 * uPecRev');
  });

  it('cost: per-call time recorded (flag on), far under the 0.4 ms CPU reserve for 100 fish', () => {
    FINART.on = true; const uds = Array.from({ length: 100 }, () => ({ calm: 0.5 } as Record<string, unknown>)); const N = 300;
    const t0 = performance.now(); for (let k = 0; k < N; k++) { T += 0.016; for (const u of uds) { u.calm = 0.5 + 0.5 * Math.sin(k * 0.1); finDraw(u); } } const msPerFrame = (performance.now() - t0) / N;
    console.log('finDraw ms per frame, 100 fish:', msPerFrame.toFixed(4)); expect(msPerFrame).toBeLessThan(0.4);
  });

  it('off: pecTurn / pecRev in userData are ignored and the uniforms are reset to 0', () => {
    const ud: Record<string, unknown> = { calm: 1, pecTurn: 1, pecRev: 1 }; finDraw(ud);
    expect(FINART_U.uPecTurn.value).toBe(0); expect(FINART_U.uPecRev.value).toBe(0); expect(Object.keys(ud).sort()).toEqual(['calm', 'pecRev', 'pecTurn']);
  });

  it('on: pecTurn is clamped to -1..1 and pecRev to 0..1; the stills hooks win', () => {
    FINART.on = true; const ud: Record<string, unknown> = { calm: 1, pecTurn: -3, pecRev: 5 }; finDraw(ud);
    expect(FINART_U.uPecTurn.value).toBe(-1); expect(FINART_U.uPecRev.value).toBe(1);
    ud.pecTurn = 0.4; ud.pecRev = 0.2; T += 0.016; finDraw(ud); expect(FINART_U.uPecTurn.value).toBeCloseTo(0.4, 9); expect(FINART_U.uPecRev.value).toBeCloseTo(0.2, 9);
    FINART.turn = 0.9; FINART.rev = 0; T += 0.016; finDraw(ud); expect(FINART_U.uPecTurn.value).toBe(0.9); expect(FINART_U.uPecRev.value).toBe(0);
    delete ud.pecTurn; delete ud.pecRev; FINART.turn = null; FINART.rev = null; T += 0.016; finDraw(ud); expect(FINART_U.uPecTurn.value).toBe(0); expect(FINART_U.uPecRev.value).toBe(0);
  });

  it('roam.ts forwards the three pec fields only under FINART.on (flag off writes nothing: source guard)', () => {
    expect(roamSrc).toContain('if (FINART.on) { const pp = p as { pecBrake?: number; pecTurn?: number; pecRev?: number }; m.userData.pecBrake = pp.pecBrake; m.userData.pecTurn = pp.pecTurn; m.userData.pecRev = pp.pecRev; }');
  });
});
