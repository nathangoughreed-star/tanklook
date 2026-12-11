# Sprint 2 proposal for ChatGPT review (2026-12-10, Coordinator 38)

Status: PROPOSAL. Nothing is started. Nathan asked for a second sprint before the weekly usage reset, built on what the 12-04 audit sprint taught us, and for ChatGPT to review it together with the questions he should answer first.

## What was asked
Nathan (12-10): "I think we are going to do another sprint before the reset tomorrow night to utilize as much of the tokens I have to try and get the most out of it. Can you use what we learned from the last sprint to propose another sprint with fable (or opus) based on how much we have left." Then: "Put that into a writeup for chatgpt to review along with the questions I should answer first to maximize the sprint benefit."

## Budget (measured 12-10, about 12:45 UTC)
- Weekly, all models: 62% used, 38% left. It resets 2026-12-12 04:00 UTC (about 39 h away).
- Weekly, Fable: 4% used.
- Extra usage (paid) is enabled: $0 of $500 spent.
- Plan: keep about 5% for ordinary lanes, the merge queue and the coordinator. That leaves about 33% for the sprint.
- The cost of sprint 1 was never recorded, so a lane's cost is unknown. Wave 1 is measured before Wave 2 starts (see Staging).

## Lessons from sprint 1 (R302; `research/sprint-2026-12-04/`)
1. **Nothing was executed.** The backlog says "V-run: reproduced by running something. No item has this yet." Every finding was a code reading.
   - Later lanes that ran the live app (QA12-QA18, DQA cases) found real defects the reading missed: R344-R349.
   - So in sprint 2, every claim needs a failing test, a run, or a browser repro.
2. **The challenge pass paid for itself.** Of 21 consequential claims it checked (`CHALLENGE.md`), 6 were weakened or refuted and 3 were inconclusive.
   - So sprint 2 keeps an independent challenger lane and budgets for it.
3. **Lanes overlapped.** Nitrogen sat in both L2 and L5; the first door sat in both L3 and L8.
   - So sprint 2 lanes get disjoint scopes and file sets.
4. **It produced decisions, and they piled up.** About 15 owner decisions wait on Nathan now (HANDOFF "Decisions waiting on Nathan").
   - So sprint 2 should shrink that queue, not grow it.
5. **Fixes reached one code path and missed others.** On 12-09, QA15 fixed applyProposal, but the Discover card's Apply goes through applyCard. QA16 caught it on live and QA17 fixed it (R349).
   - So sprint 2 checks fix completeness.
6. **Cost was not measured.** So Wave 1 is measured before scaling.

## Lanes

