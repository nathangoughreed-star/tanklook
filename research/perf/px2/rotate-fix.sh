#!/bin/bash
# PX2 (R295): proof that the frosted-film transmission target no longer leaks. On the fixed build (dist-fix = VITE_GB_HANDLE=1 npx vite build --outDir dist-fix):
#   1. planted + iwagumi, 8 cycles (before the fix: textures 94 to 101, +1 per cycle; control data in research/chatgpt/data/PX2-rotate/rotate-iso-iwagumi.json),
#   2. the matched six-scene rotation, 12 cycles (before the fix: textures 175 to 185).
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px2/rotate-fix.sh
cd "$(dirname "$0")/../../.."
D=research/chatgpt/data/PX2-transmission-fix
mkdir -p $D
node scripts/px2-rotate.mjs --dist dist-fix --cycles 8 --scenes planted,iwagumi --out $D/rotate-fixed-iwagumi.json > "${TEMP:-/tmp}/px2-fix-iwagumi.log" 2>&1
node scripts/px2-rotate.mjs --dist dist-fix --cycles 12 --out $D/rotate-fixed-pf2-6scenes.json > "${TEMP:-/tmp}/px2-fix-6scenes.log" 2>&1
echo done > "${TEMP:-/tmp}/px2-fix.done"
