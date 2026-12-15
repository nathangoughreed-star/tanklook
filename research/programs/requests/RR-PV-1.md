# RR-PV-1: independent plan review, price and product research reliability

**Request identity.** Job: Glass Box (public repo, public product pages only; data class permits this route). Objective: R381. Route: `plan-and-result` (an `investigation` came first and does not replace this gate). **Phase: PLAN.** Request id: **RR-PV-1**. Lane PV1. Date 2026-12-15. This is review 1 of 1 plus at most one in-scope correction for scope "price reliability plan", phase plan; a result review is a separate later gate.
**Transport: MANUAL.** Nathan carries this file to ChatGPT and carries the response back. Nothing was posted anywhere. (R382 asks whether an automatic route can carry plan reviews; until Nathan approves one, this stays manual.)

## Pinned revisions
- **Plan and evidence revision: `040cb913d74cd97bdda2632ce53324e38cfb1d39`** (branch `worktree-agent-a97fcc6785294462d`, docs and evidence only; also reachable as `ready/*` once queued). Files below are quoted at this revision. This request file is committed after it and pins it.
- **Base revision: `35f749d978a0e18100ef6ce0bb4e3e772c16114c`** (origin/main when the investigation started). No implementation exists, so there is no implementation revision.
- If the revision you were given does not contain `research/programs/price-reliability/03-plan.md`, say so and stop: that is a missing-evidence flag.

## Original authorized requirement (Nathan, 2026-12-15, exact words)
"I authorize the objective of improving the reliability, accuracy and maintainability of our product research and price verification system. Investigate the proposed approaches, establish an accurate baseline and obtain ChatGPT's independent assessment of the proposed solutions before committing to the implementation. Follow SWP throughout the investigation, planning, implementation and verification. Resolve technical decisions through evidence wherever possible rather than asking me to authorize individual techniques. Preserve existing release authorization and resource safeguards."
Acceptance for this phase: a baseline from data, approaches compared on identical samples with dominated ones dropped on evidence, a draft plan with flags, tests, an accuracy method and the real tradeoffs for Nathan. Nothing is implemented. Release and any default change need Nathan's yes and a live look.

## What to read (all at the pinned revision, under `research/programs/price-reliability/`)
1. `01-baseline.md`: seven weekly sweeps tabulated; why unreadable rose from 116 to 366; how reading works; exposure; price-dependent tests.
2. `02-approaches.md`: approaches (a) to (f) on one stratified sample of 59 URLs; dropped approaches; **what was not measured**.
3. `03-plan.md`: the plan under review.
4. Raw evidence: `data/probe-raw.json` (per-URL records for approaches a, b, c, d), `data/sample.json`, `data/baseline.json`, `data/stability.json`, `data/exposure.json`, `data/baseline-tables.md`, `data/probe-tables.md`. Reproduction: `scripts/` (headers give the commands). Inputs outside this folder: `research/price-sweep/<date>/` (11-02 to 11-30 on main; 12-07 and 12-14 were read from sweep worktrees and are not in the repo at this revision: the baseline numbers for those two weeks come from their `report.md` and `results.json`, which you cannot see; treat them as reported, not re-checkable).
Tests run: none (no code changed). Probe run: one pass on 2026-12-15, 59 URLs, headless Chrome under the machine browser lock, robots.txt honoured, stop-on-wall.

## Headline claims to check
- About 72 % of the 11-02 to 12-14 rise in unreadable variants (+257) is the manual Chrome pass reading far fewer pages (216 of 332 queued, then 28 to 53 a week); about 27 % (+69) is Bulk Reef Supply pages whose price moved into script. Dead links are a constant list of about 21.
- Scripted headless Chrome read 9 of 9 sampled Amazon pages and nothing behind a bot wall; feeds and sitemaps carry no prices; retailer-search recovery found 0 verified replacements of 12 and is forbidden by robots.txt at 3 of 7 dead-link hosts; the embedded-state regex gave implausible prices.
- No accuracy number exists. The proposed ground truth is a quarterly human-read audit.