### Wave 1 (start together)
| Lane | Model | Scope | Output |
|---|---|---|---|
| S1 Fix completeness | Fable | For each R302/R312 backlog item that is live or implementing (current.json: 50 live, 29 implementing): find every path the original finding covered and check that the fix reaches each one. | Every gap becomes a failing test plus a one-line fix brief. No product edits. |
| S2 Live journey sweep | Opus, browser | All `scripts/dqa-case-*.mjs` cases on the live build, then a beginner-persona walkthrough of the first 5 minutes (DQA-02 usability, Nathan's 12-08 priority). | V-run repro + screenshots per finding, written into `research/qa/S2/`. |
| S3 Decision packets | Opus, browser after S2 | The ~15 waiting owner decisions. | One page each: flag off/on pictures, evidence, options, recommendation. Built so Nathan can clear them from a phone in one sitting. |
| S4 Nitrogen end-to-end | Fable | The nitrogen model (NR1-NR3, B-18, `?nitrogen`). Check it against published sources, then run it over the 37 expert stocking lists. | A verdict on whether `?nitrogen` can default on, with the runs. |

### Wave 2 (about 45 min in, if Wave 1's measured burn allows)
| Lane | Model | Scope |
|---|---|---|
| S5 Equivalent-fidelity performance | Opus | Build and measure the top 1-2 PX4/PX5 candidates. Use fresh-page ABBA with a same-shape A/A control and paired p50/p95, the method ChatGPT accepted on BB2 (7573159879). |
| S6 Challenger | Fable | Independent re-check of every consequential Wave 1 claim. |
| S7 Fix lanes | Sonnet | One small lane per confirmed V-run defect: failing test first, correctness fixes only. |

## Rules
- Fable for judgment-heavy lanes, Opus for tool-heavy lanes, Sonnet for fixes.
- The subagent model guard blocks Opus/Fable subagents, so S1-S6 run as separate chats. Nathan may need to set each chat's model in the picker.
- Defaults never change without Nathan. New behavior stays behind flags, default off.
- Browser lanes take turns (one Edge at a time, lock file).
- Each lane owns disjoint files. Each lane reports once and pushes one review packet to PR #3.
- A fresh Coordinator 39 runs the sprint. C38's context is at 45%, past its handoff point.

## Staging and stop rules
- Start Wave 1. After about 45 min, read the usage and compute the burn per lane per hour.
- Start Wave 2 only if the remaining sprint share covers Wave 2 at that rate until the reset.
- Stop starting new work at about 5% weekly left.
- Never let a lane run into paid extra usage (see the question on paid overage below).

## Questions for ChatGPT
1. Is the Wave 1 selection the highest-value use of about 33% of a weekly allowance in about 39 h? What would you swap in or out, and why?
2. Is S1 (fix completeness over about 79 live or implementing items) feasible in one lane, or should it be split by tier?
3. Are the lane scopes disjoint enough? Where do you expect overlap or conflicting recommendations?
4. Fable vs Opus per lane: where does the higher-caliber model change the outcome rather than the cost?
5. Which acceptance evidence should each lane be required to produce so its output is decision-grade rather than another backlog?
6. What would you cut first if Wave 1's measured burn shows the budget covers only half the plan?

## Questions Nathan should answer first (to get the most from the sprint)
Ordered by how much each answer unblocks.
1. **Model mix:** Fable for S1/S4/S6 and Opus for S2/S3/S5 as proposed, or Opus everywhere?
2. **Paid overage:** extra usage is on ($500 limit). Should the sprint stop before any paid usage? Recommended: yes.
3. **Quick decisions now:** any of the waiting decisions you can answer today without a packet frees a lane to implement instead of prepare. Fastest candidates:
   - CO2 mist look (tune first vs default);
   - `?fitgear` default (QA7 pictures already sent);
   - D7 `?breathe`;
   - the standing hourly wake.
4. **Shipping during the sprint:** may sprint lanes queue code behind flags and correctness fixes (as now), or research and tests only?
5. **Priority if the budget runs short:** order your 12-08 priorities. They are DQA-02 usability, nitrogen modeling, QA corrections, and equivalent-fidelity performance.
6. **Real users:** is a beginner-persona walkthrough (S2) an acceptable stand-in until B-28 recruiting happens, or should S2 also draft the recruiting plan?
7. **Trip exception:** the exception that lets correctness fixes land during your trip expires at the same reset (2026-12-12 04:00 UTC). Extend it, or let it lapse?
8. **Availability:** when can you answer questions over Remote Control during the sprint? Lanes will hold their questions in one batch for those times.

## What is NOT established
- No lane cost estimate: sprint 1's cost was not recorded.
- The ~15 decisions count is from HANDOFF and may be slightly out of date.
- The backlog counts (50 live, 29 implementing) come from `current.json` stages, not per-item verification.

## Raw data
- Usage figures: read from the app's usage tool on 12-10, about 12:45 UTC. Not saved as a file.
- Sprint 1 sources: `research/sprint-2026-12-04/BACKLOG.md`, `CHALLENGE.md`, `research/chatgpt/SPRINT-audit-summary-writeup-2026-12-04.md`.

## Queue and status
This writeup is docs only, shipped with `scripts/ship.sh`. A review packet goes to PR #3 once it lands.
