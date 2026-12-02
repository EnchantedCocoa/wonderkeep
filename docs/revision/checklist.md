# Revision checklist

The full plan is the Claude Doc "Wonderkeep revision plan" (tabs: plan, Implementation, Intro frame prompts):
https://claude.ai/artifact/4efEJqUHeQwHjBttW2aro1
Tick a box only after seeing it pass. One step per session, each its own commit, shown to B before the next.

## Intro (done first, Nov 15–16)
- [x] Cutscene from B's eight painted frames, about 25 s, ending on the title
- [x] Wordmark with the o/a letter, matched to B's edit
- [ ] Swap in the redone door frame (unlit version of image 5) when B sends it
- [x] Restyle the hall so the cut into 3D matches the paintings; remove unused 3D intro props

## Step 0. Room framework (0.5)
- [x] `src/room.js`: stages arrive, predict, do, see, read, leave; `stage` window event
- [x] Rooms split into `src/rooms/<id>.js` (`build`, `interaction`), loaded with `import()`
- [x] Card opens at `read`; sound ducks at `read`
- [x] `dream.json`: `tier`, `predict`, `keyPoints`; `check-content.mjs` rules for them
- [x] Emoji props and 3D labels out; HTML tooltip in (no emoji is drawn anywhere; `props` stay in `dream.json` only so v2 saves can migrate)
- [x] Log `predict` and `interact`; every interaction has keyboard, Show me, reduced motion (REM, replay, loci and lucid all do)

## Step 1. Render pipeline and REM slice (1.5)
- [x] Shadows, key and fill lights, GLTFLoader, CC0 textures, `assets/CREDITS.md` (GLTFLoader via `src/assets.js` `swapIn`, 3 REM models credited; the hero rooms in step 4 get theirs then)
- [x] `src/post.js`: bloom, vignette, grain, depth of field, ink-edge pass; off in XR
- [x] Quality tiers that drop by themselves above 33 ms a frame (high, medium, low; `?quality=` pins one)
- [x] REM lab in two looks (realistic, painted with ink edges); B picks; `docs/style.md` (B picked film on Nov 17) (first comparison shown Nov 17 on the box-built room; CC0 bed, nightstand and lamp from Poly Haven in since Nov 17; `?models=off` shows the boxes)
- [x] REM interaction: move the clock through the night; smoke test drives it (drag the wall clock's hand, or the slider by keyboard; the monitor, a night bar and the sleeper's eyes follow)

## Step 2. Journey, map, glimpses (2)
- [x] Hole and island removed; question words are doors in the hall; one Back, Home is the hall
- [x] Outward-only threads and objects; Surface when a room has none
- [x] `src/map.js` on M (mute moves to N); seen, reachable, dark; trail line; screen-reader list
- [x] Glimpse tier and `src/rooms/glimpse.js` (frames from B are in `assets/glimpse/`; cards in `content/glimpses.json`)
  - [ ] The Fuseli painting in the Nightmare gallery's empty frame (the frame is portrait, the painting landscape: B to decide)
  - [ ] Shorten the five converted glimpse cards (paralysis, nightmare, surreal, threat, temples) to 40–60 words; they are still 80–140
  - [ ] Sound palettes for the six new glimpses (they use the hall's for now)
- [x] Fact-check every open and new claim; quote and date beside each; list for B (done Nov 16, in the plan doc's third tab)
- [x] Tests: reachability, no door to a seen place, always a next step, map states (glimpse word counts wait for 2d)

## Step 3. Trail as palace (1.5)
- [x] Keep is one sentence (up to 25 words) at `leave`; tour, satchel, wings, spots, poses, links removed
- [x] Hall shows kept places as doorways along the lantern route, in order (name cards until step 1 supplies room pictures)
- [x] Recall walk: typed recall, cue ladder (sound, picture, own sentence), confidence, key-point ticks, connect question
- [x] Save v3 with v2 migration; `WK3` and `WR2` codes; `docs/formats.md` updated
- [x] Test mode phases: Explore 10 min, Recall 4 min
- [x] Tests: migration, per-point walk, faked clock, results code without typed text

## Step 4. Three hero rooms (3)
- [x] Memory replay: steer the rat, then watch the replay (arrow keys, a four-button pad, or click a floor square; Show me runs it; the reveal opens with your run's own numbers)
- [x] Memory palaces: five objects along a route, then walk and name them (door, pool, column, shrine, couch; Enter or a click places, 1 to 5 or a button names; smoke test does it by keyboard)
- [x] Lucid dreaming: signal left-right-left-right, answer a sum (arrow keys or two buttons move the big eye; a trace strip in the sky draws it; 8 − 6 answered by left-right swings; smoke test does it by keyboard)

## Step 5. Checks and release (1)
- [x] `plan.md`, `done.md`, `CLAUDE.md` updated
- [ ] Accessibility checklist by hand; run on an older laptop
- [ ] GitHub repository and Pages; private-window check

## Step 6. Every question now (spec: `docs/revision/spec-questions.md`)
- [x] Engine: active question from `wonderkeep:question` or `?q=`; per-question saves; Change question in the menu
- [x] Shelf opens all 14 questions; multi-word door words (Mona Lisa, still stand, their way) work in the hall
- [x] A hall per question: `content/halls.json` palettes and its own floor carving
- [x] Stand-in pictures for places with no painted frame
- [x] 13 question files, three places per door word (120 places), every claim sourced and quoted, no Wikipedia sources anywhere
- [x] Doors between questions: each question's `threadsInto` has one place with an `across` door; taking it opens that hall and falls into the place
- [x] `check-content.mjs` rules for question files; smoke test opens every question and one place in each
- [x] Docs: drop the dated test plan and the waves
- [x] The rabbit hole in the hall floor works: hover it, click it, fall to the nearest unseen place; picking a word also falls
- [ ] Painted frames for the 120 new places (prompts in `docs/revision/frame-prompts.md`; B)

The function-level build spec for steps 0, 2a–2c and 3 is `docs/revision/spec-plumbing.md`.

## Step 7. Live the experiment (dream question; B approved Dec 2)
- [x] The six scenes move from `prototype/` to `scenes/`; `src/journey.js` saves what you did and kept (`wonderkeep:journey`); `content/journey.json` holds each keepsake's spot, picture, meaning, source and misconception choices
- [x] `scenes/scene.js`: every scene's end card keeps its object, its threads open the next scene (ticked once done), Climb back goes to the Keep; `?doors` lands at the bottom of the well with the doors from there
- [x] Hall (dream only): the well always leads to the sleep lab (its doors once it is done); the question's word doors and the old tutorial are off; the Rabbit points at the well
- [x] Six Keep spots in the hall under cloths (clock, hearth, door, chair, stairs, window) and their keepsakes; three entrance spots for the practice (doormat, bench, coat hook)
- [x] `src/keepwalk.js`: practice on first climb (pick the vivid picture, turn away, walk back, the 26 → 62 of 72 words line); place each new keepsake; recall walk (object of six, meaning of three, misses replay and come back at the end); "So, why do we dream?" once all six are placed; a walk on a later visit
- [x] Smoke test: every scene page loads; climb, practice, place and walk by keyboard
- [ ] B plays it through and reacts; then the accessibility checklist by hand on the six scenes
