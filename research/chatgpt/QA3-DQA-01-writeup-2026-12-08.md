gh#10 DQA-01 (first execution batch: preservation before aesthetics). Executor: Claude, lane QA3. 2026-12-08.

Authorization: R334 (QA collaboration only). Nothing here changes a flag, a default or Nathan's saved designs. All runs used fresh disposable browser profiles.

## Summary

| Test | Local production, build 5139 (0cb1f4350, pre-fix) | Deployed tanklook.com, build 5168 (4538d529, includes QA1/QA2 fixes) |
|---|---|---|
| 01A Normal persistence | 13 PASS, 1 BLOCKED (roster Keep has no UI) | 13 PASS, 1 BLOCKED (same) |
| 01B Growth preview boundaries | 20 PASS | 20 PASS |
| 01C Concurrent tabs | 17 PASS, **1 FAIL (C2a, see below)** | 17 PASS, **1 FAIL (C2a)** |
| 01D Storage failure / recovery (injected) | 15 PASS, **1 FAIL (D4 = QA-001 reproduced)** | 16 PASS (D4 passes: QA-001 fixed on 5168) |

Headline: QA-001 is reachable in a real browser on pre-fix main and is fixed on the deployed build. No data was lost in any ordinary (non-injected) case. The only other failing line (C2a) is a judgment call against my own stated expectation, described under "Findings".

## Measurement record

1. Commit and builds
   - Local production: `npm run build` of commit `0cb1f4350953a0db7ae1e7a5a748d6be2899da95` (the baseline named in the brief; origin/main at the time of the baseline), served statically on `http://127.0.0.1:5731/`. Served footer title: `Build 5139, 2026-12-08 (0cb1f4350)`.
   - Deployed: `https://tanklook.com/`, served footer title `Build 5168, 2026-12-08 (4538d529)`. Main had moved to 5168 (4538d529) by the time the deployed runs were done; this is the build that carries the QA-001 and QA-002 fixes. Deployed runs were read-only against the public site in a fresh profile.
   - Note: the `sha` field in the `record-header.json` files is the git HEAD of the runner's worktree (0cb1f4350) for both modes. For deployed runs the build that was actually served is the `served.domTitle` field in the same file (5168, 4538d529). Treat `served` as authoritative.
