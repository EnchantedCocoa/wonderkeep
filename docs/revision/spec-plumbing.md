# Build spec for the plumbing steps (0, 2a–2c, 3)

Written 2026-11-16 so these steps can be built by any capable model without design judgment. It names the functions, the edits file by file, and the tests. The why is in the Claude Doc (Implementation tab) and `context-notes.md`.

Rules for whoever builds this:

- Read `CLAUDE.md` first. No build step, Three.js r128, the cyclic module group may not use each other at top level, variables changed from another module get a `setX()` setter, a one-line Korean header comment on every new source file.
- The names of existing functions below were read from the code on 2026-11-16. Check each one still exists before editing; if it has moved, follow the code, not this file.
- One step per session. `npm test` must pass before each commit. Take a screenshot and show B before the next step.
- Order: step 0, then 3, then 2a–2c is safe (3 and 2 both depend only on 0). Step 1 and 4 (art) are not in this file.

---

## Step 0. Room framework

### 0.1 New file `src/room.js` (joins the cyclic group)

State:

```js
export const STAGES = ['arrive', 'predict', 'do', 'see', 'read', 'leave'];
export let room = null; // { world, stage, choice, correct, t0, shown, interaction }
```

Functions:

| Function | Does |
| --- | --- |
| `enterRoom(id, mod)` | Called by `travel.enterBurrow()` after the scene is built. `mod` is the room module. Sets `room = { world: id, stage: 'arrive', ... }`. After 1.6 s (0.1 s with reduced motion) calls `next()`. For `id === 'root'` or a world with `tier: 'glimpse'`: jumps straight to `read`. |
| `next()` | Moves to the next stage that applies. Skips `predict` and `see` when the world has no `predict`; skips `do` when the room module has no `interaction`. Calls `setStage()`. |
| `setStage(s)` | Sets `room.stage`, renders the panel for it, dispatches `window` event `stage` with `{ world, stage }`, calls `refreshUI()`. |
| `choose(i)` | In `predict` only. Records `choice` and `correct = i === predict.answer`, calls `track('predict', { world, choice: i, correct })`, then `next()`. |
| `startDo()` | Calls `mod.interaction(ctx)` and stores what it returns (`{ dispose(), showMe() }`). `ctx = { g: world group, onDone, setHint, reduceMotion, addUpdate(fn), pick(mesh, handlers) }`. |
| `showMe()` | Sets `room.shown = true` and calls the interaction's `showMe()`, which must end by calling `ctx.onDone()`. |
| `onDone()` | `track('interact', { world, sec, shown })`, disposes the interaction, `next()`. |
| `finishRoom()` | Test helper: disposes any interaction and jumps to `leave`. |
| `leaveRoom()` | Called by `travel.js` before any move out of a room. Disposes the interaction, sets `room = null`. |

Stage side effects:

- `predict`: show `#predictPanel` (question as `<legend>`, options as buttons, first focused).
- `do`: show `#hintLine` with the room's hint and a `Show me` button (`#btnShowMe`).
- `see`: show `#revealPanel` with "You guessed: …" and `predict.reveal`, one button `Read the idea` (`#btnRead`) that calls `next()`.
- `read`: `markSeen(id)` (step 2 adds it; until then a no-op), `setCardOpen(true)`.
- `leave`: reached when the reader presses `Continue` on the card (`#btnContinue`), or at once for glimpses. Shows the thread list and enables Keep.

### 0.2 Edits to existing files

- `index.html`: add `#predictPanel`, `#revealPanel` (both `section.panel`, hidden), `#hintLine` (a `p` with `aria-live="polite"` and the `Show me` button), `#tip` (tooltip `div`), and `#btnContinue` inside `#cardBox` above the thread list.
- `src/travel.js`
  - `buildWorld(id)` becomes `async`: `const mod = await import('./rooms/' + id + '.js')`; call `mod.build(world)` where it now calls `WORLDS[id](world)`. Return `mod`.
  - `enterBurrow()` becomes `async` and awaits `buildWorld`; replace `setCardOpen(true)` with `setCardOpen(false)`; end with `enterRoom(state.current, mod)`.
  - Every caller of `enterBurrow()` (`dig`, `goTunnel`, `main.js` `visit`) keeps `busy = true` until it resolves: wrap as `enterBurrow().then(() => fade(false, ...))`.
  - `goTunnel`, `climb`: call `leaveRoom()` first.
