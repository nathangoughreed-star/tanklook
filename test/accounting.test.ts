// @ts-nocheck
// R391 commitment accounting: account() and projectAccounting() in scripts/ledger-lib.mjs, the one validator, the evidence gatherer.
// Node-only, no git: the replay reads test/fixtures/accounting-replay.json (extracted at 63fdee957 by research/audits/data/accounting-fixture.mjs).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { account, projectAccounting, validateEntry, parseCurrent, parseRequests, idConflicts, observeSessions, deferralCheck, GROUPS } from '../scripts/ledger-lib.mjs';
import { validateEntry as saveValidate, validateCurrent, applyPatch } from '../scripts/state-lib.mjs';
import { gatherAccounting, runAccounting } from '../scripts/accounting-evidence.mjs';

const NOW = '2026-12-16T12:00:00Z', REC = 'research/audits/request-audit-2026-12-15.md';
const hoursAgo = (h: number, now = NOW) => new Date(Date.parse(now) - h * 3.6e6).toISOString();
const E = (o: any = {}) => ({ stage: 'approved', next: 'claude', action: 'do it', state: 'capacity', blocker: 'priority 2 of 6 in the owed-work order: waits for a free lane', verified: hoursAgo(5), evidence: [REC], ...o });
const row = (o: any = {}) => ({ id: 'R1', key: 'R1', section: 'open', shape: 'open8', asked: '12-10', ask: 'something', liveCol: '', merged: '', next: '', evidenceText: '', ...o });
const run = (ev: any, c: any = { id: 'R1' }) => account(c, { now: NOW, ...ev });
const commit = (o: any = {}) => ({ sha: 'abcdef1234567', at: hoursAgo(5), subject: 'R1 thing', work: true, onMain: true, ...o });
const failedRef = (o: any = {}) => ({ ref: 'failed/x-aaaaaaaa', sha: 'f'.repeat(9), at: hoursAgo(100), subject: 'R1 thing', content: 'not-on-main', titleOnMain: false, ...o });

describe('one validator for saving and reading', () => {
  const r277 = { next: 'none', state: 'superseded', stage: 'superseded', action: '', note: 'covered by R326', verified: '2026-12-15T21:03:51Z', evidence: [REC] };
  it('"superseded" is valid for both (R277)', () => {
    expect(validateEntry(r277)).toEqual([]); expect(saveValidate('R277', r277)).toEqual([]); expect(validateCurrent({ entries: { R277: r277 } })).toEqual([]);
  });
  it('saving delegates to the reading validator and refuses an entry the reader could not read', () => {
    const bad = { stage: 'proposed', next: 'nathan', action: 'ask', state: 'nathan-decision' };
    expect(validateEntry(bad).join()).toMatch(/decision = blocking\|optional/); expect(saveValidate('R9', bad)).toEqual(validateEntry(bad).map(p => 'R9: ' + p));
    expect(() => applyPatch({ entries: { R9: E({ state: 'executing' }) } }, 'R9', { next: 'nathan', state: 'nathan-decision' }, NOW)).toThrow(/resulting record invalid/);
  });
  it('old vocabulary stays readable (background-job, dependency-blocked)', () => {
    expect(validateEntry(E({ state: 'background-job' }))).toEqual([]); expect(validateEntry(E({ state: 'dependency-blocked', blocker: 'x' }))).toEqual([]);
  });
  it('a non-object entry is a problem, not an exception; parseCurrent keeps its id visible', () => {
    expect(validateEntry(null)[0]).toMatch(/not an object/);
    const p = parseCurrent({ entries: { R1: E(), R2: 'oops', lower: {} } });
    expect(Object.keys(p.entries)).toEqual(['R1']); expect(p.unreadable.map((u: any) => u.id).sort()).toEqual(['R2', 'lower']);
  });
});

describe('unreadable entries and unanswered questions', () => {
  it('an unreadable entry stays visible with its id and the problem; other evidence still counts', () => {
    const it1 = run({ row: row(), entry: { state: 'bogus' }, commits: [commit()] });
    expect(it1.group).toBe('check'); expect(it1.reason).toMatch(/R1 is unreadable|status entry R1 is unreadable/); expect(it1.disposition).toBe('active');
  });
  it('one bad row never hides the others', () => {
    const g = gatherAccounting({ read: p => p.endsWith('requests.md') ? '| R1 | 12-10 | a | c | | | | |\n| R2 | 12-10 | b | c | | | | |\n' : p.endsWith('current.json') ? JSON.stringify({ entries: { R1: 'garbage', R2: E() } }) : null, git: () => null, now: NOW });
    const a = runAccounting(g);
    expect(a.items.map((i: any) => i.id).sort()).toEqual(['R1', 'R2']); expect(a.items.find((i: any) => i.id === 'R2').disposition).toBe('deferred');
  });
  it('an unanswered question shows; an answered one (entry finished) is not asked again; an invalid entry does not hide an open one', () => {
    const q = run({ row: row(), entry: E({ state: 'nathan-decision', next: 'nathan', decision: 'optional', question: 'Which one?', blocker: null }) });
    expect([q.disposition, q.reason]).toEqual(['waiting', expect.stringMatching(/Which one\?/)]);
    const done = run({ row: row(), entry: E({ state: 'finished', next: 'none', action: '' }) });
    expect(done.disposition).toBe('completed'); expect(done.reason).not.toMatch(/question/);
    const broken = run({ row: row(), entry: { state: 'nathan-decision' }, openQuestion: true });
    expect([broken.disposition, broken.group]).toEqual(['waiting', 'check']);
  });
});

