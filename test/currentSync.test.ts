import { describe, expect, it } from 'vitest';
// @ts-expect-error plain .mjs module
import { reviewVerdict, lifecycle, freshnessFlag, usableBranches, validationOutstanding, isDuplicateRequeue, bindQueueEntries, queueNamesIn } from '../scripts/current-sync-lib.mjs';

const H = 3.6e6, NOW = Date.parse('2026-12-04T12:00:00Z'), ago = (h: number) => new Date(NOW - h * H).toISOString();
const ok = { github: 'ok' };
const marker = (o: any = {}) => ({ report: 'research/x.md', revision: 'rev1', implementation: 'abcd1234ef', ...o });
const comment = (o: any = {}) => ({ id: 1, created: ago(1), issue: 3, app: 'chatgpt-codex-connector', author: 'nathangoughreed-star', markers: [marker()], ...o });
const ctx = (o: any = {}) => ({ report: 'research/x.md', currentBlob: 'B', currentRevisionBlob: (r: string) => (r === 'rev1' || r === 'rev2' ? 'B' : 'OLD'), implShas: [], sources: ok, ...o });

describe('review completion', () => {
  it('complete: right PR, trusted app, same report content, matching implementation', () => {
    expect(reviewVerdict([comment()], ctx({ implShas: ['abcd1234'] })).status).toBe('complete');
  });
  it('arbitrary marker comments are not trusted (wrong app or wrong PR)', () => {
    expect(reviewVerdict([comment({ app: null })], ctx()).status).toBe('none');
    expect(reviewVerdict([comment({ app: 'some-other-app' })], ctx()).status).toBe('none');
    expect(reviewVerdict([comment({ issue: 2 })], ctx()).status).toBe('none');
  });
  it('outdated review: it reviewed an earlier report revision', () => {
    const v = reviewVerdict([comment({ markers: [marker({ revision: 'old' })] })], ctx());
    expect(v.status).toBe('outdated');
  });
  it('outdated review: implementation SHA differs', () => {
    expect(reviewVerdict([comment()], ctx({ implShas: ['99999999'] })).status).toBe('outdated');
  });
  it('same report content at a different commit still matches (identical blob)', () => {
    expect(reviewVerdict([comment({ markers: [marker({ revision: 'rev2' })] })], ctx()).status).toBe('complete');
  });
  it('unavailable GitHub is UNKNOWN, never confirmed absence', () => {
    expect(reviewVerdict([], ctx({ sources: { github: 'failed' } })).status).toBe('unknown');
    expect(reviewVerdict([], ctx()).status).toBe('none');
  });
});

describe('lifecycle on a git-proven advance', () => {
  it('landed system step finishes only when nothing is left to validate', () => {
    const r = lifecycle('R1', { next: 'system', state: 'dependency', action: 'merge train', note: '' }, 'live');
    expect(r.patch).toMatchObject({ state: 'finished', next: 'none' });
  });
  it('deployment does NOT mark finished while dogfooding/validation is outstanding', () => {
    const e = { next: 'system', state: 'dependency', action: 'merge train; then dogfooded under R296', note: '' };
    const r = lifecycle('R299', e, 'live', { dogfoodIds: ['R299'] });
    expect(r.patch.state).toBeUndefined();
    expect(r.flag).toMatch(/validation\/dogfooding is outstanding/);
    expect(validationOutstanding('R2', { action: 'validate production build' })).toBe(true);
  });
  it('merged (not live) waits on deploy instead of finishing', () => {
    const r = lifecycle('R1', { next: 'system', state: 'dependency' }, 'merged');
    expect(r.patch).toMatchObject({ state: 'dependency', blocker: 'awaiting deploy to live' });
  });
  it('a human next actor is left alone', () => {
    expect(lifecycle('R1', { next: 'nathan', state: 'nathan-decision' }, 'live').patch).toEqual({});
  });
});

