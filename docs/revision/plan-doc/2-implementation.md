# Implementation plan

This tab turns the revision plan into build steps: what changes in the files, in what order, and how each step is checked. It assumes my recommendations for the open decisions (R1 lit diorama, R2 REM sleep first, R3 four hero rooms plus glimpses, R4 trail as palace, R5 drop the hole and island, R6 I check the claims). Tell me if any of those is wrong before I start the step it affects.

One change since the first tab: your intro paintings now set the look. The 3D rooms should match them: indigo night, one warm amber light, soft painted surfaces with dark ink edges.

## Step 0. Room framework and content format (half a session)

Every room becomes a small state machine with the same five stages, so the interaction, the card and the sound all follow one rule. This is plumbing with no visible change, and every later step depends on it.

**Stages.** `arrive` (banner, ambience) → `predict` (a question and 2 to 4 choices) → `do` (the interaction) → `see` (the reveal against your guess) → `read` (the idea card opens, sound ducks) → `leave` (keep, doors).

**Code.**

- New `src/room.js` owns the stage, the prediction panel and the reveal panel, and fires a `stage` window event. `card.js` opens the card only at `read`. `sound.js` ducks on `read` instead of on arrival.
- Each room moves from the single `worlds.js` into `src/rooms/<id>.js`, exporting `build(g, ctx)` and `interaction(ctx)`. `ctx` gives the room `onDone()`, `setHint(text)`, input helpers and `reduceMotion`. Rooms are loaded on demand with `import()`, so the first load stays small.
- Emoji props and floating 3D labels are removed. Hover text moves to an HTML tooltip that follows the pointer.

**Content.** Each world in `content/dream.json` gains:

```json
{
  "tier": "hero",
  "predict": {
    "question": "When in the night do your most vivid dreams come?",
    "options": ["Right after you fall asleep", "In the middle of the night", "Toward morning"],
    "answer": 2,
    "reveal": "Toward morning. Each REM period runs longer than the one before."
  },
  "keyPoints": [
    "REM is the stage with rapid eye movements and the most vivid dreams",
    "It first comes about 90 minutes in and lengthens toward morning",
    "Your limbs go limp so you don't act the dream out"
  ]
}
```

`keyPoints` are 2 or 3 short statements, each backed by a checked claim. They feed the reveal and, in step 3, the recall scoring. `tools/check-content.mjs` enforces: hero rooms have `predict` and 2 to 3 `keyPoints`; the `answer` index exists; every key point maps to a claim with `checked: true`.

**Accessibility rule for every interaction.** It works by keyboard, it has a "Show me" button that plays it for you, and with reduced motion it steps instead of animating.

**Logged in test mode.** `predict` (world, choice, correct) and `interact` (world, seconds, shown: whether Show me was used).

**Done when.** The nine existing rooms run through the new framework with a placeholder `do` stage, `npm test` passes, and the card stays closed until `read`.

## Step 1. Render pipeline and the REM sleep slice (1.5 sessions)

One room is rebuilt to the standard of your intro paintings, and you approve it before any other room is touched. The slice also decides between two ways of getting the painted look.

**Render pipeline** (`src/renderer.js`, new `src/post.js`, new `src/assets.js`). Three.js stays at r128; its loaders and passes load from jsDelivr like Tone.js does.

| Piece | What it does | Detail |
| --- | --- | --- |
| Shadows | Objects sit on the floor instead of floating | Soft shadow maps, one shadow-casting key light per room, 1024 px map |
| Lighting | One warm source against cool fill, as in the paintings | Per room: an amber key light, a dim indigo fill, no flat ambient |
| Materials | Surfaces stop looking like plastic | CC0 textures at 1024 px or less; a shared painted-grain overlay |
| Models | Real objects replace boxes and cylinders | CC0 glTF files through `GLTFLoader`, each under 1 MB |
| Post-processing | The film look | Bloom on light sources, vignette, fine grain, slight depth of field |
| Ink edges | The outline in your paintings | An edge pass that darkens silhouettes, tested in the slice |
| Quality tiers | Old laptops stay usable | If frames take over 33 ms for 2 seconds, drop depth of field, then bloom, then shadows |

