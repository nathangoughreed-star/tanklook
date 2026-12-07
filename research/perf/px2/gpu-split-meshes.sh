#!/bin/bash
# PX2 objective 4b follow-up: which MESHES inside the two big "other" classes (`solid`: hardscape / backdrop solid materials; `post`: surfaces with a lit-shader patch, e.g. sand sheen and blends) carry the GPU time.
# One mesh hidden at a time, same alternating shuffled blocks as gpu-split.sh. Run once through the heavy lock (after the soak job):
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px2/gpu-split-meshes.sh
cd "$(dirname "$0")/../../.."
D=research/chatgpt/data/PX2-gpu-split-meshes
mkdir -p $D
node scripts/px2-gpu-split.mjs --reps 3 --scenes bw,planted --samples 50 --expand solid,post --out $D > "${TEMP:-/tmp}/px2-gpu-split-meshes.log" 2>&1
echo done > "${TEMP:-/tmp}/px2-gpu-split-meshes.done"
