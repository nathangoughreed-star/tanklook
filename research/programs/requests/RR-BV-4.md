# RR-BV-4: Territorial display timing (kribensis, peacock gudgeon, bristlenose)

Program: behavior (R326, lane BV1). Mechanism: dominance and threat displays near a home cave. Species: kribensis (Pelvicachromis pulcher), peacock gudgeon (Tateurndina ocellicauda), bristlenose pleco (Ancistrus).

## What we know (repo)
- Digests `research/behavior/kribensis.md`, `peacockgudgeon.md`, `bristlenose.md`; design `research/behavior/bh1/05-displays.png`; display clips `src/behavior/displayClips.ts`; mind display fields in `src/behavior/species.json` (`mind.display`, `mind.court`) and `research/behavior/bh-clips-plan.md`.
- Nathan's scope: dominance and courting displays only; no breeding mechanics.

## Questions
1. What do the displays look like in sequence (approach, lateral or frontal, fins, quiver), and how long does each phase last?
2. How often does a keeper see a display or chase in a normal community tank (per hour, by sex, with and without a cave and a mate)?
3. Chase limits: distance in body lengths from the home cave, speed, duration, and how the chaser returns home.
4. Who counts as an intruder (same species and sex, bottom fish, tetras overhead) and at what distance does the response start (body lengths)?
5. Do rivals keep rank across encounters (does the winner win more easily), and how does it end (yield, flee, stalemate)?
6. How does a pair or male display change near a cave versus away from it, and do displays differ between peaceful and stressed conditions?
7. Pleco: cheek-spine and fin spreading displays, how often, how long, how it relates to cave ownership.

## Deliverable
Per question: finding, evidence class, citation, range; a "usable parameters" list for `mind.display` (guard and meet distances, show seconds, charge length and speed, chase cap, cool-down).

## Unblocks
Replaces judgement numbers in `mind.display`, display clip timing, and the decision on whether displays ship in the first live species.

## Evidence classes and scope
Tag every finding with one of: **measured** (quantitative study, with citation), **documented observation** (published or keeper account, with citation), **inferred** (reasoning from related species or anatomy, labelled), **estimated parameter** (a usable number with its basis and range). Say "unknown" where nothing exists rather than inventing precision. Describe the real animal, not our simulation's limits. Use US units (gallons, inches, deg F) for tank sizes and temperatures.

Answer as one issue with the "Research answer" template (`.github/ISSUE_TEMPLATE/research-request.md`), titled "RR-BV-4: Territorial display timing".
