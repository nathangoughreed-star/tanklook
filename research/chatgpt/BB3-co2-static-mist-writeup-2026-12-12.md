# BB3 (R361): static CO2 mist rebuilt to match the dynamic mist

Status: queued. Nathan 12-12 (decisions.md, R361): the dynamic mist (`?co2mist`) is accepted as is; the static one (today's default) "should look as dense as the dynamic one, just static".

## Asked vs done
- Dynamic mist: untouched. `?co2mist` behaves exactly as BB1/BB2 shipped; a test pins the bubble-mesh geometry hash (mist only and mist + airstone), and the same hashes come out of the pre-BB3 `co2.ts`.
- Static mist (default): was 60 tiny still balls over the full water column. Now `src/render/gear/co2MistStatic.ts` evaluates the dynamic stream's own shader formulas (same grain slots, phases, seeds, sizes, rise, wander, drift, shrink near the top) once at a fixed clock time (17.3 s) and merges the grains as small tetrahedra into the existing clear gear mesh. No new draw call, no animation, deterministic (no Math.random, no wall clock). Same column as the dynamic mist (up to 12 in above the disc, ends at the water line minus about 0.8 in).
- Airstone path untouched (`bubbles.ts` not edited). `co2.ts` now shares the stream numbers with the static code (`MIST`), values unchanged.

## Counts (planted tank, pressurized CO2, no airstone)
| | grains | vertices (flat shaded) | triangles |
|---|---|---|---|
| OLD static | 60 icosahedra | 3,600 | 1,200 |
| NEW static | 282 tetrahedra | 3,384 | 1,128 |
Per diffuser: 216 fewer vertices than before, no extra draw call, no extra memory beyond that. (The dynamic mist for comparison: 500 slots, 12 verts each, own draw call.) Grains under 0.009 in radius after the shrink are not emitted (under a tenth of a pixel at default zoom).

## Pictures
- `research/screens/BB3/compare.jpg`: three panels, OLD static | NEW static | DYNAMIC `?co2mist`, same planted tank, camera (az 12, el 6, zoom 1) and crop as BB1.
- `research/screens/BB3/zoom.jpg`: the same three, the mist region enlarged 2x.
- `research/screens/BB3/wide.jpg`: OLD over NEW static at normal viewing distance (900 x 560 css px region).
- Raw crops and `pt.json`: `research/screens/BB3/raw/`. Reproduce: `OLD=<dist of pre-BB3 build> NEW=<dist of this build> node scripts/bb3-shots.mjs` then `python scripts/bb3-compose.py`.

## Judgement
In the zoomed picture the new static mist reads like the dynamic one: similar grain size, similar spread and column, similar faintness. The old static is nearly invisible. Caveat: the dynamic frame is one instant and fish and plants differ between loads, so this is by eye, not measured; the static grains are slightly crisper (flat tetrahedra, no per-grain rim fade). Both are faint at this zoom, as BB1 already noted.

## Tests
- New `test/bb3co2staticmist.test.ts` (7): `?co2mist` bubble geometry hash unchanged; MIST numbers and bubbles.ts FORM/SIT pinned; deterministic (same call, rebuilt tank); count (hundreds, at most the 500 slots), grain size not above dynamic, tall column; within the column (spread and drift bounds), all finite, 12 vertices a grain; through `buildGear`: no bubble mesh with the flag off, mist in the clear mesh within budget.
- Parity tests changed: none needed. `bb2parity` and `bb1co2mist` test the bubble mesh and shader (not the merged gear), which are unchanged; they pass as is. The old "60 still balls" geometry is no longer asserted anywhere. Run: `npx vitest run test/bb3co2staticmist.test.ts test/bb1co2mist.test.ts test/bb2parity.test.ts test/gear3d.test.ts test/gear.test.ts` 34 passed. `npm run build` passes.

## Not validated
- No frame-time measurement (vertex count is lower than before, so none expected to be needed).
- Other camera angles, tank sizes, cabinet; in-line diffusers draw no mist (unchanged).
- Match is by eye, one frame; the grain tint/alpha under the clear-gear material differs slightly from the dynamic shader.
- A column shorter than 8 mm emits nothing.

## Queue
Entry: see the commit (ready/ branch named in the queue output).
