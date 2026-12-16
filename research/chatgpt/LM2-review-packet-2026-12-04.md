# Review packet: LM2 light-model tuning (R229), 2026-12-04

- Report: `research/light/lm2-tuning.md`; writeup `research/chatgpt/LM2-light-tuning-writeup-2026-12-04.md`; criterion (predeclared) `research/light/lm2-criterion.md`. Raw data: `research/chatgpt/data/LM2-light-tuning/`.
- Implementation SHA: `59acb1df` on branch `claude/stoic-noyce-5ebfde`, queued as `ready/stoic-noyce-5ebfde-59acb1df`.
- Change: `src/data/lightTune.json` wallW 0.7 -> 0, led x1.15. Primary in-water 29% -> 15% median abs error; held-out meter rows 29% -> 10%; Gensou 61% -> 18%. Predeclared leave-one-lamp-out criterion NOT met (39% vs 25%).
- Review questions: (1) Is wallW 0 acceptable vs a small nonzero value (0.1)? (2) Is the failed criterion adequately explained by rated-watts spread? (3) Any independent in-water Seneye/Apogee table to identify the LED multiplier?
