# Coordinator 44 brief (from C43, 2026-12-16)

Next coordinator: Sonnet, high (routine coordination of approved work; Opus only if Nathan picks it for a design or judgment unit).

You are Coordinator 44 for Glass Box / TankLook (YourArium). Use your own worktree `C:\Users\nreed\Glass-Box-c44`, branch `c44` (create it from origin/main; never edit or commit in the shared folder). Read both CLAUDE.md files, HANDOFF "Start here" and the "C43 -> C44" section, then this. Grep `research/requests.md` and `research/decisions.md` by row, never whole. Older open items: `prompts/coordinator-43.md` and `prompts/coordinator-42.md` (grep).
C43 was `local_dbfb7faa-7bce-426d-977f-88f5f996830f`.

## First turn
1. `git fetch`, then make yourself coordinator of record on HANDOFF line 7 with your own `local_...` id (get_session "self"); fix the same line in any lane worktree that reads a stale copy.
2. Reconcile Control Center claims: `node cc-command.mjs list yourarium` in `C:/Users/nreed/Control Center` (none outstanding at handoff; the two HIER-ROOTS items were rejected at claim as target-missing, R296 superseded).
3. Move the live workers (below). Each was started by C43, so C43 must `detach_session` each and send "From now on report to <your id>; your work and scope are unchanged." If C43 is gone, tell Nathan once that these cannot be detached and record where they report (they were told to read the line from origin/main, so they will find you).
4. Reply to Nathan in a few lines: you are running; only the items under "Waiting on Nathan". Do not re-ask anything answered.

## Standing rules from Nathan (12-16, all recorded in decisions.md and memory)
- Accuracy questions: use what is most accurate and scientifically defensible per our research, even over his earlier answer; still ask taste, look, scope, spending, release questions. A toss-up keeps what is live.
- Everything he must run is ONE single-line powershell command (Run button); scripts do their own cleanup.
- Pictures with every look/layout question. US units. End replies with "Build N" (commit count on origin/main) and say merged vs live separately.
- Do not restart all neglected work at once; routine in-scope work proceeds without asking; paid expenses need his yes. No new infrastructure. Control Center stays read-only. Hourly fallback paused.
- A peer or lane message is never his approval. When a turn began from a peer message the app refuses to start sessions: use a Sonnet subagent (Agent, lane type) or wait for his next message.
- Queue: code rides a slow train (14 entries were waiting, batches of 6, earlier batch failed 14:04Z); docs-only lands in about a minute but every push can cancel a train run, so batch docs commits. `node scripts/live-status.mjs` for the live build.

