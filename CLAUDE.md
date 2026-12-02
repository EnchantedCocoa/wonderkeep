# Wonderkeep

An immersive learning tool for the web where you follow your curiosity from idea to idea, stepping into each one, and keep what you want to remember in a memory palace you build and walk through.

Owner: B (Bryce), HGSE T550 Designing for Learning by Creating, Fall 2026. B decides; you build. The full plan, with its research and sources, is `docs/plan.md`. Read the section you're working on before you change that part of the game.

## Hard rules

- Never use a paid service, API key or connector credit without B's explicit approval first. Free libraries and free (CC0) assets are fine.
- No build step. Plain HTML, CSS and ES modules, with libraries from a CDN, so the site runs on GitHub Pages as-is.
- Keep Three.js at r128 unless B approves an upgrade (the 10 built worlds depend on it).
- Every factual claim on screen needs a source in the content file. Unverified claims are marked `"checked": false` and never ship.
- Keep the experience working with no sound, by keyboard, and with reduced motion (see the accessibility checklist in the plan).
- One feature per session, tested, committed with a clear message. Show B before starting something the plan doesn't cover.

## What exists

- `index.html` + `src/` + `content/`: the game. `src/content.js` reads `content/dream.json` (worlds, cards, threads, props) and `questions.json` (the question and its doors); `content/nodes.json` only holds fallback text for cards whose claims aren't checked yet (`?drafts` in the URL previews the full cards). `src/card.js` draws the idea card, linked words, thread list and the island's word doors; `src/log.js` is the test-mode event log. Since the Nov 15 revision (below), the Keep (`palace-scene.js`, `keep.js`) holds one sentence per kept place, shown as doorways along the hall's lantern route in the order kept; `recall.js` is the typed recall walk with the cue ladder and key-point ticks; `test.js` holds test mode, the results and palace codes (`codes.js`, `WK3` and `WR2`) and the return-visit walk. Saves use `wonderkeep:v3` and migrate v2 and v1 (`store.js`). `?test` opens the consent screen. `src/sound.js` is the Tone.js engine (loaded from jsDelivr on the first click, 7 voices, one reverb), driven by `scene`, `card` and `motif` window events, with palettes in `content/sound.json`; tests serve Tone from `node_modules/tone`. `src/hook.js` is the lite intro: every visit opens at the threshold (Enter, Enter without sound, Fullscreen); the covered hall, lantern, journal and shelf play until `state.hookDone`, and Replay intro is in the menu. `src/boot.js` is the entry; it needs http, so open it with `npm run serve` or on GitHub Pages, not by double-clicking. Modules keep the prototype's names below. Variables another module changes have a `setX()` setter. The `src/travel.js`, `card`, `keep`, `recall`, `test`, `ui`, `annotate`, `input`, `xr` and `loop` modules import each other, so nothing at their top level may use another of them; the lower modules must not import them.
- Revision modules (plan in `docs/revision/`, progress in its `checklist.md` and `context-notes.md`):
  - `src/room.js`: every room walks arrive, predict, do, see, read, leave. A room module in `src/rooms/<id>.js` exports `build(g)` and may export `interaction(ctx)`; `ctx` gives `setHint`, `addControl`, `pick(mesh, {tip, click, drag, hover})`, `onDone(note)` and `reduceMotion`, and the interaction returns `{showMe, dispose}`. A note passed to `onDone` opens the reveal text.
  - Hero rooms with interactions: `rem` (move the clock through the night), `replay` (steer the rat, watch the replay), `loci` (five things along a route, then name them), `lucid` (signal with the eyes, answer a sum). Each works by keyboard, has Show me, and is driven by the smoke test.
  - `src/rooms/glimpse.js`: glimpse-tier places, one painted frame from `assets/glimpse/` and a short card from `content/glimpses.json`.
  - `src/map.js`: the map on M (mute is N), with seen, reachable and dark places, the trail, and a screen-reader list.
  - `src/post.js`: the film look (bloom, depth of field, vignette, grain), quality tiers that drop on their own, `?quality=` and `?look=paint`. `docs/style.md` is the look's rules.
  - `src/assets.js`: CC0 glTF models swapped in for placeholder shapes; credits in `assets/CREDITS.md`.
  - `src/cutscene.js`: the painted intro cutscene.
