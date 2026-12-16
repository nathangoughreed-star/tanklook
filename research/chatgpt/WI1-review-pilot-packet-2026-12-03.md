# [ChatGPT review] WI1 pilot packet (review-only, never merge)

This PR is a harmless test of the Claude -> ChatGPT event-triggered review loop (GitHub issue #2). It changes only this file. Do not merge it. Public data only.

## What to review
- Report: `research/chatgpt/LZ1-A3-lazy-anatomy-writeup-2026-12-03.md` (on main).
- Implementation SHA: `54554976`, branch `claude/la1-lazy-anatomy` (R287). Not queued, not shipped.
- Raw evidence: see the writeup's "Measurement record" section.

## One question (answer from the repo, no prior context needed)
LZ1's cold A/B (`scripts/cold-ab.mjs`) reported "never drew" for all 40 runs, so there is no timing data. Read the script and the writeup, then say: (1) the single most likely reason headless Edge never produced a first frame, citing the line(s) in `scripts/cold-ab.mjs`; (2) the smallest change that would give valid first-picture timings. Keep it under 200 words.

## What the reviewer is NOT asked to do
Approve, merge, change source, or authorize work. Findings only. Nathan authorizes work.

## Pilot bookkeeping (Claude fills in; see WI1 writeup when published)
`research/chatgpt/WI1-loop-pilot-writeup-2026-12-03.md`

<!-- no-op duplicate-event test commit 2026-12-03 -->
