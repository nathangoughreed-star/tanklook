# L7 Adversarial application correctness: state, persistence, undo/redo, edge cases

Sprint 2026-12-04, lane L7. Read-only: every finding below is derived from the code at `5289def4d` (origin/main, build 4441). Nothing was run except two small node scripts over source and example files (field lists, share-link sizes). No vitest, build, browser or install. Tests are written out as SKETCHES and have not been executed; ids and fixtures in them are illustrative.

Classification follows the charter: **VERIFIED DEFECT** = reproducible by reading the cited lines; **HYPOTHESIS** = plausible, with the experiment that settles it; **PREFERENCE** = taste.

## 1 Scope and what I read

Read in full: `src/scene/store.ts`, `validate.ts`, `share.ts`, `library.ts`, `images.ts`, `builds.ts`, `src/shell/boot.tsx`, `App.tsx`, `files.tsx`, `src/ui/logic/files.ts`, `src/shell/logic/files.ts`, `start.ts`, `src/units.ts`, `src/main.ts`, `public/sw.js`. Read in the relevant part: `customTanks.ts`, `propagate.ts`, `growtime.ts`, `items.ts` (`clampItem`), `brush.ts` (`parsePatches`), `src/shell/logic/plants.ts`, `workspace.ts`, `compare.ts`, `src/shell/discover.tsx` (This or that), `src/demand/pinned.ts`, `engine.ts` (light price), `src/ui/projectStart.ts`, `newTank.ts`, `physics.ts` (glass units). Research read: `research/share-link.md`, `research/audits/invariants.md`, `research/audit-2026-11-12.md` (found-while-checking and not-covered), `research/tech-audit.md` (grep for undo, autosave, storage, tabs: no hits on these topics). Tests read for coverage, not run: `test/growtime.test.ts`, `propagate.test.ts`, `split.test.ts`, `sl2.test.ts`, `iv1.test.ts`, and a grep of all 72 test files that build a `Store`.

What earlier work covers and I did not redo: the stocking invariants (S244/S245), share-link decode guards (`test/share.test.ts`), the DX5 replace guard (`test/dx5.test.ts`), IV1 persistence during Discovery (`test/iv1.test.ts`), SL2 corrupt-save reporting (`test/sl2.test.ts`). PF2 overlap (gear registry, transmission textures): none of the findings below touch render retention.

The state machine in one paragraph, because every finding hangs off it. One `Store` holds the scene. `update()` snapshots the whole scene as a JSON string onto `undoStack` (cap 200, `store.ts:32, 317-321`), mutates, normalizes, emits a kind (`scene`, `view`, `select`, `load`). `restore()` (undo, redo, `rollback`, `restoreAll`) parses a snapshot back and emits `load` (`store.ts:355-368`). `boot.tsx:57-60` autosaves `persistText()` to one localStorage key, `tanklook.scene`, 400 ms after ANY emit except `select`, camera moves included, and dispatches `ui2:saved`. Boot reads that key through `parseScene`, a whitelist parser that rebuilds every object from known fields (`validate.ts:218-426`). Several features keep session state OUTSIDE the store (the growth preview's `mark`, the split view's `editOn`, `landing.untouched`, the glass-units module variable). Most defects below are places where one of those outside states, or the single autosave slot, disagrees with the scene after an undo, a reload, a second tab or a failed write.

## 2 Verified defects

Ranked by harm to a user's work. Each has: recipe, evidence, why it matters, test sketch.

### D1 (high) An unreadable autosave is destroyed by the first camera move after boot; partial losses on resume are silent
**Recipe A (total loss).** 1. `localStorage['tanklook.scene']` holds text `parseScene` rejects (a newer `version`, or any exception thrown inside a parse helper on unusual data). 2. Load the app: `Store.loadLocalChecked` returns `{ scene: null, error }` (`store.ts:408-413`), boot shows "Your last saved tank could not be opened ... This is a new tank" (`shell/logic/files.ts:63-66`) and builds `new Store(freshScene())` (`boot.tsx:43`). 3. Orbit the camera once. 4. 400 ms later `save()` runs `store.saveLocal()` with no condition (`boot.tsx:58-59`): the unreadable text, which was the user's only copy, is replaced by an empty tank.
**Recipe B (silent partial loss).** A saved tank holds a species id, plant or decor variant, light or stand product, or colour form that the current catalogue no longer has. On resume `parseScene` drops them and returns warnings ("N fish of unknown species were skipped", `validate.ts:243, 263, 436, 459`; products at `:302, :356`; forms at `:259-260`), but `loadLocalChecked` returns only `.scene` (`store.ts:412`): the warnings are discarded. The first emit rewrites the slot without the dropped things. Opening a FILE shows the same warnings in a toast (`files.tsx:141`); resume, the most common open of all, shows nothing.
**Why it matters.** The error message invites the user to carry on, and carrying on erases the evidence. It also erases the only reproduction of whatever parser bug caused the failure. The merge queue can revert a landing (`CLAUDE.md`): if a reverted change had bumped `SCENE_VERSION` (10 today, `types.ts:10`), every tank autosaved under it hits recipe A.
**Incidence.** Mechanism verified. How often real saves fail to parse is unknown (hypothesis H4); catalogue restructures do happen (`sessileMigrate.ts`, the retired `equip` items at `validate.ts:434`), each needing a hand-written migration to avoid recipe B.
```ts
it('an unreadable autosave is kept, not overwritten (SKETCH)', () => {
  const st = fakeStorage({ 'tanklook.scene': '{"version":999,"tanks":[{}]}' });
  expect(Store.loadLocalChecked(st).error).toBeTruthy();
  const store = new Store(freshScene());
  store.cam(c => { c.az += 5; }); store.saveLocal(st);            // what boot.tsx:58-59 does after the first orbit
  const all = Object.values(st.dump()).join('\n');
  expect(all).toContain('"version":999');                         // today FAILS: the only copy is gone
});
it('resume reports what the parser dropped (SKETCH)', () => {
  const sc = sceneWith({ fish: [{ id: 1, species: 'no-such-fish' }] });
  const r = Store.loadLocalChecked(fakeStorage({ 'tanklook.scene': JSON.stringify(sc) })) as { warnings?: string[] };
  expect(r.warnings?.join(' ')).toMatch(/unknown species/);       // today FAILS: no warnings field
});
```

