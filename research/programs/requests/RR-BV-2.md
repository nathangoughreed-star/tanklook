# RR-BV-2: Kuhli loach (Pangio) shelter, burial and resting

Program: behavior (R326, lane BV1). Species: kuhli loach, Pangio kuhlii (and the similar P. semicincta), groups of 5+ in a planted tank with fine sand.

## What we know (repo)
- Ethogram digest `research/behavior/kuhli.md`; sim data `src/behavior/species.json` `kuhli`; undulator sim `src/behavior/undSim.ts`; bury/unbury clips `src/behavior/clip.ts`, plan `research/behavior/bh-clips-plan.md`.
- Nathan's rules (HANDOFF-archive BH2): bury only as escape, head-only sift whip, resting S/C curve that never straightens.

## Questions
1. Where does a kuhli rest by day (roots, leaf litter, under wood, in sand, in knots)? Rough shares, and does it prefer tight contact with others?
2. Burial: when does it bury (escape, resting, foraging), how deep (fraction of body), how long does it stay, what sand grain size permits it?
3. Sifting: head-first probing rate, snout-only or whole front body, how long per spot, speed of travel between spots.
4. Resting postures: common body shapes (S, C, coiled, draped over objects, straight in a crevice) and how often it changes.
5. Daily rhythm in a lit aquarium: how much is visible, what makes it come out (food, dusk, group size).
6. Startle response: bolt direction (into cover, into sand), speed in body lengths per second, how long it hides.
7. Locomotion: undulation frequency and speed at cruise, and when it uses a rectilinear or burst mode.

## Deliverable
Per question: finding, evidence class, citation, range; plus a "usable parameters" list for `species.json` (rest shares, hide durations, sift timings, startle numbers).

## Unblocks
Kuhli go-live gate decision, bury/rest tuning, knot behavior, and the open flat-head question.

## Evidence classes and scope
Tag every finding with one of: **measured** (quantitative study, with citation), **documented observation** (published or keeper account, with citation), **inferred** (reasoning from related species or anatomy, labelled), **estimated parameter** (a usable number with its basis and range). Say "unknown" where nothing exists rather than inventing precision. Describe the real animal, not our simulation's limits. Use US units (gallons, inches, deg F) for tank sizes and temperatures.

Answer as one issue with the "Research answer" template (`.github/ISSUE_TEMPLATE/research-request.md`), titled "RR-BV-2: Kuhli loach shelter, burial and resting".