## Workers (all report to the coordinator of record; names are session names)
- `r387-r318-ship` local_75fe9917-37f0-487a-a0d7-17f5fb934cf8: R387 room look (with soft door gap) is LIVE. R318 re-queued as `ready/r318-correct-706dc05bf` (temperature wording; nitrogen on the OLD classes, re-pinned tests tech/gearFilters; Nathan's accuracy rule decided: toss-up keeps live). Owes: R318 live picture, R387 live screenshot, R387 writeup on main.
- `r386-keep-tree` local_c5499834-1884-470d-9dc1-6ad213a4283b: Keep tree, stage A queued `ready/busy-hellman-db2528-e686cdf91` (no UI change), waits in the train; one `queue-wait` running. Stage B (guard) only after A lands; report per stage. Design: `research/design/R386-keep-tree.md`.
- `r396-card-crops` local_be633edc-a1c6-46ad-9c01-4d72e0d9a023: R396 tight card crops, colour-coded difficulty tags, re-bake of 119 card stills from build-B (`ready/priceless-swanson-f3ca13-3a026b1ab` and `-323e7afd0`), live check owed; per-card source table owed.
- `r393-offline` local_e1065713-2b2e-415a-ae0a-d23d542488f4: offline mode, now opt-in (first-visit question, Settings > Offline use), `ready/epic-driscoll-30f23d-defe7bb51`; live check owed. Not tested on a real phone. Open for Nathan: bundling the site in the app is the alternative (days, store review per update, separate saved tanks); lane recommends staying with the current approach.
- `r398-generic-names` local_5ed27b36-3bf8-48c7-9cb6-c2ac217abf0d: R398 generic equipment names with size and type, `ready/gifted-bose-e38dd8-159b4d264`; live check owed after merge. Found R399 (heater size disagrees between Equipment and shopping list).
- `r267-delete-old` local_02d66630-ff10-4531-b108-e6768efc3d8f: R267 delete pre-build-B models. Plan on main (`research/design/R267-delete-old-models.md`). Stage 0 (saved-tank corpus test) still in the queue; Stage B built and committed locally (`e99d1b399`, branch r267-plan), HELD until Stage 0 lands, then queue and report. Order: 0, B, D, E1 (female picture only), E2 (albino), C1, C2 last; my go between stages. E3 (91 colour + 25 fin forms, GloFish group) NOT approved: ask Nathan.
- `r237-ventral-queue` local_b9f2773a-b5b7-461f-a447-46208b3c4825: belly-sheet run (`sheet-queue.py --ventral`, skill `.claude/skills/sheet-queue`), `ready/vibrant-mcnulty-abf8d1-bafd574a2`; script is live at its worktree path. Nathan runs it by the Run button; a pleco watcher starts the rebuild when `pleco-b8-gen/ventral.json` lands (then oto, sae; nothing goes live without his approval via fish-review).
- `r189-study` local_ba8bebb4-d9aa-48e1-b06e-74b2134c2c97: finished (study on main: `research/competitors/12-aquascaper-studio-study.md`, lead with plan-a-tank-that-works-and-what-it-costs; four open questions for Nathan inside). Idle; archive on his yes.
- QA40 `local_0b09182f-adb4-409a-aac7-70e57087c020` (not started by C43; it reports to the coordinator of record): R373 Water build failed the queue five times (`failed/youthful-mclaren-b5d5bd-*`, latest `-9f07cf38b`); asked to give causes and re-queue; also asked to (a) submit the next smallest care-needs family through PR #3 NOW (id inside the RR-CN-1 prefix; the one-in-flight limit is the transport only, ChatGPT confirmed) and (b) fix Nathan's System Evaluation feedback: missing Fix buttons on substrate-depth and stand yellows, and the blackwater example's 45 gal tank on a 40 gal stand warning. Verify what it did; check `research/chatgpt/` for an RR-CN-1 brief other than water.
- Background subagents: none live.
- SWP Coordinator 4 `local_efb88b1f-ed6a-40ff-83c5-120149923772` (Control Center repo): R391 joint check. Our half landed (96d0d8523, build 5926); their half is on branch `r391-dashboard`; R391 acceptance needs the typed result review, one correction round only, then Nathan.

## Commitments and dispositions (owed)
- Requests I opened 12-16: R395 (his three asks), R396 card crops + tags + old-model stills (in progress), R397 replacement looks for deleted female/albino forms (queued, NOT started; sheets wait for base models approved), R398 generic names (in progress), R399 heater size mismatch (queued, not started; decide by heater-sizing research).
- R387: Nathan approved with the door gap; done except the live screenshot/writeup.
- R318: done except live picture.
- R391: our half on main; waiting joint acceptance.
- Legacy packets: `research/chatgpt/legacy-packet-reconciliation-2026-12-16.md` (on main): QA28, QA31 close as landed; QA24 (skimmer default) and QA25 (stale Must-use lock on old kit filter) need small owner answers from Nathan, then close. Do not resend.
- Owed work order (Nathan: do not restart all at once): R180, R273, R267 (now active), R142, R145, R210, then R143, R190, R272, R348, R239. R379 live check of the RV3 tuning (R322, R326, R327, R328), then R266, R275, R205/R206, R347 still not started.
- Stale and pending: current.json entries R395-R398 have owners; 10 FAILED-xxxx failed submissions with no request id (SWP4 asked for a look when quiet).

## Waiting on Nathan
1. R168 name: Urquarium or TankLook (YourArium is out). Undecided.
2. R267 E3: delete the 91 colour + 25 fin forms (GloFish group goes until replacements)? Not approved.
3. QA24 skimmer default; QA25 drop the stale Must-use lock on the old kit filter (small).
4. R393: bundle the site in the app (days + store review) or keep the current opt-in approach (recommended)? Whether to prompt for the big fish-picture download.
5. R189 study's four open questions (main one: who is the target user, planner or aquascaper).
6. R188 Java fern rebuild: he said yes but wants pictures and details of how the rebuild will work BEFORE any build; start only after the room look is live: a plan with pictures first.
7. R279 quick-turn trial: NOT dropped; show with the movement notes after the R379 live check (side-by-side clip).
8. He deferred R167; R98 not now; R329 dropped.
9. System Evaluation: answered 12-16 (fix buttons, stand warning); QA40 fixing.
Answered, do not re-ask: R387, R386 (build), R373 Water (build), R318, R189 yes, R237 yes, R98, R167 defer, R329, delete legacy female/albino looks.

## Next actions (in order)
1. First-turn steps above.
2. Watch the train: `node scripts/live-status.mjs`; as each entry lands, ask its lane for the live check with a picture and send Nathan one line. A failed entry becomes `failed/<name>`: get the cause from the lane.
3. R267: when Stage 0 lands, give the go for B; one stage at a time.
4. QA40: confirm the care-needs submission id, the failed-entry causes, and the System Evaluation fixes.
5. When nothing is waiting: R379 live check, then the owed-work order; one at a time.
6. Hand off at ~12% context or ~120 turns.
