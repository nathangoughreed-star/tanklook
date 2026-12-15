# IMP1: exchange contract implementation notes, WORKFLOW section 3 draft input, resumption, and the live end-to-end test plan

Lane IMP1, 2026-12-15 (R381-R384). Draft only. Nothing here changes WORKFLOW.md or any profile; the SWP coordinator integrates under change control.
The single contract text is QA-17's block (`WORKFLOW-0.2.2-draft.md` section 3a); this file lists only where the implementation differs or adds, so no second draft exists.

## 1. Implementation vs the QA-17 block (updated for R385; send wording corrections to the QA-17 session)

Aligned with the updated block: types `research`, `investigation`, `plan-review`, `result-review`, `verification`; binds as in the table (investigation `baseline`; verification `findings`, `correction`, `of`,
the last two being identifiers matched exactly, not revisions); reply marker without `role`, with `verdict=accept|action|info` (a marker without a verdict is malformed; a `research` reply is always `info`);
provenance = PR #3 + app `chatgpt-codex-connector` + author login `nathangoughreed-star` (all 43 PR #3 connector comments post as that login), so without the author no reply satisfies a gate; the
full `SWP-Request: v=1` header (Job, Type, Request, Seq/Supersedes/Attempt, Route/Phase/Scope, Binds, Procedure, Timeout/Authority, Reply-Marker) is generated into every typed packet.

Remaining differences (listed on purpose):

| Item | Block | Implemented | Why |
|---|---|---|---|
| Request marker | not specified | the machine-read request line carries `role=request` (and `attempt=1|2`, optional `report=`, `supersedes=`, `timeout=`, `landed=`); a role-less marker is a response | lets the parser tell a request from a reply even if quoted back; the header's Reply-Marker (role-less) is printed inside the header code block |
| `landed` | an explicit `landed` bind | a request-side `landed=<sha>` attribute for result-review; the reply still echoes `impl` and matches it OR the landed sha | same rule (explicit alias, no ancestor test), the reply format stays as the block says |
| Header values | Route, Phase, Scope, Procedure | route must be one of direct, result, plan-and-result, investigation (`--route`; `automatic` is a transport kind and is refused, exit 6); if omitted a type-based guess is used and the header and `exchanges[].headerFlags` say `route-defaulted`. Procedure comes from the job profile `procedureRevision` (env `GB_WORKFLOW_PROFILES` overrides the profile folder); unreadable = `UNKNOWN` and `procedure-defaulted`. Phase from the type, scope = request id | defaults are always flagged, never silent. Reading the recorded route with `swp-review.mjs decide/record` is not wired (decide needs per-subject answers); supply `--route` |
| Active-review signal | "observably active" | the only observable sign implemented: a trusted-author PR #3 comment posted after the request that names the request id and carries no valid reply | nothing else is observable from the public channel; absent this signal reconcile goes straight to the retry decision |
| Newer bound revision | superseded | checked only when the request carries `report=<path>`: the latest commit touching it on origin/main differs from the bound doc revision | without a path the revision cannot be looked up |
| `info` on a gate type | allowed by the reference check | allowed (any of the three verdicts satisfies receipt for a non-research type); the coordinator reads the verdict | as in the reference |
| Receipt vs gate | a valid reply is receipt | `exchanges[].gate` (`gateEffect`): `accept` may clear after the coordinator checks evidence; `action` never clears until findings are disposed; `info` on a gated type clears only when the coordinator records it answers the questions; research gates nothing | T8f |
| Supersede check | recorded honestly | the retry records `checked (seq and bound revision)` or `supersede not checked (seq only...)` when there is no `report=` path (always for verification without a report); it is in the attempt-2 packet and `exchanges[].supersedeCheck`. Typed submits pass `report=` whenever `--report` is given | T8g |
| One in flight | at submission | typed: serial by default (`--no-serial 1` overrides); legacy: only with `--serial 1` | default-on for legacy is a default change, Nathan's decision |

One automatic retry (Nathan C3, implemented in `review-submit.sh` + `exchange.mjs reconcile`): on a watcher timeout it reconciles in the block's order (valid reply -> answered, exit 0; review observably active -> wait one more
timeout; superseded seq or newer bound revision -> exit 4; otherwise retry exactly once). Never observed on the branch -> the same packet is pushed again; delivered but unanswered -> a short re-announce packet with no new content
(`...-s<seq>-a2-...md`). Both carry the SAME job/type/request/seq/binds with `attempt=2` and are one logical request (`exchanges[]` shows one row with `attempt: 2`); a second valid reply is counted as
`duplicateReplies`, never a second review; correction limits are counted per scope as before. If attempt 2 also times out the exit is 2 with `state: blocked, operationalIssue: true, escalateToNathan: false`, `exchanges[]`
shows `blocked` with the operational-issue reason, and nothing is resent. `--no-retry 1` (scratch only) reports the first timeout without retrying. The retry runs inside the same background job, so waiting still costs no tokens.

