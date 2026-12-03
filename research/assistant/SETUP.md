# Assistant prototype: set-up and run (private, local only)

You never paste the key into a chat. It lives in your own environment, read only by the local server process.

## 0. Option A: run on your Claude PLAN (no API key, no Console billing)

The server runs your own Claude Code (`claude -p`, Haiku, low effort, no tools, empty temp folder) as the model. Each turn is paid from your plan usage; any API key in the environment is stripped from that child process so it cannot bill the API. You still need the owner token: run only the SECOND command of Option B below (the one that sets `ASSISTANT_OWNER_TOKEN`), reopen PowerShell, and type that token into the panel.

```powershell
$env:ASSISTANT_ENABLED='1'; $env:ASSISTANT_PROVIDER='claude-code'; npm run assistant:server
```

Measured 2026-12-03: one search-step call about 5 s, ~3.2k input / ~100 output tokens (about $0.004 notional). The "$" figures in the panel and eval are Claude Code's own API-equivalent estimate, used so the $10 cap and the $1 eval cap still stop runaway use; they are not a bill. Extra-usage/overage on your plan, if enabled, is the one way this could bill.

## 1. Option B: put the key and an owner token in your user environment (once)

Open a **new PowerShell window** (not Claude's) and run these two lines. `Read-Host -AsSecureString` hides what you type; nothing is written to a file or to the repo.

```powershell
[Environment]::SetEnvironmentVariable('ANTHROPIC_API_KEY', [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR((Read-Host -AsSecureString 'Anthropic API key'))), 'User')
```

```powershell
[Environment]::SetEnvironmentVariable('ASSISTANT_OWNER_TOKEN', [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }) -as [byte[]]), 'User')
```

Close and reopen PowerShell so both are visible. Show the token to type into the panel (this is your own password for the local server, not the Anthropic key):

```powershell
$env:ASSISTANT_OWNER_TOKEN
```

Use a key created for this experiment, ideally in its own Anthropic project with a **monthly spend limit of $10 or less** set in the Anthropic console (a second, provider-side layer; the app enforces its own $10 cap regardless). Delete the key in the console when you are done.

Before the first run, check Anthropic's pricing page for `claude-haiku-5-5` and set the two rates (USD per million tokens) so the cost records are right; the built-in defaults (1 and 5) are a guess:

```powershell
$env:ASSISTANT_PRICE_IN='1'; $env:ASSISTANT_PRICE_OUT='5'
```

## 2. Run it (two terminals, from the repo folder)

```powershell
$env:ASSISTANT_ENABLED='1'; npm run assistant:server
```

```powershell
npm run dev
```

Open `http://localhost:5173/?assistant=1`. A small **Assistant (dev)** button appears bottom left; enter the owner token once per tab. The panel exists only on the dev server: it is not in any build, and the deployed site has no endpoint.

Try: "I want a planted 40 gallon breeder", "Put it on a stand", "Actually, make it black", edit the substrate by hand, "Try an open frame stand instead". Undo reverts a whole assistant request in one step.

## 3. Switch off

- Stop the server (Ctrl+C), or create an empty file `.assistant-data/KILL` (refused immediately, no restart needed; delete it to resume).
- Without `ASSISTANT_ENABLED=1`, the key or the token, the server will not start. The app itself never needs it.

## 4. Live evaluation (about 12 prompts, stops at $1)

With the server running in the other terminal:

```powershell
$env:ASSISTANT_LIVE='1'; npx vitest run test/assistant-live.test.ts
```

Takes about 4 minutes (the server allows 5 requests a minute). Writes `research/assistant/eval-<time>.md` and `.json`. Nothing is sent from a CI run; the file is skipped unless `ASSISTANT_LIVE=1`.

## What is enforced where

| Control | Where |
|---|---|
| Key, owner token, enabled flag | environment only; `tools/assistant/config.mjs` refuses to start without them |
| Local only | binds 127.0.0.1; Host and Origin must be localhost; token compared in constant time |
| Spend | `.assistant-data/spend.json` (git-ignored): worst case reserved before each call, settled from provider usage, timeouts and crashes stay charged, month rollover, hard ceiling $10 |
| Rate / size / calls | 5 turns a minute, 1 request at a time, 24 KB body, 700 output tokens, 3 provider calls a turn |
| Writes | the model proposes; `src/assistant/execute.ts` validates and applies through `applyProposal` (revision, locks, one undo step) |
| Logs | `.assistant-data/metrics.jsonl`: ids, tokens, cost, latency. No prompts, no responses, no key |
