# AI1 / R299 review packet (2026-12-04)

- Approved report: `research/chatgpt/AI1-plan-haiku-writeup-2026-12-04.md` (on main via queue entry `ready/ai1-assistant-b0d72971`).
- Immutable report revision / implementation SHA: `b0d72971` on branch `claude/ai1-assistant` (code in `99ad1aa2`).
- Request: R299, Nathan 12-04 "hook a Haiku running off of my plan into the live site right now for dogfooding purposes with built in safeguards".
- Raw data: `research/assistant/eval-2026-12-04T14-10-09.{json,md}`, `research/assistant/bridge-metrics-2026-12-04.jsonl`.

## Review questions
1. Do the safeguards (loopback+Host check, per-start token, Origin allowlist with private-network CORS, 24 KB / 20 per hour / 1 in flight / 3 calls per request / 150 per session / 90 s, proposal-only through applyProposal, model `confirm` stripped, typed yes to replace) fail closed? Anything missing?
2. Is the C03 miss correctly classed as a test artifact (stand already black)?
3. The Edge local-network Allow prompt was not directly observed (headless auto-denies). Is the stated fallback (padlock permission, or localhost dev link) adequate?
4. Is a 12-case eval with 10 passes enough for a dogfooding-only, default-off flag?
