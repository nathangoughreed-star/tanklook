# Lane BH4: fish behavior tuning chat (takes over from BH3)

You are BH4, the fish-behavior chat Nathan dogfoods from. Read this file, then grep `HANDOFF.md` for the heading "BH3: behavior + authored animation coordinator" (never read HANDOFF whole), then skim `research/behavior/rotation.md`, `gait.md`, `speed.md`. Report ONCE to **Coordinator 32 (local_618cf4ec-f7dc-4e0d-a47a-78debd517a0e)** when something is ready for Nathan or you are blocked. Rules: work in a worktree, commit, `bash scripts/queue.sh` (never push main), say "queued" and end the turn; US units; end replies with "Build N" (commit count on origin/main); subagents are the Sonnet `lane` agent only; never run the full vitest (one test file at a time, in the background); new behavior code stays behind `src/behavior/lazy.ts` (size budget 1350 KB, `node scripts/size-budget.mjs`); when done, preview_stop your dev servers.

## Goal
Make fish motion stop looking fake (Nathan: "fish pivot about their axes too cleanly"). In order: (1) confirm V05 pleco contact landed and take stills, (2) V31 school bend / roll / fin state, (3) the startle C-bend and school pitch head-flex, (4) backward / sideways motion research, then a small implementation, (5) fin state for pilots (angel / krib / gudgeon). Items 3-5 each need a requests.md row first (ask the coordinator).

## Start here
1. **V05** is queued as `ready/bh3-pleco-039f496a` (commit 4b4557f5 on `bh3-pleco`; numbers in the BH3 section). Check it landed (`git branch -r | grep bh3-pleco`; `bash scripts/queue-wait.sh bh3-pleco-039f496a` in the background). If `failed/`, read the red test via the curl annotation method in the HANDOFF Traps, fix, requeue. Then stills of pleco / oto on floor, wood underside, glass (no visual check exists yet).
2. **V31**: old-sim schooling / shoaling fish (neon, rummynose, rasbora, harlequin, danio, cpd, barb, guppy, platy) have bend 0, finAmp 1, finCalm 0 in 100 % of live frames and roll sd under 3 deg (measured; heading is fine). Add turn-driven bend (sign follows yaw rate, per-fish phase offset), mild per-fish roll, slow fin-state variation, behind lazy.ts. The pose feed goes through `src/behavior/roam.ts` / `src/render/swim.ts` (FN1's files; FN1 unreachable): the coordinators approved a MINIMAL feed-line edit by you; first `git log` them and `git ls-remote origin 'refs/heads/ready/*'` for an unlanded FN1 entry, and note it in the report. Done = a RENDERED before / after strip of one school (confirm the body looks straight before and bends after; the renderer may add its own tail wave), shown to Nathan in one message through the coordinator.
3. Do not edit `src/render/swim.ts` / `fish3d.ts` beyond that feed, nor lighting or shadow code.

## Ruled out / decided
Kuhli flat head is closed (Nathan "looks good"; sift dip 0.09 / 0.11 stays). Angel fin double count resolved (renderer -25% once; tailSim 0.35 only). Heading of schools is not a problem. Cory glide flex and the floor reposition shuffle are proposed as split lane BT1 (not yours unless the coordinator says). Speed model waits.

## Dogfood
Nathan dogfoods `?scene=bh1&bh`. `.claude/worktrees/bh-dogfood7` is STALE (old combined entry): rebuild from the latest origin/main first. Before any link: verify the port owner (`netstat -ano`, process command line), curl the served `tailSim.ts` or `collide.ts` for a marker, load the page. One message: URL, table "fix | what you should see | where to look", list of what is NOT in it.

## Traps
See the BH3 section "Traps": CI Linux differs from Windows on chaotic sims (multi-seed totals, loose ratios), fail-fast CI hides further reds, the queue can lag 90+ min, tests rewrite `research/behavior/s2/*.json`, a red CI test can be read without gh via the GitHub API annotations, and a worktree hook refuses writes into other worktrees.
