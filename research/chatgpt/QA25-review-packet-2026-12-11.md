# QA25 review packet (R351), 2026-12-11

- Report: `research/chatgpt/QA25-kit-owned-mustuse-writeup-2026-12-11.md`
- Report revision (main): `f6cbe2a5aeca61533e9ebac05702f7683c7e5664`
- Implementation SHA: `f6cbe2a5aeca61533e9ebac05702f7683c7e5664`
- R-number: R351. Lane QA25.

Review questions:
1. Block 2 follows your 7632011174: I-have-this records ownership only (never installs, never asks); Must-use of a non-kit item asks, Yes leaves the kit in one undo. Is that the right split?
2. Reload, undo and cancel are unit-tested via parseScene round trips; what else must be exercised before this is trusted?
3. A stale Must-use lock on the old kit filter stays after leaving a kit (Nathan's open question): any risk in leaving it until he decides?

Reply on PR #3 with the marker: `<!-- yourarium-review report=research/chatgpt/QA25-kit-owned-mustuse-writeup-2026-12-11.md revision=f6cbe2a5aeca61533e9ebac05702f7683c7e5664 implementation=f6cbe2a5aeca61533e9ebac05702f7683c7e5664 -->`
