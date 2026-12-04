# AI1 / R299: assistant on Nathan's plan (Claude Code haiku) behind an opt-in flag, 2026-12-04

Owner ask (Nathan 2026-12-04, via Coordinator 33): "hook a Haiku running off of my plan into the live site right now for dogfooding purposes with built in safeguards". Not the paid-API phase (R281, parked). No key, no paid service.

## What exists

| Piece | File |
|---|---|
| Local bridge (Node, 127.0.0.1) | `scripts/assistant-bridge.mjs`, `npm run assistant:bridge` |
| Request handler and every limit | `tools/assistant/handler.mjs` |
| Origin allowlist, CORS, private-network header | `tools/assistant/cors.mjs` |
| Model call = official CLI, no tools, empty folder, API key stripped | `tools/assistant/provider-cli.mjs` |
| Command boundary (phase 1) and turn loop | `src/assistant/{commands,execute,context,client}.ts` |
| Panel (shown only with `?assistant` and a healthy bridge) | `src/shell/assistant.tsx`, mounted in `src/shell/App.tsx` |
| Owner instructions | `research/assistant/BRIDGE.md` |

Start: `npm run assistant:bridge`, then open the printed link, e.g. `https://tanklook.com/?assistant=1#bridge=<token>` (also printed for `http://localhost:5173`). Default off: the panel chunk loads only when the URL has `?assistant`, and draws nothing unless the bridge's `/health` answers. The site without the flag is unchanged (cold-load total 1248 KB of 1350 KB budget, 1245 before; the panel is a lazy chunk).

## Safeguards (all tested in `test/assistant1-3.test.ts`, 40 focused tests, no plan usage)

127.0.0.1 only and loopback Host; random token per start, constant-time compare, printed with the link (carried in the URL fragment, moved to sessionStorage, stripped from the address bar); Origin allowlist `https://tanklook.com`, `https://www.tanklook.com`, `http://localhost:*`, `http://127.0.0.1:*` (look-alike hosts rejected in tests) with CORS and `Access-Control-Allow-Private-Network` only for those, preflight refused otherwise; 24 KB bodies; 20 requests per hour; one in flight; 3 model calls per request; 150 model calls per bridge session; 90 s per call; notional-cost brake of $10 a month persisted across restarts; model has no tools, files, shell or MCP; output is only a proposal, parsed by `parseBatch` and applied by `runCommands` over `applyProposal` (stale revision, locks, catalog ids, one undo step); the model's own `confirm` flags are stripped and replacing an existing design needs the person's typed "yes"; local log of every request, proposal and the app's outcome. Unparseable output becomes plain text only.

## Browser access: what Nathan must click (verified in Edge 158.0.4370.45, the version on this PC)

Driving a real Edge (temp profile, headless) on `https://tanklook.com`, `fetch('http://127.0.0.1:8787/assistant-api/health')`:

| Condition | Result |
|---|---|
| Default Edge, no user prompt answered (headless auto-denies) | Blocked: "Permission was denied for this request to access the `loopback` address space" |
| Same browser started with `--disable-features=LocalNetworkAccessChecks,...` (the permission check off) | HTTP 200 with the health body, so mixed content, CORS and the preflight headers are correct |
| In-app Claude browser (Chromium 156, no prompt UI) | `ERR_BLOCKED_BY_CLIENT`; unusable for this test |

Conclusion: nothing is wrong with the bridge's headers; Edge gates https-to-own-device requests behind a permission. In normal Edge, the first request with `?assistant=1` should show an "allow this site to reach devices / apps on this device" prompt: Nathan clicks Allow. I could NOT observe the prompt itself (no GUI automation here), so that step is expected, not verified; fallback is the site permission (padlock) or `http://localhost:5173` which needs none. CDP `Browser.grantPermissions` for `localNetworkAccess`/`loopbackNetwork` was accepted but did not lift the block in headless.

## Evaluation: 12 prompts through the bridge, haiku on plan usage

Run 2026-12-04 15:05 UTC against a real bridge (`claude-code:haiku`), harness `test/assistant-live.test.ts` (the same 12 cases as the 2026-12-03 runs). 16 model calls, 65,157 input / 1,433 output tokens, notional $0.075, slowest call 5.8 s.

Result: 10 pass, 1 model-interpretation, 1 missing capability, 0 execution failures.

| id | case | class | note |
|---|---|---|---|
| C01 | "I want a planted 40 gallon breeder" | pass | `g40b` + planted starter set |
| C02 | "Put it on a stand" | pass | fitting stand set, stand menu opened |
| C03 | "Actually, make it black" | model_interpretation | the stand chosen in C02 was already black; the model asked what to change. A test-design artifact, not an app fault |
| C04 | manual edit, then "open frame stand instead" | pass | manual substrate edit kept |
| C05 | "Open the filter menu" | pass | equipment menu, design unchanged |
| C06 | invalid id g9999 | pass | no change, asked what size |
| C07 | redraw with a locked piece | pass | locked piece exactly where it was |
| C08 | edit during the request | pass | refused as stale, edit kept |
| C09 | pH question | pass | answered, no change |
| C10 | "Add six neon tetras" | missing_capability | refused gracefully; livestock editing is not built |
| C11 | "Replace everything with jungle" | pass | asked for confirmation, nothing changed |
| C12 | poem about a cat | pass | declined, no change |

Earlier runs on the same cases (2026-12-03, direct provider): 8, 9, 10 pass. Fixes between runs: tell the model to act after a search (stand follow-ups were listing options); strip model-supplied `confirm` (run 2 let the model confirm a replacement itself).

Not covered: add/remove fish, plants by species, other equipment, preferences; a two-tank design; a real user typing "yes" in the panel (covered by unit tests, not live); the Edge permission prompt.

## Established / inconclusive

Established: the safeguards hold at handler level (tests), the 12-case evaluation passes as above, the production build and size budget are unaffected, CORS/preflight/mixed content work from `https://tanklook.com` once the browser's local-device permission is satisfied. Inconclusive: the real-Edge prompt wording and click path; behavior of other browsers.

## Raw data

- `research/assistant/eval-2026-12-04T14-10-09.json` and `.md`: per-case model, tokens, cost, latency, request ids, proposed actions, executor results, context before and after.
- `research/assistant/bridge-metrics-2026-12-04.jsonl`: the bridge's own log for this run (every request with prompt text, proposed tool calls, tokens, latency).
- Earlier direct-provider runs: `research/assistant/eval-2026-12-03T14-58-48.*`, `...15-03-59.*`, `...15-09-45.*`.
- Browser probe: Edge 158.0.4370.45 headless via the DevTools protocol, results as in the table above.
