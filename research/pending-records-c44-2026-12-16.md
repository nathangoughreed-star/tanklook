# Pending records (C44, 2026-12-16): holds Nathan's words and scope until the OR-55 repair lets decisions.md and current.json take them

Reason this file exists: `research/chatgpt/current.json` and `research/decisions.md` edits are blocked behind the OR-55 state check (ready/chk44-9a7c5c4f9). Nathan 12-16 (uuid dca0931d-b40f-4ee0-903a-f57390b5626c): "Use an existing authorized pending-record mechanism if necessary, and reconcile once the repair lands." The coordinator moves every row below into decisions.md / requests.md / current.json, then marks this file reconciled.

## D1. R400 edge tint: SHIP (authorization)
- Nathan 12-16 16:14Z, uuid 68bddea5-ab7d-45ef-b89e-40e13885330f: "ship the edge tint fix."
- Scope: lane change on branch r400 (ecfd36cbb): with `noink` on, glass edge lines in `src/render/build.ts` `glassLine()` are drawn in a polished-edge tint (green-blue 0x2f7a66 standard glass, pale teal 0x6fa5ae low-iron, 80% opacity) instead of hidden. Glass lines only; room, stand, ink untouched. Queue entry ready/r400-ecfd36cbb. Pictures: Glass-Box-r400/research/screens/R400/ (round and rect, before/after; copies on origin after landing).
- Not covered: the faint rectangular patch near the front bottom (lane could not reproduce; needs Nathan's scene or a crop); a silicone seam (never existed, not added).
- Status 12-16 16:30Z: queued, not landed. After it lands: live check with a picture.

## D2. OBJ-env-realism-2: environmental visual realism, second attempt (new objective)
- Nathan 12-16 16:18Z? Objective message uuid dca0931d... is the follow-up; the objective itself was typed 12-16 ~16:15Z (message right after 68bddea5, same chat). Clarifying message uuid dca0931d-b40f-4ee0-903a-f57390b5626c.
- Objective (his words, condensed): "Achieve a substantial improvement in aquarium and environmental visual realism, moving away from the current CAD/SketchUp-like appearance toward the realistic architectural and product-rendering aesthetic of the accepted reference images, while maintaining a practical performance and compatibility envelope." Recover the original references, brief, earlier experiments and benchmarks; analyse visual differences; evaluate renderer improvements, substantial changes and hybrid static/precomputed + dynamic rendering; do not constrain to the earlier small budget; consider quality tiers for different hardware; preserve existing functionality and options; produce consistent visual comparisons with performance and loading measurements.
- Authorized: investigation, planning, independent consultation, appropriately bounded exploratory experiments. NOT authorized: architectural replacement, production deployment, paid external services, unrestricted resource expenditure. Consolidated implementation recommendation to him after investigation and independent input (alternatives, expected visual gains, risks, resource implications, recommendation).
- Also: this objective is the practical SWP evaluation; no separate QA campaign, no new workflow infrastructure; keep objective, workstreams, progress, blockers, decisions and next actions in existing records; he judges visuals and makes consequential decisions, does not manage workers.
- Owner: Coordinator 44 (accountable). Route: investigation (WORKFLOW section 2); later builds take plan-and-result.

## D3. Independent consultation boundary (Nathan 12-16, uuid dca0931d-b40f-4ee0-903a-f57390b5626c)
- The automatic ChatGPT PR exchange is authorized only for engineering result reviews and biological research requests beginning RR-CN-1. Environmental rendering research is NOT in scope; do not misclassify it or reuse the RR-CN-1 prefix.
- Use the existing authorized MANUAL route (a card to Nathan: what to send, where, why) unless he expands the automatic exchange. He is considering a bounded expansion for this objective; reconnaissance continues without waiting.
- ChatGPT review state: planned, nothing sent.

## D4. Nitrogen growth classes (Nathan 12-16, uuid dca0931d-b40f-4ee0-903a-f57390b5626c)
- Keep the existing nitrogen growth classes unless stronger evidence shows a change improves accuracy. (R318 lane already keeps them; table classes would be a one-line change plus 12 test re-pins.)

## D5. New findings to log (from lane r387-r318-ship, 12-16)
- R401 plant picker inconsistency: default picker offers buce at 80 F with no note while "Show plants that fit" greys it out.
- R402 temperature discrepancy: top bar reads 75 F while the target is 80 F in the pictures; cause unchecked.
- R403 rockBudget (goldfish-palace) test times out on this PC, also on main.
- Priority: below the realism objective; one at a time per the owed-work order.

## D6. Merge-train integration blocker (shared)
- 12-16 15:27-16:15Z: three red train runs, each one bad entry costing a slot of 15-20 min: seven of the coordinator's own docs entries (invalid state names), R267 Stage 0 (typecheck), a superseded QA40 entry. Train healthy; the 10-minute cron continues the queue. R396 failures were a requests.md row conflict (retry 3aa6dbf50). Resolution: bad entries failed out; good entries wait for the next batches. Verify they land.

## D7. Objective history and direction (Nathan 12-16, message after the recon; uuid recorded at reconcile)
- History: "Yesterday we experimented with making the aquarium and scene look more like the reference images discussed with ChatGPT in the Environmental Realism & Performance Brief. I explicitly identified those images as the appearance I wanted. The results were disappointing and did not adequately realize that vision." (12-16, objective message uuid 68bddea5-ab7d-45ef-b89e-40e13885330f.)
- Reference images re-supplied 12-16 (five, kept out of git, third-party): C:\Users\nreed\Glass-Box-refs\env-realism-2\ (package-1\ holds the labeled consultation package: ACCEPTED-TARGET-1..5, OURS-side-by-side x2, recon.md, PROMPT.txt).
- Direction 12-16: two parallel tracks: (1) prepare the manual ChatGPT consultation exactly as planned (five accepted references labeled as targets, recon, two side-by-sides; Claude's read of the references presented as a hypothesis to challenge; seven approach families and ten questions in scope); (2) start performance-measurement groundwork now (cold-link/load timing and GPU cost baseline under repeatable conditions). Investigation stays separate from deployment/default decisions; any build that materially changes rendering direction returns through the normal recommendation and review route. No further owner decision needed now.
- Status: recon on main (research/programs/env-realism-2/recon.md); consultation card 1 on main, review state PLANNED (nothing sent; manual); baseline lane running on branch er2.

## D8. Nathan's two question-sheet answers, 12-16 16:45Z (sheet; relayed by SWP/QA; claim pending a snapshot refresh)
- R167 (event D-20261216164518-a5dhge), "which parts look too much like other tools": "The dark blue color pallate stands out the most, but also the rounded filter buttons and small capital labels. I think we should get a sort of A/B test going and allow you and chatgpt to brainstorm some layout ideas and artistic choices that retain all user-friendliness and professionalism while mixing up styling choices." Reading: styling alternatives to compare, no change to the live look. ChatGPT brainstorming goes by the MANUAL route (the automatic exchange does not cover it). Priority: below the environmental realism objective; one at a time. Logged as R404, backlog.
- R279 (event D-20261216164518-cw7rj7): "is there a reason our danio model doesnt bend nearly as much as the pictures from the actual source above it?" A question back, NOT a keep or drop verdict: R279 stays open. Lane r279q investigates (frame spacing 0.18 s source vs 16 ms ours first; picture research/behavior/loco/lab/strip3-d40.png); then a follow-up with a picture and the verdict question via cc-question.mjs put, "follows": D-20261216164518-cw7rj7.
- Deferred by Nathan, no note, do not act or re-ask: R168-Q2 (the name), R189-Q2 (planner or designer first).

## D9. Consultation 1 received; direction after it (Nathan 12-16, message with the ChatGPT consultation attached)
- Received: ER2_Independent_Technical_Consultation_2026-12-16.md (copy: research/programs/env-realism-2/consultation-1-response-chatgpt-2026-12-16.md). Review state: completed (manual, INFO; advice not a gate). Nathan: "no separate submission confirmation is needed."
- Nathan: "Reconcile its findings into the investigation and experimental strategy. In particular, take seriously the proposed comparison between a dedicated lightweight room shader and a bounded room-only physically based material path, together with cached spatial lighting. I want a substantial, coherent visual improvement, not merely another series of small cosmetic adjustments. Establish the achievable quality and measure its cost before prematurely eliminating promising approaches. Continue the baseline measurements and authorized bounded experimentation. Bring forward material scope or architectural decisions when genuinely necessary. Preserve existing renderer functionality and the applicable implementation, visual acceptance and deployment gates."
- Effect: a narrow experimental exception to the closed "PBR rewrite" policy: isolated room-only prototype, own flag, off by default; not a replacement. Reconciled strategy: research/programs/env-realism-2/strategy.md.