describe('no entry, any section (R386)', () => {
  it('a request logged since 12-15 with no entry needs a check, whichever section its row is in', () => {
    for (const section of ['open', 'closed', 'top']) {
      const i = run({ row: row({ id: 'R386', key: 'R386', section, asked: '12-15' }) }, { id: 'R386' });
      expect([i.disposition, i.group, i.evidence]).toEqual(['unaccounted', 'check', 'none']);
    }
    const misfiled = run({ row: row({ id: 'R386', section: 'closed', shape: 'closed4', asked: '', ask: '12-15', liveCol: 'live build Lock controls move...' }) }, { id: 'R386' });
    expect(misfiled.group).toBe('check');
  });
  it('an old row with nothing is only in the quiet count; a new request can never age into it', () => {
    expect(run({ row: row({ asked: '11-20' }) }).group).toBe('no-evidence');
    expect(run({ row: row({ asked: '12-15' }), now: '2026-12-30T00:00:00Z' }).group).toBe('check');
  });
  it('an unreadable date is unknown, not new', () => { expect(run({ row: row({ asked: '' }) }).group).toBe('no-evidence'); });
});

describe('delivery evidence', () => {
  it('a failed branch whose title is on main is a check, never a landing (content proven only by a match)', () => {
    const i = run({ row: row(), entry: E({ state: 'finished', next: 'none', action: '' }), failed: [failedRef({ titleOnMain: true })] });
    expect([i.disposition, i.group, i.evidence]).toEqual(['unaccounted', 'check', 'conflicting']); expect(i.reason).toMatch(/not a landing/);
    expect(run({ row: row(), entry: E({ state: 'finished', next: 'none', action: '' }), failed: [] }).disposition).toBe('completed'); // content on main: git cherry emits nothing
  });
  it('unrelated work under the same id, or newer commits that do not contain the branch, do not clear it', () => {
    const i = run({ row: row(), entry: E({ state: 'executing', blocker: null, verified: hoursAgo(300) }), failed: [failedRef()], commits: [commit({ at: hoursAgo(80) })] });
    expect(i.group).toBe('check'); expect(i.reason).toMatch(/built work not on main.*1 newer commit/);
  });
  it('partial delivery: landed pieces plus an entry that still owes the rest never read as completed', () => {
    const i = run({ row: row(), entry: E(), commits: [commit({ at: hoursAgo(400) })] });
    expect(i.disposition).not.toBe('completed'); expect(i.disposition).toBe('deferred');
  });
  it('a queued entry containing the branch continues by itself; superseded needs a named successor or his words', () => {
    expect(run({ row: row(), entry: E({ state: 'executing', blocker: null }), failed: [failedRef({ content: 'in-ready' })] }).reason).toMatch(/continues by itself/);
    const s = run({ row: row(), entry: { ...E({ state: 'superseded', stage: 'superseded', next: 'none', action: '' }), note: 'covered by R326' }, failed: [failedRef()] });
    expect([s.disposition, s.group]).toEqual(['superseded', null]);
    expect(run({ row: row(), entry: E({ state: 'abandoned', stage: 'abandoned', next: 'none', action: '', note: '' }) }).group).toBe('check');
  });
  it('git contradictions and a closure with no evidence are checks', () => {
    expect(run({ row: row(), entry: E({ state: 'finished', next: 'none', action: '' }), discrepancies: ['current.json says live; sha is not live'] }).group).toBe('check');
    expect(run({ row: row(), entry: E({ state: 'finished', next: 'none', action: '', evidence: [] }) }).group).toBe('check');
  });
});

