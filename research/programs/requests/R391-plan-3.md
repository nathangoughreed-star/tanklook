# R391-plan-3: independent plan review, one accounting rule for every commitment

**Request identity.** Job: yourarium (Glass Box; public repository, public material only). Request: R391. Route: plan-and-result. **Phase: PLAN.** Request id: **R391-plan-3**. Date 2026-12-15. It replaces R391-plan-1 and R391-plan-2, which were prepared but never sent or reviewed. This is review 1 of 1 for this scope and phase, plus at most one in-scope correction. A result review is separate and comes after a build.
**Transport: MANUAL.** Nathan carries this file to ChatGPT and brings the answer back. Nothing was posted.

## Pinned revisions
- Plan revision: `eedfd21979611aad115a3cee27aa803e83bdc1d5` (`research/audits/accounting-rule-plan-2026-12-15.md`; its full text is in Appendix A, so this file can be reviewed on its own).
- Base revision: `80d320808dfaaab14466c014de7245ba829b2cd5` (origin/main). No implementation exists.
- The backtest read the records at `63fdee957`.

## Evidence
- Appendix A: the plan and the coverage table.
- In the repository once this is merged: `research/audits/data/accounting-backtest.py` and `.json`, `accounting-groups.py` (the script and its result for each of 390 rows), `research/audits/request-audit-2026-12-15.md` (the audit the test set comes from).
- Code that would change: `scripts/current-sync-lib.mjs`, `scripts/current-sync.mjs`, `scripts/status.mjs`, `scripts/state-lib.mjs`, `scripts/ledger-lib.mjs`, and the dashboard classifier (`lib/humanize.mjs`, outside this repository; described in the plan, not readable by you). Tests run: none, nothing is implemented. Known gaps are listed in the plan.

## Questions (label every finding ACTION, material, or INFO)
1. **The rule.** Is "accounted for by evidence, or listed as unaccounted" sound, and is it really one rule, or special cases under one name? Is any kind of dropped commitment missing from the stated blind spots?
2. **Coverage.** Is 22 of 26 against 6 of 26 a fair comparison? The first 20 come from an audit of the same records; the rule was extended after seeing four of the last six. What cheap check would expose drops that left no trace in them?
3. **Partly finished work (R145, R190, R348).** Is a required "remaining" note on closing enough, or is there evidence in existing records that would catch these without relying on honesty?
4. **False movement and false alarms.** Is "a commit that touches more than records and names the id, in the last 48 hours" a good sign of movement? Are 48 hours and 14 days reasonable? How should work with no commit yet count?
5. **Three groups.** Is the split right (confirmed neglected, suspected discrepancy, not enough evidence), and does each stay true to "unknown is neither finished nor failed"? Before the audit 11 of the 26 known drops would have sat in the collapsed group. Is working that group off in batches an acceptable answer, or should some of those rows be listed from the start? Should new commits outrank an older failed branch?
6. **When it runs.** Is turn start, `check`, and queueing a records change enough to have shown R386 within its two hours? Is there a gap?
7. **Size.** Is this, with one validator and the dashboard half, the smallest change that meets the requirement? What would you remove?
8. **Verdict:** PROCEED; PROCEED WITH the listed ACTION corrections; REVISE and re-review; or BLOCKED (missing evidence). State limitations.

## Authority digest (binding)
- You are an independent reviewer. Your findings are advisory: they grant no scope, acceptance or release. Only Nathan does, in his own words.
- No new services, schedules, stores or write permissions are in scope. Do not propose widening the workflow program.
- Do not accept or dismiss a claim without evidence; where it is missing, say "unknown".

## Response format
Plain text for Nathan to carry back: the policy text you had (SWP 0.2.2, sections 2 and 3 below, or "missing"), the request id, the phase and revisions reviewed, the evidence checked; then the findings (ACTION or INFO, each with the claim it concerns); then the verdict and its limitations.

## Procedure text that applies (SWP 0.2.2)

### 2. When to communicate: review routes

