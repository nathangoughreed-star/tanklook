# STATUS (generated; do not edit by hand)
Generated 2026-12-03T20:55:24.079Z by `node scripts/status.mjs`. Source revision: origin/main eaf3eecd (Build 4291). Live: build 4284 (f2035c71, 2026-12-03), 7 commit(s) behind main.
Git and the deployed version.json are authoritative. Only pushed branches and commits are visible here. Rules: `research/workflow.md`.

## Merge queue (from GitHub)
- ready/ (waiting to land): 8
  - ready/c33-coord-3be0661b @ 3be0661b (2026-12-03): Lane registry: state vocabulary (executing / background-job / dependency-blocke...
  - ready/c33-coord-5640a024 @ 5640a024 (2026-12-03): Lane registry refresh and Nathan's 12-03 authorizations (CC1 finish, PF2 resume...
  - ready/c33-coord-5f36434a @ 5f36434a (2026-12-03): Permanent standing execution policy (Nathan 2026-12-03): workflow.md, CLAUDE.md...
  - ready/infallible-moser-ecec2f-3b039d60 @ 3b039d60 (2026-12-03): Control Center moves to its own local repo: TankLook keeps only the YourArium a...
  - ready/infallible-moser-ecec2f-957fb6db @ 957fb6db (2026-12-03): Control Center YourArium side: lane-state vocabulary (state + verified, coordin...
  - ready/infallible-moser-ecec2f-ec9748a7 @ ec9748a7 (2026-12-03): Merge remote-tracking branch 'origin/main' into claude/infallible-moser-ecec2f
  - ready/la1-lazy-anatomy-31a9252f @ 31a9252f (2026-12-03): Revert A3 lazy anatomy (R287): round-2 cold A/B shows no benefit; keep cold-ab ...
  - ready/la1-lazy-anatomy-50f525d6 @ 50f525d6 (2026-12-03): LZ1 writeup: round-2 result and revert verdict
- failed/ not on main: 40 of 61 failed/ entries (the rest are already on main). Newest 12 (reason: the entry's CI run or `scripts/queue-wait.sh`; commit subject shown):
  - failed/amazing-cray-df51a3-01b97648 @ 01b97648 (2026-12-03): V18 hybrid (fx absorb, still off by default): path-dependent in-scatter veil ad...
  - failed/amazing-cray-df51a3-15df0b6a @ 9acb247e (2026-12-03): queue failed: amazing-cray-df51a3-15df0b6a
  - failed/amazing-cray-df51a3-614f3cdb @ 614f3cdb (2026-12-03): V18 hybrid sheet: re-shoot the clear community ON row (it had drawn an empty ta...
  - failed/amazing-cray-df51a3-6c19c76e @ d6ad15d2 (2026-12-03): queue failed: amazing-cray-df51a3-6c19c76e
  - failed/amazing-cray-df51a3-ad2ace65 @ ad2ace65 (2026-12-03): V18: depth absorption (hybrid) on by default; GPU within noise (+-0.5 ms, 60 al...
  - failed/amazing-nash-aeb5f1-323be1de @ 4b30415f (2026-12-03): queue failed: amazing-nash-aeb5f1-323be1de
  - failed/jovial-borg-677b37-2329372c @ f526fbbf (2026-12-03): queue failed: jovial-borg-677b37-2329372c
  - failed/jovial-borg-677b37-f00ffae9 @ 3580434d (2026-12-03): queue failed: jovial-borg-677b37-f00ffae9
  - failed/pf3-a6a-6d9bcb38 @ 9c70373c (2026-12-03): queue failed: pf3-a6a-6d9bcb38
  - failed/wi1-final-31afbc13 @ bd6eec6f (2026-12-03): queue failed: wi1-final-31afbc13
  - failed/wk1-plant-worker-cleanup-1d611d97 @ ab366124 (2026-12-03): queue failed: wk1-plant-worker-cleanup-1d611d97
  - failed/amazing-cray-df51a3-01075c31 @ 01075c31 (2026-12-02): V16: cap stone embed sink at 6 mm (35 mm sunk stones drew black hatch streaks o...

## Open requests (research/requests.md; stage computed from git + deploy)
Stage counts: held 9, live 12, unverified (no sha; lane not in lanes.json) 109, verifying 4, proposed 1. Benchmark/review status: see Next step and the lane's research/chatgpt writeup.
| ID | Ask | Lane | Stage | SHA / branch | Next step |
|---|---|---|---|---|---|
| R7  | Name for the Habitat check tile (alternatives: Animal wellbeing, Welf... | - | held | - | waits on Nathan; 2026-11-30 sweep: Nathan 2026-11-30: stays waiting |
| R25  | Suction-cup gear sticks only to glass (moves off a 3D background to a... | GM8 | verifying | a53ba72f | shots reviewed (after-rock-34, -34r); not verified: manual drag in the live UI, 3D backdr... |
| R28  | Species care levels: audit all 108 with 2-3 cited sources each; Natha... | CL1 | held | - | started by Nathan from the card; pilot of 10 first with cost per species; betta = 2 is cu... |
| R30  | Glass solver in the custom tank maker: thickness per pane / one thick... | GS1 | verifying | bff407be | engine only; method research/design/gs1-glass-solver.md; UI in shell step 3 |
| R149  | Glass check for polygon tanks, not just boxes: Nathan asked "why is t... | - | held | - | raised in the GC chat (lane GC, 881a2469 on main); solver box-only today: src/scene/glass... |
| R166  | Nathan dogfoods the competitors: what he likes vs finds annoying or l... | (Nathan 2026-11-26, coo... | held | - | sheet ready; waiting on Nathan |
| R181  | Six local branches with committed work never pushed, triaged in resea... | (unshipped-work sweep c... | held | - | 2026-11-27: items 2 (vigilant-cori, 9272bc47) and 5 (tl1, de17c5ab) merged; items 1 (R145... |
| R202  | Full species onboarding (R141 procedure, research/species-onboarding.... | SO1 fresh/brackish (12)... | verifying | a82b77dc | models in b11 (local_33218f68, branch claude/unruffled-pike-9ae74f); model-versions recor... |
| R208  | Species behavior research: Nathan gathers keeper-style behavior write... | Nathan + C25 (research ... | held | - | waiting on Nathan's first answers. 11-28 Nathan: "We dont need the behavior to fit into o... |
| R227  | DECISION for Nathan (eval 2026-11-29): pause fish batches b12+ and fi... | Nathan | held | - | waiting on Nathan; 2026-11-30 sweep: Nathan 2026-11-30: CONTINUE the fish batches (no pau... |
| R229  | Lighting model check (Nathan): "we should probably revisit our lighti... | Nathan | held | - | LM1 report merged 11-30 (72aacfba, research/light/lm1-check.md): model reads low (median ... |
| R274  | Turn the two existing fx flags ON by default: `relief` (rock and wood... | FD1 | held | - | measure GPU/CPU delta of both flags together with alternating frames; first-tank size; cl... |
| R265  | Substrate designer lags while dragging (Nathan 12-02): "when trying t... | TV1 | verifying | 99206175 | Nathan: try the dish on live; dish vs tank colour matches at the same viewing distance (c... |
| R250  | PARKED IDEA (Nathan 12-01: "lets just save this as an idea for future... | - | proposed | - | parked |

## Decisions needing Nathan
- W13: GS1: should 'auto' glass on existing tanks use the solver (rimless would draw thicker)? (recommendation: yes for custom tanks; commercial = real product thickness where known, else keep today's auto)
- R7: Name for the Habitat check tile (alternatives: Animal wellbeing, Welfare)
- R8: Hoses enter the cabinet through the back panel (audit #31)
- R9: Weird substrate bug round rock bases, in HIS tank (audit #3)
- R28: Species care levels: audit all 108 with 2-3 cited sources each; Nathan approves changes
- R166: Nathan dogfoods the competitors: what he likes vs finds annoying or lackluster in UI and overall experience. Sheet: res...
- R208: Species behavior research: Nathan gathers keeper-style behavior write-ups from ChatGPT (fixed headings, no percentages:...
- R219: More reference photos of real tanks in real rooms (forwarded by lane RR3, paraphrased: we only ever compare against the...
- R227: DECISION for Nathan (eval 2026-11-29): pause fish batches b12+ and fish polish (27% of commits since 10-30; two agents ...
- R229: Lighting model check (Nathan): "we should probably revisit our lighting model and make sure it agrees with some kind of...
(Authorizations: `research/decisions.md`. A recommendation is not an authorization.)

## COORDINATOR-REPORTED, NOT VERIFIED (hand-edited research/chatgpt/lanes.json, last updated 2026-12-03 21:00 UTC (C33; state vocabulary added))
Unpushed local work and lane ownership as the coordinator last wrote them. Nothing here is checked against git.
| Lane | Title | Owner chat | Status | Unpushed local work |
|---|---|---|---|---|
| PF2 | perf A1 viewer, A2 lighting, A4 retention harness | PF2 chat | RUNNING (resumed 20:40 UTC): A1 viewer,... | branch claude/amazing-robinson-f1b08e (local state coordinator-reported) |
| LZ1 | A3 lazy fish anatomy (R287) | LZ1 chat | RUNNING (authorized 20:40 UTC): ONE bou... | branch claude/determined-feynman-9a3596; raw data to research/chatgpt/data/LZ1-cold-ab-round2/ |
| BH5 | danio pulse-turn round 2 (flag ?pulse, off by default) | BH5 chat | merged (bh5-pulse-r2-c6671b23); idle | - |
| QU1 | merge-queue + deploy | QU1 chat | IDLE: Phase B live; deploy artifact fai... | - |
| BX1 | pinned-core benchmark harness, A/A noise validation | BX1 chat | DONE: harness merged (perf-harness-87ce... | - |
| WF1 | three-party workflow (inbox, STATUS, decisions, evidence st... | WF1 chat | DONE: workflow, STATUS, decisions, evid... | - |
| VW | V16 stone sink cap + V18 depth absorption on by default (R2... | VW chat | DONE: V16 stone-sink cap + V18 absorpti... | - |
| VP2 | V06 plant stem variation default 2x | VP2 chat | DONE: V06 plant variation default 2x me... | - |
| CC1 | Control Center V1 (cross-project dashboard, own local repo) | CC1 chat | Control Center V1 built, browser-tested... | viewer lives in a separate local repo with no remote (private); only status.mjs --json goes to TankLook |
