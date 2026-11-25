# Handoff: colour-form batch f1 (32 forms of angel, guppy, platy, three-spot), written 2026-11-25

## PAUSED 2026-11-25 (Nathan): species first, colour forms after
Nathan: "maybe the move is to fill out all the species first, then go back and add color variants ... we should abort the
current queue and start doing unique species again (from the existing library, old model to current version B updates)."
- The f1 queue was stopped after 13 sheets (all 9 angel forms; guppy blackmoscow, bluegrass, cobra, fullred). Nothing built,
  nothing filed in formLooks.json. The 19 folders with no sheet keep their prompts.
- The method for colour forms will likely change. A full 5-view sheet per form redraws the shape. Proposed instead: one
  variant sheet holding 4 to 6 forms in side view only, the same pose as the default. Each strip is lined up with the default
  model's outline and painted onto that model (opposite side mirrored; top and front colours taken from the side). Pilot on
  angel, with the 9 full-sheet angel forms already made as the comparison set. Not started; it waits until the species are
  filled out.
- Until then: one queue only = the species queue (b7: `--batch b7`, then the next species batch).

## Start here
- R147 (`research/requests.md`): a colour form of a species is drawn from its own build-B sheet. The app side is done
  (`src/data/formLooks.json`, species.ts `formLookLive`); this batch makes the first 32 form models.
- **Why these 32 first:** angel, guppy, platy and three-spot already draw their default look from a build-B model, while their
  colour forms still repaint the OLD procedural model, so today the forms look like a different fish. Full list of the 104 forms
  still needing a sheet: `research/r147/forms-sheet-list.md`.
- **Nathan's go:** 2026-11-25, "set that up yes" (to setting up this batch). No sheet exists yet.
- Same pipeline as b6 / b7 (`HANDOFF-batch-b6.md`: steps, known fixes, "Never again"). Only the differences are below.

