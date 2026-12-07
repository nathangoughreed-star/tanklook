# RR-AX-1: Buccal pumping and opercular ventilation (rate, amplitude, phase) vs temperature and activity

**Status: answered: gh#7, integrated into `research/bio/ventilation-rate-amplitude.md` (2026-12-06, AX2). The answer is mostly estimated parameters; open gaps: measured adult rates for oscar/neon/cory/killifish, calibrated gape and cover amplitude, cichlid-vs-tetra phase, cough timing, post-burst recovery.**

Program: articulation (R328, AX1). Charter and answer procedure: `../PROGRAMS.md`.

## Mechanism
Teleost gill ventilation: the buccal (mouth) force pump and the opercular suction pump, and ram ventilation in fast swimmers. Open "mouth" and "cover" phases, the pressure reversal, the buccal and opercular amplitudes.

## What we already have (repo)
- Mouth, jaw, throat and gill-cover rig: `src/render/mouth.ts`, anatomy for oscar, betta, neon in `src/data/mouthAnatomy.ts`. Channels per fish: `gape`, `oper`, `throat` (0..1), `branchio` (betta).
- Idle breathing driver behind `?breathe=1` (default off): `src/render/breathDrive.ts`. ESTIMATED, not measured: rate 1.9 Hz x (60 mm / L)^0.25 clamped to 0.7-2.0 Hz; Q10 2 around 25 C; gape 14 % of the maximum gape angle, cover lift 30 %, throat 25 %; cover opens about a quarter cycle after the mouth. Notes `research/mouth-gills-spike.md`, `research/mg2-articulated-anatomy-brief.md`.
- Species with anatomy today: oscar (Astronotus ocellatus, 300 mm), betta (66 mm, labyrinth fish, also breathes air), neon tetra (35 mm). Others will follow by family.

## Questions
1. Resting opercular (beat) rate in breaths per minute vs body length, for adult freshwater aquarium fish at 77 F (25 C): give a table for the cichlid, labyrinth fish, small characin, loach/catfish (benthic) and killifish/livebearer groups, with ranges.
2. Temperature effect: breaths per minute at 64, 72, 77, 82 and 86 F (18, 22, 25, 28, 30 C), and the Q10, for tropical aquarium species. Include dissolved-oxygen effects (hypoxia raises rate and amplitude).
3. Activity: resting vs routine swimming vs after a burst, in rate and amplitude. At what swimming speed (body lengths per second) do fish switch to ram ventilation (mouth held open, little pumping)? Do species differ (oscar, tetra, cory, pleco)?
4. Phase: for a typical teleost, give the timing of mouth open, buccal compression, opercular abduction and gill-slit opening within one cycle (fractions of a cycle; the phase lag between the buccal and opercular pumps), and how it differs in suction-feeding cichlids vs small tetras.
5. Amplitude: mouth gape (as a percentage of head length or as a gape angle) and opercular lift (percentage of the opercle width or an angle) during quiet breathing, per group above.
6. Cough / gill flush and yawning: how often, how long, visible signature (large gape and cover flare).
7. Air-breathers (betta, anabantoids, some catfish): surfacing breath interval, mouth and branchiostegal motion during an air gulp, and the effect on gill pumping.
8. Benthic fish (cory, pleco, loaches) pumping while resting on the substrate: the head-swell pattern vs open-water fish.

## Expected deliverable
A table per fish group (rate range, centre, amplitude of mouth and cover, phase lag) plus a temperature scaling formula and an activity scaling rule, each cell tagged with an evidence class and a citation; then a short "parameters we can use" list: rate (Hz), gape (fraction of max), cover lift, throat, phase lag (cycles).

## What it unblocks
Replaces the estimated numbers in `breathDrive.ts`; a temperature feed (tank temperature to breathing rate); per-family amplitude; deciding when idle breathing is worth showing at normal zoom (visible-amplitude threshold).

## Evidence classes (tag every finding)
**measured** (quantitative study, with citation), **documented observation** (published or keeper account, with citation), **inferred** (reasoning from related species or anatomy, labelled), **estimated parameter** (a number we can use, with basis and range). Describe the real animal, not our simulation's limits.
