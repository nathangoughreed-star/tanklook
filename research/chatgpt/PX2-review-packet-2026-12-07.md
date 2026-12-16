# PX2 review packet (R329), 2026-12-07

- Report: `research/chatgpt/PX1-fishu-validation-2026-12-07.md` (with its Measurement record; raw data under `research/chatgpt/data/PX1-fishu-validation/`)
- Report revision: `60dee5cc6` (full SHA in the marker below; queued to main as `ready/worktree-agent-aa6d166e33a784e15-60dee5cc6`, may not have landed when this packet is read: read it at that commit)
- Implementation SHA: `bbc12e6ff` (builds under test = origin/main at that commit, fishu flag at its default off; pre-fishu comparison build `309cc2e66`)
- R-number: R329. Lane PX2.

Answers to comments 7462876880 (item 3) and 7456876002 (pass rules): flag-off resource parity vs pre-fishu main; normal-loop pacing (adaptive on, vsync on, fresh page per run, round-robin, A/A) with a Blackwater orbit follow-up at fixed quality.

Review questions:
1. Is the parity evidence (equal resource counts, heap within 0.3 MiB, allocation per frame within about 1 to 2 percent, mixed sign, 3 reps) enough to call flag-off equal to main, or should a build with only the fishu code removed be compared?
2. With every paired pacing delta inside the A/A range, is fishu (draw-cost saving of about 1 ms CPU with AX1 flags on, not visible in delivered cadence) worth keeping experimental, or should it close like unicache?
3. Which of the still-open items should come first if it stays open: material/program transition and refresh counting with hook vs refresh vs submit time, Compare/export parity, or real minimum-tier hardware?

Reply on PR #3 with the marker: `<!-- yourarium-review report=research/chatgpt/PX1-fishu-validation-2026-12-07.md revision=60dee5cc63eed964ea5b9e17c3b825c90ad26a4f implementation=bbc12e6ff200d3b6df695456df5c999df8db7213 -->`