## Questions (answer each; label every finding ACTION (material) or INFO)
1. **Baseline validity.** Is the decomposition of the unreadable trend sound? What would change it (for example: is "read by Chrome" really a coverage drop, or could the queue's contents have changed)? Is anything in `01-baseline.md` stated with more confidence than its method supports?
2. **Sample and comparison.** Is a 59-URL stratified sample, with population weighting, enough to drop the approaches that were dropped and keep the ones that were kept? Which conclusion is weakest? Is "verified correct" defined honestly given that 10 of 12 Chrome readings are circular?
3. **Dropped approaches.** Do you agree the embedded-state layer, price feeds and search recovery are dominated? Is there an approach not considered that the evidence suggests (for example a different reading of the same pages, a different retailer data source, or catalogue-level redundancy)?
4. **Plan order and scope.** Is the order (fixtures, honest sweep, staleness flag, shadowed scripted reader, spikes, audit) right? Is any phase too large, or missing a gate? Is Phase 3's adoption gate (98 % within 2 % of the audit sample, no wall in three runs) sound and measurable?
5. **Accuracy method.** Is a 40-variant quarterly audit with a 95 % within 2 % target adequate? What sample size or stratification would you require? Is "observed, not base" for a 15 % move with no list price the right treatment of a transient sale?
6. **Risks and safeguards.** Compliance with robots.txt and bot walls, politeness at volume (107 Amazon pages a week), the effect of showing "last verified" and dropping old prices from rankings. What is missing?
7. **The five decisions for Nathan.** Are they real tradeoffs? Is any a technique that evidence should settle instead, or is a real tradeoff missing?
8. **Verdict requested.** One of: PROCEED as planned; PROCEED WITH the listed ACTION corrections; REVISE and re-review (say why a single correction cannot fix it); BLOCKED (missing evidence). State limitations.

## Authority digest (binding on this review)
- You are an independent reviewer. **Your findings are advisory.** They do not grant scope, permission, acceptance, release or a default change; only Nathan does, in his own words.
- Do not ask for, or assume, access to anything outside the repository files named above. Do not run or request any scraping, login, CAPTCHA or bot-wall workaround; the plan's rule is that a wall is recorded and the host is stopped.
- Do not dismiss or accept the plan's claims without evidence; where evidence is missing, say "unknown". An AI recommendation is not Nathan's yes.
- Answer a finding with a disposition only after Nathan or the coordinator replies; do not request unlimited rounds: this is one review plus one in-scope correction, then stop or ask Nathan.
- Record in your reply: the policy text you actually had (or that it was missing), this request id, phase and the revisions you reviewed, the evidence you checked, your findings labelled ACTION or INFO, and your verdict with its limitations. A revision echo shows receipt only.

## Policy text the reviewer must follow (SWP 0.2.1, 2026-12-14; verbatim from the procedure, sections 1, 2 rules and 3)

## 1. Authority

1. **Nathan** owns objectives, scope, priorities, data permissions, spending, release and subjective or domain acceptance.
2. **Claude coordinator** decomposes approved objectives, chooses routes, models and effort within Nathan's settings, keeps work moving, and integrates results. It does not widen scope or skip a gate.
3. **Claude workers** do bounded assigned work, test it, report evidence and gaps once.
4. **ChatGPT** reviews, researches, diagnoses and proposes alternatives. Its findings are advice. They never grant scope, permission, acceptance or release.
5. **Scripts and the Control Center** hold state, validate, observe and record decisions already made in conversation. They invent no objective and claim no success they have not observed. The Control Center is read-only from Nathan's side in every view: it shows outstanding decisions and what is blocked, and never requires him to act in it. The workflow stays fully functional without Nathan ever opening it.
6. Authorization comes only from Nathan's own words in conversation, backed by actual human-message evidence, and a provenance check is not an interpretation. Two things are checked separately. **Provenance:** the session record shows the text as a message he typed (not tool output, a message from another session, a pasted relay, a model's message, a quoted text, a tag or a marker), and the session id, time, message id and his full typed reply are kept with the decision, qualifications included. **Meaning:** the decision is bound to the question the coordinator actually asked in that conversation (a locally recorded question: project, item or complete root set, decision basis, exact text) and to his reply to it, and the basis is re-checked immediately before recording or applying; a stale recommendation or a changed root set refuses. A model's interpretation is a proposal, not an owner authorization, unless his reply is a direct, unqualified answer to that question. A negated, conditional, qualified, unrelated or ambiguous reply leaves the item pending or records its condition; the coordinator then asks a short confirming question and records his answer to that. A clear earlier instruction of his that names the exact items needs no second ask. The evidence is a local file: evidence, not a signature. Dashboard clicks recorded before 0.2 stand as recorded; new decisions are not taken from the dashboard. When the evidence is missing the coordinator asks him in the conversation, and meanwhile records a proposal and stops that item. An objective he has already authorized in conversation needs no second confirmation anywhere.
7. Nathan authorizes **objectives and their tradeoffs**, not individual steps. Inside an approved objective, routine implementation, testing, debugging, research and bounded correction proceed without asking. Escalate only: a real tradeoff, subjective acceptance, waiving a criterion, scope or resource expansion, release, and genuinely blocked decisions. Settle technical questions with evidence.
8. Each approved objective has one accountable session that carries it to its deliverable, or to a recorded stop reason.
9. Objectives Nathan sets are roots. Sub-objectives and the placement of chats under them may be organized automatically; a change to a root waits for Nathan.
10. An ask Nathan makes in a session that does not own it is forwarded at once to the coordinator in his exact words (with any picture), marked as his. Forwarding adds no authority beyond what he said.
11. **Precedence.** Nathan's own authorization and the hard safeguards and permissions come first; then the job's mandatory gates; then this procedure's defaults; then provider preferences. A job may narrow a default; nothing below may widen what is above it. When two applicable rules conflict, or a required rule, policy text or piece of evidence is missing, hold only the affected risky action or acceptance, ask for a focused decision, and continue other safe work.
12. **Owner requirements register.** A job may keep a requirements register: Nathan's standing requirements, each with his exact words, date and source. Before proposing or building a change, check it against every entry in force. A conflict is surfaced explicitly (the entry, his words, what would change) and waits for his decision. A broad approval never reverses an entry; only his own words that name the conflict do. Reviewers check proposals against it too. A new requirement is added with his exact words; a reversed one is marked superseded, never deleted.


