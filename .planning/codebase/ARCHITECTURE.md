---
last_mapped_commit: 1015063cd4fa98d688a5de4d4753022dfe089c95
last_mapped_at: 2026-11-22
---
<!-- refreshed: 2026-11-22 -->
# Architecture

**Analysis Date:** 2026-11-22

## System Overview

```text
┌──────────────────────────────────────────────────────────────────────┐
│  index.html  (loads three.min.js r128 from cdnjs, then boot.js)       │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  Bootstrap         `src/boot.js` → `src/main.js` (start(), window.__palace)│
└──────┬──────────────────────┬───────────────────────────┬────────────┘
       ▼                      ▼                           ▼
┌──────────────┐   ┌───────────────────────────┐  ┌────────────────────┐
│ Content      │   │ Scene / modes             │  │ Persistence        │
│ `src/content │   │ `src/travel.js` (mode)    │  │ `src/store.js`     │
│  .js`        │   │ `src/palace-scene.js`     │  │ `src/codes.js`     │
│ reads JSON   │   │ `src/room.js` (stages)    │  │ `src/log.js`       │
│ in content/  │   │ `src/rooms/*.js` (scenes) │  └────────────────────┘
└──────┬───────┘   └──────┬────────────────────┘
       │                  ▼
       │   ┌──────────────────────────────────────────────┐
       │   │ UI / panels & input                          │
       │   │ `src/ui.js` `src/card.js` `src/map.js`       │
       │   │ `src/keep.js` `src/recall.js` `src/test.js`  │
       │   │ `src/input.js` `src/xr.js` `src/hook.js`     │
       │   └──────────────────────────────────────────────┘
       ▼
┌──────────────────────────────────────────────────────────────────────┐
│ Render & audio: `src/renderer.js` `src/loop.js` `src/post.js`        │
│ `src/sound.js` (Tone.js from jsDelivr) `src/cutscene.js`             │
└──────────────────────────────────────────────────────────────────────┘
```

Wonderkeep is a no-build, browser-only game: plain HTML, CSS and native ES modules, with Three.js and Tone.js loaded from CDNs. There is no server and no framework. The root `README.md` and `CLAUDE.md` both state that the app must run as-is on GitHub Pages.

## Pattern Overview

**Overall:** Single-page, module-based scene graph with a central mutable state object and a hand-rolled mode machine (no framework, no bundler).

**Key Characteristics:**
- Two top-level modes, tracked in `mode` exported from `src/travel.js`: `'palace'` (the hall, "the Keep") and `'burrow'` (one place, a 3D room). A third value `'recall'` is set during the typed recall walk.
- One shared `THREE.Scene` (created in `src/renderer.js`). The hall lives in the `palace` group and each place is built into the `world` group in `src/palace-scene.js`. Only one is visible at a time.
- Global mutable state: a single `state` object exported from `src/store.js`, persisted to localStorage. Modules read `state` directly and call `save()`.
- Cross-module communication is by direct import plus a few `window` CustomEvents: `scene` (dispatched by `travel.js`, consumed by `sound.js`), `card`, `motif`, and `palace-ready` (dispatched by `main.js`).
- Content is data-driven. Places, doors, threads and teasers come from JSON in `content/`, not from code. Each place's 3D scene is a separate module under `src/rooms/<id>.js` loaded with a dynamic `import()`.
- Lazy loading: room modules are fetched on demand in `buildWorld()` (`src/travel.js`). Glimpse places use the shared `src/rooms/glimpse.js`.
- Explicit circular-import ring. `CLAUDE.md` records that `travel`, `card`, `keep`, `recall`, `test`, `ui`, `annotate`, `input`, `xr` and `loop` import each other. Nothing in those modules may use another ring member at module top level. Lower modules (`store`, `content`, `helpers`, `env`, `world-kit`, `textures`, `renderer`) must not import the ring.

## Layers

**Bootstrap / entry:**
- Purpose: confirm Three.js is loaded, then start the app and expose a test hook.
- Location: `index.html`, `src/boot.js`, `src/main.js`
- Contains: the `start()` IIFE in `main.js`, the `window.__palace` test API (used by `tools/smoke.mjs`), and the consent/threshold gate.
- Depends on: every top-level UI and scene module.
- Used by: the browser only.

**Content (data loading):**
- Purpose: load the JSON content for the active question and derive the graph of places.
- Location: `src/content.js`, `content/*.json`, `content/questions/*.json`
- Contains: top-level `await` `fetch` of `dream.json`, `glimpses.json`, `questions.json`, `nodes.json`, `sound.json`, `halls.json`. The active question comes from `?q=`, then `localStorage` key `wonderkeep:question`, then the dream question. Exports `WORLD`, `NODES`, `PLACES`, `DOORS`, `threadsOf`, `worldsUnder`, `threadTo`, `acrossOf`, `cardShown`.
- Depends on: nothing in `src/`, only `fetch`.
- Used by: almost every other module.

**State and persistence:**
- Purpose: own saved progress, migrations and the "due" and "gold" rules for recall.
- Location: `src/store.js`, `src/codes.js` (palace and results codes), `src/log.js` (test-mode event log)
- Contains: `fresh()`, `demo()`, `valid()`, `save()`, `migrateV1`, `migrateV2`, `isDue`, `isGold`, `markSeen`, `keep` data helpers. Storage keys: `wonderkeep:v3` (dream) and `wonderkeep:v3:<qid>` (other questions). Earlier formats are migrated.
- Depends on: `src/content.js` (for `IS_DREAM`, `QID`, `WORLD`).
- Used by: travel, card, keep, recall, test, ui, hook, sound, map, main.

**Scene infrastructure (rendering primitives):**
- Purpose: the Three.js scene, camera, renderer and reusable geometry, textures and materials.
- Location: `src/renderer.js` (scene, camera, renderer, rig, `inVR`, yaw and pitch), `src/palace-scene.js` (hall geometry, doorways, `world` group, `W` current-place state), `src/world-kit.js` (`put`, `wGroup`, `framed`, `room`, `flat`, `skyDome`, seeded `RNG`), `src/world-objects.js` (reusable props such as `greekTemple`, `meltingClock`, `bedWithSleeper`), `src/world-textures.js` and `src/textures.js` (canvas textures), `src/helpers.js`, `src/env.js` (DOM and font constants, `reduceMotion`).
- Depends on: `THREE` global (r128), `src/env.js`.
- Used by: `src/rooms/*.js`, `src/worlds.js`, `src/travel.js`.

**Place (room) scenes:**
- Purpose: each place has one module that builds its 3D scene and may add an interaction.
- Location: `src/rooms/<id>.js` (10 files: `rem`, `replay`, `loci`, `lucid`, `nightmare`, `paralysis`, `surreal`, `temples`, `threat`, plus `glimpse.js` for painted-frame places). `src/worlds.js` provides `portal(g, id, obj, opts)` and `wisps()` for threads that lead onward.
- Contract: a room module exports `build(g, id)` and may export `interaction(ctx)`. `build` returns `{look, fog, bg, updates}`. `interaction` gets `ctx` with `setHint`, `addControl`, `pick(mesh, {tip, click, drag, hover})`, `onDone(note)` and `reduceMotion`, and returns `{showMe, dispose}`.
- Depends on: `src/palace-scene.js`, `src/world-kit.js`, `src/world-textures.js`, `src/world-objects.js`, `src/worlds.js`, `src/assets.js` (CC0 glTF swaps, e.g. in `rem.js`).
- Used by: `buildWorld()` in `src/travel.js`.

**Room stages (learning loop):**
- Purpose: enforce the sequence every place walks: arrive → predict → do → see → read → leave.
- Location: `src/room.js` (`STAGES`, `enterRoom`, `next`, `setStage`, `choose`, `showMe`, `finishRoom`).
- Behaviour: stages that do not apply (no `predict`, no `interaction`) are skipped. Glimpse places (tier `glimpse`, or the hall) skip straight to `read` and `leave`.
- Depends on: `src/card.js`, `src/palace-scene.js`, `src/ui.js`, `src/store.js`.

**Navigation and travel:**
- Purpose: move between the hall and places, and between places, and change `mode`.
- Location: `src/travel.js`
- Key exports: `enterPalace()`, `enterBurrow()`, `enter(id, via)`, `goTunnel()`, `climb()`, `back()`, `home()`, `jumpIn()`, `surface()`, `setView()`, `setMode()`, `busy`.
- Behaviour: a transition builds the target place (`buildWorld`), tweens the camera, and marks `state.current` and `state.path`.

**UI and panels:**
- Purpose: DOM overlays and HUD.
- Location: `src/ui.js` (`refreshUI`, `say`, `resetTo`, `renderActions`), `src/card.js` (idea card, linked words, thread list, word doors), `src/map.js` (the map on M), `src/keep.js` (one sentence per kept place), `src/recall.js` (typed recall walk, cue ladder, ratings), `src/test.js` (test mode, consent, results), `src/hook.js` (lite intro and shelf of questions), `src/cutscene.js` (painted intro), `src/annotate.js`.
- Depends on: the modules above in the ring.

**Input:**
- Purpose: keyboard, mouse, touch and VR controller input, plus raycast picking.
- Location: `src/input.js` (`walk`, `activate`, `setHover`, `palacePick`, `worldPick`, key bindings), `src/xr.js` (WebXR session, controller rays, VR panel).

**Render loop and post-processing:**
- Purpose: per-frame updates and output.
- Location: `src/loop.js` (`frame(now)` drives doorway pulses, `palaceUpdates`, `W.updates`, fades, VR hover, and calls `render`), `src/post.js` (bloom, depth of field, vignette, grain; quality tiers; `?quality=` and `?look=paint`).

**Audio:**
- Purpose: procedural music and captions. Instrumental only, with mute and volume.
- Location: `src/sound.js` (Tone.js engine with 7 voices and one reverb, palettes from `content/sound.json`). It listens for the `scene`, `card` and `motif` window events.

## Data Flow

### Primary Request Path (entering a place from the hall)

1. The player picks a door word or a glowing doorway. `src/input.js` raycasts against `worldPick` or `palacePick`, then calls `enter(id, via)` in `src/travel.js`.
2. `enter` checks `busy`, sets `state.current` and `state.path`, and calls `enterBurrow()`.
3. `enterBurrow()` calls `buildWorld(id)`, which dynamically imports `src/rooms/<id>.js` (or `glimpse.js`), clears the previous world, calls `mod.build(world, id)`, applies fog and background, and pushes `portalUpdate`. The `W` object is set by `setW` in `src/palace-scene.js`.
4. `enterBurrow` switches `mode` to `'burrow'`, shows `world` and hides `palace`, sets the camera with `setView`, refreshes the card (`renderCard` in `src/card.js`), and calls `enterRoom` in `src/room.js`.
5. `enterRoom` runs the stage machine. Timers advance `arrive`, and the predict, do, see and read stages show panels by setting `hidden` on DOM elements.
6. Each frame, `frame()` in `src/loop.js` calls `W.updates` (for the active place) or `palaceUpdates` (for the hall), then `render()` in `src/post.js`.

### Recall walk

1. `src/recall.js` `startRecall()` sets `mode = 'recall'`, places plaques with `buildRecallPlaques`, and walks kept doorways in order.
2. Answers go through `answer`, `askCue`, `rate` and `tick` (exported on `window.__palace`), and `save()` writes `kept[].walks[]` to localStorage.

### Persistence

1. `save()` in `src/store.js` writes `state` as JSON under the question's key.
2. On boot, `main.js` loads state with `isValid`, `migrateV2` or `migrateV1`, falling back to `fresh()`.

### Test mode

1. `?test` opens the consent screen (`askConsent` in `src/test.js`). `startTest()` begins self-guided timers and ratings.
2. Results are encoded as a results code (`src/codes.js`). The palace code moves progress between devices. No network calls are made.

**State Management:**
- One global `state` object in `src/store.js`, mutated in place and saved explicitly.
- Transient UI state is kept in module-level `let` variables with `setX()` setters (e.g. `setCardOpen`, `setHoverMsg`, `setAnnotate`). Other modules must use the setter.
- Scene objects are reset by `clearWorld()` in `src/travel.js`, which disposes materials and textures except `SHARED_TEX`.

## Key Abstractions

**Place (`WORLD[id]`):**
- Purpose: one idea that can be visited. Holds `title`, `place`, `card`, `keyPoints`, `threads`, `claims`, `checked`, `tier`, and optional `predict`.
- Examples: `content/dream.json`, `content/questions/<id>.json`, `content/glimpses.json`.
- Pattern: plain data record. A place with any `checked: false` claim falls back to `content/nodes.json` text unless `?drafts` is set.

**Thread:**
- Purpose: a typed link from one place to another (`deeper`, `sideways`, `leap`, `across`, `door`).
- Examples: `threadsOf()` and `threadTo()` in `src/content.js`, `TYPE` table for icons and labels.
- Pattern: only threads listed in content are shown or glow. Visited targets are dimmed by `isSeen()`.

**Doorway (`doorways[]`):**
- Purpose: a kept place rendered as a lit doorway along the hall's lantern route.
- Examples: `renderDoorways()` and `setDoorway()` in `src/palace-scene.js`.

**Room module contract:**
- Purpose: a single file per place that owns its 3D scene and optional interaction.
- Examples: `src/rooms/rem.js` (interaction: move the clock), `src/rooms/replay.js` (interaction: steer the rat), `src/rooms/loci.js` (interaction: five things along a route), `src/rooms/lucid.js` (interaction: signal and answer a sum).
- Pattern: `export function build(g, id)` plus optional `export function interaction(ctx)`. Every room is driven by `tools/smoke.mjs`.

**Portal:**
- Purpose: a glowing clickable object in a room that leads to another place.
- Examples: `portal()` in `src/worlds.js`.
- Pattern: only creates a portal when `threadTo(W.id, id)` exists and the target is not yet seen.

## Entry Points

**Browser entry:**
- Location: `index.html` (line 169 loads `src/boot.js` as a module).
- Triggers: page load over HTTP. The app needs `npm run serve` or GitHub Pages, not `file://`.
- Responsibilities: `boot.js` checks `window.THREE`, then imports `main.js`.

**Main start:**
- Location: `src/main.js` `start()` IIFE.
- Triggers: `boot.js` import.
- Responsibilities: load fonts, paint the hall, initialise post-processing, start `renderer.setAnimationLoop(frame)`, run the threshold and intro (`src/hook.js`), resume a test, expose `window.__palace`, dispatch `palace-ready`.

**Test API:**
- Location: `window.__palace` in `src/main.js`.
- Triggers: `tools/smoke.mjs` and manual console use.
- Responsibilities: exposes travel, room, recall, keep, test, storage and sound functions.

**Prototype (reference only):**
- Location: `prototype/rabbit-hole-palace.html` with `prototype/worlds.js` and `prototype/maze.js`.
- Triggers: `tools/smoke.mjs` falls back to this file when `index.html` is absent. It is a double-clickable fallback.

## Architectural Constraints

- **Threading:** single-threaded browser main thread. `requestAnimationFrame` drives `frame()` through `renderer.setAnimationLoop`. Tone.js audio runs on the Web Audio thread. No workers are used.
- **Global state:** `state` (`src/store.js`); `mode`, `busy` (`src/travel.js`); `room` (`src/room.js`); `W`, `vrPanel` (`src/palace-scene.js`); `scene`, `camera`, `renderer`, `rig`, `yaw`, `pitch`, `inVR` (`src/renderer.js`); `RNG` (`src/world-kit.js`); `window.__wkClockOffset` (test clock).
- **Circular imports:** the ring `travel` ↔ `card` ↔ `keep` ↔ `recall` ↔ `test` ↔ `ui` ↔ `annotate` ↔ `input` ↔ `xr` ↔ `loop` (and `hook`, `map`, `room`). Top-level code in these modules must not call into each other. Only function bodies may. `CLAUDE.md` marks this as a rule.
- **Top-level await:** `src/content.js` awaits fetches at import time, so every module that imports content waits for it.
- **Three.js version is pinned:** r128 from cdnjs (`index.html` line 168). Upgrading needs B's approval because the built worlds depend on it.
- **No build step:** no bundler, no transpiling, no tree shaking. Imports must be relative with the `.js` extension.
- **Accessibility gates:** every interaction must have a keyboard path and a reduced-motion path (`reduceMotion` in `src/env.js`).

## Anti-Patterns

### Module-level use across the ring

**What happens:** a module in the ring reads another ring export during evaluation, for example a top-level `const x = someRingFn()` or a top-level call from `card.js` into `travel.js`.
**Why it's wrong:** ES module cycles evaluate in import order, so the value can still be `undefined` or in the temporal dead zone. The result is an intermittent boot failure that depends on which module loads first.
**Do this instead:** keep ring module top levels to declarations only, and call ring functions from inside functions or event handlers. See `src/card.js` and `src/room.js` for the pattern, and `CLAUDE.md` for the rule.

### Mutating `state` without `save()`

**What happens:** code changes `state.kept`, `state.seen` or `state.trail` and returns without calling `save()`.
**Why it's wrong:** localStorage falls behind. On reload the player loses the change, and the test codes no longer match.
**Do this instead:** call `save()` from `src/store.js` at the end of each user action. `markSeen`, `keep`, and `unkeep` in `src/store.js` and `src/keep.js` are the examples to follow.

### Adding a place without a content entry

**What happens:** a new `src/rooms/<id>.js` file is created with no matching entry in `content/dream.json` or `content/questions/<id>.json`.
**Why it's wrong:** `buildWorld` only runs for ids in `WORLD`, so the file is never imported. `live()` and `threadsOf()` also drop the place from threads and the map.
**Do this instead:** add the place to the content JSON first (with claims, threads and `checked` flags), then create the room module.

### Duplicated imports of THREE helpers across room files

**What happens:** each `src/rooms/*.js` file reimplements small geometry or texture helpers, instead of importing from `src/world-kit.js` and `src/textures.js`.
**Why it's wrong:** the same effect drifts across rooms, and the disposal rule in `clearWorld()` (`SHARED_TEX` set) is harder to keep.
**Do this instead:** import `put`, `wGroup`, `flat`, `framed`, `room`, `skyDome`, `makeGlow` and others from the shared modules. Add to `src/world-kit.js` or `src/world-textures.js` when a helper is needed in two rooms.

## Error Handling

**Strategy:** fail loudly at boot, degrade quietly in play.

**Patterns:**
- `src/boot.js` shows a readable message in `loaderEl` if Three.js is missing or the main import throws. It rethrows errors without an `e.userMessage`.
- `src/content.js` throws `Error('content/<file>: HTTP <status>')` when a JSON file fails to load.
- `src/store.js` `valid()` checks a saved state before use. Invalid saves fall back to `fresh()`. Storage access is wrapped in `try`/`catch`, so private modes and blocked storage do not crash the app.
- `src/main.js` `start()` catches nothing else. A failed `enterBurrow` leaves `busy` set, so a reload is needed to recover.

## Cross-Cutting Concerns

**Logging:** `src/log.js` provides `track()` and `readLog()`. Events are recorded only in test mode (`setLogTest`). Results are encoded for the researcher's form, not sent anywhere.

**Validation:** content is validated offline by `tools/check-content.mjs` (run by `npm test`). Saved progress is validated by `valid()` in `src/store.js`.

**Authentication:** not applicable. No accounts, no server.

**Analytics and tracking:** none beyond the local test log. The docs state dream text never leaves the device.

**Accessibility:** keyboard controls (`src/input.js`), screen-reader list in `src/map.js`, captions (`src/sound.js`, `src/cutscene.js`), reduced motion (`src/env.js` `reduceMotion`, used by `loop.js` and `room.js`).

---

*Architecture analysis: 2026-11-22*
