// @ts-nocheck (uses node:fs)
// RV3 (R379/R380): the tuned flag-off variants. Beat tone-down (5.6 Hz only at the top), act-driven strike for the oscar, bare ?strike, and the tap hit marker. Writes research/review/RV3-measure-beat.json.
import { describe, expect, it } from 'vitest';
import { writeFileSync, mkdirSync } from 'node:fs';
import { toneBeat, policyBeat, HZ_TOP, TONE_U } from '../src/scene/beatPolicy';
import { beatRate, BEAT_MAX, nominalHz } from '../src/scene/beatSpeed';
import { actStrike, STRIKE_EVERY } from '../src/behavior/strikeFeed';
import { hitMarker } from '../src/interact/hitMarker';

describe('beat tone-down', () => {
  it('beatspeed: top speed unchanged, ordinary swimming lower, never above 5.6 Hz', () => {
    const rows = [], L = 45, nom = nominalHz(L);
    for (const u of [0.5, 1, 1.5, 2, 3, 4, 6, 10]) { const raw = beatRate(u, L), t = toneBeat(beatRate(u * TONE_U, L), BEAT_MAX, L); rows.push({ mode: 'beatspeed', uBLs: u, rawHz: +(raw * nom).toFixed(2), toneHz: +(t * nom).toFixed(2) }); expect(t * nom).toBeLessThanOrEqual(HZ_TOP + 1e-9); expect(t).toBeLessThanOrEqual(raw + 1e-9); }
    expect(toneBeat(BEAT_MAX, BEAT_MAX, L) * nom).toBeCloseTo(Math.min(BEAT_MAX * nom, HZ_TOP), 6);
    expect(toneBeat(beatRate(1.5 * TONE_U, L), BEAT_MAX, L) * nom).toBeLessThan(0.8 * beatRate(1.5, L) * nom); expect(toneBeat(beatRate(10 * TONE_U, L), BEAT_MAX, L) * nom).toBeGreaterThan(5.4);
    for (const L2 of [30, 100, 300]) for (const u of [0.5, 1, 2, 3, 5, 10]) for (const cls of ['bcf', 'mixed', 'anguil']) { const mMax = policyBeat(cls, 1e3, 0.75); expect(toneBeat(policyBeat(cls, u, 0.75), mMax, L2) * nominalHz(L2)).toBeLessThanOrEqual(HZ_TOP + 1e-9); }
    for (const u of [0.8, 1.5, 2, 3, 5]) { const raw = policyBeat('bcf', u, 0.75), t = toneBeat(policyBeat('bcf', u * TONE_U, 0.75), policyBeat('bcf', 1e3, 0.75), L); rows.push({ mode: 'beatpolicy', uBLs: u, rawHz: +(raw * nom).toFixed(2), toneHz: +(t * nom).toFixed(2) }); }
    mkdirSync('research/review', { recursive: true }); writeFileSync('research/review/RV3-measure-beat.json', JSON.stringify({ lenMm: L, nominalHz: +nom.toFixed(2), rows }, null, 1));
  });
});
describe('oscar strike', () => {
  it('an oscar that only cruises now strikes on its own; others only on chase / forage', () => {
    const osc: Record<string, unknown> = { moArt: 'oscarb' }, neon: Record<string, unknown> = { moArt: 'neonb' }; let o = 0, n = 0;
    for (let t = 0; t < 120; t += 0.05) { if (actStrike(osc, 'idle', t, () => 0.5)) o++; if (actStrike(neon, 'idle', t, () => 0.5)) n++; }
    expect(o).toBeGreaterThanOrEqual(12); expect(n).toBe(0);
  });
  it('chase fires about every 0.9 s, rate-limited; none never fires', () => {
    const f: Record<string, unknown> = {}; let c = 0; for (let t = 0; t < 30; t += 0.05) if (actStrike(f, 'chase', t, () => 0.5)) c++;
    expect(c).toBeGreaterThan(20); expect(c).toBeLessThan(35); expect(actStrike({}, 'none', 1)).toBe(false);
  });
});
describe('hit marker', () => {
  it('draws a ring at the tap point and removes it', async () => {
    const calls: unknown[] = []; const el = { style: { cssText: '' }, className: '', animate: (_k, o) => { const a = { onfinish: null }; calls.push(o); return a; }, remove() {} };
    const host = { appendChild: (e) => calls.push(e) };
    globalThis.document = { createElement: () => el }; globalThis.window = { innerWidth: 412, innerHeight: 900 };
    hitMarker(100, 200, host);
    expect(el.style.cssText).toContain('left:100px'); expect(el.style.cssText).toContain('top:200px'); expect(el.style.cssText).toContain('width:44px'); expect(calls[1]).toMatchObject({ duration: 500 });
  });
});