Post-processing is switched off in a headset, and the test suite runs with it off and on.

**Assets.** `assets/rooms/<id>/` holds each room's models and textures, at most 5 MB a room, loaded when you enter with a short lantern loading state. `assets/CREDITS.md` lists every file with its source link and license. Only CC0 sources: Poly Haven, ambientCG, Quaternius, Kenney.

**Two looks, one room.** I build the REM lab once and render it two ways: (a) realistic materials with soft light, and (b) flatter painted shading with ink edges, closer to the intro. You pick one from side-by-side screenshots. That choice becomes the style guide in `docs/style.md`.

**The REM room.** A sleep lab at 4:10 a.m.: a bed with a sleeper, an EEG machine with a paper trace, a wall clock, a monitor, one desk lamp as the amber source.

- Predict: "When in the night do your most vivid dreams come?"
- Do: drag the clock hand, or use the arrow keys, from 11 p.m. to 7 a.m. The trace on the monitor changes with the stage, the sleeper's eyes dart under the lids during REM, and a bar under the clock fills in the REM periods you have passed.
- See: the bar shows REM arriving at about 90 minutes and each period longer than the last.
- Every number on screen comes from the checked claims already in `dream.json` (NICHD and Aserinsky & Kleitman 1953).

**Done when.** You approve the look; the interaction works by mouse, touch and keyboard; the room holds 30 frames a second on integrated graphics or drops quality by itself; the smoke test drives the clock and checks the reveal.

## Step 2. Journey restructure, map and glimpses (2 sessions)

The journey gets one entry, doors that only lead outward, a map, and about twenty places instead of nine. Half of this is logic and interface; the other half is content and fact-checking.

**2a. Two layers and one way back** (`travel.js`, `card.js`, `ui.js`, `input.js`).

- The hole and the question island are removed. After the title, you stand in the hall and the question hangs in the air with its door words lit. Pointing at a word shows its question and the places behind it, as the island did.
- One Back (Esc). Home (H) returns to the hall. "Back to the Keep" disappears because the hall is home.
- The breadcrumb and depth meter stay.

**2b. Outward-only doors** (`content.js`, `card.js`, `rooms`).

- A place counts as seen once you reach its `read` stage.
- Each room lists only threads to unseen places, new ones first, at most three. Threads to seen places collapse into one line: "You came through REM sleep."
- If every thread from a room is seen, the room offers Surface instead, which takes you up to the map with the nearest unseen place lit.
- Glowing objects in a room follow the same rule: an object whose target is seen stops glowing.

**2c. The map** (new `src/map.js`, key M; mute moves to the sound button and the N key).

- An SVG tree: the question, its three words, the places under each. States: seen (lit), reachable from where you are (outlined), not yet reachable (dark, name hidden, teaser shown).
- Your trail is drawn as a line through it. Clicking a seen place travels there; clicking an unseen one shows its teaser only.
- It is a plain list for screen readers, and it logs `map_open`.

**2d. Glimpses** (new tier in `dream.json`, new `src/rooms/glimpse.js`).

A glimpse is one painted frame in the intro's style with slow parallax, one sound palette, a 40 to 60 word card with one or two key points, and one or two doors. It has no prediction step. You generate the frames from prompts I write, as you did for the intro.

| Glimpse | Under | Status of its facts |
| --- | --- | --- |
| Overnight therapy | Why | New; source in the plan, to check |
| Random sparks | Why | New; to check |
| Hidden wishes | Why | New; to check |
| Threat rehearsal | Why | Existing room becomes a glimpse; 1 claim open |
| Jouvet's cats | we | New; to check |
| Babies' sleep | we | New; to check |
| Blind dreamers | we | New; to check |
| Sleep paralysis | we | Existing room becomes a glimpse; 3 claims open |
| The Nightmare | dream | Existing room becomes a glimpse; 1 claim open |
| Surrealism | dream | Existing room becomes a glimpse; 2 claims open |
| Dream temples | dream | Existing room becomes a glimpse; 1 claim open |
| Why do we forget? (edge) | leaves the question | One card, to check |