- `src/worlds.js`: keep `portal`, `wisps`, `portalUpdate` and export `portal`. Move each `WORLDS.<id> = (g) => {…}` body into `src/rooms/<id>.js` as `export function build(g) {…}` with the imports it needs. Delete `WORLDS`. Ten files: `root, rem, paralysis, nightmare, surreal, replay, loci, threat, lucid, temples`. No behavior change in the scenes.
- `src/card.js`
  - `cardOpen` starts `false`.
  - `renderCard()`: the thread list (`#wcThreads`) and `#wcFind` are hidden unless `room.stage === 'leave'`; `#btnContinue` is shown only at `read`.
- `src/ui.js` `renderActions()`: `#btnKeep` is disabled unless `room && room.stage === 'leave'`; `#btnCard` is hidden before `read`.
- `src/input.js`
  - The `I` key toggles the card only at `read` or `leave`.
  - `setHover(m)`: write `hintFor(pick)` into `#tip` and position it at the pointer (keep writing it to `#status` too, for screen readers). Remove the 3D `label` sprite from `portal()` and the `P.label` lines in `portalUpdate()`.
- `src/sound.js`: no change needed. It already ducks on the `card` event, which now fires at `read`.
- `src/log.js`: no change; `predict` and `interact` are new event names only. Add both to the table in `docs/formats.md`.
- `src/main.js`: add to `window.__palace`: `room: () => room`, `choose`, `showMe`, `nextStage: next`, `finishRoom`.

### 0.3 Content

In `content/dream.json`, add to `rem`, `replay`, `loci`, `lucid`:

```json
"tier": "hero",
"predict": { "question": "…", "options": ["…", "…", "…"], "answer": 0, "reveal": "…" },
"keyPoints": [{ "text": "…", "claim": 0 }, { "text": "…", "claim": 1 }]
```

`claim` is the index of the supporting entry in that world's `claims`. The other five worlds get `"tier": "glimpse"` now (their full conversion is step 2d). Questions and reveals for the four hero rooms are in the Implementation tab, steps 1 and 4.

`tools/check-content.mjs`, new rules: `tier` is `hero` or `glimpse`; a hero world has `predict` with 2–4 options and `answer` in range, and 2–3 `keyPoints`; every `keyPoints[i].claim` points at a claim with `checked: true`; `predict.reveal` is at most 30 words.

### 0.4 Tests (`tools/smoke.mjs`)

- New `rooms(p)`: visit `rem`; expect `room().stage === 'predict'`, `#worldcard` hidden, `#btnKeep` disabled. Click option 3; expect stage `see` (no interaction yet) and the reveal text. Click `#btnRead`; expect card visible and `sound().ducked` when sound is on. Click `#btnContinue`; expect threads visible and `#btnKeep` enabled.
- Visit `paralysis` (glimpse); expect stage `read` at once.
- Existing `nav`, `flow`, `testMode`: after each arrival call `window.__palace.finishRoom()` before using threads or Keep. Add that to the `settle()` helper.
- Test mode: the scripted session makes one prediction; `readLog()` holds one `predict` event.

Done when all of that passes and the ten scenes look as before in screenshots.

---

## Step 3. Trail as palace

### 3.1 `src/store.js`

