# QA9: gallery 404 audit (remaining folders) and keepSet residual (R343, 2026-12-08)

Status: queued (see queue entry in the lane report).

## 1. Gallery 404 audit
Asked: audit every /gallery/ request outside the animal thumbnails (QA6 fixed those); missing images use the drawn fallback without a request; no invented images.

Static audit (test/qa9-gallery-refs.test.ts, GALLERY_AUDIT=<file>; raw: research/screens/QA9/static-audit-before.json). References vs files in public/gallery:

| folder | referenced | missing on disk |
|---|---|---|
| plants | 59 | 1 (marimo) |
| gear | 268 | 0 |
| stands | 43 | 0 |
| tanks | 156 | 2 (rect-r-212x212, column-r-47x47) |
| tank-ui | 24 | 0 |
| scape | 30 | 0 |

Live run on https://tanklook.com/ (scripts/qa9-gallery404.mjs, Edge headless, Network.responseReceived, Tank picker incl. Commercial tanks, Plants, Animals, Equipment incl. Plumbing; raw: research/screens/QA9/404-before-live.json): 404s plants 1 (marimo.webp), every other folder 0. Local build after the fix (404-after-local.json): 0 in every folder.

Fix: scripts/gallery-manifest.mjs (run by npm run build) now also writes src/data/galleryFiles.json (stems per folder); src/shell/logic/gallery.ts `hasStill(folder, stem)`. PlantArt, GearArt, TankTile, StandArt, hood tiles, Sits-on/Background tiles, scape tiles and the deal-card stills (kits.ts) ask for a file only when it is listed; otherwise the existing fallback (live 3D draw, icon, drawing) shows immediately. No image was baked or invented. Test: manifest equals disk per folder; hasStill true exactly for files on disk.

Not validated: the live site still serves the old build, so "before" is the live site, "after" is a local dist build. Only part of the 812-row tank list is scrolled in the headless walk; the two missing tank tiles were confirmed statically, not hit live. Animals folder not re-measured (QA6).

## 2. keepSet residual
Failing test first (test/qa9-keepset-pick.test.ts): on a stock-first tank (filterState 'unset') the Tech-menu row pick equal to the inferred default stayed 'unset'. Fix: `pickRowOption` (src/scene/techEdit.ts) saves the pick as an explicit unit when the filter is 'unset' and the option is not none. Already-chosen tanks and every other row take the old path (test asserts no `filters` list is added). 8 neighbouring test files (86 tests) pass.

Finding: the old Tech menu (#techMenu) is not mounted in the shell (old UI deleted 2026-11-26), so pickRowOption is only reachable from legacy code; the shell's Equipment "Use" already writes explicit units. Browser check (scripts/qa9-keepset-shot.mjs, screenshots keepset-*.jpg) exercised the shell Equipment path on a stock-first betta tank: Habitat showed "Filter not chosen" before; after Use the Equipment summary shows the filter. The after-check of the Habitat text was inconclusive (panel closed), so the Tech-menu fix itself is proven by the unit test only.

## Raw data
research/screens/QA9/: static-audit-before.json, 404-before-live.json, 404-after-local.json, keepset-evidence.json, screenshots. Not saved: per-request network logs.