### D2 (high) A failed autosave reports "saved"; uploaded pictures are never removed, so the quota only fills
**Recipe.** 1. Fill the origin's localStorage (about 5 MB in Chrome and Safari). The app does this itself: every uploaded background picture is stored as a data URL of up to 8,000,000 characters under `tanklook.img.<hash>` (`images.ts:19-29`) and no code path ever removes one (a grep for `removeItem` over `src/` finds none for `tanklook.img.`); saved-tank thumbnails add to it (`library.ts:31-36`). 2. Edit the tank. 3. `saveLocal` throws inside its `try` and swallows it (`store.ts:404-406`); `boot.tsx:58` dispatches `ui2:saved` regardless; `App.tsx:275` sets the dot to saved and the tooltip reads "Autosaved. Save puts it in your saved tanks." (`shell/logic/files.ts:41-46`). 4. Reload: the tank is the last one that fit, possibly days old.
**Why it matters.** The one moment the app must not say "saved" is the moment it says it. Explicit Save does report a full store (`library.ts:43`), so the code already has the right sentence; autosave never uses it.
```ts
it('a failed autosave does not report saved (SKETCH)', () => {
  const st = { getItem: () => null, setItem: () => { throw new DOMException('full', 'QuotaExceededError'); } } as unknown as Storage;
  expect(new Store(defaultScene()).saveLocal(st)).toBe(false);    // today: returns undefined, and boot fires 'ui2:saved' anyway
});
it('pictures no saved tank or autosave uses are removed (SKETCH)', () => {
  const st = fakeStorage(); const { id } = putImage(TINY_PNG);    // then: no scene references id
  sweepImages(st, []);                                            // proposed helper
  expect(st.getItem('tanklook.img.' + id)).toBeNull();
});
```

### D3 (high for those affected) With site storage blocked, the app boots to a blank page
**Recipe.** 1. Block site data for the origin (Chrome "block all cookies" or a per-site block; Safari "block all cookies"; a sandboxed iframe without `allow-same-origin`). In those states reading `window.localStorage` itself throws `SecurityError`. 2. Load the app. `bootShell` first removes the page's markup and disables its stylesheets (`boot.tsx:30-35`), then calls `Store.loadLocalChecked()` (`boot.tsx:38`). Its parameter default `storage = globalThis.localStorage` (`store.ts:408`) is evaluated BEFORE the function body, so the `try` inside never sees the throw. The promise from `main.ts:23` has no catch. Result: an empty page, no message.
**Same flaw in** `saveLocal` (`store.ts:404`) and `loadLocal` (`:414`): had boot survived, every autosave would throw from a timer and the dot would stay on "Saving…".
**Why I call it verified.** The evaluation order of a default parameter is language semantics, and every other storage module in the codebase guards the read (`const ls = () => { try { return globalThis.localStorage; } catch { return undefined; } }` in `library.ts:13`, `images.ts:9`, `ui/logic/files.ts:13`, `fxPrefs.ts:35`, `shell/logic/view.ts:47`), which shows the intent. The browser half (the getter throwing) is documented behaviour I could not exercise here; see section 8.
```ts
it('boots and saves quietly when reading localStorage throws (SKETCH)', () => {
  const real = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new DOMException('denied', 'SecurityError'); } });
  try {
    expect(() => Store.loadLocalChecked()).not.toThrow();          // today FAILS: throws before the try
    expect(() => new Store(defaultScene()).saveLocal()).not.toThrow();
  } finally { if (real) Object.defineProperty(globalThis, 'localStorage', real); }
});
```

