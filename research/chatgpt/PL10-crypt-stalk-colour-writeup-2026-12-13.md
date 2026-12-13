# PL10 (R378): crypt stalk colour from the painted texture mean (2026-12-13)

Asked: on painted-texture plants the refined round stalk (PL6/PL7) took the blade colour pair x0.62, which on crypt (blade shows its painted bronze/orange texture as-is) gave olive stalks under orange leaves.

Done (src/render/plant3d.ts, leaf(), round-stalk top colour only): for a blade that shows its texture undivided (`tx && cell && !lum`, i.e. PAINT_OWN types: crypt) the stalk's blade-end colour is the atlas cell's mean linear colour (`mu` from leaves.json) x the leaf's age tint x bright x 0.62 (the same blade-base occlusion factor as before); crown paler/greener blend, taper, width unchanged. 'lum' types (sword, ozelot, anubias, buce, fern, balansae) already display the species colour on average (texture divided by its mean), so their stalk logic is deliberately untouched: pixel-identical in the pictures. Only crypt (and lotus, which has no petiole tube) change. The PL9 types (hornwort, anacharis) have no petiole stalks. The atlas holds only whole-cell means, so no lower-part-of-cell mean was used.
Width: crypt stalks are not clearly chunky once coloured to the blade (they blend); left unchanged.
Flag-off (?roundstalk=0): code path not reached; no pinned hashes changed.

Verify: vitest plantRoundStalk, plantvariety, pl3-deterministic, plantPL1: 21/21 pass. `npm run build`: 1303 KB (budget 1350).
Pictures: research/screens/PL10/pl10-w{1100,412}-{side,tq,base,baseq}-{1,2}.jpg (columns flat | before | after; sheet 1 = crypt, sword, ozelot, anubias; 2 = fern, buce, balansae). Script scripts/pl10-shots.mjs (before column rendered with a temporary pl10off switch, removed before commit; reproduce by checking out the parent commit).
Not validated: other painted types' stalk colours vs blades. Observation: buce stalks read teal against pink/purple blades, fern flat-sheet stalks differ; both outside this change (colour-pair choice), candidates for a follow-up.
Raw data: boxes-*.json in research/screens/PL10.
