# QA10 / R344 - QA-004: per-component equipment disclosure in the Discover preview (2026-12-09)

## Asked vs done
Asked: replace the generic "Changes Equipment and settings that go with it" row with a per-component before -> after disclosure derived from the final confined proposal, no new scope or purchase policy.
Done: new `src/ui/discover/gearDiff.ts` (`gearLines(before, after, facts)`), diffing the tank Apply will actually write (`previewProposal`) against the project. One line per changed component: light, each filter, each heater, every other tech row (CO2, fertilizer, skimmer ...), plant feed, lid, tank product, stand, feeding. Unchanged gear gets no line. Each line carries status from existing data: `Must use` (facts.mustUse), `you have it` (unit/light `owned`), `to buy, about $N` (facts.toBuy, the existing BuyLine costs). Product names come from the gear catalogue. Wired into `src/ui/discover/logic.ts` (toPreview), `src/ui/ab/logic.ts` (makePlan, same defect) and `src/shell/discover.tsx` (gear rows print as written; gallery cards say "+N more" past 3 rows). The generic row is gone. No scope, lock or purchase policy changed.

Live example (build of this branch, whole tank, 20-long fixture): `Light: 2 x flat light, 0 W -> led light, 10 W (to buy, about $109)`, `Filter: Tetra Whisper IQ 20 ... -> Tetra Whisper PF20 ... (to buy, about $28)`, `Heater: AQUANEAT ... 100 W -> Tetra HT30 ... (to buy, about $18)`, `Plant feed: low -> co2 (to buy, about $230)`. Plants-only (QA7 gate): no equipment line at all (rows: adds / removes plants only).

## Evidence
- Tests: `test/qa10-gear-disclosure.test.ts` (10): no change, replaced light, Must-use, Have (owned), replaced heater + added filter, CO2/ferts, bounded, whole-tank preview leaves storage unchanged and Apply is one undo step, plants-only has no gear lines, displayed lines equal the re-diff of the applied tank, locks survive Apply/Undo/Redo. With `dx4`, `dq12`, `ab3`, `ab7`, `dq4`, `s10-discover`: all pass. `npm run build` green.
- Shots (`research/screens/QA10/`): `desktop-whole-tank.jpg`, `390-whole-tank.jpg` (no horizontal overflow, rows wrap), `desktop-plants-only.jpg`, `rows.json` (verbatim row text). Script: `node scripts/qa10-shots.mjs` (via `scripts/lowprio.ps1`).

## Not validated
- No-new-equipment constraint: covered by the generator (it emits no gear change or buy line then), not by a dedicated QA10 test; the disclosure only prints what changed.
- Cancel-preserves-state and reload identity rely on existing storage tests; QA10 asserts the store JSON and rev are identical after a preview, and locks after Apply/Undo/Redo.
- Fixture quirk: the 20-long fixture light has 0 W before, so the line reads "0 W"; not special-cased.
- Not re-run against the deployed site (needs the build to be live).

Queue entry: see the lane report.
