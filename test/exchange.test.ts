import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
// @ts-expect-error plain .mjs module
import * as X from '../scripts/lib/exchange.mjs';
// @ts-expect-error plain .mjs module
import { reviewVerdict, exactReviewMatch } from '../scripts/current-sync-lib.mjs';

const { TYPES, buildRequest, formatMarker, parseBody, matchResponse, classifyLegacy, parseLegacyPacket, buildExchanges, scopeRounds, requestKey, commentFromGithub, coordinatorOfRecord, resumeInfo, responseTemplate } = X as any;

const A = 'a'.repeat(40), B = 'b'.repeat(40), I = '1'.repeat(40), I2 = '2'.repeat(40), Q = '9'.repeat(40);
const binds: Record<string, Record<string, string>> = { research: { brief: A }, investigation: { brief: A, baseline: B }, plan: { plan: A, base: B }, result: { report: A, impl: I }, verification: { correction: I } };
const baseMarker = (type: string, role = 'response', over: any = {}) => ({ role, job: 'yourarium', type, request: 'X1', seq: 1, binds: binds[type], of: type === 'verification' ? 'X0' : null, verdict: role === 'response' ? 'approved' : null, report: null, supersedes: null, landed: null, ...over });
const line = (type: string, role = 'response', over: any = {}) => formatMarker(baseMarker(type, role, over));
const req = (type: string, over: any = {}) => buildRequest({ job: 'yourarium', type, request: 'X1', seq: 1, binds: binds[type], of: type === 'verification' ? 'X0' : undefined, ...over }).marker;
const gh = (body: string, o: any = {}) => commentFromGithub({ id: o.id ?? 1, created_at: '2026-12-15T10:00:00Z', body, performed_via_github_app: o.app === null ? null : { slug: o.app ?? 'chatgpt-codex-connector' }, user: o.author === null ? null : { login: o.author ?? 'nathangoughreed-star' } }, o.issue ?? 3);
const verdictOf = (m: any) => m?.status ?? null;

describe('marker grammar', () => {
  it('parses request and response, attributes in any order', () => {
    const l = line('plan').replace('<!-- swp-exchange v=1 role=response job=yourarium type=plan', '<!-- swp-exchange type=plan job=yourarium role=response v=1');
    const p = parseBody(l);
    expect(p.malformed).toEqual([]);
    expect(p.exchange[0]).toMatchObject({ role: 'response', type: 'plan', key: 'yourarium/plan/X1', binds: { plan: A, base: B } });
  });
  it('unknown type, missing bind, extra bind, short revision, duplicate/unknown attribute are all malformed (never matched)', () => {
    const bad = [
      line('plan').replace('type=plan', 'type=planning'),
      line('plan').replace(`,base:${B}`, ''),
      line('plan').replace('plan:', 'extra:x,plan:').replace('extra:x,', `result:${A},`),
      line('plan').replace(`plan:${A}`, 'plan:abc'),
      line('plan').replace('seq=1', 'seq=1 seq=2'),
      line('plan').replace('seq=1', 'seq=1 phase=plan'),
      line('plan').replace('verdict=approved', ''),
      line('plan', 'request', { verdict: 'approved' }),
      line('plan', 'response', { report: '../etc/passwd' }),
    ];
    for (const b of bad) { const p = parseBody(b); expect(p.exchange, b).toEqual([]); expect(p.malformed.length, b).toBe(1); }
  });
  it('a marker not on its own line is malformed', () => {
    const p = parseBody(`LGTM ${line('plan')} thanks`);
    expect(p.exchange).toEqual([]); expect(p.malformed[0].reason).toMatch(/line of its own/);
  });
  it('markers in quotes, code spans, fences and indented code are invisible', () => {
    const l = line('plan');
    for (const body of [`> ${l}`, `\`${l}\``, '```\n' + l + '\n```', '~~~\n' + l + '\n~~~', '    ' + l, '\t' + l]) {
      const p = parseBody(body); expect(p.exchange, body).toEqual([]); expect(p.malformed, body).toEqual([]);
    }
    expect(parseBody(`ok\n${l}\n`).exchange.length).toBe(1);
  });
  it('legacy marker still parses, and is invisible when quoted', () => {
    const lm = '<!-- yourarium-review report=research/x.md revision=abcdef1234 implementation=1234567890ab -->';
    expect(parseBody(lm).legacy).toEqual([{ report: 'research/x.md', revision: 'abcdef1234', implementation: '1234567890ab' }]);
    expect(parseBody('> ' + lm).legacy).toEqual([]);
    expect(parseBody('see `' + lm + '`').legacy).toEqual([]);
  });
  it('request identity is job+type+id and never depends on the report path', () => {
    const a = buildRequest({ job: 'yourarium', type: 'plan', request: 'R383-plan-1', seq: 1, binds: binds.plan }).marker;
    const b = buildRequest({ job: 'yourarium', type: 'plan', request: 'R383-plan-1', seq: 1, binds: binds.plan, report: 'research/anything/else.md' }).marker;
    expect(a.key).toBe(b.key); expect(a.key).toBe(requestKey('yourarium', 'plan', 'R383-plan-1'));
    const reply = gh(line('plan', 'response', { request: 'R383-plan-1' }));
    expect(verdictOf(matchResponse([reply], a))).toBe('validated'); expect(verdictOf(matchResponse([reply], b))).toBe('validated');
    expect(() => buildRequest({ job: 'yourarium', type: 'plan', request: 'R1', binds: binds.plan, report: '/abs/path.md' })).toThrow();
  });
  it('response template is never a verdict (a code span, and carries no concrete verdict)', () => {
    const t = responseTemplate(req('result'));
    expect(parseBody('`' + t + '`').exchange).toEqual([]);
    expect(parseBody(t).exchange).toEqual([]); // even unquoted, the placeholder verdict is malformed
  });
});

