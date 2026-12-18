import { describe, expect, it } from 'vitest';
// @ts-expect-error plain .mjs module
import { applyPatch, validatePatch, validateCurrent, validateLanes, executionState, discrepancy, answeredButWaiting } from '../scripts/state-lib.mjs';

const base = () => ({ entries: {
  R1: { stage: 'implementing', next: 'claude', action: 'a1', state: 'executing', verified: '2026-12-04T10:00:00Z', evidence: ['x'] },
  R2: { stage: 'implementing', next: 'claude', action: 'a2', state: 'executing', verified: '2026-12-04T10:00:00Z' } } });
const NOW = '2026-12-04T19:00:00Z';

describe('applyPatch', () => {
  it('changes only the targeted entry and stamps it', () => {
    const { cur, changed } = applyPatch(base(), 'R1', { next: 'nathan', state: 'nathan-decision', decision: 'optional' }, NOW);
    expect(cur.entries.R1).toMatchObject({ next: 'nathan', state: 'nathan-decision', verified: NOW });
    expect(cur.entries.R2).toEqual(base().entries.R2);
    expect(changed).toEqual(['next', 'state', 'decision']);
  });
  it('two lanes patching different entries of the SAME base merge without loss (disjoint keys)', () => {
    const a = applyPatch(base(), 'R1', { action: 'A' }, NOW).cur, b = applyPatch(base(), 'R2', { action: 'B' }, NOW).cur;
    const merged = { entries: { R1: a.entries.R1, R2: b.entries.R2 } };
    expect(merged.entries.R1.action).toBe('A'); expect(merged.entries.R2.action).toBe('B');
  });
  it('blocker none clears; evidenceAdd appends once', () => {
    const c1 = applyPatch(base(), 'R1', { blocker: 'none', evidenceAdd: ['x', 'y'] }, NOW).cur.entries.R1;
    expect(c1.blocker).toBeNull(); expect(c1.evidence).toEqual(['x', 'y']);
  });
  it('refuses derived stages, unknown states, unknown fields and unknown entries', () => {
    expect(() => applyPatch(base(), 'R1', { stage: 'live' }, NOW)).toThrow(/derived from git/);
    expect(() => applyPatch(base(), 'R1', { state: 'stalled' }, NOW)).toThrow(/state must be/);
    expect(() => applyPatch(base(), 'R1', { verified: 'x' } as any, NOW)).toThrow(/cannot be set/);
    expect(() => applyPatch(base(), 'R9', { next: 'claude' }, NOW)).toThrow(/no entry/);
  });
  it('an owner decision needs next=nathan, and clears when resolved', () => {
    expect(validatePatch({ state: 'nathan-decision', next: 'claude' })).not.toEqual([]);
    const open = applyPatch(base(), 'R1', { state: 'nathan-decision', next: 'nathan', decision: 'blocking', question: 'ship?' }, NOW).cur;
    const done = applyPatch(open, 'R1', { state: 'executing', next: 'claude', question: '' }, NOW).cur.entries.R1;
    expect(done).toMatchObject({ state: 'executing', next: 'claude' });
  });
  it('create requires the core fields', () => {
    expect(() => applyPatch(base(), 'R3', { next: 'claude' }, NOW, { create: true })).toThrow(/needs/);
    expect(applyPatch(base(), 'R3', { stage: 'approved', next: 'claude', action: 'go', state: 'ready' }, NOW, { create: true }).cur.entries.R3.state).toBe('ready');
  });
});

describe('validation', () => {
  it('flags bad current.json values and accepts a good one', () => {
    expect(validateCurrent(base())).toEqual([]);
    expect(validateCurrent({ entries: { R1: { state: 'stalled' } } }).join()).toMatch(/state "stalled" is not one of/);
  });
  it('lanes.json is static: hand-kept status fields are rejected', () => {
    expect(validateLanes({ lanes: [{ id: 'A', title: 't', owner: 'o' }] })).toEqual([]);
    expect(validateLanes({ lanes: [{ id: 'A', title: 't', state: 'executing' }] })[0]).toMatch(/derived from observation/);
  });
});

describe('executionState: verified execution, waiting, inactivity, unknown (never "stalled")', () => {
  it('open turn or live heavy job = executing', () => {
    expect(executionState({ session: { live: true, running: true } }).state).toBe('executing');
    expect(executionState({ session: { live: true, running: false }, heavy: { alive: true } }).state).toBe('executing');
  });
  it('a live watcher = waiting with an automatic wake', () => {
    const r = executionState({ session: { live: true, running: false }, watchers: [{ alive: true, kind: 'review' }] });
    expect(r).toMatchObject({ state: 'waiting', wakes: null });
  });
  it('idle session with nothing registered is inactive, not stalled', () => {
    const r = executionState({ session: { live: true, running: false }, watchers: [{ alive: false, kind: 'review' }] });
    expect(r.state).toBe('inactive'); expect(JSON.stringify(r)).not.toMatch(/stalled work|is stalled/i); expect(r.wakes).toBe(false);
  });
  it('no data = unknown', () => { expect(executionState({}).state).toBe('unknown'); });
});

