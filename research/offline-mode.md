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

## 3. What was built (one change, no new infrastructure)

- `scripts/offline-list-plugin.mjs` (build): writes `dist/offline-list.json`, every file the app reaches (125 code files, 2.2 MB downloaded;
  770 pictures, 6.4 MB). The review page's own files are left out.
- `public/sw.js`: after a visit the page sends `precache`; the worker saves anything on the list it does not have yet (6 at a time, low
  priority), then drops files of older builds. On every connection, phones and mobile data included (no Data Saver / 2G skip, Nathan 2026-12-16). Cache matching now ignores `Vary` (a host that sends `Vary: Origin` made
  saved files miss). Caps raised so 130 chunks and 800 fish files are not trimmed.
- `src/art/photofish.ts` `photoFishUrls()` and Settings > Offline use: "Save every animal (about 25 MB)", with a count of how many are saved.
- `test/offlineFish.test.ts`: every URL the button fetches names a real file with the loader's `?v=` stamp.

Cold-load budget unchanged (1325 of 1350 KB): the extra download starts after the page is quiet.

When a save that downloaded something finishes without a failure the worker tells the page, and the page shows a one-time message ("Saved for offline use ...", flag `tanklook.offlineNotice` in localStorage; none if storage is blocked). Settings > Offline use says about 9 MB in the background and 25 MB for every animal.