- `const KEY = 'wonderkeep:v3', V2 = 'wonderkeep:v2', V1 = 'rabbit-hole-palace:v1'`.
- Remove `WINGS, PER_WING, SPOT_COUNT, wingIndex, spotIndex, spotName, VERBS, POSES, CUE_MAX, propOf, imgOf, holdingId, setHoldingId, placedAt, placedWorld`. Add `export const SENT_MAX = 25`.
- `fresh()` returns `{ v: 3, createdAt, question: 'dream', trail: ['root'], path: ['root'], current: 'root', seen: [], kept: [], hookDone: false, pulled: [], settings: {…}, test: null }`.
- `kept` items: `{ world, sentence, keptAt, walks: [{ at, cueLevel, confidence, points: [bool] }] }`.
- `valid(s)`: `v === 3`, arrays present, every `kept[i].world` exists in `WORLD`, every walk's `points` is an array of booleans.
- Rename the old `migrate` to `migrateV1` (unchanged, still returns a v2 object). Add `migrateV2(s)`: `kept` = `s.placed` then `s.satchel`, sorted by `keptAt`; `sentence = cue`; each walk becomes `{ at, cueLevel, confidence, points: keyPoints.map(() => !!correct) }`; `seen` = unique non-root ids in `s.trail`; copy `trail, path, current, tourDone→dropped, hookDone, pulled, settings, test`. Never delete the v2 or v1 key.
- `load()`: try v3; if present but invalid, copy raw to `wonderkeep:v3:bad` and start fresh. Else v2 → `migrateV2`. Else v1 → `migrateV2(migrateV1(…))`. Save the result under v3.
- `isKept(id)`, `keptOf(id)`.
- `isGold(k)`: at least two different days after the day of `keptAt` on which a walk has every point `true`. `isDue(k)`: not gold, kept before today, no walk today.
- `demo()`: three kept ideas (`rem`, `replay`, `loci`) with sentences, no walks.

### 3.2 `src/keep.js` (rewrite; about 40 lines)