### D4 (medium-high) Two tabs: the stale tab's camera move overwrites the other tab's work
**Recipe.** 1. Open the app in tab A and tab B (the natural way to compare two ideas). 2. In A, build for ten minutes; A autosaves. 3. Switch to B, which still holds the scene from step 1, and orbit the camera. 4. B's `view` emit schedules an autosave (`boot.tsx:59` excludes only `select`); B writes its old scene over A's. 5. Close both, come back: A's ten minutes are gone. Nothing listens for the `storage` event (grep over `src/`: no listener), so neither tab can know.
**Related, same root.** `tanklook.libCurrent` (`ui/logic/files.ts:17`) is one global pointer shared by all tabs, so "which saved tank is this project" in tab A changes when tab B opens a different saved tank. `planSave` then calls A's own entry "a different tank" (`files.ts:52-56`). It asks before replacing, so no loss, but the question is false.
```ts
it('a tab that only moved its camera does not overwrite a newer save from another tab (SKETCH)', () => {
  const st = fakeStorage(), A = new Store(defaultScene()), B = new Store(defaultScene());
  A.update(s => { s.name = 'ten minutes of work'; }); A.saveLocal(st);
  B.cam(c => { c.az += 5; }); B.saveLocal(st);
  expect(Store.loadLocal(st)!.name).toBe('ten minutes of work');   // today FAILS: 'My tank'
});
```

### D5 (medium-high) The growth Time preview is never closed: leaving the Plants panel, Ctrl+Z, a reload or a share half-keeps it
The preview is a session held outside the store: `st.sess = { mark }` (`shell/logic/plants.ts:110`). While it is open the scene really is in the previewed state: every plant has `planted`, `grow.time` is the slider value, and the plants "born" by that Time are real entries in `items`, tagged `brood` (`propagate.ts:165-186`). The panel then asks Keep or Undo (`plants.tsx:100`). Four exits skip the question:
1. **Leave the panel.** `plants.tsx:66` runs `g.dispose()`, which is `stop(); unsub();` (`plants.ts:135`): `stop` sets `sess = null` (`:112`) and nothing calls `endGrow` or `rollback`. The tank stays grown, the daughters stay tagged, the prompt is gone. Reopening Plants shows Time 0 (`growthView`, `plants.ts:62`: `rel` mode with no session reads 0) over a tank that is at, say, 50 %.
2. **Ctrl+Z during the preview.** The `load` emit makes the session `stop()` (`plants.ts:114`) after one coalesced slider step is undone: a mid-preview state with no session.
3. **Reload, crash or closed tab.** Autosave has already written the mid-preview scene (any emit, 400 ms). On load `parseItems` rebuilds each item from a whitelist that has no `brood` (`validate.ts:439-452`), so every preview daughter comes back as an ordinary plant with its `parent`. `planBroods` treats `brood == null` as real (`propagate.ts:116`), so they now breed in the next preview, and scrubbing Time back to 0 no longer removes them. A what-if has become the design, with no undo (the stack is session memory).
4. **Save, Download or Share while the prompt is up.** Same serialization, same result for whoever opens it.
**Existing coverage.** `test/propagate.test.ts:136-146` round-trips only AFTER `endGrow`; `test/growtime.test.ts:176-190` tests `rollback` with the session intact. The four exits are untested.
```ts
it('leaving the Plants panel mid-preview leaves no preview state behind (SKETCH)', () => {
  const store = new Store(sceneWithBreedingPlant()); const g = createGrowth(store, () => {});
  g.move(60); g.release();
  expect(store.tank.items.some(it => it.brood != null)).toBe(true);
  g.dispose();
  expect(store.tank.items.some(it => it.brood != null)).toBe(false);   // today FAILS
});
it('a save taken mid-preview does not turn preview daughters into real plants (SKETCH)', () => {
  const sc = sceneWithBreedingPlant(), t = sc.tanks[0], n0 = t.items.length;
  beginGrow(t); syncBroods(t, 0.6); setGrowTime(t, 0.6);
  expect(t.items.length).toBeGreaterThan(n0);
  expect(parseScene(JSON.stringify(sc)).scene.tanks[0].items.length).toBe(n0);   // today FAILS: all daughters load, untagged
});
```

### D6 (medium) `rollback` and `squash` break once the session has 200 undo steps
`mark` is the undo stack's LENGTH (`store.ts:335`). At the cap, `pushUndo` shifts the oldest entry out (`:319`), so the length stays 200 and every index a caller holds silently points one step later per push.
**Recipe.** 1. Make 200 or more separate edits in one session (each placed plant, each drag, each slider touch is one; a long scaping session gets there). 2. Open Plants, drag Time, press **Undo** on the Keep/Undo prompt. `rollback(200)` hits `if (this.undoStack.length <= mark) return;` (`:340`) and does nothing, after `stop()` has already ended the session (`plants.ts:123`). The tank stays grown; the button did nothing. With the mark at 199 and two pushes, `rollback(199)` restores `undoStack[199]`, which is now a MID-preview snapshot.
**Other callers of the same arithmetic.** `adoptTank` (`ui/projectStart.ts:53-54`): the name change and the proposal stop being one undo step. `ui/tierBox.ts:40-45`: same. `assistant/execute.ts:86, 104`: reports `undoSteps: 0` for an action that did push.
```ts
it('rollback returns to the marked state when history is at its cap (SKETCH)', () => {
  const store = new Store(defaultScene());
  for (let i = 0; i < 205; i++) store.update(s => { s.name = 'n' + i; });          // MAX_HISTORY is 200
  const before = JSON.stringify(store.scene), mark = store.mark;
  store.update(s => { s.name = 'preview 1'; }); store.update(s => { s.name = 'preview 2'; });
  store.rollback(mark);
  expect(JSON.stringify(store.scene)).toBe(before);                               // today FAILS: still 'preview 2'
});
```

