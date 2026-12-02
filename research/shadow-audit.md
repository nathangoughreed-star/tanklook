# Shadow audit (lane SD1, R263, 2026-12-01)

Nathan's picture: the ?scene=bh1&bh tank, light sand, driftwood, rock. Stills of the same tank with passes toggled: `research/screens/SD1/` (script `scripts/sd1-shots.mjs`, `FX=-shadows` etc.).
Honest limit: fish roam, so no two stills show identical fish positions, and I could not reproduce the angelfish / the exact jagged polygons (my bh1 build has no angelfish in view); the table separates what I verified from what is read from the code.

## What casts shadows
| Pass | File | Casts from | Receives on | Cost |
|---|---|---|---|---|
| Cast shadow map (fx `shadows`, SH1) | castPass.ts / castShadow.ts | hardscape, plants, gear (not fish) | sand, hardscape, fish cards | one depth pass only when scene/light changes; per-pixel 16 taps |
| Fish contact blob | build.ts `contactShadow` | every fish, shrimp, snail | sand only (a flat textured quad) | one mesh per animal |
| Hardscape contact blobs (fx `contact`) | contact.ts | stones, wood, caves, plants | sand (draped 21x21 grid, multiply blend) | one merged mesh |
| Caustic shade columns | scene/shade.ts | scape | caustic light | uniforms |
| Round-tank / room contact | roomLight.ts | stand, walls | room | one mesh |

## Shape / pass / cause / fix
| Shape in the picture | Pass | Cause | Fix |
|---|---|---|---|
| Detached soft smear far below the gudgeon | fish contact blob (verified in code: opacity 0.5*exp(-lift/0.8w), cut only below 0.03, spread grew with height) | a fish 2+ body lengths up still drew a faint blob directly under it; the sand under a high fish reads as "floating apart" | blob gone beyond 1.6 body lengths, falls off faster (0.5w), widens and fades more with height (**fixed**) |
| Tiny dark ellipses under shrimp | fish contact blob | same code, shrimp are tiny and low so the blob is tight and dark | unchanged in look (physically right for a creature on the floor); lift cutoff stops the ones that swim |
| Large pale-grey polygons with hard straight cuts | cast shadow map | the edge softness was a constant 3x3-texel PCF: a branch 6 in above the sand got the same razor edge as a stone's foot; the 82% depth makes every shadow a strong grey shape, and a map texel is a straight stair step | penumbra now grows with the blocker's height above the receiver (blocker search, per-pixel rotated taps), so high objects throw soft broad shadows, grounded ones stay tight (**fixed**). Depth (0.82) left alone: Nathan approved it in SH1. |
| Hard shadow shapes of unclear origin | cast map + hardscape contact blob together | two systems both darken under the same piece with different shapes | contact blobs are meant for the foot only; not changed. Follow-up if it still reads |
| Fish do not cast (no shadow of the angelfish on the sand except its blob) | by design (fish move; map redraws only on scene change) | | not changed |

Direction: the fixture shadow camera looks straight down from the middle of the emitters, so shadows fall straight below caster, which matches a top light; the fish blob is also straight below. They agree.

## Perf
Old: 16 taps per lit pixel. New: 6 blocker taps (early exit to "lit" if none, so most open sand costs 6) plus 16 filter taps under a shadow. Shadow-map pass cost unchanged (still redrawn only on scene change). Alternate-frame A/B NOT yet measured (shared PC); expected cost is small on open sand, about +35% of the shadow term only inside shadows. First-tank size: 1344 -> 1348 KB of 1350.

## Real aquarium references (soft, top-lit; tight under things on the floor)
- Planted tank photos with LED bars and the effect of a broad source on shadow hardness: https://www.tfhmagazine.com/articles/aquarium-basics/replicating-nature-with-aquarium-lighting and https://www.2hraquarist.com/blogs/light-3pillars/light_fixture_spread (spread sources give softer, less aggressive shadows)
- Aquatic Gardeners Association showcase photos (sand, wood and stones, soft diffuse shadows): https://showcase.aquatic-gardeners.org/2020/show450.html and https://showcase.aquatic-gardeners.org/2023/show439.html
- Bulk Reef Supply shadow test of 50 lights (point vs bar sources): https://www.bulkreefsupply.com/content/post/brstv-investigates-lighting-shadows-50-reef-tank-lights-tested

## Pass 2 (2026-12-02, live 3844 reproduced with ?scene=bh1&bh via scripts/sd1-live.mjs; pictures in research/screens/SD1/pass2/)
| Shape | Pass 1 fixed it? | Cause found | Pass 2 |
|---|---|---|---|
| (b) detached smear under a gudgeon | NO, still on live (strip-b) | the fish blob was sized and placed ONCE at the fish's home pose; roam.ts then only slid it along x/z at the home's height, so a fish that rose kept a dark blob and a fish over a hump left it buried or floating | fitted every frame to the fish's current height and the ground under it (build.ts `contactShadow` .fit, called from roam.ts): gone past 1.6 body lengths |
| (c) tiny ellipses under shrimp | n/a | ellipse was 0.95 body length with a falloff that hid half of it | 1.1 body length, width at least 0.22 length: matches the body footprint (strip-c) |
| (a) big jagged pale polygons on the sand | NOT fixed | not an angelfish shadow. They stay with `?fx=none` (every shadow, caustic, contact, berm and ground pass off), so they are in the sand mesh itself (ground slope shading and its rippled geometry, build.ts ~1105-1150). The berm skin (`fx embed`) adds a second pale hard-edged polygon (strip-a-berm-cause). | cast-shadow minimum penumbra raised from 1.5 to 4 texels so low-poly rock silhouettes stop reading as hard polygons. The sand-mesh polygons need their own lane. Also found: two hard vertical tone steps on the sand at fixed positions (anti-tiling / tile seams), independent of every fx flag. |

Size: first-tank total 1349 KB of 1350 (pass 2 adds nothing measurable). Perf: alternating runs on/off of `fx shadows`, headless, 6 s each, 2 rounds: 16.66/16.65/16.64/16.67 ms per frame, i.e. vsync-capped, so the shadow pass cost is below what this machine shows; not a per-frame A/B.

## Pass 3 (lane SD2, 2026-12-02): shape (a), the big jagged pale polygons, solved
Cause (reproduced, own dev server on the worktree; A/B in research/screens/SD2/SD2-before-after.png): they are NOT the sand mesh and NOT the cast map. They are the fish contact blobs (the flat quads under every fish), sliced by the rippled sand mesh (up to ~15 mm lumps over a 14 mm grid) that pokes through a flat quad lying at the smooth ground height. Still there with fx=-embed, -contact, -ground and none; the bigger the fish (angelfish), the bigger the polygon. SD1 saw them with `fx=none` and read that as "in the sand mesh".
Fix (build.ts contactShadow): the blob is a 6x6 grid draped on the drawn surface (surfY, the same grid the berms and litter lie on) and refitted every frame with the fish; 0.5 mm above it. Cost: 49 vertices x ~25 per scene, about 0.6 ms/frame worst case with every animal refit (microbenchmark in the page; a CPU cost, so the alternate-frame GPU A/B does not apply). Size: about +0.2 KB.
Method note: an earlier dev server on this machine served stale code (old contactShadow); always grep the served source for a marker before shooting.
