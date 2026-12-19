# Closing the 12-11 legacy PR #3 review packets (C46, 2026-12-18)

Authority: coordinator of record, standing (Nathan 12-15: "Record their dispositions without resending obsolete work"; 12-15 applicability note in the Control Center, `docs/qa/historical-packets-applicability-2026-12-15.md`, plus this tree's 12-15 and 12-16 records). Nothing was resent or submitted.

| Packet | Disposition | Reason |
|---|---|---|
| QA25 (kit owned / Must-use) | closed, superseded | Nathan 12-12: the kit / Must-use system "is to be overhauled" (decisions.md 12-12); the fix itself landed and is live. No review. |
| QA31 (kit leave filter reload) | closed, superseded | Same kit overhaul; fix landed and live (12-16 reconciliation). |
| QA28 (propcost narrow) | closed, landed behind `?propcost` (off) | Packet names a test-only commit; real code is `847ba48bf`. Revive only if Nathan wants `?propcost` pursued. |
| QA24 (marine skimmer price) | closed, landed and live | Real code `8b8f9b67b`; live capture confirmed ($136 skimmer, $498 setup). The skimmer-default product question (hang-on $329 at 90 gal vs canister plus sump) stays a deferred owner question; not asked now. |
| QA22 (R353 ghost fin) | already covered, nothing to send | The QA22 result review ran through the live exchange and was accepted as validation (decisions.md 12-15, "QA22 exchange accepted as validation"); the correction landed (build 5761). The 12-11 legacy packet itself never got a marker and is closed with the rest. |
| NM1, PL4, QA29, QA30, SPRINT2 | stay as recorded | Covered by C41's disposition record (12-15). |

Not done, and why: the `missed-transition` and BLOCKED flags that `scripts/current-sync.mjs` prints for these packets are derived from the packets on the review branch and have no suppression mechanism; they will keep printing until the script learns a disposition list. That is a script change (separate decision), not made here.
