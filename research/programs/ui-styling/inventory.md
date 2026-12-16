# UI style system inventory and "tells" (R404 / R167), baseline = live tanklook.com 2026-12-16

Source: origin/main `2b21daac0`. Counts are from grep over `src/shell` (+ `src/style.css` for the legacy sheet) and are occurrence counts, not rendered-element counts. Prior competitor audit (13 products, 2026-11-26): `research/ai-tells/audit.md`; this file does not repeat it, it measures our own system for the A/B work. Our screenshots: `shots/` (desktop 1440x900, phone 390x844 @2x), captured by `capture-shots.mjs`.

## 1. Tokens (all in `src/shell/tokens.css`, `:root` lines 3-50)
| Group | Values | Line |
|---|---|---|
| Surfaces | `--bg-app #14181f`, `--bg-panel #1b2029`, `--bg-raised #242a35`, `--bg-hover #2c3340`, `--bg-sunken #11151b`, `--line #2f3644` (all blue-slate, hue about 215-220) | 5-10 |
| Text | `--text #e8ebf1`, `--text-2 #a4adbd`, `--text-3 #6e7789` | 12-14 |
| Accent | `--accent #4f8cff` (blue), `--accent-weak #4f8cff26` | 16-17 |
| Status | `--ok #3fb68b`, `--warn #e3a33a`, `--bad #e5565b` + `-weak` | 18-21 |
| Care levels | `--lvl-1 #6fd3e2`, `--lvl-2 #c2b0ff`, `--lvl-3 #f79bc8` | 23 |
| Overlay | `--glass rgba(20,24,31,.86)` + `backdrop-filter: blur(6px)`; `--shadow 0 6px 24px rgba(0,0,0,.35)` | 24, 44 |
| Type | one family `"Segoe UI", system-ui, -apple-system, Roboto, sans-serif` (nothing bundled); sizes 11 / 12 / 13 / 15 / 20 px | 28-34 |
| Space / size | 4 px grid `--s1..s5` 4-24; `--ctl-h 30`, `--ctl-h-sm 24`, `--row-h 36`, `--rail-w 64`, `--panel-w 380`, `--drawer-w 340`, `--header-h 48` | 36-42 |
| Shape | `--r-ctl 6px`, `--r-card 10px`, `--r-pill 999px` | 43 |
Components defined once in tokens.css: `.btn` 55-62 (4 kinds, 2 sizes), `.seg` 66-70, `.input/.select` 73-75, `.pill` 87, `.chip` 91, `.card` 95, `.sec-head` 108-109, `.group` 111-116, `.cap` 117, `.rail` 124-130, `.glass` ~137. Layout, responsive rules (`@media` 699/899/1099/1539 px) and everything else: `src/shell/shell.css` (1133 lines). Legacy sheet `src/style.css` (hidden by the shell except print and a few pages) has its own uppercase headings.

## 2. Tells candidates in OUR build (counts)
Nathan named: dark blue palette, rounded filter buttons, small capital labels.
| # | Tell | Count | Where |
|---|---|---|---|
| 1 | Blue-slate dark theme + one saturated blue accent (the "dark slate + accent" shape the audit found on 8 of 13 competitors) | 198 uses of `--accent`/`#4f8cff`; 22 `--accent-weak` tints; 6 surface tokens, all one hue; the whole shell is dark only | tokens.css 5-17; used across shell.css |
| 2 | Pill / fully-rounded controls: filter chips, status pills, badges, severity chips, segmented ends | 21 pill-radius rules (`--r-pill`, `999px`); about 38 `pill`/`chip` class uses in markup (Animals/Plants filter chips, header status "Compatible", "fits", "2" on Notes, care tags, sevchip) | tokens.css 87-93; shell.css 295, 523, 1090, 1100, 1123; `animals.tsx:216-218`, `App.tsx:228` |
| 3 | Small uppercase letter-spaced labels | 17 `text-transform: uppercase` rules (8 in shell, 9 in legacy style.css); `.cap` class used about 38 times ("YOUR ANIMALS 45" on phone, section heads, table heads); 18 `letter-spacing` rules | tokens.css 117; shell.css 178, 207, 307, 424, 905, 1098; style.css 41, 123, 477 and more |
| 4 | Left rail: icon over 10.5 px label, active item = 3 px accent bar + tinted fill | 1 pattern, 2 rules (phone: bottom tab bar with same icon-over-label) | tokens.css 124-129; `App.tsx` rail |
| 5 | Starburst "ideas" icon on Discover and "Ideas for Tank"; generic labels "Discover", "Get started", "Surprise me" | 5 icon refs; 14 "Discover" strings (audit section 2) | icons.ts 11; discover.tsx 202; checklist.tsx 21 |
| 6 | Header strip of status chips (Habitat | $ | 75 F | Notes) | 1 strip, 4-5 chips; on phone a second strip above the bottom nav | App.tsx ~228 |
| 7 | Uniform small radii and 1 px borders everywhere ("flat cards", everything boxed) | 47 uses of `--r-ctl`/`--r-card`; 88 `box-shadow` rules (mostly focus/selected rings) | tokens.css 95; shell.css |
| 8 | Glass overlays with blur on the 3D view | 3 `backdrop-filter`; `.glass` toolbars/popovers | tokens.css `.glass`; shell.css |
| 9 | Gradients | 4 in shell.css (art thumbnails), 8 in legacy style.css; none in tokens.css: not a tell here | shell.css 4, style.css 8 |
| 10 | Emoji | 0 in `src/shell`; a few symbol glyphs (warning sign) in `glassSolve.tsx`, `index.html`: not a tell here | per audit |
Biggest 5 for the A/B: (1) blue-slate palette + blue accent, (2) pill chips and badges, (3) small uppercase caps labels, (4) system-font-only single-family type (no personality, differs per device), (5) generic icon-over-label rail + sparkle icon + "Discover/Get started" names. Not tells in our build (keep): flat surfaces, 0 gradients on UI, plain copy, numbers with units.

## 3. What blocks a clean theme switch today
- Colours are fully tokenized (good). Radii are mostly tokenized, but about 21 rules hard-code `999px`/`50%`/`4px`/`6px`; `.cap` casing and tracking are hard-coded (not tokens); rail active style, header chip geometry and the `10.5px` rail label are hard-coded.
- Surfaces are one hue; a light or warm theme also needs `color-scheme`, the 3D view's clear colour/room (separate from CSS) and `#fff` literals (`.btn.primary`, slider thumb) tokenized.
- Fonts: nothing bundled; a bundled face means a `@font-face` (woff2, subset Latin, `font-display: swap`).
Prerequisite work (one small lane, no visual change at default): add tokens `--cap-case`, `--cap-track`, `--cap-size`, `--r-chip`, `--r-badge`, `--on-accent`, `--rail-style`-type hooks, replace the literals above, prove default screenshots are pixel-identical.
