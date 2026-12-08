# RR-LO-6: Small-fish tail-beat numbers the first answer could not extract (zebra danio Fig 3 and routine-cruise kinematics of tetras, rasbora, guppy)

Program: locomotion (R327, lane LO2). Program file: `research/programs/locomotion.md`. Follow-up to RR-LO-1 (answered gh#8, integrated into `research/bio/tail-beat-speed.md`).

## Why
RR-LO-1's answer gave no usable species curve for our small schoolers: it did not transcribe the numerical group values of Fig 3 of Mwaffo et al. 2017 (adult zebra danio, cruise vs burst, tail-beat frequency and half excursion), found no head:tail amplitude or wavelength for any library species, and no keeper footage with scale. The LO2 `?beatpolicy` experiment (`src/scene/beatPolicy.ts`) therefore sweeps f-versus-speed exponent 0.5-1.0 and cruise a_pp 0.08-0.25 BL as engineering sensitivity cases. We want real numbers to narrow those ranges.

## Existing knowledge (repo)
`research/bio/tail-beat-speed.md` (the full RR-LO-1 answer and its limits), `research/chatgpt/LO2-tail-beat-policy-writeup-2026-12-07.md` (our sweep and what it showed), `src/scene/beatSpeed.ts`, `src/scene/beatPolicy.ts`.

## Questions
1. Mwaffo et al. 2017 (PeerJ, PMC5691796): from the paper's figures, tables or supplementary raw data, give the group means (and spread) of tail-beat frequency f (Hz), half excursion A (and peak-to-peak, converted, say which) and swimming speed relative to the flow for cruise versus burst at each imposed flow (26, 39, 52 mm/s). If only the figure exists, say so and give read-off values with their uncertainty, labelled as read from a figure.
2. Any published free-swimming (not tunnel-restricted) kinematics, with scale, for adult danio, neon or cardinal tetra, rummynose, rasbora, guppy or comparable 2-5 cm tropical BCF fish: tail-beat frequency, peak-to-peak tail excursion (body lengths), swimming speed (body lengths per second), temperature. Separate measured from inferred; name each landmark (TL or SL) and each amplitude convention (half or peak-to-peak).
3. Wave properties at routine cruise for any of those species: wavelength (body lengths) and head-to-tail amplitude ratio. If none exists, say so and name the closest published taxon and its numbers.
4. At what speed (body lengths per second) does a 2-5 cm BCF fish stop beating continuously and start intermittent beating or coasting (slow-regime gait threshold)? Species-specific data only; "unknown" is an acceptable answer.

## Deliverable
A table per question: finding, evidence class, citation (URL), range. A final "usable parameters" list with ranges that can replace the sweep ranges in `?beatpolicy`.

## Unblocks
Replacing the sensitivity ranges of `?beatpolicy` (exponent b, cruise a_pp) with sourced ranges; any decision on turning it on.

## Evidence classes and ground rule
Tag every finding with one of: **measured** (quantitative study, with citation), **documented observation** (published or keeper account, with citation), **inferred** (reasoning from related species or anatomy, labelled), **estimated parameter** (a number we can use, with basis and range). Say "unknown" where nothing exists rather than inventing precision; do not fabricate figure values. Describe the real animal, not our simulation's limits. Answer as one issue titled `RR-LO-6: <topic>` with the research-answer template (label `research`); incomplete work is published as a DRAFT issue and is not integrated.
