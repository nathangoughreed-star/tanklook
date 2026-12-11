# DP1 packet: `?fitgear`, two separate choices (R343 / QA7; revised after ChatGPT review 7622152488)

The one flag does two different things. Answer each on its own.

## Choice A: the picker correction (ask this one first)

**Question for Nathan:** When you pick animals, should "Fits this tank" stop holding a fish back just because you have not chosen a filter or heater yet (the Habitat card still tells you it is missing)?  Yes / no.

What it does (code: `src/ui/pickerStrict.ts`, flag-on branch): when it judges a candidate animal, it ignores only the two "Filter not chosen" / "Heater not chosen" lines (the same text `lifeSupport.ts` writes on the Habitat card). Every other problem still holds the animal back. It applies to any open Guided project, new or reopened, because it only changes what the picker shows; it writes nothing into the project.

Pictures:
1. `research/decisions/packets/img/DP1-fitgear-neon-off-on.jpg`: same empty 20 gal tank, search "neon". Off: neon tetra and green neon tetra are held back ("Filter not chosen", "Heater not chosen"). On: both show with Add 8; black neon (tank too short) and dwarf rainbowfish (nearly full) are still held back for real reasons. Source: QA7 `research/screens/QA7/O5-fits-neon-*.jpg`.

Live check (block 2, `research/qa/DP1/`, build 5351): on a blank tank with no gear, the flag-off picker held back everything I tried (betta, guppy, zebra danio, cardinal tetra: no Add button; neon search: 4 held back). With the flag on a guppy added fine, and the Habitat card then still said "Heater not chosen: Guppy wants 75-81 F..." and "Filter not chosen: a filter sized for this tank is strongly recommended" (Caution). After choosing a filter, the filter line went away and the heater line stayed. So Habitat keeps explaining missing gear with the flag on.

Options: A1 turn it on for everyone (recommended); A2 leave off.
Recommendation: A1. Reason: with no gear chosen yet (every new blank tank) the flag-off picker blocks almost every animal for a reason the user cannot yet act on, while the Habitat card still reports the missing gear. It changes only the picker's filtering.
Not verified: a project with a filter explicitly declined ("no filter") or one with an undersized filter. The code path suggests no change (a declined filter is not the "not chosen" line, so nothing is suppressed; an undersized filter does not produce those lines at all), but my live attempts at both states did not apply cleanly (the "no filter" checkbox did not appear where I looked; the undersized filter click did not register, cost stayed $140), so this is from reading the code, not from a live result.

## Choice B: add a lid, filter and heater when a new project is built from animals

**Question for Nathan:** When you pick animals and press "Plan a tank for these", should the new tank come with the lid, filter and heater those animals need already added (and priced), instead of starting with an open top and no filter?  Yes / no / freshwater only.

What it does (code: `src/shell/logic/discover.ts`, `animalScene` and `startGear`): only when the door builds a new project. It adds the animals' usual lid, a generic hang-on filter and a sized heater, and the cost includes them. It does not touch projects that already exist.

Pictures:
2. `research/decisions/packets/img/DP1-fitgear-betta-off-on.jpg`: betta door. Off: Habitat Problem, $118, $7/mo (lid and filter missing). On: Compatible, $138, $6/mo. (QA7 capture.)
3. `research/decisions/packets/img/DP1-fitgear-live-5351-betta-problem.jpg`: live today, no flag: the first-use betta path lands on a red Problem right after "Plan a tank for these".
4. `research/decisions/packets/img/DP1-fitgear-marine-live-off-on.jpg`: live build 5351, marine door, 2 ocellaris clownfish. Off: Caution, $664, $47/mo ("Filter not chosen"). On: Compatible, $488, $33/mo.

Live smoke test, doors (build 5351, fresh profile each; `research/qa/DP1/`):

| Door | Flag off | Flag on (saved gear) |
|---|---|---|
| Freshwater, 1 betta | Problem, $118, $7/mo; lid open, no filter | Compatible, $138, $6/mo; glass lid, hang-on filter |
| Marine, 2 clownfish | Caution, $664, $47/mo; lid open, no filter | Compatible, $488, $33/mo; glass lid, hang-on filter |
| Land (gecko) | not reachable: the door picker offers no land animals (search "gecko" finds none) | same |
| Mixed (fish + frog) | not reachable for the same reason | same |

Two things to know about the marine row. The flag-on total is $176 LOWER than flag-off, which I did not explain (the flag only adds gear, so a drop is unexpected; it needs a look before a default flip). And it gives a saltwater tank a generic hang-on filter, which is not a normal marine setup. The betta heater shows in the cost but my saved-design dump only listed the filter, so what exactly was added for the heater is not confirmed.

Save, reload, Share with the flag on (betta door): the saved design, the reload with `?fitgear`, the reload without the flag, the share-link payload and the share link opened in a fresh profile (no flag) all keep the same glass lid and hang-on filter and the same header (Compatible, $138). The only difference between "just saved" and "after reload" is a normalizing `water.salt` false vs absent.

Options: B1 default on for freshwater only; B2 default on for all doors; B3 leave off.
Recommendation: B3 for now, then B1. Reason: freshwater betta is the clear win (Problem to Compatible, $20 more), but marine shows an unexplained $176 price drop and a freshwater-style filter, so marine should not flip until someone explains it. If you prefer to decide now: B1.

## Turning the default back off
Changes future behavior only: new doors stop adding gear and the picker goes back to holding animals back. Any lid, filter or heater already saved in a project stays in that project; removing it would be a separate, deliberate fix. (`?fitgear=0` already forces the flag off for a visit.) How long a change takes to reach live was not verified.

## Not validated
Declined-filter and undersized-filter projects (code reading only, see A); heater contents of the door build; marine cost drop; land and mixed doors (not offered in the door picker).