describe('discrepancy (missed transitions)', () => {
  const idle = { session: { live: true, running: false } };
  it('reported executing but nothing observed running', () => { expect(discrepancy('R300', 'executing', 'claude', idle)).toMatch(/missed or the work finished/); });
  it('waiting on review with no watcher and an idle session: nothing will wake it', () => { expect(discrepancy('R299', 'chatgpt-review', 'claude', idle)).toMatch(/nothing will wake it/); });
  it('consistent reports and unknown observations raise nothing', () => {
    expect(discrepancy('R1', 'executing', 'claude', { session: { running: true } })).toBeNull();
    expect(discrepancy('R1', 'executing', 'claude', {})).toBeNull();
    expect(discrepancy('R1', 'chatgpt-review', 'claude', { session: { live: true }, watchers: [{ alive: true, kind: 'review' }] })).toBeNull();
  });
  it('reported finished but work is running', () => { expect(discrepancy('R1', 'finished', 'none', { heavy: { alive: true } })).toMatch(/shows work running/); });
});

// @ts-expect-error plain .mjs module
import { validateEntry } from '../scripts/state-lib.mjs';
// @ts-expect-error plain .mjs module
import { exactReviewMatch as erm, reviewVerdict as rv } from '../scripts/current-sync-lib.mjs';
describe('cross-field intent validation (partial updates)', () => {
  it('a decision must route to nathan, and an owner-routed entry must be a decision', () => {
    expect(validateEntry('R1', { stage: 'approved', state: 'nathan-decision', next: 'claude', action: 'x', decision: 'optional' })[0]).toMatch(/requires next=nathan/);
    expect(validateEntry('R1', { stage: 'approved', state: 'executing', next: 'nathan', action: 'x' }).join()).toMatch(/must be state nathan-decision/);
    expect(validateEntry('R1', { stage: 'proposed', state: 'nathan-decision', next: 'nathan', action: 'answer', decision: 'optional', question: 'ship?' })).toEqual([]);
  });
  it('a partial update that would leave an incoherent record is refused', () => {
    expect(() => applyPatch({ entries: { R1: { stage: 'implementing', next: 'claude', state: 'executing', action: 'a' } } }, 'R1', { state: 'nathan-decision' }, '2026-12-04T19:00:00Z')).toThrow(/resulting record invalid/);
    expect(() => applyPatch(base(), 'R1', { next: 'nathan', state: 'nathan-decision' }, '2026-12-04T19:00:00Z')).toThrow(/decision = blocking\|optional/); // would be unreadable to the dashboard: refused
  });
});
describe('review match when the packet recorded the queue-merge sha (R299/R301 provenance)', () => {
  const c = { id: 7, created: '2026-12-04T19:00:00Z', issue: 3, app: 'chatgpt-codex-connector', author: 'nathangoughreed-star', markers: [{ report: 'r.md', revision: 'aaaa1111bbbb', implementation: 'code1111code' }] };
  const want = { report: 'r.md', revision: 'aaaa1111', implementation: 'queue222' };
  it('without ancestry the code commit does not match the queue sha (the old blind spot)', () => { expect(erm([c], want)).toBeNull(); });
  it('with ancestry (the reviewed code commit is contained in the recorded sha) it matches', () => {
    expect(erm([c], want, (a: string, b: string) => a === 'code1111code' && b === 'queue222')).toMatchObject({ id: 7 });
  });
  it('the report revision must still match exactly', () => {
    expect(erm([c], { ...want, revision: 'ffff0000' }, () => true)).toBeNull();
  });
  it('reviewVerdict also accepts the related commit', () => {
    const ctx = { report: 'r.md', currentBlob: 'B', currentRevisionBlob: () => 'B', implShas: ['queue222'], sources: { github: 'ok' }, related: () => true };
    expect(rv([c], ctx).status).toBe('complete');
    expect(rv([c], { ...ctx, related: () => false }).status).toBe('outdated');
  });
});

