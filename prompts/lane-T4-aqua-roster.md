Read HANDOFF.md first: the current-lanes table in "Parallel lanes (2026-10-13)" (the T4 row and the other running
rows) and its "Coordinator protocol" paragraph, lane C (marine species: data + PLANS), lanes S / S2 / X / Y / F2 / X2
(fin structure and the generic fish options: MedianFin, dorsal2, gono, pelvic, pec, tail.cut / sword / split, gape /
gapeDrop, rostrum, lead, eye.bulge, noseCap, barbelR, taper, analSplit), lane E (corals) and "Model review sheet". Then
research/roster/ROSTER.md (today's roster) and reference/roadmap/TankLook_Roadmap.txt section 6. Memory:
shared-folder-commits.md, fish-art-not-cartoony.md, push-live-is-fine.md.

You are lane T4: the aquatic roster. Worktree C:\Users\nreed\Glass-Box-aqua-roster, branch aqua-roster, launch config
`aqua-roster`, port 5673 (npm ci is already done). First git fetch + merge origin/main.

Add species that bring NEW silhouettes, scales or habitats (the roadmap's rule), in batches of about five:
- Freshwater: pygmy corydoras (miniature bottom dweller), hillstream loach (flattened, substrate-hugging), yellow lab
  cichlid (first African mbuna), Boesemani rainbowfish (rainbow body form), cockatoo apistogramma (dwarf cichlid, male +
  female), white cloud mountain minnow (cool-water schooler), comet goldfish (long-bodied, single tail).
- Marine fish: blue tang, mandarin dragonet (bottom-oriented).
- Corals / marine forms: zoanthid colony (low polyp mats), hammer coral, torch coral (long tentacles), Acropora (fine
  branching), bubble-tip anemone (a non-coral focal point that clownfish can host in); then P2: plating Montipora, sea fan
  / gorgonian, macroalgae.
Each species: data in species.json (cat, salt, tl, group / level / zone, male + female where they differ), an AqAdvisor
id or a stand-in in aqadvisor.json, and a body built from the existing generic options. Rules (lane S's): in
art/fishgen.ts touch only your NEW species' PLANS / her() entries. Lane FM is merging fish meshes in render/fish3d.ts at
the same time, so don't edit fish3d.ts or the shared fin code; if a species truly needs a new generic option (likely:
the hillstream loach's flat body, the mandarin), add it OFF by default on its own small commit, tell the coordinator,
and check every existing fingerprint is unchanged. Corals: render/coral3d.ts + the coral entries of scene/items.ts
LIBRARY (seated on rock by lane Z's coralSeat).
Before / after or new-model sheets on /review.html (all four views, both lights) for each batch; wait for Nathan's yes.
Record only your own models (restart the dev server after merging main, before pressing Record; build number = commit
count). Questions about a model come with pictures (SendUserFile), per CLAUDE.md. Update research/roster/ROSTER.md at the
end.

Files you own: data/species.json, data/aqadvisor.json, the NEW species' PLANS / her() entries in art/fishgen.ts,
render/coral3d.ts, the coral entries of scene/items.ts LIBRARY. Running at the same time: T1 (dry ground), T2
(terrestrial plants: plant entries of scene/items.ts), T3 (dry hardscape: stone / wood / cave entries of scene/items.ts,
scene/anchors.ts), FM (fish mesh merge: render/fish3d.ts, animal-mesh part of render/build.ts). Keep out of their files;
merge origin/main often. No scene version bump.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check, commit by path only (never -a),
git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main. Add your own dated
section at the top of HANDOFF.md. When done, preview_stop your dev server. Subagents run on Sonnet only.

Coordinator protocol: when each batch is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat.
