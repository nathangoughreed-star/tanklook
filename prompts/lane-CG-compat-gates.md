Read HANDOFF.md first: "Start here" (lane rules, coordinator protocol, deploy health). Then `src/data/care.ts`,
`src/scene/animalfit.ts`, `src/data/climate.ts`, `src/data/species.json`, the salt filter in `src/ui/panels.ts`
(`fitsWater`), and `research/research-stocking.md` (ideas 2, 3, 10 and the licence note). Memory:
shared-folder-commits.md, push-live-is-fine.md, build-number-footer.md.

You are lane CG: the fish compatibility gates that are still missing (Nathan 2026-10-19: "do we have all of the fish
compatibility gates in? How about all of the temperature range data?").

Current state (measured 2026-10-19): 84 species, all 84 in CARE; all 73 aquatic have `temp` + `tol` (2 marked
`tolEst`). Gates in `whyAnimal`: expertise, minL, solo/fam, prey, long-fin harassment, aggression, temperature overlap
(< 2 C shared band). Salt vs fresh is a list filter in panels.ts. MISSING:

1. Schooling / group minimum: a `group?: number` field (shoalers, schooling tetras, rasboras, corys, shrimp colonies).
   Advice when the stocked count of that species is under it ("schoolers: wants 6+, you have 2"). Find how counts are
   stocked (whyAnimal gets one entry per species today); keep it advice-only like the rest.
2. Water chemistry: comfortable pH (and GH where sources agree) per aquatic species, pairwise overlap gate like temp
   (soft water vs hard water: tetras/discus vs livebearers/African cichlids). Marine species: one marine band, no
   pairwise noise.
3. Marine safety: reef-safe / coral-nipper / invert-eater flags for the 14 salt species (a "with caution" middle level
   is fine, per research idea 3), gated against corals and inverts present in the tank. Check what `prey.cats` already
   covers so the two do not double-report.
4. Firm up the 2 `tolEst` temperature bands if better sources exist; otherwise leave them flagged.
5. A test (`test/`) that fails when any species lacks a CARE entry, or an aquatic one lacks temp/tol/pH, so the fish
   lanes adding species cannot ship one without data.

Data: hand-curate, as care.ts does; FishBase/SeaLifeBase for ranges with attribution; Seriously Fish and others as
cross-checks only, never copied. Keep each gate's text plain and short, matching the existing `bad(...)` messages.
Ask Nathan (in this chat) before any UI layout change beyond the existing reason line, and before a scene version bump.

Work in a worktree on branch `compat-gates`. Ship per the lane rules (tsc + tests + browser check, push to main).
Add your dated section under "Lane sections (current)" in HANDOFF.md and a row in the current-lanes table. Report to
the coordinator (send_message to local_408aa124-ce91-4651-abaf-a221f0ceac82) when pushed and when done, with the
commit, what is open, and which files are free. Stop your preview servers when done.
