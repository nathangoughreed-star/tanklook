# RR-AX-4: Fin erection and folding in displays and at rest

Program: articulation (R328, AX1). Charter and answer procedure: `../PROGRAMS.md`.

## Mechanism
How fish raise and lower their fins: erection of dorsal, anal, caudal, pelvic and pectoral fins by erector/depressor muscles and spines; clamped vs relaxed vs fully erect fins; timing of erection and folding; the link to social state (display, threat, courtship, submission, stress, illness) and to locomotion (darting, hiding, squeezing through cover, sleeping).

## What we already have (repo)
- `research/behavior/dorsal-fin-posture.md` (R254): a situation table from general knowledge, with partial photo evidence (oscar folded while cruising, kribensis relaxed with the dorsal raised). Still to do: erect vs folded pairs for kribensis, convict, clownfish, blue tang, pea puffer.
- Dorsal fold channel `pose.dorsalFold` (0 erect, 1 folded; `uDFold`) and per-species `DORSAL_REST` default in `src/scene/fishBehavior.ts` (every species erect after the R266 audit); `uFlare` for the display flare; the FA1 audit compared the default look with the approved cards (`research/visual/fa1`).
- Fold and erect speeds are not modelled with any measured time.

## Questions
1. Per species group (cichlids incl. oscar, kribensis, convict and angelfish; betta and gouramis; tetras and barbs; danios; clownfish; blue tang; pufferfish; loaches; catfish): what is the resting dorsal and anal fin state during routine cruising, hovering, resting on the bottom, sleeping at night, and hiding?
2. Display and threat: which fins erect, how far (percent of fully erect height or angle), for how long, in which species; lateral display vs frontal display; fin colour changes that accompany it (note only; colours are out of scope here).
3. Timing: erection time and folding time (ms) for dorsal, anal, caudal, pelvic and pectoral fins in startle, escape, display onset and display end.
4. Clamped fins: the posture, species and causes (stress, submission, illness, cold, poor water); how it differs from the normal folded rest posture.
5. Spined defenders (lionfish, scorpionfish, pufferfish, tangs with scalpels, some cichlids with strong spines): locked erect posture, trigger and duration.
6. Caudal fin: spread vs closed (angelfish, betta, guppy, goldfish) at rest and during display; caudal spreading in threats and courtship; the effect on projected silhouette.
7. Pelvic and pectoral fins: erect and spread vs folded against the body in display, courtship and when perched or resting; differences between sexes if any.
8. Photographic references: for each of the five species in the open-photo list above give two or more sourced photo pairs (erect vs folded, with URLs and a one-line description of the visible state) so the look can be drawn from real photos.

## Expected deliverable
A table by species group and situation giving the fin-state value (fraction of erect height, 0 folded to 1 erect) for each fin, with time to change (ms), evidence class and citation; the list of photo URLs with descriptions; a short mapping of ethogram states (cruise, hover, rest, sleep, hide, dart, display, threat, submit, stress, feed strike) to fin states.

## What it unblocks
A per-species, per-state `dorsalFold`, `flare` and pelvic/pectoral state table, fin erection/folding speed (smoothing time constants), closing the five open photo-pair items in `dorsal-fin-posture.md`, and the BV1 mapping from ethogram states to the pose fields.

## Evidence classes (tag every finding)
**measured** (quantitative study, with citation), **documented observation** (published or keeper account, with citation), **inferred** (reasoning from related species or anatomy, labelled), **estimated parameter** (a number we can use, with basis and range). Describe the real animal, not our simulation's limits.