describe('satisfaction: a reply satisfies ONLY its own type', () => {
  it('cross-type matrix: 5 request types x 5 reply types, only the diagonal validates', () => {
    let pass = 0;
    for (const t of TYPES) for (const u of TYPES) {
      const r = matchResponse([gh(line(u))], req(t));
      if (t === u) { expect(verdictOf(r), `${t}<-${u}`).toBe('validated'); pass++; } else expect(r, `${t}<-${u}`).toBeNull();
    }
    expect(pass).toBe(5);
  });
  it('plan reply never satisfies a result request on the same report path, and vice versa', () => {
    const path = 'research/shared-report.md';
    const resultReq = req('result', { report: path, binds: { report: A, impl: I } });
    const planReq = req('plan', { report: path, binds: { plan: A, base: B } });
    const planReply = gh(line('plan', 'response', { report: path, binds: { plan: A, base: B } }));
    const resultReply = gh(line('result', 'response', { report: path, binds: { report: A, impl: I } }));
    expect(matchResponse([planReply], resultReq)).toBeNull();
    expect(matchResponse([resultReply], planReq)).toBeNull();
    expect(verdictOf(matchResponse([planReply], planReq))).toBe('validated');
    expect(verdictOf(matchResponse([resultReply], resultReq))).toBe('validated');
    // same request id on purpose: the type is part of the key
    expect(requestKey('j', 'plan', 'R1')).not.toBe(requestKey('j', 'result', 'R1'));
  });
  it('an investigation never satisfies a plan or result gate', () => {
    const inv = gh(line('investigation'));
    expect(matchResponse([inv], req('plan'))).toBeNull(); expect(matchResponse([inv], req('result'))).toBeNull();
  });
  it('exact revision binding: other revision, other request id, other seq, other job do not validate', () => {
    const r = req('result');
    expect(verdictOf(matchResponse([gh(line('result'))], r))).toBe('validated');
    expect(matchResponse([gh(line('result', 'response', { binds: { report: A, impl: I2 } }))], r)).toMatchObject({ status: 'response', why: expect.stringMatching(/impl differs/) });
    expect(matchResponse([gh(line('result', 'response', { binds: { report: B, impl: I } }))], r)).toMatchObject({ status: 'response', why: expect.stringMatching(/report differs/) });
    expect(matchResponse([gh(line('result', 'response', { request: 'X2' }))], r)).toBeNull();
    expect(matchResponse([gh(line('result', 'response', { seq: 2 }))], r)?.status).toBe('response');
    expect(matchResponse([gh(line('result', 'response', { job: 'other' }))], r)).toBeNull();
  });
  it('forged or short revision: under 12 hex characters is malformed, a 12-character true prefix validates, a different 12-character one does not', () => {
    const r = req('result');
    const short = line('result').replace(`impl:${I}`, `impl:${I.slice(0, 11)}`);
    expect(parseBody(short).exchange).toEqual([]); expect(matchResponse([gh(short)], r)).toBeNull();
    const pre = line('result').replace(`impl:${I}`, `impl:${I.slice(0, 12)}`);
    expect(verdictOf(matchResponse([gh(pre)], r))).toBe('validated');
    const forged = line('result').replace(`impl:${I}`, `impl:${I.slice(0, 12).replace(/1$/, '3')}`);
    expect(matchResponse([gh(forged)], r)?.status).toBe('response');
    expect(() => buildRequest({ job: 'y', type: 'result', request: 'X', binds: { report: A, impl: 'abc' } })).toThrow();
  });
  it('no ancestor test: a descendant implementation is not equal; ONLY the explicit landed alias (same content) is', () => {
    const r = req('result', { landed: Q });
    const viaCode = gh(line('result', 'response', { binds: { report: A, impl: I } }));
    const viaQueue = gh(line('result', 'response', { binds: { report: A, impl: Q } }));
    const other = gh(line('result', 'response', { binds: { report: A, impl: I2 } }));
    expect(verdictOf(matchResponse([viaCode], r))).toBe('validated'); expect(verdictOf(matchResponse([viaQueue], r))).toBe('validated');
    expect(matchResponse([other], r)?.status).toBe('response');
    expect(matchResponse([viaQueue], req('result'))?.status).toBe('response'); // no alias declared -> no match
    expect(parseBody(line('plan', 'request', { landed: Q })).exchange).toEqual([]); // landed is for result only
    expect(matchResponse([gh(line('result', 'response', { binds: { report: Q, impl: I } }))], r)?.status).toBe('response'); // alias never applies to the report bind
  });
  it('trusted author only: untrusted app, no app, other PR', () => {
    const r = req('plan');
    for (const o of [{ app: null }, { app: 'some-other-app' }, { issue: 2 }]) expect(matchResponse([gh(line('plan'), o)], r), JSON.stringify(o)).toBeNull();
  });
  it('trusted AUTHOR too (QA-17 a): another user running the same connector, or no author, does not pass', () => {
    const r = req('plan'), lm = '<!-- yourarium-review report=research/x.md revision=abcdef1234 implementation=1234567890ab -->';
    for (const o of [{ author: 'someone-else' }, { author: null }]) {
      expect(matchResponse([gh(line('plan'), o)], r), JSON.stringify(o)).toBeNull();
      expect(exactReviewMatch([gh(lm, o)], { report: 'research/x.md', revision: 'abcdef12', implementation: '12345678' }), JSON.stringify(o)).toBeNull();
      expect(reviewVerdict([gh(lm, o)], { report: 'research/x.md', currentBlob: 'B', currentRevisionBlob: () => 'B', implShas: [], sources: { github: 'ok' } }).status).toBe('none');
    }
    expect(verdictOf(matchResponse([gh(line('plan'), { author: 'NathanGoughReed-Star' })], r))).toBe('validated'); // login compare is case-insensitive
  });
  it('a marker VARIANT (chatgpt-review:, NM1 12-11) is recorded as historical and clears nothing', () => {
    const body = '<!-- chatgpt-review: report=research/nm1.md revision=abcdef1234 implementation=1234567890ab -->';
    const c = gh(body); expect(c.variants).toEqual([expect.objectContaining({ report: 'research/nm1.md' })]); expect(c.markers).toEqual([]); expect(c.exchange).toEqual([]);
    expect(exactReviewMatch([c], { report: 'research/nm1.md', revision: 'abcdef12', implementation: '12345678' })).toBeNull();
    expect(gh('> ' + body).variants).toEqual([]);
  });
  it('QA-17 reference cases: bind names, other job, other author, own request marker', () => {
    expect(req('investigation').binds).toEqual({ brief: A, baseline: B });
    expect(() => buildRequest({ job: 'yourarium', type: 'investigation', request: 'X', binds: { brief: A, base: B } })).toThrow();
    expect(matchResponse([gh(line('plan', 'response', { job: 'other-job' }))], req('plan'))).toBeNull();
    expect(matchResponse([gh(formatMarker({ ...baseMarker('plan', 'request'), timeoutMin: 240 }))], req('plan'))).toBeNull();
  });
  it('verification must name the request it answers (of=)', () => {
    const r = req('verification');
    expect(verdictOf(matchResponse([gh(line('verification'))], r))).toBe('validated');
    expect(matchResponse([gh(line('verification', 'response', { of: 'OTHER' }))], r)?.status).toBe('response');
  });
});

