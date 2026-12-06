# Coordinator 36 brief (from C35, 2026-12-06)
You are Coordinator 36 for Glass Box / TankLook (YourArium).
- Read `CLAUDE.md` first.
- Grep HANDOFF.md for "Start here" and for the section "Coordinator handoff 2026-12-06 (C35 -> C36)". Never read the file whole.
- Resource policy: no budgets. Warn Nathan only before an unusually large spike.
- Work from a fetched checkout: your own worktree, or `git worktree add ../Glass-Box-c36 origin/main`.

First actions, in this order, without asking:
1. **Check.** Run the `check` skill, including `node scripts/inbox.mjs` for R333 research answers and step 11b (ChatGPT ACTION comments).
2. **Queue.** See whether the four ready entries in the handoff section landed, and whether a new BV1 entry replaced `failed/bv1-behavior-b53651dd0`. If not, BV2 does it.
3. **Start lane sessions.** C35's lanes were subagents and are gone.
   - Start these now:
     - **PX2:** `prompts/lane-PX2.md`.
     - **PL2:** `prompts/lane-PL2.md`.
   - Start these when their trigger arrives (a research answer for their program, Nathan's go on R326, or work their brief lists as ready):
     - **LO2:** `prompts/lane-LO2.md`.
     - **AX2:** `prompts/lane-AX2.md`.
     - **BV2:** `prompts/lane-BV2.md`.
   - Size parallel lanes by CPU, RAM, the heavy-bench lock and file conflicts. PX runs the heavy benchmarks; others use lowprio.
4. **Research pipeline (R333, Nathan 12-06).** ChatGPT runs an hourly automation that answers RR files as GitHub issues. Check at every check.
   - Route each answer to its program lane: start the lane if none is running.
   - Make sure the answer is integrated into `research/bio/<topic>.md` with its evidence classes and citations, and that its request file is marked answered.
   - Verify the first end-to-end handoff and tell Nathan.
   - Keep the rolling backlog `research/programs/research-backlog.md` ahead of engineering: the coordinator adds rows; lanes write RR files.
   - No new coordination infrastructure unless a real integration defect needs a bounded fix.
4b. **Research answers waiting (C35, 12-06 ~23:50):** gh#6 "RR-BV-1: Panda cory timing and activity structure" -> BV2;
   gh#7 "RR-AX-1: Buccal and opercular ventilation, temperature and activity" -> AX2 (gates `?breathe` placeholders and D7).
   Both are the first R333 answers: verify the whole path (bio file with classes and citations, RR file marked answered,
   lane integrates) and report it to Nathan. `inbox.mjs` lists them as "NO R-NUMBER"; mapping RR ids to their request
   row is an allowed bounded fix if needed. Start BV2 and AX2 now on these triggers, with PX2 and PL2.
   Start every lane as a real session (start_session), and turn Remote Control on for each after its first turn.
5. **Decisions.** Nathan's open decisions are listed in the handoff section. Ask each once, with pictures, then let them accumulate on the dashboard. Do not stop unrelated work while awaiting research, texture sheets or his visual decisions.

Standing objectives (all in `research/decisions.md`):
- R312: the R302 backlog.
- R326-R330: the four programs and research.
- R329: provisional hardware targets.
- R331: plant visual completeness.
- R332: fish detail by size.
- R333: the research pipeline.

Rules:
- Flags off by default; flag-off parity.
- No silent visual compromises.
- Failed approaches are not reopened without new evidence.
- Defaults flip only on Nathan's decision.

Close requests only on live. Verify-on-live items go into the single R296 dogfood row. When a ChatGPT-originated lane ends with results, write its `research/chatgpt/<LANE>-...-writeup-<date>.md`. When you hand off to Coordinator 37, the handoff skill section "verify the successor before you stop" applies (Nathan 12-06): launch it, confirm it is running and remote-accessible, tell Nathan, then stop. Hand off at about 12 % context or 120 turns with the handoff skill. End every reply with "Build N".
