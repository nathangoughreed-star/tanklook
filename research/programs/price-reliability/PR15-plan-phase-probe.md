# PR15: plan-phase probe and a reusable exchange contract (SWP acceptance test R15, widened by R383)

Lane PR15, 2026-12-15. Investigation only: scratch copies of the scripts against a local bare git repo with a stubbed GitHub fetch. No network write, PR #3 untouched, no real watcher started, no real script changed. **Nothing here is in force.** Implementing any part is a route change that needs Nathan's separate approval, and a review of the change itself.

## 1. Verdict

**Not without changes.** The procedure already requires phase and revision echo (WORKFLOW.md section 3); the YourArium route cannot carry a plan review safely today, and the same gap would let any second request type (investigation, verification) be mistaken for a result review. The gap is small and uniform: no component carries a phase or a type, and the one place that compares implementation SHAs treats any ancestor or descendant as equal. A single exchange contract with an explicit `type`, exact binding and a type-aware marker fixes it end to end for all three projects. Until it is approved and proven, plan review stays manual (matches the current yourarium profile: transport `manual-plan`).

## 2. Where phase is (not) represented today

| Component | File | Phase or type present? |
|---|---|---|
| Packet text | `scripts/review-submit.sh` | No. Fixed fields: Report, Report revision, Implementation SHA, R-number, Lane. `--impl` is mandatory and resolved to a commit |
| Reply marker | `<!-- yourarium-review report= revision= implementation= -->` | No. Regex in `dep-watch.mjs` and `current-sync.mjs` is strict (three attributes, this order, nothing else) |
| Watcher matching | `scripts/dep-watch.mjs` + `exactReviewMatch` in `current-sync-lib.mjs` | No. Matches report path, revision prefix, and implementation by prefix OR by `related()` (either commit is an ancestor of the other) |
| Watcher single-flight key | `dep-watch.mjs` | Hash of kind + report + revision + impl; no phase |
| State export | `current-sync.mjs --json`: `reviews[]`, flags | No. `reviews[]` rows are report/revision/implementation/comment/created/app; verdict flags are keyed by report path |
| Verdict logic | `reviewVerdict` (`current-sync-lib.mjs`) | No. Revision compared by blob equality; implementation by prefix or `related()` |
| Missed-transition check | `current-sync.mjs` | No. A packet counts as reviewed if ANY marker has the same report path, any revision |
| Control Center reader | `Control Center/lib/reviewloop.mjs` | No. Packets keyed by report path only; `received/stale` from the flags or from revision prefix; no phase field in output |

## 3. Scratch results

Setup: local bare origin with `main` (base C0, plan doc at C1, code I, result doc at C3) and `review/wi1-pilot`; stub replaces `fetch` so only the PR #3 comments URL answers, from a fake JSON file. Scratch is under the session scratchpad (`pr15/`: `work/`, `stub.mjs`, `cc.mjs`, `sync.json`). Packets and watchers were run for real; the watcher was run with `--timeout-min 0` so each case is one poll.

| # | Case | Result | Verdict |
|---|---|---|---|
| A | Submit a plan packet (report=plan doc, `--impl` = base sha) with `review-submit.sh` | Accepted; packet is byte-for-byte the same shape as a result packet; nothing says "plan" | FAIL (indistinguishable) |
| B | Plan marker (plan.md, C1, base) against a result watcher (result.md, C3, I) | timeout, no match | PASS (different report path separates them) |
| C | Plan marker (plan.md, C1, base) against a result watcher for the SAME path (plan.md, C1, I) where base is an ancestor of I | **satisfied** | FAIL: plan reply satisfies a result watch |
| D | Marker with impl=I (plan.md, C1, I) against a plan watcher (plan.md, C1, base) | **satisfied** | FAIL: result reply satisfies a plan watch |
| D2 | Control: plan marker vs plan watcher, same triple | satisfied | PASS (expected) |
| E | Plan doc edited later (new revision); result watcher takes revision = latest commit touching the path; marker carries the older plan revision | timeout | PASS (revision binding holds when the revision differs) |
| E2 | Marker revision shorter than the expected full sha | timeout | PASS (fails closed) |
| E3 | Marker full sha, watcher expects a short prefix | satisfied | Note: prefix match is by design; short prefixes are weaker binding |
| F | Marker with an extra `phase=plan` attribute (appended, or first) | timeout both ways | PASS but unusable: the regex ignores the whole marker, so a phased reply is invisible, never matched, never exported |
| F3 | Differently named marker (`yourarium-plan-review`) | timeout | PASS (invisible to everything, including the state export) |
| G | Trusted app quoting the packet's marker line inside backticks | **satisfied** | FAIL (pre-existing; any quote of the marker template counts as a verdict) |
| H | Same marker from an untrusted app | timeout | PASS |
| I | `current-sync --json` with a row waiting on ChatGPT for plan.md plus impl sha I, and a plan marker (plan.md, current revision, base) | Flag "ChatGPT review of research/plan.md COMPLETE for the current revision" on the row that is waiting for a RESULT review | FAIL |
| J | Same export: missed-transition check | Packet for a report path is suppressed by any marker with that path, whatever its revision or phase | FAIL (latent; bites only when the path is shared) |
| K | Control Center `buildReviewLoop` on that export | plan.md shown "review received for the current revision"; no phase field exists in any packet row | FAIL (cannot show a phase; inherits C and I) |
| L | Duplicate watcher key for a plan and a result with the same report/revision/impl triple | Identical key (single-flight collision) | Note |

