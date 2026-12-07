# RR-BV-1: Panda cory (Corydoras panda) timing and activity structure

Program: behavior (R326, lane BV1). Species: panda cory, Corydoras (Hoplisoma) panda, in groups of 3 to 10 in a 20-55 gal planted tank with sand.

## What we know (repo)
- Qualitative ethogram digest: `research/behavior/pandacory.md` (rest on substrate, scoots, sifting, air trips, explosive starts, loose group, group bursts). It states that no numbers exist.
- Current sim numbers are judgement: `src/behavior/species.json` `pandacory` (burst 0.15-0.4 s, glide 0.2-0.6 s, pause 0.1-0.6 s, rest 3-14 s, darter gait), `research/behavior/activity-budgets.md`, `gait.md`.
- Pattern notes: `research/behavior/patterns.md`.

## Questions
1. What fraction of daytime does a cory spend resting still, foraging (sifting), and moving between spots? Ranges by group size and tank cover.
2. How long are resting bouts and moving bouts (median and spread)? Is rest group-synchronised (one rests, others follow) and by how much?
3. During a scoot: distance per scoot in body lengths, speed, and how often it ends in a pivot or a settle?
4. Sifting: snout-in bout length, how often it moves, how often it spits sand, and how much substrate it covers per minute?
5. Air-breathing trips to the surface: interval, duration of the trip, speed of ascent and descent, whether it depends on temperature or oxygen, whether others follow.
6. Startle: how far does a group scatter, how quickly does it freeze or reform, and where does it go (cover, plants, open sand)?
7. Does contact resting (touching neighbours) occur, and how much of the rest time?

## Deliverable
A table per question: finding, evidence class, citation or keeper source, range. A final "usable parameters" list (estimated parameters with ranges) the lane can paste into `species.json`.

## Unblocks
Replaces judgement numbers for the cory (first candidate for the behavior go-live gate), the air-trip interval, group-rest synchrony, and the two-minute watch criteria.

## Evidence classes and scope
Tag every finding with one of: **measured** (quantitative study, with citation), **documented observation** (published or keeper account, with citation), **inferred** (reasoning from related species or anatomy, labelled), **estimated parameter** (a usable number with its basis and range). Say "unknown" where nothing exists rather than inventing precision. Describe the real animal, not our simulation's limits. Use US units (gallons, inches, deg F) for tank sizes and temperatures.

Answer as one issue with the "Research answer" template (`.github/ISSUE_TEMPLATE/research-request.md`), titled "RR-BV-1: Panda cory timing and activity structure".

**answered: gh#6, integrated into `research/bio/pandacory-timing.md` (BV2, 2026-12-06).**
