# QA4 / QA-003: concurrent named saves drop a tank from the saved-tanks index (R340), 2026-12-08

Phase 1 (investigation only; no fix). Source: origin/main at b61772a20 (build 5209). Request row R340. gh#10 comment 7518315271.

## Asked vs done
- Asked: failing-but-green component test, writer trace, bounded browser reachability (DQA-03A), one bounded fix proposal. Done: all four. No fix implemented.

## 1. Component test (injected storage; a model, not browser evidence)
`test/libraryRace.test.ts`: sequential control passes; QA's interleaving recipe (B saved inside A's payload `setItem`) is `it.fails`, so main stays green. Both payload keys exist, `listLib` returns only A. Run: `npx vitest run test/libraryRace.test.ts test/library.test.ts` -> 4 passed, 1 expected fail. Flip `it.fails` to `it` with the fix.

## 2. Writer trace
Keys: `tanklook.library` (index, `LIB_KEY`), `tanklook.lib.<id>` (payload), `tanklook.libCurrent` (current id, per tab-agnostic, shared).
- Only two writers of the index and payloads exist, both in `src/scene/library.ts`:
  - `saveToLib` (used by save, Save as new name, replace, `addOpenedToLibrary` for opened files): read index once, write payload, write index from the stale list. Rollback on any write error restores the captured previous payload and the captured previous INDEX TEXT (so a rollback after a concurrent tab's save would also erase that tab's work).
  - `deleteFromLib` (via `deleteSaved`): removes the PAYLOAD key AND rewrites the index without the id. So delete removes both; a payload-backed orphan therefore is never a deliberately deleted tank (except if a stale save rewrites the payload after a delete in another tab; see residual).
- No rename, duplicate, or migration writer touches the index (grep of `LIB_KEY`/`tanklook.library`/`tanklook.lib.` over src and scripts: only library.ts, `src/ui/logic/files.ts` reads payloads, `imageSweep.ts` reads all `tanklook.lib.*` keys incl. unindexed ones).
- `storage` event listener: only `src/shell/autosave.ts`, filtered to the autosave key. Nothing listens for library changes; Open/Saved re-reads the index on render only.
- `saveHere` also computes its "(N saved)" count and the replace/duplicate-name decision (`planSave`, `saveHere`) from its own `listLib` read, so those are equally stale.