## What is different for a colour form
- **Folder:** `C:/Users/nreed/fish-sheets/<id>-f1-gen/`, `<id>` = species + form id without dashes (`angelkoi`, `guppyjapanblue`).
  It holds `form.json` ({species, form, name, est, id, base_prompt}), `fishshapes.json` (copied from the base fish's b5 folder),
  `species.txt`, `prompt.txt`, and `refs.md` (the reference photos for that colour, 2+ per form, with the written look).
- **Shape = the approved default's prompt, word for word.** Each `species.txt` is a copy of the base fish's b5 `species.txt`
  (the prompt behind the live angelb / guppyb / platyb / threespotb); only COLORATION, the fin colour words, MARKS_SHORT,
  TOP_PATTERN, PATTERN_SHORT and the "Adult, ..." line change. So a form is the same body in another colour, and fins stay the
  standard ones (fin forms still repaint). The b7 snout / nose wording is not added, on purpose: it would change the shape away
  from the approved default.
- **Model id is the form id** (`angelkoi`, not `angelb`). fish-batch reads `form.json`, builds that id with the base species' name,
  sci and TL (fish-build adds the bare species.json row as for any build-B fish).
- **Filing:** when a form builds OK, fish-batch adds it to `src/data/formLooks.json` as that form's look, without an approval
  date. `?photoart` (and `review.html?q=<id>,<species>~f:<form>:`) then shows it; nothing changes for visitors. Nathan's OK on a
  form = add `"approved": "<date>"` to its entry and commit. A form he rejects: delete the entry (the repaint comes back).
- Models are the male / unsexed look (guppy and platy forms are male colours); a female of the species keeps the repaint.

## Steps
1. Prompts: done 2026-11-25 (32 folders, prompts copied to `research/fish-sheets/prompts/<id>-f1-5row.md`).
2. Sheets (Nathan), one queue only, from the folder that has the R147 scripts:
   `python ".claude/worktrees/fervent-agnesi-dabc03/scripts/sheet-queue.py" --batch f1` from the shared folder
   (or `python scripts/sheet-queue.py --batch f1` once the R147 branch is merged). Never while the b7 queue runs: one queue only.
   (`--batch` is new with R147; `--all` would also pick up the 20 waiting b7 folders.) Per fish: clear the box, Ctrl+V, Enter, download.
3. Builds (background), from the R147 worktree (it holds formLooks.json with the fish-batch filing):
   `python -I scripts/fish-batch.py --batch f1 --idle 45`, end the turn; grid at `shots/f1-grid.jpg`.
4. Review: per species, one picture of the default build-B fish beside each built form (tank light; `review.html?q=angelb,angelkoi,...`).
   Add 2+ real photos of the form to that picture (the photo check Nathan moved here), show Nathan, then approve per form in `formLooks.json`.

## Open: the colour text is from written sources, not photos
The three researchers (Sonnet subagents) could read pages only as text: no photo was seen, and several retailer pages were blocked.
The house rule wants each look drawn from 2+ real photos. **Nathan 2026-11-25: "No, check after build"**: the sheets are made from these prompts as they are; each built form is compared
with real photos (2+ per form) at review, before its approval date goes in. A form whose colours are wrong gets its COLORATION fixed
from the photos, then a redo sheet (`--redo`, b6 "Row 2 kept a fin" commands).
Disagreements they flagged: platy sunburst (sources put yellow at the front and orange-red at the rear, the reverse of forms.json's
name "red front, yellow rear"; the prompt follows the sources); guppy white (drawn as the non-albino pearl white, dark eye); angel
smokey (grey front, smoky rear half, faint bars; another source says marbled); angel koi (amount of orange); guppy gold (weakest
sourcing: no male description found); guppy cobra (bars and rosettes on gold); platy calico, platy blue, three-spot gold fin marks.
Eye colours were not sourced for most angel forms (dark with an orange / red-orange rim, kept from the base).

## Watch list
- The sheet may drift back to the wild-type colour (ChatGPT's prior): check row 1 colours against `refs.md` before building.
- Albino angel: no black at all, red-pink eye; the bars must not come back as grey.
- Guppy strains carry most colour in the tail: the tail colour lives in FIN_BULLETS; check the build keeps it (fin cut + autosat).
- Black forms (black angel, black Moscow guppy, tuxedo platy / guppy): the mask threshold (`--thr 8`) and autosat on very dark
  bodies are untested; if the body cuts out wrong, raise the threshold or set `sat` by hand (b6 "Colour hue shift").
- Platinum / white forms: a white body on the white sheet background may lose its outline in the mask; same remedy.

## The 32
Shape source: the base fish's b5 `species.txt`. Sources per form (domains; full notes in `research/fish-sheets/f1-refs.md`):

| model id | species | form | sources |
|---|---|---|---|
| angelalbino | angel | albino | aboutangelfish.com, buildyouraquarium.com, tfhmagazine.com |
| angelblack | angel | black | aboutangelfish.com, aquaticcommunity.com, tfhmagazine.com |
| angelblushing | angel | blushing (est) | aboutangelfish.com, aquaticcommunity.com, tfhmagazine.com |
| angelgold | angel | gold | aboutangelfish.com, aquaticcommunity.com, tfhmagazine.com |
| angelkoi | angel | koi | aquaticcommunity.com, liveaquaria.com, tfhmagazine.com |
| angelmarble | angel | marble | aboutangelfish.com, aquaticcommunity.com, thatpetplace.com |
| angelplatinum | angel | platinum | aquaticcommunity.com, liveaquaria.com, tfhmagazine.com |
| angelsmokey | angel | smokey (est) | aboutangelfish.com, aquaticcommunity.com, aquaticsunlimited.com |
| angelzebra | angel | zebra | aboutangelfish.com, aquaticcommunity.com, tfhmagazine.com |
| guppyblackmoscow | guppy | black-moscow | aquaticarts.com, liveaquaria.com |
| guppybluegrass | guppy | blue-grass (est) | creatures.com, tankfacts.com |
| guppycobra | guppy | cobra | creatures.com, liveaquaria.com |
| guppyfullred | guppy | full-red | creatures.com, tropicaltreasureswyo.com |
| guppygold | guppy | gold (est) | fishforums.net, publikationen.uni-tuebingen.de |
| guppyjapanblue | guppy | japan-blue | aquaticarts.com, creatures.com |
| guppyleopard | guppy | leopard (est) | creatures.com, liveaquaria.com |
| guppymoscowblue | guppy | moscow-blue | livefish.com.au, tankfacts.com |
| guppymoscowgreen | guppy | moscow-green | aquaticarts.com, tankfacts.com |
| guppymoscowpurple | guppy | moscow-purple (est) | light.fish, tankfacts.com |
| guppytuxedo | guppy | tuxedo | aquaticarts.com, creatures.com |
| guppywhite | guppy | white (est) | aquaatlantis.co.za, creatures.com |
| platyblue | platy | blue (est) | en.wikipedia.org, fishkeepingworld.com, modestfish.com |
| platycalico | platy | calico | fishkeepingworld.com, modestfish.com |
| platygold | platy | gold | fishkeepingworld.com, modestfish.com |
| platymickey | platy | mickey | aquariumglaser.de, fishkeepingworld.com, modestfish.com, petsmart.com |
| platyred | platy | red (est) | fishkeepingworld.com, modestfish.com |
| platysaltpepper | platy | salt-pepper (est) | en.wikipedia.org, fishkeepingworld.com |
| platysunburst | platy | sunburst (est) | fishkeepingworld.com, modestfish.com |
| platytuxedo | platy | tuxedo | fishkeepingworld.com, modestfish.com |
| threespotblue | threespot | blue | en.wikipedia.org, fishkeepingworld.com |
| threespotgold | threespot | gold | en.wikipedia.org, fishkeepingworld.com |
| threespotopaline | threespot | opaline | en.wikipedia.org, fishkeepingworld.com, thevetdesk.com |
