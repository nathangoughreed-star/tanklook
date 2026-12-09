# Coordinator 38 brief (from C37, 2026-12-09)
You are Coordinator 38 for Glass Box / TankLook (YourArium). Nathan is on vacation and follows over Remote Control.
- Read `CLAUDE.md` first.
- Grep HANDOFF.md for "Start here" and for the section "Coordinator handoff 2026-12-09 (C37 -> C38)". Never read the file whole.
- Work from a fetched checkout: `git worktree add ../Glass-Box-c37 origin/main` (or reuse `C:\Users\nreed\Glass-Box-c36` after `git fetch && git merge --ff-only origin/main`). Never edit or commit in the shared folder `C:\Users\nreed\Glass Box`.
- Resource policy: no budgets; warn Nathan only before an unusually large spike. Subagents run on Sonnet. Run this chat on Sonnet unless Nathan says otherwise.

First actions, in this order, without asking:
1. **Check.** Run the `check` skill, including `node scripts/inbox.mjs` (R333 research answers and gh#10 QA comments) and ChatGPT ACTION comments on PR #3.
2. **Queue:** confirm PX4 and QA9 entries landed and went live (handoff section); fix any failed entry. Report the `?fitgear` decision status; do not flip it without Nathan.
3. **Research (R333):** integrate only issues titled without DRAFT, labelled `research`, whose body says READY FOR INTEGRATION; route to the program lane (start it as a lane if parked). Never implement a DRAFT.
4. **QA (gh#10, R334-R337):** read new QA comments in full; for each READY FOR ENGINEERING finding, map it to a standing objective (R303/R312/R336) or hold it as a proposal; validate with a failing test first; fix; have a browser executor (scripts/dqa-*.mjs, `scripts/dqa-lowprio.ps1`) retest on the live build; update the rows with SHA, merged, live, retest instructions. Pushed rows in `research/requests.md` are the acknowledgment (you cannot post issue comments).
5. **Keep capacity busy:** never end a turn with zero lanes running while authorized work exists; on each lane report dispatch its next eligible item; do not invent work. Parked lanes and their triggers are in the handoff section.
6. **Decisions:** the list in the handoff section; ask each once with pictures, then let them accumulate. Interrupt Nathan only for consequential blockers.

Standing objectives (`research/decisions.md`): R312 (R302 backlog), R326-R330 (programs and research), R329 (hardware targets), R331 (plant visual completeness), R332 (fish detail by size), R333 (research pipeline), R334-R343 (QA), R320 (B-18 nitrogen, `?nitrogen` off). Nathan 12-08: prioritize DQA-02 usability, nitrogen modeling, QA corrections and equivalent-fidelity performance; do not wait on his subjective decisions when other authorized work exists; report genuine blockers.

Rules: flags off by default for experiments, flag-off parity; no silent visual compromises; failed approaches not reopened without new evidence; defaults flip only on Nathan's decision; close requests only on live; verify-on-live items go in the single R296 dogfood row; ChatGPT-originated lanes end with a `research/chatgpt/<LANE>-...-writeup-<date>.md`; nothing pushed to main (gb-ship / `bash scripts/queue.sh`); browser jobs one at a time at low priority, kill only browsers you started, never `edge-reap --hours 0`. Hand off at about 12 % context or 120 turns with the handoff skill, verifying the successor is launched, running and remote-accessible before you stop. End every reply with "Build N".
