# RR-AX-6: Lips, barbels and sucker mouths in motion (cory, loach, pleco, oto, goby)

Program: articulation (R328, AX1). Charter and answer procedure: `../PROGRAMS.md`.

## Mechanism
Mouth parts of bottom-feeding aquarium fish that are not a simple jaw swing: the fleshy lips and suction disc of plecos and otocinclus, the barbels of corydoras and loaches, the protrusible mouth of loaches, the mouth of gobies, how they move while sifting, grazing and rasping.

## What we already have (repo)
- Jaw hinge, protrusion and throat channels for large terminal, superior and inferior mouths (`src/render/mouth.ts`). Sucker and beaked mouths are deferred in the MG2 brief; barbels are static geometry from the build pipeline. Bottom-dweller behavior (sifting, grazing, contact with the substrate) is in `src/behavior` (BV1's) and `research/behavior/`.
- Plecos and oto have no mouth anatomy entry. The `inferior` family exists for corydoras and loaches only by landmark placeholders.

## Questions
1. Corydoras: barbel motion while foraging (sweep amplitude, rate, which barbel pair), snout probing and sifting cycle (rate, duration of gill flushing with sand), mouth opening size and how the lips move.
2. Loaches (clown loach, kuhli, dwarf chain): protrusion distance and speed, barbel use, how the snout is pushed into substrate; difference between clown loach and kuhli.
3. Plecos and otocinclus (sucker mouths): the cycle of rasping and attachment (rate, amplitude, duration), how the lips open and the disc seals on glass or wood, how respiration continues while attached (opercular pumping rate when attached).
4. Gobies and blennies (bumblebee goby, mandarin, lawnmower blenny): bite rate and mouth motion when picking or grazing.
5. For each: the visible, side-on or front-on signature at a distance of 4-8 in, so we can decide what is worth modelling and what is invisible at normal zoom.
6. Photo or video sources for each group (URLs) showing the mouth open, lips extended, or barbels spread.

## Expected deliverable
A table per group: action, rate (Hz), amplitude (percent of head length or angle), duration, visible-at-distance rating, evidence class and citation; an ethogram list of mouth/barbel actions we could drive from the behavior engine; photo URLs.

## What it unblocks
Deciding the mechanism for mouth families beyond the three built ones (MG2 gate 3 and later), barbel animation, and which of these actions BV1 should expose as pose fields.

## Evidence classes (tag every finding)
**measured** (quantitative study, with citation), **documented observation** (published or keeper account, with citation), **inferred** (reasoning from related species or anatomy, labelled), **estimated parameter** (a number we can use, with basis and range). Describe the real animal, not our simulation's limits.