With four hero rooms that makes 16 places. The five existing rooms that become glimpses keep their old 3D scenes in the repo, so any of them can be promoted to a hero room later.

**Fact-check routine for each claim.** I open the source, find the sentence that supports the claim, and record the quote and date next to it in `dream.json`. A claim I can't support is rewritten to what the source does say, or cut. You get one list of every claim with its quote to skim, not sixteen cards to research.

**Checks added to `npm test`.** Every place is reachable from the hall. No room ever shows a door to a seen place. From any state there is a next step (a door or Surface). Glimpse cards are 40 to 60 words. The map's states match a scripted path.

**Done when.** A scripted run visits all 16 places without repeating one, and you have read the claim list.

## Step 3. Trail as palace (1.5 sessions)

The Keep's furniture, wings, props, poses and verb links are removed, and the recall walk retraces the places you kept, in order, asking for the idea itself. This step changes the save format, so it carries a migration.

**Keep** (`keep.js`, rewritten and much smaller). At a room's `leave` stage, "Keep this" asks for one sentence in your own words, up to 25 words. That is the whole step. The 60-second tour and the satchel go.

**The hall.** The lantern route stays. Each kept place appears along it as a small lit doorway showing that room's painted frame, in the order you kept them. Nothing is placed by hand.

**The recall walk** (`recall.js`, rewritten). For each kept place, in trail order:

1. The doorway is dark; only its position on the route and its number show. You type what the idea was. Pass is allowed.
2. Cues on request, in order: the place's sound, then its doorway picture, then your own sentence. The level used is recorded.
3. You rate how sure you are, before anything is shown.
4. The doorway lights and the room's key points appear as a checklist. You tick the ones your answer had. That is the score: points recalled out of points.
5. One open question, not scored: "How does this connect to the place before it?"

At the end: points recalled out of total, which places to revisit, and when to walk again. Due and gold rules stay, with gold meaning all key points on two later days.

**Why self-ticking, not keyword matching.** The old matcher gave credit for typing your own cue back. Ticking each key point against a shown answer is retrieval with feedback, and it measures the idea instead of a label. The cost is that it relies on honest self-scoring, which is the normal condition for self-study.

**Save format v3** (`store.js`; `docs/formats.md` updated in the same commit).

```json
{
  "v": 3,
  "seen": ["rem", "replay"],
  "kept": [{
    "world": "rem",
    "sentence": "my eyes race while my body is switched off",
    "keptAt": "2026-11-20T15:00:00Z",
    "walks": [{ "at": "...", "cueLevel": 1, "confidence": "think", "points": [true, true, false] }]
  }]
}
```

| From v2 | To v3 |
| --- | --- |
| `placed` and `satchel` items | `kept`, ordered by `keptAt` |
| `cue` | `sentence`, copied as written |
| A walk's `correct: true` or `false` | `points` all true or all false |
| `wing`, `spot`, `pose`, `links`, `prop` | Dropped; the v2 key is left untouched, as v1 was |
| `trail` | `seen` is derived from it |

**Codes.** The palace code becomes `WK3`. The results code becomes `WR2`: `keep` holds only the number kept and the word counts of the sentences; `recall` holds items, points possible, points recalled, cue levels and confidence. Predictions add `predict: { asked, correct }`. Typed text still never enters a code or the log.

**Test mode.** The phases become Explore (10 minutes, keep at least 4) and Recall (4 minutes), since placing is gone. The four ratings stay.

**Done when.** A v2 palace migrates in a test; a scripted walk records per-point results; a faked clock shows due and gold; the results code decodes to the right counts and contains none of the typed text.

## Step 4. The other three hero rooms (3 sessions)

Each room is rebuilt in the approved look with one interaction that is the idea. Every fact shown comes from that room's checked card; if the interaction needs a number the card doesn't have, I add and check the claim first.