describe('amendment 2: a quoted request marker is never a reviewer verdict', () => {
  const r = req('plan');
  const requestLine = formatMarker({ ...baseMarker('plan', 'request'), timeoutMin: 240 });
  it('a reviewer quoting the packet request marker (blockquote, inline code, fence, indented) does not satisfy', () => {
    for (const body of [`> ${requestLine}\nLooks fine.`, `Per \`${requestLine}\` it is fine.`, '```html\n' + requestLine + '\n```\nfine', '    ' + requestLine]) expect(matchResponse([gh(body)], r), body).toBeNull();
  });
  it('an unquoted request-role marker is not a response; neither is the printed template', () => {
    expect(matchResponse([gh(requestLine)], r)).toBeNull();
    expect(matchResponse([gh(responseTemplate(r))], r)).toBeNull();
    expect(matchResponse([gh('Reply:\n`' + responseTemplate(r) + '`')], r)).toBeNull();
  });
  it('a quoted RESPONSE marker is not a verdict either; only the reviewer own line is', () => {
    expect(matchResponse([gh('> ' + line('plan'))], r)).toBeNull();
    expect(verdictOf(matchResponse([gh('Verdict below.\n\n' + line('plan'))], r))).toBe('validated');
  });
  it('legacy: a quoted legacy marker is invisible to the legacy matcher too', () => {
    const lm = '<!-- yourarium-review report=research/x.md revision=abcdef1234 implementation=1234567890ab -->';
    const want = { report: 'research/x.md', revision: 'abcdef12', implementation: '12345678' };
    expect(exactReviewMatch([gh('> ' + lm)], want)).toBeNull();
    expect(exactReviewMatch([gh(lm)], want)).toMatchObject({ id: 1 });
  });
});

describe('amendment 1: legacy markers are never proven result reviews by their shas', () => {
  const marker = { report: 'research/x.md', revision: 'aaaaaaaa1111', implementation: '11111111aaaa' };
  const pkt = (o: any = {}) => ({ ...parseLegacyPacket('research/chatgpt/L-review-packet-2026-12-01.md', '# L review packet (R9), 2026-12-01\n\n- Report: `research/x.md`\n- Report revision (main): `aaaaaaaa1111`\n- Implementation SHA: `11111111aaaa`\n- R-number: R9. Lane L.\n', 'Review packet: L R9 (2026-12-01)'), ...o });
  it('ambiguous without independent evidence, even though implementation differs from any base', () => {
    expect(classifyLegacy(marker, []).class).toBe('ambiguous');
    expect(classifyLegacy({ ...marker, implementation: 'ffffffffffff' }, [pkt()]).class).toBe('ambiguous');
  });
  it('historical-identified only when a review-submit.sh result packet names the same report, revision and implementation', () => {
    expect(classifyLegacy(marker, [pkt()])).toMatchObject({ class: 'historical-identified', evidence: expect.stringMatching(/review-packet/) });
    expect(classifyLegacy(marker, [pkt({ submittedBy: false })]).class).toBe('ambiguous'); // hand-committed, not via review-submit.sh
    expect(classifyLegacy(marker, [pkt({ structured: false })]).class).toBe('ambiguous');
    expect(classifyLegacy({ ...marker, report: 'research/y.md' }, [pkt()]).class).toBe('ambiguous');
    expect(classifyLegacy({ ...marker, revision: 'bbbbbbbb2222' }, [pkt()]).class).toBe('ambiguous');
  });
  it('reviewVerdict: identified legacy still completes; ambiguous is recorded and counts for nothing; no evidence supplied keeps the old behaviour', () => {
    const c = { id: 5, created: 'x', issue: 3, app: 'chatgpt-codex-connector', author: 'nathangoughreed-star', markers: [marker], exchange: [], malformed: [] };
    const ctx: any = { report: 'research/x.md', currentBlob: 'B', currentRevisionBlob: () => 'B', implShas: [], sources: { github: 'ok' } };
    expect(reviewVerdict([c], { ...ctx, legacyPackets: [pkt()] }).status).toBe('complete');
    expect(reviewVerdict([c], { ...ctx, legacyPackets: [] })).toMatchObject({ status: 'ambiguous', id: 5 });
    expect(reviewVerdict([c], ctx).status).toBe('complete');
  });
  it('an ambiguous legacy marker satisfies no typed gate and is surfaced as ambiguous', () => {
    const r = { ...req('result', { report: 'research/x.md' }), submitted: new Date().toISOString() };
    const legacyComment = gh('<!-- yourarium-review report=research/x.md revision=aaaaaaaa1111 implementation=11111111aaaa -->');
    expect(matchResponse([legacyComment], r)).toBeNull();
    const ex = buildExchanges({ requests: [r], comments: [legacyComment], legacy: [{ ...marker, class: 'ambiguous' }], nowMs: Date.now() });
    expect(ex[0]).toMatchObject({ status: 'ambiguous', type: 'result' });
    const ex2 = buildExchanges({ requests: [r], comments: [legacyComment], legacy: [{ ...marker, class: 'historical-identified' }], nowMs: Date.now() });
    expect(ex2[0].status).toBe('sent'); // identified history stays history; it does not close a typed request
  });
});

