# STATUS (generated; do not edit by hand)
Generated 2026-12-15T21:15:39.686Z by `node scripts/status.mjs`. Source revision: origin/main 80d32080 (Build 5785). Live: build 5779 (9dbb16b3, 2026-12-15), 6 commit(s) behind main.
Git and the deployed version.json are authoritative. Only pushed branches and commits are visible here. Rules: `research/workflow.md`.

## Merge queue (from GitHub)
- ready/ (waiting to land): 1
  - ready/youthful-mclaren-b5d5bd-768be2bd2 @ 768be2bd2 (2026-12-15): Merge origin/main into QA40 branch (keep R389 kit price span and my System Eval...
- failed/ not on main: 76 of 98 failed/ entries (the rest are already on main). Newest 12 (reason: the entry's CI run or `scripts/queue-wait.sh`; commit subject shown):
  - failed/price-sweep-2026-12-14-6537f56ef @ e77a98e74 (2026-12-15): queue failed: price-sweep-2026-12-14-6537f56ef
  - failed/worktree-agent-aad7dbef06b8f8c6a-3c7616cc6 @ 10a04da29 (2026-12-15): queue failed: worktree-agent-aad7dbef06b8f8c6a-3c7616cc6
  - failed/worktree-agent-aad7dbef06b8f8c6a-497825030 @ c9492fe16 (2026-12-15): queue failed: worktree-agent-aad7dbef06b8f8c6a-497825030
  - failed/worktree-agent-aad7dbef06b8f8c6a-4b88b4859 @ 09a5d0565 (2026-12-15): queue failed: worktree-agent-aad7dbef06b8f8c6a-4b88b4859
  - failed/youthful-mclaren-b5d5bd-356dd0cf0 @ 9d978db80 (2026-12-15): queue failed: youthful-mclaren-b5d5bd-356dd0cf0
  - failed/youthful-mclaren-b5d5bd-8656c5a97 @ 13253dd1d (2026-12-15): queue failed: youthful-mclaren-b5d5bd-8656c5a97
  - failed/youthful-mclaren-b5d5bd-e1692c009 @ d7d471cb2 (2026-12-15): queue failed: youthful-mclaren-b5d5bd-e1692c009
  - failed/price-sweep-2026-12-14-d04cae5de @ ef1b1251b (2026-12-14): queue failed: price-sweep-2026-12-14-d04cae5de
  - failed/price-sweep-2026-12-14-ff6909fcd @ c05658f0e (2026-12-14): queue failed: price-sweep-2026-12-14-ff6909fcd
  - failed/worktree-agent-a1e22b442c5e8ec88-74bfa8245 @ e88c9d89f (2026-12-13): queue failed: worktree-agent-a1e22b442c5e8ec88-74bfa8245
  - failed/worktree-agent-a38da31f48dd7d0b4-887b4322d @ da7c19a0f (2026-12-13): queue failed: worktree-agent-a38da31f48dd7d0b4-887b4322d
  - failed/worktree-agent-ad65b63fc8a97a15f-378a999bf @ ac1ec137c (2026-12-13): queue failed: worktree-agent-ad65b63fc8a97a15f-378a999bf

## Open requests (research/requests.md; stage computed from git + deploy)
Stage counts: held 17, live 18, unverified (no sha; lane not in lanes.json) 178, verifying 5, implementing 17, proposed 12, approved 3. Benchmark/review status: see Next step and the lane's research/chatgpt writeup.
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
| R304  | B-5 growth preview cannot leak into Save/Share/reload; undo marks as ... | - | proposed | - | SG3 starts after SG1 queues (both edit store.ts undo internals) |
| R323  | B-25 result-card fix buttons + "Make it mine" opens the next undone s... | FM1 | held | - | assigned 12-06 after R316 |
| R347  | DQA-03B step 8b (QA12, single run, probable): after the edited retry,... | - | held | - | opened 12-09 by C38; repeat run queued behind QA13 (one browser job at a time); 12-09 QA1... |
| R348  | DQA-04C observations split from R346 (QA13 found a different cause): ... | - | held | - | opened 12-09 by C38; repro queued behind R347 (one browser job at a time); 12-09 QA14 rep... |
| R350  | Animate the CO2 diffuser mist (src/render/gear/co2.ts draws 60 static... | BB1 | held | - | behind flag ?co2mist, default OFF; before/after pictures and a short clip-strip to Nathan... |
| R354  | Rooted plant can be added to a tank with no substrate (it stands on t... | Nathan | held | - | ON HOLD: Nathan to revisit later (what the app should do is his decision; options to pres... |
| R297  | (renumbered 12-04 from a duplicate R275; SB2, see HANDOFF-archive) Su... |  | proposed | - |  |
| R278  | Sand grain material + surface-to-cross-section seam (SB4, continues S... |  | approved | - |  |
| R282  | A6a (PF3, perf; ChatGPT spec `research/perf/chatgpt/YourArium-A6-Scen... |  | proposed | - |  |
| R283  | A6b (backlog, measurement-gated after A6a): skip no-op builds via an ... |  | proposed | - |  |
| R284  | A6c (backlog, profile first): Store maintenance chain (`store.ts` ~25... |  | proposed | - |  |
| R285  | A6d: `gearSelBox` material disposal leak. Fold into PF2 / A4 retentio... |  | proposed | - |  |
| R286  | P-G1 (backlog, measurement-gated): plant index-only growth GPU experi... |  | proposed | - |  |
| R279  | Flagged pilot: short pulse turns for danio-type fish replacing the ra... |  | proposed | - |  |
| R292  | PF2-A1 (ChatGPT audit, Nathan approved): viewer draw skipped redundan... |  | approved | - |  |
| R293  | PF2-A2: lighting computed once per draw. HELD: `setLightUniforms` 0.0... |  | held | - |  |
| R294  | PF2-A4: retention harness + multi-build A/B scripts (`scripts/perf-re... |  | proposed | - |  |
| R295 gh#1 | PF2 A4 retention attribution (owner-approved gh#1 7411988344; continu... |  | approved | - |  |
| R296  | Dogfood and check these (single bundled task, Nathan 12-04: no per-it... | C33 | held | - | Nathan dogfoods on tanklook.com and reports only what looks wrong; R299 (Haiku assistant,... |
| R301  | Operational state: static lanes.json, derived execution state, state-... |  | proposed | - | PR#3 review 7421615293 (12-04): stale-retry + cross-field findings fixed in 9ad3b7d83 (la... |
| R302  | Audit sprint (8 Fable lanes, read-only): docs research/sprint-2026-12... |  | proposed | - |  |
| R392  | Bubblers as standalone equipment with different ends (Nathan 12-02: "... | RC1 | verifying | f1a7d6e8 | built, not on main; recovery after R318 |
| R393  | Offline mode (Nathan: "Does the tanklook app run without internet? If... | C42 | held | - | waiting on Nathan (optional) |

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
- R350: Animate the CO2 diffuser mist (src/render/gear/co2.ts draws 60 static spheres) with the same GPU-animated stream approa...
- R354: Rooted plant can be added to a tank with no substrate (it stands on the bare glass floor). Nathan 12-11 (phone, live): ...
- R393: Offline mode (Nathan: "Does the tanklook app run without internet? If it doesnt now could we build an offline mode? Wha...
(Authorizations: `research/decisions.md`. A recommendation is not an authorization.)

## LANE REGISTRY (static: research/chatgpt/lanes.json, identity and ownership only)
A lane's execution state is observed (session activity, background jobs, dependency watchers), never hand-kept; intent is in current.json.
| Lane | Title | Owner chat |
|---|---|---|
| PF2 | perf A1/A2/A4 (R292-R295) | PF2 chat |
| LZ1 | A3 lazy fish anatomy (R287) | LZ1 chat |
| BH5 | danio pulse-turn round 2 (flag ?pulse, off by default) | BH5 chat |
| QU1 | merge-queue + deploy | QU1 chat |
| BX1 | pinned-core benchmark harness, A/A noise validation | BX1 chat |
| WF1 | three-party workflow (inbox, STATUS, decisions, evidence st... | WF1 chat |
| VW | V16 stone sink cap + V18 depth absorption on by default (R2... | VW chat |
| VP2 | V06 plant stem variation default 2x | VP2 chat |
| CC1 | Control Center V1 (cross-project dashboard, own local repo) | CC1 chat |
| AI1 | assistant: plan-backed Haiku bridge (R299) | AI1 chat |
| PO1 | perf + visual Pareto pilot (R300, gh#5) | po1-pareto |
| LM2 | light model tuning vs Seneye PAR (R229) | lm2-light-tuning |
| HN1 | R313 B-11 predation not-researched + B-22 guards/notes | HN1 chat (C35) |
| PE1 | R314 B-13 substrate identity + B-12 plant eaters | PE1 chat (C35) |
| PR1 | R315 B-16 per-line price override | PR1 chat (C35) |
| FM1 | R316 B-24/B-27 checklist remount + B-26 nearEmpty | FM1 chat (C35) |