### D7 (medium) Fields the app writes but the loader does not read: lost on every reload, save, open and share
`parseScene` is a whitelist. I listed every field of `Fish`, `Item` and `LightSettings` in `types.ts` against the parser. Fish: all 18 are read. Three gaps elsewhere:
| Field | Written by | Read back? | What the user sees |
|---|---|---|---|
| `Item.stemsMax`, `Item.densMax` (`types.ts:352`) | the "Patch limit" and "Mat limit" sliders (`itemEdit.ts:61-62`, shown at `shell/logic/scape.ts:276, 281`; lane PD1, 2026-11-30) | no (`validate.ts:439-452`) | their own limit resets to the guess after a reload; `patch.ts:36, 43` then caps the patch differently |
| `LightSettings.bundled` (`types.ts:170`) | a deal scene (`demand/dealscene.ts:41`) | no (`validate.ts:285-313`) | `engine.ts:158` prices a kit's own light as a basic LED bar only while `bundled` is set; after a reload the same tank prices that light as a planted light: the set-up cost changes with no edit |
| `Item.brood` (`types.ts:370`) | the Time preview | no | see D5 |
Undo keeps all of them (snapshots are raw JSON), so the loss appears only across a reload, which is why in-session testing never shows it.
```ts
it('every optional field the app can write survives parseScene (SKETCH)', () => {
  const sc = sceneWithClumpPlant(); const it = sc.tanks[0].items[0]; it.stemsMax = 12; it.densMax = 150;
  sc.tanks[0].light = { ...sc.tanks[0].light, watts: 18, bundled: 18 };
  const back = parseScene(JSON.stringify(sc)).scene.tanks[0];
  expect(back.items[0].stemsMax).toBe(12);                       // today FAILS (undefined)
  expect(back.items[0].densMax).toBe(150);                       // today FAILS
  expect(back.light.bundled).toBe(18);                           // today FAILS
});
```
The durable version of this test is generic: build one fixture with EVERY optional field of `Fish`, `Item`, `LightSettings`, `RenderSettings`, `TankSetup` set, round-trip it, and compare key sets. A new field then fails the test until the parser learns it.

### D8 (medium) Compare view: undo can leave the panel showing one tank and editing the other
`restore()` takes `scene.active` from the snapshot (`store.ts:357, 361`) but `editOn` is session state that `syncEditOn` only trims to the tank count (`:377-380`). `setEditing` changes `scene.active` directly, outside history (`:158-167`).
**Recipe.** 1. Compare (split): `editOn = [false, true]`, `active = 1`. 2. Change anything in tank B (snapshot taken with `active: 1`). 3. Switch the Edit choice to "A" (`setEditMode`, `shell/logic/compare.ts:23-29`): `editOn = [true, false]`, `active = 0`. 4. Ctrl+Z. Now `active = 1`, so `store.tank` (what every panel draws, `:81`) is B, while `targets` (what `store.edit` writes, `:107-111, 115-118`) is `[0]`, tank A. The Edit bar says "A", the panel shows B's values, and the next slider writes B's value into A. Because a split copies ids ("a fish added to both tanks gets the same id", `:169`), "delete the selected fish" removes that id from the tank the user is not looking at.
`test/split.test.ts` covers `setEditing` and `targets` but never after an undo.
```ts
it('after undo the shown tank is one of the edited tanks (SKETCH)', () => {
  const st = new Store(defaultScene()); st.splitTank(); st.edit(t => { t.lid = 'hood'; });
  st.setEditing(0, true); st.setEditing(1, false); st.undo();
  expect(st.targets).toContain(st.scene.active);                 // today FAILS: active 1, targets [0]
});
```

