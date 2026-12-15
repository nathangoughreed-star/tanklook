// AX1 M3: idle breathing is opt-in. Off = mouthDraw is exactly the pre-AX1 pose-field read (parity); on = pump mixed in with max().
import { describe, it, expect, beforeEach } from 'vitest';
import { MOUTH_U, mouthDraw } from '../src/render/mouth';
import { BREATHE, MOUTH_TONE, breathChannels } from '../src/render/breathDrive';
import { MOUTH, pack } from '../src/data/mouthAnatomy';

const mk = (extra: Record<string, unknown> = {}) => ({ moA: pack(MOUTH.oscar, true), moTl: 300, ...extra });
const K = () => MOUTH_U.uMoK.value.toArray();

describe('breathDrive', () => {
  beforeEach(() => { BREATHE.on = false; BREATHE.legacy = false; BREATHE.tempC = 25; BREATHE.now = () => 1.234; });

  it('default is off', () => { expect(BREATHE.on).toBe(false); });

  it('off: channels are exactly the pose fields (parity with pre-AX1 mouthDraw)', () => {
    mouthDraw(mk({ gape: 0.4, oper: 0.2, protr: 0.7, throat: 0.1 }));
    expect(K()).toEqual([0.4, 0.2, 0.7, 0.1]);
    mouthDraw(mk());
    expect(K()).toEqual([0, 0, 0, 0]);
  });

  it('off: closed fish stay closed on every clock value', () => {
    for (const t of [0, 0.3, 7.7]) { BREATHE.now = () => t; mouthDraw(mk()); expect(K()).toEqual([0, 0, 0, 0]); }
  });

  it('on: pump moves the channels, stays inside the review amplitudes, protrusion untouched', () => {
    BREATHE.on = true;
    const ud = mk(); let gMax = 0, oMax = 0;
    for (let i = 0; i < 200; i++) { BREATHE.now = () => i * 0.02; mouthDraw(ud); const k = K(); gMax = Math.max(gMax, k[0]); oMax = Math.max(oMax, k[1]); expect(k[2]).toBe(0); expect(k[0]).toBeLessThanOrEqual(0.14 * MOUTH_TONE + 1e-6); expect(k[1]).toBeLessThanOrEqual(0.3 + 1e-6); }
    expect(gMax).toBeGreaterThan(0.12 * MOUTH_TONE); expect(oMax).toBeGreaterThan(0.25);
  });

  it('on: a real pose input wins (max), strike gape is not lowered', () => {
    BREATHE.on = true; mouthDraw(mk({ gape: 0.9, oper: 0.9 })); expect(K()[0]).toBeCloseTo(0.9, 5); expect(K()[1]).toBeCloseTo(0.9, 5);
  });

  it('on: gills-only fish (mouth off) never gape', () => {
    BREATHE.on = true; const ud = { moA: pack(MOUTH.betta, false), moTl: 66 }; let o = 0;
    for (let i = 0; i < 100; i++) { BREATHE.now = () => i * 0.03; mouthDraw(ud); expect(K()[0]).toBe(0); o = Math.max(o, K()[1]); }
    expect(o).toBeGreaterThan(0.2);
  });

  it('on: fish without anatomy are untouched', () => { BREATHE.on = true; mouthDraw({}); expect(K().slice(0, 3)).toEqual([0, 0, 0]); }); // (the no-anatomy path copies Vector4 Z, whose w is 1: unchanged by AX1)

  it('gills-only passes: gated, mouth off, packs finite, gill curve ordered inside the head', () => {
    for (const k of ['kribensis', 'bronzecory', 'danio', 'guppy', 'clownloach', 'dwarfgourami', 'clownkilli', 'bluetang', 'peapuffer', 'blackskirt', 'ocellaris', 'royalgramma', 'coralbeauty', 'neonrainbow', 'hatchet', 'angel', 'goldfish', 'tailspotblenny', 'platy', 'molly', 'cherrybarb', 'tigerbarb', 'harlequin', 'whitecloud', 'convict', 'yellowlab', 'gourami'] as const) {
      const a = MOUTH[k], p = pack(a, false);
      expect(a.gate).toBe('breathe'); expect(a.mouth).toBe(false); expect(p[44]).toBe(0);
      expect([...p].every(Number.isFinite)).toBe(true);
      for (let i = 0; i < 16; i++) { expect(p[12 + i]).toBeLessThan(p[28 + i] + 1e-6); expect(p[12 + i]).toBeGreaterThan(-0.3); expect(p[28 + i]).toBeLessThan(0.5); }
    }
    for (const k of ['oscar', 'betta', 'neon']) expect(MOUTH[k].gate).toBeUndefined(); // approved fish keep registering with the flag off
  });

  it('rate: bigger fish slower, warmer water faster, per-fish phase differs', () => {
    const cnt = (tl: number, T: number) => { BREATHE.tempC = T; const ud: Record<string, unknown> = { moTl: tl, brPh: 0 }, o = [0, 0, 0]; let n = 0, prev = 0; for (let i = 0; i < 6000; i++) { BREATHE.now = () => i * 0.01; breathChannels(ud, o); if (prev < 0.03 && o[0] >= 0.03) n++; prev = o[0]; } return n; };
    expect(cnt(300, 25)).toBeLessThan(cnt(60, 25)); expect(cnt(100, 30)).toBeGreaterThan(cnt(100, 22));
    const a: Record<string, unknown> = {}, b: Record<string, unknown> = {}; breathChannels(a, [0, 0, 0]); breathChannels(b, [0, 0, 0]); expect(a.brPh).not.toBe(b.brPh);
  });

  // RR-AX-1 (gh#7) applied: integrated phase, Q10 1.7, 2.5 Hz ceiling, 0.25 cycle lag, per-group amplitude; legacy keeps the placeholders.
  it('RR-AX-1: a temperature change never jumps the phase (continuous clock integration)', () => {
    const ud: Record<string, unknown> = { moTl: 100, brPh: 1 }, o = [0, 0, 0]; let prev = NaN, maxStep = 0;
    for (let i = 0; i < 4000; i++) { BREATHE.tempC = i < 2000 ? 22 : 30; BREATHE.now = () => i * 0.01; breathChannels(ud, o); if (!Number.isNaN(prev)) maxStep = Math.max(maxStep, Math.abs(o[0] - prev)); prev = o[0]; }
    expect(maxStep).toBeLessThan(0.14 * 2 * Math.PI * 2.5 * 0.01 * 1.01); // no step larger than the fastest legal slope
  });
  it('RR-AX-1: rate matches the answer (oscar ~1.25 Hz at 25 C, Q10 1.7 table), cover lags 0.25 cycle', () => {
    const f = (tl: number, T: number) => { BREATHE.tempC = T; const ud: Record<string, unknown> = { moTl: tl, brPh: 0, moArt: 'oscarb' }, o = [0, 0, 0]; let n = 0, prev = 0; for (let i = 0; i < 12000; i++) { BREATHE.now = () => i * 0.005; breathChannels(ud, o); if (prev < 0.03 && o[0] >= 0.03) n++; prev = o[0]; } return n / 60; };
    expect(f(300, 25) * 60).toBeGreaterThan(70); expect(f(300, 25) * 60).toBeLessThan(80); // 75 bpm centre (45-100)
    expect(f(300, 18) / f(300, 25)).toBeCloseTo(0.69, 1); expect(f(300, 30) / f(300, 25)).toBeCloseTo(1.304, 1);
    const ud: Record<string, unknown> = { moTl: 300, brPh: 0, moArt: 'oscarb' }, o = [0, 0, 0]; BREATHE.tempC = 25; BREATHE.now = () => 0; breathChannels(ud, o);
    const hz = 1.9 * Math.pow(60 / 300, 0.25); let tG = 0, tO = 0, mG = -1, mO = -1; for (let i = 0; i < 1000; i++) { BREATHE.now = () => i * 0.001 / hz; breathChannels(ud, o); if (o[0] > mG) { mG = o[0]; tG = i; } if (o[1] > mO) { mO = o[1]; tO = i; } }
    expect(((tO - tG) / 1000 + 1) % 1).toBeCloseTo(0.25, 1);
  });
  it('RR-AX-1: ceiling 2.5 Hz for small fish, per-group amplitudes, legacy restores the 2 Hz / .14-.30-.25 placeholders', () => {
    const peak = (art: string, tl: number) => { const ud: Record<string, unknown> = { moTl: tl, brPh: 0, moArt: art }, o = [0, 0, 0]; let g = 0, c = 0, t = 0; for (let i = 0; i < 400; i++) { BREATHE.now = () => i * 0.01; breathChannels(ud, o); g = Math.max(g, o[0]); c = Math.max(c, o[1]); t = Math.max(t, o[2]); } return [g, c, t].map(x => +x.toFixed(2)); };
    const T = (g: number) => +(g * MOUTH_TONE - 1e-9).toFixed(2); // RV3: gape (mouth) centre toned down, cover and throat unchanged
    expect(peak('oscarb', 300)).toEqual([T(0.14), 0.3, 0.25]); expect(peak('bronzecoryb', 50)).toEqual([T(0.1), 0.3, 0.25]); expect(peak('neonb', 35)).toEqual([T(0.1), 0.25, 0.2]); expect(peak('bluetangb', 200)).toEqual([T(0.14), 0.3, 0.25]);
    BREATHE.legacy = true; expect(peak('neonb', 35)).toEqual([0.14, 0.3, 0.25]); BREATHE.legacy = false;
    const zc = (L: number, legacy: boolean) => { BREATHE.legacy = legacy; const ud: Record<string, unknown> = { moTl: L, brPh: 0 }, o = [0, 0, 0]; let n = 0, prev = 0; for (let i = 0; i < 6000; i++) { BREATHE.now = () => i * 0.005; breathChannels(ud, o); if (prev < 0.03 && o[0] >= 0.03) n++; prev = o[0]; } BREATHE.legacy = false; return n / 30; };
    expect(zc(20, true)).toBeLessThan(2.05); expect(zc(20, false)).toBeGreaterThan(2.2); expect(zc(20, false)).toBeLessThan(2.55);
  });
});
