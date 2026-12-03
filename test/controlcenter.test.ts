// Control Center V1: ledger parsing + stage/actor classification (pure functions; git facts are injected stubs).
// Run only this file: npx vitest run test/controlcenter.test.ts
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs module shared with scripts/control-center.mjs
import { parseRequests, classify, checkLane, splitCells, parseDecisions, evidenceLinks } from '../scripts/ledger-lib.mjs';

const HEAD = '| # | Asked (date) | Nathan\'s ask (short) | Chat | Branch / sha | Merged (build) = expected live by | Live check | Next step |\n|---|---|---|---|---|---|---|---|\n';
const ONMAIN = 'aaaa1111', LIVE = 'bbbb2222', READY = 'cccc3333', FAILED = 'dddd4444';
const mk = (over: any = {}) => ({
  has: (s: string) => s !== 'ffff9999', isOnMain: (s: string) => [ONMAIN, LIVE].includes(s), isLive: (s: string) => s === LIVE,
  queue: (s: string) => s === READY ? { kind: 'ready', ref: 'ready/x' } : s === FAILED ? { kind: 'failed', ref: 'failed/y', recovered: over.recovered ?? null } : null,
  liveKnown: over.liveKnown ?? true, lanes: over.lanes ?? [{ id: 'BX1', status: 'running' }, { id: 'BH5', status: 'merged; idle' }],
});
const one = (row: string, ctx = mk()) => { const p = parseRequests(HEAD + row + '\n'); return classify(p.requests[0], ctx); };

describe('parseRequests: historical row shapes', () => {
  it('parses the 8-column open row', () => {
    const p = parseRequests(HEAD + '| R7 | 11-12 | Name for the tile | - | - | - | - | waits on Nathan |\n');
    expect(p.requests[0]).toMatchObject({ id: 'R7', shape: 'open8', ask: 'Name for the tile', next: 'waits on Nathan' });
  });
  it('parses the 4-column closed row and the closed section', () => {
    const p = parseRequests('## Closed (seen on live)\n\n| # | Ask | Live build | Screenshot |\n|---|---|---|---|\n| R2 | Sand shards | 1901 | C24 leaf.png |\n');
    expect(p.requests[0]).toMatchObject({ id: 'R2', shape: 'closed4', section: 'closed' });
    expect(classify(p.requests[0], mk())).toMatchObject({ stage: 'closed', bucket: 'finished', actor: 'none' });
  });
  it('flags a row with a stray pipe as approximate instead of dropping it', () => {
    const p = parseRequests(HEAD + '| R191 | 11-27 | ask with | extra pipe | ART1 | - | - | - | next |\n');
    expect(p.requests[0].shape).toBe('openN');
    expect(p.requests[0].quality).toMatch(/approximate/);
  });
  it('does not split on a pipe inside backticks', () => {
    expect(splitCells('| a | `x | y` | b |')).toEqual(['a', '`x | y`', 'b']);
  });
  it('keeps free-form short rows and flags them', () => {
    const p = parseRequests('| R283 | 12-03 | A6b: hint on Store callsites. Status: not started. |\n');
    expect(p.requests[0]).toMatchObject({ shape: 'short' });
    expect(p.requests[0].quality).toMatch(/free-form/);
  });
  it('keeps duplicate ids as separate entries and reports them', () => {
    const p = parseRequests(HEAD + '| R282 | 12-03 | first | - | - | - | - | x |\n| R282 | 12-03 | second | - | - | - | - | y |\n');
    expect(p.requests.map((r: any) => r.key)).toEqual(['R282', 'R282#2']);
    expect(p.errors[0]).toMatch(/duplicate request id R282/);
  });
  it('reads the W table and decisions.md rows', () => {
    const p = parseRequests('## Waiting on Nathan\n| # | Question | Asked | Recommendation |\n|---|---|---|---|\n| W13 | glass? | 11-13 | yes |\n');
    expect(p.waiting[0]).toMatchObject({ id: 'W13', question: 'glass?', recommendation: 'yes' });
    expect(parseDecisions('| 12-03 | "yes" | scope | src | confirmed |\n')[0]).toMatchObject({ date: '12-03', scope: 'scope' });
  });
});