### D9 (medium-low) The "no silent wipes" guard has two holes
**Hole 1: undo does not clear `landing.untouched`.** After an example, a share link or the animal door the flag is set to true (`files.tsx:110, 148`; `discover.tsx:213`) and only a `scene` emit clears it (`boot.tsx:49`). Undo emits `load`. Recipe: 1. Have a tank with work. 2. Open an example and answer "Replace". 3. Press Ctrl+Z, as the toast suggests ("Undo brings the previous tank back"). Your tank is back, but `untouched` is still true: the example's result card is drawn over YOUR tank (`App.tsx:246, 320`), and "See another" calls `peekExample`, which skips `confirmStart` when `untouched` (`files.tsx:109`) and replaces your tank without asking. `freshIfLanding` (`:112`) has the same condition.
**Hole 2: `hasWork` is a short field list.** It counts animals, pieces, a brief, a catalogue product and changed dimensions (`ui/newTank.ts:9-14`). It does not count painted scatter and plant-brush patches (`patches` are not `items`), sculpted terrain (the Pour brush), substrate, equipment and lighting choices, water type, background pictures or the project name. A tank with twenty minutes of terrain, brushwork and gear but no placed piece is "nothing to lose": New, an example or a share link replaces it with no question.
Both are recoverable with undo until a reload, which is why this ranks below D1 to D6. Flip side, same function: `needsAsk` compares the whole scene JSON, camera included, to the saved text (`projectStart.ts:22`), so after Save a single orbit makes the app claim unsaved changes.
```ts
it('undo back to your own tank brings the replace question back (SKETCH)', () => {
  // boot.tsx:49's subscriber installed; store holds a tank with work
  store.replace(exampleScene()); landing.untouched = true; store.undo();
  expect(landing.untouched).toBe(false);                         // today FAILS
});
it('terrain, brush patches and gear count as work (SKETCH)', () => {
  const s = emptyScene(); s.tanks[0].patches = [aPatch()]; s.tanks[0].terrain = sculpted(); s.tanks[0].tech = someTech();
  expect(hasWork(s)).toBe(true);                                 // today FAILS
});
```

### D10 (low) Smaller verified items
- **Glass units cache.** `setGlassUnits` is called only from `update()` and `replace()` (`store.ts:257, 389`), not from the constructor (`:71-75`) or `restore()` (`:355-368`). A tank saved in centimetres boots with the module default `'in'` (`physics.ts:14`), so `glassThickness(..., 'auto')` (`physics.ts:23-27`) picks the US table until the first `update`; undoing a units switch leaves the previous table in force. First build and first cost model are computed in that window.
- **One question at a time, silently.** `ask()` stores a single pending question (`files.tsx:47`); a second `ask` replaces it and the first promise never resolves. If the first was the kit gate (`:49-53`), `kitAsking` stays true (`store.ts:227-230`) and every later edit that touches a kit-locked part is dropped without a word for the rest of the session. Reaching it needs a second question while the first is open (Ctrl+S with a name clash, a share link arriving by `hashchange`), so it is rare.
- **Ids past 2^53.** `Number.isInteger(2 ** 53)` is true, so `validate.ts:244` accepts it, and `:238` computes `nextId = id + 1`, which equals `id`: the next fish without an id gets a DUPLICATE (generated ids are not checked against `seen`). `store.nextId()` (`store.ts:170`) repeats it for every later add. Same for items (`:431, :437`). Only a crafted link or file gets here; selection and delete then act on two things at once.
- **The share copy text under-describes the payload.** `research/share-link.md` says "the copy message says what the link carries". `shareCopiedMessage` (`ui/logic/files.ts:122-128`) says only that the recipient "gets this tank as a new, unsaved copy". The link is `JSON.stringify(scene)` (`share.ts:47`): it carries the brief (budget, owned gear), constraints, `paidUsd` on owned gear, own prices and locks.

## 3 Hypotheses

- **H1 Share links are too long for the channels the growth loop needs. Partly MEASURED.** I deflated every house example the way `shareHash` does (zlib deflate of the minified JSON, base64url, plus `https://tanklook.com/#tank=`; script in section 8). 9 of 11 examples exceed `LONG_LINK` (2,000 characters); median 3,502; the iwagumi example (174 pieces) is 11,423. Cost is about 195 JSON bytes per piece, so a 600-piece tank (the cap) is roughly 40,000 characters. `share-link.md` budgets "a few KB" and names 8 KB as the exception. Hypothesis part: that most user-built tanks look like the median example or larger. Experiment: log link length at copy time into the existing local A/B metrics store, or measure ten real saved tanks.
- **H2 How few pictures fill the quota (D2).** Arithmetic: `readPicture` scales to 2,048 px on the long edge, JPEG quality 0.86 (`images.ts:64-75`), typically 0.3 to 0.9 MB, times 4/3 for base64 = 0.4 to 1.2 million characters each; 5 MB of quota (browsers differ on whether that is bytes or UTF-16 units, so 2.6 to 5.2 million characters). So 3 to 12 uploads over the life of the origin, used or not. Experiment: one manual run with DevTools Application > Storage open.
- **H3 Add paths without the 600-piece cap.** `shell/logic/scape.ts:216, 354` check `MAX_ITEMS`; `itemEdit.addItem` and its other callers (`itemEdit.ts:20-39, 103`) do not. If any add path reaches 601, the next load keeps the first 600 (`validate.ts:432`) and, on resume, says nothing (D1 recipe B). Experiment: a test that calls each exported add function 601 times and round-trips.
- **H4 Incidence of unreadable or stripped autosaves (D1).** Experiment: run `parseScene` over every scene JSON in the repo's history (`git log -p -- src/examples/*.json`) and over fuzzed variants (delete one key, swap one type) with a property test asserting "never throws anything but `SceneError`, and any dropped animal or piece yields a warning".
- **H5 Update callbacks run twice.** With a kit lock present, or while This or that is open, `update` runs `fn` on a clone first and on the real scene later (`store.ts:224, 238, 249`). A callback that draws a random seed or allocates an id inside itself makes a different change the second time, so the gate judges one outcome and applies another. Experiment: grep the roughly 350 `store.update / edit / editTank` call sites for `Math.random`, `Date.now`, `nextId()`, `nextItemId()` inside the callback; a dev-only assertion that the two runs produce the same `designKey`.
- **H6 Coalescing merges unrelated edits.** Updates with the same `coalesce` key within 1.2 s form one undo step (`store.ts:245`). A key that does not include the object's id, on a gesture that does not `seal()`, would fold "moved rock 1" and "deleted rock 2" into one Ctrl+Z. The one site I looked at is safe (`shell/drag.ts:24` makes a fresh key per drag); the rest are unchecked. Experiment: list every `coalesce:` literal and check for an id in the key and a `seal()` at pointer-up.

