# Assistant bridge (R299): Haiku on your Claude plan, for dogfooding

A small local program answers the app's assistant requests by running the official Claude Code CLI headless (`claude -p`, model haiku, no tools). Nothing is paid beyond your plan; no API key; the app never needs it.

## Start it (every time, in a PowerShell window you leave open)

```powershell
cd "C:\Users\nreed\Glass Box"
npm run assistant:bridge
```

It prints a link with a one-time token after `#`. Open that link (live site or dev server, your choice):

- `https://tanklook.com/?assistant=1#bridge=<token>`
- `http://localhost:5173/?assistant=1#bridge=<token>`

The token is new each time the bridge starts. The page moves it into this tab's session storage and removes it from the address bar. Without `?assistant=1` the site is unchanged; with the flag but no bridge running, nothing is drawn. When the bridge answers, an **Assistant (experiment)** button appears bottom left.

## The one click in Edge

The live site is https and the bridge is on your own PC (`127.0.0.1`). Current Edge (158 here) asks before an https page may reach a service on your own device. On first use with `?assistant=1` expect a prompt like "tanklook.com wants to look for and connect to devices on your local network / access other apps and services on this device": click **Allow**. If you clicked Block, open the padlock next to the address, set the local-network permission to Allow, and reload. I could not see the prompt itself (the test browser has no prompt UI); what I verified is below. Opening the dev link on `http://localhost:5173` needs no prompt.

## What is checked, and where

| Safeguard | Where |
|---|---|
| Listens on 127.0.0.1 only; `Host` must be loopback | `scripts/assistant-bridge.mjs`, `tools/assistant/handler.mjs` |
| Random token per start, printed, required on every request except `/health` (constant-time compare) | handler |
| Origin allowlist: `https://tanklook.com`, `https://www.tanklook.com`, `http://localhost:*`, `http://127.0.0.1:*`; CORS and the private-network header only for those; preflight refused otherwise | `tools/assistant/cors.mjs` |
| 24 KB request bodies, 700 output tokens | handler / bridge config |
| 20 requests an hour, 1 in flight, 3 model calls per request, 150 model calls per bridge run, 90 s per call | handler, `provider-cli.mjs` |
| Notional-cost brake of $10 a month (Claude Code's own estimate, not a bill), kept across restarts | `budget.mjs` |
| Model gets no tools, no files, no shell, no MCP; runs in an empty temp folder; any API key is removed from its environment; your user settings (hooks, plugins, permissions) are not loaded (`--setting-sources project`, empty cwd) and your CLAUDE.md and memory are not sent (`CLAUDE_CODE_DISABLE_CLAUDE_MDS`, `CLAUDE_CODE_DISABLE_AUTO_MEMORY`). Verified with the real account: before the flag a user hook ran on every call, after it none did. `--bare` would also skip hooks but turns off the plan login, so it is not used. The CLI itself is still signed in as you: that credential is its own, never read by the bridge | `provider-cli.mjs` |
| The model only proposes. The page parses it with the phase-1 boundary and applies it through `applyProposal`: stale revision, locks, catalog ids, one undo step; replacing an existing design needs you to press **Accept** (typed words never confirm; Cancel or any new message drops it) | `src/assistant/*` |
| Local log of every request, proposal and what the app did: `.assistant-data/metrics.jsonl` (git-ignored) | handler, `/assistant-api/report` |
| Kill switch: create an empty file `.assistant-data/KILL`; or Ctrl+C | handler |

## Supported requests today

Pick a tank preset ("a 40 gallon breeder"), draw a planted/dutch/jungle/etc. starter set, choose a stand (by colour or style), open a menu (stand, filter/equipment, plants...). Adding fish, plant species, other equipment and preferences are not built; it says so.
