# VR0: saved-scene harness and review-claim verdicts (2026-12-02, V35 / V34 / V19 / V03)
Command (dev server running at url; heavy, so through lowprio):
`powershell -File scripts/lowprio.ps1 node scripts/vr0-shots.mjs url=http://localhost:PORT/ views="09:side,top;07:side,top"` then `python scripts/vr0-sheet.py`.
Scenes: `scenes/*.json` (the 10 R269 scenes, saved), output `render/` (PNG per scene + views, manifest.json with commit and fx flags, gaps.json contact gaps in inches). Water clock frozen at 12 s, sway and swim off.
Verdicts: V34 REAL (Malawi layout plants anubias by design, items.ts ~1428; dens.plant 0 is not "none"). V19 REAL (edge strip is unlit MeshBasic 0x3f8f72, build.ts 368 / 867; same colour day and night). V03 PARTLY (no piece hangs free, max min-gap 0.04 in; 23 of 52 pieces in 09 touch on under 15% of their underside). V20 needs no work (tang colour intended, R196).
Probe caveat: scene 04 shows 2-in "gaps" for dragon stones sunk below the ground mesh; ignore until the probe handles buried pieces.
