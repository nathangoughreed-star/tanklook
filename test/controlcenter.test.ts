// Control Center correctness phase: ledger parsing + current-state classification (pure functions; git facts are injected stubs).
// All fixtures are SYNTHETIC text copying the shape of real rows. Run only this file: npx vitest run test/controlcenter.test.ts
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs module shared with scripts/ledger-snapshot.mjs
import { parseRequests, classifyCurrent, validateEntry, parseCurrent, buildDecisions, checkLane, splitCells, parseDecisions, evidenceLinks, ledgerHint, BUCKET_LABEL, BUCKET_ORDER, CATEGORY } from '../scripts/ledger-lib.mjs';

const HEAD = '| # | Asked (date) | Nathan\'s ask (short) | Chat | Branch / sha | Merged (build) = expected live by | Live check | Next step |\n|---|---|---|---|---|---|---|---|\n';
const ONMAIN = 'aaaa1111';
const ctxOf = (over: any = {}) => ({ has: (s: string) => s === ONMAIN, isOnMain: (s: string) => s === ONMAIN, isLive: () => false, liveKnown: true, now: Date.parse('2026-12-03T21:00:00Z'), ...over });
const rowOf = (md: string) => parseRequests(HEAD + md + '\n').requests[0];
const classify = (md: string, entry?: any, ctx = ctxOf()) => classifyCurrent(rowOf(md), entry, ctx);
const E = (o: any = {}) => ({ stage: 'implementing', next: 'claude', action: 'do the next step', state: 'ready', blocker: null, verified: '2026-12-03 20:00', evidence: ['sha abc'], ...o });

// synthetic copies of the SHAPE of the rows ChatGPT flagged (gh#4 comments 7391909998 and 7391965884)
const R288 = '| R288 | 12-03 | Independent review of the BX1 harness; ChatGPT review complete and acknowledged | BX1 | - | - | - | triage with the next ChatGPT review batch |';
const R289 = '| R289 | 12-03 | Pilot PR review complete, WF1 guardrails added, frozen | WI1 | - | - | - | awaiting ChatGPT review follow-up; infrastructure FROZEN |';
const R290 = '| R290 | 12-03 | Reusable review PR (review-only branch, never merged) | WI1 | - | - | - | for ChatGPT review: submit future packets here; do not merge |';
const R23 = '| R23 | 11-13 | Lid clips: one middle clip per long side | Coordinator 24 | - | pending push | - | recheck; live 1950 shot inconclusive; LIVE 1994 checked 11-13 (research/screens/live1994) |';
const R27 = '| R27 | 11-13 | UI rebuild epic: step 1 inventory (UI1), step 2 screen map (UI2) | UI1 then UI2 | - | - | - | Nathan 11-13 "go ahead"; step 12 waits for his word; default flipped later (R65, lane UF1) |';
const R35 = '| R35 | 11-14 | Fish trend toward a flat white body | FA2 | - | merged build 2039 | - | live check pending |';
const R104 = '| R104 | 11-16 | Some plant change | C26 | - | - | - | lane started by C26 11-16 |';

describe('parseRequests: historical row shapes (history only, never status)', () => {
  it('parses the 8-column open row', () => {
    expect(rowOf('| R7 | 11-12 | Name for the tile | - | - | - | - | waits on Nathan |')).toMatchObject({ id: 'R7', shape: 'open8', ask: 'Name for the tile', next: 'waits on Nathan' });
  });
  it('parses the 4-column closed row', () => {
    const p = parseRequests('## Closed (seen on live)\n\n| # | Ask | Live build | Screenshot |\n|---|---|---|---|\n| R2 | Sand shards | 1901 | C24 leaf.png |\n');
    expect(p.requests[0]).toMatchObject({ id: 'R2', shape: 'closed4', section: 'closed' });
    expect(ledgerHint(p.requests[0])).toMatch(/Historical/);
  });
  it('flags stray pipes, free-form rows, duplicates; does not split inside backticks', () => {
    expect(rowOf('| R191 | 11-27 | ask with | extra pipe | ART1 | - | - | - | next |').quality).toMatch(/approximate/);
    expect(parseRequests('| R283 | 12-03 | A6b hint. Status: not started. |\n').requests[0].quality).toMatch(/free-form/);
    const p = parseRequests(HEAD + '| R282 | 12-03 | first | - | - | - | - | x |\n| R282 | 12-03 | second | - | - | - | - | y |\n');
    expect(p.requests.map((r: any) => r.key)).toEqual(['R282', 'R282#2']);
    expect(p.errors[0]).toMatch(/duplicate request id R282/);
    expect(splitCells('| a | `x | y` | b |')).toEqual(['a', '`x | y`', 'b']);
  });
  it('reads the W table and decisions.md rows', () => {
    const p = parseRequests('## Waiting on Nathan\n| # | Question | Asked | Recommendation |\n|---|---|---|---|\n| W13 | glass? | 11-13 | yes |\n');
    expect(p.waiting[0]).toMatchObject({ id: 'W13', question: 'glass?' });
    expect(parseDecisions('| 12-03 | "yes" | scope | src | confirmed |\n')[0]).toMatchObject({ date: '12-03' });
  });
});

