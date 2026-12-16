// @ts-nocheck -- node-only test (spawns git/bash/node against a scratch repo); this project's tsconfig has no node types, vitest does not type-check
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
const binds: Record<string, Record<string, string>> = { research: { brief: A }, investigation: { brief: A, baseline: B }, 'plan-review': { plan: A, base: B }, 'result-review': { report: A, impl: I }, verification: { findings: 'F1', correction: I, of: 'X0' } };
const baseMarker = (type: string, role = 'response', over: any = {}) => ({ role, job: 'yourarium', type, request: 'X1', seq: 1, binds: binds[type], verdict: role === 'response' ? (type === 'research' ? 'info' : 'accept') : null, report: null, supersedes: null, landed: null, ...over });
const line = (type: string, role = 'response', over: any = {}) => formatMarker(baseMarker(type, role, over));
const req = (type: string, over: any = {}) => buildRequest({ job: 'yourarium', type, request: 'X1', seq: 1, binds: binds[type], ...over }).marker;
const gh = (body: string, o: any = {}) => commentFromGithub({ id: o.id ?? 1, created_at: o.at ?? '2030-01-01T00:00:00Z', body, performed_via_github_app: o.app === null ? null : { slug: o.app ?? 'chatgpt-codex-connector' }, user: o.author === null ? null : { login: o.author ?? 'nathangoughreed-star' } }, o.issue ?? 3);
const verdictOf = (m: any) => m?.status ?? null;

describe('marker grammar', () => {
  it('parses request and response, attributes in any order', () => {
    const l = line('plan-review').replace('<!-- swp-exchange v=1 job=yourarium type=plan-review', '<!-- swp-exchange type=plan-review job=yourarium role=response v=1');
    const p = parseBody(l);
    expect(p.malformed).toEqual([]);
    expect(p.exchange[0]).toMatchObject({ role: 'response', type: 'plan-review', key: 'yourarium/plan-review/X1', binds: { plan: A, base: B } });
  });
  it('unknown type, missing bind, extra bind, short revision, duplicate/unknown attribute are all malformed (never matched)', () => {
    const bad = [
      line('plan-review').replace('type=plan', 'type=planning'),
      line('plan-review').replace(`,base:${B}`, ''),
      line('plan-review').replace('plan:', 'extra:x,plan:').replace('extra:x,', `result:${A},`),
      line('plan-review').replace(`plan:${A}`, 'plan:abc'),
      line('plan-review').replace('seq=1', 'seq=1 seq=2'),
      line('plan-review').replace('seq=1', 'seq=1 phase=plan'),
      line('plan-review').replace('verdict=accept', ''),
      line('plan-review', 'request', { verdict: 'accept' }),
      line('plan-review', 'response', { report: '../etc/passwd' }),
    ];
    for (const b of bad) { const p = parseBody(b); expect(p.exchange, b).toEqual([]); expect(p.malformed.length, b).toBe(1); }
  });
  it('a marker not on its own line is malformed', () => {
    const p = parseBody(`LGTM ${line('plan-review')} thanks`);
    expect(p.exchange).toEqual([]); expect(p.malformed[0].reason).toMatch(/line of its own/);
  });
  it('markers in quotes, code spans, fences and indented code are invisible', () => {
    const l = line('plan-review');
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
    const a = buildRequest({ job: 'yourarium', type: 'plan-review', request: 'R383-plan-1', seq: 1, binds: binds['plan-review'] }).marker;
    const b = buildRequest({ job: 'yourarium', type: 'plan-review', request: 'R383-plan-1', seq: 1, binds: binds['plan-review'], report: 'research/anything/else.md' }).marker;
    expect(a.key).toBe(b.key); expect(a.key).toBe(requestKey('yourarium', 'plan-review', 'R383-plan-1'));
    const reply = gh(line('plan-review', 'response', { request: 'R383-plan-1' }));
    expect(verdictOf(matchResponse([reply], a))).toBe('validated'); expect(verdictOf(matchResponse([reply], b))).toBe('validated');
    expect(() => buildRequest({ job: 'yourarium', type: 'plan-review', request: 'R1', binds: binds['plan-review'], report: '/abs/path.md' })).toThrow();
  });
  it('response template is never a verdict (a code span, and carries no concrete verdict)', () => {
    const t = responseTemplate(req('result-review'));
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
    const resultReq = req('result-review', { report: path, binds: { report: A, impl: I } });
    const planReq = req('plan-review', { report: path, binds: { plan: A, base: B } });
    const planReply = gh(line('plan-review', 'response', { report: path, binds: { plan: A, base: B } }));
    const resultReply = gh(line('result-review', 'response', { report: path, binds: { report: A, impl: I } }));
    expect(matchResponse([planReply], resultReq)).toBeNull();
    expect(matchResponse([resultReply], planReq)).toBeNull();
    expect(verdictOf(matchResponse([planReply], planReq))).toBe('validated');
    expect(verdictOf(matchResponse([resultReply], resultReq))).toBe('validated');
    // same request id on purpose: the type is part of the key
    expect(requestKey('j', 'plan-review', 'R1')).not.toBe(requestKey('j', 'result-review', 'R1'));
  });
  it('an investigation never satisfies a plan or result gate', () => {
    const inv = gh(line('investigation'));
    expect(matchResponse([inv], req('plan-review'))).toBeNull(); expect(matchResponse([inv], req('result-review'))).toBeNull();
  });
  it('exact revision binding: other revision, other request id, other seq, other job do not validate', () => {
    const r = req('result-review');
    expect(verdictOf(matchResponse([gh(line('result-review'))], r))).toBe('validated');
    expect(matchResponse([gh(line('result-review', 'response', { binds: { report: A, impl: I2 } }))], r)).toMatchObject({ status: 'response', why: expect.stringMatching(/impl differs/) });
    expect(matchResponse([gh(line('result-review', 'response', { binds: { report: B, impl: I } }))], r)).toMatchObject({ status: 'response', why: expect.stringMatching(/report differs/) });
    expect(matchResponse([gh(line('result-review', 'response', { request: 'X2' }))], r)).toBeNull();
    expect(matchResponse([gh(line('result-review', 'response', { seq: 2 }))], r)?.status).toBe('response');
    expect(matchResponse([gh(line('result-review', 'response', { job: 'other' }))], r)).toBeNull();
  });
  it('E1: typed revisions are FULL 40-hex shas and match only when equal: 12 and 39 hex are malformed in a reply, a request with a short sha is refused, a different full sha does not match', () => {
    const r = req('result-review');
    for (const n of [8, 11, 12, 39]) { const short = line('result-review').replace(`impl:${I}`, `impl:${I.slice(0, n)}`); expect(parseBody(short).exchange, String(n)).toEqual([]); expect(matchResponse([gh(short)], r), String(n)).toBeNull(); }
    const forged = line('result-review').replace(`impl:${I}`, `impl:${'3'.repeat(40)}`);
    expect(matchResponse([gh(forged)], r)?.status).toBe('response');
    expect(verdictOf(matchResponse([gh(line('result-review'))], r))).toBe('validated');
    expect(() => buildRequest({ job: 'y', type: 'result-review', request: 'X', binds: { report: A, impl: 'abc' } })).toThrow();
    expect(() => buildRequest({ job: 'y', type: 'result-review', request: 'X', binds: { report: A, impl: I.slice(0, 12) } })).toThrow();
    expect(() => buildRequest({ job: 'y', type: 'result-review', request: 'X', binds: { report: A, impl: I }, landed: Q.slice(0, 12) })).toThrow();
  });
  it('no ancestor test: a descendant implementation is not equal; ONLY the explicit landed alias (same content) is', () => {
    const r = req('result-review', { landed: Q });
    const viaCode = gh(line('result-review', 'response', { binds: { report: A, impl: I } }));
    const viaQueue = gh(line('result-review', 'response', { binds: { report: A, impl: Q } }));
    const other = gh(line('result-review', 'response', { binds: { report: A, impl: I2 } }));
    expect(verdictOf(matchResponse([viaCode], r))).toBe('validated'); expect(verdictOf(matchResponse([viaQueue], r))).toBe('validated');
    expect(matchResponse([other], r)?.status).toBe('response');
    expect(matchResponse([viaQueue], req('result-review'))?.status).toBe('response'); // no alias declared -> no match
    expect(parseBody(line('plan-review', 'request', { landed: Q })).exchange).toEqual([]); // landed is for result only
    expect(matchResponse([gh(line('result-review', 'response', { binds: { report: Q, impl: I } }))], r)?.status).toBe('response'); // alias never applies to the report bind
  });
  it('trusted author only: untrusted app, no app, other PR', () => {
    const r = req('plan-review');
    for (const o of [{ app: null }, { app: 'some-other-app' }, { issue: 2 }]) expect(matchResponse([gh(line('plan-review'), o)], r), JSON.stringify(o)).toBeNull();
  });
  it('trusted AUTHOR too (QA-17 a): another user running the same connector, or no author, does not pass', () => {
    const r = req('plan-review'), lm = '<!-- yourarium-review report=research/x.md revision=abcdef1234 implementation=1234567890ab -->';
    for (const o of [{ author: 'someone-else' }, { author: null }]) {
      expect(matchResponse([gh(line('plan-review'), o)], r), JSON.stringify(o)).toBeNull();
      expect(exactReviewMatch([gh(lm, o)], { report: 'research/x.md', revision: 'abcdef12', implementation: '12345678' }), JSON.stringify(o)).toBeNull();
      expect(reviewVerdict([gh(lm, o)], { report: 'research/x.md', currentBlob: 'B', currentRevisionBlob: () => 'B', implShas: [], sources: { github: 'ok' } }).status).toBe('none');
    }
    expect(verdictOf(matchResponse([gh(line('plan-review'), { author: 'NathanGoughReed-Star' })], r))).toBe('validated'); // login compare is case-insensitive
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
    expect(matchResponse([gh(line('plan-review', 'response', { job: 'other-job' }))], req('plan-review'))).toBeNull();
    expect(matchResponse([gh(formatMarker({ ...baseMarker('plan-review', 'request'), timeoutMin: 240 }))], req('plan-review'))).toBeNull();
  });
  it('verification binds findings, correction and the request it answers (of)', () => {
    const r = req('verification');
    expect(verdictOf(matchResponse([gh(line('verification'))], r))).toBe('validated');
    expect(matchResponse([gh(line('verification', 'response', { binds: { findings: 'F1', correction: I, of: 'OTHER' } }))], r)).toMatchObject({ status: 'response', why: expect.stringMatching(/of differs/) });
    expect(matchResponse([gh(line('verification', 'response', { binds: { findings: 'F2', correction: I, of: 'X0' } }))], r)?.status).toBe('response');
  });
});