First list the **gates** that apply: the job's mandatory gates (plan review, result review, human acceptance, release), as a set. Then choose the route that satisfies all of them, using: cost of an error, uncertainty, reversibility, how well tests cover correctness, and whether specialist knowledge is needed. Routes are not ordered tiers; a route is not a risk score, an authorization level, a model tier or a finding severity. If it is unclear whether a gate applies, settle that before crossing it.

Choose before committing to a design, and re-evaluate at each meaningful checkpoint and whenever scope or risk changes. A plan change that invalidates what a plan review assumed reopens that gate.

| Route | Use when | Gates |
|---|---|---|
| `direct` | Mechanical or low-risk reversible work with adequate checks | Tests only. No reviewer |
| `result` | Bounded non-trivial change whose correctness is not fully shown by tests | Result review at a coherent tested checkpoint, before acceptance |
| `plan-and-result` | Costly rework if wrong, an uncertain design, or correctness that is hard to verify | Plan review before committing to the design; result review before acceptance. A plan verdict never satisfies the result review |
| `investigation` | Research, diagnosis, a consequential calculation, an architectural choice that needs comparative research first, or repeated failure | Independent research or diagnosis with comparative evidence. Nathan decides material tradeoffs. Whatever is then built takes its own route; an investigation never replaces a required plan or result review |

A design with costly rework takes `plan-and-result`; an investigation may precede it, never replace it.

Within an approved objective, an investigation compares several viable approaches, drops dominated ones on independent evidence, and ends in **one consolidated package**: a runnable baseline and variants under identical conditions, measured results, known regressions, comparisons, and established versus inconclusive findings. Low-level technique choices are settled by that evidence, not by asking Nathan. Variants never silently become defaults.

Rules for all routes:
- Decide the route at the proposal itself: before presenting recommended fixes, a design or a plan, or asking Nathan whether to start building, and again before calling built work done. Nathan should never have to ask which route applies.
- Record the route and a one-line reason. No long explanation for routine work.
- **Review visibility.** Whenever ChatGPT is to be involved, say so in the conversation: what will be reviewed, why, and its state. The states are **planned** (decided, nothing sent), **submitted** (delivery confirmed), **awaiting response** and **completed**. Never imply that a planned review was submitted. For a consequential proposal that needs no independent review, state the direct route and the reason in one line. Routine mechanical work needs no declaration. These announcements inform; they do not ask permission.
- **Human shorthand.** Nathan may ask for an independent review at any time with a short instruction (for Claude: `cgr`, `cgr plan`, `cgr results`, `cgr research`). The coordinator infers the review type from the state of the work, assembles the request (section 3), uses the job's authorized transport, and incorporates the findings. The shorthand overrides the routing choice for that subject. It does not replace proactive routing, and it authorizes the review, not a new route.
- Decide whether a review is due **at the checkpoint**, not at the next sweep.
- **One review plus one in-scope correction, then stop or ask Nathan**, counted per **review scope and phase** (the coherent piece of work under review, plan or result), not per revision or packet. Keep four things apart, using each job's existing formats: the review scope, the phase, the immutable revision, and the request or dedupe identity. Successive revisions under the same scope count against the same limit. Count substantive reviews and correction attempts separately. A planned plan review and a planned result review are separate gates, not extra rounds. The targeted check of a correction cannot authorize another correction; if it finds a new defect, or a material finding stays open, or the scope changes, Nathan decides. Duplicate, stale, invalid and marker-only exchanges are not reviews, but stay visible as failed attempts. A job's own approved rule may differ; it is recorded as that job's exception.
- A finding is answered with a disposition (fixed, declined with evidence, or referred to Nathan). Neither model dismisses the other's finding without evidence. Unresolved findings are never accepted automatically.
- While a review is pending, continue other safe work. Waiting costs no model turns.
- Never accept a result on a review that does not match its exact current revision.

### 3. Request and response contract

Every review request carries, in the request itself (no reliance on earlier chats):
1. Request identity: job, route, phase (plan or result), and a stable id.
2. Pinned revisions: for a plan, the plan revision and the base revision; for a result, the implementation revision and the report revision.
3. The original authorized requirement and acceptance criteria.
4. Evidence: exact artifacts, tests run and their results, known gaps and limitations.
5. The questions and the verdict requested.
6. A short authority digest: what the reviewer may and may not do, and that findings are advisory.
7. The procedure revision **and the text of the parts that apply** (included or retrievable). A hash alone is not the instructions.

