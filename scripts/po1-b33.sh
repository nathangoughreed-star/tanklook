#!/bin/bash
# B-33 (R325): fish pose-update cadence vs draw gaps, settled swim, 5 scenes. Main build (dist-b33), pinned cores, low priority.
# 1) 60 Hz display (vsync on, what a person sees): 5 reps  2) unthrottled (vsync off, like the PO1 baseline): 3 reps
node scripts/po1-bench.mjs --plan research/perf/po1/plan-b33.json --dir research/perf/po1/b33-vsync --reps 5 --order round --pin --vsync
node scripts/po1-bench.mjs --plan research/perf/po1/plan-b33.json --dir research/perf/po1/b33-free --reps 3 --order round --pin
