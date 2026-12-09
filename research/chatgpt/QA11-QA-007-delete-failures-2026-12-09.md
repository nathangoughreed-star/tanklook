# QA11 / QA-007: saved-tank deletion hid storage failures (R345, gh#10 comment 7536020911), 2026-12-09

Lane QA11, continues QA4's library work (R340). Fix implemented (C37 brief confirmed scope). Commit: see the queue entry / `git log` for this file.

## Asked vs done
Asked: component tests (QA's case, index-write-after-payload case, healthy control), bounded browser investigation, fix to QA's acceptance. Done: all three. No new data format, no async redesign.

## Cause (confirmed)
`deleteFromLib` swallowed every storage error and returned nothing; `deleteSaved` returned true and cleared the current-tank marker regardless; `src/shell/files.tsx` ignored the result and closed the confirmation. The legacy list in `src/ui/panels.ts` made the same unchecked call.

## Browser investigation (INJECTED faults; real browsers rarely fail removeItem)
Edge 158.0.4370.61 headless, fresh disposable profile per run, production build served from localhost, saved QA-A then QA-B, opened A (A current), patched `Storage.prototype` in the page, then real clicks File menu > Open > Saved tanks > Delete > Delete for good. Before = origin/main build, after = this fix. Screens: `research/screens/QA11/` (`<variant>-<case>-{1..4}`). Data: `research/qa/QA-007/qa007-<variant>-<case>.json`.

| case | before (main) | after (fix) |
|---|---|---|
| healthy control | A gone from list, payload and index; stays gone after reload. No message. | same, plus toast "Deleted “QA-A” from this browser." |
| injected: removeItem throws for A's payload | list still shows A, NO message, payload A still stored (1,449 B), index still has A, current marker CLEARED (A still saved but no longer "open now"); unchanged after reload | red toast "Could not delete “QA-A”: this browser would not remove it, so it is still saved…"; A still listed and "open now"; current marker kept; B preserved; unchanged after reload |
| injected: index write fails after payload removal | payload gone, index (19,029 B) still lists A, NO message, current cleared; A stays listed after delete and after reload as a broken entry (opening it says it is no longer in this browser) | toast "Deleted “QA-A”, but this browser could not update the saved list…"; A not listed (the list hides entries with no payload); current cleared; the index bytes still contain the stale A entry but it is not offered, also after reload; B preserved |

Orphan repair (QA4 `listLib`): it did not resurrect A in any run. It only re-adds payloads that have no index entry; in these cases the payload is either still indexed (case 1) or gone (case 2). A resurrection would need a delete that removes the index entry but leaves the payload; the order (payload first, index second) cannot produce that, and a failed payload removal changes nothing.

## Fix
- `src/scene/library.ts`: `deleteFromLib` returns `'deleted' | 'failed' | 'partial' | 'missing'`. Payload first, verified by read-back (a throw that still removed the key counts as removed). If the payload remains, nothing else is touched (`failed`). Then the index entry is rewritten from a fresh read, verified, 2 tries; still stuck is `partial`. `listLib` now hides an index entry whose payload is absent (it uses the key enumeration the orphan repair already does), so a partial delete never offers a broken entry. No new format.
- `src/ui/logic/files.ts`: `deleteSaved` returns `{ ok, status, message }`; the current marker is cleared only once the payload is really gone; the failure message is actionable (still saved; close other tabs, or Download).
- `src/shell/files.tsx`, `src/ui/panels.ts`: show the message (red toast/status on failure).
- Tests: `test/libraryDelete.test.ts` (6: healthy control, QA's removeItem case, throw-after-removing, index write after payload removal, missing/no-storage, stale entry hidden); `test/p7-files.test.ts` updated for the new return type.

## Verification
- `npx vitest run test/libraryDelete.test.ts test/libraryRace.test.ts test/library.test.ts test/p7-files.test.ts test/s2-files.test.ts test/stateLib.test.ts`: 61 passed.
- `npm run build`: green (size budget 1288 KB of 1350).
- Browser matrix above: 6 runs (one cold-start flake repeated).

## Not validated / residual
- Another tab deleting or saving at the same instant: localStorage has no compare-and-swap (same residual as QA4's race). The ordering means a failure leaves the tank intact or hidden, never half-listed.
- After a partial delete the stale index entry stays in storage bytes until a later successful rewrite of that id; it is hidden, not removed (no tidy pass added).
- Faults are injected; no claim real browsers commonly fail removeItem. Edge only.

Raw data: `research/qa/QA-007/` (6 JSON, `qa007-browser.mjs`). Not saved: profiles, dist builds.