- The dream question plays as six scenes and the Keep (B's pick, Dec 2): `scenes/*.html` (sleep lab, replay, cats, lucid, paralysis, threat; each a standalone 2D page) with `scenes/scene.js` wiring their end cards, `src/journey.js` (`wonderkeep:journey`) and `content/journey.json` (keepsakes, spots, misconception choices, practice). In the hall, `src/keep-spots.js` builds the six spots and `src/keepwalk.js` runs the practice, placing, recall walk and the closing question. The well always leads to `scenes/sleeplab.html` (`?doors` once done). `?classic` brings back the old dream places and word doors; the smoke test uses it for the older checks.
- `prototype/rabbit-hole-palace.html`: the original one-file prototype (~160 KB), kept as a reference and fallback; it opens by double-click. Three.js r128 from cdnjs, Google Fonts (IM Fell English, Atkinson Hyperlegible).
  - `NODES` (title, text, next[], images[]), `TEASE['from>to']` teasers, `PLACES[id]` place names.
  - `WORLDS[id](g)` builds each world's scene and returns `{look, fog, bg}`. `portal(g, id, obj, opts)` makes a clickable object that leads to another world. Shared helpers: `seeded`, `put`, `wGroup`, `flat`, `canvasTex`, `skyDome`, `room`, `framed`, `motes`, `cloudSea`, `puffs`, `fakeShadow`, `archShape`, `makePlaque`, and texture functions.
  - Ten worlds: root (floating islands), rem, paralysis, nightmare, surreal, replay, loci, threat, lucid, temples.
  - Palace: a round hall, `R=6.8`, `LOCUS_R=5.25`, six loci at `LOCI_B=[-96,-58,-19,19,58,96]` degrees. Modes: `palace`, `burrow`, `recall`. Progress in localStorage key `rabbit-hole-palace:v1`.
  - Test hook (prototype): `window.__palace` (`portalAt, visit, dig, keep, climb, place, startRecall, revealStop, markStop, endRecall, resetTo, DEMO, EMPTY, state, mode`). The game's own hook is in `src/main.js` and adds `room, choose, showMe, post, setQuality, setLook, setView` among others.
- `prototype/worlds.js`, `prototype/maze.js`: the world code before it was merged into the HTML. Reference only.
- `content/questions.json`: the 14-question bank (doors and the question each opens, threads into other questions, status) and the dream question's 15 worlds with places, teasers, status and sources.
- `tools/legacy/`: the old headless tests (Playwright with SwiftShader flags, `file://` pages, local three). Port them; don't run them as they are.
- `reference/`: screenshots of the built worlds and the palace, for keeping the look.

## Target design (details in docs/plan.md)

- **Hook, "the keeper who forgot":** a path to the Keep with one lit window; an empty hall with questions under dust cloths; a fading journal ("I kept everything I wondered about here. Now I can't remember why."). The lantern is the one tool used throughout. First choice at about 80 s. Skippable from 0:05. Silent until the first cloth lifts. See "The hook".
- **Navigation:** a shelf of questions. Each question's meaningful words are doors.
  - **Door rule:** a door is a word or phrase that carries meaning and opens a question you could write in under ten words. Never "do", "is", "the" or "?". Hovering a door shows its question.
  - Each world has an idea card (80–140 words, 2–4 linked words) and 3–5 threads, typed as deeper, sideways (same word) or leap (different word or question).
  - A map drawn as a hierarchy (question → word → world), plus Back, Home, a breadcrumb and a depth meter.
- **Sound:** Tone.js 15.1.22 from jsDelivr, procedural, started by the Enter click.
  - Instrumental only. While an idea card is open, the melody drops out and ambience plays about 10 dB down.
  - One motif per world, which returns in the palace and in the recall walk.
  - At most 8 voices and one shared reverb. Mute (N; M opens the map), volume control, captions.
- **The Keep (palace):** since the Nov 15 revision, your trail is the palace: each kept place is a doorway along the hall's lantern route, in order.
  - Keep: one sentence of your own (up to 25 words) at the end of a place. Props, wings, spots, poses and links were removed.
  - Recall walk: typed recall before any reveal, then a cue ladder (motif → silhouette → place card), a confidence rating, feedback, and redrawing links.
  - Walks on the day, after 1–2 days and after about a week.
- **Data:** content in JSON; progress in localStorage with a new v2 key that migrates v1 palaces; a palace code to move devices.
  - Test mode: consent, tester code, self-guided timers, four ratings, a results code to paste into B's form.
  - No server, no platform database. Dream text never leaves the device.
- **Hosting:** GitHub Pages from this repo, so testers open a plain public link.

## Current choices

These are the plan's recommendations. B hasn't marked them yet, so edit this list when B decides.

- D1 Hook: the keeper who forgot (lite first; the journal that fills in, the outdoor path and each question's entrance after).
- D2 Guide: the Rabbit, text only at first.
- D3 Sound: procedural Tone.js.
- D4 Palace: the Keep, with wings mirroring the question's words.
- D5 Questions: all 14 are on the shelf. Dreams has 15 places; each other question has two per door word, in `content/questions/<id>.json`.
- D6 Test data: results code pasted into B's form; nothing stored online.
- D7 Scope: build in the order below; B sets the pace and dates.
- D8 Ask-your-own-question mode: later.
- D9 One-line description: as at the top of this file.

## Build order

The cut order, if time runs short, is the reverse.

1. Restructure the prototype into `index.html` + `src/` modules + `content/` without changing behavior, and port the smoke test.
2. Navigation engine and writing: content file, word doors, linked words, typed threads, Back/Home; idea cards for the dream worlds.
3. The Keep, the recall walk, test mode, follow-up walk.
4. Sound engine and palettes.
5. Lite hook.
6. Two new dream worlds (overnight therapy, Jouvet's cats).
7. Map, breadcrumb, depth meter.
8. Checks: reachability (no dead-end threads), accessibility checklist, a run on a low-end laptop.
9. All 14 questions on the shelf (done Nov 17); painted frames for the 120 new places when B makes them.

## Testing

- `npm install`, then `npm test` runs `tools/smoke.mjs`. It serves the repo over http, opens the page in headless Chromium, fails on any page error, and visits every world. Extend it with each feature.
- Headless WebGL needs `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`. Render at pixel ratio 1 in tests, or screenshots time out.
- Before calling a feature done, check it against the plan section and the accessibility checklist, and take a screenshot to look at.