- `openKeep()`: only at stage `leave`, not for `root`, not if kept. Shows `#keepPanel`: title, one text input `#keepSentence`, a counter `#keepCount` ("7 of 25 words"), Cancel, Confirm (disabled at 0 words).
- `sentenceCount()`: trims the input to `SENT_MAX` words.
- `keep(sentence)`: pushes to `state.kept`, `track('keep', { world, words })`, `renderDoorways()`, `refreshUI()`.
- `unkeep(world)`: removes it (button in the hall's kept list).
- Delete: tour, place, pose, link, inspect, `viewSpot`, and their panels in `index.html` (`#posePanel, #linkPanel, #tourPanel, #inspectPanel`, the prop choices, `#btnPlaceNext`).

### 3.3 `src/palace-scene.js`

- Delete: `SPOT_B`, `WING_COLOR`, wing labels and lights, `SPOT_BUILD`, `spots`, cloths, `renderSpot`, `setSpotHidden`, `showSilhouette`, `liftCloth`, `linkGroup`, `renderLinks`, `renderAllSpots`, the per-wing niche tint and floor bands.
- Add `DOOR_B`: sixteen bearings from −140° to 140°, evenly spaced, at `R − 0.4`.
- Add `doorways = []` and `renderDoorways()`: for each `state.kept[i]`, a 1.1 × 1.7 plane facing the centre at `DOOR_B[i]`, `MeshBasicMaterial` with the texture `assets/rooms/<world>/thumb.jpg` (until step 1 supplies thumbnails: a canvas texture with the place name), a thin lit frame, `userData.pick = { kind: 'doorway', i }`. Extra fields per doorway: `dark` (bool), `glimpse` (bool).
- Add `setDoorway(i, { dark, glimpse })`: dark = black plane with only its number; glimpse = the picture at 35 % brightness.
- `paintPalace()` ends with `renderDoorways()`.

### 3.4 `src/recall.js` (rewrite)

State: `recall = { order: [kept indexes in trail order], k, stage, answer, passed, cueLevel, confidence, ticks: [bool], results: [] }`.

| Function | Stage change |
| --- | --- |
| `startRecall()` | Needs ≥ 1 kept. Darkens every doorway, `setMode('recall')`, dispatches `scene: 'recall'`, `gotoStop()`. |
| `gotoStop()` | `stage = 'ask'`; camera travels to face doorway `k` (same maths as the old `viewSpot`, using `DOOR_B`). |
| `askCue()` | Level 1: dispatch `motif` with the world id. Level 2: `setDoorway(k, { glimpse: true })`. Level 3: show the kept sentence. Max 3. |
| `answer(text, pass)` | Stores the text in memory only. Pass sets `confidence = 'guessing'` and goes to `reveal`; otherwise `stage = 'confidence'`. |
| `rate(c)` | `guessing`, `think` or `sure`; then `stage = 'reveal'`, light the doorway, list `keyPoints` as checkboxes, all unticked. |
| `tick(j, on)` | Sets `ticks[j]`. |
| `confirmTicks()` | `stage = 'connect'` if `k > 0`, else `nextStop()`. |
| `nextStop()` | Pushes the walk `{ at, cueLevel, confidence, points: ticks }` onto the kept item, saves, `track('recall_item', { world, cueLevel, confidence, points: ticks.length, recalled: ticks.filter(Boolean).length })`, advances or sets `stage = 'done'` and dispatches `walk-end`. |
| `endRecall()` | Restores doorways, `setMode('palace')`, dispatches `scene: 'palace'` and `walk-closed`. |

The `connect` stage shows one optional text box ("How does this connect to the place before it?") and a Next button. The text is never saved or logged. `renderRecall()` draws each stage into `#recallBody`; the done screen shows points recalled out of points, per place, and when to walk again. Remove `autoScore`, `overrule`, `drawLink`, `linksDone`.

### 3.5 `src/test.js`, `src/codes.js`, `src/log.js`

- `PHASES = { explore: { min: 10, name: 'Explore' }, recall: { min: 4, name: 'Recall walk' } }`. Remove `toKeep` and the keep phase; the timer button in `explore` reads "Start the recall walk" and calls `climb()` then `startRecall()`.
- `results()` returns version 2:

```json
{ "v": 2, "code": "T07", "session": 1, "startedAt": "…",
  "hook": { "skipped": false, "firstChoiceSec": 31 },
  "explore": { "places": 7, "words": ["Why", "we"], "threads": { "deeper": 2, "sideways": 1, "leap": 3 }, "maxDepth": 4, "mapOpens": 2, "backs": 1, "surfaced": 1 },
  "predict": { "asked": 3, "correct": 1 },
  "interact": { "done": 3, "shown": 0, "sec": [41, 38, 55] },
  "keep": { "kept": 4, "words": [9, 12, 7, 15] },
  "recall": { "items": 4, "points": 11, "recalled": 8, "cueLevels": [0, 1, 0, 2], "confidence": ["sure", "think", "sure", "guessing"] },
  "ratings": [4, 3, 4, 5], "muted": false }
```

- Encode it with prefix `WR2`; the palace code becomes `WK3` and carries `seen` and `kept`. `decode()` already checks the prefix it is given. Loading a `WK2` code runs it through `migrateV2` first.
- `welcomeBack()`: counts `state.kept.filter(isDue)`.
- Rewrite the save, code and event sections of `docs/formats.md` to match, in the same commit.

### 3.6 `src/ui.js`, `src/input.js`, `src/loop.js`, `src/hook.js`

- `ui.js`: the Satchel panel becomes "Kept" (`#keptList`: place name, the sentence, a small Remove button). Hall actions: `Start recall walk` (disabled with 0 kept), `More`. Remove every import from the deleted keep and store names.
- `input.js`: `hintFor` handles `kind: 'doorway'` ("REM sleep: your sentence"); clicking a doorway travels into that place (`goTunnel(world, 'map')`). Remove the `spot` branches and the `spot-near` event; fire `motif` on doorway hover instead (rate-limited as now).
- `loop.js`: remove the `spots.forEach` block; due doorways pulse their frame opacity; keep `palaceUpdates`.
- `hook.js`: remove the 3D props, `drape`, `liftFirst`, `FIRST` and the lantern. `startHook()` plays the cutscene, then calls `openShelf()` with the journal line. `input.js` loses the `hook.target` branch.

### 3.7 Tests

- `flow(p)` rewritten: keep three places with sentences (a 30-word sentence is cut to 25); three doorways appear; start the walk; at stop 1 nothing but a number shows; cue ladder reaches level 3 and is recorded; confidence comes before the key points appear; tick 2 of 3; walks saved as `points`; reload keeps them.
- Faked clock: nothing due today, all due tomorrow, gold only after two later days with every point ticked.
- Migration: a v2 object with 2 placed and 1 satchel item gives 3 kept in `keptAt` order, sentences equal to cues, walks mapped; a v1 object still migrates.
- Codes: `WK3` round-trips; a damaged code changes nothing; `WR2` decodes to the scripted counts; the typed sentence, answers and connect text appear nowhere in the code or the log.
- Hook test: after the cutscene (or `skipHook()`), the shelf opens.

---

## Step 2a–2c. Journey and map

### 2a. Two layers, one way back

- Delete `src/rooms/root.js`, the hole (`holeGroup`, `rim`, `well`, `vortexMat`, `holePick`, motes in `palace-scene.js`, and their lines in `loop.js`) and `ISLAND` in `content.js`.
- `content.js`: `threadsOf('root')` returns every place under every door word as `{ to, type: 'door', word, tease }`.
- `index.html`: move `#islandBox` out of the world card into the hall HUD as `#hallQuestion`. `card.js` `renderIsland()` renders into it and is called from `enterPalace()`.
- `travel.js`: replace `dig()` with `enter(id, via)`: from `mode === 'palace'`, fades, sets `state.current = id`, `state.path = ['root', id]`, pushes the trail, tracks `visit`, calls `noteDig()` (rename to `noteFirstChoice()`), then `enterBurrow()`. `goTunnel(id, via)` keeps handling room-to-room moves and calls `climb()` when `id === 'root'`. `home()` = `climb()`. `climb()` sets `state.current = 'root'`, `state.path = ['root']`.
- `ui.js`: remove `Back to the Keep`, `Go into the question`, `mTop`. `Back` at depth 1 goes to the hall.
- `state.current === 'root'` now means "in the hall". `withPath` is unchanged.

### 2b. Outward-only doors

- `store.js`: `markSeen(id)` pushes to `state.seen` once and saves; `isSeen(id)`.
- `content.js` stays pure. In `card.js` add `doorsFrom(id)`: `threadsOf(id)` filtered to unseen targets, ordered deeper, sideways, leap, cut to 3; and `seenFrom(id)`: the rest.
- `card.js` `renderCard()` at stage `leave`: buttons for `doorsFrom`, then one line "You have been to: A, B" for `seenFrom` (plain text, not buttons). If `doorsFrom` is empty: one button `Surface` (`#btnSurface`) → `surface()`.
- `surface()` in `travel.js`: `track('surface', {})`, `openMap({ suggest: nearestUnseen() })`. `nearestUnseen()`: breadth-first over `threadsOf` from the current place to the first unseen place; if none, the first unseen place in door-word order; if every place is seen, `null` and the map says so.
- `worlds.js` `portal()` and `wisps()`: return early when the target `isSeen`.
- The linked words in card text follow the same rule: a link to a seen place renders as plain text.

### 2c. The map: new `src/map.js` (cyclic group)

- `openMap(opts)`, `closeMap()`, `renderMap()`; `#map` is a `section` with `role="dialog"` holding an inline SVG and, after it, the same content as a nested list for screen readers.
- Layout: the question at top centre; one column per door word; places listed under their word in content order. Node states: `seen` (filled amber, title shown), `next` (a door from the current place: amber outline, teaser shown), `unseen` (dim outline, teaser shown, title hidden), `current` (ring). The trail is a polyline through `state.trail` in order. `opts.suggest` pulses one node.
- Clicking or pressing Enter on a `seen` node: `closeMap()` then travel there with `via: 'map'` (`state.path = ['root', id]`). On `next` or `unseen`: show the teaser only.
- Keys: `M` toggles the map everywhere except in text inputs; `Esc` closes it. In `sound.js` the mute key changes from `M` to `N`; update `aria-keyshortcuts` on `#btnSound` and the help text.
- `track('map_open', {})` on open. `results()` counts `mapOpens` and `surfaced`.

### 2 tests

- From the hall, each door word lists every place under it; clicking one enters it with path `root>id`.
- Scripted walk `rem → replay → loci`: at each `leave`, no thread button targets a seen place, and no glowing object does (`portals()`); the "You have been to" line names the seen ones.
- Force every thread of one room to seen: `#btnSurface` appears and opens the map with a suggested node.
- Map: after a scripted path, node states match; clicking a seen node travels there; `M` and `Esc` work; `N` mutes.
- Reachability, in `tools/check-content.mjs`: every place is listed under a door word; every thread target exists.
- A full run visits every place exactly once using only doors and Surface.
