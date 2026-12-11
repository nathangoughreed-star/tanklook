# QA22 (R353): ghost fin on the peacock gudgeon body, 2026-12-11

**Nathan:** "Also the gudgeons fins dont match up with the outline perfectly, there's still a ghost piece of the fin being painted on the body. Can we fix this, and ideally fix it for other models that probably have the same issue?"

## Cause
The body texture comes from the sheet's finless-flank copy (`card_sheet`, `scripts/fish-build.py`). ChatGPT repaints the flank where the pectoral was but leaves the fin's thin outer edge: a tan leading-edge sliver along the top, a rim arc along the bottom. The pectoral is a separate 3D mesh, so that remnant shows on the body beside the real fin. Not a registration offset: the repainted area matches the spec polygon; the leftover lies outside it. Seen in a contact sheet of 15 live cards: 12 carried it.

## Pipeline fix
- New `scripts/fishghost.py` (`clean`, `score`); hooked in `scripts/fish-build.py` right after the flank-hole fill (spec `ghost_clean: 1`, opt-in).
- Ring = 13 px outside to 6 px inside the repainted area, left of the pectoral root, 12 px inside the silhouette. Colour: harmonic fill from the ring's surroundings; texture: high-pass cloned from clean flank behind the fin; skips if no clean flank. Nothing outside the ring changes.
- Method row 88 in `research/fish-model-sheet-method.md`.

## Sweep (`scripts/fish-ghost-sweep.py`, raw: `research/screens/QA22/sweep.json`)
122 live looks scored (mean low-frequency colour change in the ring); 13 skipped by the cleaner, 1 without a pectoral polygon. The score does NOT separate "has ghost" from "busy flank": gudgeon ranks 31 of 122, and the top scorers (auratus, gourami, angel, falsejulii, mandarin) show the cleaner smearing patterned flanks. So the default is off and fixes were chosen by eye on before/after card crops (`sweep-top-a.png`, `sweep-top-b.png`).

## Fixed (rebuilt, `ghost_clean: 1`)
peacockgudgeonb, cherrybarbb, electricblueacarab, exclamationb, denisonb. Still likely affected, not touched: most of the other ~110 cards; candidates the cleaner handled well on crops: firefishb, pandacoryb, afrab (partly). Patterned flanks need a different method.

## Checks
`npm run build` ok; `fish-gate-test.py` ok; `fish-gate.py` on the five: only the pre-existing `no-build-log` / `no-visual-check` soft flags; mass 0.88-1.01x (gudgeon). Cherrybarb's mass flag (0.58-1.33x) is pre-existing. Rebuild drift: anatomy stamps and one depth station (gudgeon 11.08 to 12.0); exclamationb anatomy changed more (30 lines).

## Before / after
`research/screens/QA22/<id>-before-after.jpg` (pectoral close-up, same camera).

## Not validated
- A long thin line from the pectoral across the flank is in the 3D render before AND after, for gudgeon and cherrybarb. It is not in the body card; source not found. May be what Nathan sees as the remaining "outline".
- Pelvic remnant at the belly root not handled. No live-site check. Remaining ~110 fish not reviewed.

## Block 2: the long thin line on the flank (2026-12-11)
- Picture (peacock gudgeon top, cherry barb bottom, left = default, right = changed): `research/screens/QA22/sheen-on-off.png` (glass sheen on / off: the line is unchanged, so it is NOT the tank's glass reflection) and `research/screens/QA22/mouthcut-on-off.png` (default / `?mf=0`, the mouth-cut shader block off: the line is gone on both fish).
- Verdict: the line is drawn by the mouth/gill cut block (`MOUTH_FRAG_CUT` in `src/render/mouth.ts`), not the card, the fins or the glass. Neither fish has mouth anatomy registered in a normal tank (gudgeon has none; cherry barb is `gate: 'breathe'`), so which statement in that block draws it is NOT yet found. Tried and ruled out: gating the lip line (`mwx`) and the gill crescent discard on `uMoM`; both left the line unchanged (reverted).
- Not fixed. Next step: bisect the block by statement (lining discard, `moE`, `moOr` tint) with a `?mf=` variant.
- Leak fixed: `scripts/fish-autoshot.mjs` now removes its `%TEMP%/fishshot-<ms>` Chrome profile on exit. About 148 other `scripts/*.mjs` shot scripts use the same `user-data-dir=...Date.now()` pattern and still leak; `scripts/fish-shots.js` does not spawn Chrome.

## Block 3: the flank line fixed (2026-12-11)
- Cause: `MOUTH_FRAG_CUT` (`src/render/mouth.ts`) runs its lip / gill cut when `uMoY.w > 0.0`. `MOUTH_U.uMoY` was a `THREE.Vector4`, which starts at w = 1, so a fish with NO registered mouth anatomy ran the cut on all-zero landmarks: the lip-line curve (`mdd`, `mwx`, band `moE < moB + 0.007`) and gill edge drew a long pale line across the flank. Measured in the page: uMoY = [0,0,0,1], uMoA/uMoJ w = 1 on the gudgeon. A fish drawn after one WITH anatomy also kept that fish's landmarks (the old comment in `swim.ts` says so).
- Fix: `uMoY.w` starts at 0, `mouthDraw` sets it to 0 for a fish with no anatomy, and `pushRec` in `src/render/swim.ts` does the same when it replays a fish with none (and forgets the cached anatomy so the next anatomy fish re-uploads). Test: `test/mouthNoAnatomy.test.ts` (plus `fishu`, `breathDrive` pass).
- Before / after (left / right): `research/screens/QA22/block3-gudgeon-cherry-before-after.png` (gudgeon top, cherry barb bottom: line gone). Fish WITH anatomy (neon tetra and oscar, head close-up): pixel-identical before and after (`research/screens/QA22/block3-anatomy-fish-head-before-after.png` shows the neon).
- How many fish showed it: of 7 checked in the pectoral close-up (gudgeon, cherry barb, neon, oscar, `gbrb`, `daniob`, `bronzecoryb`) only the gudgeon and cherry barb showed the line; the line needs the cut band to cross the visible flank, so other no-anatomy fish may show it from other angles. Not swept further.

## Queue
Entry: see report (ready/qa22-...). Status: queued.
