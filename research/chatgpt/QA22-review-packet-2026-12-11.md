# QA22 review packet (R353), 2026-12-11

- Report: `research/chatgpt/QA22-ghost-fin-writeup-2026-12-11.md`
- Report revision (main): `d86a4154632a35064b99f45eb647d274a8bebd54`
- Implementation SHA: `d86a4154632a35064b99f45eb647d274a8bebd54`
- R-number: R353. Lane QA22.

Review questions:
1. Is uMoY.w defaulting to 0 plus the reset in mouthDraw and swim.ts pushRec a complete fix for the flank line on fish without mouth anatomy?
2. The opt-in ghost_clean in scripts/fishghost.py rebuilt 5 models and the sweep score was useless; how should the ~110 other possibly affected models be screened?
3. Is the fish-autoshot temp-profile cleanup adequate (lane QA26 is converting the other shot scripts to a shared helper)?

Reply on PR #3 with the marker: `<!-- yourarium-review report=research/chatgpt/QA22-ghost-fin-writeup-2026-12-11.md revision=d86a4154632a35064b99f45eb647d274a8bebd54 implementation=d86a4154632a35064b99f45eb647d274a8bebd54 -->`
