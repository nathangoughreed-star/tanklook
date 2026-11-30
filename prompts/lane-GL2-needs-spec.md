Read research/gear-popular/lights-gl-notes.md ("RESULT 2026-10-27" and the needs-spec list) first, then the `lights` rows added by lane GL in
src/data/gear-catalog.json (ids nicrew-*, viparspectra-v165, smatfarm-*, pawfly-*, mq-*, novique-*, hygger-8w-*) for the row pattern, and
src/scene/lightproduct.ts (the 'hanging' mount, hangingUnits). Memory: shared-folder-commits.md, push-live-is-fine.md, real-gear-true-colours.md,
us-units-in-chat.md.

You are lane GL2: finish the lights GL could not read. Use Claude in Chrome (mcp__claude-in-chrome__*, load with ToolSearch), NOT the built-in
browser, so Nathan does not have to watch; work in a background tab of his Chrome, which is signed in to Amazon. Never type credentials; if
Amazon asks for a sign-in or a CAPTCHA, stop and tell Nathan.

Products (read the product page for exact name, brand, WATTS, dimensions of the fixture itself, price, rating count, "bought in past month",
photo URL for colours): Kessil A80 Tuna Blue (B01LW8U9QP) and Tuna Sun (B0749X5BP2); AquaIllumination Prime 16 HD (maker site if not on Amazon);
SMATFARM 60 W (B0BZYQ78WF); NEOAQLUX 24/7 12-18 in (B0G4Z7D8C2 and B0G4ZS17YK); AQQA 24/7 (B0D3C2LTQ9 18-24 in, B0D9D4K2K4 clip,
B0GT93GR8P 24 W); SEAOURA 11 in submersible (B0CJ2TCGMT) and 27 in; COVOART 15 in; AQUANEAT 7.5 in submersible (B096V7L5LF, watts);
hygger multi-channel clip (B0FPWM4NS2). Amazon's spec table gives PACKAGE size: take the fixture size from the bullets or the maker. A spec you
cannot read stays out and the product stays "needs spec".

Rules: same as GL. A row only where the picker changes a number; true per-part colours; est lists estimated fields; `par` only with a stated
depth; no scene version bump. Reuse the 'hanging' mount for compact reef boxes (Kessil: coverage 14-24 in, set coverageMm from the maker).
Add rows with a script like the one GL used (indent-1 JSON round-trips exactly). Update the count in test/gearCatalog.test.ts (LIGHT_PRODUCTS
length and mount counts). Run tsc and the full suite in a clean worktree off origin/main before reporting (the shared folder holds other chats'
uncommitted edits). Commit by path, never -a; do not push. Report ONCE to the coordinator: shas, rows added, what is still "needs spec".
Update the status line in research/tech-audit.md. US units in chat. Hand off at about 12 % context.
