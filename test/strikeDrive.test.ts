// AX1 run 4: the feeding strike is opt-in. Off = mouthDraw is exactly the pre-strike pose-field read (parity); on = one envelope per fireStrike, real pose input wins via max().
import { describe, it, expect, beforeEach } from 'vitest';
import { MOUTH_U, mouthDraw } from '../src/render/mouth';
import { STRIKE, STRIKE_PROFILE, fireStrike, strikeChannels, envelope } from '../src/render/strikeDrive';
import { MOUTH, pack } from '../src/data/mouthAnatomy';

const mk = (extra: Record<string, unknown> = {}): Record<string, unknown> => ({ moA: pack(MOUTH.oscar, true), moTl: 300, ...extra });
const K = () => MOUTH_U.uMoK.value.toArray();
let T = 0;

describe('strikeDrive', () => {
  beforeEach(() => { STRIKE.on = false; T = 5; STRIKE.now = () => T; });

  it('default is off', () => { expect(STRIKE.on).toBe(false); });

  it('off: a fired strike changes nothing and is not consumed (parity with pre-strike mouthDraw)', () => {
    const ud = mk({ gape: 0.4, protr: 0.7 }); fireStrike(ud); T = 5 + STRIKE_PROFILE.dur * 0.4;
    mouthDraw(ud); expect(K()).toEqual([0.4, 0, 0.7, 0]); expect(ud.strikeT0).toBe(5);
  });

  it('envelope: zero at the ends, one at its peak, rises faster than it falls', () => {
    expect(envelope(0, 0.35)).toBe(0); expect(envelope(1, 0.35)).toBe(0); expect(envelope(0.35, 0.35)).toBeCloseTo(1, 6);
    expect(envelope(0.175, 0.35)).toBeCloseTo(0.5, 6); expect(envelope(0.675, 0.35)).toBeCloseTo(0.5, 6);
  });

  it('on: one strike opens, protrudes later than the gape peak, then closes and clears itself', () => {
    STRIKE.on = true; const ud = mk(); fireStrike(ud); const D = STRIKE_PROFILE.dur; let gPk = -1, pPk = -1, gMax = 0, pMax = 0;
    for (let i = 0; i <= 100; i++) { T = 5 + D * i / 100; mouthDraw(ud); const k = K(); if (k[0] > gMax) { gMax = k[0]; gPk = i; } if (k[2] > pMax) { pMax = k[2]; pPk = i; } }
    expect(gMax).toBeCloseTo(STRIKE_PROFILE.gapePeak, 2); expect(pMax).toBeCloseTo(STRIKE_PROFILE.protrPeak, 2);
    expect(pPk).toBeGreaterThan(gPk); expect(gPk).toBeGreaterThanOrEqual(33); expect(gPk).toBeLessThanOrEqual(37);
    T = 5 + D + 0.01; mouthDraw(ud); expect(K()).toEqual([0, 0, 0, 0]); expect(ud.strikeT0).toBeUndefined();
  });

  it('on: before the strike starts and with none fired the channels stay at the pose fields', () => {
    STRIKE.on = true; const ud = mk(); mouthDraw(ud); expect(K()).toEqual([0, 0, 0, 0]);
    fireStrike(ud, 6); T = 5; mouthDraw(ud); expect(K()).toEqual([0, 0, 0, 0]);
  });

  it('on: a real pose input wins (max)', () => {
    STRIKE.on = true; const ud = mk({ gape: 1, protr: 1 }); fireStrike(ud); T = 5 + STRIKE_PROFILE.dur * 0.4; mouthDraw(ud);
    expect(K()[0]).toBeCloseTo(1, 6); expect(K()[2]).toBeCloseTo(1, 6);
  });

  it('on: gills-only fish (mouth off) never gape or protrude', () => {
    STRIKE.on = true; const ud = { moA: pack(MOUTH.betta, false), moTl: 66 }; fireStrike(ud);
    for (let i = 0; i < 30; i++) { T = 5 + STRIKE_PROFILE.dur * i / 30; mouthDraw(ud); expect(K()[0]).toBe(0); expect(K()[2]).toBe(0); }
  });

  it('strikeChannels with no anatomy fish: no strike -> false, zeros', () => {
    const o = [9, 9, 9, 9]; expect(strikeChannels({}, o)).toBe(false); expect(o).toEqual([0, 0, 0, 0]);
  });
});
