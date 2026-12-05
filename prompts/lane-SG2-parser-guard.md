# Lane SG2: parser round-trip and the replace guard (R303, BACKLOG Tier 1: B-6, B-8)

You are lane **SG2** for Glass Box / YourArium. You report to **Coordinator 34** (local_1245e300-8b30-47b6-8e05-364935689187), ONCE, when your entry is queued or you are blocked.

**Authorization:** Nathan approved Tier 1 of `research/sprint-2026-12-04/BACKLOG.md` as an objective on 2026-12-05 ("Approve Tier 1"). Implementation, tests, debugging and bounded corrections inside this scope need no further approval.

**Read first:**
- `CLAUDE.md`
- BACKLOG rows B-6 and B-8
- `research/sprint-2026-12-04/L7-correctness.md` sections D7 and D9, with their test sketches

**You own:**
- `src/scene/validate.ts` (the parser) and `src/scene/types.ts` (read only, for the field list)
- the landing / `hasWork` guard code (`landing.untouched` and `hasWork`; find them with grep, likely under `src/shell/logic/`)
- new tests under `test/`

Do NOT touch `src/scene/store.ts` storage/restore/constructor code, `src/shell/boot.tsx`, `src/main.ts` or the saved dot: lane SG1 owns those. If B-8 truly needs a store change, keep it to a one-line export and say so in your report.

## Work
1. **B-6 Parser reads every written field.**
   - Add `stemsMax`, `densMax` and `bundled` to the parser, with clamps.
   - Add a generic all-fields round-trip test that fails when a field is added to `types.ts` without a parser line.
   - *Accept:*
     - The D7 sketch passes, and the generic test catches a deliberately removed parser line (try it, then restore the line).
     - A deal scene's set-up cost is identical before and after `parseScene`. Report the size of the `bundled` jump this fixes.
2. **B-8 Close both holes in the "no silent wipes" guard.**
   - Clear `landing.untouched` on any `load` with `loadedBy === 'history'`.
   - Define `hasWork` as "the design differs from a fresh scene of the same water type", using `designKey` minus the name.
   - *Accept:*
     - Both D9 sketches pass.
     - A first visit still replaces the untouched landing tank without asking (keep or add a test for it).
     - EV1's rule is unchanged: a default box with one fish and no scape is still "near empty" for the Start sheet. That is `nearEmpty`, a different predicate; do not change it.

## Rules
- Work in your own worktree on your own branch.
- Run only the targeted test files you touch, plus `test/share.test.ts` and `test/examples.test.ts`. **No full local vitest.**
- Commit as you go, then `bash scripts/queue.sh`. Say "queued" and end your turn. If the entry fails, fix it and re-queue.
- Report ONCE to Coordinator 34 by SendMessage:
  - your branch and sha;
  - the queue entry;
  - which acceptance tests pass, and how each was run;
  - what was NOT verified.
- Use US units. Never push to main directly. No routine questions to Nathan.
