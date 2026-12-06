# RR-LO-3: Turning radius, turn rates and body bend, routine versus escape

Program: locomotion (R327, lane LO1).

## Why
The old sim's pivot branch rotated a near rigid body about itself at 60-175 deg/s for 1-3 s, about 6x slower than a real giant danio routine turn (median 598 deg/s peak head rate, 150 ms; Howe and Astley 2020). `?pulse` (danio only, off) fixes that. Other forms have nothing sourced: tailSim caps travelling yaw at 50 deg/s + speed / 0.4 BL (rotation.md, unsourced for most species).

## Existing knowledge (repo)
`research/behavior/loco-findings.md` (parts 1-5), `research/behavior/rotation.md` (bluegill and zebrafish C-start; tuna 0.38-0.47 BL radius from excerpts only), `src/behavior/pulseTurn.ts`.

## Questions
1. Minimum turning radius (BL) of routine and maximum turns for: slender BCF (danio, tetra), deep-bodied (angelfish, discus, pearl gourami), cichlid, loach/cory, eel-shaped, puffer/boxfish. Separate swimming turns from pivots using pectoral fins.
2. Routine turn rate and duration distributions by form (giant danio numbers exist; others?). Which species turn by a travelling curvature pulse, which by pectoral braking and pivot?
3. Turn rate while gliding or near stopped: do fish rotate on the spot below about 1 BL/s, at what rate, with which fins? Maximum yaw rate for a hovering betta, angelfish, cichlid.
4. Transient slip (heading versus velocity direction) in routine turns, and centroid lag.
5. Escape C-start for small aquarium fish: stage durations, peak yaw rate, turn angle, final speed (BL/s); how often fast starts occur without a stimulus.
6. Roll banking and pitch change during turns: magnitude (degrees) versus turn rate; any measured numbers for small fish.

## Deliverable
Table by body form: minimum radius, routine turn peak rate and duration, pivot rate at low speed, C-start numbers, with classes and citations; plus the form-dependent rule you would recommend for a simulation that caps heading rate from speed.

## Unblocks
Extending `?pulse` beyond danio, replacing unsourced yaw caps in tailSim, and the kribensis 992 deg/s spike investigation.

## Evidence classes and ground rule
Tag every finding with one of: **measured** (quantitative study, with citation), **documented observation** (published or keeper account, with citation), **inferred** (reasoning from related species or anatomy, labelled), **estimated parameter** (a number we can use, with basis and range). Describe the real animal, not our simulation's limits. Answer as one issue titled `RR-LO-3: <topic>` with the research-answer template (label `research`).
