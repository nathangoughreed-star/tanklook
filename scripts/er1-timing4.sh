#!/bin/bash
# ER1 (R387 B): photo-60t once more (blocks: four off, A/A, four on) + the orbiting normal-loop gap run, four off against four on alternating; then the same once at phone size
# (390x844 CSS px, device pixel ratio 2: only the viewport; the CPU and GPU are this desktop's, NOT a phone's). Machine load is sampled before and after into load.txt. Run: node scripts/er1-run.mjs --exclusive --lowprio bash scripts/er1-timing4.sh
cd "$(dirname "$0")/.."; E=research/visual/er1; O=$E/data3; mkdir -p $O; OFF="+-noink,-roomform,-roomwood,-roomsoft"
load() { powershell -NoProfile -Command "\$p=(Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average; \$o=@(Get-CimInstance Win32_Process | ? { \$_.Name -match 'node|msedge|chrome|vitest|python' } | Group-Object Name | % { \$_.Name+'='+\$_.Count }) -join ' '; \"\$(Get-Date -Format s) cpu%=\$p procs: \$o\"" >> $O/load.txt; }
load
node scripts/vf-shots.mjs --scenes research/visual/vf0/scenes/photo-60t.json --fx "off@$OFF;AA@$OFF;all4@default" --no-shots --blocks --pairs 24 --block 10 --loop 8 --loop-rounds 4 --size 1187x870 --ready-retries 3 --dir $O/photo-60t-desktop || exit 1
load
DPR=2 node scripts/vf-shots.mjs --scenes research/visual/vf0/scenes/photo-60t.json --fx "off@$OFF;all4@default" --no-shots --blocks --pairs 16 --block 10 --loop 8 --loop-rounds 4 --size 390x844 --ready-retries 3 --dir $O/photo-60t-phone-viewport || exit 1
load
