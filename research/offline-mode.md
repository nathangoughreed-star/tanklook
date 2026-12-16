# Offline mode (R393): what is stored, what needs the network, what was built

Nathan, 12-16: "I want an offline mode especially if it would be easy. The vast majority of features should be available offline, no?"
Measured 12-16 on a local production build and on https://tanklook.com (build 5872): fresh Chrome profile, the network cut for real (a proxy
that refuses every connection, because Chrome's own "offline" switch does not reach the service worker), HTTP cache off.

## 1. What the app stores and what it loads

| Thing | Where it lives | Offline? |
|---|---|---|
| Saved tanks, settings, last-used values, Keep/Discover state, custom tanks, background pictures | this browser's localStorage (about 5 MB limit; no IndexedDB) | yes, always: it never leaves the device |
| The page, the 3D engine, the first screen | cached by the service worker (`public/sw.js`) | yes after a visit (see below) |
| Lazy chunks: Discover, Settings, Print, Maker, scape/section workspaces, example tank files | files under `assets/` | **was no until visited once**; now saved after the first visit |
| Species / gear / plant / tank pictures (baked stills, `gallery/`, 740 files, 2.7 MB) and backdrops (`art/`, 3.7 MB) | files | **was no until seen once**; now saved after the first visit |
| Fish photo art for the 3D animals (`art/fish/`, 137 fish, 798 files, 25.4 MB) | files, loaded only for fish in the tank | kept the first time a fish is drawn; "Save every animal" button (Settings > Offline use) saves the rest |
| Data tables (species, care, prices, products, deals, rules) | compiled into the JavaScript | yes with the code |
| Fonts | none: system fonts | n/a |
| Share links | the whole tank is inside the link (`#...`), no server | making one works offline; opening one works offline if the app is saved |
| Prices and product links | prices are numbers in the code (price sweep); the product links open the retailer's site | prices yes, links no (they leave the app) |
| AqAdvisor stocking % (optional second opinion) | one Cloudflare Worker (`tanklook-aq.tanklook.workers.dev`) asking aqadvisor.com | **no**: needs the network by nature. Our own stocking check, System Evaluation and every rule run on the device |
| Analytics / maps / AI calls | none in the live app (the AI assistant talks only to a bridge on 127.0.0.1, dev only; the discovery metrics are a local log) | n/a |

## 2. Per feature, before the change (measured, `research/offline-mode.md` probe)

After exactly one visit on a fresh device the app did **not** open offline at all: the page was saved, but the files that run it were fetched
before the service worker took over the page, so none were kept (0 of 66; reproduced on tanklook.com). After a second visit it opened, with
the 65 first-screen files saved; Discover, Settings and Print each showed "Could not load ... Check your connection" (their lazy chunks had never
been fetched); pictures and fish never seen before were missing.

## 3. What was built (one change, no new infrastructure; reworked 12-16 after Nathan: "prompt the user on first load to decide; still in Settings if dismissed")

This is Nathan's design (his message, session user turn uuid `8f80d098-6d3e-4308-9d0a-32d49ba1fe67`, 2026-12-16: "keep the current approach. Upon first load in, I want the user prompted with the decision to download the assets if they ever plan on using it offline. if they dismiss it at that time, it should still be available to be downloaded at any time in the settings menu."). Nothing downloads on its own. The person chooses, once, on the first visit, and the same choice stays in Settings > Offline use.

- `scripts/offline-list-plugin.mjs` (build): writes `dist/offline-list.json`: every file the app reaches (126 code files, 775 pictures; the review page's files left out) and
  `mb`, the whole download including every fish picture (35 MB on this build), so the question and Settings state the real size.
- `src/shell/offlineSave.ts` (loaded lazily after the service worker is running): a first-visit question ("Save for offline use" / "Not now", asked once; either answer
  is remembered in `tanklook.offline`), saving with progress, a "Saved for offline use" confirmation, and a quiet top-up on later visits for someone who saved (only missing files).
- `public/sw.js`: on a `precache` message (with the page's fish picture URLs) saves everything missing, 6 at a time at low priority, reports progress, then drops
  older builds' assets. Cache matching now ignores `Vary` (a host that sends `Vary: Origin` made saved files miss). Caps raised so 130 chunks and 800 fish files are not trimmed.
- Settings > Offline use: the same button with the size, live progress ("Saving... 990 of 1629 files"), "Saved for offline use (date)" and "Check for missing files".
- `src/art/photofish.ts` `photoFishUrls()`; tests `test/offlineFish.test.ts` (every URL names a real file with the loader's `?v=` stamp) and `test/offlineSave.test.ts` (the question is asked once).

Someone who says "Not now" keeps the old behavior: the app still opens offline once it has been visited twice, but never-opened sections, never-seen pictures and unseen fish are missing,
and a first-ever visit followed by no connection leaves only the page itself.

Cold-load budget: 1327 of 1350 KB (was 1325).
