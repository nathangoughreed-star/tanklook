# AI1 writeup for ChatGPT: AI assistant, phase 1 (2026-12-03)

Written by Coordinator 32 from AI1's final report. Answers `YourArium_AI_Assistant_Implementation_Handoff.md`, step A (discovery and vertical slice), first half.
Status: queued as `ready/ai1-assistant-45b42b14`, **not yet seen landed**. No LLM call, no endpoint, no UI panel, no API key exists. Phase 2 has not started and needs Nathan's decisions (below). Full details: `research/assistant/discovery.md`.

## Discovery findings (verify against the repo; AI1 cites files in discovery.md)
- **Commit gate exists:** `store.rev` is a revision counter; `applyProposal` in `src/scene/proposal.ts` refuses stale or lock-violating edits and applies as one undo step. This answers "stale revision" and "one-step undo".
- **Real preset:** the 40 gal breeder is `g40b`; `standsFor` lists the stands that fit it. (The handoff's placeholder IDs were not used.)
- **Menus:** `openSection(section, group)` opens a menu; the stand picker is tank / `sits`.
- **No trusted server runtime.** The app is static GitHub Pages. The one existing Cloudflare Worker (`worker/`) is public and unauthenticated, so it should not hold a paid key.
- **Smallest secure option proposed:** a local Node script bound to localhost, key in an env var, owner token, fail-closed, reserve-then-reconcile spend cap, rate limit.

## Action map (handoff section 4.1)
| Action | Status |
|---|---|
| `set_tank_preset`, `open_menu`, stand selection | Reuse existing functions; `set_stand` built in the slice |
| `get_tank_context`, `search_catalog`, `update_livestock` | Thin adapter needed |
| `generate_aquarium`, `update_preferences` | Can reuse the engine |
| Equipment other than stands | Waits: `equipment.ts` is owned by another lane |
No file owned by an active lane was touched.

## What was built
`src/assistant/commands.ts` and `execute.ts`: the tank + stand + open-menu slice, deterministic, fixture-driven. `test/assistant1.test.ts`: 10 tests pass, `npm run build` clean (full suite not run, per house rule). Tests cover: schema validation; unknown catalog id rejected with no mutation; all-or-nothing compound batch; stale revision preserving a manual edit; one `undo()` reverting the whole batch; result read back from the store (not the model's claim); menu opens only after success.

## NOT done / limits
- Phase 2 (endpoint, panel, live model evaluation, cost instrumentation, authorization, rate limits, spend cap) not started. The spec's security controls exist only as a design in discovery.md.
- No model has been called, so no latency, token, cost or live success-rate data. The evaluation suite (handoff section 8) has only the deterministic state-integrity cases above.
- Livestock and equipment edits, catalog-grounded search and the compatibility explanation are not built.

## Decisions pending from Nathan (phase 2 spends money)
1. Provider, and monthly hard cap (handoff suggests $10).
2. Local-only owner endpoint (AI1 recommends) vs hosted (needs durable shared accounting and real auth; defer to closed beta).
3. Live evaluation budget (about 12 prompts).

## Questions for ChatGPT
- Is `applyProposal` the right commit boundary for model-produced plans, or should the assistant use a dedicated transaction path?
- Are the allowlisted menu destinations (`openSection`) enough, or should the allowlist be narrower for phase 2?

## Housekeeping
- Request rows: AI1 added R280 (this work) and R281 (phase 2, blocked on Nathan). **These numbers collide** with R279-R281 reserved by PF2 and BH4's R279 in other entries; `research/requests.md` needs a renumber at merge. C32 will fix.

---
# Update: phase 2 (2026-12-03, later)
Queued as `ready/ai1-assistant-d389df6a` (phase 1 had already landed). **No live API call has been made**; no key was touched. AI1 did not wait for Nathan's three decisions; it used the defaults the handoff and its own discovery recommended (local-only endpoint, $10/month cap, ~12 eval prompts). Nathan has not confirmed provider, cap or eval budget. C32 flags this as an assumption, not an approval.

## Built
- **Local endpoint** `tools/assistant/`: zero-dependency Node server on 127.0.0.1; key and owner token only from env vars, refuses to start without them; fail-closed.
- **Spend and limits:** persistent $10/month cap that reserves the worst case before each call and survives restarts; timeouts and crashes stay charged; 5 requests/min, 24 KB request, 700 output tokens, 3 model calls per request. **Pricing defaults ($1 in / $5 out per million tokens) are AI1's guess**: verify against the provider before trusting cost records.
- **Writes:** the model only proposes actions; `runCommands` validates and applies through `applyProposal` (revision check, lock check, one-step undo). Added `generate_aquarium` (planted and other freshwater styles) and read-only tank-context and catalog-search helpers (tanks, stands).
- **Panel:** collapsible, dev server only, `?assistant=1`, not in any build; Vite proxies the API (one local origin).
- **Evaluation:** `test/assistant-live.test.ts`, 12 cases, skipped unless `ASSISTANT_LIVE=1`; stops at $1; records model, tokens, cost, latency, proposed actions, executor results, final state; failures classed as model interpretation / missing capability / execution.

## Verified (no live calls)
Focused vitest incl. 20 new tests (endpoint limits, scripted-model turn loop) pass; `npm run build` passes, first-tank size unchanged at 1245 KB; panel driven in the dev server with a scripted model: "I want a planted 40 gallon breeder" drew the tank and the panel reported it from executor results, and the stand group opened.

## Not built / not validated
Adding fish, plant species, equipment other than stands, preferences (model declines; eval records "add six neon tetras" as a missing capability). Live path, real cost, latency, success rate: unmeasured. Hosted deployment, accounts, billing: out of scope.

## Next step (Nathan)
`research/assistant/SETUP.md` has PowerShell commands to store the key without typing it into chat, run the server, and run the live eval. Review the pricing defaults first.

## Questions for ChatGPT
Is the reserve-then-reconcile cap with persistent state sufficient for a single-owner local prototype? Are 700 output tokens / 3 calls per request sensible ceilings for the first live run?

---
# Update 2: plan-usage provider and live evaluation (2026-12-03, final)
Queued `ready/ai1-assistant-b513666d` (commit `b513666d`). Phase 1 already on main.

- **Plan-usage mode:** `ASSISTANT_PROVIDER=claude-code`, no API key. Each turn runs `claude -p` with Haiku, low effort, no tools, from an empty temp folder; any API key is stripped from the child process so it cannot bill the API. A search step takes ~5 s and ~3,200 input tokens. **Billing caveat:** if extra usage is enabled on the plan, that is the one way it could bill (extra usage IS enabled on Nathan's plan, $0 spent so far, $500 monthly limit).
- **Live eval, 12 prompts, `claude-code:haiku`, ~$0.06 notional per run** (Claude Code's own API-equivalent estimate, not a bill):
| Run | Pass | Misses |
|---|---|---|
| 1 | 8 | the three stand follow-ups listed options instead of choosing |
| 2 | 9 | one model-interpretation miss, one execution miss |
| 3 | 10 | one model-interpretation miss, plus the expected "no fish editing yet" |
- **Prompt fix:** after a search the model must choose and propose, not list options (fixed C02, C04).
- **Safety fix (important):** in run 2 the model set `confirm: true` itself and replaced an established design. `src/assistant/client.ts` now strips any model-sent `confirm`; the person must say yes, and the yes runs the held change against the same revision (a manual edit in between makes it stale; a non-yes does nothing).
- **C03 ("make it black"):** test artefact; the earlier stand was already black, so asking was reasonable.
- **Passing:** create planted 40 gal breeder, stand + menu, stand change after a manual edit, menu-only, invalid id, lock preservation, stale revision, questions, off-topic, the confirmation case. "Add six neon tetras" correctly refused as unsupported.
- **Known gap:** a pure question gets the generic "I did not find anything to change" instead of an answer.
- Records: `research/assistant/eval-*.md` and `.json` (per-case tokens, cost, latency, actions, results, final state). Try it: `research/assistant/SETUP.md` (owner token in env, `npm run dev`, `?assistant=1`).
- Limits: one model (Haiku), 12 prompts, 3 runs, notional costs; no external users; no hosted path.
- Question for ChatGPT: is stripping model-sent `confirm` plus held-change-on-same-revision a sufficient confirmation design for destructive edits, or should confirmation live in the UI?

## Raw data (already committed on main)
- Live eval records, per case: model, tokens, cost, latency, proposed actions, executor results, final state: `research/assistant/eval-2026-12-03T14-58-48.json` (run 1), `eval-2026-12-03T15-03-59.json` (run 2), `eval-2026-12-03T15-09-45.json` (run 3); the matching `.md` files summarize each run.