describe('no entry: Unverified historical, whatever the old notes say', () => {
  const cases: [string, string][] = [['R288', R288], ['R289', R289], ['R290', R290], ['R23', R23], ['R27', R27], ['R35', R35], ['R104', R104]];
  for (const [name, md] of cases) it(`${name} without a current.json entry is unverified historical, not actionable`, () => {
    const c = classify(md);
    expect(c).toMatchObject({ bucket: 'unknown', state: 'unverified', stage: 'unverified historical', actor: 'unknown', hasEntry: false });
    expect(c.nextAction).toBe(''); expect(c.flags.join(' ')).toMatch(/no current-state entry/);
  });
  it('old notes that say "waits on Nathan" or "NOT approved" or "ChatGPT review" still do not categorize', () => {
    for (const next of ['waits on Nathan', 'NOT approved', 'awaiting ChatGPT review', 'blocked on Nathan', 'lane started by C26', 'LIVE 1950 checked'])
      expect(classify(`| R9 | 11-12 | a | L | ${ONMAIN} | merged | - | ${next} |`).bucket).toBe('unknown');
  });
});

describe('regression: the rows ChatGPT flagged', () => {
  it('R288 (review complete + acknowledged) is finished, not Waiting on ChatGPT', () => {
    const c = classify(R288, E({ stage: 'closed', next: 'none', action: '', state: 'finished', evidence: ['gh#1 comment 7391031051'] }));
    expect(c.bucket).toBe('finished'); expect(c.actor).toBe('none');
  });
  it('R289 (pilot complete, frozen) is finished/frozen, not Waiting on ChatGPT', () => {
    expect(classify(R289, E({ stage: 'closed', next: 'none', action: '', state: 'finished', blocker: 'infrastructure frozen by owner' })).bucket).toBe('finished');
  });
  it('R290 (standing channel) is backlog with no pending review and is never forced closed', () => {
    const c = classify(R290, E({ stage: 'merged', next: 'none', action: '', state: 'backlog', blocker: 'standing channel; awaits future submissions' }));
    expect(c.bucket).toBe('backlog'); expect(c.bucket).not.toBe('chatgpt'); expect(c.stage).toBe('merged');
  });
  it('R23: old pending push/recheck followed by LIVE ... checked is reconciled by the entry (finished), not restarted', () => {
    expect(classify(R23, E({ stage: 'live', next: 'none', action: '', state: 'finished', evidence: ['live 1994 shot'] })).bucket).toBe('finished');
  });
  it('R27: a multi-lane epic is whatever the entry says for its CURRENT step, not the sum of old lanes', () => {
    const c = classify(R27, E({ stage: 'implementing', next: 'nathan', action: 'say go for step 12', state: 'nathan-decision', decision: 'blocking' }));
    expect(c).toMatchObject({ bucket: 'me', actor: 'nathan', stage: 'implementing' });
  });
  it('R35: merged build, live check pending: stage merged is separate from the current actor/state', () => {
    const c = classify(R35, E({ stage: 'merged', next: 'claude', action: 'verify live and close', state: 'ready' }));
    expect(c).toMatchObject({ stage: 'merged', actor: 'claude', state: 'ready', bucket: 'ready' });
  });
  it('R104/R105/R107: "lane started by C26 11-16" is past activity, not a current assignment', () => {
    expect(classify(R104).bucket).toBe('unknown');
    expect(classify(R104, E({ stage: 'approved', next: 'claude', action: 'resume', state: 'capacity', blocker: 'no free lane' })).bucket).toBe('capacity');
  });
  it('a genuine pending ChatGPT review counts only with evidence of an open review request', () => {
    const ok = classify(R290, E({ stage: 'verifying', next: 'chatgpt', action: 'review packet gh#9', state: 'chatgpt-review', evidence: ['gh#9 open PR packet'] }));
    expect(ok).toMatchObject({ bucket: 'chatgpt', actor: 'chatgpt' });
    const bad = classify(R290, E({ stage: 'verifying', next: 'chatgpt', action: 'review', state: 'chatgpt-review', evidence: [] }));
    expect(bad.bucket).toBe('unknown'); expect(bad.flags.join(' ')).toMatch(/needs evidence of an open review request/);
  });
});

