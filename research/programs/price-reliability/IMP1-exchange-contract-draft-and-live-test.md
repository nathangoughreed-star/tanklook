# IMP1: exchange contract implementation notes, WORKFLOW section 3 draft input, resumption, and the live end-to-end test plan

Lane IMP1, 2026-12-15 (R381-R384). Draft only. Nothing here changes WORKFLOW.md or any profile; the SWP coordinator integrates under change control.
The single contract text is QA-17's block (`WORKFLOW-0.2.2-draft.md` section 3a); this file lists only where the implementation differs or adds, so no second draft exists.

## 1. Implementation vs the QA-17 block (send wording corrections to the QA-17 session)

| Item | QA-17 block | Implemented (scripts/lib/exchange.mjs) | Note |
|---|---|---|---|
| Type names | `plan-review`, `result-review` | `plan`, `result` (as briefed) | rename is one table entry |
| Investigation bind | `baseline` | `baseline` | aligned |
| Verification binds | `findings`, `correction`, `of` | `correction` bind plus `of=` attribute; no `findings` yet | deferred: `findings=<ids>` echo |
| Reply marker | no role/verdict | `role=request|response`, response needs `verdict=approved|changes-requested|blocked|inconclusive` | stricter on purpose: the printed template can never be a verdict |
| Header `SWP-Request: v=1` | every request | the packet prints Job, Type, Request, Seq, Binds, report, questions and the request marker; the full header (Route/Phase/Scope/Procedure/Authority) is not generated | deferred, packet text only |
| Trust | channel + app + author | PR #3 + `chatgpt-codex-connector` + author login `nathangoughreed-star` (QA-17 a), also applied to the legacy matcher | ASSUMPTION to verify read-only against one real PR #3 comment: QA-17 says the connector posts as the owner's own login |
| Legacy | satisfies no new gate | historical-identified (packet evidence from review-submit.sh) or ambiguous; neither satisfies a typed request; `chatgpt-review:` variants recorded as historical only | Nathan amendment 1 |
| One in flight | at submission | typed submits wait (zero tokens) until open requests are answered/blocked/superseded; wait timeout = exit 2 BLOCKED, nothing pushed. Legacy only with `--serial 1` | default-on for legacy is deferred (default change) |
| Timeout | blocked | watcher exit 2 prints `blocked:true`; `exchanges[]` shows `blocked` (reason timeout/superseded); legacy packets past 240 min with no reply are listed in `blockedLegacyPackets` and one info flag | never resent |

## 2. WORKFLOW.md section 3 draft input (for the SWP coordinator)

Adopt QA-17 block 3a as written, with these implementation facts: marker `swp-exchange v=1 role=<request|response> job type request seq binds=<k>:<sha>[,..]` plus optional `report=<public path>`,
`supersedes=<seq|request id>`, `timeout=<min>`, `of=<request id>` (verification), `landed=<sha>` (result requests only, the single explicit alias for a queue-merge sha of the same content),
`verdict=` (responses). Identity is `job/type/request`; `seq` orders attempts; satisfaction needs the same job, type, request, seq and every bind (prefix match, 12+ hex both sides, no ancestor test).
A response is valid only on a line of its own outside quotes, fences, inline code and indented code, from the trusted channel, app and author. Malformed markers (unknown type, missing or extra bind,
short revision, unknown or duplicate attribute) satisfy nothing and are reported. Targeted verification counts as the correction's review round (`scopeRounds`).

## 3. Coordinator resumption (documented and tested in scratch)

- Mechanism: `review-submit.sh` (typed) ends by `exec`-ing `node scripts/dep-watch.mjs exchange ...`. Run it with the Bash tool's `run_in_background` and end the turn. The watcher is a plain background job;
  when it exits, the harness's native job completion re-invokes the session that launched it. The exit code (0 reply, 2 timeout = blocked, 3 source failed = unknown, 4 superseded, 5 duplicate or transport busy, 6 bad usage) and the LAST stdout line (JSON: type, request, seq, status, verdict, `resume`) are the only data; zero model tokens while waiting.
- What a plan request resumes: the launching session (`resume.wakes`, the `--lane`). `resume.owner` is the coordinator of record read from the `Coordinator of record:` line of `HANDOFF.md` on origin/main (today: Coordinator 41). A plan decision belongs to the coordinator, so when a lane launched it the launcher forwards the exit JSON once; when the coordinator launched it, it is woken directly. Result and verification requests name the launching lane as owner.
- Tested (test/exchange.test.ts, scratch): watcher run as a detached child, exit code 0 and parsed last line `resume {wakes: IMP1, owner: Coordinator 99}`; timeout exit 2 with `blocked`; superseded exit 4. NOT testable in scratch: the harness's own re-invocation of a session on job completion, which the live test proves.

## 4. What the live end-to-end test would do (for Nathan's approval; NOT run)

Preconditions: this change landed through the merge queue and live; the profile diff applied by the coordinator; one independent review of the diff done (one round plus one correction); Nathan's separate yes.
1. The coordinator of record runs one real, low-stakes PLAN request: `bash scripts/review-submit.sh --lane <ID> --report <public plan doc already on main> --type plan --request <job-stable id> --base <main sha> --req R383 --ask "..."` in the background, then ends the turn. One packet is pushed to `review/wi1-pilot` (PR #3 is only commented on by ChatGPT; nothing is posted by us to the PR).
2. The trusted ChatGPT app replies on PR #3 with one `swp-exchange role=response ... type=plan` line. Expected: watcher exits 0, the session is re-invoked, the exit JSON names the coordinator of record, `exchanges[]` shows `validated`.
3. The same plan reply is shown NOT to satisfy a result request for the same path (the watcher for a result request on the same report keeps waiting; checked from the exchange state, no second ChatGPT run needed).
4. One RESULT request on a landed report: same flow. Then one targeted VERIFICATION naming the result request: counts as the correction's round.
5. Negative checks without new ChatGPT runs: a quoted request marker and a foreign-author comment are not counted (observed via a dry state export).
6. Control Center shows the three states read-only (needs the reader patch applied by that job's coordinator).
Costs: up to three ChatGPT reviews, serial; no Nathan involvement between submission and the resumed report; failure modes are exit 2 (blocked, owner decides) or 3 (unknown). Record in `research/decisions.md`; only then mark R15 proven and add `plan` to the automatic transport.
