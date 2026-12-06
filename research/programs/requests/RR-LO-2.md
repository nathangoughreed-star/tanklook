# RR-LO-2: Burst-and-coast and glide timing in small schooling fish

Program: locomotion (R327, lane LO1).

## Why
The live school sim swims danio-type fish in pulses: `STYLE` in `src/scene/fishBehavior.ts` (rate = pulses per second, tau = glide decay in seconds). Calovi et al. 2018 (rummynose) gives kick interval about 0.5 s, glide decay about 0.8 s and about 2.3 BL per kick; our constants are rate 1.7-2.0, tau 0.3 and 1.26 BL per kick. `?glide` (LO1, off) lengthens the glide and kicks less often, on that one source. We need to know how general it is.

## Existing knowledge (repo)
`research/sprint-2026-12-04/L4-fish-behavior.md` D4, D5, 5.3; `research/behavior/rummynose.md`; `research/behavior/loco-findings.md`; `research/programs/locomotion.md`.

## Questions
1. For danio, tetras (neon, cardinal, rummynose), rasbora, barbs, livebearers: kick (burst) duration, interval between kicks, speed at kick peak and end of glide (BL/s), glide decay time constant. Which species burst-and-coast and which swim steadily?
2. How do these change with speed or arousal, group size, tank size, temperature and water depth? Which numbers are for aroused fish in bare arenas (Calovi) and what are the calm-keeping equivalents?
3. Is burst-and-coast really cheaper than steady swimming at the same mean speed for fish of 1-5 cm? Citation or inference.
4. Heading change per kick: distribution (degrees), and whether turns happen at kick onset only.
5. Fraction of time slower than 0.1 BL/s (near stopped) for calm undisturbed shoals; do shoaling fish ever stop in open water, or only hover with pectoral sculling?
6. Is a fixed per-fish kick rhythm plausible, or are intervals irregular? Distribution shape.

## Deliverable
Per-species-group table of kick interval, glide decay, distance per kick, mean and peak speed, with calm versus aroused columns, and a recommended calm-aquarium parameter set for the QUICK / SLOWER style groups.

## Unblocks
Fixing `?glide` parameters before any default change, the species still missing from STYLE (hatchetfish decision), and L4-R5/R6 (school kicks).

## Evidence classes and ground rule
Tag every finding with one of: **measured** (quantitative study, with citation), **documented observation** (published or keeper account, with citation), **inferred** (reasoning from related species or anatomy, labelled), **estimated parameter** (a number we can use, with basis and range). Describe the real animal, not our simulation's limits. Answer as one issue titled `RR-LO-2: <topic>` with the research-answer template (label `research`).
