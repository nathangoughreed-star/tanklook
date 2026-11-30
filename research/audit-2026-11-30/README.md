# Full sweep 2026-11-30 (Coordinator 27)

Nathan 2026-11-30: "do a sweep/audit for unfinished, unstarted, uncomitted, or unpushed work... I dont want anything to go unchecked".

Three read-only Sonnet sweeps, with the key items re-checked by C27. The raw tables in this folder:
- `chats.md`: every unarchived TankLook chat, classified as A (waits on Nathan), W (unfinished), R (running) or D (done).
- `git.tsv`: every worktree, with dirty file count, commits ahead and cherry+ (patches not on main).
- `remote-branches.tsv`: pushed branches with patches not on main.
- `requests.md`: every open row of research/requests.md, classified.

At sweep time, live was build 3293 and main was 3450–3451. Nothing merged after 3293 is live; the deploy runs cancel each other while main moves.

## 1. Waiting on Nathan (TankLook)
| Item | Chat | Needed |
|---|---|---|
| R227 pause fish batches b12+ and freeze RR stages 3-6 | Product evaluation | decision |
| EV1-EV5 lanes (R222-R226) | Product evaluation | which to start |
| R230 price history (+ gear in weekly sweep?) | C27 | scope |
| FP1 fish fix port (R218): 25 port sheets, 6 commits on origin/claude/fp1-fish-fix-port-07235e | FP1 | review sheets, then merge |
| HS2 driftwood: build-speed worker next? relief fx on? spider/redmoor thickness | HS2 | yes/no each |
| Fix 4 depth-rule fish: bala shark + cherry barb at the median? (files uncommitted until he says) | Fix 4 held fish | answer |
| b12: copperband snout look; naso female model | b12 + pictus | review |
| RR: first RR sheet; RR3 candidate room photos (origin/claude/rr3-refs) for R219 | Fish tank cartoony / RR3 | review |
| Behavior design slice: "Are these five the right test fish?" | Behavior design slice | answer |
| LV1: which tank was the "wrong" angelfish tank | LV1 | answer |
| Bowfront: label 30.2 x 15.2 in as "inside"? | Bowfront volume | yes/no |
| WC1: two non-empty orphan worktrees (dx3-base, u2-base) + B list | WC1 | decide |
| PF1: the 3 fps tank file + device | PF1 | send file |
| Shrimp claw animations: new shrimp models need ChatGPT sheets with arm pivots | Shrimp claws | sheets or defer |
| R7 tile name, R9 scene JSON, R166 competitor dogfood notes, R205/R206 b11/b12 sheet queues, R208 behaviour answers | requests.md | answers |

## 2. Merged, not live (deploy blocked until a run finishes green)
Everything at builds 3294-3451. That includes: the driftwood fix and HS2 rounds, RR3/RR4, GZ1, PF1 fix 1, CI1 sharding and test fixes, the price sweep 11-30, LM1, PG1 units 1-4, the BH stack (S2-S5, lazy-load, clips, R208b) and the kuhli fixes.

Merged at or below 3293 with no live check recorded (overdue): R8, R21, R23, R25, R30, R32, R33, R34, R143, R158, R164, R185, R186, R194, R197, R198, R199, R209, R211.

## 3. Unfinished work in git
**Recent, still wanted:**
- FP1 (6 commits): waits on Nathan's sheet review.
- PF1 fish LOD 9fcefacb and plant-LOD assessment (+3 on origin/claude/pf1-frame-rate-bd6c54): parked by PF1. Fish LOD gives -11% triangles; it needs a look-unchanged check, then merge.
- origin/sweep/bichir-gulp-2026-11-27 (+1): R145 air-gulp port. R145 is on main (4dd792c9); check it is superseded.

**Superseded by decision, kept as backup only:**
- Glass-Box-fishmerge (fish-merge-45): 351 dirty art files and 6 unpushed commits. C26 ruled "do NOT merge". FP1 ports its fixes instead.
- origin/claude/ocellaris-b7-fix and origin/fish-fixes-pre-b7: FP1's sources.
- The kind-bhabha worktree: 38 dirty fin-opacity art files.

**Paused by rule:** fervent-agnesi-dabc03 (R147 colour forms, 8 unpushed commits, 82 dirty files). Memory no-colour-forms-yet: wait until all base models are approved.

**Unpushed local commits from 11-24/25:** these need an owner check: superseded, or lost work?
- awesome-volhard-f67d0f: 6 patches. "Shader sheen scales with paint brightness". Dirty fish3d.ts.
- intelligent-pike-038994: 9 patches. "species.json aspects for 16 b6 fish".
- cranky-borg-04a29e: 5 patches. "CPD fins hue fix".
- glbfish-e5: 4 patches. Panda cory aspect.
- e5-landmarks-37dd7d: 25 dirty files, oscar art.
- exciting-engelbart-800558: 4 patches. "Onboarding checklist: build-B photo model".
- vf2b-base: 3 patches. "VF2-B S4: water surface mirror on by default".
- Glass-Box-vf-a: 2 commits plus 6 dirty render files. VF1, on origin as sweep/vf-a-shader.

**Older (11-12 to 11-18):** 42 pushed branches with unmerged patches, plus about 12 local-only branches from October. Mostly proof shots, HANDOFF notes and superseded lanes. Listed in `remote-branches.tsv` and `git.tsv`.

**Shared folder (`Glass Box`, detached HEAD):**
- Modified: research/hv-pair-severity.md, source-baseline.json and source-coverage.md, from another chat's HV work.
- 45 untracked prompts/*.md lane briefs that are not on main.
- handoff/chatgpt-batch1 (674 files) and chatgpt-ember.
- scratch/, x/, agentC/ and aquascape/ (a nested clone).

**Stash:** one, from 2026-10-19 "autostash" (plant3d.ts, scene/items.ts, starter.ts). Old.

**Cleanup:**
- 15+ clean merged worktrees.
- About 60 leftover Glass-Box-* / gb-* folders with no .git.
- 22 broken scratchpad worktrees in AppData temp. Two of them (pp, rk1) hold one local-only commit each, from October.

## 4. requests.md hygiene
- 27 rows are stale: their status says not merged or not started, but git shows the work on main (R145, R148, R150-R156, R161-R163, R165, R169, R172-R174, R176-R178, R182, R204, R212, R228, and others).
- 21 done rows still sit in the Open table.
- R147 is used twice.
- R142-R151 and R201-R230 sit below the "Closed" header.

Each row is listed in `requests.md` here.