describe('amendment 2: a quoted request marker is never a reviewer verdict', () => {
  const r = req('plan-review');
  const requestLine = formatMarker({ ...baseMarker('plan-review', 'request'), timeoutMin: 240 });
  it('a reviewer quoting the packet request marker (blockquote, inline code, fence, indented) does not satisfy', () => {
    for (const body of [`> ${requestLine}\nLooks fine.`, `Per \`${requestLine}\` it is fine.`, '```html\n' + requestLine + '\n```\nfine', '    ' + requestLine]) expect(matchResponse([gh(body)], r), body).toBeNull();
  });
  it('an unquoted request-role marker is not a response; neither is the printed template', () => {
    expect(matchResponse([gh(requestLine)], r)).toBeNull();
    expect(matchResponse([gh(responseTemplate(r))], r)).toBeNull();
    expect(matchResponse([gh('Reply:\n`' + responseTemplate(r) + '`')], r)).toBeNull();
  });
  it('a quoted RESPONSE marker is not a verdict either; only the reviewer own line is', () => {
    expect(matchResponse([gh('> ' + line('plan-review'))], r)).toBeNull();
    expect(verdictOf(matchResponse([gh('Verdict below.\n\n' + line('plan-review'))], r))).toBe('validated');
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
    const r = { ...req('result-review', { report: 'research/x.md' }), submitted: new Date().toISOString() };
    const legacyComment = gh('<!-- yourarium-review report=research/x.md revision=aaaaaaaa1111 implementation=11111111aaaa -->');
    expect(matchResponse([legacyComment], r)).toBeNull();
    const ex = buildExchanges({ requests: [r], comments: [legacyComment], legacy: [{ ...marker, class: 'ambiguous' }], nowMs: Date.now() });
    expect(ex[0]).toMatchObject({ status: 'ambiguous', type: 'result-review' });
    const ex2 = buildExchanges({ requests: [r], comments: [legacyComment], legacy: [{ ...marker, class: 'historical-identified' }], nowMs: Date.now() });
    expect(ex2[0].status).toBe('sent'); // identified history stays history; it does not close a typed request
  });
});

describe('exchange state: duplicate, supersede, timeout, rounds', () => {
  const sub = (o: any = {}) => ({ ...req(o.type || 'plan-review', o), packet: 'p', submitted: o.submitted || new Date().toISOString() });
  it('status sequence: sent, response (stale reply), validated', () => {
    const r = sub();
    expect(buildExchanges({ requests: [r], comments: [], nowMs: Date.now() })[0].status).toBe('sent');
    expect(buildExchanges({ requests: [r], comments: [gh(line('plan-review', 'response', { binds: { plan: B, base: B } }))], nowMs: Date.now() })[0]).toMatchObject({ status: 'response' });
    expect(buildExchanges({ requests: [r], comments: [gh(line('plan-review'))], nowMs: Date.now() })[0]).toMatchObject({ status: 'validated', verdict: 'accept' });
  });
  it('due: a request with no submission yet', () => {
    expect(buildExchanges({ requests: [{ ...req('plan-review'), packet: null, submitted: null }], comments: [], nowMs: Date.now() })[0].status).toBe('due');
  });
  it('supersede: a reply to the superseded seq is recorded but satisfies nothing; the new seq needs its own reply', () => {
    const r1 = sub({ seq: 1 }), r2 = sub({ seq: 2, supersedes: 'X1:1' });
    const stale = gh(line('plan-review', 'response', { seq: 1 }));
    let ex = buildExchanges({ requests: [r1, r2], comments: [stale], nowMs: Date.now() });
    expect(ex.find((e: any) => e.seq === 1)).toMatchObject({ status: 'blocked', reason: expect.stringMatching(/superseded by seq 2/), response: { validated: true } });
    expect(ex.find((e: any) => e.seq === 1).status).not.toBe('validated');
    expect(ex.find((e: any) => e.seq === 2).status).toBe('sent'); // the old reply is for seq 1: a diagnostic only, seq 2 stays open (R3-03)
    ex = buildExchanges({ requests: [r1, r2], comments: [stale, gh(line('plan-review', 'response', { seq: 2 }), { id: 2 })], nowMs: Date.now() });
    expect(ex.find((e: any) => e.seq === 2).status).toBe('validated');
  });
  it('supersede by another request id of the same type', () => {
    const a = sub({ request: 'R1-a' }), b = sub({ request: 'R1-b', supersedes: 'R1-a:1' });
    expect(buildExchanges({ requests: [a, b], comments: [], nowMs: Date.now() }).find((e: any) => e.request === 'R1-a').status).toBe('blocked');
  });
  it('timeout is BLOCKED (never silently resent); a late valid reply still validates', () => {
    const old = new Date(Date.now() - 5 * 3600e3).toISOString();
    const r = sub({ submitted: old });
    expect(buildExchanges({ requests: [r], comments: [], nowMs: Date.now() })[0]).toMatchObject({ status: 'blocked', reason: expect.stringMatching(/timeout after 240 min/) });
    expect(buildExchanges({ requests: [r], comments: [gh(line('plan-review'))], nowMs: Date.now() })[0].status).toBe('validated');
    expect(buildExchanges({ requests: [sub({ submitted: old, timeoutMin: 600 })], comments: [], nowMs: Date.now() })[0].status).toBe('sent');
  });
  it('OR-16: a targeted verification is the review round of the correction, not a fresh cycle', () => {
    const ex = buildExchanges({ requests: [sub({ type: 'result-review', request: 'R5-res' }), sub({ type: 'verification', request: 'R5-ver', binds: { findings: 'F1', correction: I, of: 'R5-res' } })], comments: [gh(line('result-review', 'response', { request: 'R5-res' })), gh(line('verification', 'response', { request: 'R5-ver', binds: { findings: 'F1', correction: I, of: 'R5-res' } }), { id: 2 })], nowMs: Date.now() });
    expect(ex.find((e: any) => e.type === 'verification').reviewRound).toEqual({ of: 'R5-res', fresh: false });
    expect(scopeRounds(ex)).toEqual({ 'R5-res': { reviews: 1, verifications: 1, exceeds: false } });
    const two = [...ex, { ...ex.find((e: any) => e.type === 'verification'), request: 'R5-ver2' }];
    expect(scopeRounds(two)['R5-res'].exceeds).toBe(true);
  });
});

describe('WORKFLOW 3a verdicts and provenance (QA-17 T6)', () => {
  const rr = req('result-review');
  it('a reply needs verdict accept|action|info; a marker without a verdict is malformed; a research reply is always info', () => {
    for (const v of ['accept', 'action', 'info']) expect(verdictOf(matchResponse([gh(line('result-review', 'response', { verdict: v }))], rr)), v).toBe('validated');
    expect(parseBody(line('result-review').replace(' verdict=accept', '')).malformed).toHaveLength(1);
    expect(parseBody(line('result-review', 'response', { verdict: 'approved' })).exchange).toEqual([]);
    expect(matchResponse([gh(line('research', 'response', { verdict: 'accept' }))], req('research'))).toBeNull();
    expect(parseBody(line('research', 'response', { verdict: 'accept' })).malformed[0].reason).toMatch(/always info/);
    expect(verdictOf(matchResponse([gh(line('research'))], req('research')))).toBe('validated');
  });
  it('the Reply-Marker of the header has no role: a role-less marker is a response; role=request never is', () => {
    expect(line('plan-review')).not.toMatch(/role=/);
    expect(parseBody(line('plan-review')).exchange[0].role).toBe('response');
    expect(parseBody(line('plan-review', 'request')).exchange[0].role).toBe('request');
  });
  it('T6: unrelated comment, another request, wrong author, another channel, app-only, quoted request marker', () => {
    expect(matchResponse([gh('Looks interesting, will check the benchmark.')], rr)).toBeNull();
    expect(matchResponse([gh(line('result-review', 'response', { request: 'OTHER' }))], rr)).toBeNull();
    expect(matchResponse([gh(line('result-review'), { author: 'public-user' })], rr)).toBeNull();
    expect(matchResponse([gh(line('result-review'), { issue: 12 })], rr)).toBeNull();
    expect(matchResponse([gh(line('result-review'), { author: null })], rr)).toBeNull(); // app alone is never provenance
    expect(matchResponse([gh('> ' + formatMarker({ ...baseMarker('result-review', 'request'), timeoutMin: 240 }) + '\nThanks, reviewing.')], rr)).toBeNull();
  });
  it('the SWP-Request header carries every 3a field and a role-less Reply-Marker', () => {
    const h = X.buildHeader(req('plan-review', { report: 'research/x.md' }), { scope: 'R383' });
    for (const f of ['SWP-Request: v=1', 'Job: yourarium', 'Type: plan-review', 'Request: X1', 'Seq: 1    Supersedes: none    Attempt: 1', 'Phase: plan', 'Scope: R383', 'Binds: plan:', 'Procedure:', 'Timeout: 240 minutes', 'Authority: findings are advice', 'Reply-Marker: <!-- swp-exchange v=1 job=yourarium type=plan-review request=X1 seq=1 binds=plan:']) expect(h, f).toContain(f);
    expect(h).toContain('verdict=<accept|action|info>');
    expect(X.buildHeader(req('research')).match(/verdict=<([^>]*)>/)![1]).toBe('info');
  });
});

