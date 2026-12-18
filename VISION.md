Status: DRAFT (not owner-approved)

# TankLook (YourArium) vision

Draft written 2026-12-18 by the TankLook coordinator from existing records only. Nothing here is accepted until Nathan accepts it. Items marked `proposed` are not in any source record.

## Purpose
A visual sandbox for arranging realistically scaled living things and objects inside transparent enclosures, so a person can plan, evaluate, be inspired by, or learn about a tank before spending money on it. Source: `reference/roadmap/TankLook_Roadmap.txt` (product direction, Oct 2026) and Nathan's audience answers of 2026-11-13 (memory `product-vision.md`).

## Who uses it and for what
- Anyone who owns or is interested in aquariums, at every experience level; the interface adapts so a first-time hobbyist and an owner of 20 tanks both get something useful (Nathan 2026-11-13).
- They use it to plan, evaluate, be inspired, or learn: design a tank that fits their needs, preferences and constraints; explore ideas they would not have had; find the best tank for them.
- Experience level is an optional constraint, not automatic guidance (a beginner may gate species, plants and gear by experience, or skip the gate).
- Money matters: accurate budget, deal sweeps, cheaper equivalent gear, bundle suggestions. Every price has a sourced default estimate and a user override.
- Live scope is aquariums only: freshwater, saltwater/reef and ripariums; African dwarf frogs stay. Terrarium, paludarium and herp features are hidden behind one scope switch with the code and data kept (Nathan, R19, 2026-11-13, `research/requests.md`; `src/scope.ts`). Resuming them is not decided (see QUESTION 1).

## What "finished" looks like
- A user can build a convincing representative scene quickly, at realistic scale, without workarounds (roadmap primary success metric).
- One shared placement and visualization system for every enclosure type, not a separate editor per ecosystem (roadmap product rule).
- It holds up on the provisional minimum hardware tiers in `research/programs/hardware-targets.md`: 30 FPS sustained on simple and typical tanks, 20 FPS on stress tanks, p95 frame interval at most 50 ms (typical) and 75 ms (stress), stable over 20-minute sessions.
- Scenes look like real rooms and real tanks, not a CAD or SketchUp model (R215, OBJ-visual-realism, OBJ-env-realism-2).
- Animals move and behave per species, with stocking and compatibility verdicts a hobbyist can trust (programs: behavior, locomotion, articulation; verdict calibration R225).
- Benchmark scenes from the same editor (roadmap section 9): the aquarium ones (20 gal planted, 40 gal reef) are the live-scope completion test, `proposed`. The five terrestrial ones (arboreal vivarium, leopard gecko terrarium, jumping spider, paludarium, closed botanical terrarium) apply only if terrestrial scope resumes (QUESTION 1).

## Near-term emphasis
Nathan, 2026-12-18: "resolve performance issues; refine Discovery enough to begin external user testing".

## Principles and non-goals
- Principles: real photos for every fish and look (`research/species-art-method.md`); US units in anything user-facing; new systems ship behind a flag, off by default, with measured cost; visual-quality compromises are never silent and need Nathan's decision with a matched before/after strip (`research/programs/PROGRAMS.md`); equivalent-fidelity optimization before visible quality tiers (`hardware-targets.md`); no paid expense without his yes.
- Non-goals (Nathan 2026-11-13): care and build-plan guidance (cycling, when to add animals, upkeep) - the product offers information and customizability an AI chatbot cannot easily replicate. No monetization yet (no users; kept in the back pocket) (Nathan 2026-11-13, memory `product-vision.md`); no newer monetization direction is recorded. Shipped deals are unsponsored with plain links and no affiliate codes (`src/data/deals.ts` NOT_SPONSORED; `research/gear-deal-sources.md`).
- Deferred by the roadmap: arbitrary 3D enclosure geometry and full animal motion simulation until static placement is convincing for rectangular tanks.
- Provisional hardware targets are engineering reference tiers, not whitelists.

## Superseded decisions
| What changed | Source |
|---|---|
| Discovery v2 (A/B) is no longer the entry point; header Discover opens the in-editor card, A/B only with `?ab=1` (DQ13, 2026-11-12) | `HANDOFF.md` (Discovery v2 row) |
| Plant-visual muted tone pass rejected; keep vivid plant colour | memory `plants-keep-vivid-colour` (2026-11-26) |
| Painted fish rejected twice and photo-wrapped judged too real: target is the scene's stylization level | memory `fish-art-not-cartoony` (R144, 2026-11-20) |
| Fish colour variants on hold until all base models are approved | memory `no-colour-forms-yet` (2026-11-27) |
| R329 hardware targets are provisional pending real-device testing | `research/programs/hardware-targets.md` (2026-12-06) |
| Closed performance approaches (unicache, P-G1 pruning, PF2-A2, lazy fish anatomy, pinning, plant geometry B2) stay closed without new evidence | `research/programs/performance.md` section 1 |
| Terrarium / paludarium / herp habitats as the product direction (Oct 2026 roadmap, Releases 1-4) are paused for the live site; aquarium-only scope applies | Nathan R19, 2026-11-13 (`research/requests.md`, `src/scope.ts`) |
| The Oct 2026 roadmap's effort estimates and build-217 audit findings were not verified against build 560 | `reference/roadmap/TankLook_Roadmap.txt` |