The response states: which policy text it actually had (or that it was missing), the request id, phase and revisions reviewed, the evidence checked, findings labelled ACTION (material) or INFO, and a verdict with its limitations.

Before any relay of a request, finding or result, confirm the target session belongs to the same job and that the content's data class permits the route. Being in the same workspace alone does not permit a private transfer.

On receipt: check identity and revisions mechanically where possible, and again at acceptance (the current revision may have moved since the review arrived). A correct revision echo without the policy text or the evidence does not clear a mandatory gate. A missing or old procedure revision, a mismatched revision, or missing evidence is a flag; for a mandatory gate, stop before accepting until it is resolved. When the procedure changes while a review is in flight, decide explicitly whether the in-flight review stands; never silently accept under changed mandatory gates.

A revision echo shows receipt, not that the reviewer followed the procedure. Report the two separately.

<!-- BEGIN QA-17 block: exchange contract and request header. Source: Nathan R383 and R384 (YourArium, 2026-12-15); contract draft PR15 section 4; QA-17 findings. Owner of this block: the QA-17 session. Implementation and tests: YourArium lane IMP1 (scripts) and Control Center scripts/qa17-transport-trial.mjs, kept separate. In force with 0.2.2. -->
#### 3a. Exchange contract: one contract for every job, with project transport bindings

Items 1 and 2 above say what a request must carry. This contract makes those items machine-checkable and adds three
more request types. It grants no authority: every reply is advice.

**Types.** Every request has exactly one type. A reply satisfies only a request of its own type, even when the binds
are identical.

| Type | Use | Binds (the reply echoes every one) | Satisfies | Never satisfies |
|---|---|---|---|---|
| `research` | Information for a decision; no verdict | `brief` (commit of the document) | No gate. Its output enters a plan or investigation as cited evidence | Any gate |
| `investigation` | The independent research or diagnosis the `investigation` route needs | `brief`, `baseline` | The investigation gate for that brief and baseline | Plan, result or verification |
| `plan-review` | A design, before committing to it | `plan` (commit of the document), `base` | The plan gate for that plan revision and base. A plan change that invalidates a reviewed assumption reopens it | Result review |
| `result-review` | A tested checkpoint, before acceptance | `report` (commit of the document), `impl` | The result gate for exactly that report and implementation | A later revision; plan review |
| `verification` | A check that named corrections close named findings | `findings`, `correction`, `of` (the request being answered) | Closure of exactly those findings. It counts as the review round of the correction (section 2), not as a new review | Acceptance of any other change in the correction; new scope; the original gate by itself |

**Identity and exact matching.** A request is identified by (job, type, request, seq), never by a path. Everything
below is keyed by those four fields.
- A revision is the **full commit sha** and matches only when it is equal. Abbreviated shas do not match: the tool that
  builds a request resolves them to the full sha first, and refuses one that is not unique. `findings` and `of` are
  identifiers, also matched exactly.
- The one alias is `landed=`, the merge commit of the same content, declared in the request. The reply's `impl` may
  equal either sha. There is no ancestor test.
- A corrected request is a new seq. It names what it replaces in one form only: `supersedes=<request>:<seq>`, same job
  and type. A seq above 1 without it is malformed.

**Request header.** Every request, on every transport, opens with this header. It is the standard form of items 1, 2,
6 and 7, and a request without it is not sent.

```
SWP-Request: v=1
Job: <job id>
Type: <research | investigation | plan-review | result-review | verification>
Request: <stable id>
Seq: <from 1>    Supersedes: <request>:<seq>, or none    Attempt: <delivery attempt, 1 or 2>
Route: <route>    Phase: <plan | result | investigation | none>    Scope: <review scope>
Binds: <key>:<value>[, <key>:<value> ...]
Procedure: <revision> (applicable text included or retrievable)
Timeout: <minutes>    Authority: findings are advice; no scope, acceptance or release
Reply-Marker: <!-- swp-exchange v=1 job=<job> type=<type> request=<id> seq=<n> binds=<key>:<value>[,...] verdict=<accept | action | info> -->
```