describe('classify: stage x next actor, source precedence', () => {
  it('sha on live: live, not finished', () => {
    expect(one(`| R1 | 11-12 | a | L | ${LIVE} | merged | - | - |`)).toMatchObject({ stage: 'live', bucket: 'unknown' });
  });
  it('sha on main but not live: merged, next actor is the deploy system', () => {
    expect(one(`| R1 | 11-12 | a | L | ${ONMAIN} | merged | - | - |`)).toMatchObject({ stage: 'merged', actor: 'system', bucket: 'system' });
  });
  it('merged with live version UNKNOWN stays unknown, not "system"', () => {
    expect(one(`| R1 | 11-12 | a | L | ${ONMAIN} | merged | - | - |`, mk({ liveKnown: false }))).toMatchObject({ stage: 'merged', actor: 'unknown' });
  });
  it('sha in the merge queue is system-blocked', () => {
    expect(one(`| R1 | 11-12 | a | L | ${READY} | - | - | - |`)).toMatchObject({ stage: 'queued', bucket: 'system', where: 'ready/x' });
  });
  it('failed ref: recovered only with equivalence evidence, otherwise UNKNOWN (never "lost")', () => {
    expect(one(`| R1 | 11-12 | a | L | ${FAILED} | - | - | - |`, mk({ recovered: true })).stage).toBe('failed-recovered');
    const unk = one(`| R1 | 11-12 | a | L | ${FAILED} | - | - | - |`, mk({ recovered: false }));
    expect(unk.stage).toBe('failed-unknown'); expect(unk.bucket).toBe('unknown');
  });
  it('missing SHA (listed but absent from git) is unverified/unknown, not implementing', () => {
    const r = one('| R1 | 11-12 | a | BX1 | ffff9999 | - | - | - |');
    expect(r).toMatchObject({ stage: 'unverified', actor: 'unknown' });
    expect(r.flags.join(' ')).toMatch(/not found/);
  });
  it('sha in the merged column and after "merged" in the next text are both found', () => {
    expect(one(`| R1 | 11-12 | a | - | - | ${ONMAIN} b9 | - | - |`).stage).toBe('merged');
    expect(one(`| R1 | 11-12 | a | - | - | - | - | HD1 ${ONMAIN} merged after fix |`).stage).toBe('merged');
  });
  it('missing actor: no actor words means unknown, never guessed', () => {
    expect(one('| R1 | 11-12 | a | - | - | - | - | needs a thing |')).toMatchObject({ actor: 'unknown', bucket: 'unknown' });
  });
  it('explicit "waits on Nathan" is Waiting on me', () => {
    expect(one('| R7 | 11-12 | a | - | - | - | - | waits on Nathan |')).toMatchObject({ actor: 'nathan', bucket: 'me' });
  });
  it('waits on Nathan wins over a merged sha (merged is not finished)', () => {
    expect(one(`| R9 | 11-12 | a | - | ${ONMAIN} | yes | - | ask Nathan for the scene |`)).toMatchObject({ stage: 'merged', actor: 'nathan', bucket: 'me' });
  });
  it('a later recorded Nathan answer supersedes a stale waiting phrase', () => {
    const r = one('| R227 | 11-29 | a | - | - | - | - | waiting on Nathan; sweep: Nathan 2026-11-30: CONTINUE the batches |');
    expect(r.stage).toBe('answer-recorded'); expect(r.bucket).not.toBe('me'); expect(r.discrepancies.length).toBe(1);
  });
  it('"stays waiting" after a sweep date is still waiting', () => {
    expect(one('| R9 | 11-12 | a | - | - | - | - | ask Nathan; sweep: Nathan 2026-11-30: stays waiting |').bucket).toBe('me');
  });
  it('"not approved" is backlog, not owned by anyone', () => {
    expect(one('| R281 | 12-03 | a | - | - | - | - | NOT approved, spends money |')).toMatchObject({ stage: 'backlog', bucket: 'backlog', actor: 'unknown' });
  });
  it('CLOSED with no-build wording is distinct from finished', () => {
    expect(one('| R10 | 11-12 | a | - | - | - | - | CLOSED 11-13 by Nathan: false alarm |').bucket).toBe('closed_nobuild');
    expect(one('| R11 | 11-12 | a | - | - | - | - | CLOSED 11-13, seen on live |').bucket).toBe('finished');
  });
  it('a ledger-claimed live check not followed by "pending/inconclusive" counts as live-checked, flagged', () => {
    const r = one('| R18 | 11-13 | a | - | - | - | - | LIVE 1950: Nathan 11-13 "yes its good now" |');
    expect(r).toMatchObject({ stage: 'live-checked', bucket: 'finished' }); expect(r.flags.join(' ')).toMatch(/Closed table/);
    expect(one('| R23 | 11-13 | a | - | - | - | - | live 1950 shot inconclusive; recheck; LIVE 1994 checked |').stage).not.toBe('live-checked');
  });
  it('stale lane: an old lane assignment that is not active is NOT implementing', () => {
    const r = one('| R5 | 11-12 | a | BH5 | - | - | - | - |');
    expect(r.stage).toBe('unverified'); expect(r.flags.join(' ')).toMatch(/not treated as implementing/);
    expect(one('| R5 | 11-12 | a | OLD9 | - | - | - | - |').stage).toBe('unverified');
  });
  it('an active lane in lanes.json is implementing, labelled coordinator-reported', () => {
    const r = one('| R5 | 11-12 | a | BX1 | - | - | - | - |');
    expect(r).toMatchObject({ stage: 'implementing', actor: 'claude' }); expect(r.flags.join(' ')).toMatch(/coordinator-reported/);
  });
  it('status discrepancy: ledger says LIVE / merged but git disagrees', () => {
    const live = one(`| R1 | 11-12 | a | - | ${ONMAIN} | merged | LIVE (build 5) | - |`);
    expect(live.discrepancies.join(' ')).toMatch(/not an ancestor of the live build/);
    const merged = one(`| R2 | 11-12 | a | - | ${READY} | merged | - | - |`);
    expect(merged.discrepancies.join(' ')).toMatch(/not on origin\/main/);
  });
});

