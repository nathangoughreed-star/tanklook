# QA21 (R352): picker cards flashed the old fish model, then swapped to build-B (2026-12-11)

Nathan: "In the app these were using the old fish models for cards, and then they swapped to the new ones right after I took the screenshot. Please investigate"

## Cause
- `FishArt` (src/shell/animals.tsx ~54) picks the card picture from `species.look`.
- `goLive` (src/data/species.ts:121-127) changes `look` to the build-B look only after `ensureLive` (src/art/liveFish.ts) has loaded the build-B images.
- Until then the card shows the OLD model's baked still (public/gallery/<id>.webp); afterwards it draws the card from the loaded build-B art. The picker requests art for every tile (animals.tsx ~127), so on a slow phone link the old stills stay up for a long time.
- Live repro (412 px wide, Slow 4G): first four cards were ./gallery/neon, platy, whitecloud, danio .webp (old-look stills). The flip itself was NOT captured on screen.

## Fix
`livePending(id)` (src/art/liveFish.ts): true while an approved fishLive species has neither swapped nor finished loading. `FishArt` draws a neutral placeholder (`.fishart.wait`) then and starts the load itself; the same guard is in the old stock-plan gallery (src/ui/stockGallery.ts `want`). A failed load stops waiting (old look kept). Correctness fix, no flag.

## Tests
test/qa21CardLive.test.ts (4 pass), test/stockplan.test.ts pass, `npm run build` passes (gallery manifests restored, not committed).

## Screenshots
Before (live, first paint): research/screens/QA21/before-live-first-paint.png. After: not captured (browser lock held by another lane).

## Other places
Tank view and Discover cards not checked.

## Not validated
The flip on screen; the placeholder on screen; stockGallery change has no DOM test.
