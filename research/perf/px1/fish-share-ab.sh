cd "C:/Users/nreed/Glass Box/.claude/worktrees/agent-a6c504d41bf4ec5b3"
BASE='v.swim=true; v.swimAuto=false; v.sway=true;'
A="$BASE if(!v.__own){v.__own=new Map();const can=new Map();for(const d of v.drifters)d.traverse(o=>{if(o.isMesh&&o.material&&!Array.isArray(o.material)&&o.material.userData.perFish){v.__own.set(o,o.material);if(!can.has(o.geometry))can.set(o.geometry,o.material);}});v.__can=can;} for(const [o] of v.__own) o.material=v.__can.get(o.geometry);"
B="$BASE if(v.__own) for(const [o,m] of v.__own) o.material=m;"
for view in planted ss2-blackwater research/perf/stress-scene.json; do
  n=$(basename $view .json)
  node scripts/perf-harness.mjs --dist dist-px1 --view $view --cond idle-pinned --rounds 3 --pairs 200 --a "$A" --b "$B" --out research/chatgpt/data/PX1-fish-cpu/share-$n > C:/Users/nreed/AppData/Local/Temp/px1-share-$n.log 2>&1
done
