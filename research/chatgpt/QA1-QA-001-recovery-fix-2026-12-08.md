# QA1: QA-001 recovered-tab copy fix (2026-12-08)

QA ID: QA-001 (GitHub issue #10, comment 7505382685). Request: R335 (a correction inside R303 / B-4 saved-work protection). Assigned lane: QA1.
Status: queued as `ready/qa1-recovery-fix-d13268c06` (merged / live not yet known when written; see `node scripts/request-status.mjs`).
Implementation commit: `16c7da2452e97890bb89287dc2ef94e1398d150d` (based on origin/main `0cb1f4350`).

## What was asked vs done
Asked: validate QA-001 with a failing regression test, then fix so a known recoverable design stays recoverable until it is durably saved or explicitly discarded.
Done: validated (the finding is real) and fixed in `src/shell/autosave.ts`; regression block "QA-001 recovery copy outlives failed saves" added to `test/saveSafety.test.ts`.

## Finding validated
On origin/main `0cb1f4350` (autosave.ts unchanged by the fix), 9 of the 9 new tests fail. The core scenario (A/B conflict, A closes, tab C boots, STORAGE_KEY writes refused, Open them, flush, pagehide) ends with the recovery copy gone while the slot still holds B: the recovered design was lost, exactly as QA-001 says. Cause: "Open them" ran `store.replace(...); drop(OTHER_TAB_KEY); say(null)` before any write; the autosave write failure only shows "Not saved", it does not restore the copy. `keepMine()` had the same shape (it dropped OTHER_TAB_KEY before its write was known to succeed, and it dropped whatever copy was there, including another tab's).

## The fix (small, autosave.ts only)
- Open them now records what it consumed (`consumed = { text, key }`: the copy's exact bytes and the content key of the design it became), no longer deletes it, and calls `flush()` at once so the recovered design is written without waiting out the debounce.
- The copy is removed (`dropIf`) only when (a) a design write succeeds whose content key equals the recovered design's key, or the store content equals what is already stored and the slot is unchanged, and (b) OTHER_TAB_KEY still holds exactly the consumed bytes. A newer copy from another tab has different bytes and is never deleted.
- Unrelated successes do not clear it: camera-only saves, a design write of different content (for example after Undo of the recovery), and an unchanged-content "saved" with a different key all leave the copy.
- `keepMine()` no longer deletes first. The tab remembers the text it wrote itself under OTHER_TAB_KEY at pagehide (`spill`); that copy is dropped only after a design write succeeds, and never a copy this tab did not write. `reloadTheirs()` drops only its own spill (same byte check).
- Discard drops the copy only if it still holds the bytes that notice showed.
- No flag, default, or storage-key change; no new policy.

## Tests (all in `test/saveSafety.test.ts`, real Store, existing FakeStorage)
New block `QA-001 recovery copy outlives failed saves` (9 tests):
1. Failure before the debounce: flush + pagehide leave recovery bytes equal to A and the slot equal to B; "Not saved" (full) shown; a reload offers A and opens as A.
2. Failure during the debounce (storage starts refusing right after Open them): the design is either in the slot or still kept as A, never neither. The fixed code writes at once on Open them, so the "in the slot" branch is the one taken; on main this test fails (copy gone, slot still B).
3. Pagehide alone with a failing slot keeps the copy.
4. Failed write, then storage recovers: the next save writes the recovered design and only then is the copy dropped (acceptance 2).
5. Unrelated success (Undo to the earlier tank, camera-only save) does not clear it.
6. Explicit Discard still removes the copy; Download after a failed open contains the recovered edits (acceptance 3, 5).
7. No stale-tab overwrite: another tab writes the slot after a failed open; this tab pauses, the slot stays theirs, A stays kept (acceptance 4).
8. A newer copy from a third tab is not deleted by this tab's later successful save or by Discard of the older notice (acceptance 6).
9. Keep mine: own kept copy dropped only after its write succeeds; a foreign copy is never touched.
The pre-existing test "a pagehide write that runs before the storage event is also held back" still holds (copy gone with healthy storage) and now also asserts the slot holds A.

Commands run:
- `npx vitest run test/saveSafety.test.ts -t "QA-001"` on unfixed autosave.ts: 9 failed. With the fix: all pass.
- `npx vitest run test/saveSafety.test.ts test/sg3-preview.test.ts test/sl2.test.ts test/s2-files.test.ts test/ps1.test.ts`: 73 passed, 1 failed (`ps1.test.ts` "Keep / Lock never write the working design", an 11.9 s timeout under load); re-run alone, `ps1.test.ts` 5 of 5 passed. Existing quarantine, camera-only, preview persistence, normal save and undo cases in these files pass.
- `npm run build`: exit 0 (size budget 1279 KB of 1350 KB).

## NOT validated
- No browser run. QA3 runs DQA-01D in a real browser against this fix.
- No real quota-exceeded behavior in a real browser (the tests use FakeStorage throwing QuotaExceededError).
- The full vitest suite was not run (house rule); the merge queue runs it.

## Remaining limitations
- OTHER_TAB_KEY is a single slot. A tab that goes stale and closes writes its own version under it (existing B-4 behavior), which replaces a different, still-unopened recovery copy there. In the consumed-then-stale case the replacement descends from the recovered design, but a foreign unopened copy can still be overwritten. Fixing that needs more than one recovery slot (a larger change); not done.
- Conservative clearing: the copy is cleared only when the recovered design itself is written. Because Open them now writes at once, this is the normal path; if the person edits before a failed write finally succeeds, the older copy can linger until they discard it (safe, slightly noisy).
- Edits made after Open them and before a later failure are not copied aside beyond what the existing pagehide logic does; the retained copy is the original A (byte for byte), as the finding required.

## Retest instructions for the independent QA lane
In an isolated profile with fault injection available (so a `Storage.prototype.setItem` override can be switched on and off):
1. Open tab A and tab B on the same tank. Edit in A (name it A), then edit and let B save (name it B) so A pauses with "changed in another tab".
2. Close tab A. Check `localStorage` key for the other-tab copy exists and parses as A (note its exact text).
3. Open tab C. The notice "A tab you closed had changes..." appears.
4. In the console of C, inject a failure: wrap `Storage.prototype.setItem` so it throws `QuotaExceededError` for the autosave key (the tanklook autosave slot) only.
5. Click Open them. Expect the tank shows A and the dot says "Not saved".
6. Wait over a second, then close tab C.
7. Reopen the app in a fresh tab (injection off). Expected: the other-tab copy is still present with the exact text noted in step 2, the main slot still holds B, and the recovery notice is offered again; Open them shows A. Before the fix, the copy was gone and no notice appeared.
8. Two variants, tested separately (corrected 2026-12-08 by C37 after gh#10 review comment 7518284903; the old text wrongly said an edit removes the copy):
   - 8a, unchanged retry: repeat steps 1-5, turn the injection off and trigger a flush with no edit (close the tab, or wait for the next autosave). Expected: the dot returns to Saved, main holds A, and the other-tab copy is removed (the saved content equals the consumed key).
   - 8b, edited retry: repeat steps 1-5, turn the injection off and make any edit in C. Expected: the dot returns to Saved and main holds the recovered design plus the edit; the other-tab copy (original A) is removed after the retry and a fresh tab shows no recovery notice. No data is lost, because main already holds A plus the edit. 8b passes when the edit is persisted in main. (Corrected 2026-12-18, R347: this step first said the copy STAYS; DQA-03B/QA14 reproduced 3 of 3 on live that it is removed with no data lost, and the coordinator decided 12-15 that the code is right and only this document changes.)
9. Variant: with the injection on, click Download before closing; the file contains design A.