Conclusions. (1) Separation today relies only on the report PATH differing; any plan and result that share a path (plan updated in place into the report, or a plan tested as the report) are confused by the ancestor rule (C, D, I). (2) Revision binding is sound when the revision differs, and unsound for implementation because `related()` is meant for the queue-merge-sha case, not for phases. (3) A phase cannot be added to the marker without touching all three parsers at once, because the parsers silently drop what they do not recognize. (4) Case G is independent of phases and worth fixing in the same change.

## 4. The exchange contract (draft, project-neutral)

Extends, does not replace, WORKFLOW.md sections 2-4 (routes, request contents, transport) and routing-matrix section 2 (phase binding table). It adds no authority: findings stay advice, nothing a reviewer says grants scope, acceptance or release.

### 4.1 Envelope (every request, every type)

`job`, `type`, `request-id` (stable, e.g. `R383-plan-1`), `seq` (attempt number, starts at 1), `submitter` (role and session), `procedure-revision` (plus the applicable text, per WORKFLOW.md 3.7), `binds` (per type, below), `timeout`, optional `supersedes=<request-id>`, authority digest, evidence list, questions.

Reply marker (the only machine-read form):

`<!-- swp-exchange v=1 job=<job> type=<type> request=<request-id> seq=<n> binds=<key>:<sha>[,<key>:<sha>...] -->`

The reply must echo every bind. The new prefix `swp-exchange` is read alongside the legacy `yourarium-review` marker; a legacy marker is a result-review only when its implementation sha differs from the base sha of the request (else ambiguous: recorded, satisfies nothing). Parsers read key=value pairs in any order and treat an unknown `type`, a missing key, or an extra unknown bind as "not a valid reply" (recorded as malformed, never as satisfied).

### 4.2 Types

| Type | Purpose | Binds (reply must echo all) | Who may submit | Valid transport | What it satisfies | What it NEVER satisfies |
|---|---|---|---|---|---|---|
| `research` | Gather information for a decision; no verdict | `brief:<doc@sha>` | Coordinator or lane, inside an approved objective | Any approved transport that lists `research` in its phases | Nothing gated. Informational input; its output enters the plan or the investigation as cited evidence | Any gate: plan, result, investigation, verification |
| `investigation` | Independent diagnosis or comparative research the route `investigation` requires | `brief:<doc@sha>`, `baseline:<sha>` | Coordinator, under an approved objective (Nathan authorizes the objective) | As above | The investigation-route gate for that brief and baseline | Plan review, result review, verification; an investigation conclusion is not a verdict on any later design |
| `plan-review` | Review a design before committing to it | `plan:<doc@sha>`, `base:<sha>` (code revision the plan applies to) | Coordinator or the owning lane | As above | The plan gate for that plan revision and that base | Result review. A plan verdict never closes the result gate. A changed plan revision, or a plan change that invalidates a reviewed assumption, reopens it |
| `result-review` | Review a tested checkpoint before acceptance | `report:<doc@sha>`, `impl:<sha>`, optional `plan-request:<id>` | Coordinator or the owning lane | As above | The result gate for exactly that report and implementation revision | A later revision; plan review; verification of other findings. The queue-merge sha case is an explicit `landed:<sha>` alias, not an ancestor test |
| `verification` (targeted) | Confirm named corrections close named findings | `findings:<ids>`, `correction:<sha>`, `of:<request-id>` of the review being answered | The lane that made the correction | As above | Closure of exactly the listed findings | New scope; the original gate by itself; any other request |

