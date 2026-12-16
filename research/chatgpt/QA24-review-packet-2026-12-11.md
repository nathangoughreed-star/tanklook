# QA24 review packet (R351), 2026-12-11

- Report: `research/chatgpt/QA24-marine-skimmer-price-writeup-2026-12-11.md`
- Report revision (main): `4230be6b1e06828ea210f55c39ce4e8dc9647f6b`
- Implementation SHA: `4230be6b1e06828ea210f55c39ce4e8dc9647f6b`
- R-number: R351. Lane QA24.

Review questions:
1. Skimmer kind / size / override / explicit pick / sump cases per your 7632011174 are tested; is the fix scoped right (skimmer line only)?
2. No-tech marine tanks over 60 gal infer a hang-on skimmer, never in-sump: right default?
3. Remaining flag-off vs flag-on gaps: filter / heater / lid, esp. 90 gal filter $471 off vs $119 on. Which side is right, and should those rows share one pricing path too?

Reply on PR #3 with the marker: `<!-- yourarium-review report=research/chatgpt/QA24-marine-skimmer-price-writeup-2026-12-11.md revision=4230be6b1e06828ea210f55c39ce4e8dc9647f6b implementation=4230be6b1e06828ea210f55c39ce4e8dc9647f6b -->`
