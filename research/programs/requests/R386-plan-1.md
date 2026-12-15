# R386-plan-1: independent plan review, one Keep list instead of scattered locks

**Request identity.** Job: yourarium (Glass Box; public repository, public material only). Request: R386. Route: plan-and-result. **Phase: PLAN.** Request id: **R386-plan-1**. Date 2026-12-15. This is review 1 of 1 for this scope and phase, plus at most one in-scope correction. A result review is separate and comes after a build.
**Transport: MANUAL.** Nathan carries this file to ChatGPT and brings the answer back. Nothing was posted.

## Pinned revisions
- Plan revision: `eedfd21979611aad115a3cee27aa803e83bdc1d5` (`research/design/R386-keep-tree.md`; full text in Appendix A).
- Base revision: `80d320808dfaaab14466c014de7245ba829b2cd5` (origin/main). No implementation exists.

## Original requirement (from the request log, with Nathan's words in quotes)
Lock controls move into the generation/change menu (explore), hierarchical, to unclutter the UI. Nathan 12-15: "wouldnt it make more sense to just have the lock toggles be in the menu where you select what kind of generation or change you are doing? Like the explore menu? I am trying to unclutter the UI." / "I just think the hardscape should be able to be locked as a whole, or if you want to get more granular you can expand the hardscape into substrate, and individual items in the tank you can independently choose not to touch with the changes. The stocking would be done exactly like this. You can keep the whole stocking on or off, or expnd it and keep some animals and let the tool replace others." Design only first (pictures of today's lock controls and a mock of a collapsible Keep tree: Hardscape > substrate / items; Stocking > animals); Nathan approves before build. Relates to R373 (System Evaluation, QA40).

His approval of how it looks is asked separately and is not yet given. It is not part of this review.

## Evidence
- Appendix A: the design, with today's controls by file and line, what each tool honours today, and the build steps.
- Pictures and a clickable mock in `research/design/R386/` once merged. Tests run: none, nothing is built.
- Known gap: the table of what each tool honours was made by reading code, not by running every tool.

## Questions (label every finding ACTION, material, or INFO)
1. **State model.** Is it safe to derive the tree from the existing locks, with "whole area kept" mapped to the existing per-area Discover switch and only `locks.tankFree` added? Can a saved tank end up more or less protected than before?
2. **One switch, two meanings.** The per-area switch today means "Discover does not touch this area". Is it sound to make it bind Fix, the assistant, Suggest and bundles too?
3. **Never override silently.** Are the planned checks in Fix, Fix all, the assistant, Suggest and bundle apply enough? What path could still change a kept item?
4. **Naming the blocker.** Is releasing each kept group in turn, within 800 ms, sound when two kept items block only together? What should it say when it runs out of time?
5. **Removal order.** Old controls are removed last, after a flagged build. Is any ability lost, such as locking a product that is not in use?
6. **Tests.** Which tests would prove that a kept item survives every tool, and that old saved tanks behave the same?
7. **Size.** What would you cut or split from a first version?
8. **Verdict:** PROCEED; PROCEED WITH the listed ACTION corrections; REVISE and re-review; or BLOCKED (missing evidence). State limitations.

## Authority digest (binding)
- You are an independent reviewer. Your findings are advisory: they grant no scope, acceptance or release. Only Nathan does, in his own words.
- Do not add features beyond the requirement. Looks are Nathan's decision.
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

## R386: one Keep tree instead of scattered locks (design only)

Lane KT1, 2026-12-15. Nothing built, nothing turned on. Pictures are in `research/design/R386/`; the live mock is `R386/R386-keep-tree-mock.html` (open it with `#collapsed`, `#expanded`, `#phone`, `#fix` or `#blocker`; the tree in it is clickable).

Nathan's ask: put the lock toggles in the menu where you pick the kind of change (Discover), as a collapsible tree: Hardscape as a whole, or expanded into substrate and each item; Stocking the same, down to each animal. Already agreed: a kept item that blocks a needed change is named by the tool and never overridden silently; the tree applies to every change tool.

### 1. The five-line proposal

1. One **Keep** card on the Discover home (above Explore, Remix, ...). Collapsed it is one line naming what is kept; expanded it is the tree. The same card appears in every other change tool (Fix confirm, bundle apply, assistant), because the lock state is project state, not a Discover setting.
2. Tree: Tank > size, stand and lid, water; Hardscape > substrate, background, each stone; Plants > each kind; Stocking > each species; Equipment > each category. A padlock per row; a parent shows kept, part kept (outlined, "1 of 4 kept") or free.
3. **Parent kept = the existing per-tab Discover switch** (`discoverOn`), so a whole-kept Hardscape also covers pieces added later. A child kept = the existing per-item lock. No new lock engine; existing saved locks show up in the tree unchanged.
4. All today's scattered padlocks go (Tank card, tank picker rows, 32 per-product padlocks on Equipment, the Keep button in the piece editor, the "Keep the tank" link). A small read-only padlock stays on kept pieces and on the in-use gear row.
5. When a kept item is the reason nothing fits, or a Fix would change it, the tool names it ("Tank > Stand and lid") and offers "Release X" and "Skip"; it never changes it on its own.

### 2. Every lock control on screen today

Pictures a1 to a8 ring each control with the number in the first column (a6 shows Animals, which has none).

| # | Where | Label | Locks | File:line | Verdict and reason |
|---|---|---|---|---|---|
| 1 | Tank section, tank card (a1) | "Use this one for sure" | whole `tank` lock (size, room, water) | `src/shell/tank.tsx:121` | Moves to tree (Tank). Same lock, fewer places. |
| 2 | Tank picker, each row (a2) | padlock, enabled only on the in-use row (11 shown, 10 disabled) | the same `tank` lock | `src/shell/tank.tsx:433` | Removed. A disabled padlock on every row is clutter. |
| 3 | Hardscape and Plants "Placed" list (a3) | padlock icon next to a kept piece | none (indicator) | `src/shell/scape.tsx:65` | Stays, read-only: shows kept state while editing. |
| 4 | Piece editor (a3, a4) | "Keep" / "Kept" | piece uid, props look, size, pose, other (may move) | `src/shell/scape.tsx:129` | Moves to tree; "May move / Pinned" becomes the row's small option. |
| 5 | Equipment, every product row (a5; 32 on the Filter list alone) | padlock, "Use this one for sure" | gear model lock per category and item | `src/shell/equipment.tsx:68` | Removed from rows; tree has one row per category, in-use row shows a "Kept" pill. See question 1. |
| 6 | Discover, Whole tank mode (a7) | "Keep the tank" / "Let Discover pick a different tank" | session-only flag `tankFree`, plus drops a `tank` lock | `src/shell/discover.tsx:139`, `src/ui/discover/logic.ts:287` | Removed; Tank row in the tree, and the flag is saved (below). |
| 7 | Discover, beside Apply (a8) | "Keep" | locks what the card added: pieces, substrate, tank size | `src/shell/discover.tsx:150`, `src/ui/discover/logic.ts:145` | Stays, relabelled "Apply and keep"; writes into the tree. See question 2. |
| 8 | Discover header line | "1 kept, 102 open" (read-only) | none | `src/shell/discover.tsx:103` (`countText`) | Replaced by the Keep card summary. |
| 9 | Discover no-fit card | "Stop keeping the Oscar" (animals only, at most 4) | releases a roster or fish lock | `src/ui/discover/logic.ts:240`, `src/ui/infeasibleCard.ts:150` | Replaced by the named blocker card (section 6), for every kind of item. |
| 10 | Bundle apply and later edits | hint "parts are held like a kit start"; dialog "Unlock this locked item to continue"; light note "its fixture is fixed" | kit locks (tank, stand, lid, light, filter, heater), flagged `kit` | `src/shell/drawers.tsx:123`, `src/shell/files.tsx:52,117`, `src/shell/lighting.tsx:69` | Rows appear in the tree tagged "from your bundle". The dialog stays: kit locks also bind hand edits, ordinary Keep does not. |
| 11 | Compare, "Linked" | lock icon = views linked | not a Keep lock | `src/shell/compare.tsx:22` | Stays, unrelated. |
| none | Animals section (a6), This or that | no control at all | animals can only be kept by Apply and keep or the old UI | | Tree adds it (Stocking). |

### 3. The tree (what the data supports)

```
Keep (summary line: "Tank, Dragon stone 1, Honey gourami x2")
  Tank                      'tank' lock, groups dimensions / room (stand, lid) / water
    Size and shape, Stand and lid, Water
  Hardscape                 tabs 'hardscape' + 'substrate' switches
    Substrate               'substrate' lock (settings, terrain grid, patches, one unit)
    Background              'backdrop' lock
    Dragon stone (2)        group row, then Dragon stone 1, Dragon stone 2 (uid locks)
  Plants                    tab 'plants' switch
    Stem plant (15), Red stem plant (14), ... group rows; expand for single clusters
  Stocking                  tab 'animals' switch
    Neon tetra (14), Honey gourami (2, male) ...   roster lock per species
  Equipment                 no switch exists; parent toggle writes each row
    Light, Filter, Heater, CO2, Fertilizer ...     scene lock (light, filter, heater, stand colour) or gear model lock
```

- **States.** Free, part kept, kept. A parent is "kept" when its tab switch is off (whole area, later additions included) or every child is locked; "part kept" shows a ring and "1 of 4 kept". Parent state is always derived; the only new stored things are below.
- **Small options on a kept row**, hidden until kept: piece = "May move" (today's default) or "Pinned" (adds `position`); species = "Exactly N" (default), "At least N", "Species stays" (the three roster modes).
- **Defaults.** Tank starts kept, exactly as Discover treats it today (Nathan 2026-11-12); everything else starts free. Header buttons "Keep all" and "Release all".
- **Hand edits are never blocked** by Keep (locks bind tools only, as today); only bundle kit locks also bind hand edits.
- **New stored data.** One optional flag, `locks.tankFree` (tank explicitly released), so the Tank default survives saving and applies in every tool. Everything else reuses `locks.objects`, `locks.roster`, `discoverOn`, and the gear model.
- **Existing saved locks.** No migration: the tree is read from them. Roster locks show their mode; kit locks show "from your bundle"; a fish-uid lock (old UI only) shows its species as "part kept"; a lock whose item is gone is ignored by the tree (the engine already ignores it).

### 4. Phone

Same card, but it opens as the sheet's first block. Rows are 44 px tall with a 44 px padlock hit area and a 24 px chevron; indent is 12 px per level instead of 24; the small option pills (May move, Exactly N) are hidden until the row is tapped and then show as a line under the row (the mock hides them to save room, picture c-phone). Collapsed summary is one line that truncates. The tree scrolls with the sheet; the viewer shrinks to about a sixth of the screen while the tree is open so about ten rows fit.

### 5. What the engine does and does not honour per item today

Checked in code (not by running every tool). "Honours" means the tool cannot change a kept item.

| Tool | Per-item Keep | How |
|---|---|---|
| Discover: Explore, Remix, Refine, Fill gaps, Whole tank | **Yes**: pieces (by uid, by property group), substrate, backdrop, tank groups, light, filter, heater, stand colour, animals by species and count, plus the five tab switches | `confine` puts kept things back; `checkProposal` / `lockViolations` rejects the rest (`src/scene/discover.ts:92`, `locks.ts:140`, `scope.ts:77`) |
| This or that | Yes, but weaker: roster and tank are built around; pieces and gear are checked afterwards and a breaking design is dropped | `src/scene/pairGen.ts:152,179,220,442` |
| Suggest, "I like this one" | **Partly**: animals, gear picks and the tank steer the plan; kept hardscape, plants and substrate do not, they only veto the whole result ("This would change something you locked") | `src/demand/suggest.ts` wants, `src/ui/suggest.ts` `adoptTank` |
| System Evaluation Fix and Fix all, Notes "Fix these" | **No**: reads no locks at all (only bundle kit locks, through the store) | `src/shell/logic/noteFixes.ts`, `src/shell/systemEval.tsx` |
| Assistant (chat) edits | **No**: refuses only bundle kit locks | `src/assistant/execute.ts:89` |
| Bundle / deal apply | Warns and replaces a locked tank or gear ("Your locked tank is replaced") | `src/shell/logic/deals.ts:85` |

What cannot be done per item today, exactly:
1. **Fix, Fix all and the assistant ignore Keep.** A kept substrate can be deepened, a kept light swapped. Needs a "what it touches" list on each FixPlan and an assistant check.
2. **No tool names the blocker.** `lockViolations` returns a target id and a generic line ("A kept piece was removed"); the engines silently drop candidates. The only existing probe is Fill gaps (`candidates.ts:163`, "cannot be filled without changing something not kept"). The no-fit card gives one summary ("the tank (20 gal), 1 Oscar") and release buttons for animals only.
3. **Animals are kept per species and count, not per individual and not by sex.** Fish-uid locks exist in the engine with no UI; sexes are not part of a roster lock (`locks.ts` header). The tree stops at species.
4. **Equipment: only light, filter, heater and stand colour are enforced by Discover.** CO2, air, fertilizer, conditioner and the rest are carried to Suggest as wants and never checked. A multi-filter setup is one lock (`filter`), not per unit.
5. **Substrate and backdrop are single locks**; no split of substrate type from terrain from patches.
6. **Whole-area keep (`discoverOn`) has no control in the shell** (only read), and Equipment has no such switch.
7. **Tank keep is inconsistent**: the Tank card locks size, room and water; Apply and keep locks only `dimensions`; the Discover default is an unsaved session flag.
8. Position is pinnable in the engine (`position` prop) but the shell's Keep never sets it.

### 6. How the blocker message reads

- Discover, nothing fits: "**Nothing fits with what you kept.** No complete setup fits your limits while these two stay as they are: Tank (42 gal), Honey gourami (exactly 2). Releasing either one lets a design fit." Buttons: Release the Tank, Release Honey gourami, Open Keep. Nothing is changed (picture e).
- Fix confirm: "**This fix changes something you kept.** A glass top replaces the open top, which is part of Tank > Stand and lid." Buttons: Release Stand and lid, then fix; Skip this fix. The Keep tree sits beside it with the blocking row outlined (picture d).
- Assistant: the same two lines in chat, with the release as a button.
- How it finds the names: re-run the failed search with each kept group released in turn (the same bounded probe Fill gaps already uses, 800 ms budget), list the groups whose release makes a design fit; a Fix lists the tree nodes its plan declares it touches. Release writes one undo step.

### 7. Build steps, in order

1. `src/scene/keepTree.ts` (new, pure): build the tree from `TankSetup` + gear model; toggle a node (writes `lockObject`, `lockRoster`, gear lock, `discoverOn`); derived state; name resolver (target id to "Dragon stone 1", "Honey gourami", "Tank > Stand and lid"). `src/scene/locks.ts`, `src/scene/types.ts`: optional `locks.tankFree`, parsed in `parseLocks`. Test: `test/keepTree.test.ts` only.
2. `src/shell/logic/keepTree.ts` + `src/shell/keepTree.tsx` (new) and a block in `src/shell/shell.css`: the card and rows from the mock. Behind `?keeptree` (off).
3. `src/shell/discover.tsx`, `src/ui/discover/logic.ts`: put the card on the Discover home; `tankKept()` reads `locks.tankFree`; remove the link at `discover.tsx:139`; relabel the Keep button.
4. Blocker naming in the engines: `src/scene/candidates.ts` (leave-one-out probe returning named groups), `src/ui/discover/logic.ts` (`RunResult.blockers`), `src/shell/discover.tsx` and `src/ui/infeasibleCard.ts` (the card); `src/scene/pairGen.ts` notes.
5. Other tools: `src/shell/logic/noteFixes.ts` (`touches` per FixPlan) and `src/shell/systemEval.tsx` (card in Confirm); `src/assistant/execute.ts` (add `lockViolations` next to `kitViolations`); `src/shell/logic/deals.ts` and `src/ui/suggest.ts` (name the item).
6. Remove the old controls: `src/shell/tank.tsx` (121, 433), `src/shell/scape.tsx` (129, keep 65), `src/shell/equipment.tsx` (68; add the "Kept" pill on the in-use row).
7. Phone pass and the picture check against the mocks; turn `?keeptree` on after Nathan accepts.

### 8. Open questions for Nathan (recommendation each)

1. **Equipment padlocks.** Today any product, owned or not, in use or not, can be locked ("must use this one"). The tree keeps one row per category and holds the item in use. Remove the 32 row padlocks? **Recommend yes**: lock-an-item-not-in-use becomes Use it, then Keep; far less clutter.
2. **The "Keep" button beside Apply.** Keep it as "Apply and keep what was added" (one tap, writes into the tree), or drop it and let people use the tree after applying? **Recommend keep it**: it is a result action, not a standing toggle, and costs no space.
3. **Bundle parts.** Kit locks also stop hand edits today and ask "Unlock this locked item". In the tree they show as kept "from your bundle". Keep that extra protection and the dialog? **Recommend yes**, since a bundle price depends on those parts; the tree row just becomes the second way to release them.
