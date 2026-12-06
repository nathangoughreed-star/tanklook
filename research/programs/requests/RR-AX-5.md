# RR-AX-5: Gill cover (operculum) and gill opening anatomy by family, and how it looks while breathing

Program: articulation (R328, AX1). Charter and answer procedure: `../PROGRAMS.md`.

## Mechanism
External gill anatomy of aquarium fish: operculum, suboperculum and branchiostegal membrane, the shape and position of the rear edge, the width of the gill slit, and the visible motion (lift, flare, slit opening) during quiet breathing, coughing and display.

## What we already have (repo)
- Gill landmarks (cover rear edge and front hinge, read by eye off our model sheets) for 13 species in `src/data/mouthAnatomy.ts`: oscar, betta, neon, kribensis, danio, bronze corydoras, guppy, clown loach, dwarf gourami, clown killifish, blue tang, pea puffer, black skirt tetra. Review strips: `research/screens/AX1/`. Idle breathing driver behind `?breathe=1`: `src/render/breathDrive.ts`.
- The oscar gill-slit curve is final (Nathan's own 19 clicks). The others are first passes that need a check against real photos.
- Constants in the model are guesses: cover lift 2.5-3 % of body length, slit softness, pump amplitude (RR-AX-1 covers rate and phase).

## Questions
1. For each of these groups, describe the shape of the operculum's free rear edge and where the gill slit opens, with a photo-based description: cichlids, cyprinids (danio, barbs), characins (tetras, black skirt), anabantoids (gouramis, betta), catfish with bony head plates (corydoras, plecos), loaches, killifish and livebearers, surgeonfish (blue tang), pufferfish (pea puffer: the slit is small and just ahead of the pectoral base).
2. How far does the cover edge stand off the body during quiet breathing (as a percentage of head length or of opercle width), per group; is it mainly the rear edge or the whole cover? What is visible from the side vs front vs above?
3. Branchiostegal membrane: which groups show it flaring (betta beard, cichlid threat, bettas and some cichlids at display), how far, and for how long.
4. Is the gill slit ever visibly open to the water from the side (dark interior), in which groups, or is the opening hidden behind the cover? (Our render shows a dark slit; does the real animal show that at rest?)
5. Pufferfish and other fish with a reduced gill opening (pea puffer, boxfish, some catfish): where does water leave, and what do the head and cheek do in breathing?
6. Sources: please give two or more photo URLs per group that show a cover edge lifted or the gill opening from the side, so we can compare against our look.

## Expected deliverable
A table per family (edge shape, slit position as a fraction of head height and length, lift amplitude, visible motion by view) with an evidence class and citation per row, plus the photo URL list. Where the answer is a range, give the centre and range.

## What it unblocks
Checking and correcting the 12 gill landmark first passes, a per-family lift and slit-width value in `mouthAnatomy.ts` (replacing the global estimates), and deciding which groups show visible breathing at normal zoom.

## Evidence classes (tag every finding)
**measured** (quantitative study, with citation), **documented observation** (published or keeper account, with citation), **inferred** (reasoning from related species or anatomy, labelled), **estimated parameter** (a number we can use, with basis and range). Describe the real animal, not our simulation's limits.
