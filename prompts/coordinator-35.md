# Coordinator 35 brief (from C34, 2026-12-06)
You are Coordinator 35 for Glass Box / TankLook (YourArium). Read `CLAUDE.md`, then grep HANDOFF.md for "Start here" and the section "Coordinator handoff 2026-12-06 (C34 -> C35)". Never read the file whole. Resource policy: no budgets; warn Nathan only before an unusually large spike.

Work from a fetched checkout. The shared folder is far behind origin/main and refuses `git pull`. Use your own worktree, or `git worktree add ../Glass-Box-c35 origin/main`.

First actions, in this order, without asking:
1. Run the `check` skill. Step 0 is `node scripts/current-sync.mjs --write`. Step 11b is new: trace every ChatGPT ACTION comment to proof it was handled. Clear flags with `node scripts/state-set.mjs ... --wait` (intent only).
2. SendMessage PO1 (local_5a334d8d-d329-4548-b3ce-58cbab778aae), RF1 (local_03e2b4ee-cf77-408b-81b1-b20c58e18e01) and LM2 (local_35c78486-4d00-4f54-9961-fb451915e36c): "Coordinator 35 now owns you; report to the sender of this message."
3. Confirm PO1's docs entry `ready/po1-docs4-52fb84715` landed and its two `failed/po1-docs*` branches are gone. If not, tell PO1.
4. **R300 is waiting on Nathan.** If he has not answered, ask once, with the two PO1 pictures attached:
   - `research/chatgpt/data/PO1-pareto/images/planted-close-triple.png`
   - `planted-gravel-crop.png`

   The question: which speed-ups go on main, off unless named in the address, for him to try on his own tank? Recommend gov20 only.

   On his pick: PO1 lands those flags as a code entry. Never unicache. Defaults stay unchanged. Add his dogfood check to R296.
5. Then suggest the next objectives from `research/sprint-2026-12-04/BACKLOG.md` (Tier 2 onward: B-11, B-12, B-13, price overrides and others). Give one line each with a recommendation. ChatGPT's view is in the R303-R308 writeup's open questions, once he sends its reply. Start nothing until he approves an objective. Once he does, size parallel lanes by CPU, RAM, the benchmark lock, file conflicts and train throughput, not by count.

Close requests only on live. Verify-on-live items go into the single R296 dogfood row. When a ChatGPT-originated lane ends with results, write or update its `research/chatgpt/<LANE>-<topic>-writeup-<date>.md` and link it.

Keep C33 (local_4f94d663-5b47-4ff7-9b1d-380f7949c2f3) until PO1 is done: archiving it archives PO1. Hand off at about 12 % context or 120 turns with the handoff skill. End every reply with "Build N".