describe('failed commits without code, open questions, and what counts as a coordinator check', () => {
  it('a failed commit with no code is "records not on main", never "built work"', () => {
    const i = run({ row: row(), entry: E({ state: 'executing', blocker: null, verified: hoursAgo(300) }), failed: [failedRef({ work: false })] });
    expect(i.group).toBe('check'); expect(i.reason).toMatch(/records not on main/); expect(i.reason).not.toMatch(/built work/);
    expect(run({ row: row(), entry: E({ state: 'executing', blocker: null, verified: hoursAgo(300) }), failed: [failedRef({ work: true })] }).reason).toMatch(/built work not on main/);
    expect(run({ row: row(), entry: E({ blocker: 'capacity' }), failed: [failedRef({ work: false })] }).group).not.toBe('neglected'); // a records merge never confirms neglect
  });
  it('a valid nathan-decision stays "waiting" with its question even when a failed branch makes the group "check"', () => {
    const q = E({ state: 'nathan-decision', next: 'nathan', decision: 'blocking', question: 'Ship the default?', blocker: null });
    for (const failed of [[failedRef({ work: false })], [failedRef()], [failedRef({ titleOnMain: true })]]) { const i = run({ row: row(), entry: q, failed }); expect([i.disposition, i.group]).toEqual(['waiting', 'check']); expect(i.reason).toMatch(/Ship the default\?/); }
  });
  it('only a request audit counts as the coordinator check: a review file under research/audits does not', () => {
    const bad = E({ blocker: 'capacity', evidence: ['research/audits/R391-plan-2-review-2026-12-15.md'] });
    expect(run({ row: row(), entry: bad }).group).toBe('check');
    expect(run({ row: row(), entry: { ...bad, evidence: ['research/audits/request-audit-2026-12-15.md'] } }).group).toBe('neglected');
    expect(run({ row: row(), entry: { ...bad, evidence: ['research/audits/other/request-audit-x.md'] } }).group).toBe('check');
  });
});

describe('queued entries: only queued CODE counts, and never over an open question or a valid deferral', () => {
  const q = E({ state: 'nathan-decision', next: 'nathan', decision: 'blocking', question: 'Which one?', blocker: null });
  it('an open question plus a queued records commit stays waiting with its question', () => {
    const i = run({ row: row(), entry: q, failed: [failedRef({ content: 'in-ready', work: false })] });
    expect([i.disposition, i.group]).toEqual(['waiting', null]); expect(i.reason).toMatch(/Which one\?/); expect(i.reason).not.toMatch(/continues by itself|queued/);
  });
  it('a deferral plus a queued records commit stays deferred', () => {
    expect(run({ row: row(), entry: E(), failed: [failedRef({ content: 'in-ready', work: false })] }).disposition).toBe('deferred');
  });
  it('an open question plus queued CODE stays waiting and names the queued code', () => {
    const i = run({ row: row(), entry: q, failed: [failedRef({ content: 'in-ready', work: true, ref: 'failed/code-1' })] });
    expect(i.disposition).toBe('waiting'); expect(i.reason).toMatch(/Which one\?/); expect(i.reason).toMatch(/queued code failed\/code-1/);
  });
  it('queued code with no question and no deferral continues by itself; a queued records commit alone does not', () => {
    const e = E({ state: 'executing', blocker: null, verified: hoursAgo(300) });
    expect(run({ row: row(), entry: e, failed: [failedRef({ content: 'in-ready' })] }).reason).toMatch(/continues by itself/);
    expect(run({ row: row(), entry: e, failed: [failedRef({ content: 'in-ready', work: false })] }).group).toBe('check');
  });
  it('a git helper that cannot take stdin falls back to git cherry instead of guessing "not landed"', () => {
    const git = (a: string[]) => {
      if (a[0] === 'rev-parse') return 'a'.repeat(40); if (a[0] === 'for-each-ref') return a.join(' ').includes('failed') ? 'origin/failed/x ' + 'c'.repeat(40) : '';
      if (a[0] === 'log' && a.some(x => x.startsWith('^'))) return '@@' + 'c'.repeat(40) + '||2026-12-01T00:00:00Z|R5 thing\nsrc/a.ts\n';
      if (a[0] === 'log' && a.includes('--no-merges')) return '@@' + 'd'.repeat(40) + '\nsrc/a.ts\n';
      if (a[0] === 'cherry') return '- ' + 'c'.repeat(40) + ' R5 thing'; return '';
    };
    const g = gatherAccounting({ read: p => p.endsWith('requests.md') ? '| R5 | 12-10 | a | c | | | | |\n' : p.endsWith('current.json') ? '{"entries":{}}' : null, git, now: NOW });
    expect(g.commitments[0].evidence.failed).toBeUndefined();
  });
});

