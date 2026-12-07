// LO2 (R327): active-gait tail-beat policy (scene/beatPolicy.ts, flag `?beatpolicy`, default off). Research: research/bio/tail-beat-speed.md (RR-LO-1, gh#8).
// Parity: the flag writes pose.beat and pose.calm only; every position / angle is bit-identical to flag-off (the R332 guard: the sim trace must not move). Numbers here are sensitivity cases, not biology.
import { describe, expect, it } from 'vitest';
import { A_PP_RIG, BEAT_POLICY_DEFAULT, WINDOW, activeWeight, gaitClass, policyAmp, policyBeat } from '../src/scene/beatPolicy';
import { BEAT_EXEMPT } from '../src/scene/beatSpeed';
import { STYLE } from '../src/scene/fishBehavior';
import { makeSwimSim as real } from '../src/scene/swimSim';
import type { SwimmerSpec } from '../src/scene/swimTypes';
import { cast, field } from './swimCast';

const KINDS = ['guppy', 'angel', 'peapuffer', 'kuhli', 'clownknife', 'molly', 'discus', 'boxfish', 'platy', 'betta', 'swordtail', 'endler', 'flameangel', 'greenspotpuffer', 'snowflakemoray', 'rummynose'];
const mixed = (): SwimmerSpec[] => { let w = 0; return cast().map(f => f.group?.key === 'danio' ? { ...f, kind: 'danio', style: STYLE.danio } : f.group?.key === 'tetra' ? { ...f, kind: 'neon', style: STYLE.neon } : f.zone === 'water' && !f.group ? { ...f, kind: KINDS[w++ % KINDS.length] } : f); };

describe('gait classes (refined from the binary exempt list)', () => {
  it('poeciliids are NOT exempt, and ordinary BCF fish run the policy', () => { for (const k of ['guppy', 'molly', 'platy', 'swordtail', 'endler', 'neon', 'danio', 'rummynose']) expect(gaitClass(k)).toBe('bcf'); });
  it('labriform and tetraodontiform recruit the tail at speed (mixed); eels keep a full-body wave (anguil)', () => {
    for (const k of ['angel', 'flameangel', 'discus', 'peapuffer', 'greenspotpuffer', 'boxfish']) expect(gaitClass(k)).toBe('mixed');
    for (const k of ['kuhli', 'snowflakemoray']) expect(gaitClass(k)).toBe('anguil');
  });
  it('the clown knife (ribbon fin) and every other existing exempt entry stay exempt', () => {
    for (const k of ['clownknife', 'betta', 'gourami', 'hatchet', 'seahorse', 'bichir', 'elephantnose', 'lawnmowerblenny']) expect(gaitClass(k)).toBe('fin');
    for (const k of BEAT_EXEMPT) expect(['fin', 'mixed', 'anguil']).toContain(gaitClass(k));
  });
});

