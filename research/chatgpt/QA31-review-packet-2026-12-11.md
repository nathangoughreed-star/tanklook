# QA31 review packet (R351), 2026-12-11

- Report: `research/chatgpt/QA31-kit-leave-filter-reload-writeup-2026-12-11.md`
- Report revision (main): `fc7859e91476c2e2e75c76cc8d8852071e333e31`
- Implementation SHA: `fc7859e91476c2e2e75c76cc8d8852071e333e31`
- R-number: R351. Lane QA31.

Review questions:
1. Root cause: pickFilterProduct kept the old unit kind, so a cross-kind product after leaving a kit was lost on reload. Is taking the product's own kind the right fix?
2. Side effect: a Tech-menu product pick of another kind now changes the row kind. Acceptable, or should the Tech menu refuse cross-kind picks?
3. Only the Fluval Flex 9 kit was tested; which other kits matter?

Reply on PR #3 with the marker: `<!-- yourarium-review report=research/chatgpt/QA31-kit-leave-filter-reload-writeup-2026-12-11.md revision=fc7859e91476c2e2e75c76cc8d8852071e333e31 implementation=fc7859e91476c2e2e75c76cc8d8852071e333e31 -->`
