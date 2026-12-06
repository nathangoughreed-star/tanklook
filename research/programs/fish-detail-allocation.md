# Fish detail allocation by size (R332; lead AX1; measure PX1; sim guard LO1)

Nathan 2026-12-06 (research/decisions.md, requests.md R332): larger fish get proportionally more anatomical detail and computation; an oscar does not get the budget of a neon tetra. Physical size and anatomy decide which articulations a fish can have; projected screen size decides how much is drawn. Biological behaviour is identical at every level; camera zoom counts; no visible LOD transitions. This does not reopen failed geometry LOD without new evidence.

**Status: design + first slice (flag `?detail=1`, default OFF, read at page load).** Every number marked PLACEHOLDER is replaced by RR-AX-7 (below) answers and PX1 measurements.

## 1. Two independent inputs
| Input | Source | Changes? |
|---|---|---|
| Capability tier | adult length `tl` (mm, species.json) + anatomy present (mouth anatomy, barbels, fins) | never for a fish: fixed at build, so a tier can never pop |
| Detail weight w (0..1) | projected body length in pixels p, per capability | continuously, with zoom, distance, window size, DPR |

Effective articulation = tier gate x w(p) x (the behaviour's own demand). The behaviour's demand (the sim's pose input, LO1's pec feed, BV1's strike trigger) is never changed; only how strongly it is drawn.

## 2. Capability tiers (PLACEHOLDER lengths)
| Capability | Flag today | Min adult length | Anatomy needed | Notes |
|---|---|---|---|---|
| Gill cover + throat pump | `?breathe` | any | gill anatomy (`moA`) | small fish keep gills-only (already MG6) |
| Pectoral brake / turn / reverse flare | `?finart` | 25 mm | pectoral fins | |
| Barbel sweep | `?lips` | 40 mm | barbels | cory, kuhli, loach |
| Jaw gape + protrusion (strike) | `?strike` | 64 mm | mouth anatomy; mouth cut already gated at 64 mm (`MOUTH_MIN_TL`) | |
| Next candidates (not built): lip detail, tooth patches, fin ray fan (individual rays), eye/pupil motion, fin edge secondary motion | n/a | by size | | design only |

Tier lengths in code: `CAPS[c].tl` in `src/render/detailAlloc.ts`. A fish without anatomy data counts as 100 mm (only matters for fish with a flag-driven channel, which all carry `moTl`).

## 3. Detail function of projected size
p = body length in drawing-buffer pixels: world body length (`roam.spec.len`) x viewport height x pixel ratio / (2 x distance x tan(fov/2)) for the perspective cameras, / view height for an orthographic one. Computed per draw in `detailPrep` (called from the `hookCalm` draw wrapper only when `?detail=1`). So zoom, tank size and DPR are all included.

Per capability: w = smoothstep(lo, hi, p_smoothed). PLACEHOLDER (lo, hi) px:
| Capability | lo | hi | Meaning |
|---|---|---|---|
| gill | 18 | 45 | below 18 px the pump is invisible, so not drawn |
| pec | 14 | 40 | |
| lips | 25 | 70 | barbel is a few pixels long |
| jaw | 30 | 80 | |

Rule of thumb behind the numbers: an articulation is fully on once its displacement is about 3 px or more, and fully off below about 1 px; displacement is roughly (capability amplitude x body length). RR-AX-7 asks for measured amplitudes to replace this.

## 4. No popping
- w is a smoothstep (zero slope at both ends), so a change of one pixel of size moves any weight by under 0.1 (test).
- p is smoothed per fish with a 0.25 s time constant (PLACEHOLDER), so a fast zoom or a fish swimming toward the lens ramps the weights over a quarter second, not in one frame. This also acts as hysteresis against a size flickering around lo or hi.
- Only AX1's synthesised channels are scaled (idle pump, strike, pec flare, barbel sweep) and each fades toward its resting value, never to a different pose. The sim's real inputs (`gape`, `oper`, `protr`, `throat`, `calm`, `dig`) are untouched, so behaviour and the sim trace are identical.
- The tier is a fixed property of the species, so there is no tier transition at runtime.

## 5. What each detail axis in R332 gets (status)
| Axis | Design | Slice 1 |
|---|---|---|
| Mouth, jaw, gill | gill/jaw weights above | built (breathe gill, strike jaw) |
| Fin articulation, secondary motion | pec weight; fin-ray and edge motion as later tiers | pec built |
| Barbels / lips | lips weight | built |
| Animation sampling | draw-rate of small or far fish below some p (pose rate only; sim paths unchanged: LO1 guard) | NOT built: PX1 measures first, LO1 defines the sim-identical test |
| Mesh and texture resolution | closed list first (performance.md failed approaches); reopen only with new evidence | NOT built |
| Surface / anatomical detail | e.g. gill-edge shading, lip texture appear with p | NOT built |

## 6. Plumbing (slice 1)
- `src/render/detailAlloc.ts`: `DETAIL` flag, `CAPS`, `weight`, `projPx`, `detailPrep`, per-draw weights `DK`, reader `dk(c)` (returns 1 when the flag is off).
- `swim.ts` `hookCalm` draw wrapper: one guarded call `if (DETAIL.on) detailPrep(root, renderer, camera)` before the uniforms are written (and before the `fishu` snapshot, so `?po1=fishu` captures the weighted values).
- Consumers multiply their own output: `finDraw` (uPecBrk, uPecTurn, uPecRev), `lipDraw` (uBrb), `mouthDraw` (breathe and strike channels before the `max` with the real pose). No shader text or uniform declaration changes, so flag off is main byte for byte.
- Hooks: `__detailSet(on)`, `__detailPx(px|null)` (force a size for a strip or test).
- Test: `test/detailAlloc.test.ts`.

## 7. Verification plan
- Flag off = main: stills at the A/A floor (scripts/ax1-parity-*), plus the unit guard that `dk()` is 1 when off.
- Strips (oscar, strike open): `research/screens/AX1/ax1-detail-strike-oscar-ramp-strip.png` (body length forced to 90, 70, 55, 42, 30 px: the jaw closes continuously, no step) and `ax1-detail-strike-oscar-zoom-strip.png` (real camera zoom: ~1419 and ~304 px are identical with `?detail` on and off, as designed; the ~70 and ~50 px rows are too small to read at this crop). An oscar stays above 80 px in every normal view, so the real effect is on small or far fish.
- Done: flags-off parity vs main at the A/A floor (planted AB over-8 pixels 5 and 4 vs 25 for the base A/A; blackwater 0), 81 targeted tests, build 1271 KB.
- PX1: per-fish cost of each axis vs p on planted / blackwater / stress, then quality vs cost (alternating-frame A/B). The expectation to test: the AX1 channels cost almost nothing in JS (about 0.03 ms per frame for 100 fish), so the allocation's value is mostly visual correctness at small sizes, not frame time; the budget gain, if any, comes from the later axes (animation sampling, ray detail).
- LO1: sim trace identical with `?detail=1` on and off (nothing here writes to the sim).

## 8. Open questions (RR-AX-7)
1. Visibility threshold: displacement in pixels below which an articulation is not worth drawing (placeholder 1 px off, 3 px full).
2. Tier lengths per capability from real anatomy (smallest fish with a protrusible jaw, with barbels that move).
3. Smoothing time constant and whether a fish nearing the lens should fade in faster than it fades out.
4. Whether any capability should stay on regardless of size (for example the pump of a fish being inspected or selected).