describe('live may be unreadable: the answer must not flip with the network', () => {
  const fin = E({ state: 'finished', stage: 'live', next: 'none', action: '', evidence: [] });
  it('a completion that rests on live says so, is "reported", and keeps the same disposition and group', () => {
    const on = run({ row: row({ liveCol: 'live build 5790' }), entry: fin, shas: [{ sha: 'a', onMain: true, onLive: true }] });
    const off = run({ row: row({ liveCol: 'live build 5790' }), entry: fin, shas: [{ sha: 'a', onMain: true, onLive: null }], liveUnknown: true });
    expect([off.disposition, off.group]).toEqual([on.disposition, on.group]); expect(on.evidence).toBe('observed'); expect(off.evidence).toBe('reported'); expect(off.reason).toMatch(/deployed version could not be read/);
  });
  it('a real contradiction is a check in both modes', () => {
    const d = ['current.json says live; none of the shas in the ledger row is on main'];
    for (const liveUnknown of [false, true]) { const i = run({ row: row(), entry: fin, discrepancies: d, liveUnknown }); expect([i.disposition, i.group]).toEqual(['unaccounted', 'check']); }
  });
  // a mock git whose commits are a rewritten branch sha (R9's row names it) and its copy on main; `twinPatch` decides whether the patches match
  const FULL = 'abcdef12' + '0'.repeat(32), TWIN = 'bbbbbbbb' + '1'.repeat(32), HEAD = 'cccccccc' + '2'.repeat(32), UP = 'dddddddd' + '3'.repeat(32), LIVE = 'eeeeeeee' + '4'.repeat(32);
  const md = '| R9 | 12-01 | an ask | c | feature abcdef12 | - | - | - |\n', cj = JSON.stringify({ entries: { R9: { ...fin, evidence: ['abcdef12 landed'] } } });
  const mock = (twinPatch: boolean, files = { 'research/requests.md': md, 'research/chatgpt/current.json': cj }) => (a: string[], input?: string) => {
    const j = a.join(' ');
    if (a[0] === 'rev-parse') return a[1] === 'HEAD' ? HEAD : UP;
    if (a[0] === 'show') return (files as any)[a[1].split(':')[1]] ?? null;
    if (a[0] === 'rev-list') return a[1] === UP || a[1] === 'origin/main' ? UP : j.includes(LIVE) ? [LIVE, TWIN, UP].join('\n') : '';
    if (a[0] === 'cat-file') return a.includes('--batch-check') ? FULL + ' commit 100' : 'commit';
    if (a[0] === 'log' && a.includes('--no-walk=unsorted')) return `@@${FULL}|2026-12-01T00:00:00Z\nsrc/a.ts`;
    if (a[0] === 'log' && a.includes('--no-merges')) return `@@${TWIN}\nsrc/a.ts`;
    if (a[0] === 'diff-tree') return 'patches';
    if (a[0] === 'patch-id') return twinPatch ? `P1 ${FULL}\nP1 ${TWIN}` : `P1 ${FULL}\nP2 ${TWIN}`;
    return '';
  };
  const gatherWith = (twinPatch: boolean, live: any) => runAccounting(gatherAccounting({ read: p => ({ 'research/requests.md': md, 'research/chatgpt/current.json': cj } as any)[p] ?? null, git: mock(twinPatch), now: NOW, live })).items[0];
  it('a rewritten sha whose content is on main counts as landed, with the live build known or not (title alone is never used)', () => {
    const online = gatherWith(true, { sha: LIVE }), offline = gatherWith(true, null);
    expect([online.disposition, online.group]).toEqual(['completed', null]); expect([offline.disposition, offline.group]).toEqual(['completed', null]);
    expect(offline.evidence).toBe('reported');
  });
  it('a rewritten sha whose patch differs from every copy is a contradiction in both modes', () => {
    for (const live of [{ sha: LIVE }, null]) { const i = gatherWith(false, live); expect([i.disposition, i.group]).toEqual(['unaccounted', 'check']); expect(i.reason).toMatch(/none of the shas/); }
  });
  describe('the entry evidence names the commit that carried the work', () => {
    const EV = 'e1e1e1e1' + '5'.repeat(32), BUILD = 'f2035c71' + '6'.repeat(32);
    const run2 = (evidence: string[], live: any, subject = 'R9: the delivered work') => {
      const cj2 = JSON.stringify({ entries: { R9: { ...fin, evidence } } });
      const base = mock(false), g = (a: string[], input?: string) => a[0] === 'rev-list' && (a[1] === UP || a[1] === 'origin/main') ? [UP, EV, BUILD].join('\n') : a[0] === 'log' && a[1] === '-1' && a.includes('--format=%s') ? subject : base(a, input);
      return runAccounting(gatherAccounting({ read: p => ({ 'research/requests.md': md, 'research/chatgpt/current.json': cj2 } as any)[p] ?? null, git: g, now: NOW, live })).items[0];
    };
    const modes = [{ sha: LIVE }, null];
    it('an old row sha (patch not found) plus a newer evidence sha on main = completed, naming the sha that carried it; same offline', () => {
      const [a, b] = modes.map(l => run2(['e1e1e1e1 on origin/main and in live build f2035c71'], l));
      for (const i of [a, b]) { expect([i.disposition, i.group]).toEqual(['completed', null]); expect(i.reason).toMatch(/e1e1e1e1 from the entry's evidence/); }
    });
    it('an evidence sha on main whose subject names another id, or none, closes nothing: still a check, in both modes', () => {
      for (const l of modes) for (const subj of ['R90: something else', 'tidy up']) { const i = run2(['e1e1e1e1 on origin/main and in live build f2035c71'], l, subj); expect([i.disposition, i.group]).toEqual(['unaccounted', 'check']); }
    });
    it('only a build sha in the evidence proves nothing: still a check, in both modes', () => {
      for (const l of modes) { const i = run2(['in live build f2035c71'], l); expect([i.disposition, i.group]).toEqual(['unaccounted', 'check']); }
    });
    it('an evidence sha that is not on main = check, in both modes', () => {
      for (const l of modes) { const i = run2(['a2a2a2a2 landed, live build f2035c71'], l); expect([i.disposition, i.group]).toEqual(['unaccounted', 'check']); }
    });
  });
  it('sourceRevision is the checkout HEAD, upstreamRevision is origin/main, and a file that differs from HEAD is named', () => {
    const g = gatherAccounting({ read: p => ({ 'research/requests.md': md + '| R10 | 12-02 | uncommitted | c | | | | |\n', 'research/chatgpt/current.json': cj } as any)[p] ?? null, git: mock(true), now: NOW });
    expect(g.meta.sourceRevision).toBe(HEAD); expect(g.meta.upstreamRevision).toBe(UP);
    const w = g.meta.readErrors.filter((e: any) => e.source === 'working-tree'); expect(w).toHaveLength(1); expect(w[0].problem).toMatch(/research\/requests\.md differs from HEAD/);
    const clean = gatherAccounting({ read: p => ({ 'research/requests.md': md, 'research/chatgpt/current.json': cj } as any)[p] ?? null, git: mock(true), now: NOW });
    expect(clean.meta.readErrors.filter((e: any) => e.source === 'working-tree')).toEqual([]);
    expect(runAccounting(g).upstreamRevision).toBe(UP);
  });
});

describe('not neglected: completion, cancellation, deferral, linked work, continuation', () => {
  it('real completion with evidence', () => { expect(run({ row: row(), entry: E({ state: 'finished', stage: 'live', next: 'none', action: '', evidence: ['abc1234 on origin/main and live'] }) }).disposition).toBe('completed'); });
  it('a valid deferral (reason, place, re-confirmed) is listed as waiting its turn; the 14 day limit and a generic reason send it to check', () => {
    expect(run({ row: row(), entry: E() }).group).toBe('deferred');
    expect(run({ row: row(), entry: E({ verified: hoursAgo(15 * 24) }) }).group).toBe('check');
    expect(run({ row: row(), entry: E({ blocker: 'capacity' }) }).group).not.toBe('deferred');
    expect(deferralCheck(E({ blocker: 'waits for a free lane' }), Date.parse(NOW)).valid).toBe(false); // a reason but no place in the order
    expect(deferralCheck(E({ blocker: 'waits for a free lane', tier: 1 }), Date.parse(NOW)).valid).toBe(true);
  });
  it('confirmed neglected needs: owed, no valid deferral, and a coordinator check recorded in the entry; unreadable git removes the confirmation', () => {
    const bad = E({ blocker: 'capacity' });
    expect(run({ row: row(), entry: bad }).group).toBe('neglected');
    expect(run({ row: row(), entry: { ...bad, evidence: ['research/design/x.md'] } }).group).toBe('check');
    expect(run({ row: row(), entry: bad, readErrors: [{ source: 'git', problem: 'x' }] }).group).toBe('check');
    expect(run({ row: row(), entry: E({ state: 'ready', blocker: null }) }).group).toBe('neglected');
    expect(run({ row: row(), entry: E({ stage: 'proposed', blocker: 'capacity' }) }).group).not.toBe('neglected'); // a proposal is never neglected
    expect(run({ row: row(), entry: E({ state: 'backlog', stage: 'proposed', next: 'none', action: '', blocker: null }) }).disposition).toBe('not-authorized');
  });
  it('linked work with no commit yet counts; a standing objective is never neglected (R312)', () => {
    const sess = { observedAt: NOW, linked: [{ id: 's1', basis: 'session', runtime: 'working', lastActivityAt: hoursAgo(0.1) }] };
    expect(run({ row: row(), entry: E({ blocker: 'capacity' }), sessions: sess }).disposition).toBe('active');
    const st = run({ row: row(), entry: E({ blocker: 'capacity', objective: 'OBJ-x' }), standing: { id: 'OBJ-x', state: 'active' } });
    expect([st.disposition, st.group]).toEqual(['active', null]); expect(st.reason).toMatch(/never "neglected"/);
    expect(run({ row: row(), entry: E({ blocker: 'capacity', objective: 'OBJ-x' }), standing: { id: 'OBJ-x', state: 'closed' } }).group).toBe('neglected');
  });
  it('a background job, a watcher and recent code progress are not neglected; recent progress is not called observed activity', () => {
    expect(run({ row: row(), entry: E({ state: 'background', blocker: null }) }).reason).toMatch(/continues by itself/);
    expect(run({ row: row(), entry: E({ state: 'background', blocker: null }), watchers: [] }).group).toBe('check'); // observed: nothing running
    const p = run({ row: row(), entry: E({ blocker: 'capacity' }), commits: [commit()] });
    expect([p.disposition, p.group]).toEqual(['active', null]); expect(p.reason).toMatch(/progress, not proof/);
    expect(run({ row: row(), entry: E({ blocker: 'capacity' }), commits: [commit({ at: hoursAgo(60) })] }).group).toBe('neglected'); // 48 h is a setting
    expect(run({ row: row(), entry: E({ blocker: 'capacity' }), commits: [commit({ work: false })] }).group).toBe('neglected'); // a records-only commit is not work
  });
  it('waiting needs a named dependency and a next check; a stale one is a check', () => {
    const d = E({ state: 'dependency', blocker: 'R319 first', action: 'PR1 after B-17' });
    expect(run({ row: row(), entry: d }).disposition).toBe('waiting');
    expect(run({ row: row(), entry: { ...d, blocker: '' } }).group).toBe('check');
    expect(run({ row: row(), entry: { ...d, verified: hoursAgo(20 * 24) } }).group).toBe('check');
  });
});

describe('sessions: absent, empty, busy lane', () => {
  const entry = E({ state: 'executing', blocker: null, verified: hoursAgo(30) });
  const lane = (runtime: string) => ({ observedAt: NOW, linked: [{ id: 's', title: 'KT1', basis: 'lane', lane: 'KT1', runtime, lastActivityAt: hoursAgo(0.2) }] });
  it('absent = cannot observe, never "not active"', () => {
    const i = run({ row: row(), entry }); expect([i.disposition, i.evidence]).toEqual(['active', 'reported']); expect(i.reason).toMatch(/cannot be observed/);
    expect(observeSessions(undefined, null).seen).toBe(false);
  });
  it('linked: [] = readable and none linked: a long-idle reported executing becomes a check', () => {
    expect(run({ row: row(), entry, sessions: { observedAt: NOW, linked: [] } }).group).toBe('check');
  });
  it('a busy lane that carries only this commitment is activity; one that carries several is not proof', () => {
    const one = run({ row: row(), entry, sessions: lane('working'), laneShare: { lane: 'KT1', count: 1 } }, { id: 'R1', lane: 'KT1' });
    expect([one.disposition, one.evidence, one.group]).toEqual(['active', 'observed', null]); expect(one.reason).toMatch(/carries only this open commitment/);
    const many = run({ row: row(), entry, sessions: lane('working'), laneShare: { lane: 'KT1', count: 3 } }, { id: 'R1', lane: 'KT1' });
    expect(many.reason).toMatch(/3 open commitments.*not proof for this one/); expect(many.evidence).not.toBe('observed'); expect(many.group).toBe('check');
    const unknownShare = run({ row: row(), entry, sessions: lane('working') });
    expect(unknownShare.reason).toMatch(/unknown number/);
  });
  it('idle, stale or unknown is inactivity, never finished', () => {
    for (const r of ['idle', 'stale', 'unknown']) { const i = run({ row: row(), entry, sessions: lane(r), laneShare: { lane: 'KT1', count: 1 } }); expect(i.disposition).not.toBe('completed'); expect(i.group).toBe('check'); expect(i.reason).toMatch(/not a finding that the work is done or stuck/); }
  });
});

describe('ids used twice (R275): never attached by guess', () => {
  it('commits and failed branches naming a reused id are not attached to either record', () => {
    const base = { conflict: ['R275 appears in 2 rows of requests.md'], commits: [commit({ subject: 'R275 bubblers' })], failed: [failedRef({ subject: 'R275 bubblers' })] };
    const a = account({ id: 'R275', key: 'R275' }, { now: NOW, row: row({ id: 'R275', key: 'R275', asked: '12-02' }), entry: E({ state: 'executing', blocker: null }), ...base });
    const b = account({ id: 'R275', key: 'R275#2' }, { now: NOW, row: row({ id: 'R275', key: 'R275#2', asked: '12-02' }), entry: E({ state: 'executing', blocker: null }), ...base });
    for (const i of [a, b]) { expect(i.group).toBe('check'); expect(i.evidence).toBe('conflicting'); expect(i.reason).toMatch(/not attached to any record by guess/); expect(i.reason).not.toMatch(/built work not on main/); }
    expect(a.id).toBe('R275'); expect(b.id).toBe('R275#2');
  });
  it('idConflicts finds repeats and "was reused / renumbered" statements, but not "under R312" children', () => {
    const rows = [{ id: 'R275', ask: 'invertebrates' }, { id: 'R392', ask: 'Built by BU1 under R275, a number then reused for invertebrates' }, { id: 'R297', ask: '(renumbered 12-04 from a duplicate R275; SB2)' }, { id: 'R313', ask: 'item under R312' }, { id: 'R5', ask: 'a' }, { id: 'R5', ask: 'b' }];
    const c = idConflicts(rows); expect([...c.keys()].sort()).toEqual(['R275', 'R5']);
  });
  it('the gatherer emits one commitment per RECORD, so a duplicated id appears twice', () => {
    const md = '| R7 | 12-10 | first | c | | | | |\n| R7 | 12-11 | second | c | | | | |\n';
    const g = gatherAccounting({ read: p => p.endsWith('requests.md') ? md : p.endsWith('current.json') ? '{"entries":{}}' : null, git: () => null, now: NOW });
    expect(g.commitments.map((c: any) => c.commitment.key)).toEqual(['R7', 'R7#2']);
    expect(g.commitments.every((c: any) => c.evidence.conflict?.length)).toBe(true);
  });
});

describe('source problems', () => {
  it('a missing or unreadable source neither drops rows nor invents evidence', () => {
    const md = '| R1 | 12-10 | a | c | | | | |\n';
    const g = gatherAccounting({ read: p => p.endsWith('requests.md') ? md : null, git: () => null, now: NOW });
    const a = runAccounting(g);
    expect(a.items).toHaveLength(1); expect(a.items[0].group).toBe('no-evidence'); expect(a.readErrors.map((e: any) => e.source).sort()).toEqual(['current.json', 'git', 'live']);
    expect(a.items[0].disposition).toBe('unaccounted'); expect(a.items[0].evidence).toBe('none');
    const none = gatherAccounting({ read: () => null, git: () => null, now: NOW }); expect(runAccounting(none).items).toEqual([]);
  });
});

describe('projection and replay of the same evidence', () => {
  const g = gatherAccounting({
    read: p => p.endsWith('requests.md') ? '| R1 | 12-10 | a | KT1 | | | | |\n| R2 | 12-15 | b | KT1 | | | | |\n| R3 | 11-01 | c | | | | | |\n' : p.endsWith('current.json') ? JSON.stringify({ entries: { R1: E({ blocker: 'capacity' }), R2: E({ state: 'executing', blocker: null, verified: hoursAgo(1) }) }, objectives: [] }) : p.endsWith('lanes.json') ? '{"lanes":[{"id":"KT1"}]}' : null,
    git: a => a[0] === 'rev-parse' ? 'a'.repeat(40) : a[0] === 'cat-file' ? null : '', now: NOW, live: { sha: 'b'.repeat(40) },
  });
  it('projection has exactly the documented shape and counts equal the items', () => {
    const a = runAccounting(g);
    expect(Object.keys(a).sort()).toEqual(['commitments', 'counts', 'items', 'readErrors', 'sourceRevision', 'sourceTime', 'upstreamRevision']);
    expect(Object.keys(a.counts)).toEqual(GROUPS);
    for (const i of a.items) expect(Object.keys(i).sort()).toEqual(['disposition', 'evidence', 'group', 'id', 'reason', 'record', 'since']);
    for (const gr of GROUPS) expect(a.counts[gr]).toBe(a.items.filter((i: any) => i.group === gr).length);
    expect(a.counts).toEqual({ neglected: 1, check: 0, deferred: 0, 'no-evidence': 1 });
    expect(projectAccounting([], {}).counts).toEqual({ neglected: 0, check: 0, deferred: 0, 'no-evidence': 0 });
  });
  it('every record gets an item: items and commitments have the same length and ids; completed always has group null; unaccounted never has', () => {
    const a = runAccounting(g);
    expect(a.items.length).toBe(a.commitments.length); expect(a.items.map((i: any) => i.id)).toEqual(a.commitments.map((c: any) => c.commitment.key));
    for (const c of JSON.parse(readFileSync(new URL('./fixtures/accounting-replay.json', import.meta.url), 'utf8')).cases) { const i = account(c.commitment, c.evidence); if (i.disposition === 'completed') expect(i.group).toBe(null); if (i.disposition === 'unaccounted') expect(i.group).not.toBe(null); }
    const broken = run({ row: row(), entry: { state: 'bogus' }, discrepancies: [] }); expect(broken.group).not.toBe(null);
    const c2 = run({ row: row(), entry: { ...E({ state: 'finished', stage: 'live', next: 'none', action: '' }), evidence: ['x'], decision: 'optional' } });
    expect([c2.disposition, c2.group]).toEqual(['unaccounted', 'check']); // an entry with a problem can never show as completed
  });
  it('"superseded" can be hand-set through the same validator (R277)', () => {
    const cur = applyPatch({ entries: { R277: E({ state: 'finished', stage: 'closed', next: 'none', action: '' }) } }, 'R277', { state: 'superseded', stage: 'superseded', note: 'covered by R326' }, NOW).cur;
    expect(cur.entries.R277).toMatchObject({ state: 'superseded', stage: 'superseded' });
  });
  it('commitments are plain JSON: a round trip gives the same items; the lane share counts open commitments of the lane', () => {
    const a = runAccounting(g), back = JSON.parse(JSON.stringify(a.commitments));
    expect(back.map((c: any) => account(c.commitment, c.evidence))).toEqual(a.items);
    expect(a.commitments[0].commitment).toEqual({ id: 'R1', key: 'R1', lane: 'KT1' }); expect(a.commitments[0].evidence.laneShare).toEqual({ lane: 'KT1', count: 2 });
  });
  it('the same call with a later now ages from the evidence timestamps, never from stored values', () => {
    const c = JSON.parse(JSON.stringify(g.commitments));
    const at = (now: string) => c.map((x: any) => account(x.commitment, { ...x.evidence, now }));
    const later = at('2026-12-18T12:00:00Z'), r2 = later.find((i: any) => i.id === 'R2');
    expect(at(NOW).find((i: any) => i.id === 'R2').disposition).toBe('active');
    expect([r2.disposition, r2.group]).toEqual(['unaccounted', 'check']); expect(r2.reason).toMatch(/2 days ago|3 days ago/);
    expect(at('2026-12-31T00:00:00Z').find((i: any) => i.id === 'R1').group).toBe('neglected'); // R1 has capacity with no valid deferral either way
  });
  it('dashboard evidence is additive: the same evidence plus sessions changes only what sessions can change', () => {
    const c = g.commitments.find((x: any) => x.commitment.key === 'R2');
    const base = account(c.commitment, c.evidence);
    const withSessions = account(c.commitment, { ...c.evidence, sessions: { observedAt: NOW, linked: [] } });
    expect(base.disposition).toBe('active'); expect(withSessions.record).toBe(base.record);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------
describe('replay of the 26 known problems on the records at 63fdee957 (not tuned: the rule shaped the numbers the plan quoted, this measures it again)', () => {
  const fx = JSON.parse(readFileSync(new URL('./fixtures/accounting-replay.json', import.meta.url), 'utf8'));
  const res = new Map(fx.cases.map((c: any) => [c.commitment.key, account(c.commitment, c.evidence)]));
  const known = 'R386 R98 R168 R180 R188 R189 R210 R273 R268 R318 R369 R267 R142 R143 R145 R171 R172 R190 R272 R348 R275 R322 R326 R327 R328'.split(' ');
  const caught = (id: string) => (res.get(id) as any).disposition === 'unaccounted';
  it('every known case is in the fixture and 22 of the 26 are accounted as unaccounted (25 rows + V18, which is not a row)', () => {
    for (const id of known) expect(res.has(id), id).toBe(true);
    const hit = known.filter(caught), miss = known.filter(id => !caught(id));
    // misses, documented: R145 and R348 and R190 were closed on live evidence while part of the request was never done (an unverified
    // "remaining: none" cannot be seen by code; only the closing comparison, step 4, reduces new cases). V18 (the approval of water depth
    // colour was never written down) is a missing decision record, not a request row, so account() has nothing to judge.
    expect(miss.sort()).toEqual(['R145', 'R190', 'R348']);
    expect(hit.length + 1 /* V18 is a miss that is not a row */).toBe(known.length - 3 + 1); expect(hit.length).toBe(22);
  });
  it('the dropped work is split: only some of it reaches "needs a check"; most is the quiet count (the price of calm)', () => {
    const g = (id: string) => (res.get(id) as any).group;
    for (const id of ['R267', 'R268', 'R318', 'R369', 'R272', 'R273', 'R275', 'R322', 'R326', 'R327', 'R328']) expect(g(id), id).toBe('check');
    for (const id of ['R98', 'R168', 'R180', 'R188', 'R189', 'R210', 'R142', 'R143', 'R171', 'R172']) expect(g(id), id).toBe('no-evidence');
    expect(g('R386')).toBe('check'); // logged 12-15 with no entry, filed in the Closed section
  });
  it('same-title matches become checks (R272 twice, R265 once in the audit) and unreadable entries stay visible', () => {
    expect((res.get('R272') as any).reason).toMatch(/not a landing/);
    for (const id of ['R318', 'R322', 'R326', 'R327', 'R328']) expect((res.get(id) as any).reason, id).toMatch(/unreadable/);
  });
  it('false alarms: parked and closed controls are not named; R296 is named only because its entry really is unreadable', () => {
    const named = fx.cases.filter((c: any) => c.group === 'control').map((c: any) => res.get(c.commitment.key)).filter((i: any) => i.group === 'neglected' || i.group === 'check').map((i: any) => i.id).sort();
    expect(named).toEqual(['R296', 'R301']); // R301: closed with no evidence at all (a real finding, not parked)
    expect((res.get('R166') as any).disposition).toBe('not-authorized'); expect((res.get('R229') as any).group).toBe(null);
  });
});
