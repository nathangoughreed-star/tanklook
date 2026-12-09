#!/usr/bin/env python3
"""PX4: writes research/perf/px4/plan-loop.json for scripts/po1-bench.mjs (normal-loop delivered pacing).
Scenes: planted54 (the PX2 planted scene, 54 plants), lotus31 (dense lotus, 31 plants), mixed8 (small mixed tank: hornwort, stem, ludwigia, anacharis, lettuce, 8 plants).
Conditions per scene: off (?x=1), trim (?pl1=all&pl1g=0 = PL2's trimmed detail 0.4 on every species; pl1g is a harness-build control), tier (?pl1=all = PL3 deterministic tiers),
aa (?x=2, same as off: the same-session A/A)."""
import json
scenes = {'planted54': 'research/perf/px2/planted-pl1-scene.json', 'lotus31': 'research/perf/px2/gate-scenes/lotus-31.json', 'mixed8': 'research/perf/px2/gate-scenes/hornwort-8.json'}
plan = []
for k, sc in scenes.items():
    for cid, q in [('off', '?x=1'), ('trim', '?pl1=all&pl1g=0'), ('tier', '?pl1=all'), ('aa', '?x=2')]:
        plan.append({'id': f'{k}-{cid}', 'dist': 'dist-px4', 'q': q, 'scene': sc, 'mode': 'swim'})
json.dump(plan, open('research/perf/px4/plan-loop.json', 'w'), indent=1)
