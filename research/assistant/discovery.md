# AI1 discovery: optional AI aquarium assistant (private prototype, step A)

2026-12-03, lane AI1. Spec: `YourArium_AI_Assistant_Implementation_Handoff.md` (identifiers there are illustrative; everything below is checked against origin/main at the time of writing). Active-lane check: `ready/` empty; other open worktrees touch only `research/requests.md`, `src/shell/logic/equipment.ts`, `src/shell/equipment.tsx`, `src/shell/boot.tsx`. The slice below touches none of them.

## (a) Existing paths

| Need | Where | Finding |
|---|---|---|
| Mutation | `src/scene/store.ts` `Store.update` (:222), `edit` (:115), `editTank` (:121) | Every design change goes through `update`; it pushes ONE JSON snapshot onto the undo stack (`pushUndo`), runs the keep-in-water / seat / fit clean-ups, bumps `rev`. |
| Undo | `store.undo/redo/mark/squash/rollback` | Snapshot history, 200 deep. One `update` = one undo step; `coalesce` merges drags. `mark`/`rollback` give a transaction primitive if ever needed. |
| Revision | `store.rev` (:69, "DX0") | Bumped by every design change and by undo/redo; never rewound. Camera and selection moves do not bump it. This is exactly the stale-state token the handoff asks for. |
| Revision-checked apply | `src/scene/proposal.ts` `checkProposal` / `applyProposal` | Refuses a stale `baseRev`, refuses scope or Discovery-lock violations, applies as one undo step, never adds a lock. A `Proposal` is a delta (`deltaBetween(before, after)` builds one from a whole result). **This is the commit gate; the command boundary wraps it.** |
| Kit / frozen guards | `store.kitGate` (async prompt, R125), `kitViolations` (locks.ts), `store.frozen` (Discovery open: design immutable, `onBlocked`) | `update` silently drops a kit-violating edit unless the shell answers the prompt; the boundary must pre-check `kitViolations` and `frozen` so it never reports success for a dropped edit. |
| Generation | Discover: `propose(project, brief, {scope, objective, focus}, n)` `src/scene/discover.ts:182` returns `DiscoveryProposal[]` (a `Proposal` + card data); scopes are the 5 `Tab`s (`tank, animals, plants, hardscape, substrate`, `scope.ts`); locks in `src/scene/locks.ts` (`lockObject`, `lockRoster`, `lockViolations`); Keep/lock UI `src/ui/discover/keep.ts`. Older starter generators: `scene/starter.ts` `regenerate(t, scope, seed)`. Guided: `src/ui/guided/*` builds a `Brief` (`scene/brief.ts`) through steps, then the same engine. | Generation is reachable headless (`propose` takes a `Store` or `TankSetup`), result applies through `applyProposal`. Not needed for the slice. |
| Tank presets | `src/data/tanks.json` / `tanks.ts`: `TANK_MODELS`, `getTankModel(id)`, `tankFromModel`, `POPULAR_TANK_IDS`; `chooseCommercial(s, {m, v?})` `src/shell/logic/tank.ts:283` (size, glass, rim, lid, kit, stand rule, refits animals and pieces via `applyTankEdit`) | **Real 40 gal breeder: id `g40b`** (name "40 gal breeder", 36 x 18 x 16 in, tag `breeder`, in `POPULAR_TANK_IDS`). 4 models carry the `breeder` tag. Resolve by id, never by "about 40 gal". |
| Stand | `src/data/stands.ts` (`STAND_PRODUCTS`, `standProduct`, `standsFor(T, all, load)`, `standOf`, `standCheck`); `src/scene/placement.ts` (`putOnStand`, `putOnFloor`, `setStandProduct`); picker UI `StandPicker` in `src/shell/tank.tsx:485`, inside the Tank section's **"sits"** group (`GROUP_DEFAULT`, `logic/tank.ts:374`) | "Put it on a stand" = `setStandProduct` with a product from `standsFor`. Fit includes filled weight (`filledLb`, `standCheck` over/soft). Changing the stand does not regenerate the tank (it edits `stand` only). Colour/finish: `putOnStand({finish})` or pick a black product. |
| Open a menu | `src/shell/open.ts` `openSection(section, group?)` dispatches `ui2:open`; `askOpen/takeOpen` (`shell/logic/sections.ts`) carry the group; `SectionId` = `tank, scape, plants, animals, equipment, preferences, constraints, discover, print, settings`; right drawers (`App.tsx:234`, `CheckId`) are separate local state, not reachable by event except habitat (`OPEN_CHECK`) | **Menu opening already exists as one function**; the allowlist is the SectionId set (minus print/settings/discover) plus Tank groups `model, sits, lid, bg, water`. `takeOpen('tank')` is wired (tank.tsx:76); other sections' group keys not audited. |
| Catalog search | species: `searchSpecies(q, cat)` `data/species.ts:172`, `getSpecies/hasSpecies`; plants: species catalog `scene/plants`/`shell/logic/plants.ts`; equipment: `data/gearCatalog.ts` (`HEATER_PRODUCTS`, `FILTER_PRODUCTS`, `INLINE_PRODUCTS`), `genericGear.ts`, `stands.ts`, `hoods.ts`, `lids.ts`; tanks: `tankChoices`, `ui/tankFilter` | Entry points exist per catalog; no unified search. Thin adapters needed. |
| Compatibility | `src/scene/verdict.ts` `verdictOf(S, brief, opts)` returns `{gates, hard, targets, advisories, feasible}`; `data/tankcheck.ts`, `ruleStatus`, `rulesSwitch` (Sandbox relaxes advisory checks); stocking `scene/stocking.ts` | Hard vs advisory distinction already exists in `Verdict`. `update_livestock` can report it; not needed for the slice. |
| Save format | `scene/validate.ts` `parseScene`, `SCENE_VERSION = 10` (types.ts:10); local library + share link (`shell/logic/files.ts`) | Assistant adds no state to the save. Nothing to migrate. |
| Tests | `test/*.test.ts` (444 files), vitest `environment: 'node'`; `test/dx0.test.ts` is the Store/proposal pattern | Store is constructible headless; my test uses `new Store(freshScene())`. A cold import of the shell logic takes ~50 s transform on this machine; the run itself is milliseconds. |