describe('policy law', () => {
  const U = Array.from({ length: 401 }, (_, i) => i * 0.0125); // 0 .. 5 BL/s
  it('is exactly the nominal rate at rest and in the blend floor', () => { for (const c of ['bcf', 'mixed', 'anguil'] as const) { expect(policyBeat(c, 0, 0.75)).toBe(1); expect(activeWeight(c, 0)).toBe(0); } });
  it('inside the bcf window it is the power law (u / 1 BL/s)^b, and it holds its edge value above the window', () => {
    for (const b of [0.5, 0.75, 1]) { for (const u of [0.8, 1, 1.7, 3]) expect(policyBeat('bcf', u, b)).toBeCloseTo(Math.max(1, Math.pow(u, b)), 9); expect(policyBeat('bcf', 4.5, b)).toBeCloseTo(Math.pow(3, b), 9); }
    expect(policyBeat('mixed', 2.5, 1)).toBeCloseTo(1, 9); expect(policyBeat('mixed', 4, 1)).toBeCloseTo(1.6, 9); // mixed-fin fish: 1 at the recruitment speed
  });
  it('is continuous (no jump in the beat clock rate) and never decreases with speed, for every class and exponent in the sweep', () => {
    for (const c of ['bcf', 'mixed', 'anguil'] as const) for (const b of [0.5, 0.75, 1]) {
      let prev = policyBeat(c, U[0], b);
      for (const u of U.slice(1)) { const m = policyBeat(c, u, b); expect(Math.abs(m - prev)).toBeLessThan(0.08); expect(m).toBeGreaterThanOrEqual(prev - 1e-9); prev = m; }
    }
  });
  it('the window edges are ordered and the default exponent sits inside the answer sweep 0.5-1.0', () => { for (const w of Object.values(WINDOW)) expect(w.lo - w.blend).toBeGreaterThanOrEqual(0); expect(BEAT_POLICY_DEFAULT.b).toBeGreaterThanOrEqual(0.5); expect(BEAT_POLICY_DEFAULT.b).toBeLessThanOrEqual(1); });
  it('amplitude: unchanged when aPP is null or outside the window; reaches aPP / rig inside it', () => {
    expect(policyAmp('bcf', 1.5, null)).toBe(1); expect(policyAmp('bcf', 0.1, 0.25)).toBe(1);
    for (const a of [0.08, 0.15, 0.25]) expect(policyAmp('bcf', 1.5, a)).toBeCloseTo(a / A_PP_RIG, 9);
  });
});

describe('flag parity (R332 guard)', () => {
  const run = (opts: { beatPolicy?: { b: number; aPP: number | null } } | undefined, steps: number) => {
    const fish = mixed(), s = real(fish, field, 11, opts); s.setEvents(false); const trace: object[][] = [];
    for (let k = 0; k < steps; k++) { s.step(1 / 30); trace.push(fish.map(f => ({ ...s.pose(f.id)! }))); }
    return { fish, trace };
  };
  it('off is the default: opts {} and undefined give identical poses', () => { const a = run(undefined, 400), b = run({}, 400); expect(b.trace).toEqual(a.trace); });
  it('on vs off: every pose field except beat and calm is bit-identical; only active-gait fish differ', () => {
    const off = run(undefined, 3000), on = run({ beatPolicy: { b: 0.75, aPP: 0.15 } }, 3000);
    let differs = 0, frames = 0, finDiff = 0, bottomDiff = 0; const cls = new Set<string>();
    for (let s = 0; s < off.trace.length; s++) off.fish.forEach((f, i) => {
      const { beat: b0, calm: c0, ...r0 } = off.trace[s][i] as Record<string, unknown>, { beat: b1, calm: c1, ...r1 } = on.trace[s][i] as Record<string, unknown>;
      expect(r1).toEqual(r0); frames++;
      if ((b0 ?? 1) !== (b1 ?? 1) || (c0 ?? 1) !== (c1 ?? 1)) { differs++; cls.add(gaitClass(f.kind)); if (gaitClass(f.kind) === 'fin') finDiff++; if (f.zone === 'bottom') bottomDiff++; }
    });
    expect(finDiff).toBe(0); expect(bottomDiff).toBe(0); expect(differs).toBeGreaterThan(frames * 0.03); expect(cls.has('bcf')).toBe(true);
  });
  it('the beat multiplier changes smoothly for cruising fish (no phase-clock jumps): per-step change under 0.25 for non-burst fish', () => {
    const on = run({ beatPolicy: { b: 1, aPP: null } }, 2400); let worst = 0;
    on.fish.forEach((f, i) => { if (gaitClass(f.kind) === 'fin' || f.zone === 'bottom' || f.group?.key === 'danio' || f.group?.key === 'tetra') return; for (let s = 1; s < on.trace.length; s++) worst = Math.max(worst, Math.abs(((on.trace[s][i] as { beat?: number }).beat ?? 1) - ((on.trace[s - 1][i] as { beat?: number }).beat ?? 1))); });
    expect(worst).toBeLessThan(0.25);
  });
});