## 2. WORKFLOW.md section 3 draft input (for the SWP coordinator)

Adopt QA-17 block 3a as written, with these implementation facts: marker `swp-exchange v=1 role=<request|response> job type request seq binds=<k>:<sha>[,..]` plus optional `report=<public path>`,
`supersedes=<seq|request id>`, `timeout=<min>`, `of=<request id>` (verification), `landed=<sha>` (result requests only, the single explicit alias for a queue-merge sha of the same content),
`verdict=` (responses). Identity is `job/type/request`; `seq` orders attempts; satisfaction needs the same job, type, request, seq and every bind (prefix match, 12+ hex both sides, no ancestor test).
A response is valid only on a line of its own outside quotes, fences, inline code and indented code, from the trusted channel, app and author. Malformed markers (unknown type, missing or extra bind,
short revision, unknown or duplicate attribute) satisfy nothing and are reported. Targeted verification counts as the correction's review round (`scopeRounds`).

## 3. Coordinator resumption (documented and tested in scratch)

- Mechanism: `review-submit.sh` (typed) ends by `exec`-ing `node scripts/dep-watch.mjs exchange ...`. Run it with the Bash tool's `run_in_background` and end the turn. The watcher is a plain background job;
  when it exits, the harness's native job completion re-invokes the session that launched it. The exit code (0 reply, 2 timeout = blocked, 3 source failed = unknown, 4 superseded, 5 duplicate or transport busy, 6 bad usage) and the LAST stdout line (JSON: type, request, seq, status, verdict, `resume`) are the only data; zero model tokens while waiting.
- What a plan request resumes: the launching session (`resume.wakes`, the `--lane`). `resume.owner` is the coordinator of record read from the `Coordinator of record:` line of `HANDOFF.md` on origin/main (today: Coordinator 41). A plan decision belongs to the coordinator, so when a lane launched it the launcher forwards the exit JSON once; when the coordinator launched it, it is woken directly. Result-review requests name the launching lane as owner; plan-review and verification name the coordinator of record.
- Tested (test/exchange.test.ts, scratch): watcher run as a detached child, exit code 0 and parsed last line `resume {wakes: IMP1, owner: Coordinator 99}`; timeout exit 2 with `blocked` and then the one retry; superseded exit 4. NOT testable in scratch: the harness's own re-invocation of a session on job completion, which the live test proves.

## 4. What the live end-to-end test would do (for Nathan's approval; NOT run)

Preconditions: this change landed through the merge queue and live; the profile diff applied by the coordinator; one independent review of the diff done (one round plus one correction); Nathan's separate yes.
1. The coordinator of record runs one real, low-stakes PLAN request: `bash scripts/review-submit.sh --lane <ID> --report <public plan doc already on main> --type plan-review --request <job-stable id> --base <main sha> --req R383 --ask "..."` in the background, then ends the turn. One packet is pushed to `review/wi1-pilot` (PR #3 is only commented on by ChatGPT; nothing is posted by us to the PR).
2. The trusted ChatGPT app replies on PR #3 with one `swp-exchange role=response ... type=plan` line. Expected: watcher exits 0, the session is re-invoked, the exit JSON names the coordinator of record, `exchanges[]` shows `validated`.
3. The same plan reply is shown NOT to satisfy a result request for the same path (the watcher for a result request on the same report keeps waiting; checked from the exchange state, no second ChatGPT run needed).
4. One RESULT request on a landed report: same flow. Then one targeted VERIFICATION naming the result request: counts as the correction's round.
5. Negative checks without new ChatGPT runs: a quoted request marker and a foreign-author comment are not counted (observed via a dry state export).
6. Control Center shows the three states read-only (needs the reader patch applied by that job's coordinator).
Costs: up to three ChatGPT reviews, serial; no Nathan involvement between submission and the resumed report; failure modes are exit 2 (blocked, owner decides) or 3 (unknown). Record in `research/decisions.md`; only then mark R15 proven and add `plan` to the automatic transport.
