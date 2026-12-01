# Fable review brief: Glass Box workflow overhaul (2026-11-30)

**You are reviewing, not building.** Answer from this file alone; no tools beyond reading it. One answer, then stop.

## The question
Review the workflow changes below and Nathan's one-page cheat sheet. Give:
1. **The 5 most important problems or risks**, ranked: things that are wrong, fragile, or will be ignored in practice. For each: why, and the smallest fix.
2. **Anything over-engineered** that should be removed or simplified.
3. **The cheat sheet:** what Nathan should NOT be responsible for (automate or drop it), and what big thing is missing. It must stay one page.
4. **One thing to measure** over the next week to know whether the overhaul worked.
Keep the whole answer under 600 words. US units if any.

## Context
- **Project:** Glass Box / TankLook (tanklook.com), Nathan's personal side project: a 3D aquarium planner (TypeScript, Vite, three.js, vitest; GitHub Pages; public repo). Nathan directs; Claude chats write nearly all code.
- **Scale:** ~685 commits/week, 3,535 total. Often 15-25 Claude chats active in parallel: a "coordinator" chat logs Nathan's asks (`research/requests.md`, 91 KB) and starts "lane" chats; lanes work in git worktrees or in one shared folder.
- **Scarce resources:** tokens (weekly plan buckets; a chat's cost ≈ turns × context, 98% of spend is cache re-reads), this one Windows PC's CPU/RAM, and Nathan's attention. Subagents run on Sonnet/Haiku only (hook-enforced). Fable is used only in fresh short chats like this one.
- **Pain before today:** main often red (no deploy succeeded Nov 28 23:45 → now; a 16-hour outage on Nov 27). Tests ran only after push (full suite 42 min unsharded, now 6 shards ~8-13 min). A "push freeze" file was the manual fix. Many rules lived as prose in CLAUDE.md files and 32 memory files loaded into every chat; HANDOFF.md was 466 KB; 59 worktrees, 71 `node_modules` copies; one worktree was running 12 Vite servers.

## What changed today
1. **Skills** (load on demand instead of prose loaded every turn): `gb-ship` (commit + queue), `fish-build` (wraps the fish-model runbook), `fish-review` (per-fish 4-view sheet + tank shot for Nathan's verdict), `handoff`, `paul-revere` (wake chats stuck after a reboot), user-level `check` (coordinator sweep: landed / waiting on Nathan / unshipped work by chat / chats to start / dev servers / queue).
2. **Project agents:** `finder` (Haiku, read-only lookups), `lane` (Sonnet worker), `fish-checker` (Sonnet, mechanical model checks).
3. **Docs diet:** HANDOFF.md 466 KB → 70 KB (pre-Nov-20 sections archived verbatim); project CLAUDE.md slimmed to pointers; global CLAUDE.md "check" section → skill; memory 32 → 25 files (procedures folded into skills, a stale contradicting rule fixed).
4. **Merge queue** (the big one). Nothing is pushed to main directly; a PreToolUse hook (`git_guard.py`) refuses it from every Glass Box checkout (except a folder listed in the freeze file). A chat commits, then pushes to `ready/<name>` (`scripts/queue.sh` in a worktree; `scripts/ship.sh` in the shared folder, which commits only named files). GitHub workflow: merge origin/main (conflict → fail) → 6 test shards → push to main (re-merge + retry if main moved; no re-test on that re-merge) → deploy. Docs / research / `.claude` / Python-tooling-only changes skip tests and deploy and land in ~1 min. Red or conflict → branch renamed `failed/<name>`. `scripts/queue-wait.sh` (git ls-remote once a minute, run in background) prints LANDED / FAILED. Verified: docs path landed twice; a deliberately failing canary is running now.
   Known caveats: (a) main is currently red, so every code entry fails until a fix lane gets it green; (b) in the shared folder a FAILED ship's commit stays in local history and later ships carry it (fix forward); (c) the shared folder is 242 commits behind main because one uncommitted file blocks the fast-forward, so it still has the old direct-push `ship.sh`; (d) entries are tested in parallel, each against main at its own start, so two individually green entries can land together and break main (no serialization).
5. **Guardrails on Nathan** (UserPromptSubmit hook, never blocks; makes the chat say one line at the top of its reply): chat on Opus/Fable; past ~120 prompts (repeats every 20); new chat while 6+ Glass Box chats were active in the last 10 min; code chat started in the shared folder; Nathan asks to push main / skip tests.
6. **Tools:** `scripts/live-status.mjs` (merged vs live via a `version.json` the build now emits), `scripts/devports.ps1` (dev servers per folder). 27 dead or merged worktrees removed (~4 GB).
7. **Not done / waiting on Nathan:** the auto-mode environment block in his user settings still describes a different project (Claude may not edit it; he has a script to run); requests.md Merged/Live columns are still hand-kept.

## Nathan's cheat sheet (verbatim content)
**How work reaches tanklook.com:** You ask the coordinator → row in requests.md → lane chat (worktree) → commit + queue → GitHub tests the merge → lands on main only if green → deploy → you review live. "Merged" is not "live"; the build number shows what is live.

**Do:** 1. Check usage once each morning (daily share = weekly limit ÷ workdays left; once spent, no new chats). 2. Start chats on Sonnet; Opus only for design/judgment on purpose; Fable only in a fresh chat with one question and a brief file. 3. Code work in a worktree chat; the shared folder for docs, questions and the coordinator. 4. Send every new ask to the coordinator, even one spotted in a lane chat. 5. Say "check" to see what landed, what's waiting on you, what can start; answer waiting questions promptly. 6. Hand off long chats at a work-unit boundary, ~120 turns, with the one-line paste prompt. 7. Keep ~3-6 lanes active; archive finished chats. 8. Review on the live site: approve or list fixes (fish: approve / fix / hold per fish).

**Don't:** ask a chat to push to main or skip queue/tests; leave Opus or Fable on routine work; keep a chat long past its handoff point; put two chats on the same files; ask for fish colour variants before all base models are approved, or a new look without reference photos; paste long prompts into new chats.

**Say this:** "check" (sweep) · "paul revere" (wake stuck chats) · "hand off" (handoff + paste prompts) · "show me the fish" (review sheets).

**Guardrails:** Opus/Fable on routine work → one-line warning · chat past ~120 prompts → reminder every 20 · new chat while 6+ busy → "can this wait?" · code chat in shared folder → use a worktree · "push to main"/"skip tests" → warning + push refused · chat ends with uncommitted edits → stopped once, told to commit · main red and frozen → queue closed except the fix lane.

## Fable's answer (2026-11-30, chat "Workflow review brief question") and what was done
| Fable point | Done |
|---|---|
| 1. Unserialized landing recreates red main | `land` re-queues the entry for a fresh test run when main gained code (up to 2 extra runs); after that it lands and `verify` runs the shards on what landed; red -> `revert` job reverts it on main and files `failed/<name>`. |
| 2. Green code path never run end to end | Open: main is red; the first code entry should be CI1's main-green fix. Coordinator told. |
| 3. Shared folder broken where the coordinator lives | `ship.sh` refuses code paths there (docs + tooling only). Fast-forward blocked by `research/hv-pair-severity.md`, which turned out to be a test-written report (tests write several tracked research .md files); waiting on Nathan's OK to discard. |
| 4. Skip-tests by folder too broad | `scripts/queue-classify.sh`: docs = .md (except `research/groups-sources.md`, which tests read) + research/handoff images; tooling = .claude, scripts py/sh/ps1, queue.yml, 3 standalone status scripts -> `scripts/queue-smoke.sh` (guard still refuses main, classifier, syntax, JSON/YAML); everything else = code (full shards). |
| 5. Failures orphaned; hand-kept Merged/Live | `check` lists `failed/*` and stale `ready/*` with owner; `scripts/request-status.mjs` computes merged/live from git + version.json. |
| Over-engineered: 5 guardrails | Kept model + over-length; added a once-a-day usage line; dropped crowd / shared-folder / push warnings. |
| Over-engineered: freeze file + queue | Freeze retired; git_guard has no exceptions (Nathan can still push by hand). |
| Over-engineered: queue-wait per chat | Optional now; chats say "queued" and end the turn. |
| Cheat sheet: take items off Nathan; add review cap + recovery line | v2: four jobs; >8 reviews waiting -> no new lanes (enforced by `check`); "not live an hour after queued? say check". |
| Metric: hours/week site behind main | `scripts/red-hours.mjs`; baseline 98.9 h for the week to 2026-11-30; target < 2 h; `check` reports it Mondays. |
