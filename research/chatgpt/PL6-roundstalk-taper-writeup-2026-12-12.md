# PL6: refined ?roundstalk (taper), 2026-12-12

Status: queued with pictures and perf. `?roundstalk` stays default OFF (Nathan 12-12, R362: round stems are kept, they need refining, he looks again before any default change).

## Asked vs done
Asked (Nathan, after the PL5 sheets): refine the crude round stalk with taper; (1) real taper plus smooth blend into the blade, (2) diameter from blade width / plant proportion with a floor, (3) colour from the blade base with a paler/greener crown, (4) rounder section if vertices allow; flag-off byte-identical; vertex report; perf-ab; three-column sheets.

Done:
- Taper: diameter is widest at the crown and falls smoothly to the blade (`stalkDia`, exponent 0.75); 8 rings (was 6), 6 sides (was 5). Never increases (tested).
- Blend: the tube's top diameter is the blade's first-row width, clamped to 40-85% of the base diameter (`stalkDims`), so the blade starts exactly where the tube ends: no hard wedge, no gap (tested).
- Size: base diameter = min(0.018 x leaf length x preset stalkW, 30% of blade width), floor 1.6 mm (1/16 in) so short stalks are not hairlines.
- Colour: top = the blade's centre colour (x0.62 on painted blades, because the tube samples the white texel and otherwise looks brighter than the textured blade), crown slightly paler/greener, smooth blend between.
- Old PL4 tube kept for comparison: `?roundstalkv1` (or `window.__roundStalkV1`) with `?roundstalk`.
- Flag off: hashes equal main (existing test passes).
- Files: src/scene/roundstalkFlag.ts, src/render/plant3d.ts (leaf(), Sheets.tube()), test/plantRoundStalk.test.ts, scripts/pl6-shots.mjs (three-column sheets: flat | old round | new; side, three-quarter, base close-ups).

## Vertices per preset (seed 7, 300 mm plant): flag off / old PL4 / new
fern 3375/3284/3531; sword 10368/9760/10368; anubias 2979/2789/2979; crypt 7920/7548/7776; buce 2115/1963/2115; ludwigia 31940/33380/38852; balansae 2560/2600/2752; ozelot 12096/11640/12096; redroot 99120/98065/118110; frogbit 31668/28742/31668; lotus 3773/3640/3773; pothos 9022/8433/9022; tropfern 33360/33632/33936; fittonia 23690/22170/23690; creeper 18785/19685/23105; peacelily 2592/2475/2646; anthurium 2240/2065/2198; calathea 2816/2568/2720; catpalm 13464/13617/13788; monstera 2592/2370/2484; begonia 2240/2110/2300; philodendron 7505/6930/7367.
Most presets end within about +-5% of flag-off. The cost is concentrated in the many-small-leaf plants: redroot +19%, ludwigia +22%, creeper +23%.

## Tests
`npx vitest run test/plantRoundStalk.test.ts`: 4 passed (flag-off hashes unchanged; flag-on finite; taper monotonic non-increasing, top diameter = blade base width when in range, floor 1.6 mm; old and new both build and differ). `npm run build` passes.

## Pictures (research/screens/PL6/, rendered from the final code, code commit aff2bd5)
Three columns: flat (off) | old round (PL4) | NEW. Side `pl6-side-1.jpg` (sword, ozelot, crypt, anubias), `pl6-side-2.jpg` (fern, lotus, monstera, anthurium); three-quarter `pl6-tq-1.jpg`, `pl6-tq-2.jpg`; base close-ups `pl6-base-1.jpg` (sword, ozelot, crypt), `pl6-base-2.jpg` (anubias, monstera, anthurium); three-quarter close-ups `pl6-baseq-1.jpg`, `pl6-baseq-2.jpg`. Each under 0.35 MB.

## Verdict per preset (new vs flat; my judgment from the pictures, Nathan decides)
- sword: better than the old tube; versus flat about the same to slightly better. Stalks now taper, dark and matched to the blade; no bright wedge, no hairline. Stalks read a little busier than flat at the very base.
- ozelot: same as flat, clearly better than old round (no dark wiry tube, no colour jump).
- crypt: same as flat; close-up base is slightly olive/greener than the orange blades and the stalks are chunkier than flat. Still the weakest preset.
- anubias: slightly better than flat (visible round stalks with taper), same colour.
- monstera: better (long stalks keep thickness at the crown and narrow to the blade).
- anthurium: better (same reasons).
- fern, lotus: same (not looked at closely; no regression seen at this size).
Where still bad: crypt base colour (olive against orange) and stalk bulk at the crown at close-up; the crown colour shift is a guess at real petioles and was not checked against a photo.

## Perf (rosette scene, 16 rounds x 15-frame blocks, ABBA, A/A control, via lowprio; headless Edge, ANGLE D3D11)
Median frame ms (ratio to off1): off1 13.10 (1.000); off2 = A/A control 12.40 (0.956); old PL4 round 11.50 (0.848); new 12.30 (0.933); p95: 19.4 / 19.6 / 19.9 / 22.3.
Headline: no cost detected. The A/A control alone moved 4.4%, and new is within that kind of noise of off. The p95 for new is higher (22.3 vs 19.4 ms), a single run on a shared machine, inconclusive; this is CPU draw submission only, not GPU time. Raw: research/chatgpt/data/PL6-roundstalk-taper/perf-ab-raw.json. Command in Reproduce.

## Not validated
- Only one seed and one camera set per preset; presets not in the sheets (about 14) were not looked at, only vertex-counted.
- Perf is a screening: effects under about 10% are inconclusive; GPU time not measured.
- Rounder than 6 sides was not attempted.

## Reproduce
- Sheets: `powershell -NoProfile -ExecutionPolicy Bypass -Command "& ./scripts/lowprio.ps1 node scripts/pl6-shots.mjs '--url' http://127.0.0.1:<port>/ '--sha' <sha> '--out' research/screens/PL6 '--group' 4 '--only' 'sword,ozelot,crypt,anubias,monstera,anthurium,fern,lotus'"` (add '--base' for close-ups). Restart vite after code edits; a long-running dev server served stale transforms here.
- Perf: `node scripts/perf-ab.mjs --builds off1=http://127.0.0.1:<port>/,off2=http://127.0.0.1:<port>/?aa=1,old=http://127.0.0.1:<port>/?roundstalk=1&roundstalkv1=1,new=http://127.0.0.1:<port>/?roundstalk=1 --scenes research/chatgpt/data/PL4-stalks/pl4-rosette-scene.json --rounds 16 --block 15`

## Queue entry
Code: ready/worktree-agent-a363d94d3ffd763e4-aff2bd554 (queued). Pictures, perf data and this writeup update: second queue entry from the same branch.