The request also carries its own machine marker:
`<!-- swp-exchange v=1 role=request job= type= request= seq= binds= -->`, with optional `attempt=` (absent means 1),
`report=`, `supersedes=`, `timeout=` and `landed=`. A marker with `role=request` never counts as a reply.

The header values come from the job and the work. The route is the one recorded for the subject (section 2); a
transport kind such as "automatic" is not a route. The procedure is the job profile's revision. A route or procedure
that a tool defaulted is flagged in the request and in the state export. A flagged request may still be sent and may
return advisory findings, but its reply clears no mandatory gate until the coordinator has recorded the actual route
and procedure and confirmed that the review fits them.

**Reply.** A reply is valid only when all of the following hold:
- **Trusted transport provenance (hard requirement).** The channel, the app where one is recorded, and the author
  account are the ones named in the job's transport binding. They are read from the platform's own metadata, never from
  anything the reply says about itself. An app or channel alone is never enough. Until a transport checks the author,
  its replies satisfy no gate automatically; a coordinator may read one and record its disposition by hand. This
  provenance shows which account and app posted. Several sessions can share them, so it does not prove which one
  wrote the reply, or that the review was independent.
- It carries the `swp-exchange` marker on a line of its own, outside quotes and code, with the request's exact job,
  type, request, seq and binds, and a verdict: `accept`, `action` (material findings) or `info`. A `research` reply is
  always `info`.
- It is an explicit response. None of these ever counts as a verdict: a quoted or echoed request marker; the request
  text itself; a comment without a valid marker for this request.

A missing key, an unknown type or an extra bind is malformed and satisfies nothing. A project may add optional public
fields to the marker (YourArium: `report=<path>`, public authorized material only), but identity and matching never
depend on them. Only one valid reply counts per request; a second is recorded as a duplicate, never as another review.

**From receipt to gate.** A valid reply proves receipt of an answer to that exact request, nothing more. The
coordinator reads the findings, checks them against the gate, and records the dispositions (sections 2, 3 and 5):
- `accept` clears the gate once the coordinator has made those checks.
- `action` clears nothing until every material finding is disposed: fixed, or declined with evidence. A finding
  **referred to Nathan is unresolved until he decides**.
- `info` on a gated type clears nothing by itself. The coordinator must record the specific evidence that the gate's
  own question was answered.
- `verification` closes the named findings. Any other change in the same correction still needs its own gate.
- **Currency.** Permission to deliver is not permission to accept. If it could not be checked whether a newer revision
  exists, the request may be delivered and retried, recorded as "supersede not checked". Unknown never means current:
  the reply clears no gate until the coordinator confirms that the bound revisions are the current ones.

