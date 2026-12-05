# Lane SG1: save safety (R303, BACKLOG Tier 1: B-1, B-2, B-3, B-4, B-7, B-9)

You are lane **SG1** for Glass Box / YourArium. You report to **Coordinator 34** (local_1245e300-8b30-47b6-8e05-364935689187), ONCE, when your entry is queued or you are blocked.

**Authorization:** Nathan approved Tier 1 of `research/sprint-2026-12-04/BACKLOG.md` as an objective on 2026-12-05 ("Approve Tier 1"). Implementation, tests, debugging and bounded corrections inside this scope need no further approval. B-5 (growth preview semantics) is NOT yours: it waits on an owner decision.

**Read first:**
- `CLAUDE.md`
- BACKLOG Tier 1 rows B-1 to B-4, B-7 and B-9
- `research/sprint-2026-12-04/L7-correctness.md` sections D1-D4, D8, D10 and their test sketches
- `research/sprint-2026-12-04/challenge/B-persistence-ux.md` claims 1-3
- ChatGPT's two reviews: PR #3 comments 7423703350 and 7444356570, fetched with `curl -s https://api.github.com/repos/nathangoughreed-star/tanklook/issues/comments/<id>`

**You own:** `src/scene/store.ts` (storage access, `saveLocal`/`loadLocal`/`loadLocalChecked`, `restore()`, constructor), `src/shell/boot.tsx`, `src/main.ts`, `src/shell/logic/files.ts`, the saved-dot code in `src/shell/App.tsx`, and new tests under `test/`. Do not touch `src/scene/validate.ts` or the landing/`hasWork` guard: lane SG2 owns those.

## Work, in this order. Each item lands with a failing test written first.
1. **B-1 Guarded storage getter.** Read `localStorage` through a guard everywhere in `store.ts`; add a `.catch` in `main.ts` that shows a plain message.
   - *Accept:* with the getter throwing, `bootShell()` resolves and `document.body.dataset.ui2 === 'ready'`.
2. **B-2 Quarantine unreadable saves, show resume warnings.**
   - On a parse error, copy the raw text to `tanklook.scene.unreadable` before any write, and offer a Download.
   - `loadLocalChecked` returns its warnings, and boot shows them.
   - *Accept:*
     - After an error boot and 10 edits, the quarantine copy is byte-identical to the original.
     - **(ChatGPT round 2) Quota case:** the quarantine write fails but overwriting the original slot would succeed. The original bytes must survive in the original slot until recovery is confirmed (downloaded or restored) or the user explicitly replaces them; no autosave may overwrite them meanwhile.
     - A dropped animal on resume shows one warning.
     - Every house example resumes with zero warnings (`test/examples.test.ts` already pins this).
3. **B-3 Honest save status.**
   - `saveLocal` returns a boolean. `ui2:saved` fires only on true. On false, the dot reads "Not saved: storage is full" and offers Download.
   - A boot sweep removes `tanklook.img.*` keys that no autosave or saved tank references.
   - *Accept:*
     - With `setItem` throwing (forced quota), the header never shows the saved state.
     - The sweep keeps every image referenced by the autosave or by any of 3 saved tanks.
4. **B-4 Stale-tab protection.**
   - The autosave skips its write when `designKey` is unchanged since the load or the last write.
   - A `storage` listener pauses autosave and offers Reload / Keep mine.
   - The remembered camera must survive: it is part of the recorded return-visit spec (`HANDOFF-archive.md:624`).
   - Choose between a per-tank camera key and writing camera-only changes on `pagehide` after checking the other tab's write. **A per-tab key counts only if reopening the tank actually restores the framing (ChatGPT).**
   - *Accept:*
     - **(ChatGPT round 2)** Two *editing* tabs, including a pending debounce write and a `pagehide` write that happen before the `storage` event is handled: neither tab's committed edits are lost silently, and the user is offered Reload / Keep mine. The unchanged-design test alone is not enough.
     - A tab that only orbits never overwrites the other tab's design.
     - Reopening restores the last camera angle.
5. **B-7** Compare view: after undo, `restore()` never leaves the panel editing the hidden tank (L7 D8 sketch).
6. **B-9** Four small traps from L7 D10: glass units on construct and restore, `ask()` queued instead of replaced, ids above 2^31 rejected, generated ids checked against `seen`.

**The regression set must go through the real shell (boot -> store -> autosave), not only pure functions:** the forced quota failure, the quarantine-quota case and the two-tab conflict above. Use jsdom-level tests that run the boot path (look at `test/` for existing shell tests).

## Rules
- Work in your own worktree on your own branch.
- Run only the targeted test files you touch, plus `test/examples.test.ts`, `test/iv1.test.ts`, `test/growtime.test.ts` and `test/dx5.test.ts` as the undo net. **No full local vitest:** the merge train runs the full suite.
- No browser campaigns. One manual check is wanted for B-1: load the app in the built-in browser with site data blocked, if you can do it without changing browser security settings; otherwise say it was not done.
- Commit as you go. When done, `bash scripts/queue.sh` (code rides the merge train). Say "queued" and end your turn. If the entry fails, fix it on the same branch and re-queue.
- Report ONCE to Coordinator 34 by SendMessage:
  - your branch and sha;
  - the queue entry;
  - which acceptance tests pass, and how each was run;
  - what was NOT verified;
  - any design choice you made (above all the B-4 camera storage) with its reason.
- Use US units. Never push to main directly. Do not message Nathan with routine questions; decide with evidence.