describe('entry validation and category mapping', () => {
  it('the eleven categories are exactly the owner list', () => {
    expect(BUCKET_ORDER.length).toBe(11);
    expect(Object.values(BUCKET_LABEL).sort()).toEqual(['Abandoned or superseded', 'Actively executing', 'Backlog/not approved', 'Background job running', 'Finished', 'Ready to execute', 'Unverified historical', 'Waiting for development capacity', 'Waiting on a dependency', 'Waiting on ChatGPT review', 'Waiting on my decision'].sort());
    expect(CATEGORY.superseded).toBe('abandoned'); expect(CATEGORY.abandoned).toBe('abandoned');
  });
  it('each state maps to its category; "Ready but idle" is state ready', () => {
    const map: [string, string][] = [['ready', 'ready'], ['executing', 'executing'], ['background', 'background'], ['dependency', 'dependency'], ['capacity', 'capacity'], ['backlog', 'backlog'], ['finished', 'finished'], ['abandoned', 'abandoned'], ['superseded', 'abandoned'], ['unverified', 'unknown']];
    for (const [state, bucket] of map) expect(classify(R104, E({ state, next: ['finished', 'abandoned', 'superseded', 'backlog', 'unverified'].includes(state) ? 'none' : 'claude', blocker: 'x', action: 'a' })).bucket).toBe(bucket);
  });
  it('invalid entries fall back to unverified historical with the reason shown', () => {
    expect(validateEntry(E({ stage: 'nope' }))[0]).toMatch(/stage/);
    expect(validateEntry(E({ next: 'claude', action: '' }))[0]).toMatch(/action is required/);
    expect(validateEntry(E({ state: 'nathan-decision', next: 'claude', decision: 'blocking' })).join()).toMatch(/requires next=nathan/);
    expect(validateEntry(E({ state: 'nathan-decision', next: 'nathan' })).join()).toMatch(/decision = blocking\|optional/);
    expect(validateEntry(E({ decision: 'blocking' })).join()).toMatch(/only for state nathan-decision/);
    const c = classify(R104, E({ state: 'bogus' }));
    expect(c.bucket).toBe('unknown'); expect(c.flags.join(' ')).toMatch(/invalid/);
  });
  it('stage, next party, state and blocker stay separate fields', () => {
    const c = classify(R35, E({ stage: 'queued', next: 'system', action: 'merge train', state: 'dependency', blocker: 'train red on typecheck' }));
    expect([c.stage, c.actor, c.state, c.blocker]).toEqual(['queued', 'system', 'dependency', 'train red on typecheck']);
  });
  it('entry never overridden by git; git only adds discrepancies; stale and unparsable verified are flagged', () => {
    const m = classify(`| R1 | 11-12 | a | L | ${ONMAIN} | merged | - | - |`, E({ stage: 'merged', state: 'ready' }), ctxOf());
    expect(m.discrepancies).toEqual([]);
    const live = classify(`| R1 | 11-12 | a | L | ${ONMAIN} | LIVE | - | - |`, E({ stage: 'live', next: 'none', action: '', state: 'finished' }), ctxOf());
    expect(live.bucket).toBe('finished'); expect(live.discrepancies[0]).toMatch(/an ancestor of the live build/);
    const stale = classify(R104, E({ verified: '2026-11-20 10:00' }));
    expect(stale.flags.join(' ')).toMatch(/days ago/);
    expect(classify(R104, E({ verified: 'yesterday' })).flags.join(' ')).toMatch(/no parsable verified/);
  });
  it('parseCurrent accepts wrapped or plain objects and ignores metadata keys', () => {
    expect(Object.keys(parseCurrent({ updated: 'x', requests: { R1: E() } }).entries)).toEqual(['R1']);
    expect(Object.keys(parseCurrent({ _note: 'n', R1: E(), R2: E() }).entries)).toEqual(['R1', 'R2']);
    expect(parseCurrent(null).entries).toEqual({});
  });
});