Rules shared by all types:
- Satisfaction is exact: same job, same type, same request-id, every bind equal by prefix (minimum 12 hex characters). No ancestor or descendant test anywhere except the declared `landed` alias.
- A reply never satisfies a request of another type, even with identical binds. The type is part of the match key, the watcher single-flight key and the state export key.
- Trusted reviewer identity is unchanged: the designated PR (or pack/reply channel), the trusted app, and the job's own transport. Quoted markers do not count: a marker counts only on a line of its own, outside code spans and quote blocks, at the start of the reply body.
- Evidence and procedure echo (WORKFLOW.md 3): a correct echo shows receipt, not that the procedure was followed; the two are reported separately. A mandatory gate is cleared only after the coordinator also checks evidence and policy text, and rechecks the current revision at acceptance.

### 4.3 Timeout, duplicate, supersede

- One request in flight per transport (unchanged). A second request of the same type for the same request-id is a duplicate and is refused at submission; a corrected request is a new `seq` with `supersedes`.
- Timeout (default 240 min, unchanged): shown as blocked; never silently resent; the owner decides to extend, resubmit as a new seq, or take the manual route. Source failure (exit 3) is "unknown", never a negative result.
- Supersede: a reply to a superseded seq is recorded and shown, but never satisfies any gate. Superseding a request that already has a valid reply is allowed only by the coordinator with a stated reason, and the earlier reply stays visible.
- The one-review-plus-one-correction counter is kept per review scope and phase (WORKFLOW.md 2): `verification` rounds count against the scope that produced the findings, not as new reviews.

### 4.4 Automatic resumption

- Automatic transport (YourArium): submission and watch are one operation; the watcher is a background job keyed by (job, type, request-id); its exit status re-invokes the owning coordinator session. 0 = valid reply for that exact key, 2 = timeout, 3 = source failed (unknown), 4 = superseded or impossible, 5 = duplicate, 6 = bad usage. Zero model tokens while waiting. The state export publishes `exchanges[]` with type, request, seq, state (`submitted|reply|valid|malformed|superseded|timeout`), binds and comment id, so a dashboard and `check` show the type. The reader only observes (OR-21).
- Manual transports (Calc, Control Center): the same envelope and marker fields travel in the pack's entry page and in the reply template. There is no watcher; resumption is at import (`check`), as today. A manual transport never claims "automatic".

### 4.5 What differs by project (transport only; the contract is identical)

| | YourArium | Calc (private) | Control Center (local) |
|---|---|---|---|
| Transport today | PR #3 packet + trusted app marker + `dep-watch` | Queued REVIEW message, `/pack`, Nathan uploads, reply file imported | Review pack zip, Nathan relays, review file committed |
| Visibility | public | screened | screened |
| Types needed first | all five | result-review, plan-review | result-review, plan-review |
| Reply marker location | PR comment | first line of the reply file | first line of the review file |
| Resumption | automatic | at `check` | at `check` |
| Who changes the project side | YourArium coordinator (own shipping rules) | Calc coordinator (private tree) | Control Center session |

## 5. Minimal change set to make it real

Smallest end-to-end change in YourArium (the only automatic route), no new infrastructure:

| File | Change | Approver |
|---|---|---|
| `scripts/current-sync-lib.mjs` | One shared `parseExchangeMarkers(body)` (new `swp-exchange` grammar read ALONGSIDE the legacy marker, not by adding `phase=` to the old one; a legacy marker counts as a result-review only when its implementation sha differs from its base sha, otherwise it is ambiguous, recorded and satisfies nothing); `exactReviewMatch` and `reviewVerdict` take `type` and compare binds exactly; `related()` only for `landed` | Nathan (route change) + independent review of the diff |
| `scripts/dep-watch.mjs` | `review` kind takes `--type`, `--request`, `--binds`; match key and lock key include type and request; imports the shared parser instead of its own regex; exits 4 on supersede | same |
| `scripts/review-submit.sh` | `--type` (required), `--request`, `--binds` (plan: `--plan`, `--base`); packet prints Type, Request, Binds and the exact marker; `--impl` required only for result-review | same |
| `scripts/current-sync.mjs` | Use the shared parser; export `exchanges[]` with type; verdict flags keyed by (type, request); missed-transition check by (type, request, revision) | same |
| `Control Center/lib/reviewloop.mjs` + tests | Read `exchanges[]`, show type, key by (type, report/brief); legacy rows shown as result-review | Control Center session; Nathan approves the route change |
| `~/.claude/workflow/profiles/yourarium.md` | `review-pr` transport `phases` gains `plan` (and later `investigation`, `verification`); `manual-plan` stays as the documented fallback until the acceptance plan passes | Nathan |
| `WORKFLOW.md` (or the placement chosen in section 7) | Contract text of section 4; the R15 row of the routing matrix marked proven only after acceptance | Nathan (owner of the procedure) |
| Calc and Control Center profiles and templates | Add `type`, `request`, `binds` to the reply template and entry page; no automatic claim | Each project's coordinator; Nathan approves |

Not changed: the trusted app list, the designated PR, `queue.sh`, merge-queue behaviour, `status.mjs`, the one-in-flight rule. Case G (quoted marker) is fixed inside the parser change.

## 6. Authorization needed, and safeguards preserved

Each needs Nathan's explicit yes; none is implied by this document. CLAUDE.md freezes communication infrastructure (manual inbox check only), and WORKFLOW.md section 4 says any route change needs his approval for that route.

0. Treat this as a separate SWP revision (v0.3 or an amendment to section 3) under section 10 change control, outside v0.2; status needs-confirmation.
1. Lift the freeze for the specific files in section 5 (a bounded change, not general unfreezing).
2. Approve the contract text and its placement (section 7).
3. Approve the profile edit (transport phases) for YourArium, and the template edits for Calc and Control Center through their coordinators.
4. Approve one independent review of the change itself (the diff and tests) by the usual route, one round plus one in-scope correction.
5. Authorize the final live exchange (step 6 of the acceptance plan), including that it posts one packet to the review PR and that the reviewer app replies.

Safeguards preserved: only Nathan authorizes objectives, scope, release and acceptance; a model reply (including ChatGPT) is advice and never authorization; plan verdict never satisfies a result gate; unknown is never a pass; source failure is not a negative; public route carries only public data; trusted-app and designated-PR checks unchanged; one request in flight; one review plus one correction; no silent resend; the manual route remains the fallback.

## 7. Placement and change control (SWP coordinator's input folded in, 2026-12-15)

Peer opinion from the SWP coordinator, weighed against the files (it grants nothing):

- **Where it lives:** a WORKFLOW.md amendment anchored in section 3 (request and response contract), not a provider package. Each job profile keeps only its transport binding. The amendment cites, rather than restates, section 4 ("one in flight per transport", "no response within its timeout is blocked, not silently resent").
- **Framing:** the procedure already requires phase. Section 3 items 1, 2, 6 and 7 require job, route, phase and a stable id, pinned revisions per phase (plan plus base; implementation plus report), an authority digest and the procedure revision, and the reply must echo id, phase and revisions. The finding is that **the tools (reply marker, watcher, state export, reviewloop reader) drop what the procedure already requires**, not that a new requirement is being invented. What the amendment adds: the type set beyond plan and result (research, investigation, targeted verification), exact-match satisfaction (ancestor matching only for result review), "a reply satisfies only its own type", supersede/timeout/duplicate keys, and the marker grammar as the machine form of items 1-2. That an investigation satisfies only the investigation gate rests on section 2's `investigation` route (an investigation may precede a design and never stands in for a required plan or result review).
- **Not part of SWP v0.2.** v0.2 (audit fix F4) has a fixed approved scope owned by the coming SWP coordinator. This is a separate later revision (v0.3, or a numbered amendment to section 3) through section 10 change control, which needs Nathan's approval. State is **needs-confirmation**.
- **One writer per file set.** Any change to the Control Center `lib/reviewloop.mjs` goes through the Control Center job's coordinator; the YourArium scripts through the YourArium coordinator; Calc templates through Calc's. This lane edits none.
- **Owner requirements check** (`Control Center/docs/owner-requirements.md`): OR-13 (no relaying by Nathan): automatic resumption is fine; manual transports keep only the section 4 card and never ask him to paste markers or ids. OR-21 (Control Center messaging deferred): the reviewloop reader may observe the exchange state, never send, resend or trigger. OR-2/OR-3 (read-only dashboard, workflow works without it): resumption never depends on the dashboard (it is the watcher exit and `check`). OR-14 (privacy): marker fields carry job id, type, request id and shas only, never names, paths or data (this removes the report PATH from the marker's role as the key; the path stays in the packet, which travels the job's own screened route). OR-16 (one review plus one correction): a targeted verification counts as the review round of the correction (section 4.3), not as an extra review. No conflict found; OR-14 requires a decision on whether the public YourArium marker may keep the report path, which is already public data today, so YourArium keeps it as an optional bind while Calc and Control Center use request id only.
- Origin of placement answer: received through the coordinator, not from the SWP session directly. The SWP coordinator role is "moving to a fresh session"; address the fresh one.

