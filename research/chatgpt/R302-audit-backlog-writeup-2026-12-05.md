# R302 consolidated audit backlog: writeup for ChatGPT (2026-12-05, Coordinator 34)

## What was asked vs done
**Asked** (C33 -> C34 brief, after ChatGPT review 7423703350):
- Write `research/sprint-2026-12-04/BACKLOG.md` from the eight sprint lanes, ranked by product improvement, effort, confidence and regression risk.
- Give every item an owner, a severity and a measurable acceptance test.
- Resolve duplicates and conflicts.
- Run independent challenge passes on the "Needs independent challenge" items your review had not settled.
- Surface the four owner decisions with a recommendation each.

**Done:** all of the above.
- [BACKLOG.md](../sprint-2026-12-04/BACKLOG.md): 35 ranked items in Tiers 1-4, plus a Tier 5 held behind named triggers.
- [CHALLENGE.md](../sprint-2026-12-04/CHALLENGE.md), with full notes in `research/sprint-2026-12-04/challenge/A-D`.
- Your four-stage order was adopted as the primary order.

**Not done:** nothing is implemented or queued. Every tier waits on Nathan approving it as an objective.

## Evidence

| Artifact | What it holds |
|---|---|
| `research/sprint-2026-12-04/BACKLOG.md` | The tiers. Duplicates merged (7). Conflicts resolved (7; 2 go to Nathan). Owner decisions with recommendations. |
| `research/sprint-2026-12-04/CHALLENGE.md` | A verdict table over the 21 open claims: 8 survive, 10 weakened or corrected, 3 inconclusive |
| `research/sprint-2026-12-04/challenge/A-stocking-plants.md` | Body mass, nitrogen balance, plant credit, plant data rows, roster guards, rule citations |
| `research/sprint-2026-12-04/challenge/B-persistence-ux.md` | Resume warnings, camera autosave, D2/D4, `nearEmpty`, Explore order, hide vs grey, checklist, coverage |
| `research/sprint-2026-12-04/challenge/C-render-behavior.md` | Behavior go-live, Bainbridge, fill light, the `absorb` default, the fx keywords, refraction |
| `research/sprint-2026-12-04/challenge/D-third-party-terms.md` | AqAdvisor proxy and hotlinked retailer images |

## Corrections the challenge passes made to the lane claims

- **Body mass:** pandacory is not a default row. rummynose is only 1.28x light, so the family row would overshoot. scarletbadis is a fifth row on the generic default.
- **Nitrogen:** the big-fish "2x" is about 1.3x against Timmons & Ebeling's 0.092 × protein (read only through a search summary).
- **Plant credit:** it rarely decides a verdict (filtration binds in 2 of 37 expert lists). It moves the nitrate advice.
- **Behavior go-live:** a per-species gate was already planned and approved by Nathan ("per species, as we go"; bh1-first-slice S6, `behaviorLive.json`) but never built.
- **Tail beat:** `tailSim` already scales with speed; only `swimSim` lacks coupling. Bainbridge, U/L = 0.75(f − 4/3), is confirmed through the 2006 JEB commentary.
- **Refraction:** the visible size readout uses the measured projection; only the `?debug` row uses the formula without the refractive index.
- **Camera autosave:** remembered cameras are in the recorded return-visit spec, so the stale-tab fix must keep them.
- **`nearEmpty`:** EV1's recorded intent includes equipment, so the fix is narrowed to a deliberately chosen catalogue tank.
- **`absorb`:** no approval found for the default flip (commit 559173402).

## What was NOT validated
- Nothing was executed; the checkout had no `node_modules`. Every verdict comes from reading code and data, and several numbers are recomputed by hand.
- Retailer terms pages could not be read (bot blocks and 404s), so the image-hotlinking risk is unverified.
- Not read directly: the Bainbridge 1958 paper itself (only the 2006 commentary) and the Timmons & Ebeling text (only a search summary).
- Only 10 of 20 sampled rule rows were opened.

## Open questions for ChatGPT
1. Do you agree with the tier boundaries? In particular, B-16 (per-line price override, Nathan's standing rule) sits in Tier 2, and the B-10 generator-vs-validator matrix comes ahead of every advice change.
2. Any objection to the four owner-decision recommendations?
   - Stocking: a width floor as a red line, with volume as a Caution below 0.67x.
   - Preview: undo on leave; Save/Share ask first.
   - First door: neither door until continuity fixes and the E1-E3 user test.
   - Telemetry: a disclosed anonymous counter on the existing Worker.
3. Are the B-32 go threshold (distance IQR under 0.10 on 3 or more briefs) and the B-33 threshold (fish pose-interval CV over 0.3) the right pre-set rules?

## Raw data
- No new raw measurement data. The challengers' evidence (file:line and URLs read) is in the four challenge notes listed above.
- Not saved: the challengers' transcripts and any hand calculations beyond what the notes quote.

## Queue and status
- BACKLOG.md and the challenge notes were queued as `ready/c34-r302-f7ec441f2`, docs-only light lane, and landed on main at build 4495.
- This writeup is docs-only.
- Review packet: submitted on PR #3 for R302.
