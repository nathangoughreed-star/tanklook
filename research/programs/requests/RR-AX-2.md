# RR-AX-2: Jaw protrusion and gape by feeding mode

Program: articulation (R328, AX1). Charter and answer procedure: `../PROGRAMS.md`.

## Mechanism
Teleost feeding kinematics: suction feeding, ram feeding, biting/scraping, picking, filter or surface feeding; premaxillary protrusion, lower-jaw depression, hyoid depression and expansion of the buccal cavity, cover abduction, timing of each.

## What we already have (repo)
- Rig channels `gape` (jaw swing about a hinge, max angle per species: oscar 34 deg), `protr` (upper jaw slides forward), `throat` (floor swell), `oper`, in `src/render/mouth.ts`, anatomy in `src/data/mouthAnatomy.ts`; only oscar, betta and neon have anatomy (oscar and larger fish get jaw and lip geometry, fish under 2.5 in are gills only).
- A review "strike" mix (`src/behavior/mouth1Scene.ts`): gape snaps to 0.9 in about 0.14 s, protrusion 0.8 and throat 0.9 a beat later, cover 0.35, close slower over about 0.5 s. These timings are guesses.
- Mouth family set by MG2 brief: terminal, superior, inferior, tubular/picking, sucker, beaked (`research/mg2-articulated-anatomy-brief.md`). Only terminal, superior, inferior are built.

## Questions
1. For each mouth type (terminal suction cichlid, upturned surface feeder such as killifish and hatchetfish, downturned bottom grazer such as corydoras and loaches, tubular picker such as butterflyfish/copperband, sucker mouth such as plecos and otos, beaked such as pufferfish): is protrusion present, how far (percent of head length, or percent of standard length), and how fast?
2. Peak gape: as an angle and as a percentage of head length, for those types; time to peak gape and to close, in milliseconds.
3. Sequence and lags: order and delay (ms) of lower jaw depression, premaxillary protrusion, hyoid depression, cover abduction, for a suction strike on a mobile prey and for a quiet pick of a sinking pellet or flake.
4. Cichlid specifics (oscar, Astronotus ocellatus; kribensis; angelfish; convict): documented strike speed, protrusion, whether they ram or suction, and how prey size changes gape.
5. Aggression and display use of the mouth: lip-locking, mouth wrestling, threat gape (oscar), mouth-brooding gape; visible signature and durations.
6. Surface and algae grazing: mouth motion of plecos, otocinclus, nerites aside; how the lips and jaws move on a flat surface (rasping rate, protrusion).
7. Interaction with the buccal pump: does the mouth stay closed during feeding between cycles, what is the swallowing/spit-out pattern (rejecting food), and the fraction of strikes that miss.

## Expected deliverable
A table by mouth type with protrusion distance, peak gape, timing of the four events (ms), each tagged with an evidence class and citation; a short ethogram of mouth actions (suction strike, pick, graze, spit, threat gape, yawn) with durations and the channels that should move; the set of parameters we can use for `gape`, `protr`, `throat`, `oper` curves.

## What it unblocks
Per-family curves for the feeding feed (BV1 calls the pose fields), MG2 gate 3 families (upturned, downturned, protrusible), the max-gape and protrusion numbers per species in `mouthAnatomy.ts`.

## Evidence classes (tag every finding)
**measured** (quantitative study, with citation), **documented observation** (published or keeper account, with citation), **inferred** (reasoning from related species or anatomy, labelled), **estimated parameter** (a number we can use, with basis and range). Describe the real animal, not our simulation's limits.