## (b) Trusted server runtime

| Question | Answer |
|---|---|
| Existing server? | None for the app: GitHub Pages (static, `.github/workflows/deploy.yml`). No auth, no accounts, no database. |
| Existing serverless? | One Cloudflare Worker, `worker/` (`aqadvisor-proxy.js`, `wrangler.toml`): Nathan's personal account, KV binding `AQ_CACHE`, a `[[ratelimits]]` binding `AQ_GATE`, public and unauthenticated by design (it only proxies one read-only URL). **Not a safe home for a paid provider key** as is: it has no identity check. |
| Smallest secure option for the private spike | **Local Node script** (`tools/assistant-server.mjs`, node 24, zero dependencies): binds `127.0.0.1` only, reads `ANTHROPIC_API_KEY` (or provider equivalent) and `ASSISTANT_OWNER_TOKEN` from process env, never from a file in the repo; rejects any request without `Authorization: Bearer <owner token>` (constant-time compare) and any `Origin` not `http://localhost:<vite port>`; **fails closed** when `ASSISTANT_ENABLED` is not `1` or the key/token are missing. `.env.local` stays git-ignored (add the pattern; today only `.env.production` exists and is committed, it holds a public URL only). |
| Spend cap + rate limit | In-process (single local process, so atomic by construction): reserve the worst-case cost (`max_input_tokens` + `max_output_tokens` at the allowlisted model's rate) BEFORE dispatch, reconcile with provider-reported usage after; persist the running total to a git-ignored JSON file so a restart does not reset the cap; hard monthly cap (default $10) and a kill-switch file/env; one concurrent request; 5 requests/min; max 3 provider calls per request; payload byte caps; timeouts 20 s, no retry loops. A timeout keeps its reservation. Provider-side budget limits as a second, soft layer. |
| Not recommended now | Public Worker/serverless endpoint. It needs durable shared accounting (KV is not atomic; a Durable Object would be), real auth, and a privacy notice. That is the closed-beta (step B) decision, and a new infrastructure stack. |

## (c) Action map

| Proposed action | Maps to | Status |
|---|---|---|
| `get_tank_context` | `store.rev`, `store.tank` (`product.model`, `tank` dims, `stand`, `fish`, `items`, `substrate`, `locks`), `verdictOf`, `store.selId/selItem`; compact serializer needed | Thin adapter (read-only; serializer is new, ~80 lines) |
| `search_catalog` | `searchSpecies`, `getTankModel/TANK_MODELS`, `standsFor`, gear catalogs | Thin adapter per catalog; stands + tanks trivial, species easy, plants/equipment need a look |
| `set_tank_preset` | `getTankModel` + `chooseCommercial` + `applyProposal` | **Reuse.** Built in `src/assistant/execute.ts`. |
| `update_preferences` | `scene/quickPrefs.ts` (the one writer of Quick Preferences: avoid ids `co2`, `no-live-plants`, etc.), `scene/brief.ts` `setItem/setRange` | Reuse for the supported avoid / size / plant fields; writes live in the brief (project extras), so it needs a brief-aware adapter and its own history story. |
| `generate_aquarium` | `propose(...)` + `applyProposal`; `regenerate` | Reuse (headless). Needs a scope/objective allowlist and the destructive-change confirmation; locks honoured by `checkProposal`. |
| `update_livestock` | `scene/stockEdit.ts`, `shell/logic/animals.ts`, `verdictOf` | Thin adapter; quantity/placement helpers exist, hard-vs-advisory reporting from `Verdict`. Larger. |
| `update_equipment` | stands: done. filter/heater/light: `shell/logic/equipment.ts`, `gearCatalog`, `tech.rows/place` | Stands reuse; other gear = thin adapter; `equipment.ts` is occupied by another lane right now. |
| `open_menu` | `openSection(section, group)` (`shell/open.ts`) | **Reuse** via an injected callback (the executor never imports DOM code). Built. |

## (d) Ownership and collisions

| Area | Files | Collision risk |
|---|---|---|
| Mine (new) | `src/assistant/commands.ts`, `src/assistant/execute.ts`, `test/assistant1.test.ts`, `research/assistant/*`, `research/requests.md` rows | None. |
| Phase 2 (new) | `tools/assistant-server.mjs`, `src/assistant/client.ts`, panel `src/shell/assistant.tsx` | Low. One mount point in `src/shell/App.tsx` (shared, busy file): a single lazy-loaded component behind a flag. |
| Read-only imports from | `shell/logic/tank.ts`, `scene/proposal.ts`, `scene/placement.ts`, `data/stands.ts` | Not occupied. `viewer.ts`, `lighting.ts`, `swimSim.ts`, `tailSim.ts`, plants, substrate untouched. |
| Avoid for now | `shell/logic/equipment.ts`, `shell/equipment.tsx`, `shell/boot.tsx` (other lanes' branches) | Equipment actions beyond stands wait. |

Debt noticed: `chooseCommercial` lives in the shell layer (`shell/logic/tank.ts`, imports `ui/tankDockLogic`), so a headless module imports shell code; `DockOpt` is cast (`{m}`) because only `m`/`v` are read. Harmless, but a `scene/`-level `applyPreset(tank, model)` would be cleaner (not done: out of scope, occupied-adjacent).

## (e) Smallest vertical slice

"I want a 40 gallon breeder" -> `set_tank_preset g40b`; "put it on a stand" -> `set_stand <id from standsFor>`; then `open_menu tank/sits`.

- **Done in this pass (deterministic part):** typed versioned boundary, strict parser, executor over the real functions, 10 fixture tests (schema, unknown ids with no mutation, atomic compound batch, stale revision keeps the manual edit, one-step undo, truthful result with read-back, menu only after success, duplicate requestId, confirmation for a design with animals, Discovery-open refusal).
- **Undo as one step: yes, without new infrastructure.** `applyProposal` is one `store.update`; one `store.undo()` restores the pre-batch scene (tested). A compound batch is staged on a draft, validated, then committed once, so there is no partial state to roll back.
- **Known limits:** `rev` is global to the project (any edit in either tank makes an in-flight plan stale: safe, conservative); active tank only; no "planted" preference or generation yet (`generate_aquarium` is the next action); stand "black" resolves by choosing a black product from `standsFor`, which the model must get from `search_catalog` (not built).
- **Effort:** phase 2 = 2 sessions (local server + provider adapter with cap/rate limit: 1; panel + `get_tank_context` + `search_catalog` for tanks/stands + live eval of ~12 prompts: 1). Adding `generate_aquarium` and `update_preferences` = 1 more. Livestock/equipment = 2 more.
- **Cost to Nathan:** phase 2 spends money (live evaluation). Needs an owner-chosen provider and monthly cap.