## 4 Preferences

- **P1** Storing the camera inside the scene makes every orbit a persistence event (D4) and a "changed" signal (D9). I would keep the camera per tank but outside the design text used for dirty checks and autosave triggers. `Store.designKey` (`store.ts:216-218`) already draws that line for Discovery.
- **P2** `restore()` selecting the LAST fish when the selected one is gone (`store.ts:364`) surprises more than clearing the selection would.

## 5 Competing approaches and decisions

**D1, what to do with an unreadable save.** (a) Quarantine: before the first write of a session in which boot reported an error, copy the raw text to `tanklook.scene.unreadable` (one slot, plus the error and build number) and offer "Download the unreadable tank" in the message. (b) Block autosave until the user explicitly starts a new tank. Chosen: (a). It needs no new UI state, cannot strand a user who just wants to carry on, and keeps the reproduction for a bug report. (b) is stricter but turns a parse bug into an app that will not save.
**D4, two tabs.** (a) Detect and warn: stamp each write with a per-tab id and a counter; on a `storage` event from another tab, stop autosaving here and show "This tank was changed in another tab: Reload it / Keep this one". (b) Per-tab slots merged at boot. (c) Single-writer lock (BroadcastChannel or Web Locks), second tab read-only. Chosen: (a) plus one independent rule: a tab that has made no DESIGN change since load (`designKey` unchanged) never writes the slot. The rule alone removes the camera-orbit case with about ten lines; (b) invents a merge problem; (c) blocks the legitimate two-tab comparison.
**D5, what a preview is when nobody answered.** (a) Leaving = Keep (run `keep()` in `dispose`), consistent with the existing rule that an outside edit keeps it (`plants.ts:114`). (b) Leaving = Undo (`rollback`), consistent with "preview". For persistence: (c) never persist a preview (autosave, Save and Share serialize the pre-preview snapshot, the IV1 `persistBase` pattern at `store.ts:393-403`), or (d) persist it but drop `brood` items and `planted` on load. Chosen: (b) for leave, (c) for persistence. A preview the user never confirmed should not become the design; (c) reuses a mechanism that already has tests (`test/iv1.test.ts`), and (d) alone still ships previews to share recipients. This reverses an existing behaviour (outside edit = keep), so it is listed for challenge.
**D6, marks at the history cap.** (a) Sequence numbers: keep `base` = number of entries ever shifted out; `mark = base + length`; `rollback` and `squash` subtract `base` and refuse (with a console error) when the mark has fallen off. (b) Raise the cap. Chosen: (a). (b) only moves the cliff.
**D7, whitelist drift.** (a) The generic round-trip fixture test in D7. (b) Derive parser and type from one schema. Chosen: (a) now, about half a day; (b) is the right end state and a rewrite of a 470-line parser that has two years of migrations in it.
**H1, link size.** (a) Compact encoding v2 inside the same hash (drop fields equal to their defaults, round coordinates to whole mm, derive `uid` from `id` on load, as `validate.ts:249, 440` already do when it is absent). (b) Hosted short links. Chosen: (a) first; the note already rules out a server. Estimate, not measured: defaults and uids are well over half of the per-piece bytes, so 2 to 3 times shorter.

## 6 Self-challenge

