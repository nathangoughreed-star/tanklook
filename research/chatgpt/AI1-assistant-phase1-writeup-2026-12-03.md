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
