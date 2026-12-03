# VH (R273): rock and coral support scoring (2026-12-02)
Tool: `src/render/contactScore.ts` (scoreContacts, showContactOverlay; diagnostic only, off the frame loop, 0.15-25 s per scene on demand) driven by `scripts/vh-score.mjs score=1 overlay=1`.
Score per piece: contact (share of the underside plan cells touching, gap < 0.25 in, buried counts), hull (plan area of the touching points' hull / hull of the underside), minor (narrowest touching span, in), comIn (centre of mass over the contact hull; information only).
Findings, pieces over 3 in: floor stones in 02, 04, 07, 09 all have hull >= 0.29 and minor span >= 1.5 in; the old "under 15 % touching" figure was a vertex-sampling artefact. Only stacked stones have comIn false: 09 #12, #21 and 07 #11, #12 (contact 0.15-0.28, hull 0.29-0.39). Wood in 04 has comIn false on curved branches, on the ground, normal.
Fix: items.ts `over()` keeps a stacked generated rock within 0.2 of the lower rock's length of its centre (test/stackover.test.ts: stacks without a stone under their middle 3 of 224 -> 0). Regenerating 07 and 09 gives identical layouts (26/26, 52/53 items equal), so those scenes do not change.
Corals (scene 06: 27, scene 07: 3): min gap -7.9..+1.2 mm to the rock or sand under them, none floating.
overlay/: contact points under every rock, green touching, yellow within 1 in, red further.