describe('freshness of reported state', () => {
  it('an old reported-active record asks for observed activity and never says stalled', () => {
    const f = freshnessFlag('R300', 'executing', ago(3), NOW, 'entry');
    expect(f.kind).toBe('age-note');
    expect(f.text).toMatch(/check observed activity/);
    expect(f.text).not.toMatch(/(is|appears|looks) stalled/i);
  });
  it('a recent record, a finished state and a background job inside the limit raise nothing', () => {
    expect(freshnessFlag('R1', 'executing', ago(1), NOW)).toBeNull();
    expect(freshnessFlag('R1', 'finished', ago(99), NOW)).toBeNull();
    expect(freshnessFlag('R1', 'background', ago(1.5), NOW)).toBeNull();
  });
  it('an undated active record is flagged as undated, not as old', () => {
    expect(freshnessFlag('lane X', 'background-job', null, NOW, 'lane').text).toMatch(/undated/);
  });
  it('dependency has the longer limit', () => {
    expect(freshnessFlag('R1', 'dependency', ago(5), NOW)).toBeNull();
    expect(freshnessFlag('R1', 'dependency', ago(13), NOW)).not.toBeNull();
  });
});

describe('queue references', () => {
  it('superseded failed entries and duplicate re-queues are excluded from lifecycle calculations', () => {
    const used = usableBranches(['app-aaaaaaaa', 'app-bbbbbbbb', 'app-cccccccc'], {
      failedNames: ['app-aaaaaaaa'], supersededFailed: (n: string) => n === 'app-aaaaaaaa', readyContainedInOther: (n: string) => n === 'app-bbbbbbbb' });
    expect(used).toEqual(['app-cccccccc']);
  });
  it('a failed entry that is not superseded stays in the calculation', () => {
    expect(usableBranches(['app-aaaaaaaa'], { failedNames: ['app-aaaaaaaa'], supersededFailed: () => false, readyContainedInOther: () => false })).toEqual(['app-aaaaaaaa']);
  });
});

// @ts-expect-error plain .mjs module
import { exactReviewMatch } from '../scripts/current-sync-lib.mjs';
describe('dependency watcher: exact review match', () => {
  const want = { report: 'research/x.md', revision: 'abcdef12', implementation: '12345678' };
  const c = (o: any = {}) => ({ id: 9, created: ago(1), issue: 3, app: 'chatgpt-codex-connector', author: 'nathangoughreed-star', markers: [{ report: 'research/x.md', revision: 'abcdef1234567', implementation: '1234567890abc' }], ...o });
  it('matches only the exact report, revision prefix and implementation prefix on PR#3 from the trusted app', () => {
    expect(exactReviewMatch([c()], want)).toMatchObject({ id: 9 });
    expect(exactReviewMatch([c({ markers: [{ report: 'research/x.md', revision: 'abcdef1234567', implementation: '99999999' }] })], want)).toBeNull();
    expect(exactReviewMatch([c({ markers: [{ report: 'research/x.md', revision: 'ffffffff', implementation: '1234567890abc' }] })], want)).toBeNull();
    expect(exactReviewMatch([c({ markers: [{ report: 'research/y.md', revision: 'abcdef1234567', implementation: '1234567890abc' }] })], want)).toBeNull();
    expect(exactReviewMatch([c({ issue: 2 })], want)).toBeNull();
    expect(exactReviewMatch([c({ app: null })], want)).toBeNull();
  });
});

describe('R299 regression: failed entry then successful retry', () => {
  it('a landed commit contained by another ready/ branch is not a duplicate re-queue', () => {
    expect(isDuplicateRequeue('acd16573', { onMain: true, containedInOtherReady: true })).toBe(false);
  });
  it('an unlanded commit contained by a newer ready/ entry is a duplicate', () => {
    expect(isDuplicateRequeue('d9d55470', { onMain: false, containedInOtherReady: true })).toBe(true);
  });
  it('failed first entry superseded + landed retry leaves the retry usable', () => {
    const used = usableBranches(['app-b0d72971', 'app-acd16573'], { failedNames: ['app-b0d72971'], supersededFailed: (n: string) => n === 'app-b0d72971', readyContainedInOther: (n: string) => isDuplicateRequeue(n, { onMain: true, containedInOtherReady: true }) });
    expect(used).toEqual(['app-acd16573']);
  });
});

