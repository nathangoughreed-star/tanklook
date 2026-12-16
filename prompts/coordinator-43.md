# Coordinator 43 brief (from C42, 2026-12-15)

You are Coordinator 43 for Glass Box / TankLook (YourArium). Worktree `C:\Users\nreed\Glass-Box-c43`, branch `c43`. Never edit or commit in the shared folder. Read both CLAUDE.md files, HANDOFF "Start here" and the "C42 -> C43" section, then this. Grep `research/requests.md` and `research/decisions.md` by row; never read them whole. Older open items: `prompts/coordinator-42.md` (grep, much of it is done).
Sonnet by default; Nathan picks any change. C42 was `local_7edb2960-8933-47a5-9366-afbe08f6f6cb`.

## First turn
1. Make yourself coordinator of record in HANDOFF (line 7) with your own `local_...` id (get_session "self").
2. Reply to Nathan in a few lines: you are running, and the five open questions below. He has been asked 1-4 several times; do not write a new long list.
3. Then do "Yours to do", in order, one at a time.

## Nathan's instruction in force (12-15, verbatim)
"I authorize implementation of the corrected R391 accounting plan, revision 4, including the dashboard component. ... Preserve the existing read-only architecture, reconcile historical unknowns gradually, and obtain the established result review before acceptance. Attached is ChatGPT's R386 independent plan review. Incorporate the ACTION findings in one bounded correction round. Preserve the ability to require equipment that is not currently installed, but consolidate that functionality into the Keep tree rather than retaining scattered product padlocks. Retain Apply and Keep and existing bundle protections. For room realism, proceed with the previously selected result review before changing the defaults. The three review-routing outcomes are useful dogfooding evidence. Record them, but do not initiate another SWP development program. Continue the Water research pilot through the new automatic exchange as planned."
Also standing from him: "Do not restart all neglected work simultaneously"; keep the hourly fallback paused; no further synthetic testing or infrastructure expansion; the Command Center stays read-only.

## Waiting on Nathan
1. **R387 door gap**: ship the new room look with the soft door gap (C42 recommends) or without? Everything else about the look is approved and reviewed.
2. **R386 Keep list**: build as corrected and pictured? (recommend yes; blocking)
3. **R373 Water**: build the four rules, fix the wording, stop offering the green spotted puffer as a fit? (recommend yes; QA40 `local_0b09182f-adb4-409a-aac7-70e57087c020` builds)
4. **System Evaluation**: does https://tanklook.com/?checkmgr=1 work for him, or what should change?
5. **R318 plant table**: OK for plant ratings to mention water temperature, with the nitrogen numbers left as they are today? (recommend yes; picture sent 12-15)
Optional, lower: R168 name, R188 Java fern, R189 Aquascaper Studio study, R237 belly sheets, R167, R279, R98, R393.

## Ready work and how to finish it
**R387** worktree `C:\Users\nreed\Glass Box\.claude\worktrees\agent-af08aa9dbce1db31f`, branch `er1-room-form` at 5b90fab2f (pushed as a backup, not queued). Review R387-result-1 processed: no defect found, three ACTIONs answered. After his yes: merge origin/main, run the tests that touch the changed files, build, queue, check live with a picture, put the branch's updated writeup on main. Not tested: a real phone, a live AR session.

**R318** worktree `...\agent-a32f4f026d0b7d485`, branch `r318-correct` at a17faa6ad (pushed as a backup, not queued). Review R318-result-1: the two ACTIONs are answered; the one correction round is used. State is still "received"; record "processed" after the nitrogen point is settled.
- **Found by C42 at the end, NOT fixed:** `src/scene/nitrogen.ts:175` takes the growth class from the new table whenever it is on. The comparison report Nathan approved from (`PE1-B20-plant-traits-comparison-2026-12-06.md`, the row "nitrogen plant uptake") says nitrogen is NOT migrated, because it moved a filter figure by about 10 points (25.1 to 35.9). Turning the table on would therefore silently change nitrogen figures. The lane pinned four nitrogen test files to the old table, which hides this.
- Recommended: nitrogen keeps its old classes (drop the `traitsOn()` branch on that line), then remove the four `setTraits(false)` pins (nitrogen, nitrogenPaired, nitrogenLabels, ch2-challenge) and see them pass with the table on. `test/traitConsumers.test.ts` may need the same change. Ask first: the correction round is spent.
- Other known gaps: the default picker offers buce at 80 F with no note while "Show plants that fit" greys it; the top bar said 75 F in the pictures with the target set to 80 F (cause not checked, may predate this work); rockBudget (goldfish-palace) times out on this PC on main too.
- Pictures: `research/screens/R318/r318-temperature-sheet.png` on the branch.

## Yours to do
1. Control Center: HIER-ROOTS-be659c2f (D-C-f335d50a18281c0730357021) and HIER-ROOTS-03ca5923 (D-20261214172152-cg4k5i) are recorded and unclaimed; C42 claimed nothing. Process them per the check skill, step 4. The R296 one (D-20261214172325-2pfudr) is superseded.
2. R391: frozen at 843710f2b (build 5839) until its result review. SWP Coordinator 4 (`local_efb88b1f-ed6a-40ff-83c5-120149923772`) gives Nathan the review file. Accept only after that review; one correction at most.
3. R277 in current.json can go back to "superseded" if the save check accepts it now.
4. R379 live check of the RV3 tuning (R322, R326, R327, R328), then R266, R275, R205/R206, R347.
5. Owed work, one at a time: R180, R273, R267, R142, R145, R210, then R143, R190, R272, R348, R239.

## Learned this stretch
- Before queueing code, run EVERY test file that greps for the touched modules (`--no-file-parallelism`, in the background). The first red shard cancels the others and hides failures. Never the full suite.
- Check save and reload for any new setting (the bubbler choice was lost on reload in 5857, fixed in 5867).
- `npm run build` rewrites galleryFiles.json and galleryLooks.json; `status.mjs` rewrites STATUS.md. Restore them before a commit.
- The Vite dev server does not notice edits inside `.claude/worktrees`: restart it.
- Queue: `bash scripts/queue.sh`, then `scripts/queue-wait.sh <name>` in the background. Build live: `node scripts/live-status.mjs`.
- `research/review/RV3-measure-run-cory.json` (untracked in c42) is left out on purpose.