describe('reviewer claim line (overlapping runs): only a VALID claim is the review-active signal', () => {
  const rq = req('plan-review'), SUB = '2026-12-15T11:00:00Z', NOW = Date.parse('2026-12-15T12:30:00Z');
  const cl = (o: any = {}) => { const x: any = { ...rq, ...o }; return `<!-- swp-exchange-claim v=1 job=${x.job} type=${x.type} request=${x.request} seq=${x.seq} attempt=${x.attempt ?? 1} binds=${Object.entries(x.binds).map(([k, v]) => k + ':' + v).join(',')} -->`; };
  const act = (body: string, o: any = {}, opt: any = {}) => { const c = gh(body, o); c.created = o.at ?? '2026-12-15T12:00:00Z'; return X.reviewActive([c], rq, SUB, { nowMs: NOW, timeoutMin: 240, attempt: 1, ...opt }); };
  it('is never a reply, a verdict or a parse error; quoted claims are invisible; the valid form parses with its binds', () => {
    const p = parseBody(cl()); expect(p.exchange).toEqual([]); expect(p.malformed).toEqual([]); expect(p.legacy).toEqual([]); expect(p.variants).toEqual([]);
    expect(p.claims).toEqual([expect.objectContaining({ valid: true, request: 'X1', seq: 1, attempt: 1, type: 'plan-review', binds: rq.binds })]);
    expect(parseBody('> ' + cl()).claims).toEqual([]);
    expect(matchResponse([gh(cl())], rq)).toBeNull();
    expect(gh(cl() + '\n' + line('plan-review')).exchange).toHaveLength(1);
    expect(parseBody('<!-- swp-exchange-claim request=X1 seq=1 -->').claims).toEqual([{ valid: false }]);
  });
  it('D7: valid claim active; stale, before-request, untrusted, other type/seq/revision, old short form, quoted and prose are not', () => {
    expect(act(cl())).toBe(true);
    expect(act(cl(), {}, { nowMs: Date.parse('2026-12-15T16:01:00Z') })).toBe(false); // older than one timeout
    expect(act(cl(), { at: '2026-12-15T10:59:00Z' })).toBe(false);
    expect(act(cl(), { author: 'public-user' })).toBe(false);
    expect(act(cl({ type: 'result-review', binds: binds['result-review'] }))).toBe(false);
    expect(act(cl({ seq: 2 }))).toBe(false);
    expect(act(cl({ binds: { ...rq.binds, plan: 'c'.repeat(40) } }))).toBe(false);
    expect(act('<!-- swp-exchange-claim request=X1 seq=1 -->')).toBe(false);
    expect(act('> ' + cl())).toBe(false);
    expect(act('Working on X1 now.')).toBe(false);
    expect(act('Request X1 is malformed: missing bind.')).toBe(false); // a prose notice is no signal at all
    expect(act(cl({ binds: { plan: rq.binds.plan.slice(0, 12), base: rq.binds.base } }))).toBe(false); // a short revision is no revision (E1)
    expect(act('<!-- swp-exchange-claim v=1 job=yourarium type=plan-review request=X1 seq=1 binds=' + Object.entries(rq.binds).map(([k, v]) => k + ':' + v).join(',') + ' -->')).toBe(false); // D7a: attempt is required
    expect(act(cl(), {}, { attempt: 2 })).toBe(false); expect(act(cl({ attempt: 2 }), {}, { attempt: 2 })).toBe(true); expect(act(cl({ attempt: 2 }), {}, { attempt: 1 })).toBe(false); // D7l: a claim counts for its own attempt only
    expect(X.reviewActive([Object.assign(gh(cl({ attempt: 2 })), { created: '2026-12-15T12:00:00Z' })], rq, '2026-12-15T12:30:00Z', { nowMs: NOW, timeoutMin: 240, attempt: 2 })).toBe(false); // posted before attempt 2 was announced
  });
  it('a claim never stops the retry: valid -> wait ONE timeout (extended -> retry anyway), anything else -> retry', () => {
    expect(X.reconcile({ req: rq, delivered: true, active: true })).toMatchObject({ action: 'wait' });
    expect(X.reconcile({ req: rq, delivered: true, active: true, extended: true })).toMatchObject({ action: 'reannounce' });
    expect(X.reconcile({ req: rq, delivered: true, active: false, comments: [gh(cl({ seq: 2 }))] })).toMatchObject({ action: 'reannounce' });
    expect(buildExchanges({ requests: [{ ...rq, packet: 'p', submitted: new Date().toISOString() }], comments: [gh(cl())], nowMs: Date.now() })[0].status).toBe('sent');
  });
  it('a swp-exchange-malformed notice from the TRUSTED reviewer stops the retry (own state, operational issue, not escalated); untrusted, other request or other seq does not; never a reply or parse error', () => {
    const note = (o: any = {}, req = 'X1', extra = ' seq=1') => gh(`Request is malformed.\n<!-- swp-exchange-malformed job=yourarium type=plan-review request=${req}${extra} reason=missing-bind-base -->`, o);
    const p = parseBody(note().body); expect(p.exchange).toEqual([]); expect(p.malformed).toEqual([]); expect(p.notices).toEqual([{ job: 'yourarium', type: 'plan-review', request: 'X1', seq: 1, reason: 'missing-bind-base' }]);
    expect(matchResponse([note()], rq)).toBeNull();
    expect(X.reconcile({ req: rq, comments: [note()], delivered: true })).toMatchObject({ action: 'none', state: 'malformed-notice', operationalIssue: true, escalateToNathan: false });
    expect(X.reconcile({ req: rq, comments: [note({ author: 'someone-else' })], delivered: true }).action).toBe('reannounce');
    expect(X.reconcile({ req: rq, comments: [note({}, 'OTHER')], delivered: true }).action).toBe('reannounce');
    expect(X.reconcile({ req: rq, comments: [note({}, 'X1', ' seq=2')], delivered: true }).action).toBe('reannounce');
    expect(X.reconcile({ req: rq, comments: [note()], delivered: true, active: true }).state).toBe('malformed-notice');
    expect(X.reconcile({ req: rq, comments: [note(), gh(line('plan-review'), { id: 2 })], delivered: true }).state).toBe('answered');
    expect(parseBody('<!-- swp-exchange-whatever x=1 -->').malformed).toEqual([]);
  });
  it('a malformed-request NOTICE from the reviewer (prose, no reply marker) satisfies nothing', () => {
    const n = gh('Request X1 is malformed: missing bind base. No marker here.');
    expect(matchResponse([n], rq)).toBeNull(); expect(parseBody(n.body).exchange).toEqual([]);
  });
});

describe('QA-17 T8: header route/procedure, receipt vs gate, supersede-not-checked', () => {
  const m = req('plan-review');
  it('T8d/T8e: a transport kind is not a route; defaulted route or procedure is flagged in the header text; supplied ones are clean', () => {
    expect(X.headerFlags({ route: 'automatic' })).toContain('route-not-a-route');
    expect(X.headerFlags({ route: 'plan-and-result', procedureDefaulted: true })).toEqual(['procedure-defaulted']);
    expect(X.headerFlags({ route: 'plan-and-result' })).toEqual([]);
    const clean = X.buildHeader(m, { route: 'plan-and-result', procedure: '0.2.1' }); expect(clean).not.toMatch(/^Flags:/m); expect(clean).toContain('Route: plan-and-result');
    const dflt = X.buildHeader(m, {}); expect(dflt).toMatch(/^Flags: route-defaulted, procedure-defaulted$/m); expect(dflt).toContain('Procedure: UNKNOWN');
    expect(X.buildHeader(m, { route: 'automatic', procedure: '0.2.1' })).toMatch(/^Flags: route-not-a-route$/m);
    expect(X.procedureFromProfile('---\nswp:\n  procedureRevision: "0.3.0"\n')).toBe('0.3.0');
  });
  it('T8f: a valid reply proves receipt only; accept may clear, action never until findings are disposed, info on a gated type only when the coordinator records it answers the questions', () => {
    const ok = { checked: true, currency: 'current', flags: [] }, g = (t: string, v: string, d?: any) => X.gateEffect(t, v, d).clears;
    expect(X.gateEffect('plan-review', 'accept')).toMatchObject({ receipt: true, clears: false }); // receipt alone (no coordinator record) clears nothing
    expect(g('plan-review', 'accept', ok)).toBe(true);
    expect(g('plan-review', 'accept', { ...ok, currency: 'unknown' })).toBe(false); expect(g('plan-review', 'accept', { ...ok, currency: 'stale' })).toBe(false); expect(g('plan-review', 'accept', { ...ok, checked: false })).toBe(false);
    expect(g('plan-review', 'accept', { ...ok, flags: ['route-defaulted'] })).toBe(false); expect(g('plan-review', 'accept', { ...ok, flags: ['procedure-defaulted'], flagsResolved: true })).toBe(true);
    expect(g('plan-review', 'action', ok)).toBe(false); expect(g('plan-review', 'action', { ...ok, findings: ['fixed', 'open'] })).toBe(false);
    expect(g('result-review', 'action', { ...ok, findings: ['fixed', 'referred'] })).toBe(false); expect(g('result-review', 'action', { ...ok, findings: ['fixed', 'declined'] })).toBe(true);
    expect(g('result-review', 'info', ok)).toBe(false); expect(g('result-review', 'info', { ...ok, gateEvidence: 'finding 2 answers question 1' })).toBe(true);
    expect(g('research', 'info', { ...ok, gateEvidence: 'x' })).toBe(false);
    expect(g('verification', 'accept', ok)).toBe(false); expect(g('verification', 'action', { ...ok, findings: ['fixed'] })).toBe(false); // verification only closes the named findings
    const ex = buildExchanges({ requests: [{ ...m, packet: 'p', submitted: new Date().toISOString() }], comments: [gh(line('plan-review', 'response', { verdict: 'action' }))], nowMs: Date.now() })[0];
    expect(ex).toMatchObject({ status: 'validated', verdict: 'action', gate: { receipt: true, clears: false } });
  });
  it('T8g: without a revision to look up the retry is recorded "supersede not checked", never "not superseded"', () => {
    expect(X.reconcile({ req: m, delivered: true, revisionCheckable: false }).supersedeCheck).toMatch(/^supersede not checked/);
    expect(X.reconcile({ req: m, delivered: true, revisionCheckable: true }).supersedeCheck).toMatch(/^checked/);
    expect(X.reconcile({ req: m, delivered: true }).supersedeCheck).toMatch(/^supersede not checked/); // D3b: unknown unless positively established
    for (const d of [X.reconcile({ req: m }), X.reconcile({ req: m, attempt: 2 }), X.reconcile({ req: m, active: true }), X.reconcile({ req: m, superseded: true })]) expect(d.supersedeCheck).toMatch(/^supersede not checked/);
    expect(X.reconcile({ req: m, delivered: true, revisionCheckable: false }).supersedeCheck).not.toMatch(/not superseded/);
  });
  it('T8a/T8b/T8c are covered above (request-role marker is no reply; landed alias only when declared)', () => {
    expect(matchResponse([gh(formatMarker({ ...baseMarker('result-review', 'request'), attempt: 1, timeoutMin: 240 }))], req('result-review'))).toBeNull();
  });
});