| Room | Predict | Do | See |
| --- | --- | --- | --- |
| Memory replay, a rat maze at night | "After a rat learns a maze, what does its brain do while it sleeps?" Rest quietly / Replay the route / Dream of something new | You steer the rat through a small maze to the food, with arrow keys or by dragging. Above the maze, a row of cells lights up in the order of the places you pass | Lights out, the rat sleeps. The same cells fire again in your order, compressed in time, with no movement in the maze |
| Memory palaces, a Roman atrium | "Could you remember five random objects in order after one look?" Yes easily / Maybe three / No | Five objects appear one by one. You set each at a spot along a marked route through the atrium: the door, the pool, the column, the shrine, the couch | The objects vanish. You walk the route and name what was at each spot, then see how many you got. The card then explains the method and the 2017 training study |
| Lucid dreaming, above the clouds | "Can a sleeping person send a message to the waking world?" No / Only by talking in their sleep / Yes, with their eyes | A voice from the lab asks you to signal. You press left, right, left, right; the sleeper's eye trace in a corner of the sky shows your signal arriving. Then a simple sum appears and you answer it with eye movements | The lab's trace next to yours: this is how lucid dreamers have signalled from inside REM sleep, and answered questions |

**Shared build notes.**

- The maze, the route and the eye-signal trace are drawn in the room, not in panels, so the idea stays in the place.
- Each interaction is 30 to 60 seconds and cannot fail: a wrong prediction or a missed object is part of the reveal, not a game over.
- The memory palace room is deliberately the method in miniature. It is also where the game can say plainly that the evidence for the method is for lists, and that the walk at the end uses your trail instead.
- Each room gets a smoke-test script that completes its interaction by keyboard and checks the reveal text.

**Order within the step.** Memory replay first (it reuses the most from the old room), then memory palaces, then lucid dreaming. If time runs out, lucid dreaming ships as a glimpse.

## Step 5. Intro leftovers, checks and release (1 session)

- **Intro.** Swap in the redone door frame when it arrives. Restyle the hall to match the paintings so the cut from the title into 3D is a dissolve between like images. Remove the old 3D intro props that the cutscene replaced.
- **Docs.** `docs/plan.md` gets a short "Revision of Nov 15" section pointing here; `docs/done.md` gets new checklists for the room framework, journey, map, glimpses and trail walk, replacing the Keep and old recall sections; `CLAUDE.md` is updated to describe the new modules.
- **Accessibility pass.** The plan's ten-item checklist, run by hand: every interaction by keyboard, the map and cards readable by a screen reader, reduced motion, captions, 18 px body text, contrast.
- **Performance.** A run on an older laptop with integrated graphics; the quality tiers must hold 30 frames a second.
- **Release.** Push to a GitHub repository and turn on GitHub Pages, then open the link in a private window. This needs you to name the repository.

## Sessions and dates

| Step | Sessions | Depends on |
| --- | --- | --- |
| 0. Room framework | 0.5 | Nothing |
| 1. Render pipeline and REM slice | 1.5 | Step 0; your pick between the two looks |
| 2. Journey, map, glimpses | 2 | Step 0; glimpse frames from you; the claim list read |
| 3. Trail as palace | 1.5 | Step 0 |
| 4. Three hero rooms | 3 | Step 1 approved |
| 5. Leftovers, checks, release | 1 | All of the above; a GitHub repository |

That is 9.5 sessions. Steps 2a to 2c and step 3 don't depend on the art, so they can run while you review the slice. At one session a day, starting Nov 17, the work ends around Nov 27, which leaves a few days before the Dec 2 presentation. If it slips, the cuts are lucid dreaming as a hero room, then the number of new glimpses.

Each step is its own commit with its tests, and I show you a screenshot or a link before starting the next.

## What I need from you

- [ ] Confirm or change the assumed decisions R1 to R6 at the top of this tab
- [ ] Send the redone door frame (the prompt is in the thread)
- [ ] After step 1: pick between the two looks for the REM room
- [ ] Before step 2d: generate about twelve glimpse frames from prompts I will write
- [ ] During step 2: skim the list of claims with their source quotes
- [ ] Before step 5: name a GitHub repository for the public link
- [ ] Tell me whether the Nov 4 test produced feedback I should read
