# Challenge D: AqAdvisor proxy and hotlinked photos (risk read, not legal advice)

## 1. Proxy (worker/aqadvisor-proxy.js, VITE_AQ_PROXY=https://tanklook-aq.tanklook.workers.dev)
- Fetches: GET http://aqadvisor.com/AqAdvisor.php?<form fields> per distinct tank + stocking; parses ONLY the number in "stocking level is N%". Nothing else from the page is stored or shown.
- Cached: that integer in Workers KV for 7 days, keyed by the normalised query. Plus health/call logs (30 d).
- Politeness controls: origin allowlist, strict selector regex (not an open proxy), 2 new requests/min, 10-min circuit breaker after any failure, 200 fresh calls/UTC day cap, 5-min HEAD uptime ping to aqadvisor.com home. Honest user-agent "TankLook stocking check (tanklook.com; results kept 7 days)".
- Shown to users: a percentage. Attribution/link-back: not in the worker; I did not verify the UI (src/shell/logic/aq.ts, drawers.tsx) for a visible "AqAdvisor" credit or link.
- Note: aqadvisor site reportedly went down 3 times on 2026-10-09 under light automated use (per code comments).

## 2. Hotlinked images (all src/ occurrences of image URLs)
Overall (src + public, regex of .jpg/.png/.webp): m.media-amazon.com 120, media2.cdn.bulkreefsupply.com 29, thatpetplace.com 22, i.ebayimg.com 12, aquaforestaquarium.com 10, cdn11.bigcommerce.com 7, image.chewy.com 6, i5.walmartimages.com 6, seachem.com 4, undergroundreptiles.com 4, penn-plax 4, commons.wikimedia.org 4, aqueon 3, aquariumcoop 3, modestfish 3, others 1-2.
Gear catalog (src/data/gear/*.json, demand-*.json) carries the Amazon/BRS ones. Bundle photos (src/data/deals.json "img", used by src/shell/kits.tsx DealPic, referrerpolicy=no-referrer, falls back to a drawn tile on error): Petco scene7 15 + assets.petco.com 5 + target.scene7 1, Walmart 6, Chewy 4, Amazon 3, joshsfrogs 1.
Top 3 by count: Amazon (media-amazon), BulkReefSupply CDN, ThatPetPlace.

## 3. Terms actually read
- http://aqadvisor.com/robots.txt: HTTP 404 (no robots rules).
- http://aqadvisor.com/ : no terms of use, copyright or automated-access statement found. Page says it "has been built for you to share with other aquarium hobbyists" and asks users to post the link on other sites; it is bookmarkable; affiliate disclosure (Amazon commission). Only a Privacy Policy exists (articles/PrivacyPolicy.php, not read).
- Retailer terms: NOT obtained. amazon.com conditions-of-use URLs (nodeId=GLSBYFE9MGKKQXXM and 508088): HTTP 503. bulkreefsupply.com/terms-and-conditions: 404. thatpetplace.com/terms-and-conditions: 404. petco.com terms: 403. walmart.com terms: bot-check page. chewy.com terms: 404. No clauses quoted; I will not paraphrase from memory. (Commonly, large retailers' terms prohibit automated access and reuse of content; unverified here.)

## Verdicts and mitigation
- AqAdvisor proxy: LOW-MEDIUM. No stated terms, no robots block, tiny footprint (integer, capped, honest UA). Residual risks: unattributed use of their calculation, load on a small site, undocumented permission. Mitigation: email the author (contact via site) to ask permission and offer a visible "Stocking level by AqAdvisor" link-back next to the result; keep caps.
- Hotlinked Amazon images (largest count): MEDIUM-HIGH for the 120 gear images; Amazon's terms were not readable here, and Amazon images are normally licensed only via Associates/Product Advertising API. Mitigation: replace with plain text links, or use Amazon Associates image/PA-API (requires affiliate account) or drop images.
- BulkReefSupply, ThatPetPlace: MEDIUM (terms unread). Mitigation: plain links, or ask for permission/affiliate image feed.
- Petco/Walmart/Chewy bundle photos (about 36): MEDIUM (terms unread; hotlinking, no copying, referrer stripped, fallback tile). Mitigation: text-only card with link; or affiliate feed images.
- Do not self-host thumbnails as a fix.