**Reviewer machine lines.** Two other lines, under the same provenance and own-line rules, are never replies and never
satisfy a gate:
- **Claim:** `<!-- swp-exchange-claim v=1 job= type= request= seq= attempt= binds= -->`. A reviewer run has started on that
  delivery attempt. It is valid only if every field equals the request's and that attempt's, and it was posted after
  that attempt was announced. It **expires one request timeout after it was posted** (the header's `Timeout`), and that
  one expiry applies to the reviewer and to the coordinator. A claim suppresses duplicates on a best-effort basis; it is
  not a lock.
- **Malformed-request notice:** `<!-- swp-exchange-malformed job= type= request= seq= reason= -->`. A packet with no
  readable identity is reported in prose by its public reference (for example its path) without this line. No identity
  is ever invented for it.

**Legacy markers and cutover.** Markers from before this contract stay visible as historical reviews of what they name.
They satisfy no gate opened under this contract, and neither does a marker variant (for example `chatgpt-review:`).
Before a transport switches to this contract, every outstanding legacy request is reconciled and recorded: answered,
no longer needed (with the reason), or still owed and re-requested in the new form. None is dropped silently or resent
blindly.

**Lifecycle.** This is the one rule for submission and retry; section 4 refers to it.
- **Serial submission.** One request in flight per transport, checked at submission. The next one waits until the
  current one is answered, superseded or blocked, so bursts are never sent. Legacy formats follow the same rule.
- Submission is refused for a (job, type, request, seq) already sent. A reply to a superseded seq is shown and
  satisfies nothing.
- The states of section 4 apply per request. **Sent** is confirmed by observing the request on the channel; **response
  received** by a valid reply. A source failure is **unknown**, never a negative result.
- **One automatic retry** (Nathan, 2026-12-15), on automatic transports. After a timeout, reconcile in this order:
  1. **Answered.** A valid reply exists: no retry.
  2. **Needs reading.** A trusted reply that fails validation, or a trusted malformed-request notice, exists for this
     request: no retry. It is an operational issue for the coordinator to read, because a retry could produce a
     duplicate review. "For this request" means that it was posted after the request was first sent, names this
     request id, and contradicts none of its job, type and seq. So a reply to an earlier seq never blocks the current
     one. Prose without a machine line is no signal.
  3. **In progress.** A valid, unexpired claim for the current attempt exists and this attempt has not yet been
     delayed: wait one more timeout, **once per attempt**. Nothing else delays the retry.
  4. **Superseded.** A superseding request or a newer bound revision exists: no retry.
  5. **Retry exactly once.** Send the request again if it was never observed on the channel; otherwise re-announce it
     without new content. The retry keeps the same identity and binds, with `Attempt: 2`. It is not a new request or a
     new review round, and it does not change the correction limits.

  If attempt 2 also times out, the request is **blocked**: an operational issue for the coordinator to investigate,
  not resent and not escalated to Nathan automatically. Unrelated work continues.

**Transport bindings** live in each job profile, never in this section: which types each transport carries, its
visibility, where the marker goes, the trusted account and app, how a newer revision is detected, how resumption
happens and who changes the project side. An automatic transport resumes the coordinator through the watcher's exit. A
manual transport carries the same header and marker in the pack and the reply template, resumes at import, and never
claims to be automatic. Adding a type to a transport is a route change (section 4). The Control Center only observes
exchange states; it never sends, resends or triggers (OR-2, OR-21).
<!-- END QA-17 block -->

# Appendix A: the plan under review

## Plan: one accounting rule for every commitment (R391)

Status: PLAN, revision 3 (revision 2 added one validator and the dashboard half; this one splits the list into three groups at Nathan's instruction; no earlier revision was reviewed). Nothing implemented. Needs independent plan review first (Nathan 12-15). Author: C42.

### Requirement (Nathan, 12-15, exact words)
"Both proposed warnings are useful, but would they have caught R386 before I asked about it? R386 was authorized, never started, absent from current.json and incorrectly filed under closed work. The correction must also account for authorized commitments without execution records, missing status entries, incorrectly closed work and failed submissions without exact branch references. Use the existing reconciliation results to evaluate detection coverage. I want to know which genuinely dropped commitments the proposed correction would and would not detect. Prefer a general reconciliation rule using existing records over an expanding collection of special-case warnings. Unknown status must not imply completion. Obtain independent review of the proposed approach before implementation, under our established workflow."

### Answer to his question
No. The two warnings first proposed (finished work not merged; "executing" with nobody on it) would not have caught R386. It had no failed branch and no status entry, so neither had anything to look at.

### The rule
**Every commitment is either accounted for by evidence, or it is listed as unaccounted.** There is no third state, and silence is never completion.

Accounted for means exactly one of:
1. **Closed with evidence:** a live build or screenshot on record, or Nathan's own words parking or superseding it.
2. **Moving, observed:** a commit that touches something other than records and names the request, in the last 48 h, or a live lane session linked to it. A field that says "executing" is a claim, not evidence. A commit that only logs the request does not count.
3. **Waiting, with a named reason and a date:** a question actually put to Nathan, in an entry he can see, or a capacity or dependency reason, re-confirmed within 14 days.

It runs in both directions over records that exist today:
- every row of `research/requests.md`, **whatever section it sits in**;
- every entry of `research/chatgpt/current.json`; **an entry the reader cannot read counts as no entry**, so it is unaccounted whatever it says;
- every line of `research/decisions.md` (a line with no request id is unaccounted until it gets one or is marked as a policy or an answer);
- every commit on a `failed/` ref that is not on main by patch id or subject (matched to a request by the id in its subject; with no id it is listed on its own).

Any item that does not map to an accounted request is in the list. So a missing entry, a wrong section, a stale "executing" and a stranded branch are not separate warnings; they are all "no evidence".

### Coverage test
Both approaches were run read-only over the records as they stood at `63fdee957` (12-15, before any audit correction). Script and per-row output: `data/accounting-backtest.py`, `data/accounting-backtest.json`. Test set: the 20 requests the audit found dropped or partly dropped and C42 kept after checking.

| Group | Requests | Two warnings | Accounting rule |
|---|---|---|---|
| Never started (8) | R386 R98 R168 R180 R188 R189 R210 R273 | 1 (R273) | 8 |
| Built, never merged (4) | R267 R268 R318 R369 | 4 | 4 |
| Partly done, the rest dropped (8) | R142 R143 R145 R171 R172 R190 R272 R348 | 0 | 5 |
| **Total (20)** | | **5** | **17** |

R386 would have been listed from the commit that logged it (13:50 ET), at the next run of the check. Nathan asked about two hours later. That holds only if the check runs in between, so when it runs is part of the plan.

#### Six more, found after the first version of this plan
A second reader (his chat messages since 12-01, and the dashboard's own code) found six the audit had missed. They are the only items here that were not used to design the rule.

| Item | What happened | Two warnings | Rule, first version | Rule, this revision |
|---|---|---|---|---|
| R322 R326 R327 R328 | questions for Nathan the dashboard could not show, because the entries were invalid for its reader | 0 of 4 | 0 of 4 (counted as "waiting on Nathan") | 4 of 4 |
| Bubblers (12-02; now R392) | built, stranded on a failed branch, no row of its own | 1 | 1, under the wrong id (R275 was reused) | 1 |
| V18 water depth (12-03) | "i approved it" was never written down; later turned off as "no approval on record" | 0 | 0 | 0 |
| **Total (6)** | | **1** | **1** | **5** |

All 26 together: two warnings 6, this revision 22. The first version scored 17 of 20 on the set it was designed around and 1 of 6 on new items. That is the clearest sign that the 17 should not be read as a general rate.

Cause of the hidden questions: two validators. `state-lib.mjs validateCurrent` checks on saving, `ledger-lib.mjs validateEntry` on reading, and they disagree in both directions: eight entries passed the first and failed the second; R277 ("superseded") passes the second and fails the first. The eight were corrected on 12-15; the cause is still there.

#### Blind spots, documented and left open
Nathan, 12-15: these "should be explicitly documented. Do not attempt to solve every blind spot in this implementation." Nothing below is in scope to fix, apart from the one-line closing note in item 1.
1. **Partly finished work that has live evidence:** R145, R190, R348. One part went live, so the request looks closed. Proposed: closing a row requires a `remaining:` note (none, or the id that carries the rest). This relies on an honest note; no existing record proves it.
2. **Anything never written down:** a wish or an approval in a chat that nobody logged leaves no record. V18 is a real case. The rule cannot see it.
3. **Shipped but wrong or incomplete:** evidence shows that something landed, not that it does what he asked.
4. **False movement:** a code commit that merely mentions an id hides it for 48 h.
5. **Work in progress with no commit yet** is listed as unaccounted unless its session is linked. That is a false alarm, not a miss.

#### Cost: the list starts long
It would list 276 of 390 requests on day one: 232 with no status and no evidence, 19 closed without evidence, 10 with built work not on main, 7 with an unreadable entry, 5 unverified, 2 "executing" with no work seen, 1 waiting without a current reason. About 198 of them are probably shipped, but nobody recorded proof. Also 25 of 82 decision lines have no request id. One of those, "approved, take both live" (12-02, the copperband and goby), was dropped and broke a saved tank on 12-15 (R388).

### Three groups, never one list
Nathan, 12-15: "Ensure the proposed dashboard distinguishes confirmed neglected commitments, suspected discrepancies and historical records lacking sufficient evidence. Listing 271 records as equally urgent would recreate the clutter problem in another form. Unknown must not imply completed, but unknown also must not imply confirmed failure."

| Group | What puts a request there | How it is shown |
|---|---|---|
| **1. Confirmed neglected** | His authorization is on record, a coordinator has checked that it is not delivered (evidence recorded), and nobody is working on it. **The rule never puts anything here by itself.** A stated reason such as "waits for capacity" is shown but does not remove it; only movement, delivery or his own words parking it do. | Listed one by one, oldest first |
| **2. Suspected discrepancy** | The records contradict each other or what git shows: built but not on main, unreadable entry, "executing" with no work, closed without evidence, a wait with no current reason. Also **any request logged from the day the rule starts that has no status**. | Listed, worded "needs a check", never "failed" |
| **3. Not enough evidence** | Logged before the rule started, no status, no proof either way | One count, collapsed, "not known to be finished or unfinished" |

The start date is fixed (12-15), so a new request can never age into group 3. That is what makes R386 visible: it lands in group 2 at once.

| | Before the audit | Now |
|---|---|---|
| Confirmed neglected | 0 | 13 |
| Suspected discrepancy | 44 | 35 |
| Not enough evidence | 232 | 217 |
| Accounted for | 114 | 128 |
| Requests | 390 | 393 |

Script: `data/accounting-groups.py`. Of the 13 now, R312 is a standing objective that cannot be "neglected" and must be left out by its type, and for R239 part may already be delivered; so 11 are firm. R268, R318 and R369 are in group 2 although a lane is on them: the failed branch still wins over the new commits. A question for the reviewer.

**What this split costs.** Detecting is not the same as showing. Of the 26 known drops, before the audit:
- 11 would have been in group 2, visible: R386 R273 R267 R268 R318 R369, the four hidden questions, the bubblers;
- **11 would have been in group 3, counted but not listed**: R98 R168 R180 R188 R189 R210 R142 R143 R171 R172 R272;
- 4 not detected at all: R145 R190 R348 and V18.

So the split is calm but would have kept 11 real drops behind a count. They came to light only because someone checked. Group 3 therefore has to be worked off: in batches, rows that quote his own words first, each moved to closed, parked, or group 1 on evidence, and never bulk-marked. The count going down is the measure. This is a one-time job, not a service.

### Smallest implementation (after review and Nathan's yes)
- One pure function, `account(commitment, evidence)`, in `scripts/current-sync-lib.mjs`, with the 26 cases above as its test, including the four it must be seen to miss.
- `scripts/status.mjs` calls it and prints the count and the list. The flags in `current-sync.mjs` that it makes redundant are removed, not kept beside it.
- It runs where a coordinator already runs something: at turn start and in `check`, and when a records change is queued, where a NEW unaccounted row is named so it is settled in the same turn.
- **One validator.** Saving and reading use the same function, so an entry that cannot be read is refused when saved, and counts as unaccounted if it exists anyway. The second copy is deleted.
- **Dashboard half** (built by the SWP coordinator, after this review and Nathan's yes): the single classifier (`lib/humanize.mjs`) shows the three groups above, each counted on the overview as one line per project with the coordinator responsible; groups 1 and 2 expand to a list with the reason, group 3 to a count and a plain list. Nothing unknown is shown as finished, as failed, as history or as a question to Nathan. Once the accounting rule exists the dashboard reads its result and makes no judgment of its own. No new page, store, service or control.
- No service, no schedule, no new store.

### Limits of this evidence
The test set comes from an audit of the same records, so a drop that left no trace is missing from it by construction: 17 of 20 is coverage of KNOWN drops, not of all drops; the six later finds show it. The audit's class "shipped, never ticked" (229) was judged from text and commits, not by testing features. The live-evidence match is a text pattern and can be fooled. 48 h and 14 days are choices, not measurements. R171 and R172 came from a strategy review, and his explicit yes to them was not found.