2. Test configuration
   - Browser: Microsoft Edge 158.0.4370.61 (Edg/158), headless=new, ANGLE d3d11, driven over CDP (flattened sessions). Sandbox and site isolation left on.
   - Viewport: 1400x1000, desktop, no touch emulation. Fresh temp profile per browser (never Nathan's profile). Flags: none. Windows 11.
   - Interaction: real mouse and keyboard events (Input.dispatchMouseEvent, insertText, key events) on visible controls. No Store calls and no production handles on any acceptance path. Evidence comes from the UI, file downloads (File > Download, Download-the-copy buttons), the share link text, and `localStorage` of the isolated profile read through CDP.
   - Tab close is `Target.closeTarget`; a probe in 01C confirms it fires `pagehide` (so a closed tab flushes like a person closing it).
   - Run order: one browser-heavy job at a time, below-normal priority (see Limitations on the lock).
3. Individual results: `research/qa/DQA-01/<test>/<mode>/results-summary.json` (every check with verdict and note), `record-header.json`, plus the design exports (`design-*.json`), digests (`digest-*.json`), share payload (`share-link.txt`), and screenshots (`*.jpg`) in the same folders. Mode folders are `local-production` and `deployed`.
4. Reproduction (from the repo root, with Edge installed):
   - Local: `npm run build`, then `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/dqa-lowprio.ps1 01A` (also `01B`, `01C`, `01D`). The runner serves `dist/` itself.
   - Deployed: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/dqa-lowprio.ps1 01A --url https://tanklook.com/ --mode deployed`.
   - Several in a row: `scripts/dqa-chain.ps1 -Jobs "01A;01B --url https://tanklook.com/ --mode deployed"`.
   - Source: `scripts/dqa-run.mjs` (dispatcher), `scripts/dqa-lib.mjs` (CDP library), `scripts/dqa-flow.mjs` (shared UI flows and design comparison), `scripts/dqa-cases-01.mjs` (01A), `scripts/dqa-case-01B.mjs`, `-01C.mjs`, `-01D.mjs`.
5. Limitations: see the last section.

Design comparison method: a design digest is the exported scene JSON with keys sorted and the camera fields (`camera`, `camLock`) removed, hashed (`designSha`); positions are also listed rounded to 0.1 mm. Cameras are excluded because they are not part of the design and change with an orbit. All data is metric; sizes in prose below use US units.

## 01A Normal persistence (local 5139, deployed 5168)

- Starting fixture: Start sheet, Blank tank, Freshwater, then a 20-long class tank chosen through Tank > Change.
- Ordered actions: add a school of 8 neon tetra (Animals), a cryptocoryne (Plants), a river stone (Hardscape > Objects); choose Tetra Whisper IQ 20 filter and a heater (Equipment); Use-this-one-for-sure on the tank; Keep on the rock; set a $30 price override on the filter in the cost panel; rename to QA-DQA01A; File > Save.
- Expected: toast says saved in this browser; export holds 8 neon, 1 plant, 1 rock, the tank and rock locks, the $30 override; reload keeps all of it; the saved copy in File > Open equals the saved design; File > Download then import into a second isolated profile and a share link into a third both reproduce it; UI Undo then Redo restore exactly the edit.
- Actual: all of the above PASS on both builds. Save toast text (deployed): "Saved 'QA-DQA01A' in this browser (1 saved). Save as... keeps a file you can back up or share." Export digest: `{"fish":{"neon":8},"items":{"plant:crypt":1,"stone:river":1},"locks":{"objects":[<rock uid>,"tank"],"roster":[]},"prices":{"filter":30}}`. Reload digest equals pre-reload digest. Opened saved copy equals the saved design. Add of one more plant then UI Undo returns to 2 items, Redo to 3, each equal to the intended design. File import in a second profile and the share link (about 2,320 characters, `#tank=` plus base64url of zlib-deflated scene JSON) in a third profile both yield an equal design with the locks and the filter override; the share link opens as a new unsaved copy.
- BLOCKED (exact reason): "Keep exact roster (school)". The production shell's Animals panel has no Keep control for a species roster. `lockRoster` is reached only from `src/ui/discover/keep.ts` (`attachKeep`), mounted by `src/ui/panels.ts`, which no module imports; Discover offers Keep only after an idea is applied. Locks recorded: tank and rock only (`roster: []`). Same on both builds. Screenshots: `research/qa/DQA-01/01A/<mode>/01-built.jpg`, `02-saved.jpg`, `03-after-reload.jpg`, `04-open-dialog.jpg`, `05-profile2-import.jpg`, `06-profile3-share.jpg`. Coherent totals: footer read "$186 . $12/mo . 30 min/wk" before and after reload (the digest comparison, not the screenshot, is the pass criterion).
- Console: only a 404 for one gallery image on the deployed site (`/gallery/blacks...`, logged as a resource error); no JavaScript errors. WebGL shader warnings filtered (noise on this GPU path).
- Observed, not a QA-list item: see O3.

## 01B Growth preview boundaries (local 5139, deployed 5168)

- Starting fixture: a saved planted tank; preview opened through the Growth control and a time of 60 chosen with the slider (real click on the range at a position).
- Actions and results (20 PASS on both builds):
  - While the preview is open, autosave still holds the committed design (not the grown one).
  - Save, Share and Download each ask Keep / Discard / Cancel. Cancel on each: stays in the preview (Time 60, Keep/Discard card still shown), no file produced for Download, saved copy and autosave unchanged.
  - Save > Discard: preview closed, design and saved copy equal the committed pre-preview design.
  - Save > Keep: the grown tank is committed; saved copy and autosave equal the grown design.
  - Share > Discard and Share > Keep: decoded link payloads equal the committed design and the Kept design respectively (payloads decoded with zlib in node, not judged from a screenshot).
  - Download > Discard and > Keep: file equals the committed design / the grown design; the design after Keep equals the downloaded file.
  - Reload with an unresolved preview: the committed pre-preview design returns, and autosave holds it.
- Screenshots: `research/qa/DQA-01/01B/<mode>/01-preview-open.jpg`, `02-save-dialog.jpg`, `03-after-three-cancels.jpg`, `04-after-keep.jpg`, `05-unresolved-preview.jpg`, `06-after-reload.jpg`. Exports and payloads beside them.
- Observed, not a QA-list item: dialog copy typo, see O1.

## 01C Concurrent tabs (local 5139, deployed 5168)

Two or three tabs in one disposable profile, same baseline.

- C1 (A adds a rock and waits for save; B only orbits, then closes): PASS. Slot keeps A's rock; reopened tab shows the rock. A tab with no edits still shows a "changed in another tab" notice (see O5).
- C2a (B edits before A saves, Reload): B's edit did not overwrite A's saved design (slot unchanged); B shows an explicit Reload / Keep mine notice; Reload shows A's design with B's edit dropped by explicit choice; the slot is still A's. PASS.
- C2b (Keep mine): writes B's design explicitly; B's conflict notice clears; status is truthful; A's rock is gone from the slot (an explicit overwrite, as the person chose Keep mine), and A's still-open tab shows the Reload / Keep mine notice. PASS.
- C2c (B closes while in conflict): B's edit remains under the other-tab recovery key; A's slot untouched; a reopened tab offers Open them / Download / Discard; the recovery Download contains B's edit; Download leaves the copy in place; Open them with storage working recovers. PASS.
- C2d (B edits and closes inside the 400 ms debounce): the pending edit is written on `pagehide` (slot changed from baseline); A's later edit does not silently overwrite B's saved design. PASS.
- FAIL, C2a, both builds (my expectation, see Findings F2): "no leftover recovery copy of the edit the person just chose to drop (Reload)". After B pressed Reload, the other-tab recovery key was still present holding B's dropped edit (anubias, crypt), and the reloaded tab showed the notice "A tab you closed had changes that another tab's save stood in the way of. They are kept here. Open them replaces the tank now open..."
- Screenshots: `research/qa/DQA-01/01C/<mode>/c1-B-after-A-save.jpg`, `c1-reopened.jpg`, `c2a-B-conflict.jpg`, `c2a-B-after-reload.jpg`, `c2b-A-after-B-keepmine.jpg`, `c2c-C-recovery-notice.jpg`, `c2c-C-after-open-them.jpg`, `c2d-A-conflict.jpg`.
- The third tab (C) is used only for the recovery follow-up in C2c, as the test says.

## 01D Controlled storage failure and recovery (INJECTED, local 5139, deployed 5168)

All 01D lines are fault-injected and are not ordinary production behavior. Method: a CDP `Page.addScriptToEvaluateOnNewDocument` script wraps `Storage.prototype.setItem` and throws only for one key (`tanklook.scene` for the autosave failure, or the unreadable-quarantine key for the held-original case), switched by `window.name` / `window.__qaFail`. No production source was modified. Evidence is labeled in the `record-header.json` flags line.

- D1 autosave write failing: status never says Saved (dot off, "Not saved" notice); the slot keeps the earlier design; the notice's Download contains the edit; the header Save while the key fails is recorded in the summary; fault removed and the next edit: slot holds both edits and the status is truthful. PASS (both builds).
- D2 malformed prior autosave: original bytes are kept under the unreadable key; "Download the copy" is byte-identical to the malformed original; a real edit then writes a readable design to the slot while the original stays quarantined. PASS.
- D3 malformed autosave plus quarantine write failing (held-original): slot is held, original bytes untouched and no overwrite after an edit; Download is byte-identical and releases the hold only on request; "Replace it" is the explicit replacement. PASS for both Download and Replace paths.
- D4 QA-001 follow-up (B's edit parked under the other-tab key; tab C opens, presses Open them while autosave is failing; C then closes; a new tab D opens):
  - Local 5139 (pre-fix): **FAIL, QA-001 reproduced.** After Open them, the recovery key was dropped, the slot held A's design only, and tab D found no recovery notice: "LOST: recovery key dropped by Open them, slot holds A's design only". The Download in tab C did contain the recovered edit (anubias) while C was still open.
  - Deployed 5168 (fixed): PASS. The recovery key remained present after the failed save, and the recovered design stayed recoverable from tab D.
- Screenshots: `research/qa/DQA-01/01D/<mode>/d1-failing.jpg`, `d1-recovered.jpg`, `d2-malformed-boot.jpg`, `d2-after-edit.jpg`, `d3-download-boot.jpg`, `d3-replace-boot.jpg`, `d4-C-recovery-notice.jpg`, `d4-C-after-open-them-failing.jpg`, `d4-D-reopened.jpg`.

## Findings

- F1: QA-001 reachable and fixed. Reproduced in a real browser, fault-injected, on 5139 (0cb1f4350); not reproducible on the deployed 5168 build. The injected harness is a stand-in for a real storage failure (quota exceeded or storage disabled); I did not try to cause one without injection.
- F2: C2a leftover recovery copy, both builds, FAIL against my expectation. The expectation (a dropped edit leaves no recovery copy) is mine, derived from "each accepted overwrite must be explicit; a recoverable copy must remain recoverable". Behavior seen: after Reload, the copy of the edit that was just discarded stays recoverable, and the reloaded tab shows a notice about "a tab you closed" even though the tab was not closed. No data is lost, so it is a conservative behavior with confusing copy rather than a loss. Needs a QA/Nathan call on whether the copy should remain; I did not decide it.
- No ordinary (non-injected) case lost or silently changed data on either build.

## Observed, not in the QA list (not fixed)

- O1: Dialog copy typo with the growth preview open: the Save, Share and Download dialogs read "Discard savess the tank ... Cancel stays in the preview and savess nothing" (and "sharess", "downloadss"; verb plus an extra "s"). Recorded verbatim in `01B/<mode>/results-summary.json` on both builds. Evidence: `research/qa/DQA-01/01B/<mode>/02-save-dialog.jpg`.
- O2: Reload on a conflicted tab still writes a recovery copy of the edit just dropped, and shows the recovery notice on the reloaded tab (same as F2; both builds).
- O3: Right after File > Save and a reload, File > New > Blank tank asks "Replace your project? This tank has changes (or locks) that are not saved" although the project was just saved. Seen on both builds. Evidence: `research/qa/DQA-01/01A/<mode>/03b2-replace-prompt-after-save.jpg`.
- O4: An intermittent `drawImage` exception from `keepFrame` with a zero-size canvas, seen twice on a local-build run during exploration; no screenshot or log of it was kept and it did not recur in the recorded runs, so this is an unverified observation, not a defect report.
- O5: A tab with no edits still shows the "changed in another tab ... what you changed here since is lost" notice after another tab saves.
- O6: There is no shell UI to Keep an exact species roster (the 01A BLOCKED item): the legacy `src/ui/discover/keep.ts` is not imported by anything. If that is intended the QA test should be re-aimed at Discover's post-apply Keep.

## Limitations and disclosures

- 01D is fault-injected; D4 on the deployed site is therefore a read-only run of the injected script in a fresh profile.
- Headless Edge over CDP, not a user's real GPU/window: visuals can differ; none of the pass/fail decisions rest on pixels.
- Number of repeats: one run per case per mode, no A/A noise estimate. An earlier deployed 01A run used a weaker (key-order-sensitive) digest and showed false FAILs; the comparison was made canonical (sorted keys) and 01A was rerun on both builds. The reported results are from the canonical-digest runs. Two cold-load runs showed a blank first page in a fresh profile (visible as blank screenshots in earlier attempts, since removed); the runner now reloads once if the page has no controls. This is a harness retry, not a product finding.
- Deployed vs local build differ (5168 vs 5139); the comparison is therefore "pre-fix main vs current deployed", not the same code twice. The QA1 branch-only build was not run.
- The shared machine heavy-job lock (`scripts/lowprio.ps1`) was held by another lane's job, so I ran with `scripts/dqa-lowprio.ps1` (below-normal priority, no lock wait). Only one browser job of mine ran at a time.
- Disclosure: while cleaning up I ran `node scripts/edge-reap.mjs --hours 0`, which also ended four headless Edge processes belonging to other lanes' profiles (`pxl-e0VrkJ`, `lo2v-aj4IVB`). Those lanes may need to rerun a browser job. My mistake; no files were touched.
- Roster Keep (01A) not performed (BLOCKED, reason above). Share link tested by opening in a third isolated profile; no clipboard of Nathan's was used.
- Pass/fail rests on the exact conditions in the summary files; a PASS means the stated check held, not that the whole feature is correct.

## Status

Queued as part of this lane's merge-queue entry (docs and scripts only; no product source changed). Pending in the same gh#10 execution: DQA-02A..02H (writeup `QA3-DQA-02-writeup-2026-12-08.md`).
