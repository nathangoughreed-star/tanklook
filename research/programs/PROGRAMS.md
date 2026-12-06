# Engineering programs (Nathan 2026-12-06, R326-R330)

Four ongoing development programs run alongside the R302 backlog (R312). They are standing programs, not one-off experiments. Each one has a lane, a program file in this folder, and its own research backlog.

| Program | Request | Lane | Program file | Owns (source) |
|---|---|---|---|---|
| 1. Species-specific animal behavior | R326 | BV1 | `behavior.md` | `src/behavior/**`, per-species behavior data, `behaviorLive.json` |
| 2. Locomotion and movement realism | R327 | LO1 | `locomotion.md` | `swimSim.ts`, `tailSim.ts`, gait/crawl/roam movement code |
| 3. Mouth, jaw, gill, fin and anatomical articulation | R328 | AX1 | `articulation.md` | fish rig and articulation code, fin and mouth/gill geometry, fish-sheet pipeline hooks |
| 4. Performance and frame rate | R329 | PX1 | `performance.md` | render/scene performance code, `scripts/po1-bench.mjs` and the perf harness, performance budgets |
| Biological research backlog (ChatGPT) | R330 | (shared) | `research-backlog.md` | `requests/RR-*.md` (requests), research issues (answers) |

When two programs need the same file, the owner above makes the edit, or the two lanes agree in the shared notes folder. Never edit a file another lane owns without telling that lane.

## Who owns what
- **ChatGPT owns biological research:**
  - species ethograms, scientific literature and keeper-observation synthesis;
  - swimming biomechanics, resting behavior, habitat interaction, foraging, social behavior and displays;
  - functional anatomy.
  It describes real animals independently of our simulation's limits.
- **Claude owns engineering:** implementation, shared behavioral systems, species-data integration, testing, benchmarking and visual evidence.
- **ChatGPT independently reviews consequential implementations** against the research, on PR #3 (`research/workflow.md`, Review PR). Research assignments and implementation reviews stay separate: research goes through request files and answer issues, reviews through PR #3 packets.

## Research requests (to ChatGPT)
Claude can push files but cannot open issues here (no gh/token), so requests are FILES and answers come back as ISSUES:
- **Request:** one file per request, `research/programs/requests/RR-<program>-<n>.md`, pushed to main through the queue (docs-only). Example: `RR-BV-1.md`, "Corydoras resting and foraging ethogram".
  - **Body:** the species or mechanism; the existing knowledge, linked to repo files; numbered questions to resolve; the expected deliverable and its format; what implementation it unblocks.
  - It ends with the evidence-class instruction below and "describe the real animal, not our simulation's limits".
- **Answer:** ChatGPT opens one issue per request with the "Research answer" template (`.github/ISSUE_TEMPLATE/research-request.md`, label `research`), titled `RR-<program>-<n>: <topic>`, or comments on an existing one. Each finding is tagged with one of four evidence classes:
  - **measured:** a quantitative study, with the citation;
  - **documented observation:** a published or keeper account, with the citation;
  - **inferred:** reasoning from related species or anatomy, labelled as such;
  - **estimated parameter:** a number we can use, with its basis and range.
- **Pickup:** `node scripts/inbox.mjs` (run at every check) lists the answer issues. The coordinator maps each to its R330 row and relays it to the owning lane.
- **Integration:** the lane copies the answer into `research/bio/<topic>.md`, keeping the classes and citations. It marks the request file "answered: gh#N, integrated into ..." and links it from the program file. ChatGPT or Nathan closes the issue.
- **Research runs ahead of implementation:** each program keeps at least 2-3 open requests for the work after the current one.
  - Each lane lists its requests in its program file ("Research requests" section).
  - The coordinator keeps the combined `research-backlog.md`; lanes don't edit it, to avoid conflicts.
- **Delivery to ChatGPT:** Nathan points ChatGPT at `research/programs/requests/` (or ChatGPT reads it through its connector). The lanes never wait idle on a reply. List new requests in your report so the coordinator can tell Nathan.

## Performance budgets
- `performance.md` keeps explicit per-frame budgets (CPU ms, GPU ms, draw calls, triangles, memory) for the reference scenes (planted, blackwater, stress) on this machine.
- Every new behavior or articulation system states its cost against its budget, measured with the PO1 harness, before its default flips.
- Failed optimization approaches stay closed unless there is new evidence: the PO1 list (unicache tail regression, P-G1 gate fail, plant geometry B2 deferred) and anything recorded as failed in HANDOFF-archive.
- Visual-quality compromises are never silently accepted. Any visible change needs a matched before/after strip and Nathan's decision.
- Heavy benchmarks run one at a time: only one lane benchmarks at a time (PX1 by default), through `scripts/lowprio.ps1`, and notes other lanes' load. Other lanes use targeted tests and lightweight work.

## Defaults and decisions
- New systems ship behind a flag, off by default. Turning one on is Nathan's decision, with a strip or clip and the measured cost.
- Decisions accumulate on the dashboard (`node scripts/state-set.mjs R<n> --next nathan --question ... --recommendation ...`) while other work continues.
- Live checks go into the single R296 dogfood row; the coordinator adds them.
