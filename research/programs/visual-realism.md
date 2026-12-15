# Program 5: visual realism of the rendered scene (R387, OBJ-visual-realism)

Owner: coordinator (C42). Created 2026-12-15. Nathan's words: `research/decisions.md` 12-15 R387. Supporting material (ideas, not authorization):
ChatGPT brief `YourArium_Environmental_Realism_Brief.docx` (his Downloads folder). Its numbers are proposals; its 12 ms baseline is historical.

## Goal
Meaningful gains in the realism of the WHOLE scene (room, stand, glass, light, water, then contents) per unit of development effort and GPU/CPU cost.
Target look: soft architectural / product render. Fish stay "neither cartoony nor photographic"; plants keep vivid colour; gear keeps true colours.

## What already exists (build on it, do not rebuild)
| Brief item | State on main |
|---|---|
| Lighting, spill | RR1 `roomlight` ON. Room surfaces have NO directional form: fixed per-face factors (shadedBox/shadedSolid, build.ts) + ink lines. `research/visual/rr/README.md`: "That is the SketchUp look." |
| Contact shadows | RR2 `roomcontact` ON; SH1 real footprints. Cabinet corners and under-hood band not done |
| Materials | RR3 `roomtex` ON (wood / carpet / tile floor, paint noise, stand grain) |
| Reflections, glass | RR4 `sheen` ON (R274): one 64x32 reflection texture. No edge thickness work; V19 edge tint dimmed |
| Tone map | AgX and ACES exist (`?fx=agx`); Nathan chose ACES. Room surfaces are kept OUT of the curve on purpose (warm wall spill, 10-08 / 11-12) |
| Outlines | `ink()` on every stand, table, skirting and lid part, always on; glass lines by `render.edges` (default on) |
| Bevels | RR5, not started. Camera / backdrop: RR6, not started |
| Person | flat card, default on |
| Water | `absorb` (V18) built, off by mistake; Nathan approved it as the default on 12-03 ("i approved it") |
| Measurement | `scripts/vf-shots.mjs` (locked scenes, alternating A/B GPU ms, calls, cold link), `perf-baseline.mjs`, `po1-bench.mjs` |

## Constraints in force
- Custom light path (`aqPatch`); no switch to MeshStandardMaterial, no SSAO / EffectComposer pass, uniforms not #defines (cold shader link on Windows).
- Every change behind its own `fx` key, OFF until Nathan says yes to a matched strip. Hardware floor: `hardware-targets.md`.
- Cost gate (plan RR, tighter than the brief): whole set <= +0.3 ms GPU target on photo-60t, 1 ms needs a reason, 2 ms is a stop. Download growth about zero (build-time textures).
- Closed, do not reopen: plant muting (11-26), photographic scale reflectivity (V33), PBR rewrite.

## Earlier choices of Nathan's that this program would change (he decides on pictures)
1. Furniture ink lines: he asked for them 2026-10-13 because the table looked "a bit mushy". Removing them needs form to replace them, so judge "no lines" only together with better shading.
2. Person on, 1 px glass edges on, oak stand, az 30 / el 16: from his own default environment (11-03).
3. R227 (freeze RR5 / RR6) was never answered; this objective supersedes the freeze.

## Priority (gain per cost; first estimate, to be replaced by measurements)
| Rank | Change | Why | Expected cost |
|---|---|---|---|
| 1 | Lines off + real form on room surfaces (soft window key + sky/floor fill, baked into vertex colours at build time) | the diagnosed cause | zero or negative (two fewer draw objects per part) |
| 2 | Wood: lower grain and plank-seam contrast, right scale and direction | loudest thing in the baseline picture | zero |
| 3 | Softer wall / floor shadow shape | the wall shadow reads as a dark panel | zero |
| 4 | Camera: lower, longer lens; person off or a quiet figure | framing decides the first impression | zero |
| 5 | Small bevels with edge highlight | answers "mushy" without lines | triangles, small |
| 6 | Glass edge and reflection tuning | second look, after the room stops competing | low |
| 7 | In-water: open items of the 12-02 triage and `absorb` | separate track, inventory first | per item |

## Work units
- **ER1** (investigation, running): ranks 1-4 as flagged variants, pictures and measured cost. Brief `prompts/lane-ER1-room-form.md`.
- **ER2** (read-only, done 12-15): in-water inventory, below.
- Next: one consolidated package to Nathan; independent review before any default changes; then ranks 5-6.

## In-water inventory (ER2, 2026-12-15; read-only, from git and the records; costs are from older single-device runs)
Second wave, in this order. HELD until ER1 reports: same machine, same fx.ts, and one picture round for Nathan instead of two.
| Rank | Item | State | Cost |
|---|---|---|---|
| 1 | `absorb` (V18): colour fades with the length of water looked through | built; was on briefly, set back off by B-30 because his approval of 12-03 was never recorded. Needs a moving-water check and a matched strip | commit note: within +-0.5 ms; no table on file, re-measure |
| 2 | Light bounce in dark places (sprint L6 D4): black cave mouths, dark undersides | designed, not built | analytic, expected near zero |
| 3 | Water backdrop (plan RR6): brighter at the top, faint unevenness instead of one flat blue | not started | expected near zero |
| 4 | Glass edge and meniscus polish (V19 residual) | edge dimming shipped | near zero |
| 5 | Side panes mirror the interior (L6 D2) | untested idea | about 5 ms CPU + 5-9 ms GPU once per rest; last |

Not reopened: plant muting, `mix` / `sand` (failed the 11-12 blind test), fog-like haze, V33 scale reflectivity, V17 settled rocks (held by Nathan 12-02). No bloom or full-screen pass exists.
Open record gap: no GPU figure on file for `mirror`; `shadows` is the known expensive effect (performance.md).
