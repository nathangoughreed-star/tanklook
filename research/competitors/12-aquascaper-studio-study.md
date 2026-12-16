# Aquascaper Studio vs TankLook: where we are better, what to lead with (R189)
2026-12-16. Checked by hand on both live sites today (tanklook.com build 5872; aquascaperstudio.com and its builder at aquarium.aquascaperstudio.com). Only what each does today counts; their roadmap and our plans are left out. Starting notes: `12-aquascaper-studio.md` (2026-11-25), `dogfood-sheet.md`, request R189. Picture: `research/screens/SH1/aquascaper-vs-tanklook.png` (their hardscape editor | our iwagumi without and with cast shadows).

## What Aquascaper Studio is (3 lines)
A free, one-developer, low-poly 3D aquarium "scaper" in the browser, labelled "Early access". You pick a tank (rimless, framed, bowl, portrait, acrylic), pour and brush-sculpt a substrate, place stone, wood, plants and a handful of fish and shrimp, then "sit with" a live view. The site markets freshwater, saltwater/reef and planted worlds plus guides, but the builder I opened offered 7 freshwater fish and a shrimp tab, and its own FAQ still says saving, publishing and sharing are "still to come".

## Where TankLook is better (each can be seen today)
1. **It answers "will this work?"** Load any example tank (Start a tank > Example tanks > Iwagumi), then the top bar's Habitat check: verdict "Compatible", 85% room used with per-species lines (20 embers count as 14 for room, otos, shrimp), floor use, tank minimums, filtration. They have no check; the site only warns that in a small tank some fish "will go after the others".
2. **It prices and plans a real build.** Same tank: "$1,606 to set up, $42/mo, 1 h 25 min/wk", a Water check ("fits") and Notes. Real gear and a shopping list sit under Equipment and Print. They have lights only; filters are "next".
3. **It keeps your tank.** Autosave plus Save, undo/redo, File menu, Print, and a side-by-side two-tank compare. They cannot save, share or publish yet.
4. **Breadth that works now:** fresh and salt (the 72 gal reef and the clownfish/anemone example both load), blackwater, bowl/betta, terrarium and herp tanks, tank sizes in gallons/inches, an "I want this animal" start. The data behind it is 296 species, 124 with approved build-B fish models (`src/data/fishLive.json`). Their fish list is 7 freshwater species.
5. **Fish quality is still our edge** (Nathan 11-27: "their fish models still suck"). Not re-judged today: the pane would not finish rendering our 3D scene, so look at the SH1 picture and the live site yourself.

## Where they are better (honest)
- **First impression and speed to a pretty tank:** a clean, calm, single-purpose editor; a marketing site with guides and a distinct visual identity. Ours opens on a choose-a-path dialog and a dense toolbar.
- **Direct substrate brush** and chunky, crisp hardscape: Nathan called their hardscape models and lighting "really good ... crisp" (11-27). Our cast shadows (SH1, build 2949) closed part of that gap; rock-for-rock parity is not proven.
- **Look-alike risk is real:** both are WebGL tank scapers with a glass box, low-key UI and "leave it running". Anyone comparing screenshots sees a similar product (R167).
- They are shipping: the site gained saltwater, guides and five tank types since 11-25. Roadmap is saving, sharing, public tanks. A public gallery would be a community hook we lack.

## Lead with
**"Plan a tank that will actually work and see what it costs": the Habitat check plus price, with the finished tank beside it.** One reason: it is the only thing they cannot do in the next few months with one developer and no species-care data, and it is what a buyer needs that a pretty 3D toy does not give them. Lead screenshots and the home page with the verdict panel and the $ total, not the render. Do not lead with graphics or "3D aquarium builder", where the two look alike and they are strong.

## Open questions for Nathan
1. Is the target user the planner/buyer (lead as above) or the aquascaper who wants beauty first? The answer changes the home page and the example-tank order.
2. Do we want a shareable public gallery to match their planned direction (a share link of a saved tank, not a community)?
3. Do you want a direct brush for substrate as a request? I did not test our sculpting against theirs today.
4. Should the start dialog put the example tank with its verdict on screen immediately (currently "Building the tank" covers it for several seconds)?

Not verified today: our 3D render side by side (pane would not draw the scene), their saltwater builder (only the marketing pages), mobile on either.
