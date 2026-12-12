# QA19 review packet (R351), 2026-12-11

- Report: `research/chatgpt/QA19-owned-and-kit-fixes-writeup-2026-12-11.md`
- Report revision (main): `08a403b9f7a1aa4b1187813c4e0a2ba172898210`
- Implementation SHA: `2649f2af6d1c9cea3ce94df13460f02b4dd6af04`
- R-number: R351. Lane QA19.

Review questions:
1. checkProposal now holds the kit on a clone before lockViolations: any lock or scope case this changes beyond the kit swap?
2. holdKitAndModel reconciles the model on every scene update for kit tanks: should a kit's filter keep silently winning over an Equipment-screen pick, or should the pick be refused/explained?

Reply on PR #3 with the marker: `<!-- yourarium-review report=research/chatgpt/QA19-owned-and-kit-fixes-writeup-2026-12-11.md revision=08a403b9f7a1aa4b1187813c4e0a2ba172898210 implementation=2649f2af6d1c9cea3ce94df13460f02b4dd6af04 -->`