describe('exchange state: duplicate, supersede, timeout, rounds', () => {
  const sub = (o: any = {}) => ({ ...req(o.type || 'plan', o), packet: 'p', submitted: o.submitted || new Date().toISOString() });
  it('status sequence: sent, response (stale reply), validated', () => {
    const r = sub();
    expect(buildExchanges({ requests: [r], comments: [], nowMs: Date.now() })[0].status).toBe('sent');
    expect(buildExchanges({ requests: [r], comments: [gh(line('plan', 'response', { binds: { plan: B, base: B } }))], nowMs: Date.now() })[0]).toMatchObject({ status: 'response' });
    expect(buildExchanges({ requests: [r], comments: [gh(line('plan'))], nowMs: Date.now() })[0]).toMatchObject({ status: 'validated', verdict: 'approved' });
  });
  it('due: a request with no submission yet', () => {
    expect(buildExchanges({ requests: [{ ...req('plan'), packet: null, submitted: null }], comments: [], nowMs: Date.now() })[0].status).toBe('due');
  });
  it('supersede: a reply to the superseded seq is recorded but satisfies nothing; the new seq needs its own reply', () => {
    const r1 = sub({ seq: 1 }), r2 = sub({ seq: 2, supersedes: 1 });
    const stale = gh(line('plan', 'response', { seq: 1 }));
    let ex = buildExchanges({ requests: [r1, r2], comments: [stale], nowMs: Date.now() });
    expect(ex.find((e: any) => e.seq === 1)).toMatchObject({ status: 'blocked', reason: expect.stringMatching(/superseded by seq 2/), response: { validated: true } });
    expect(ex.find((e: any) => e.seq === 1).status).not.toBe('validated');
    expect(ex.find((e: any) => e.seq === 2).status).toBe('response'); // the old reply is for seq 1: recorded, not valid for seq 2
    ex = buildExchanges({ requests: [r1, r2], comments: [stale, gh(line('plan', 'response', { seq: 2 }), { id: 2 })], nowMs: Date.now() });
    expect(ex.find((e: any) => e.seq === 2).status).toBe('validated');
  });
  it('supersede by another request id of the same type', () => {
    const a = sub({ request: 'R1-a' }), b = sub({ request: 'R1-b', supersedes: 'R1-a' });
    expect(buildExchanges({ requests: [a, b], comments: [], nowMs: Date.now() }).find((e: any) => e.request === 'R1-a').status).toBe('blocked');
  });
  it('timeout is BLOCKED (never silently resent); a late valid reply still validates', () => {
    const old = new Date(Date.now() - 5 * 3600e3).toISOString();
    const r = sub({ submitted: old });
    expect(buildExchanges({ requests: [r], comments: [], nowMs: Date.now() })[0]).toMatchObject({ status: 'blocked', reason: expect.stringMatching(/timeout after 240 min/) });
    expect(buildExchanges({ requests: [r], comments: [gh(line('plan'))], nowMs: Date.now() })[0].status).toBe('validated');
    expect(buildExchanges({ requests: [sub({ submitted: old, timeoutMin: 600 })], comments: [], nowMs: Date.now() })[0].status).toBe('sent');
  });
  it('OR-16: a targeted verification is the review round of the correction, not a fresh cycle', () => {
    const ex = buildExchanges({ requests: [sub({ type: 'result', request: 'R5-res' }), sub({ type: 'verification', request: 'R5-ver', of: 'R5-res' })], comments: [gh(line('result', 'response', { request: 'R5-res' })), gh(line('verification', 'response', { request: 'R5-ver', of: 'R5-res' }), { id: 2 })], nowMs: Date.now() });
    expect(ex.find((e: any) => e.type === 'verification').reviewRound).toEqual({ of: 'R5-res', fresh: false });
    expect(scopeRounds(ex)).toEqual({ 'R5-res': { reviews: 1, verifications: 1, exceeds: false } });
    const two = [...ex, { ...ex.find((e: any) => e.type === 'verification'), request: 'R5-ver2' }];
    expect(scopeRounds(two)['R5-res'].exceeds).toBe(true);
  });
});