## 8. Tests that would prove the change (all scratch, same harness as section 3)

1. Parser: legacy marker reads as `result-review` only when impl differs from base, otherwise ambiguous and non-satisfying; new marker parses in any attribute order; unknown type, missing bind, extra bind, quoted or code-span marker are all malformed.
2. Cases B-L above re-run: C, D, I, K must become non-matches/typed; A produces a packet that names its type; F becomes usable; G fails closed.
3. Cross-type matrix: for each of the five types as reply and as request, only the diagonal satisfies (25 cells; 5 pass).
4. Revision binding: reply for plan rev1/base b1 does not satisfy a request for rev2 or base b2; result reply with impl I does not satisfy a request for impl I2 even when I is an ancestor; `landed` alias is the only exception.
5. Supersede and duplicate: reply to a superseded seq recorded, not satisfying; duplicate submission refused; timeout exit 2; source failure exit 3.
6. State export and Control Center reader: `exchanges[]` carries type; the reviewloop shows plan and result for one path as two items.
7. Existing unit tests for `current-sync-lib` and the watcher still pass (legacy markers unchanged).

## 9. Acceptance plan (last step is the live end-to-end exchange)

1. Nathan approves the change set, wording and placement (section 6, items 1-3).
2. Implement in a worktree; scratch tests of section 8 all green; no live route touched.
3. Independent review of the change (diff, tests, risks), one round plus one in-scope correction.
4. Dry run on the scratch harness with the CORRECTED scripts: all five types, cross-type matrix, supersede, timeout.
5. Queue and land through the merge queue; confirm the legacy marker path still works against the existing PR #3 history (read-only).
6. **Authorized live end-to-end exchange (needs Nathan's separate yes).** One real, low-stakes request per type needed first (plan-review, then result-review, then a targeted verification): automatic submission by script, packet visible on the review branch, receipt by the trusted app, a valid typed marker, the watcher exits 0, the coordinator session is resumed by the job completion, the state export and Control Center show the type and the right state, and the plan reply is shown NOT to satisfy the result request. No Nathan involvement between submission and the coordinator's resumed report. Record in `research/decisions.md`; only then change R15 to "proven" and add `plan` to the automatic transport.

## 10. Risks

- Parser change touches the live review loop: mitigated by reading legacy markers as `result-review` and landing through the queue with the scratch matrix.
- Template drift between ChatGPT's replies and the new marker: mitigated by the packet printing the exact marker and by treating anything else as malformed (visible, not silently dropped).
- Stricter exact matching makes some replies fail that used to pass (short revisions, ancestor impl shas): intended; the `landed` alias covers the real queue case.
- More types raise load on ChatGPT review capacity and Nathan's review load: the one-in-flight rule stays, and `research` and `investigation` stay off the automatic transport until the first three types pass.
- Calc and Control Center are manual: the contract only standardizes their fields; no behaviour is promised beyond what a person does.

## 11. Not done

No change to any real script, profile or route; no live exchange; no read of R383 text (not in this worktree's `research/requests.md`, scope taken from the coordinator's message). Placement answer received via the coordinator (section 7).
