# QA20 review packet (R351), 2026-12-11

- Report: `research/chatgpt/QA20-proposal-cost-disclosure-writeup-2026-12-11.md`
- Report revision (main): `43b13958b0aa0cb1b1b5332e4a693654fb9679f5`
- Implementation SHA: `2f97d50cba8f4e023f3ec81e2d2212f35f2c8568`
- R-number: R351. Lane QA20.

Review questions:
1. proposalCost replays checkProposal + reconcileGearAfterApply + dropHeld outside applyProposal: is a shared function better than a parallel replay to avoid drift?
2. Should the preview figure also appear in the cost drawer, or is the header enough before a default decision?

Reply on PR #3 with the marker: `<!-- yourarium-review report=research/chatgpt/QA20-proposal-cost-disclosure-writeup-2026-12-11.md revision=43b13958b0aa0cb1b1b5332e4a693654fb9679f5 implementation=2f97d50cba8f4e023f3ec81e2d2212f35f2c8568 -->`
