# Lane PG1: plant fit gate (R228)

Nathan 2026-11-30:
- "I want to eventually be able to gate plant options by 'recommended for this tank' or not based on the light, ferts, and co2 injection. As the fish are, these should be a toggle-able gates like a 'show plants that fit' and also drive the eventual generation."
- "the way I envision it is that you can toggle in the plants menu whether you are open to using CO2 and/or ferts and you can show plants that do fine without them or need them."
- "differentiate between liquid ferts and things like root tabs."

Start from `research/plant-response-matrix.md` (build 3374). It holds:
- the tank-level light -> CO2 -> ferts balance table
- a per-plant table for the 24 aquatic library plants
- the four gate states, the menu toggles, and the diffs vs `src/scene/lightneeds.ts` (section 5)

Its rows are DRAFT from hobby consensus.

Read first: HANDOFF.md "Start here" (grep by section, never whole), the matrix, `src/scene/lightneeds.ts`, `src/scene/plantfit.ts`, and how the fish "fits" gate and toggle work in the Animals menu (match its pattern and wording).

## Units (each reported to the coordinator, Coordinator 27, with its sha)
1. **Source every matrix row.** Two or more pages per plant, URLs recorded, CL1-style (sources list in section 6.11). Flag where the sources disagree with the draft.
2. **Data and gate.** Add the new fields to lightneeds.ts: light floor / thrive / algae-over PAR, CO2 need, liquid ferts vs root tabs, substrate. Add the gate to plantfit.ts. Unit tests cover the four gate states.
3. **Plants menu.** Toggles for "open to CO2" and for liquid ferts and root tabs, kept separate, plus "show plants that fit", like the fish gate. Verify on screen and send Nathan screenshots in your chat.
4. **Generator.** The tank generator reads the same gate, so generated scapes only use plants that fit.
5. **Later, not this lane:** wrong-tank looks as parameters on the procedural plants (section 6.6). These go with the GR growth lanes.

## Rules
- The gate does NOT go live (no default-on filtering) until lane LM1 (R229, lighting model check) reports, because the gate rests on our PAR number. Units 1 and 2 can run now. Unit 3 can be built behind its toggle, off by default.
- Own worktree and branch. Push after every commit; the coordinator merges.
- `npm run build` plus your own tests before each push. Never the full vitest locally.
- Sonnet subagents only. US units.