describe('one in flight (checked at submission)', () => {
  const now = Date.now(), recent = new Date(now - 60e3).toISOString(), old = new Date(now - 5 * 3600e3).toISOString();
  const sent = (o: any = {}) => ({ ...req('plan', o), packet: 'p', submitted: recent });
  const lp = (o: any = {}) => ({ structured: true, file: 'research/chatgpt/L-review-packet-x.md', report: 'research/x.md', at: recent, ...o });
  it('an open typed request counts; answered, superseded and timed-out ones do not', () => {
    expect(X.inFlight({ requests: [sent()], comments: [], nowMs: now })).toHaveLength(1);
    expect(X.inFlight({ requests: [sent()], comments: [gh(line('plan'))], nowMs: now })).toHaveLength(0);
    expect(X.inFlight({ requests: [sent({ seq: 1 }), sent({ seq: 2, supersedes: 1 })], comments: [], nowMs: now })).toHaveLength(1);
    expect(X.inFlight({ requests: [{ ...sent(), submitted: old }], comments: [], nowMs: now })).toHaveLength(0);
  });
  it('an unanswered legacy packet inside the window counts; an old one (blocked) or a replied/variant-reviewed one does not', () => {
    expect(X.inFlight({ requests: [], comments: [], legacyPackets: [lp()], nowMs: now })).toHaveLength(1);
    expect(X.inFlight({ requests: [], comments: [], legacyPackets: [lp({ at: old })], nowMs: now })).toHaveLength(0);
    expect(X.inFlight({ requests: [], comments: [gh('<!-- yourarium-review report=research/x.md revision=abcdef1234 implementation=1234567890ab -->')], legacyPackets: [lp()], nowMs: now })).toHaveLength(0);
    expect(X.inFlight({ requests: [], comments: [gh('<!-- chatgpt-review: report=research/x.md -->')], legacyPackets: [lp()], nowMs: now })).toHaveLength(0);
  });
});

describe('coordinator resumption (documented rule)', () => {
  it('reads the coordinator of record from the HANDOFF line', () => {
    expect(coordinatorOfRecord('x\nCoordinator of record: Coordinator 41 (since 2026-12-15)\ny')).toBe('Coordinator 41');
    expect(coordinatorOfRecord('no line')).toBeNull();
  });
  it('a plan request resumes the launcher and names the coordinator of record as owner; a result names the launching lane', () => {
    expect(resumeInfo({ type: 'plan', lane: 'IMP1', coordinator: 'Coordinator 41' })).toMatchObject({ wakes: 'IMP1', owner: 'Coordinator 41' });
    expect(resumeInfo({ type: 'result', lane: 'IMP1', coordinator: 'Coordinator 41' })).toMatchObject({ wakes: 'IMP1', owner: 'IMP1' });
    expect(resumeInfo({ type: 'plan', lane: null, coordinator: null }).owner).toMatch(/unknown/);
  });
});