- **D1.** Strongest objection: "localStorage writes are atomic and the parser tolerates old shapes, so unreadable saves do not occur; this is a recipe nobody walks." Partly survives. I cannot show a real save that fails today, and I say so (H4). But the app already has a user-facing message for this exact state (lane SL2 built it), so its authors expected it to occur; given that it can, destroying the text 400 ms after the first touch is the wrong response, and the fix is small. Recipe B does not depend on rare events at all: any catalogue removal triggers it for every user holding that id.
- **D3.** Objection: "almost nobody blocks first-party storage." True, and the ranking says "for those affected". It stays high in the list because the failure is total and silent, and every other storage module in the codebase already guards this read; three functions were missed.
- **D4.** Objection: "last writer wins is what users expect from a local app." For design edits, arguably. Not for a camera orbit in a tab the user merely glanced at. The no-write-without-design-change rule survives this objection on its own even if the warning is rejected.
- **D5.** Objection: "the outside-edit rule shows Keep is the intended default, so leaving the panel grown is by design." It does not survive for exits 3 and 4: `brood` is dropped by the loader, which no design intends, and the result differs from Keep (`endGrow` also clears `planted` and resets Time; the leaked state does neither, `growtime.ts:86-88`). For exit 1 it is a real design question, so my choice of Undo-on-leave is flagged for challenge rather than asserted.
- **D6.** Objection: "200 steps in one session is rare." Each drag and each placed plant is a step and history is not cleared by saving; an hour of scaping gets there. When it happens the Undo button on a prompt does nothing, which is hard to forgive. Survives.
- **D7.** Objection: "`stemsMax` landed four days ago; this is a young feature's teething bug, not a pattern." It is the third instance by my count (`brood`, `bundled`, `stemsMax`/`densMax`), across three lanes and two months. The pattern is that the parser is a whitelist with no test that fails when a type gains a field.
- **D8.** Objection: "Compare plus undo plus an edit-side switch is a narrow path." Yes; medium because the consequence is a silent write to the tank the user is not looking at.
- **H1.** Objection: "browsers accept long URLs, so long links work." They work where pasted whole; the app's own copy message concedes Discord and SMS cut at about 2,000. 82 % of the house examples are over that line.
- **Method.** Everything here comes from reading. A read can miss a reconciling listener elsewhere. For D8 and D9 I grepped every `'load'` subscriber in `src/shell` (three: `App.tsx:82`, `planting.ts:21`, `plants.ts:114`) and none repairs the state in question. For D2 and D4 I grepped for `removeItem` and `storage` listeners. I did not run a single recipe.

## 7 Recommendations (ranked)

Effort in engineer-days; "files" are the ones to touch. Each acceptance criterion is a test from section 2 passing plus the stated observable.

| # | Change | Benefit | Effort | Confidence | Regression risk | Acceptance criterion | Experiment |
|---|---|---|---|---|---|---|---|
| R1 | D3: read storage through a guarded getter in `store.ts` (`saveLocal`, `loadLocal`, `loadLocalChecked`); add `.catch` to `main.ts:23` that shows a plain message | app boots for storage-blocked users | 0.1 d, 2 files | high | very low | D3 sketch passes; with the getter throwing, `bootShell()` resolves and `document.body.dataset.ui2 === 'ready'` | one manual load in Chrome with site data blocked |
| R2 | D1: `loadLocalChecked` returns `warnings` and boot shows them; on error, copy the raw text to `tanklook.scene.unreadable` before the first write and offer a download | no silent or total loss on resume | 0.5 d, 3 files (`store.ts`, `boot.tsx`, `shell/logic/files.ts`) | high | low | both D1 sketches pass; after an error boot and 10 edits the original text is byte-identical in the quarantine slot | H4 property test over historical scenes |
| R3 | D2: `saveLocal` returns a boolean; `ui2:saved` only on true; on false the dot reads "Not saved: storage is full" with the Download action; sweep `tanklook.img.*` not referenced by the autosave or any saved tank at boot | the saved dot is true; quota stops leaking | 0.5 d, 4 files | high | low (the sweep must read every saved tank's image ids first; test it) | D2 sketches pass; with `setItem` throwing the header never shows the saved state | H2 manual quota run |
| R4 | D5 + D6: `dispose()` rolls back an open preview; serialize the pre-preview snapshot while a session is open (reuse `persistBase`); marks become sequence numbers | previews cannot leak into the design, a save or a link; Undo on the prompt always works | 1 d, 3 files (`store.ts`, `shell/logic/plants.ts`, `plants.tsx`) | medium-high (design choice flagged) | medium: touches undo internals used by Discovery and workspaces; `test/growtime.test.ts`, `iv1.test.ts`, `dx5.test.ts` are the net | D5 and D6 sketches pass; the 205-edit test leaves `canUndo` true and one Ctrl+Z from the pre-preview state | none needed |
| R5 | D4: skip the autosave write when `designKey` is unchanged since load or last write; `storage` listener that pauses autosave and offers Reload / Keep mine | a glanced-at tab cannot erase work | 0.5 d for the rule, 1 d with the prompt; 2 files | high for the rule | low for the rule (camera no longer persists unless something else changes: decide whether that is acceptable, see P1); medium for the prompt | D4 sketch passes | none |
| R6 | D7: add `stemsMax`, `densMax`, `bundled` to the parser with clamps; add the generic all-fields round-trip test | users' own limits and deal prices survive reload; future fields cannot be forgotten | 0.5 d, 2 files + 1 test | high | low | D7 sketch passes; the generic test fails when a field is added to `types.ts` without a parser line | compare set-up cost of a deal scene before and after `parseScene` to size the `bundled` jump |
| R7 | D8: in `restore()`, if `active` is not in `targets`, tick it (or set `active` to the first ticked tank) | Compare cannot write to the hidden side | 0.1 d, 1 file | high | very low | D8 sketch passes | none |
| R8 | D9: clear `landing.untouched` on any `load` with `loadedBy === 'history'`; define `hasWork` as "design differs from a fresh scene of the same water type" using `designKey` minus name | the replace guard has no holes | 0.3 d, 3 files | high | low: more questions asked; check the first-visit flow still replaces the untouched landing tank without asking | both D9 sketches pass | none |
| R9 | H1: share encoding v2 (omit defaults, whole-mm coordinates, derive uids), `#tank2=` prefix, v1 still readable; make the copy text say the link includes budget, owned gear and own prices | links fit chat apps for typical tanks; honest copy text | 2 d, 2 files + tests | medium (ratio is an estimate) | medium: a second format to keep readable forever | median house example at or under 2,000 characters; `test/share.test.ts` round-trips every example in both formats | the size script in section 8 rerun on the v2 encoder |
| R10 | D10: `setGlassUnits` in the constructor and `restore()`; queue `ask()` instead of replacing; reject ids above 2^31 in `parseSetup` / `parseItems` and check generated ids against `seen` | removes four small traps | 0.3 d, 3 files | high | very low | a cm scene constructed fresh reports `getGlassUnits() === 'cm'`; two overlapping `ask()` calls both resolve; a parsed scene never has duplicate ids | none |

Total for R1 to R8 and R10: about 4 engineer-days. R1, R7 and R10 are safe to batch; R4 deserves its own lane and review.

## Needs independent challenge

1. **D5 / R4: what an unanswered growth preview becomes.** Claim: leaving the Plants panel, a reload, a save or a share with the Keep/Undo prompt open should behave as Undo, and previews should never be serialized. Evidence: `plants.tsx:66`, `plants.ts:112-135`, `validate.ts:439-452`, `propagate.ts:116`. This reverses the existing "outside edit keeps the preview" rule (`plants.ts:114`). Question for the reviewer: is there a flow where a user relies on walking away to keep the growth, and does serializing the pre-preview snapshot break Save while a preview is deliberately on screen (the user sees a grown tank and saves an ungrown one)?
2. **D4 / R5: autosave skips writes with no design change.** Claim: the camera should not by itself trigger a write to the shared slot. Consequence: a visit that only reframes the tank no longer remembers the framing. Question: is "the tank reopens at the angle I left it" a behaviour Nathan relies on, and if so should the camera move to its own per-tab-safe key instead?
3. **D1 / R2: resume shows parser warnings.** Claim: resume must report dropped animals and pieces like Open does. Question: are there warnings that fire routinely on healthy saves (which would make this a nag on every visit)? Run the existing examples and a few real saves through `parseScene` and list the warnings before shipping.
4. **D3: the browser half.** Claim: with site data blocked the `localStorage` getter throws and boot ends on a blank page. The code half is certain; the trigger needs one manual check in Chrome and Safari.
5. **H1 / R9: a second share format.** Claim: 9 of 11 house examples already exceed the app's own long-link line and a compact v2 is worth a permanent second decoder. Question: is the share link a growth priority now (lane L8's call), and would a hosted short link be preferred despite the static-site rule?

