# RR-LO-5: Gaits of bottom dwellers, shrimp and snails

Program: locomotion (R327, lane LO1).

## Why
Crawlers (bristlenose, otocinclus, Amano shrimp, nerite) run `crawlSim.ts` with judged speeds; corydoras keeps a legacy formula; the Amano tail-flip and nerite shell-pull are clips. Speeds were "judged plausible, not measured" (gait.md).

## Existing knowledge (repo)
`research/behavior/gait.md`, `speed.md`, `amano.md`, `nerite.md`, `bristlenose.md`, `otocinclus.md`, `pandacory.md`, `kuhli.md`; `src/behavior/crawlSim.ts`, `undSim.ts`.

## Questions
1. Corydoras: walking on pectoral fins versus swimming; hop speed, distance per hop, interval, rest posture, rushes to the surface for air (speed, frequency), net speed while foraging.
2. Loricariids (bristlenose) and otocinclus: grazing crawl speed, stops, attachment by oral disc, jump / dart events, speed on glass versus wood versus substrate.
3. Kuhli loach and other anguilliform bottom swimmers: undulation frequency and wave speed versus speed, wavelength in BL, burrowing movement, speed in open swimming.
4. Neocaridina and Amano shrimp: walking speed over substrate (BL/s), pleopod swimming speed, tail-flip escape (stages, duration, distance, backward speed), grazing pauses, molt hiding.
5. Nerite and other aquarium snails: crawl speed (mm/s versus size and temperature), foot-wave frequency, climbing glass, righting, shell retraction time, how long they stay still, night-time vertical movement.
6. Bottom-living gobies and dwarf gudgeons: hop-and-perch kinematics (pelvic disc), hop length and interval.

## Deliverable
Per species: speed ranges in mm/s and BL/s with evidence class, step or beat frequency, stop distribution, escape kinematics, posture while stopped.

## Unblocks
Sourcing crawlSim speeds and the clip timings (Amano tail-flip, nerite shell-pull), the cory legacy-formula decision, and BV1's resting and foraging work for crawlers.

## Evidence classes and ground rule
Tag every finding with one of: **measured** (quantitative study, with citation), **documented observation** (published or keeper account, with citation), **inferred** (reasoning from related species or anatomy, labelled), **estimated parameter** (a number we can use, with basis and range). Describe the real animal, not our simulation's limits. Answer as one issue titled `RR-LO-5: <topic>` with the research-answer template (label `research`).
