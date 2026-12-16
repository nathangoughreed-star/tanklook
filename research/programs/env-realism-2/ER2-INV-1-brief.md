# ER2-INV-1: independent interpretation of the E1 evidence (objective OBJ-env-realism-2)

Purpose (distinct from the later ER2-PLAN review): interpret the experimental evidence. Do not assess a plan; there is none in this packet.
Public material only: our own renders, measurements and written descriptions. No third-party images are included; the target look is described in words in `recon.md` and `strategy.md`.

Evidence, all in this repo at the bound revision:
- `research/programs/env-realism-2/E1-results.md` (measurement record: commits, hardware, raw numbers, reproduction, limits)
- `research/programs/env-realism-2/E1/contact-sheet-bevel-off.jpg` and `contact-sheet-bevel-on.jpg` (columns: A current, B untuned, C untuned, B tuned, C tuned; rows: fig1 front/oblique/corner, photo-60t front/oblique)
- `research/programs/env-realism-2/E1-design.md` (what arms B and C are, every tuning value)
- Baseline: `research/programs/env-realism-2/baseline.md` (bound base: 61f3eda8753cc20f085684f0db1a63ba340620e7)
- Context: `recon.md`, `strategy.md`

Step 0 (do this first, before reading any of our own conclusions): from the contact sheets and numbers alone, say what you see and what you conclude about (a) visual difference between arms, (b) cost, (c) what the result does and does not show.

Then answer, with evidence and a confidence for each:
1. Is "no visible gain at default framing" correctly attributed to E1 holding spatial light constant (no occlusion, no window light), or is there evidence the arms themselves are weaker hosts?
2. Are the cost lines classified correctly: B slightly cheaper (fig1, betta-bowl, same sign every run), C about +0.2 ms unresolved, photo-60t and cold link INCONCLUSIVE, none establishing equivalence?
3. Is retaining both arms into the next experiment justified?
4. In photo-60t the cabinet front shows soft smudges in A and B and crisp, too-bright recess outlines in C. Diagnosis offered: A and B inherit a small sheen reflection texture; C does not. Plausible? What else could cause it?
5. Wall brightness is -12 % (B) and -10 % (C) against A. Is "structural: A wraps its key light, the arms do not" correct, and is scene-wide brightening the wrong correction?
6. Does the bevel result support only "1-3 mm round-overs are invisible at default framing"? Would physically sized reveals, plinths and overhangs be the right next geometry test?
7. What is missing between these renders and a realistic architectural / product-render look, ranked?
8. Is anything in the measurement record (one iGPU, shared machine, 5 cold runs, uncontrolled CPU load, paired alternating blocks with an A/A control) disqualifying for the conclusions drawn?
9. The lazy-loaded arms can leave a synchronous build (thumbnail, export, report picture) in a hybrid state before the arm's code has loaded. Is a single "flag on AND code loaded" predicate plus rebuild-on-change sufficient?
10. What E1 evidence should have been collected but was not, before E2 starts?

Authority: advice only. Nothing here authorizes building, deploying or changing a default.
