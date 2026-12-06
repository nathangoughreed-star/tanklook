# RR-AX-3: Pectoral and median fin use while hovering, turning and braking

Program: articulation (R328, AX1). Charter and answer procedure: `../PROGRAMS.md`.

## Mechanism
Labriform and paired-fin locomotion at low speed: pectoral sculling (rowing vs flapping), figure-eight beats, pectoral braking flare and reversing, pelvic fin use (stance, bracing, steering), dorsal/anal undulation (amiiform, balistiform, gymnotiform modes), caudal fin role in hover and turns.

## What we already have (repo)
- Pectoral shader work for hovering fish and a tremor/flick on median fins when hovering (`uFinCalm`, `uFinAmp`, `uPelvAmp` in `src/render/swim.ts`, stills in `research/fin-check/`). The dorsal fold channel (`uDFold`) with `DORSAL_REST` (`research/behavior/dorsal-fin-posture.md`).
- Amplitudes and frequencies are guesses from memory: median fin tremor, pectoral beat while hovering, pelvic flutter. Approved look is "fin fold default = card" (R266).
- Species in the tank library are mostly freshwater: cichlids, tetras and rasboras, danios, barbs, loaches, catfish, gouramis and bettas, livebearers, plus a few marine (clownfish, blue tang, goby, copperband, chromis).

## Questions
1. Pectoral beat frequency (Hz) while stationary hovering vs body length and temperature, for these groups: cichlids (oscar, kribensis, angelfish, convict), small characins, barbs, gouramis/betta, loaches, corydoras, clownfish, tang, chromis. Beat amplitude (angle swept), duty cycle, and the stroke type (rowing vs flapping).
2. Transition speeds: at what swimming speed (body lengths per second) do fish stop using pectorals for propulsion and fold them against the body; at what speed does the caudal take over; tail beat and pectoral beat relation at intermediate speeds.
3. Braking and stopping: pectoral flare angle, duration (ms), and whether both fins act symmetrically; reversing (backing up) in cichlids and angelfish: frequency, direction of the pectoral stroke.
4. Turning: inner vs outer pectoral roles in yaw turns, in pitch changes (head up, head down), and in roll recovery; use of the pelvic fins and the dorsal/anal during tight turns.
5. Pelvic fins: when held forward and spread (bracing, perching on substrate), when folded, stance on glass/rock for bottom fish (loaches, cory, goby), fluttering in hover; relation to the "doubled pelvic" artifacts seen when fins overlap.
6. Median fins when hovering: dorsal and anal ripple (frequency, amplitude, wave count), how it varies with hovering vs station-holding in flow; which species rely on it (betta, angelfish, knifefish, triggerfish, pufferfish) and which do not.
7. Flaring and folding of pectorals relative to the body: rest angle (percent of fully spread) when cruising, hovering, resting on the bottom, sleeping.

## Expected deliverable
A table by species group: pectoral beat (Hz, amplitude, type) for hover, braking, reversing; speed thresholds; roles of each fin in turns; median fin ripple parameters; every cell with evidence class and citation. A short "behavior to fin-pose" mapping we can implement (hover, cruise, brake, turn left/right, rest, sleep) with parameter ranges.

## What it unblocks
Replacing guessed fin amplitudes with measured ones (`finAmp`, `finCalm`, `pelvicAmp` per species), a pectoral channel that responds to braking and turning (needs speed and yaw rate from LO1/BV1), and the check that pelvic and pectoral rest angles match photos.

## Evidence classes (tag every finding)
**measured** (quantitative study, with citation), **documented observation** (published or keeper account, with citation), **inferred** (reasoning from related species or anatomy, labelled), **estimated parameter** (a number we can use, with basis and range). Describe the real animal, not our simulation's limits.
