# RR-LO-4: Hovering, station holding and pectoral (labriform) versus body-caudal swimming

Program: locomotion (R327, lane LO1).

## Why
Our betta and angelfish hover (gaits `hoverer` / `glider`), pulse the pectoral fan at 0.4-0.45 Hz and drift under 2 % of length with the tail still (R244, R244b). That is judgement plus Nathan's watching; Blake 1979 and Gibb 1994 were seen only as excerpts. We need sourced rules for when pectoral fins alone suffice and when the tail joins.

## Existing knowledge (repo)
`research/behavior/gait.md` (gait table, real-world basis, caveats), `angelfish.md`, `betta.md`, `kribensis.md` in the same folder, `src/behavior/gait.ts`.

## Questions
1. Labriform swimming: pectoral fin-beat frequency and amplitude versus speed in angelfish, discus, bettas, cichlids (kribensis), wrasses, bluegill; the speed (BL/s) at which the tail joins (bluegill about 1 BL/s?).
2. Hovering and station holding in still water versus current: what a hovering fish actually moves (pectorals alternately or together, dorsal and anal ripples, small caudal flicks, gill covers), at what frequencies, with how much position drift, how often it repositions.
3. How long and how often do healthy undisturbed fish of these species stay nearly motionless in mid-water; typical drift speed; day versus night.
4. Pitch and depth control at rest (swim bladder, pectoral angle, tail): fixed attitude or sway?
5. Median-fin (dorsal/anal) propulsion for knifefish and puffers: wave frequency versus speed, and backward swimming.
6. Betta specifics: air-breathing trips to the surface (speed, path), and flare / fin-flick display kinematics (speed and duration) if published.

## Deliverable
Per species or form: fin-beat frequency and amplitude versus speed, gait transition speed, hovering inventory (which fins, which frequency), reposition rate and drift speed, with classes and citations.

## Unblocks
A speed-driven pectoral/caudal blend in `P.fan` / `P.calm` (tailSim), AX1's pectoral pulse channel, and sourcing the gait table.

## Evidence classes and ground rule
Tag every finding with one of: **measured** (quantitative study, with citation), **documented observation** (published or keeper account, with citation), **inferred** (reasoning from related species or anatomy, labelled), **estimated parameter** (a number we can use, with basis and range). Describe the real animal, not our simulation's limits. Answer as one issue titled `RR-LO-4: <topic>` with the research-answer template (label `research`).