describe('one automatic retry: reconcile first (QA-17 T7)', () => {
  const rq = req('plan-review'), base: any = { req: rq, comments: [], delivered: true, attempt: 1 };
  it('answered, active, superseded and newer revision never retry', () => {
    expect(X.reconcile({ ...base, comments: [gh(line('plan-review'))] })).toMatchObject({ action: 'none', state: 'answered' });
    expect(X.reconcile({ ...base, active: true })).toMatchObject({ action: 'wait' });
    expect(X.reconcile({ ...base, superseded: true })).toMatchObject({ action: 'none', state: 'superseded' });
    expect(X.reconcile({ ...base, newerRevision: true })).toMatchObject({ action: 'none', state: 'superseded' });
    expect(X.reconcile({ ...base, active: true, extended: true }).action).toBe('reannounce'); // one extra timeout only, then the retry decision
  });
  it('otherwise exactly one retry: delivered -> re-announce, never delivered -> resend, same identity, attempt 2', () => {
    const d = X.reconcile(base), n = X.reconcile({ ...base, delivered: false });
    expect(d).toMatchObject({ action: 'reannounce', retry: { request: 'X1', seq: 1, binds: rq.binds, attempt: 2 } });
    expect(n).toMatchObject({ action: 'resend', retry: { attempt: 2 } });
  });
  it('the retry also timing out is blocked: operational issue, no further resend, not escalated to Nathan', () => {
    expect(X.reconcile({ ...base, attempt: 2 })).toMatchObject({ action: 'none', state: 'blocked', operationalIssue: true, escalateToNathan: false });
  });
  it('attempts collapse to ONE logical request; a second reply is a duplicate, never a second review; attempt 2 timeout is blocked with the operational issue', () => {
    const old = new Date(Date.now() - 5 * 3600e3).toISOString(), now = new Date().toISOString();
    const a1 = { ...rq, attempt: 1, packet: 'a', submitted: old }, a2 = { ...rq, attempt: 2, packet: 'b', submitted: now };
    const ex = buildExchanges({ requests: [a1, a2], comments: [], nowMs: Date.now() }); expect(ex).toHaveLength(1); expect(ex[0]).toMatchObject({ attempt: 2, status: 'sent' });
    const stuck = buildExchanges({ requests: [a1, { ...a2, submitted: old }], comments: [], nowMs: Date.now() })[0];
    expect(stuck).toMatchObject({ status: 'blocked', operationalIssue: true, escalateToNathan: false, reason: expect.stringMatching(/retry \(attempt 2\) also timed out/) });
    const two = buildExchanges({ requests: [a1, a2], comments: [gh(line('plan-review'), { id: 1 }), gh(line('plan-review'), { id: 2 })], nowMs: Date.now() })[0];
    expect(two).toMatchObject({ status: 'validated', duplicateReplies: 1 });
    expect(buildExchanges({ requests: [a1], comments: [], nowMs: Date.now() })[0]).toMatchObject({ status: 'blocked', operationalIssue: false });
  });
  it('D1: a same-request reply from the trusted reviewer that fails validation STOPS the retry (operational issue, not escalated); an untrusted one does not; valid -> answered; none -> retry once', () => {
    const wrongBind = gh(line('plan-review', 'response', { binds: { plan: B, base: B } })), wrongSeq = gh(line('plan-review', 'response', { seq: 2 })),
      malformed = gh(line('plan-review').replace(' verdict=accept', '')), unrelated = gh('Looks interesting, will check.');
    expect(X.reconcile({ ...base, comments: [wrongSeq] }).action).toBe('reannounce'); // a reply to ANOTHER seq never blocks recovery (E2)
    for (const c of [wrongBind, malformed]) {
      const d = X.reconcile({ ...base, comments: [c] });
      expect(d, JSON.stringify(c.malformed)).toMatchObject({ action: 'none', state: 'reply-invalid', operationalIssue: true, escalateToNathan: false });
      expect(d.retry).toBeUndefined();
    }
    expect(X.reconcile({ ...base, comments: [{ ...wrongBind, author: 'someone-else' }] }).action).toBe('reannounce'); // untrusted author: not the reviewer
    expect(X.reconcile({ ...base, comments: [{ ...malformed, author: 'someone-else' }] }).action).toBe('reannounce');
    expect(X.reconcile({ ...base, comments: [unrelated] }).action).toBe('reannounce');
    expect(X.reconcile({ ...base, comments: [gh(line('plan-review', 'response', { request: 'OTHER' }))] }).action).toBe('reannounce'); // another request: irrelevant
    expect(X.reconcile({ ...base, comments: [wrongBind, gh(line('plan-review'), { id: 2 })] }).state).toBe('answered');
    expect(X.reconcile(base).action).toBe('reannounce');
    const ex = buildExchanges({ requests: [{ ...rq, packet: 'p', submitted: new Date().toISOString() }], comments: [wrongBind], nowMs: Date.now() })[0];
    expect(ex).toMatchObject({ status: 'response', operationalIssue: true, escalateToNathan: false });
  });
  it('attempt is request-side only and must be 1 or 2', () => {
    expect(parseBody(line('plan-review', 'request', { attempt: 3 })).exchange).toEqual([]);
    expect(parseBody(line('plan-review', 'response', { attempt: 2 })).exchange).toEqual([]);
    expect(parseBody(line('plan-review', 'request', { attempt: 2 })).exchange[0].attempt).toBe(2);
    expect(buildRequest({ job: 'y', type: 'plan-review', request: 'R1', binds: binds['plan-review'], attempt: 2 }).marker.key).toBe(requestKey('y', 'plan-review', 'R1'));
  });
});

describe('one in flight (checked at submission)', () => {
  const now = Date.now(), recent = new Date(now - 60e3).toISOString(), old = new Date(now - 5 * 3600e3).toISOString();
  const sent = (o: any = {}) => ({ ...req('plan-review', o), packet: 'p', submitted: recent });
  const lp = (o: any = {}) => ({ structured: true, file: 'research/chatgpt/L-review-packet-x.md', report: 'research/x.md', at: recent, ...o });
  it('an open typed request counts; answered, superseded and timed-out ones do not', () => {
    expect(X.inFlight({ requests: [sent()], comments: [], nowMs: now })).toHaveLength(1);
    expect(X.inFlight({ requests: [sent()], comments: [gh(line('plan-review'))], nowMs: now })).toHaveLength(0);
    expect(X.inFlight({ requests: [sent({ seq: 1 }), sent({ seq: 2, supersedes: 'X1:1' })], comments: [], nowMs: now })).toHaveLength(1);
    expect(X.inFlight({ requests: [{ ...sent(), submitted: new Date(now - 9 * 3600e3).toISOString() }], comments: [], nowMs: now })).toHaveLength(0); // past the whole recovery window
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
    expect(resumeInfo({ type: 'plan-review', lane: 'IMP1', coordinator: 'Coordinator 41' })).toMatchObject({ wakes: 'IMP1', owner: 'Coordinator 41' });
    expect(resumeInfo({ type: 'result-review', lane: 'IMP1', coordinator: 'Coordinator 41' })).toMatchObject({ wakes: 'IMP1', owner: 'IMP1' });
    expect(resumeInfo({ type: 'plan-review', lane: null, coordinator: null }).owner).toMatch(/unknown/);
  });
});


