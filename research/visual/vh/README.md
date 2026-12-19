# VH (R273): rock and coral support scoring (2026-12-02)
Tool: `src/render/contactScore.ts` (scoreContacts, showContactOverlay; diagnostic only, off the frame loop, 0.15-25 s per scene on demand) driven by `scripts/vh-score.mjs score=1 overlay=1`.
Score per piece: contact (share of the underside plan cells touching, gap < 0.25 in, buried counts), hull (plan area of the touching points' hull / hull of the underside), minor (narrowest touching span, in), comIn (centre of mass over the contact hull; information only).
Findings, pieces over 3 in: floor stones in 02, 04, 07, 09 all have hull >= 0.29 and minor span >= 1.5 in; the old "under 15 % touching" figure was a vertex-sampling artefact. Only stacked stones have comIn false: 09 #12, #21 and 07 #11, #12 (contact 0.15-0.28, hull 0.29-0.39). Wood in 04 has comIn false on curved branches, on the ground, normal.
Fix: items.ts `over()` keeps a stacked generated rock within 0.2 of the lower rock's length of its centre (test/stackover.test.ts: stacks without a stone under their middle 3 of 224 -> 0). Regenerating 07 and 09 gives identical layouts (26/26, 52/53 items equal), so those scenes do not change.
Corals (scene 06: 27, scene 07: 3): min gap -7.9..+1.2 mm to the rock or sand under them, none floating.
overlay/: contact points under every rock, green touching, yellow within 1 in, red further.

## R273 port and rule (2026-12-18, lane R273)
Ported from 65a661d85: contactScore.ts and vh-score.mjs (the diagnostic). NOT ported: items.ts `over()` and test/stackover.test.ts. `over()` moves
stacked rocks' x / depth in every generated layout, which changes the archetype draws test/ds2-pirate.test.ts pins against main (queue entry
failed/r273-rocks-9a70d7-ee54dbd62); the seat-time rule below gives the same support without moving any piece sideways, so `over()` was dropped.
The 12-02 Fix line above describes the unmerged branch, not main.
Rule (widens R211's HS-DROP, `render/items.ts` `nestForContact` inside `seatHardscape`): a raised piece that has come to rest on other pieces
settles further, nesting into them, until the underside points within 0.25 in of what is under them (9 x 9 grid over its plan box)
surround its middle (box centre) and span at least 25 % (`MIN_CONTACT_SPREAD`) of its underside's plan hull. Cap: a fifth of its height,
at most 1 in; if that is not enough it stays where it landed (an arch or a bridge rests on its ends). Idempotent. Floor pieces are untouched.
Measured (vitest, all layouts x seeds 1-3, 36 x 18 x 18 in tank, main's generation, no `over()`): 148 raised pieces; not held but fixable
within the cap: plain HS-DROP 28, with the rule 0; 35 pieces nested, mean 7.1 mm (0.28 in), max 24 mm (0.94 in). Pieces not fixable
within the cap are not counted (the rule leaves them as they were).
Stock scenes (saved JSON, seat with the rule vs without): 06 one rock 9 mm; 07 #11 1 mm, #12 5 mm (the two VR0 found off their support);
09 and 02 none. Saved scenes change only on their first hardscape edit (HS-DROP runs then), as before.
Pictures: r273/06-before.png, r273/06-after.png (scene 06, top-left stacked rock; its coral follows through keepHardscapeSeated).
Test: test/rockcontact.test.ts.
