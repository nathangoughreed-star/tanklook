# QA6: DQA-02 usability corrections (R343), 2026-12-08

Asked: fix five bounded UI defects from the QA3 DQA-02 writeup (O2, O3), the dialog-copy typo, the File > New dirty state after Save + reload (first seen in DQA-01 O3), and the 404 gallery thumbnails. No default changes, no new features, flag-off parity untouched.

## Per item

| # | Defect | Result | Cause and fix |
|---|---|---|---|
| 1 (O2) | Discover > Whole tank, betta: "No design fits" relaxation texts run together, empty white bar | FIXED | `conflictCardHtml` (src/ui/infeasibleCard.ts) drew the "say-only" relaxations as inline `<span>`s with no list structure, and the Discover shell (UI2) has no stylesheet for the card, so the bare `<button>` took the browser's white default. Now: say-only relaxations are `<li>` items in a `<ul class="dq12-said">`, buttons get the UI2 `btn` class, blank labels are skipped, and src/shell/shell.css has card rules. Which relaxations are offered is unchanged. |
| 2 (O3) | Oscar "Tanks that fit (169+ gal)" opens an empty list | FIXED | The tank picker opened on the Common tier, which holds only classic sizes (none above 125 gal) so the 169 gal filter matched 0. New pure `pickerShowsAll` (src/shell/logic/tank.ts): when the person has not picked a tier and Common is empty under the filters but All tanks has matches, the picker shows All tanks and says why. A tier the person picked wins; a search still reaches all. Result in the same flow: 63 tanks shown. |
| 3 | "savess / sharess / downloadss" | FIXED | src/shell/files.tsx passed an already-conjugated verb ("saves") and the text added another "s". Text moved to `previewAskText` (src/shell/logic/files.ts). |
| 4 | File > New (Blank tank door) asks "Replace your project?" right after Save + reload | FIXED | The check compared `JSON.stringify(scene)` with the stored text. After a reload the scene has been through the parser, which orders keys differently from what Save wrote, so an unchanged project looked unsaved. New `sameAsSaved` (src/ui/newTank.ts) also compares against the parser's own form of the saved text; used by `atStake`, `needsAsk` and `isSavedAsIs`. A real edit still differs both ways (tested). |
| 5 | ~14 `/gallery/*.webp` 404 on the live site | FIXED (references) | 23 animal looks have no baked file (greenneon, merah, exclamation, dwarfrasbora, blackskirt, cpo, cajundwarf, rswcrayfish, redclaw, thaicrab, asellus, redknee, chileanrose, curlyhair, pinktoe, emperorscorpion, africanmillipede, hissingroach, zebraisopod, powderblueisopod, orchidmantis, indianstick, purplepincher). The old picker already consulted `src/data/galleryLooks.json` (R226/EV5) but the Shell's Animals list (`FishArt`, src/shell/animals.tsx) requested every look and used the 404 to trigger its drawn fallback. It now asks only for looks in the manifest (new src/shell/logic/gallery.ts) and draws the rest at once. No image was invented or baked. |

## Evidence

- Failing-first: the item 4 test failed on the old comparison (root cause confirmed: a default scene stringifies differently after `parseScene`). Items 1 to 3 and 5 tests were written with the fix; item 1 markup test and the item 3 text test assert the old output was wrong by construction (doubled "s", inline spans). Not each shown red separately.
- Unit tests: `npx vitest run test/qa6-usability.test.ts` (6 tests), plus dx5, p7-files, s2-files, s3-tanksection, newTank, sg2-guard, dq12, compromise, conflictpaths: 10 files, 111 tests, all pass. `npx tsc --noEmit` clean; `npm run build` passes (1284 KB of 1350 KB budget).
- Browser (local production build of this branch, fresh headless Edge profile, harness cases `scripts/dqa-run.mjs 02D` / `02E`, plus `scripts/qa6-filenew.mjs`), screenshots in `research/screens/QA6/`:
  - `o2-betta-whole-tank-no-design-fits.jpg`: each relaxation on its own line, the button dark and readable ("Let Discover change the tank (it is kept now)"), no empty bar. Before: `research/qa/DQA-02/02D/local-production/betta-2-alternatives.jpg`.
  - `o3-oscar-fit-action-tank-list.jpg`: after the fit action the list reads "63 tanks shown", starting at 180 gal, with the note "No classic standard size matches these filters, so every size, maker and kit is shown." Before: 0 common tanks.
  - `filenew-after-save-reload.jpg`: File > New > Blank tank > Freshwater right after Save + reload goes straight through (no prompt). `filenew-unsaved-change-asks.jpg`: with the project renamed after the reload (a real unsaved change) it still asks. `baseline-live-filenew-after-save-reload.jpg`: the same script on https://tanklook.com/ (old code) shows the prompt, so the script reproduces the defect.
  - Gallery: the 02E run on this build logged `console errors/warnings: []`; the same case on the live site logged ~60 `gallery/*.webp` 404s (the 23 plain looks plus `...b` build-B looks and a form look, all from the Animals list).

## Raw data

Per-run harness records: `research/qa/DQA-02/02D/local-production-qa6/` and `research/qa/DQA-02/02E/local-production-qa6/`.
Not saved: stdout of `scripts/qa6-filenew.mjs` (PASS/FAIL lines are quoted above).

## Measurement record (UI checks, not benchmarks)

1. Commit: see the queue entry below (branch head); live baseline = tanklook.com at the time (2026-12-08).
2. Config: 1400 x 1000 headless Edge, d3d11 ANGLE, fresh profile per run, production build (`dist/`).
3. Individual results: PASS/FAIL lines above and the harness `results-summary.json` files.
4. Reproduce: `npm run build`, then `node scripts/dqa-run.mjs 02D --tag qa6`, `node scripts/dqa-run.mjs 02E --tag qa6`, `node scripts/qa6-filenew.mjs` (add `--url https://tanklook.com/` for the baseline).
5. Limits: one run each (no A/A repeat); headless, not a real desktop browser.

## NOT validated / not done

- Other gallery subfolders (`gallery/plants`, `gear`, `tanks`, `stands`, `scape`) were not audited for 404s; they fall back on `onError` and were outside the ~14 reported. Only the 02E flow's console was checked.
- The relaxation list in O2 is still very long for the betta design (not changed: "do not change which relaxations are offered"). Whether it should be shortened is a product call.
- Wider flows that show the Replace prompt (Open file, share link, deals) share `needsAsk`, so they get the same correction; only File > New > Blank tank was driven in a browser.
- The 14 vs ~60 difference in the live 404 count is not reconciled beyond the list above (the reported ~14 are probably the plain looks; the build-B looks add more on a visit that lists fish).
- Heavy-lock note: `scripts/lowprio.ps1` queued behind another lane's heavy job (px4 run-all), so the browser jobs ran through `scripts/dqa-lowprio.ps1` (below-normal priority, no machine lock, one light headless browser at a time), the QA3 convention.

## Queue entry

See the final report (branch `ready/` name from `scripts/queue.sh`).