describe('QA-R3 correction (R3-01..R3-06)', () => {
  const rq = req('plan-review'), now = Date.now(), recent = new Date(now - 60e3).toISOString();
  const resp = (o: any = {}) => gh(line('plan-review', 'response', o), { id: 77 });
  const cl = (o: any = {}) => { const x: any = { ...rq, ...o }; return `<!-- swp-exchange-claim v=1 job=${x.job} type=${x.type} request=${x.request} seq=${x.seq} attempt=${x.attempt ?? 1} binds=${Object.entries(x.binds).map(([k, v]) => k + ':' + v).join(',')} -->`; };
  const page = (n: number, extra: any[] = []) => [...Array.from({ length: n }, (_, i) => ({ id: 1000 + i, created_at: '2026-12-15T09:00:00Z', body: 'chatter', user: { login: 'someone' } })), ...extra];
  const resp1 = (rows: any, link: string | null, ok = true) => ({ ok, status: ok ? 200 : 502, headers: { get: (h: string) => (h.toLowerCase() === 'link' ? link : null) }, json: async () => rows });

  it('R3-01: pagination is followed to the end (a current reply on page 2 is seen); a failed or never-ending pagination throws, never a short list', async () => {
    const reply = { id: 5000, created_at: '2030-01-01T00:00:00Z', body: line('plan-review'), performed_via_github_app: { slug: 'chatgpt-codex-connector' }, user: { login: 'nathangoughreed-star' } };
    const urls: string[] = [];
    const ok = async (u: string) => { urls.push(u); return /page=1\b/.test(u) ? resp1(page(100), '<x?page=2>; rel="next"') : resp1([reply], '<x?page=1>; rel="prev"'); };
    const all = await X.fetchReviewComments(ok); expect(all).toHaveLength(101); expect(urls).toHaveLength(2);
    expect(matchResponse(all, rq)).toMatchObject({ status: 'validated', id: 5000 });
    await expect(X.fetchReviewComments(async (u: string) => (/page=1\b/.test(u) ? resp1(page(100), '<x>; rel="next"') : resp1([], null, false)))).rejects.toThrow(/github 502/);
    await expect(X.fetchReviewComments(async () => resp1(page(100), '<x>; rel="next"'))).rejects.toThrow(/pagination not complete/);
  });

  it('R3-02: a failed git read is UNKNOWN: readPackets/packetCommits report ok=false, and reconcile on an unreadable source resends nothing', () => {
    expect(X.readPackets(() => null).ok).toBe(false);
    expect(X.readPackets(() => '').ok).toBe(true); // a successful EMPTY log is a real (checked) absence
    const d = X.reconcile({ req: rq, delivered: false, readable: false, revisionCheckable: false });
    expect(d).toMatchObject({ action: 'none', state: 'unreadable', code: 25, operationalIssue: true }); expect(d.retry).toBeUndefined();
    expect(X.reconcile({ req: rq, delivered: false, readable: false, comments: [gh(line('plan-review'))] }).state).toBe('answered'); // a reply actually read still counts
  });

  it('R3-03: a reply to an earlier seq is a diagnostic only: the current seq stays in flight; an attempt-1 timeout awaiting its single retry still holds the slot, for a bounded window', () => {
    const r2 = { ...req('plan-review', { seq: 2, supersedes: 'X1:1' }), packet: 'p', submitted: recent };
    const old1 = resp({ seq: 1 });
    expect(buildExchanges({ requests: [r2], comments: [old1], nowMs: now })[0]).toMatchObject({ status: 'sent', response: null });
    expect(X.inFlight({ requests: [r2], comments: [old1], nowMs: now })).toHaveLength(1);
    expect(X.reconcile({ req: r2, delivered: true, comments: [old1], submittedIso: recent }).action).toBe('reannounce'); // components now agree
    const at = (h: number) => ({ ...r2, submitted: new Date(now - h * 3600e3).toISOString() });
    expect(X.inFlight({ requests: [at(5)], comments: [], nowMs: now })).toHaveLength(1); // timed out (240 min) but inside one extension + retry window
    expect(X.inFlight({ requests: [at(9)], comments: [], nowMs: now })).toHaveLength(0);
    expect(X.inFlight({ requests: [{ ...at(5), attempt: 2 }], comments: [], nowMs: now })).toHaveLength(0); // attempt 2 timed out = finally blocked
  });

  it('R3-04: a claim needs a known time for its own attempt, exact binds (no landed alias), and no future date', () => {
    const L = 'c'.repeat(40), rl = req('result-review', { landed: L }), SUB = '2026-12-15T11:00:00Z', NOW = Date.parse('2026-12-15T12:30:00Z');
    const clr = (impl: string) => cl({ ...rl, binds: { ...rl.binds, impl } });
    const act = (body: string, at: string, announced: any = SUB, r = rl) => { const c = gh(body); c.created = at; return X.reviewActive([c], r, announced, { nowMs: NOW, timeoutMin: 240, attempt: 1 }); };
    expect(act(clr(I), '2026-12-15T12:00:00Z')).toBe(true);
    expect(act(clr(L), '2026-12-15T12:00:00Z')).toBe(false); // the landed alias is response-only
    expect(act(clr(I), '2026-12-15T12:00:00Z', null)).toBe(false); // unknown announcement: no signal
    expect(act(clr(I), '2026-12-15T12:00:00Z', 'not-a-date')).toBe(false);
    expect(act(clr(I), '2026-12-15T20:00:00Z')).toBe(false); // future-dated
    expect(matchResponse([gh(line('result-review', 'response', { binds: { report: A, impl: L } }))], rl)).toMatchObject({ status: 'validated' }); // the alias still works for a reply
  });

  it('R3-05: fences close only on the opening char and length; only an own-line complete notice counts; a reply predating the submission is no answer', () => {
    const nested = '````\n```\ninner\n```\n' + line('plan-review') + '\n````';
    expect(parseBody(nested).exchange).toEqual([]); expect(matchResponse([gh(nested)], rq)).toBeNull();
    expect(parseBody('```\n' + line('plan-review') + '\n```').exchange).toEqual([]);
    expect(parseBody('~~~\n```\n~~~\n' + line('plan-review')).exchange).toHaveLength(1); // closed by its own char; the response after it is visible
    expect(parseBody('```\ncode\n```\n' + line('plan-review')).exchange).toHaveLength(1);
    expect(parseBody('Prose <!-- swp-exchange-malformed request=X1 --> example').notices).toEqual([]);
    expect(parseBody('<!-- swp-exchange-malformed request=X1 -->').notices).toEqual([]); // own line but incomplete
    expect(parseBody('<!-- swp-exchange-malformed job=yourarium type=plan-review request=X1 seq=1 reason=missing-bind -->').notices).toHaveLength(1);
    const prose = gh('Prose <!-- swp-exchange-malformed request=X1 --> example');
    expect(X.reconcile({ req: rq, delivered: true, comments: [prose] }).action).toBe('reannounce');
    const SUBM = '2026-12-15T11:00:00Z', before = gh(line('plan-review')), good = gh(line('plan-review')); before.created = '2026-12-15T10:00:00Z'; good.created = '2026-12-15T11:30:00Z';
    expect(matchResponse([before], rq, { since: SUBM })).toBeNull();
    expect(matchResponse([before], rq)).toMatchObject({ status: 'validated' }); // unknown delivery time: not guessed
    expect(X.reconcile({ req: rq, delivered: true, comments: [before], submittedIso: SUBM }).action).toBe('reannounce');
    const a1 = { ...rq, packet: 'p1', submitted: '2026-12-15T11:00:00Z', attempt: 1 }, a2 = { ...rq, packet: 'p2', submitted: '2026-12-15T13:00:00Z', attempt: 2 };
    expect(buildExchanges({ requests: [a1, a2], comments: [good], nowMs: Date.parse('2026-12-15T13:30:00Z') })[0]).toMatchObject({ status: 'validated', attempt: 2 }); // a reply after attempt 1 still counts when attempt 2 exists
    expect(buildExchanges({ requests: [a1, a2], comments: [before], nowMs: Date.parse('2026-12-15T13:30:00Z') })[0].status).not.toBe('validated');
  });

  it('R3-06: gateEffect refuses an unsupported verdict even with gate evidence', () => {
    expect(X.gateEffect('plan-review', 'bogus', { checked: true, currency: 'current', gateEvidence: 'x' })).toMatchObject({ clears: false });
    expect(X.gateEffect('plan-review', 'info', { checked: true, currency: 'current', gateEvidence: 'x' })).toMatchObject({ clears: true });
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
  let swpBin = join(root, 'swp-allow.mjs'); // default: scope-check passes (SWP_REVIEW_BIN is a test-only override of the real tool path)
  const IDENT = { GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' }; // no dependence on a developer's global git identity (CI runners have none)
  const git = (args: string[], cwd = work) => { const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'core.autocrlf=false', ...args], { cwd, encoding: 'utf8', env: { ...process.env, ...IDENT } }); if (r.status !== 0 && !/^(clone|init)/.test(args[0])) throw new Error(args.join(' ') + ': ' + r.stderr); return (r.stdout || '').trim(); };
  const env = (comments: any[] = []) => { writeFileSync(cf, JSON.stringify(comments)); return { ...process.env, NODE_OPTIONS: `--import ${stub}`, FAKE_COMMENTS: cf, TMP: tmpd, TEMP: tmpd, TMPDIR: tmpd, GIT_TERMINAL_PROMPT: '0', ...IDENT, GB_WORKFLOW_PROFILES: join(root, 'profiles'), SWP_REVIEW_BIN: swpBin }; };
  const run = (cmd: string, args: string[], comments: any[] = []) => spawnSync(cmd, args, { cwd: work, env: env(comments), encoding: 'utf8', timeout: 100000 });
  const last = (r: any) => JSON.parse(String(r.stdout).trim().split('\n').pop());
  const ghc = (id: number, body: string, app = 'chatgpt-codex-connector', login = 'nathangoughreed-star', at = new Date(Date.now() + 120000).toISOString()) => ({ id, created_at: at, body, performed_via_github_app: app ? { slug: app } : null, user: { login: login } });
  const submit = (args: string[], comments: any[] = [], serial = false, retry = false) => run(BASH, ['scripts/review-submit.sh', '--timeout-min', '0', '--poll-s', '30', ...(serial ? [] : ['--no-serial', '1']), ...(retry ? [] : ['--no-retry', '1']), ...args], comments);
  const watchX = (type: string, request: string, seq: number, bindsStr: string, comments: any[] = [], extra: string[] = []) => run(process.execPath, ['scripts/dep-watch.mjs', 'exchange', '--job', 'yourarium', '--type', type, '--request', request, '--seq', String(seq), '--binds', bindsStr, '--lane', 'IMP1', '--timeout-min', '0', ...extra], comments);
  const packets = () => { git(['fetch', '-q', 'origin', 'review/wi1-pilot']); return git(['ls-tree', '--name-only', 'origin/review/wi1-pilot', 'research/chatgpt/']).split('\n'); };
  const resp = (type: string, request: string, seq: number, bindsStr: string, verdict = 'accept') => `<!-- swp-exchange v=1 job=yourarium type=${type} request=${request} seq=${seq} binds=${bindsStr} verdict=${verdict} -->`;

  beforeAll(() => {
    mkdirSync(tmpd, { recursive: true }); writeFileSync(swpBin, 'process.exit(0);\n');
    git(['init', '-q', '--bare', '-b', 'main', origin], root);
    git(['clone', '-q', origin, work], root);
    mkdirSync(join(work, 'scripts/lib'), { recursive: true }); mkdirSync(join(work, 'research/chatgpt'), { recursive: true }); mkdirSync(join(work, 'src'), { recursive: true });
    for (const f of ['current-sync-lib.mjs', 'current-sync.mjs', 'dep-watch.mjs', 'review-submit.sh', 'lib/exchange.mjs']) copyFileSync(resolve(__dirname, '../scripts', f), join(work, 'scripts', f));
    writeFileSync(join(work, 'research/chatgpt/current.json'), JSON.stringify({ entries: {} })); writeFileSync(join(work, 'research/chatgpt/lanes.json'), JSON.stringify({ lanes: [] }));
    mkdirSync(join(root, 'profiles'), { recursive: true }); writeFileSync(join(root, 'profiles', 'yourarium.md'), '---\nswp:\n  procedureRevision: "9.9.9"\n---\n');
    writeFileSync(join(work, 'HANDOFF.md'), '# x\n\nCoordinator of record: Coordinator 99 (since 2026-12-15)\n');
    git(['config', 'user.name', 't']); git(['config', 'user.email', 't@t']); git(['checkout', '-q', '-B', 'main']); git(['add', '-A']); git(['commit', '-q', '-m', 'base']); sh.C0 = git(['rev-parse', 'HEAD']);
    writeFileSync(join(work, 'research/plan.md'), 'plan v1\n'); git(['add', '-A']); git(['commit', '-q', '-m', 'plan-review']); sh.PLAN = git(['rev-parse', 'HEAD']);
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
    const watch = (c: any[]) => run(process.execPath, ['scripts/dep-watch.mjs', 'review', '--report', 'research/report.md', '--revision', sh.REP, '--impl', sh.IMPL, '--timeout-min', '0'], c);
    expect(watch([ghc(1, lm)]).status).toBe(0);
    expect(watch([ghc(1, '> ' + lm)]).status).toBe(2);
    expect(watch([ghc(1, lm, '')]).status).toBe(2); // untrusted author
  });

  it('current-sync classifies legacy markers: packet-identified vs ambiguous; ambiguous never raises COMPLETE', () => {
    writeFileSync(join(work, 'research/chatgpt/current.json'), JSON.stringify({ entries: { R9: { stage: 'implementing', next: 'chatgpt', state: 'chatgpt-review', action: `ChatGPT review of research/report.md impl ${sh.IMPL.slice(0, 10)}`, evidence: [], note: '', verified: new Date().toISOString() } } }));
    const ident = `<!-- yourarium-review report=research/report.md revision=${sh.REP} implementation=${sh.IMPL} -->`;
    const amb = `<!-- yourarium-review report=research/report.md revision=${sh.REP} implementation=deadbeefdeadbeef -->`;
    let j = JSON.parse(run(process.execPath, ['scripts/current-sync.mjs', '--json'], [ghc(1, ident), ghc(2, amb)]).stdout);
    expect(j.reviews.map((x: any) => x.class).sort()).toEqual(['ambiguous', 'historical-identified']);
    expect(j.flags.some((f: any) => /COMPLETE/.test(f.text))).toBe(true);
    j = JSON.parse(run(process.execPath, ['scripts/current-sync.mjs', '--json'], [ghc(2, amb)]).stdout);
    expect(j.reviews[0].class).toBe('ambiguous');
    expect(j.flags.some((f: any) => /COMPLETE/.test(f.text))).toBe(false);
    expect(j.flags.some((f: any) => /AMBIGUOUS/.test(f.text))).toBe(true);
  });

  it('typed plan request: submits a typed packet, its own marker/template are never verdicts, only a plan response from the trusted app validates', () => {
    const r = submit(['--lane', 'IMP1', '--report', 'research/plan.md', '--type', 'plan-review', '--request', 'R383-plan-1', '--base', sh.C0, '--req', 'R383', '--ask', 'is the plan sound?']);
    expect(r.status, r.stderr).toBe(2);
    const j = last(r); expect(j).toMatchObject({ kind: 'exchange', type: 'plan-review', request: 'R383-plan-1', seq: 1, key: 'yourarium/plan-review/R383-plan-1', blocked: true });
    expect(j.resume).toMatchObject({ wakes: 'IMP1', owner: 'Coordinator 99' });
    const pk = packets().find(p => /exchange-packet-plan-review-R383-plan-1-s1/.test(p))!; expect(pk).toBeTruthy();
    const text = git(['show', `origin/review/wi1-pilot:${pk}`]);
    const parsed = parseBody(text); expect(parsed.exchange).toHaveLength(1); expect(parsed.exchange[0]).toMatchObject({ role: 'request', type: 'plan-review', binds: { plan: sh.PLAN, base: sh.C0 }, report: 'research/plan.md' });
    expect(text).toContain('verdict=<accept|action|info>'); // the template is printed, in a code span the parser ignores
    const reqMarker = text.split('\n').find(l => /role=request/.test(l))!;
    const bindsStr = `plan:${sh.PLAN},base:${sh.C0}`;
    // exit 0: the right reply
    const ok = watchX('plan-review', 'R383-plan-1', 1, bindsStr, [ghc(7, 'Reviewed.\n\n' + resp('plan-review', 'R383-plan-1', 1, bindsStr))]);
    expect(ok.status, ok.stderr).toBe(0); expect(last(ok)).toMatchObject({ status: 'satisfied', verdict: 'accept', resume: { owner: 'Coordinator 99', wakes: 'IMP1' } });
    // exit 2: quoted request marker, bare request marker, template, wrong type (result reply, same id and path), wrong base, untrusted author
    expect(watchX('plan-review', 'R383-plan-1', 1, bindsStr, [ghc(7, '> ' + reqMarker)]).status).toBe(2);
    expect(watchX('plan-review', 'R383-plan-1', 1, bindsStr, [ghc(7, reqMarker)]).status).toBe(2);
    expect(watchX('plan-review', 'R383-plan-1', 1, bindsStr, [ghc(7, resp('result-review', 'R383-plan-1', 1, `report:${sh.PLAN},impl:${sh.C0}`))]).status).toBe(2);
    const wrong = watchX('plan-review', 'R383-plan-1', 1, bindsStr, [ghc(7, resp('plan-review', 'R383-plan-1', 1, `plan:${sh.PLAN},base:${sh.IMPL}`))]); expect(wrong.status).toBe(2); expect(last(wrong).lastReply).toMatchObject({ status: 'response' });
    expect(watchX('plan-review', 'R383-plan-1', 1, bindsStr, [ghc(7, resp('plan-review', 'R383-plan-1', 1, bindsStr), '')]).status).toBe(2);
  });

  it('state export: exchanges[] shows the typed request, its validation, and a plan reply never closes the result review of the same row', () => {
    writeFileSync(join(work, 'research/chatgpt/current.json'), JSON.stringify({ entries: { R383: { stage: 'implementing', next: 'chatgpt', state: 'chatgpt-review', action: `ChatGPT review of research/plan.md impl ${sh.IMPL.slice(0, 10)}`, evidence: [], note: '', verified: new Date().toISOString() } } }));
    const bindsStr = `plan:${sh.PLAN},base:${sh.C0}`;
    let j = JSON.parse(run(process.execPath, ['scripts/current-sync.mjs', '--json'], []).stdout);
    expect(j.exchanges).toHaveLength(1); expect(j.exchanges[0]).toMatchObject({ type: 'plan-review', request: 'R383-plan-1', seq: 1, status: 'sent', report: 'research/plan.md' });
    expect(j.flags.some((f: any) => f.kind === 'missed-transition' && /exchange yourarium\/plan-review\/R383-plan-1/.test(f.text))).toBe(true);
    j = JSON.parse(run(process.execPath, ['scripts/current-sync.mjs', '--json'], [ghc(7, resp('plan-review', 'R383-plan-1', 1, bindsStr))]).stdout);
    expect(j.exchanges[0]).toMatchObject({ status: 'validated', verdict: 'accept' });
    expect(j.flags.some((f: any) => /COMPLETE/.test(f.text))).toBe(false); // case I of the PR15 probe: the plan reply no longer completes a row waiting on a result review
    j = JSON.parse(run(process.execPath, ['scripts/current-sync.mjs', '--json'], [ghc(7, '> ' + git(['show', `origin/review/wi1-pilot:${packets().find(p => /exchange-packet-plan-review/.test(p))}`]).split('\n').find(l => /role=request/.test(l)))]).stdout);
    expect(j.exchanges[0].status).toBe('sent'); // quoted marker: still not a verdict
  });

  it('duplicate is refused (exit 5); supersede makes seq 2, and the seq 1 watcher exits 4', () => {
    const before = packets().length;
    const dup = submit(['--lane', 'IMP1', '--report', 'research/plan.md', '--type', 'plan-review', '--request', 'R383-plan-1', '--base', sh.C0, '--req', 'R383']);
    expect(dup.status).toBe(5); expect(packets().length).toBe(before);
    const sup = submit(['--lane', 'IMP1', '--report', 'research/plan.md', '--type', 'plan-review', '--request', 'R383-plan-1', '--base', sh.C0, '--req', 'R383', '--supersedes', 'R383-plan-1:1']);
    expect(sup.status, sup.stderr).toBe(2); expect(last(sup).seq).toBe(2);
    const pk2 = packets().find(p => /R383-plan-1-s2/.test(p))!; expect(pk2).toBeTruthy();
    expect(parseBody(git(['show', `origin/review/wi1-pilot:${pk2}`])).exchange[0]).toMatchObject({ seq: 2, supersedes: 'R383-plan-1:1' });
    const old = watchX('plan-review', 'R383-plan-1', 1, `plan:${sh.PLAN},base:${sh.C0}`);
    expect(old.status).toBe(4); expect(last(old)).toMatchObject({ status: 'impossible', why: expect.stringMatching(/superseded/) });
    const bindsStr = `plan:${sh.PLAN},base:${sh.C0}`;
    const j = JSON.parse(run(process.execPath, ['scripts/current-sync.mjs', '--json'], [ghc(7, resp('plan-review', 'R383-plan-1', 1, bindsStr))]).stdout);
    expect(j.exchanges.find((e: any) => e.seq === 1)).toMatchObject({ status: 'blocked' });
    expect(j.exchanges.find((e: any) => e.seq === 2).status).toBe('sent'); // the reply to seq 1 is a diagnostic only: seq 2 stays open (R3-03)
  });

  it('one typed request in flight per transport (exit 5 transport-busy), but the same request may take over with a new seq', () => {
    const lockf = join(tmpd, 'gb-exchange-transport-review-pr.lock');
    writeFileSync(lockf, `${process.pid} 2026-12-15T10:00:00Z yourarium/result-review/OTHER`);
    const busy = watchX('plan-review', 'R383-plan-1', 2, `plan:${sh.PLAN},base:${sh.C0}`);
    expect(busy.status).toBe(5); expect(last(busy)).toMatchObject({ status: 'transport-busy', heldBy: 'yourarium/result-review/OTHER' });
    writeFileSync(lockf, `${process.pid} 2026-12-15T10:00:00Z yourarium/plan-review/R383-plan-1`);
    expect(watchX('plan-review', 'R383-plan-1', 2, `plan:${sh.PLAN},base:${sh.C0}`).status).toBe(2); // took over, timed out
    rmSync(lockf, { force: true });
  });

  it('every other type submits with its own binds; result takes the explicit landed alias; verification needs of/correction', () => {
    const cases: [string[], string][] = [
      [['--type', 'research', '--request', 'R383-res-1', '--report', 'research/plan.md'], `brief:${sh.PLAN}`],
      [['--type', 'investigation', '--request', 'R383-inv-1', '--report', 'research/plan.md', '--base', sh.C0], `brief:${sh.PLAN},baseline:${sh.C0}`],
      [['--type', 'result-review', '--request', 'R383-rev-1', '--report', 'research/report.md', '--impl', sh.IMPL, '--landed', sh.REP], `report:${sh.REP},impl:${sh.IMPL}`],
      [['--type', 'verification', '--request', 'R383-ver-1', '--findings', 'F1', '--correction', sh.IMPL, '--of', 'R383-rev-1'], `findings:F1,correction:${sh.IMPL},of:R383-rev-1`],
    ];
    for (const [args, b] of cases) {
      const r = submit(['--lane', 'IMP1', '--req', 'R383', ...args]); expect(r.status, args.join(' ') + r.stderr).toBe(2);
      const j = last(r); expect(j.type).toBe(args[1]); expect(j.seq).toBe(1);
      const m = packets().find(p => p.includes(`exchange-packet-${args[1]}-${args[3]}-s1`))!; const mk = parseBody(git(['show', `origin/review/wi1-pilot:${m}`])).exchange[0];
      expect(Object.entries(mk.binds).map(([k, v]) => `${k}:${v}`).join(',')).toBe(b);
    }
    expect(submit(['--lane', 'IMP1', '--req', 'R383', '--type', 'plan-review', '--request', 'R383-plan-2', '--report', 'research/plan.md']).status).toBe(6); // plan without --base
    expect(submit(['--lane', 'IMP1', '--req', 'R383', '--type', 'bogus', '--request', 'R383-x', '--report', 'research/plan.md']).status).toBe(6);
    // a verification reply satisfies only the verification, naming what it answers
    const vb = `findings:F1,correction:${sh.IMPL},of:R383-rev-1`;
    const exitV = watchX('verification', 'R383-ver-1', 1, vb, [ghc(8, resp('verification', 'R383-ver-1', 1, vb))]);
    expect(exitV.status, exitV.stderr).toBe(0); expect(last(exitV).resume.owner).toBe('Coordinator 99');
    expect(watchX('result-review', 'R383-rev-1', 1, `report:${sh.REP},impl:${sh.IMPL}`, [ghc(8, resp('verification', 'R383-ver-1', 1, vb))]).status).toBe(2);
  });

  it('FINDINGS PROCESSING (evidence): an `action` reply is a valid receipt but keeps the gate open until the findings are disposed; accept may clear; info clears only on the coordinator record', () => {
    const vb = `findings:F1,correction:${sh.IMPL},of:R383-rev-1`;
    for (const [verdict, clears] of [['action', false], ['info', false], ['accept', true]] as const) {
      const j = JSON.parse(run(process.execPath, ['scripts/current-sync.mjs', '--json'], [ghc(21, resp('verification', 'R383-ver-1', 1, vb, verdict))]).stdout);
      expect(j.exchanges.find((e: any) => e.request === 'R383-ver-1'), verdict).toMatchObject({ status: 'validated', verdict, gate: { receipt: true, clears: false } }); // receipt only: the export never clears a gate by itself
    }
    expect(X.gateEffect('result-review', 'action', { checked: true, currency: 'current', findings: ['fixed', 'declined'] }).clears).toBe(true); // only the coordinator's disposal record opens it
  });

  it('ONE automatic retry: a timeout reconciles first, then re-announces once (attempt 2, same identity); a second timeout is BLOCKED, an operational issue, never resent, not escalated', () => {
    const before = packets().length;
    const r = submit(['--lane', 'IMP1', '--req', 'R383', '--type', 'research', '--request', 'R383-retry-1', '--report', 'research/plan.md'], [], false, true);
    expect(r.status, r.stderr).toBe(2);
    const j = last(r); expect(j).toMatchObject({ action: 'none', state: 'blocked', operationalIssue: true, escalateToNathan: false });
    const added = packets().filter(p => /R383-retry-1/.test(p)); expect(added.length).toBe(2); expect(packets().length).toBe(before + 2); // attempt 1 + ONE re-announce, no third
    const a2 = added.find(p => /-s1-a2-/.test(p))!; const m1 = parseBody(git(['show', `origin/review/wi1-pilot:${added.find(p => !/-a2-/.test(p))}`])).exchange[0], m2 = parseBody(git(['show', `origin/review/wi1-pilot:${a2}`])).exchange[0];
    expect(m2).toMatchObject({ attempt: 2, seq: 1, key: m1.key, binds: m1.binds }); expect(m1.attempt).toBe(1);
    expect(git(['show', `origin/review/wi1-pilot:${a2}`])).toMatch(/No new content/);
    const hdr = git(['show', `origin/review/wi1-pilot:${added.find(p => !/-a2-/.test(p))}`]); expect(hdr).toMatch(/SWP-Request: v=1[\s\S]*Attempt: 1[\s\S]*Reply-Marker: <!-- swp-exchange v=1 job=yourarium type=research/);
    const ex = JSON.parse(run(process.execPath, ['scripts/current-sync.mjs', '--json'], []).stdout).exchanges.find((e: any) => e.request === 'R383-retry-1');
    expect(ex).toMatchObject({ attempt: 2, seq: 1, status: 'sent', duplicateReplies: 0 }); // one logical request, not two
  });


  it('header: procedure comes from the job profile, route must be a route (automatic is refused), a defaulted route is flagged in the packet AND exchanges[]', () => {
    const bad = submit(['--lane', 'IMP1', '--req', 'R383', '--type', 'research', '--request', 'R383-route-x', '--report', 'research/plan.md', '--route', 'automatic']);
    expect(bad.status).toBe(6); expect(packets().some(p => /R383-route-x/.test(p))).toBe(false);
    const ok = submit(['--lane', 'IMP1', '--req', 'R383', '--type', 'research', '--request', 'R383-route-1', '--report', 'research/plan.md', '--route', 'direct']);
    expect(ok.status, ok.stderr).toBe(2);
    const txt = (rq: string) => git(['show', `origin/review/wi1-pilot:${packets().find(p => p.includes(rq))}`]);
    for (const rq of ['R383-route-1', 'R383-res-1']) { expect(txt(rq)).toMatch(/role=request job=yourarium type=/); expect(txt(rq)).toMatch(/^Job: yourarium$/m); expect(txt(rq)).toMatch(/^SWP-Request: v=1$/m); } // only job=yourarium packets are eligible for the reviewer
    expect(submit(['--lane', 'IMP1', '--req', 'R383', '--type', 'research', '--request', 'R383-job-x', '--report', 'research/plan.md', '--job', 'other-job']).status).toBe(6);
    expect(txt('R383-route-1')).toMatch(/Route: direct/); expect(txt('R383-route-1')).toMatch(/Procedure: 9\.9\.9/); expect(txt('R383-route-1')).not.toMatch(/^Flags:/m);
    expect(txt('R383-res-1')).toMatch(/^Flags: route-defaulted$/m); // submitted earlier without --route: procedure came from the profile, route was defaulted
    const j = JSON.parse(run(process.execPath, ['scripts/current-sync.mjs', '--json'], []).stdout);
    expect(j.exchanges.find((e: any) => e.request === 'R383-res-1').headerFlags).toEqual(['route-defaulted']);
    expect(j.exchanges.find((e: any) => e.request === 'R383-route-1').headerFlags).toEqual([]);
    expect(j.flags.some((f: any) => /R383-res-1.*FLAGGED \(route-defaulted\)/.test(f.text))).toBe(true);
  });

  it('D1 end to end: an invalid reply from the trusted reviewer stops the retry: exit 2, no attempt-2 packet pushed', () => {
    const bad = resp('research', 'R383-d1-1', 1, `brief:${sh.C0}`, 'info'); // wrong brief revision
    const before = packets().length;
    const r = submit(['--lane', 'IMP1', '--req', 'R383', '--type', 'research', '--request', 'R383-d1-1', '--report', 'research/plan.md', '--route', 'direct'], [ghc(11, bad, undefined, undefined, '2999-01-01T00:00:00Z')], false, true); // posted after this seq was sent (E2)
    expect(r.status, r.stderr).toBe(2); expect(last(r)).toMatchObject({ state: 'reply-invalid', operationalIssue: true, escalateToNathan: false });
    expect(packets().length).toBe(before + 1); expect(packets().some(p => /R383-d1-1-s1-a2/.test(p))).toBe(false);
  });

  it('retry without a report path records "supersede not checked" in the attempt-2 packet and the export', () => {
    const r = submit(['--lane', 'IMP1', '--req', 'R383', '--type', 'verification', '--request', 'R383-ver-nr', '--findings', 'F9', '--correction', sh.IMPL, '--of', 'R383-rev-1', '--route', 'result'], [], false, true);
    expect(r.status, r.stderr).toBe(2); expect(last(r)).toMatchObject({ state: 'blocked', supersedeCheck: expect.stringMatching(/^supersede not checked/) });
    const a2 = packets().find(p => /R383-ver-nr-s1-a2-/.test(p))!; expect(git(['show', `origin/review/wi1-pilot:${a2}`])).toMatch(/SWP-Request: v=1/); // the re-announce carries the header too (the reviewer instructions treat a header-less packet as malformed)
     expect(git(['show', `origin/review/wi1-pilot:${a2}`])).toMatch(/Supersede check: supersede not checked/);
    const j = JSON.parse(run(process.execPath, ['scripts/current-sync.mjs', '--json'], []).stdout);
    expect(j.exchanges.find((e: any) => e.request === 'R383-ver-nr').supersedeCheck).toMatch(/^supersede not checked/);
    const rr = packets().find(p => /R383-retry-1-s1-a2-/.test(p))!; expect(git(['show', `origin/review/wi1-pilot:${rr}`])).toMatch(/Supersede check: checked/);
  });

  it('several legacy packets in ONE invocation are never burst: the second waits for the first, and here (still unanswered) is blocked, nothing pushed', () => {
    const before = packets().filter(p => /LB1-review-packet/.test(p)).length;
    const r = submit(['--lane', 'LB1', '--report', 'research/report.md,research/plan.md', '--impl', sh.IMPL, '--req', 'R9', '--ask', 'q'], [], true);
    expect(r.status).toBe(2); expect(r.stderr).toMatch(/BLOCKED|not sent in a burst/);
    expect(packets().filter(p => /LB1-review-packet/.test(p)).length).toBe(before); // the in-flight requests of earlier tests hold the transport
  });

  it('serial submission: with a request still in flight a typed submit is BLOCKED (exit 2), nothing is pushed, nothing resent', () => {
    const before = packets().length;
    const r = submit(['--lane', 'IMP1', '--req', 'R383', '--type', 'research', '--request', 'R383-res-burst', '--report', 'research/plan.md'], [], true);
    expect(r.status).toBe(2); expect(r.stderr).toMatch(/BLOCKED/); expect(packets().length).toBe(before);
  });

  it('COORDINATOR RESUMPTION (scratch proof): the watcher exit carries the reply to the launcher: a detached watcher is a plain background job whose exit code and last stdout line carry the result', async () => {
    const { spawn } = await import('node:child_process');
    const bindsStr = `plan:${sh.PLAN},base:${sh.C0}`;
    const child = spawn(process.execPath, ['scripts/dep-watch.mjs', 'exchange', '--job', 'yourarium', '--type', 'plan-review', '--request', 'R383-plan-1', '--seq', '2', '--binds', bindsStr, '--lane', 'IMP1', '--timeout-min', '5', '--poll-s', '30'], { cwd: work, env: env([ghc(9, resp('plan-review', 'R383-plan-1', 2, bindsStr, 'action'))]) });
    let out = ''; child.stdout.on('data', d => { out += d; });
    const code: number = await new Promise(res => child.on('exit', c => res(c as number)));
    expect(code).toBe(0); expect(JSON.parse(out.trim().split('\n').pop()!)).toMatchObject({ status: 'satisfied', verdict: 'action', resume: { wakes: 'IMP1', owner: 'Coordinator 99' } });
  }, 60000);
  it('R3-02 (CLI): with every git call failing, reconcile is UNKNOWN (exit 25, nothing resent) and in-flight/wait-clear fail closed; a missing report path is not a checked revision', () => {
    const bindsStr = `plan:${sh.PLAN},base:${sh.C0}`, args = ['scripts/lib/exchange.mjs', 'reconcile', '--job', 'yourarium', '--type', 'plan-review', '--request', 'R3-unread', '--seq', '1', '--binds', bindsStr];
    const broken = { ...env([]), GIT_DIR: join(root, 'no-such-git-dir') };
    const r = spawnSync(process.execPath, [...args, '--report', 'research/plan.md'], { cwd: work, env: broken, encoding: 'utf8' });
    expect(r.status, r.stderr).toBe(25); expect(last(r)).toMatchObject({ action: 'none', state: 'unreadable', operationalIssue: true });
    for (const c of ['in-flight', 'wait-clear']) { const x = spawnSync(process.execPath, ['scripts/lib/exchange.mjs', c, '--timeout-min', '0'], { cwd: work, env: broken, encoding: 'utf8' }); expect(x.status).toBe(6); expect(x.stdout).not.toMatch(/^\[\]/); }
    const noPath = run(process.execPath, [...args, '--report', 'research/does-not-exist.md']); // git works, the path lookup finds nothing: undelivered -> resend, supersede NOT checked
    expect(noPath.status, noPath.stderr).toBe(21); expect(last(noPath)).toMatchObject({ supersedeCheck: expect.stringMatching(/^supersede not checked/) });
    const withPath = run(process.execPath, [...args, '--report', 'research/plan.md']); expect(last(withPath).supersedeCheck).toMatch(/^checked/);
  });
  // ---- scope gate (Nathan 2026-12-16): review-submit.sh asks `swp-review.mjs scope-check` before anything is written or pushed ----
  const CC = 'C:/Users/nreed/Control Center/docs/swp/env-realism-exchange-2026-12-16/after';
  const REAL = join(process.env.USERPROFILE || process.env.HOME || '', '.claude/workflow');
  const haveAfter = existsSync(join(CC, 'swp-review.mjs')) && existsSync(join(CC, 'yourarium.md')) && existsSync(join(REAL, 'bin/swp-lib.mjs'));
  const typedArgs = (id: string, type = 'investigation') => ['--lane', 'IMP1', '--report', 'research/plan.md', '--type', type, '--request', id, '--base', sh.C0, '--req', 'R400', '--ask', 'q'];
  const pushedCount = () => packets().filter(p => /exchange-packet/.test(p)).length;
  it('scope gate: a refusal exits 6 with the tool reason and writes/pushes nothing (stub tool that refuses)', () => {
    const deny = join(root, 'swp-deny.mjs'); writeFileSync(deny, 'console.log(JSON.stringify({allowed:false,reason:"outside the approved scope of this transport: use the manual route"}));process.exit(1);\n');
    const before = pushedCount(), st = git(['status', '--porcelain']); swpBin = deny;
    try { const r = submit(typedArgs('ER2-INV-1')); expect(r.status).toBe(6); expect(r.stderr).toMatch(/scope check refused.*outside the approved scope/); expect(pushedCount()).toBe(before); expect(git(['status', '--porcelain'])).toBe(st); }
    finally { swpBin = join(root, 'swp-allow.mjs'); }
  });
  it('scope gate: tool missing exits 6 and nothing is pushed; untyped legacy packets never call the tool', () => {
    const before = pushedCount(); swpBin = join(root, 'does-not-exist.mjs');
    try { const r = submit(typedArgs('ER2-INV-2')); expect(r.status).toBe(6); expect(r.stderr).toMatch(/scope check unavailable/); expect(pushedCount()).toBe(before);
      const leg = submit(['--lane', 'L9', '--report', 'research/report.md', '--impl', sh.IMPL, '--req', 'R9', '--ask', 'q']); expect(leg.status, leg.stderr).toBe(2); } // legacy reaches its watcher (timeout 2), not the gate
    finally { swpBin = join(root, 'swp-allow.mjs'); }
  });
  it.skipIf(!haveAfter)('scope gate against the PROPOSED real tool (after/ copy): ER2 ids refused (route not active), RR-CN-1 research and result reviews still pass', () => {
    const bin = join(root, 'realbin'); mkdirSync(bin, { recursive: true }); mkdirSync(join(root, 'realprof'), { recursive: true });
    copyFileSync(join(CC, 'swp-review.mjs'), join(bin, 'swp-review.mjs')); copyFileSync(join(REAL, 'bin/swp-lib.mjs'), join(bin, 'swp-lib.mjs'));
    writeFileSync(join(root, 'lookup-config.json'), '{"pathAliases":{},"extraExcluded":[]}');
    const prof = readFileSync(join(CC, 'yourarium.md'), 'utf8').replace(/roots: \[[^\]]*\]/, `roots: ["${work.replace(/\\/g, '/')}"]`).replace(/remotes: \[[^\]]*\]/, 'remotes: []');
    writeFileSync(join(root, 'profiles', 'yourarium.md'), prof); // GB_WORKFLOW_PROFILES also points the exchange at this file; procedureRevision absent is flagged, which is fine here
    const cc = spawnSync(process.execPath, [join(bin, 'swp-review.mjs'), 'scope-check', '--cwd', work, '--transport', 'review-pr', '--type', 'result-review', '--request', 'R1'], { encoding: 'utf8' });
    if (cc.status !== 0) { writeFileSync(join(root, 'profiles', 'yourarium.md'), '---\nswp:\n  procedureRevision: "9.9.9"\n---\n'); throw new Error('proposed tool does not classify the scratch repo: ' + cc.stdout + cc.stderr); }
    swpBin = join(bin, 'swp-review.mjs');
    try {
      const before = pushedCount();
      const wrongPrefix = submit(typedArgs('R401-inv-1')); expect(wrongPrefix.status).toBe(6); expect(pushedCount()).toBe(before);
      const wrongType = submit(typedArgs('ER2-INV-3', 'research')); expect(wrongType.status).toBe(6);
      const pass = submit(typedArgs('RR-CN-1-a', 'research')); expect(pass.status, pass.stderr).toBe(2); expect(pass.stderr).not.toMatch(/scope check/); // passed the gate; times out at its watcher
      expect(pushedCount()).toBe(before + 1);
    } finally { swpBin = join(root, 'swp-allow.mjs'); writeFileSync(join(root, 'profiles', 'yourarium.md'), '---\nswp:\n  procedureRevision: "9.9.9"\n---\n'); }
  });
});
