# RR-LO-1: Tail-beat frequency and amplitude versus swimming speed, by body form

Program: locomotion (R327, lane LO1). Program file: `research/programs/locomotion.md`.

## Why
Our live school sim beats every body-and-caudal-fin (BCF) swimmer's tail at one nominal rate per length (`render/swim.ts swHz`, 1.1-3.4 Hz) regardless of speed. B-34 (`?beatspeed`, off) couples beat frequency to speed with Bainbridge's U/L = 0.75 (f - 4/3), recalled and checked only through a 2006 JEB commentary. We need real numbers per body form, and the exemptions made explicit.

## Existing knowledge (repo)
- `research/sprint-2026-12-04/BACKLOG.md` row 34 and `research/sprint-2026-12-04/L4-fish-behavior.md` (Strouhal and distance-per-beat table, Calovi 2018 rummynose numbers).
- `research/behavior/loco-findings.md` (danio telemetry: 2.77 Hz, 0.17 BL p95 excursion; Howe and Astley 2020 turns), `research/behavior/speed.md` (Bainbridge 1958 and Videler 1993 cited from memory), `src/behavior/tailSim.ts` line ~567 (0.7-1.5x beat scaling, unsourced).

## Questions
1. For small aquarium BCF swimmers (danio, tetra, rasbora, barb, cichlid, loach/cory in midwater): tail-beat frequency f and peak-to-peak tail amplitude A (body lengths) as functions of speed U (BL/s) and body length. Is U/L = 0.75 (f - 4/3) a fair fit at 1-5 cm, or does it fail for small fish and in the slow range (below 1 BL/s)?
2. Does amplitude saturate (about 0.2 BL peak-to-peak?) while frequency carries speed, or do both rise? Strouhal range actually observed in these species.
3. What do fish do BELOW 1 BL/s: continuous low-amplitude beating, intermittent beating, or fins only? Give a threshold speed by body form.
4. Body forms that should NOT follow the BCF law, with evidence for each: labriform (angelfish, discus, wrasses), gymnotiform / amiiform (knifefish), tetraodontiform (puffers, boxfish), anguilliform (kuhli, eels), poeciliid. What drives thrust instead and what does the tail do?
5. Wave properties along the body at cruise: wavelength in body lengths, how far forward the wave visibly reaches (head amplitude as a fraction of tail amplitude), by body form.

## Deliverable
A table: body form x species examples x (f range, A range, speed range, citation, evidence class), plus a recommended per-form rule for beat frequency and amplitude versus speed with its valid range. One paragraph per exemption.

## Unblocks
Deciding B-34 `?beatspeed` (default off, Nathan has not ruled), the BEAT_EXEMPT list (`src/scene/beatSpeed.ts` on the B-34 branch), and replacing the unsourced 0.7-1.5x scaling in tailSim.

## Evidence classes and ground rule
Tag every finding with one of: **measured** (quantitative study, with citation), **documented observation** (published or keeper account, with citation), **inferred** (reasoning from related species or anatomy, labelled), **estimated parameter** (a number we can use, with basis and range). Describe the real animal, not our simulation's limits. Answer as one issue titled `RR-LO-1: <topic>` with the research-answer template (label `research`).

**answered: gh#8, integrated into `research/bio/tail-beat-speed.md` (LO2, 2026-12-07).**