## 8 What I could not check

- **Nothing was executed.** No recipe was walked in a browser; no test sketch was run. Line numbers are from `5289def4d`.
- **Browser behaviour I relied on from documentation:** the `localStorage` getter throwing under blocked site data (D3); quota size and unit (D2, H2); chat-app link limits (H1, taken from the app's own copy text).
- **Not read:** the render workers (`render/plantWorker.ts`, `backdropWorker.ts`) and whether a result that arrives after an undo or a replace is applied to the wrong scene; the Discovery engine internals (`ui/ab/*`, `scene/discoverySession.ts`, `proposalHistory.ts`) beyond the freeze switch; `applyProposal` staleness (`baseRev`) under undo; the assistant bridge beyond its use of `mark`; the custom tank maker's own limits against `LIMITS.tankMin / tankMax` (2 in to 197 in per side); the roughly 350 update call sites for H5 and H6.
- **Checked and found sound (so nobody re-checks):** share-link decode (alphabet check, fatal UTF-8, 5 MB inflate limit, `share.ts:37-67`); every numeric field of an item is clamped on load (`clampItem`, `items.ts:363-402`: size, position, lift, spread, stems to 40, density, growth), so a hostile link cannot ask the renderer for a million stems; patch paths and cuts are capped (`brush.ts:164-180`); tank sides are clamped to 2 in to 197 in (`validate.ts:44, 198`); the library save restores both keys when the quota is hit mid-save (`library.ts:33-43`); the replace question guards open file, saved tank, share link, new tank and deals (`files.tsx:98-149`); the Fahrenheit and Celsius round trip is exact for whole degrees F (`fToC` rounds to 0.5 C, an error of at most 0.45 F, so `cToF(fToC(f)) === f`; `units.ts:39-43`); undo memory is modest (largest example 34 KB of JSON, so 200 snapshots are about 7 MB).
- **Scripts (lightweight, node only).** Share sizes: for each `src/examples/*.json`, `zlib.deflateSync(Buffer.from(JSON.stringify(JSON.parse(text))))`, link length = 27 + ceil(bytes * 4 / 3). Output: n 11; over 2,000: 9; over 8,000: 1; min betta-bowl 1,319; median ss2-rainforest 3,502; max iwagumi 11,423 (33,888 bytes of JSON, 174 pieces, 36 animals). Field coverage was a hand comparison of `types.ts` against `validate.ts` after a script attempt proved unreliable; the three gaps in D7 were each confirmed by grep.
