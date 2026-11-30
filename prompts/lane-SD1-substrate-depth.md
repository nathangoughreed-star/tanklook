# Lane SD1: substrate depth research + bottom-dweller substrate warnings (Coordinator 23, 2026-11-12)

Follow `prompts/lane-common-c20.md`. Your chat is titled "SD1: Substrate Depth + Bottom Dwellers". Two parts: research first (a doc), then data + warnings.

## Nathan (2026-11-12)
"Can we also do some research on gravel depth, specifically on how deep is recommended for certain plant species, how deep is too deep (if it gets anaerobic), etc. Can we also add some warnings regarding substrate for bottom dwellers like kuhlis and corys that can get scratched and like to sift through and bury in sand or finer substrate?"

## Part 1: research (doc, cited)
Write `research/substrate-depth-2026-11-12.md`. Use reputable hobby and scientific sources: aquatic plant references, hobby care sheets with consensus, papers on sediment redox / anaerobic layers. Cite each claim with a URL. US units first (inches), metric in brackets.
1. **Planting depth needed by plant group:** root feeders (Amazon swords, crypts, Vallisneria, Sagittaria, tiger lotus / bulbs), stem plants, carpets (Monte Carlo, dwarf hairgrass, HC), epiphytes (Anubias, Java fern, Bucephalandra, mosses: no substrate needed, tie to hardscape), floaters (none). Give a minimum and a recommended depth for each group, plus species exceptions.
2. **Too deep / anaerobic:**
   - when deep beds go anoxic: the depth range, grain size, fine sand compacting vs gravel, plant roots and Malaysian trumpet snails as mitigation;
   - hydrogen sulfide risk, and how real it is vs myth (give the evidence quality);
   - what a sensible maximum is, by grain size.
3. **Sloped beds:** front vs back depth norms (e.g. 1-2 in front to 3-4 in+ back for planted tanks).
4. **Bottom dwellers and substrate:**
   - Corydoras: barbel erosion on sharp / rough gravel, and how strong the evidence is; they prefer sand or smooth fine gravel;
   - kuhli loaches and other burrowers: they need a fine, soft substrate to bury in;
   - also cover other species in our catalogue that sift, burrow or are scratch-sensitive (e.g. Geophagus / eartheaters, garden eels, jawfish, gobies, some plecos, stingrays), with a strength per species: "needs" vs "prefers".
5. Say where sources disagree, and how sure we can be.

## Part 2: data + warnings (after the doc)
1. **Plant data:** per species (or per group with exceptions), add a minimum rooting depth and a recommended depth to the plant catalogue. Find where plant data lives; grep the catalogue and the existing advisories.
2. **Depth checks** in the existing verdict / advisory system (`scene/verdict.ts`; follow how current advisories are written):
   - substrate shallower than a planted species needs where it is placed: an advisory, with the depth needed;
   - a bed deeper than the anaerobic threshold for its grain: an advisory, with mitigation text;
   - use the substrate corner depths (`fl / fr / bl / br`) and terrain.
3. **Bottom-dweller substrate checks** (species flags in the animal catalogue, e.g. `substrate: { needs: 'sand' | 'fine', avoid: 'sharp' }`):
   - a "needs" mismatch (a burrower on coarse gravel) is a welfare Caution;
   - a "prefers" mismatch (corys on smooth gravel) is a soft advisory;
   - sharp / rough substrates (lava rock, crushed coral, some gravels) with corys or burrowers are a Caution.
   - Map our substrate types to grain size and sharpness, in one table.
4. Discover should respect these: candidates with a "needs" mismatch are dropped in Guided (the same as other welfare gates); "prefers" only ranks. Use DQ9's `discoverGates` if it fits.
5. Tests for each check and the substrate table. Screenshots of the warnings in the Checks strip, sent to Nathan in your chat.

## Collisions
- SR1 is changing substrate roughness defaults (`Substrate.rough`, the Substrate slider). Don't touch roughness.
- CB1 is editing stand / lid rendering, so stay out of `render/`.

## Done
1. Report part 1 to the coordinator as soon as the doc is committed: sha and a 5-line summary.
2. For part 2: run `npm run build` and the full vitest, re-running any failing files alone.
3. Add your HANDOFF section "SD1: ...".
4. Commit on your branch, rebase on origin/main, and report ONCE more.
5. Never end a turn with anything running in the background.
