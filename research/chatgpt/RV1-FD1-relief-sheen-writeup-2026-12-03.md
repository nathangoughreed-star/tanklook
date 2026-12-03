# RV1 + FD1 relief and sheen writeup for ChatGPT (2026-12-03)
Lane RV1 then FD1, request R274: show the relief and sheen effects off and on, then make them default if cheap. Worktrees `.claude/worktrees/peaceful-raman-890fad` (RV1) and `.claude/worktrees/elastic-galileo-4479dd` (FD1).

## Asked vs done
| Step | Done | Commit |
|---|---|---|
| RV1: off/on sheets for `?fx=relief` and `?fx=sheen` | `scripts/rv1-sheet.py`, `research/visual/rv1/run.sh`, `relief-sheet.png`, `sheen-sheet.png`. Docs and scripts only. | `9affd827` |
| R274: Nathan (12-02) said on by default | `FX_DEFAULT` relief and sheen true in `src/render/fx.ts`; `test/rr-sheen.test.ts` pins ON, `-sheen` off, null query ON. `?fx=-relief` and `-sheen` still turn them off. | `c8dda939` |
| FD1: measure the cost | GPU alternating-frame A/B, shader link time, bundle size (below) | `c8dda939` |

## GPU A/B (median GPU ms, on minus off; 80 alternating pairs, desktop 1050x850, d3d11)
| scene | relief | sheen | both |
|---|---|---|---|
| planted | +0.09 | -0.16 | -0.12 |
| 04 oscar room | +0.07 | -0.12 | +0.01 |
| 07 moonlight room | +0.02 | -0.07 | +0.30 |

All inside frame-to-frame noise (baseline drifted 7 to 14 ms on the shared PC). Combined cost under 0.3 ms against a 1 ms bar. Shader link time unchanged (both are uniforms in already compiled programs). Cold dev load shaderMs: planted 603 ms (57 programs), 04 144 ms (38), 07 35 ms (36). First-tank gzip bundle 1239 KB, budget 1350 KB. Night scene 07: sheen lifts the black level (mean RGB 16,22,33 to 20,26,37) and lays a faint grey veil over the left rocks; read as glass reflecting the room, left as Nathan's judgment call.

## Not validated
- p95 frame time was not captured (harness reports medians only).
- One shared PC with a drifting baseline; no second device, integrated GPU or mobile.
- Only 3 scenes timed with the flag.
- Toggling sheen through `setFx` also rebuilds the hood overlay; the A/B isolates shader cost only.
- Visual check is two pair images (02 planted iwagumi, 07 night fowlr); no moving-camera check.
- Nobody besides the lane has confirmed the night veil is acceptable.

## Open questions for ChatGPT
1. Is the faint grey sheen veil at night acceptable, or should sheen scale down with room light?
2. Is a 1 ms desktop GPU bar the right gate for weaker devices?

## Queue and status
`9affd827` and `c8dda939` are MERGED (ancestors of origin/main, checked 2026-12-03). A `failed/elastic-galileo-4479dd-c8dda939` branch exists from a first entry attempt; the content landed in main anyway through merge `dc8474e6`, so treat that failed branch as stale. Live build 4244, origin/main 4254; whether these two are live was not individually confirmed.

## Raw data
Saved in `research/chatgpt/data/RV1-FD1-relief-sheen/`: `fd1-measure.md`, `fd1-off-manifest.json.md`, `fd1-on-manifest.json.md` (JSON, wrapped in .md for the docs-only ship).
Linked, not copied: `research/visual/rv1/fd1-ab.mjs` (harness hook), `research/visual/rv1/fd1-raw.json` (45 KB per-pair timings and machine-load samples), `research/visual/rv1/fd1/pair-02.png`, `pair-07.png`, `relief-sheet.png`, `sheen-sheet.png`. NOT saved: the PNGs and the 45 KB raw JSON.

## Housekeeping
peaceful-raman worktree has uncommitted scratch renders in `research/visual/rv1/render/`, not queued. elastic-galileo worktree clean at `dc8474e6`.
