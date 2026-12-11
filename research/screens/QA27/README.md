# QA27: pictures owed to Nathan (2026-12-11, live build 5447, b4e0abd0)

| Image | What it shows |
|---|---|
| `qa21-animals-picker-slow4g-live.jpg` | R352 / QA21: Animals picker, 412 x 915, Slow 4G, 20 gal long + filter + heater (so species are listed). Four frames (+0.4, +2.4, +3.3, +11.3 s after opening): neutral placeholders first, then the approved models fill in. No old-model still seen in 12 frames (by eye; the DOM was not inspected this run, an earlier CH2 observer run also found none). Page stayed responsive for screenshots (the earlier hang came from in-page evaluate calls). |
| `qa22-peacockgudgeonb-before-vs-live.jpg` | R353 / QA22: peacock gudgeon, side close-up of the pectoral and flank. Left: before (long thin pale line from the pectoral). Right: now (line gone). |
| `qa22-cherrybarbb-before-vs-live.jpg` | Same for cherry barb. |
| `pl4-roundstalk-off-vs-on-z4.jpg` | R356 / PL4: tight close-up of a sword rosette base, same scene and camera. Left: default (flat leaf stalks, thin edge-on). Right: `?roundstalk=1` (round tapered stalks). |
| `pl4-roundstalk-off-vs-on-z3.jpg` | Same, slightly wider (shows more of the leaf blades above the stalks). |

Method notes
- QA22 "now" frames come from a dev server at the same commit as live (b4e0abd0 = build 5447), `?photoart` side view, via `scripts/fish-autoshot.mjs`; "before" is the pre-block-3 half of `research/screens/QA22/<look>-before-after.jpg` (same pectoral close-up camera).
- PL4 frames: dev server at b4e0abd0, scene derived from `research/chatgpt/data/PL4-stalks/pl4-rosette-scene.json` (three sword plants in a small tank, no fish), headless Edge, the two flags in separate browser runs. Leaf sway and growth are not frozen to the same phase, so a few blade edges differ between left and right; the stalks are what changed.
- Not caught: the QA21 sequence was not checked against the DOM for old-model `gallery/<oldlook>.webp` requests.