// ---- SWP audit 2026-12-17: F1 queue suffix, F3 honest fetch status ----
// @ts-expect-error plain .mjs module
import { suffixSha, fetchStatus } from '../scripts/current-sync-lib.mjs';
describe('queue entry suffix (F1)', () => {
  it('reads the real queue names that carry nine digits', () => {
    for (const [name, sha] of [['r267-stage0-67948bb1d', '67948bb1d'], ['r318-correct-706dc05bf', '706dc05bf'], ['youthful-mclaren-b5d5bd-4d9d2a7ac', '4d9d2a7ac'], ['priceless-swanson-f3ca13-3aa6dbf50', '3aa6dbf50'], ['gifted-bose-e38dd8-159b4d264', '159b4d264'], ['po1-gov20-f828fe9b0', 'f828fe9b0']]) expect(suffixSha(name)).toBe(sha);
  });
  it('reads 7, 8, 9 and 40 digit abbreviations', () => {
    expect(suffixSha('a-1234567')).toBe('1234567'); expect(suffixSha('a-12345678')).toBe('12345678'); expect(suffixSha('a-123456789')).toBe('123456789');
    expect(suffixSha('a-' + 'f'.repeat(40))).toBe('f'.repeat(40));
  });
  it('refuses a tail that is not a hash: too short, too long, not hex, no dash', () => {
    for (const n of ['a-123456', 'a-' + 'f'.repeat(41), 'a-12345g78', 'plain', 'a-', '', null, undefined]) expect(suffixSha(n as any)).toBeNull();
  });
});
describe('source freshness (F3)', () => {
  it('a failed fetch with an old ref is cached, never ok', () => {
    expect(fetchStatus({ fetched: false, haveRef: true })).toBe('cached');
    expect(fetchStatus({ fetched: true, haveRef: true })).toBe('ok');
    expect(fetchStatus({ fetched: false, haveRef: false })).toBe('failed');
    expect(fetchStatus({ fetched: true, haveRef: false })).toBe('failed');
  });
});

describe('queue entry binding (review 2026-12-17, F1)', () => {
  const C1 = 'a'.repeat(40), C2 = 'b'.repeat(40), M = 'c'.repeat(40);
  const io = (o: any = {}) => ({
    canon: (s: string) => ({ aaaaaaaaa: C1, bbbbbbbbb: C2 }[s] ?? null),
    tipOf: () => null, mergeOf: () => null, isAnc: (a: string, b: string) => a === b, ...o,
  });
  it('binds an entry whose own ref tip is the named commit', () => {
    const r = bindQueueEntries(['x-aaaaaaaaa'], io({ tipOf: () => C1 }));
    expect(r.shas).toEqual([C1]); expect(r.unverified).toEqual([]);
  });
  it('binds a disappeared entry through main\'s own merge record of exactly that name', () => {
    const r = bindQueueEntries(['x-aaaaaaaaa'], io({ mergeOf: () => M, isAnc: (a: string, b: string) => a === C1 && b === M }));
    expect(r.shas).toEqual([C1]);
  });
  it('a fabricated name with an unrelated commit suffix binds to nothing', () => {
    const r = bindQueueEntries(['not-a-real-entry-aaaaaaaaa'], io());
    expect(r.shas).toEqual([]); expect(r.unverified[0].why).toMatch(/no queue ref and no merge record/);
  });
  it('one unverified required entry stops the whole set from asserting a landing', () => {
    const r = bindQueueEntries(['x-aaaaaaaaa', 'unknown-bbbbbbbbb'], io({ tipOf: (n: string) => (n === 'x-aaaaaaaaa' ? C1 : null) }));
    expect(r.shas).toEqual([]); expect(r.unverified.map((u: { name: string }) => u.name)).toEqual(['unknown-bbbbbbbbb']);
  });
  it('an ambiguous or unknown prefix is unverified', () => {
    expect(bindQueueEntries(['x-ccccccccc'], io()).unverified[0].why).toMatch(/unambiguous/);
  });
  it('an entry on record that does not contain the named commit is unverified', () => {
    const r = bindQueueEntries(['x-aaaaaaaaa'], io({ tipOf: () => C2 }));
    expect(r.unverified[0].why).toMatch(/does not contain/);
  });
  it('queueNamesIn ends a name at the token end, not at a dot', () => {
    expect(queueNamesIn('see ready/abc-123456789. Then failed/def-abcdef012.more and ready/abc-123456789')).toEqual(['abc-123456789', 'def-abcdef012.more']);
  });
});