Rules for all routes:
- Record the route and a one-line reason. No long explanation for routine work.
- Decide whether a review is due **at the checkpoint**, not at the next sweep.
- **One review plus one in-scope correction, then stop or ask Nathan**, counted per **review scope and phase** (the coherent piece of work under review, plan or result), not per revision or packet. Keep four things apart, using each job's existing formats: the review scope, the phase, the immutable revision, and the request or dedupe identity. Successive revisions under the same scope count against the same limit. Count substantive reviews and correction attempts separately. A planned plan review and a planned result review are separate gates, not extra rounds. The targeted check of a correction cannot authorize another correction; if it finds a new defect, or a material finding stays open, or the scope changes, Nathan decides. Duplicate, stale, invalid and marker-only exchanges are not reviews, but stay visible as failed attempts. A job's own approved rule may differ; it is recorded as that job's exception.
- A finding is answered with a disposition (fixed, declined with evidence, or referred to Nathan). Neither model dismisses the other's finding without evidence. Unresolved findings are never accepted automatically.
- While a review is pending, continue other safe work. Waiting costs no model turns.
- Never accept a result on a review that does not match its exact current revision.


## 3. Request and response contract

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


Job rules that also apply (Glass Box `research/workflow.md`, `CLAUDE.md`): an AI recommendation is not Nathan's yes; variants never silently become defaults; resource policy has no per-objective budget but warns before large spikes; data and code stay metric and any size you quote uses US units; private project data never goes into public places (none is involved here).

## Response format
Reply as plain text for Nathan to carry back: first the five bound items (policy text had, request id, phase and revisions reviewed, evidence checked), then findings (ACTION or INFO, each with the file and line or claim it concerns), then the verdict and its limitations.