describe('answeredButWaiting (OR-55)', () => {
  const md = (date: string, scope = 'R1, R9') => `| ${date} | "yes" | build it | ${scope} | C43 | confirmed |`;
  const cur = (v: string, state = 'nathan-decision', next = 'nathan') => ({ entries: { R1: { state, next, verified: v }, R2: { state: 'nathan-decision', next: 'nathan', verified: '2026-12-01T00:00:00Z' } } });
  it('an answered item left waiting fails and names the item and the row', () => {
    const e = answeredButWaiting(cur('2026-12-16T02:58:06Z'), md('12-16'));
    expect(e).toHaveLength(1); expect(e[0]).toMatch(/^R1: still waiting on Nathan.*row "12-16"/);
  });
  it('an item verified the evening before the row day also fails (12-15 21:00Z vs row 12-16)', () => {
    expect(answeredButWaiting(cur('2026-12-15T21:00:00Z'), md('12-16'))).toHaveLength(1);
  });
  it('a restated and re-verified item passes, same day included', () => {
    expect(answeredButWaiting(cur('2026-12-16T14:00:00Z'), md('12-16'))).toEqual([]);
    expect(answeredButWaiting(cur('2026-12-16T14:00:00Z'), md('12-16 07:37'))).toEqual([]);
  });
  it('a time in the date cell (ET) catches a same-day stale stamp', () => {
    expect(answeredButWaiting(cur('2026-12-16T11:00:00Z'), md('12-16 07:37'))).toHaveLength(1); // 07:37 ET = 12:37Z
  });
  it('moved-on items and items the row does not name pass (never closes anything)', () => {
    expect(answeredButWaiting(cur('2026-12-15T00:00:00Z', 'executing', 'claude'), md('12-16'))).toEqual([]);
    const c = cur('2026-12-15T00:00:00Z'); const before = JSON.stringify(c);
    expect(answeredButWaiting(c, md('12-16', 'R9'))).toEqual([]); // R2 untouched by any row
    expect(JSON.stringify(c)).toBe(before);
  });
  it('does not read R-numbers out of Nathan\'s words', () => {
    expect(answeredButWaiting(cur('2026-12-15T00:00:00Z'), '| 12-16 | "R1 is fine" | none | C43 | confirmed |')).toEqual([]);
  });
});

// ---- SWP audit 2026-12-17 F2: objective identity ----
// @ts-expect-error plain .mjs module
import { validateObjectives as vObj, validateCurrent as vCur } from '../scripts/state-lib.mjs';
describe('objective identity', () => {
  const o = (id: any, extra = {}) => ({ id, title: 't', state: 'active', ...extra });
  it('a repeated id fails clearly and names both positions', () => {
    const e = vObj([o('OBJ-a'), o('OBJ-b'), o('OBJ-a')]); expect(e).toHaveLength(1); expect(e[0]).toMatch(/OBJ-a.*objectives\[0\]/);
  });
  it('one canonical record per id passes; absent or empty lists pass', () => {
    expect(vObj([o('OBJ-a'), o('OBJ-b')])).toEqual([]); expect(vObj(undefined)).toEqual([]); expect(vObj([])).toEqual([]);
  });
  it('a missing id and a non-array are reported', () => { expect(vObj([o(''), o(undefined)])).toHaveLength(2); expect(vObj({} as any)).toHaveLength(1); });
  it('validateCurrent includes it and does not edit the data', () => {
    const cur = { entries: {}, objectives: [o('OBJ-x'), o('OBJ-x')] }, before = JSON.stringify(cur);
    expect(vCur(cur).some((m: string) => /OBJ-x/.test(m))).toBe(true); expect(JSON.stringify(cur)).toBe(before);
  });
});

describe('QA-38 waits and concurrency', () => {
  it('accepts checkable waitsFor/priority, rejects prose-only stops, validates concurrency', async () => {
    // @ts-expect-error plain .mjs module
    const m: any = await import('../scripts/state-lib.mjs');
    const ok = m.applyPatch(base(), 'R1', { waitsFor: ['capacity:lanes', 'after:2026-12-19T04:00Z'], priority: 3, state: 'capacity' }, NOW).cur.entries.R1;
    expect(ok.waitsFor).toHaveLength(2); expect(ok.priority).toBe(3);
    expect(() => m.applyPatch(base(), 'R1', { waitsFor: ['someday'] }, NOW)).toThrow(/waitsFor/);
    expect(() => m.applyPatch(base(), 'R1', { stoppedBecause: 'not now' }, NOW)).toThrow(/prose only/);
    expect(m.applyPatch(base(), 'R1', { stoppedBecause: 'Nathan OR-57 freeze' }, NOW).cur.entries.R1.stoppedBecause).toBeTruthy();
    expect(m.validateConcurrency({ limit: 3 })).not.toEqual([]);
    expect(m.validateConcurrency({ limit: 3, source: 'x' })).toEqual([]);
    expect(m.applyTop(base(), { limit: 3, source: 'x' }).cur.concurrency.limit).toBe(3);
  });
});