describe('decisions: only next=nathan, typed blocking vs optional', () => {
  const rows = [
    { key: 'R7', id: 'R7', ask: 'Name?', asked: '11-12', actor: 'nathan', bucket: 'me', decision: 'blocking', nextAction: 'pick a name', blocker: null, verified: 'x', evidence: [] },
    { key: 'R9', id: 'R9', ask: 'Optional idea', asked: '11-13', actor: 'nathan', bucket: 'me', decision: 'optional', nextAction: 'consider', blocker: null, verified: 'x', evidence: [] },
    { key: 'R288', id: 'R288', ask: 'review done', asked: '12-03', actor: 'none', bucket: 'finished', nextAction: '', evidence: [] },
    { key: 'R35', id: 'R35', ask: 'x', asked: '', actor: 'claude', bucket: 'ready', nextAction: 'go', evidence: [] },
  ];
  it('lists only nathan items and labels the kind', () => {
    const d = buildDecisions(rows, [], {});
    expect(d.decisions.map((x: any) => [x.id, x.kind])).toEqual([['R7', 'blocking approved development'], ['R9', 'optional proposal']]);
  });
  it('a W-table question without a current entry is reconciliation, not a decision', () => {
    const d = buildDecisions(rows, [{ id: 'W13', question: 'glass?' }], {});
    expect(d.decisions.length).toBe(2); expect(d.recon[0].notes[0]).toMatch(/no current.json entry/);
  });
});

describe('lanes and evidence', () => {
  const mk = (over: any = {}) => ({ has: (s: string) => s === ONMAIN, isOnMain: (s: string) => s === ONMAIN, isLive: () => false, liveKnown: true, ...over });
  it('lane state vocabulary: reported state + verified timestamp pass through; unknown vocabulary is flagged', () => {
    const ok = checkLane({ id: 'A', status: 'x', state: 'background-job', verified: '2026-12-03 21:00 UTC' }, mk());
    expect(ok).toMatchObject({ state: 'background-job', stateVerifiedAt: '2026-12-03 21:00 UTC' }); expect(ok.discrepancies).toEqual([]);
    expect(checkLane({ id: 'B', status: 'x', state: 'napping' }, mk()).discrepancies[0]).toMatch(/not in the vocabulary/);
    expect(checkLane({ id: 'C', status: 'x' }, mk())).toMatchObject({ state: null, stateVerifiedAt: null });
  });
  it('lane MERGED claim with no verifiable sha is a discrepancy; verified shas are labelled', () => {
    expect(checkLane({ id: 'LZ1', status: 'MERGED to main', unpushed: '-' }, mk()).discrepancies[0]).toMatch(/no verifiable sha/);
    expect(checkLane({ id: 'X', status: `merged as ${ONMAIN}`, unpushed: '' }, mk()).gitVerification).toMatch(/verified by git/);
  });
  it('evidence links are restricted to known repo paths and shas', () => {
    const ev = evidenceLinks('see research/screens/a.png and gh#4 <script>alert(1)</script>', ['abcdef12345']);
    expect(ev.map((e: any) => e.label)).toEqual(['abcdef12', 'gh#4', 'research/screens/a.png']);
    expect(ev.every((e: any) => e.url.startsWith('https://github.com/nathangoughreed-star/tanklook/'))).toBe(true);
  });
});