// ---------------- scratch end-to-end: local bare origin + stubbed fetch (PR #3 comments only). No network, no PR, no real watcher. ----------------
const BASH = process.platform === 'win32' && existsSync('C:/Program Files/Git/bin/bash.exe') ? 'C:/Program Files/Git/bin/bash.exe' : 'bash';
const haveBash = spawnSync(BASH, ['-c', 'echo ok'], { encoding: 'utf8' }).stdout?.trim() === 'ok';
describe.skipIf(!haveBash)('scratch end-to-end (local bare origin, stubbed PR comments)', { timeout: 180000 }, () => {
  const root = mkdtempSync(join(tmpdir(), 'gb-exch-'));
  const work = join(root, 'work'), origin = join(root, 'origin.git'), tmpd = join(root, 'tmp'), cf = join(root, 'comments.json');
  const stub = pathToFileURL(resolve(__dirname, 'fixtures/exchange-fetch-stub.mjs')).href;
  const sh: Record<string, string> = {};
  const git = (args: string[], cwd = work) => { const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'core.autocrlf=false', ...args], { cwd, encoding: 'utf8' }); if (r.status !== 0 && !/^(clone|init)/.test(args[0])) throw new Error(args.join(' ') + ': ' + r.stderr); return (r.stdout || '').trim(); };
  const env = (comments: any[] = []) => { writeFileSync(cf, JSON.stringify(comments)); return { ...process.env, NODE_OPTIONS: `--import ${stub}`, FAKE_COMMENTS: cf, TMP: tmpd, TEMP: tmpd, TMPDIR: tmpd, GIT_TERMINAL_PROMPT: '0' }; };
  const run = (cmd: string, args: string[], comments: any[] = []) => spawnSync(cmd, args, { cwd: work, env: env(comments), encoding: 'utf8', timeout: 100000 });
  const last = (r: any) => JSON.parse(String(r.stdout).trim().split('\n').pop());
  const ghc = (id: number, body: string, app = 'chatgpt-codex-connector', login = 'nathangoughreed-star') => ({ id, created_at: '2026-12-15T10:00:00Z', body, performed_via_github_app: app ? { slug: app } : null, user: { login: login } });
  const submit = (args: string[], comments: any[] = [], serial = false) => run(BASH, ['scripts/review-submit.sh', '--timeout-min', '0', '--poll-s', '30', ...(serial ? [] : ['--no-serial', '1']), ...args], comments);
  const watchX = (type: string, request: string, seq: number, bindsStr: string, comments: any[] = [], extra: string[] = []) => run('node', ['scripts/dep-watch.mjs', 'exchange', '--job', 'yourarium', '--type', type, '--request', request, '--seq', String(seq), '--binds', bindsStr, '--lane', 'IMP1', '--timeout-min', '0', ...extra], comments);
  const packets = () => { git(['fetch', '-q', 'origin', 'review/wi1-pilot']); return git(['ls-tree', '--name-only', 'origin/review/wi1-pilot', 'research/chatgpt/']).split('\n'); };
  const resp = (type: string, request: string, seq: number, bindsStr: string, verdict = 'approved', of = '') => `<!-- swp-exchange v=1 role=response job=yourarium type=${type} request=${request} seq=${seq} binds=${bindsStr}${of ? ' of=' + of : ''} verdict=${verdict} -->`;

  beforeAll(() => {
    mkdirSync(tmpd, { recursive: true });
    git(['init', '-q', '--bare', '-b', 'main', origin], root);
    git(['clone', '-q', origin, work], root);
    mkdirSync(join(work, 'scripts/lib'), { recursive: true }); mkdirSync(join(work, 'research/chatgpt'), { recursive: true }); mkdirSync(join(work, 'src'), { recursive: true });
    for (const f of ['current-sync-lib.mjs', 'current-sync.mjs', 'dep-watch.mjs', 'review-submit.sh', 'lib/exchange.mjs']) copyFileSync(resolve(__dirname, '../scripts', f), join(work, 'scripts', f));
    writeFileSync(join(work, 'research/chatgpt/current.json'), JSON.stringify({ entries: {} })); writeFileSync(join(work, 'research/chatgpt/lanes.json'), JSON.stringify({ lanes: [] }));
    writeFileSync(join(work, 'HANDOFF.md'), '# x\n\nCoordinator of record: Coordinator 99 (since 2026-12-15)\n');
    git(['checkout', '-q', '-B', 'main']); git(['add', '-A']); git(['commit', '-q', '-m', 'base']); sh.C0 = git(['rev-parse', 'HEAD']);
    writeFileSync(join(work, 'research/plan.md'), 'plan v1\n'); git(['add', '-A']); git(['commit', '-q', '-m', 'plan']); sh.PLAN = git(['rev-parse', 'HEAD']);
    writeFileSync(join(work, 'src/code.txt'), 'impl\n'); git(['add', '-A']); git(['commit', '-q', '-m', 'impl']); sh.IMPL = git(['rev-parse', 'HEAD']);
    writeFileSync(join(work, 'research/report.md'), 'report v1\n'); git(['add', '-A']); git(['commit', '-q', '-m', 'report']); sh.REP = git(['rev-parse', 'HEAD']);
    git(['push', '-q', 'origin', 'main']);
    git(['checkout', '-q', '--orphan', 'review/wi1-pilot']); git(['rm', '-rfq', '.']); mkdirSync(join(work, 'research/chatgpt'), { recursive: true }); writeFileSync(join(work, 'research/chatgpt/README.md'), 'review branch\n');
    git(['add', '-A']); git(['commit', '-q', '-m', 'review branch']); git(['push', '-q', 'origin', 'review/wi1-pilot']); git(['checkout', '-q', 'main']);
  }, 60000);
  afterAll(() => { try { rmSync(root, { recursive: true, force: true }); } catch { /* ignore */ } });

  it('legacy review-submit.sh still submits a result packet and the legacy watcher matches its marker (and ignores it when quoted)', () => {
    const r = submit(['--lane', 'L1', '--report', 'research/report.md', '--impl', sh.IMPL, '--req', 'R9', '--ask', 'q1|q2']);
    expect(r.status, r.stderr).toBe(2); expect(last(r)).toMatchObject({ kind: 'review', status: 'timeout' });
    const pk = packets().filter(p => /L1-review-packet-/.test(p)); expect(pk.length).toBe(1);
    const text = git(['show', `origin/review/wi1-pilot:${pk[0]}`]); expect(text).toContain(`yourarium-review report=research/report.md revision=${sh.REP} implementation=${sh.IMPL}`);
    const lm = `<!-- yourarium-review report=research/report.md revision=${sh.REP} implementation=${sh.IMPL} -->`;
    const watch = (c: any[]) => run('node', ['scripts/dep-watch.mjs', 'review', '--report', 'research/report.md', '--revision', sh.REP, '--impl', sh.IMPL, '--timeout-min', '0'], c);
    expect(watch([ghc(1, lm)]).status).toBe(0);
    expect(watch([ghc(1, '> ' + lm)]).status).toBe(2);
    expect(watch([ghc(1, lm, '')]).status).toBe(2); // untrusted author
  });

  it('current-sync classifies legacy markers: packet-identified vs ambiguous; ambiguous never raises COMPLETE', () => {
    writeFileSync(join(work, 'research/chatgpt/current.json'), JSON.stringify({ entries: { R9: { stage: 'implementing', next: 'chatgpt', state: 'chatgpt-review', action: `ChatGPT review of research/report.md impl ${sh.IMPL.slice(0, 10)}`, evidence: [], note: '', verified: new Date().toISOString() } } }));
    const ident = `<!-- yourarium-review report=research/report.md revision=${sh.REP} implementation=${sh.IMPL} -->`;
    const amb = `<!-- yourarium-review report=research/report.md revision=${sh.REP} implementation=deadbeefdeadbeef -->`;
    let j = JSON.parse(run('node', ['scripts/current-sync.mjs', '--json'], [ghc(1, ident), ghc(2, amb)]).stdout);
    expect(j.reviews.map((x: any) => x.class).sort()).toEqual(['ambiguous', 'historical-identified']);
    expect(j.flags.some((f: any) => /COMPLETE/.test(f.text))).toBe(true);
    j = JSON.parse(run('node', ['scripts/current-sync.mjs', '--json'], [ghc(2, amb)]).stdout);
    expect(j.reviews[0].class).toBe('ambiguous');
    expect(j.flags.some((f: any) => /COMPLETE/.test(f.text))).toBe(false);
    expect(j.flags.some((f: any) => /AMBIGUOUS/.test(f.text))).toBe(true);
  });

  it('typed plan request: submits a typed packet, its own marker/template are never verdicts, only a plan response from the trusted app validates', () => {
    const r = submit(['--lane', 'IMP1', '--report', 'research/plan.md', '--type', 'plan', '--request', 'R383-plan-1', '--base', sh.C0, '--req', 'R383', '--ask', 'is the plan sound?']);
    expect(r.status, r.stderr).toBe(2);
    const j = last(r); expect(j).toMatchObject({ kind: 'exchange', type: 'plan', request: 'R383-plan-1', seq: 1, key: 'yourarium/plan/R383-plan-1', blocked: true });
    expect(j.resume).toMatchObject({ wakes: 'IMP1', owner: 'Coordinator 99' });
    const pk = packets().find(p => /exchange-packet-plan-R383-plan-1-s1/.test(p))!; expect(pk).toBeTruthy();
    const text = git(['show', `origin/review/wi1-pilot:${pk}`]);
    const parsed = parseBody(text); expect(parsed.exchange).toHaveLength(1); expect(parsed.exchange[0]).toMatchObject({ role: 'request', type: 'plan', binds: { plan: sh.PLAN, base: sh.C0 }, report: 'research/plan.md' });
    expect(text).toContain('role=response'); // the template is printed, in a code span the parser ignores
    const reqMarker = text.split('\n').find(l => /role=request/.test(l))!;
    const bindsStr = `plan:${sh.PLAN},base:${sh.C0}`;
    // exit 0: the right reply
    const ok = watchX('plan', 'R383-plan-1', 1, bindsStr, [ghc(7, 'Reviewed.\n\n' + resp('plan', 'R383-plan-1', 1, bindsStr))]);
    expect(ok.status, ok.stderr).toBe(0); expect(last(ok)).toMatchObject({ status: 'satisfied', verdict: 'approved', resume: { owner: 'Coordinator 99', wakes: 'IMP1' } });
    // exit 2: quoted request marker, bare request marker, template, wrong type (result reply, same id and path), wrong base, untrusted author
    expect(watchX('plan', 'R383-plan-1', 1, bindsStr, [ghc(7, '> ' + reqMarker)]).status).toBe(2);
    expect(watchX('plan', 'R383-plan-1', 1, bindsStr, [ghc(7, reqMarker)]).status).toBe(2);
    expect(watchX('plan', 'R383-plan-1', 1, bindsStr, [ghc(7, resp('result', 'R383-plan-1', 1, `report:${sh.PLAN},impl:${sh.C0}`))]).status).toBe(2);
    const wrong = watchX('plan', 'R383-plan-1', 1, bindsStr, [ghc(7, resp('plan', 'R383-plan-1', 1, `plan:${sh.PLAN},base:${sh.IMPL}`))]); expect(wrong.status).toBe(2); expect(last(wrong).lastReply).toMatchObject({ status: 'response' });
    expect(watchX('plan', 'R383-plan-1', 1, bindsStr, [ghc(7, resp('plan', 'R383-plan-1', 1, bindsStr), '')]).status).toBe(2);
  });

  it('state export: exchanges[] shows the typed request, its validation, and a plan reply never closes the result review of the same row', () => {
    writeFileSync(join(work, 'research/chatgpt/current.json'), JSON.stringify({ entries: { R383: { stage: 'implementing', next: 'chatgpt', state: 'chatgpt-review', action: `ChatGPT review of research/plan.md impl ${sh.IMPL.slice(0, 10)}`, evidence: [], note: '', verified: new Date().toISOString() } } }));
    const bindsStr = `plan:${sh.PLAN},base:${sh.C0}`;
    let j = JSON.parse(run('node', ['scripts/current-sync.mjs', '--json'], []).stdout);
    expect(j.exchanges).toHaveLength(1); expect(j.exchanges[0]).toMatchObject({ type: 'plan', request: 'R383-plan-1', seq: 1, status: 'sent', report: 'research/plan.md' });
    expect(j.flags.some((f: any) => f.kind === 'missed-transition' && /exchange yourarium\/plan\/R383-plan-1/.test(f.text))).toBe(true);
    j = JSON.parse(run('node', ['scripts/current-sync.mjs', '--json'], [ghc(7, resp('plan', 'R383-plan-1', 1, bindsStr))]).stdout);
    expect(j.exchanges[0]).toMatchObject({ status: 'validated', verdict: 'approved' });
    expect(j.flags.some((f: any) => /COMPLETE/.test(f.text))).toBe(false); // case I of the PR15 probe: the plan reply no longer completes a row waiting on a result review
    j = JSON.parse(run('node', ['scripts/current-sync.mjs', '--json'], [ghc(7, '> ' + git(['show', `origin/review/wi1-pilot:${packets().find(p => /exchange-packet-plan/.test(p))}`]).split('\n').find(l => /role=request/.test(l)))]).stdout);
    expect(j.exchanges[0].status).toBe('sent'); // quoted marker: still not a verdict
  });

  it('duplicate is refused (exit 5); supersede makes seq 2, and the seq 1 watcher exits 4', () => {
    const before = packets().length;
    const dup = submit(['--lane', 'IMP1', '--report', 'research/plan.md', '--type', 'plan', '--request', 'R383-plan-1', '--base', sh.C0, '--req', 'R383']);
    expect(dup.status).toBe(5); expect(packets().length).toBe(before);
    const sup = submit(['--lane', 'IMP1', '--report', 'research/plan.md', '--type', 'plan', '--request', 'R383-plan-1', '--base', sh.C0, '--req', 'R383', '--supersedes', '1']);
    expect(sup.status, sup.stderr).toBe(2); expect(last(sup).seq).toBe(2);
    const pk2 = packets().find(p => /R383-plan-1-s2/.test(p))!; expect(pk2).toBeTruthy();
    expect(parseBody(git(['show', `origin/review/wi1-pilot:${pk2}`])).exchange[0]).toMatchObject({ seq: 2, supersedes: 1 });
    const old = watchX('plan', 'R383-plan-1', 1, `plan:${sh.PLAN},base:${sh.C0}`);
    expect(old.status).toBe(4); expect(last(old)).toMatchObject({ status: 'impossible', why: expect.stringMatching(/superseded/) });
    const bindsStr = `plan:${sh.PLAN},base:${sh.C0}`;
    const j = JSON.parse(run('node', ['scripts/current-sync.mjs', '--json'], [ghc(7, resp('plan', 'R383-plan-1', 1, bindsStr))]).stdout);
    expect(j.exchanges.find((e: any) => e.seq === 1)).toMatchObject({ status: 'blocked' });
    expect(j.exchanges.find((e: any) => e.seq === 2).status).toBe('response'); // recorded, does not validate seq 2
  });

  it('one typed request in flight per transport (exit 5 transport-busy), but the same request may take over with a new seq', () => {
    const lockf = join(tmpd, 'gb-exchange-transport-review-pr.lock');
    writeFileSync(lockf, `${process.pid} 2026-12-15T10:00:00Z yourarium/result/OTHER`);
    const busy = watchX('plan', 'R383-plan-1', 2, `plan:${sh.PLAN},base:${sh.C0}`);
    expect(busy.status).toBe(5); expect(last(busy)).toMatchObject({ status: 'transport-busy', heldBy: 'yourarium/result/OTHER' });
    writeFileSync(lockf, `${process.pid} 2026-12-15T10:00:00Z yourarium/plan/R383-plan-1`);
    expect(watchX('plan', 'R383-plan-1', 2, `plan:${sh.PLAN},base:${sh.C0}`).status).toBe(2); // took over, timed out
    rmSync(lockf, { force: true });
  });

  it('every other type submits with its own binds; result takes the explicit landed alias; verification needs of/correction', () => {
    const cases: [string[], string][] = [
      [['--type', 'research', '--request', 'R383-res-1', '--report', 'research/plan.md'], `brief:${sh.PLAN}`],
      [['--type', 'investigation', '--request', 'R383-inv-1', '--report', 'research/plan.md', '--base', sh.C0], `brief:${sh.PLAN},baseline:${sh.C0}`],
      [['--type', 'result', '--request', 'R383-rev-1', '--report', 'research/report.md', '--impl', sh.IMPL, '--landed', sh.REP], `report:${sh.REP},impl:${sh.IMPL}`],
      [['--type', 'verification', '--request', 'R383-ver-1', '--correction', sh.IMPL, '--of', 'R383-rev-1'], `correction:${sh.IMPL}`],
    ];
    for (const [args, b] of cases) {
      const r = submit(['--lane', 'IMP1', '--req', 'R383', ...args]); expect(r.status, args.join(' ') + r.stderr).toBe(2);
      const j = last(r); expect(j.type).toBe(args[1]); expect(j.seq).toBe(1);
      const m = packets().find(p => p.includes(`exchange-packet-${args[1]}-${args[3]}-s1`))!; const mk = parseBody(git(['show', `origin/review/wi1-pilot:${m}`])).exchange[0];
      expect(Object.entries(mk.binds).map(([k, v]) => `${k}:${v}`).join(',')).toBe(b);
    }
    expect(submit(['--lane', 'IMP1', '--req', 'R383', '--type', 'plan', '--request', 'R383-plan-2', '--report', 'research/plan.md']).status).toBe(6); // plan without --base
    expect(submit(['--lane', 'IMP1', '--req', 'R383', '--type', 'bogus', '--request', 'R383-x', '--report', 'research/plan.md']).status).toBe(6);
    // a verification reply satisfies only the verification, naming what it answers
    const exitV = watchX('verification', 'R383-ver-1', 1, `correction:${sh.IMPL}`, [ghc(8, resp('verification', 'R383-ver-1', 1, `correction:${sh.IMPL}`, 'approved', 'R383-rev-1'))], ['--of', 'R383-rev-1']);
    expect(exitV.status, exitV.stderr).toBe(0); expect(last(exitV).resume.owner).toBe('Coordinator 99');
    expect(watchX('result', 'R383-rev-1', 1, `report:${sh.REP},impl:${sh.IMPL}`, [ghc(8, resp('verification', 'R383-ver-1', 1, `correction:${sh.IMPL}`, 'approved', 'R383-rev-1'))]).status).toBe(2);
  });

  it('serial submission: with a request still in flight a typed submit is BLOCKED (exit 2), nothing is pushed, nothing resent', () => {
    const before = packets().length;
    const r = submit(['--lane', 'IMP1', '--req', 'R383', '--type', 'research', '--request', 'R383-res-burst', '--report', 'research/plan.md'], [], true);
    expect(r.status).toBe(2); expect(r.stderr).toMatch(/BLOCKED/); expect(packets().length).toBe(before);
  });

  it('exit wakes the launcher: a detached watcher is a plain background job whose exit code and last stdout line carry the result', async () => {
    const { spawn } = await import('node:child_process');
    const bindsStr = `plan:${sh.PLAN},base:${sh.C0}`;
    const child = spawn('node', ['scripts/dep-watch.mjs', 'exchange', '--job', 'yourarium', '--type', 'plan', '--request', 'R383-plan-1', '--seq', '2', '--binds', bindsStr, '--lane', 'IMP1', '--timeout-min', '5', '--poll-s', '30'], { cwd: work, env: env([ghc(9, resp('plan', 'R383-plan-1', 2, bindsStr, 'changes-requested'))]) });
    let out = ''; child.stdout.on('data', d => { out += d; });
    const code: number = await new Promise(res => child.on('exit', c => res(c as number)));
    expect(code).toBe(0); expect(JSON.parse(out.trim().split('\n').pop()!)).toMatchObject({ status: 'satisfied', verdict: 'changes-requested', resume: { wakes: 'IMP1', owner: 'Coordinator 99' } });
  }, 60000);
});
