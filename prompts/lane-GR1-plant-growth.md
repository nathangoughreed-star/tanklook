Read HANDOFF.md first, especially "Plant growth" (top), "Lane A2: plant library" and "Lane A: 3D plants".
You are lane GR1 (plant growth) in the worktree ../Glass-Box-plants3d on branch plants3d (fast-forward it to
origin/main first), launch config `plants3d`, port 5283.

Work unit: replace the Height of every plant with a Growth slider (0 = just planted, ~0.5 = established, 1 = fully
grown / overgrown). Growth, the species and the water depth decide the plant's shape; when a plant is longer than the
water above it, it lies over along the surface instead of poking through (that is the `trail` behaviour; growing out
of the water is lane GR2, so for now every plant trails).

1. Data. `Item.growth` (0..1, optional). Absent = back-solved from the saved `size` so every old file and starter
   set draws exactly as today (no scene version bump; ask Nathan before any). In PLANT3D (art/plants.ts) add per
   species: `speed` ('slow' | 'medium' | 'fast', for lane GR3), `overflow` ('trail' | 'emerge' | 'spread' | 'none';
   store it now, act on trail here), and the curves that turn growth into length, leaf count, stem / crown count and
   spread. Growth should change more than size: a planted stem is a few short cuttings, an overgrown one is many
   stems with side shoots; anubias / buce / moss mostly get denser; carpets, sagittaria and floaters mostly widen.
   Spread / Stems from lane A2 stay as overrides on top of growth.
2. Reveal, not rebuild. Build each plant once at full growth; tag every leaf and stem segment with the growth at
   which it appears (and how it scales in while appearing), and drive that with a per-item uniform, so moving the
   slider never regenerates geometry and never reshuffles the seed's layout (the same leaves stay put, new ones
   appear). Measure: slider drag on a dense tank should not drop frames (A/B per the perf memory: alternate frames).
3. Lying over. The length that fits is the water depth above the plant's base (waterY(level) minus the substrate
   height there). Past it, stems and strap leaves bend at the surface and run along it, in the current's direction
   with the plant's own sway; vallisneria and balansae make sheets, stems droop their tips along the top. Bending
   may rebuild geometry once when the slider is released (or when the level changes), not on every drag frame.
4. UI. Remove Height from the plant edit box (index.html `aH` row, ui/panels.ts) and add a Growth slider; Width /
   patch size for carpets and floaters comes from growth too. The card drawing and picking size follow the grown
   plant (itemDims in scene/items.ts). Save / load / share links carry `growth` (scene/validate.ts clamps it).
5. Pictures before shipping: for each species a row at growth 0, 0.25, 0.5, 0.75, 1 in a full tank, plus vallisneria,
   balansae, rotala and the sword at growth 1 in a tank filled to half, front view. Send them with SendUserFile and
   ask Nathan for a verdict per species. Every question about a plant comes with its picture.

Files you own: art/plants.ts, render/plant3d.ts, the plant branch of render/items.ts, the plant entries of
scene/items.ts, the `growth` field in scene/types.ts / validate.ts, the plant rows of the edit box (index.html,
ui/panels.ts). Check HANDOFF for any lane that has since claimed one of these.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests (add test/growth.test.ts: absent growth draws
like today's size, clamping, round-trip) + browser check, git push origin HEAD:main, then
git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main. Stage by path, never commit -a. Update the
"Plant growth" section of HANDOFF.md with what landed and what GR2 / GR3 need. When you finish, preview_stop your dev
server (the app allows only five preview servers per folder). Questions for Nathan stay in your own chat.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions about a model or view come with pictures (SendUserFile), per CLAUDE.md.
Subagents run on Sonnet only.
