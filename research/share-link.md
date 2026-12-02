# Share link (R155 part 1): design note (SL1, 2026-12-01)

**Status:** built and on main since FD unit 2 (build 3027); this note records the choice. The gallery (part 2) is not built.

## Choice: the tank is the URL hash
`#tank=<base64url(deflate(scene JSON))>` (`src/scene/share.ts`). The scene JSON is the same file Save / Download writes, so it
holds tank, animals, plants, scape, gear and the setup's own prices. Compression is the browser's `CompressionStream`.
Why not a server or a gist: the app is static (GitHub Pages / tanklook.com), a server means accounts, moderation and cost, and
the hash gives a growth loop today. Why not a short code: needs storage. Trade-off: links are long (a planted tank is a few
KB); `LONG_LINK` (2000 chars) triggers a "may be cut short by chat apps" notice when copying.

## Behaviour
- **Share:** file menu "Share link" or Save as > Copy share link. Copies the page address plus the hash. Background pictures are left out.
- **Open:** boot sees `#tank=`, decodes, validates through `parseScene` exactly like an opened file (warnings shown), drops the hash
  so a reload keeps the visitor's edits, and lands full-width with the result card ("Start my own" for a shared tank). The tank
  opens as a new, unsaved copy; the sender's tank is never changed (there is no sender-side state to change).
- **Failure (graceful):** empty, bad characters, cut short, non-deflate, or inflating past 5 MB (deflate bomb guard) each give a
  readable message and leave the visitor's own tank alone. Versioning rides on the scene's own `version` field and `parseScene`.
- **Size budget:** the module is ~70 lines and shares code the shell already ships; nothing was added to the first-tank part.
- **Tests:** `test/share.test.ts` (round trip for every example and the default scene, damaged links, bomb guard).

## Privacy
No server, no analytics on the payload: the hash is never sent in an HTTP request, and nothing reads it except the page. What goes
in the link is exactly the scene: tank name, species, gear, notes the user typed, prices the user set on that setup. A user who
types personal text into the tank name or notes shares it, so the copy message says what the link carries.
Anyone holding the link can read it and make their own copy; there is no revoke (a static link cannot be taken back).

## Known gaps / not done
- The visitor gets an editable unsaved copy, not a locked read-only view; "Start my own" on the card is the copy action. A strict
  read-only mode with a labelled "Make my own copy" button would need a view-only flag in the shell (touches many panels); not built.
- Very large scenes (many placed items) can exceed 8 KB links; a hosted short link would be the later fix.
- Part 2 (public gallery / remix) needs storage: out of scope for a static app.

Pictures: `research/screens/FD/share-link-desktop.jpg`, `share-link-phone.jpg` (cold, fresh profile, same tank, same price).