describe('lanes and evidence', () => {
  it('lane state vocabulary: reported state + verified timestamp pass through; unknown vocabulary is flagged; missing is null', () => {
    const ok = checkLane({ id: 'A', status: 'x', state: 'background-job', verified: '2026-12-03 21:00 UTC' }, mk());
    expect(ok).toMatchObject({ state: 'background-job', stateVerifiedAt: '2026-12-03 21:00 UTC' }); expect(ok.discrepancies).toEqual([]);
    expect(checkLane({ id: 'B', status: 'x', state: 'napping' }, mk()).discrepancies[0]).toMatch(/not in the vocabulary/);
    expect(checkLane({ id: 'C', status: 'x' }, mk())).toMatchObject({ state: null, stateVerifiedAt: null });
  });
  it('lane that claims MERGED with no verifiable sha is a discrepancy; verified shas are labelled', () => {
    const c = checkLane({ id: 'LZ1', status: 'MERGED to main', unpushed: '-' }, mk());
    expect(c.discrepancies[0]).toMatch(/no verifiable sha/); expect(c.reportedBy).toMatch(/coordinator/);
    const d = checkLane({ id: 'X', status: `merged as ${ONMAIN}`, unpushed: '' }, mk());
    expect(d.discrepancies).toEqual([]); expect(d.gitVerification).toMatch(/verified by git/);
    const e = checkLane({ id: 'X', status: `MERGED ${READY}`, unpushed: '' }, mk());
    expect(e.discrepancies[0]).toMatch(/no listed sha is on origin\/main/);
  });
  it('evidence links are restricted to known repo paths and shas (text is never turned into raw HTML here)', () => {
    const ev = evidenceLinks('see research/screens/a.png and gh#4 <script>alert(1)</script>', ['abcdef12345']);
    expect(ev.map((e: any) => e.label)).toEqual(['abcdef12', 'gh#4', 'research/screens/a.png']);
    expect(ev.every((e: any) => e.url.startsWith('https://github.com/nathangoughreed-star/tanklook/'))).toBe(true);
  });
});