## 3. Browser reachability (DQA-03A): REPRODUCED (4 of 4 rounds)
Edge 158.0.4370.61 headless, one fresh profile, two tabs, production build via `npx vite preview` (http://localhost:4793/). Per round: each tab renamed its tank (QA-A<n>, QA-B<n>), then each tab's page-timer clicked the real Save button at one shared wall-clock instant (actual start spread 8-12 ms). Run through `scripts/lowprio.ps1`; bounded to 4 rounds.
- Every round: both tabs showed a success message ("Saved “QA-B1” in this browser (1 saved)" in BOTH tabs), both payload keys existed, the index held only A's entry. Final: 8 payloads, 4 index entries (all A); after reload the list still showed only QA-A1..A4. B's four tanks are invisible in Open/Saved though their payloads remain.
- Not established: the exact storage call order inside the browser (not instrumented); that ordinary human timing hits it as often (rounds used scripted simultaneous clicks, a few ms apart; a real user saving in two tabs within about that window is rare). The windows is larger than the sync `saveToLib` body, so something between each tab's read and write (e.g. the Save flow) is also in the window; not traced. Cross-process interleaving appears reachable since the bug showed 4/4 even with two tabs of one profile.
- The paused-harness variant was not needed.
Raw data: `research/chatgpt/data/QA4-QA-003/qa4-browser-race-before-fix.json`, script `qa4-race.mjs` (same folder). NOT saved: screenshots, profile.

## 4. Proposed bounded mechanism (no new format, no database)
In `saveToLib` only, using existing primitives:
1. Write the payload first (as now).
2. Immediately before writing the index, RE-READ the index (`listLib`, fresh) and build `[e, ...fresh.filter(id != e.id)]`; write it.
3. Verify-after-write: re-read the index; if `e.id` is missing (another tab overwrote between our re-read and write), merge again and rewrite, up to 3 attempts; then throw the existing readable error. An index-write failure never returns success.
4. Rollback changes: restore only OUR payload key (prev text, or remove if there was none) and remove/restore only OUR entry in a FRESH index read, never write back the captured `prevIndex` text. No unrelated entry or payload is touched.
5. `saveHere` / `planSave` keep their current flow (confirmation policy unchanged); the "(N saved)" count is taken from the final index length so it is not stale.
6. Optional, same file: `listLib` reconciles payload-backed orphans (keys `tanklook.lib.*` absent from the index, parsed with `parseScene`, entry synthesized from name/tank count, empty thumb). Safe against resurrection because `deleteFromLib` removes the payload with the entry. Recommended only as a one-time repair of already-orphaned saves (e.g. the 4 B tanks above); costs parsing every orphan payload and loses thumbnails and original save time, so it is a judgment call for Nathan/ChatGPT.
Acceptance mapping: both saves stay listed (2-3); duplicate-name/replace confirmation unchanged (5); failure never reports success (3); rollback touches only own keys (4); reload/open/export use the payload and index as before; a delete in another tab is not resurrected because step 2 re-reads the index that delete already wrote (a delete landing between our payload write and index write cannot be re-added: our entry is for a different id).
Residual race: localStorage has no compare-and-swap, so a tab's index write can still land between another tab's re-read and write; verify-after-write narrows this to a few-attempt retry and makes a loss detectable, but cannot close it absolutely. Also a delete of id X racing a save of the SAME id X can resurrect X's payload. Closing it fully needs a lock (Web Locks API `navigator.locks.request`, existing browser primitive, a small addition) around steps 2-3; worth deciding.

## Open questions for ChatGPT / Nathan
- Is retry-merge-verify (with Web Locks as an optional wrapper) acceptable, or is the orphan reconciliation (step 6) wanted as the main fix?
- Should a one-time repair of already-orphaned payloads ship?

## Housekeeping
Queue entry: see commit. Status: queued after this commit (tests only + docs; no source change). node_modules and the browser profile removed.

---
## Phase 2: fix implemented (C37 confirmed scope), same day
Changed `src/scene/library.ts` only (plus `test/libraryRace.test.ts`):
- `saveToLib`: payload write, then `mergeIntoIndex` re-reads the stored index, puts our entry first, writes, reads back and verifies our entry (same id and saved time) is there; up to 3 merge attempts, else the existing readable "storage is full" error (never success). Rollback restores only our payload key (previous text or removal) and, in a FRESH index read, only our own entry (previous entry back if we were replacing); it no longer writes back a captured old index text.
- `deleteFromLib` now rewrites the index from the raw stored index (not the repaired list), still removes payload then entry.
- `listLib`: orphan repair. Any `tanklook.lib.<id>` payload with no index entry that parses as a scene gets an entry (scene's own name, else "Recovered tank"; saved = time found, since scenes carry no saved time; no thumbnail; tank count). The index is written once; second listing writes nothing (idempotent); unparsable payloads are skipped, remembered per session, never touched or deleted; nothing is ever deleted. Storage objects without key enumeration are skipped. Deleted tanks have no payload so are not resurrected.
- `saveHere` / `planSave` and the replace confirmation untouched.
- Web Locks NOT added: `saveToLib` and all callers (`saveHere`, `addOpenedToLibrary`, the Save UI) are synchronous and `navigator.locks.request` is async; adding it would change the Save flow and timing. Proposal (not done): make the save path async and wrap the read-merge-write-verify in `navigator.locks.request('tanklook.library', ...)`.

### Tests (`npx vitest run test/libraryRace.test.ts test/library.test.ts test/p7-files.test.ts test/s2-files.test.ts test/stateLib.test.ts`: 55 passed; `npm run build` green)
`it.fails` flipped to `it`. Added: sequential control; interleaved B-inside-A (QA recipe); clobbered first index write is merged again and B recovered by repair; an index that never keeps our entry throws, no false success, other tab's tank and payload kept; index-write failure after B landed: rollback restores A's old payload, keeps B's payload and entry; delete in another tab mid-save not resurrected; deleted tank not brought back by repair; orphan repair idempotent and corrupt payload skipped and kept; duplicate-name replace plan unchanged.

### Browser retest (same harness, same Edge 158, 4 rounds, via lowprio.ps1)
Raw: `research/chatgpt/data/QA4-QA-003/qa4-browser-race-after-fix.json` (before: `...-before-fix.json`).
- Before: 4/4 rounds a tank missing from the index; after reload 4 of 8 tanks listed (B tanks lost from view).
- After: the raw stored index right after each round STILL lacked the second tab's tank in all 4 rounds (the browser race is not closed by re-read + verify: with real cross-process timing, both tabs' re-read/write/read-back can interleave so the verify passes before the other tab overwrites). The orphan repair, run on the next listing, recovers them: after reload the list shows all 8 (QA-A1..A4, QA-B1..B4); 0 of 8 lost from the user's view, payloads intact. Intermediate rounds showed earlier B tanks reappearing (repaired by the app's own listings).
- So: user-visible loss 4/8 -> 0/8; the index race itself still happens, and the repair is what makes it harmless. Honest verdict: lost-discoverability fixed by repair; the race is narrowed, not closed.

### Residual races and what was NOT validated
- No compare-and-swap in localStorage: a competing write can still land after our verify; the repair covers it only for payload-backed tanks (a failed rollback or an unparsable payload is not recoverable). A tab saving id X concurrently with another tab deleting X can resurrect X (payload rewritten after delete).
- Recovered entries have no thumbnail and a "found" time, so they sort as newest and the original save time is lost.
- Not validated: more than 4 rounds, human timing, other browsers (Chrome/Firefox/Safari), real quota-full in a browser, the Open dialog visually listing recovered tanks (checked via storage after reload, not a screenshot), the "(N saved)" count in the success message (still computed from `saveHere`'s own pre-save list; it showed "1 saved" in both tabs in the before run and was not changed).
- Retest steps for ChatGPT's QA lane: two tabs, one fresh profile, distinct names, Save near-simultaneously a few times; reload; Open > Saved must list every name; storage keys `tanklook.lib.*` count equals list length; delete one tank in tab 1, reload tab 2, confirm it stays gone (payload key absent); a tab with a hand-corrupted `tanklook.lib.x` value must still open, and the value must remain.
- Open question: ship Web Locks (async save path)? Optional "(N saved)" count from the final index.
