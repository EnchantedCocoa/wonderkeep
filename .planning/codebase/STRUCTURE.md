---
last_mapped_commit: 1015063cd4fa98d688a5de4d4753022dfe089c95
last_mapped_at: 2026-11-22
---
# Codebase Structure

**Analysis Date:** 2026-11-22

## Directory Layout

```
wonderkeep/
├── index.html              # Single page; loads three.min.js (r128) and src/boot.js
├── README.md               # Starter guide for working in Claude Code
├── CLAUDE.md               # Project rules, current choices, build order, testing
├── package.json            # npm scripts (test, serve); devDeps three 0.128.0, tone, playwright
├── package-lock.json
├── .gitignore
├── src/                    # Game modules (ES modules, no build)
│   ├── rooms/              # One scene module per place (+ glimpse.js)
│   └── style.css           # All page styles
├── content/                # Game data (JSON), read at runtime with fetch
│   ├── questions/          # One file per non-dream question
│   └── (dream.json, glimpses.json, questions.json, nodes.json, halls.json, sound.json)
├── assets/                 # Static art and 3D models
│   ├── rooms/              # CC0 glTF models used by room scenes (e.g. rem/)
│   ├── intro/              # Painted intro cutscene frames
│   ├── glimpse/            # One painted frame per glimpse place
│   └── CREDITS.md          # Asset licences and sources
├── docs/                   # Plans, style and formats (not loaded by the app)
│   ├── plan.md             # Full build plan with research and sources
│   ├── style.md            # Film look rules
│   ├── formats.md          # Saved progress, palace and results codes, event log
│   ├── done.md             # Pass/fail checks per feature
│   ├── img/                # Diagrams for plan.md
│   └── revision/           # Revision plan, checklist, context notes, specs, frame prompts
│       └── plan-doc/       # Revision plan sub-documents
├── tools/                  # Node scripts for checks and tests
│   ├── check-content.mjs   # Validates content JSON (part of npm test)
│   ├── smoke.mjs           # Headless Playwright test (part of npm test)
│   └── legacy/             # Old helper scripts (flow2.js, mk_test.py, worlds_shot.js)
├── prototype/              # One-file prototype, kept as reference and fallback
│   ├── rabbit-hole-palace.html
│   ├── worlds.js
│   └── maze.js
├── reference/              # Screenshots of built worlds and the palace (not loaded)
│   └── worlds/             # c_*.png per world
├── node_modules/           # Installed dependencies (generated; skip)
└── .planning/codebase/     # Codebase analysis documents (this folder)
```

## Directory Purposes

**`src/`:**
- Purpose: all runtime game code. Flat list of about 34 modules, plus `rooms/`.
- Contains: entry (`boot.js`, `main.js`), state (`store.js`, `codes.js`, `log.js`), content loader (`content.js`), scene kernel (`renderer.js`, `palace-scene.js`, `world-kit.js`, `world-objects.js`, `world-textures.js`, `textures.js`, `helpers.js`, `env.js`, `assets.js`), navigation (`travel.js`, `room.js`, `worlds.js`, `loop.js`, `post.js`), UI (`ui.js`, `card.js`, `map.js`, `keep.js`, `recall.js`, `test.js`, `hook.js`, `cutscene.js`, `annotate.js`), input (`input.js`, `xr.js`), audio (`sound.js`).
- Key files: `src/main.js` (start-up and `window.__palace`), `src/travel.js` (mode machine), `src/room.js` (stage machine), `src/content.js` (data graph), `src/store.js` (saves).

**`src/rooms/`:**
- Purpose: one module per place scene.
- Contains: `rem.js`, `replay.js`, `loci.js`, `lucid.js`, `nightmare.js`, `paralysis.js`, `surreal.js`, `temples.js`, `threat.js` (hero or built 3D places with `build` and sometimes `interaction`), and `glimpse.js` (shared module for painted-frame places).
- Naming: the filename is the place id from `content/dream.json` (`id`). `travel.js` imports `./rooms/<id>.js` by string concatenation, so the id and filename must match exactly.

**`content/`:**
- Purpose: game content as JSON. The app reads it at runtime.
- Contains: `dream.json` (places for the dream question), `glimpses.json` (glimpse places for the dream question), `questions.json` (question bank and `dreamWorlds`), `nodes.json` (fallback text for places with unchecked claims), `halls.json` (per-question hall colours), `sound.json` (Tone palettes).
- Subfolder `content/questions/`: one file per non-dream question (`alone.json`, `birds.json`, `dinosaurs.json`, `forget.json`, `languages.json`, `laugh.json`, `mona-lisa.json`, `music.json`, `pyramids.json`, `roman.json`, `seven-days.json`, `sky.json`, `writing.json`). Each has `id`, `text`, `doors`, `island` and `places`.

**`assets/`:**
- Purpose: binary art and models.
- Contains: `rooms/rem/` (a folder per glTF model with `textures/`), `intro/`, `glimpse/`, plus `CREDITS.md`.
- Rule: credits for every new asset go in `assets/CREDITS.md`. Only CC0 assets are allowed (`CLAUDE.md`).

**`docs/`:**
- Purpose: design and product documentation. Not imported by the app.
- Key files: `docs/plan.md` (source of truth for content and design decisions), `docs/style.md` (look rules for `post.js` and `world-textures.js`), `docs/formats.md` (persistence formats), `docs/done.md` (feature checks).
- `docs/revision/` holds the active revision work: `checklist.md` and `context-notes.md` are updated during a session.

**`tools/`:**
- Purpose: developer checks.
- Contains: `smoke.mjs` (starts a static server, runs headless Chromium through Playwright, visits every built world), `check-content.mjs` (JSON content check), and `legacy/` (kept for history).

**`prototype/`:**
- Purpose: reference copy of the pre-split single-file game.
- Note: `tools/smoke.mjs` falls back to it when `index.html` is missing. Do not add new features here.

**`reference/`:**
- Purpose: screenshots for review and comparison. Not loaded by the app.

## Key File Locations

**Entry Points:**
- `index.html`: HTML shell, stylesheet link, Three.js script, module `src/boot.js`.
- `src/boot.js`: checks for `window.THREE`, then imports `src/main.js`.
- `src/main.js`: `start()` IIFE, `window.__palace` test API.

**Configuration:**
- `package.json`: scripts `test` and `serve`, dependencies.
- `content/halls.json`: hall colours per question.
- `content/sound.json`: sound palettes per world.
- `src/env.js`: fonts, emoji font, `reduceMotion` and DOM constants.

**Core Logic:**
- `src/content.js`: active question, places, threads, doors.
- `src/store.js`: saved progress, migrations, due and gold rules.
- `src/travel.js`: modes and transitions.
- `src/room.js`: stage machine for each place.
- `src/palace-scene.js`: hall geometry, doorways, the `world` group.
- `src/loop.js` and `src/post.js`: frame loop and post-processing.
- `src/recall.js`: recall walk.
- `src/keep.js`: keep one sentence per place.

**Testing:**
- `tools/smoke.mjs`: end-to-end smoke test (run with `npm test`).
- `tools/check-content.mjs`: content validation.
- No unit test directory exists.

## Naming Conventions

**Files:**
- Source modules: lowercase, single word or hyphenated (`palace-scene.js`, `world-kit.js`, `world-textures.js`, `world-objects.js`). No `index.js` barrels.
- Room modules: the lowercase place id, with a hyphen only when the id has one (`src/rooms/<id>.js`).
- Content JSON: lowercase, hyphenated for multi-word question ids (`mona-lisa.json`, `seven-days.json`).
- Docs: lowercase with hyphens for `docs/revision/plan-doc/*.md`, and uppercase only for generated codebase docs.

**Directories:**
- Lowercase, single word (`rooms`, `questions`, `revision`, `legacy`).

**Identifiers:**
- Place ids are lowercase and match the room filename and the `WORLD` key (`rem`, `replay`, `loci`).
- Question ids are lowercase (`dream`, `mona-lisa`).
- Storage keys: `wonderkeep:v3` for `dream`, `wonderkeep:v3:<qid>` for others.
- Functions and variables: camelCase. Constants: UPPER_SNAKE_CASE (`SENT_MAX`, `HOLE_R`, `DOOR_B`). Setters: `setX()` for any `let` that another module changes (`setCardOpen`, `setW`).
- Window events: lowercase words (`scene`, `card`, `motif`, `palace-ready`).

## Where to Add New Code

**New place (dream or other question):**
- Content: add the entry to `content/dream.json` (or `content/questions/<qid>.json`), with `claims` and `checked` flags, and add its word and door entry in `content/questions.json`.
- Scene: `src/rooms/<id>.js` exporting `build(g, id)` and, if interactive, `interaction(ctx)`.
- Art: models in `assets/rooms/<id>/`, painted frames in `assets/glimpse/`. Add credits to `assets/CREDITS.md`.
- Tests: add a visit to `tools/smoke.mjs` and run `tools/check-content.mjs`.

**New glimpse place:**
- Content: `content/glimpses.json` (dream) or `content/questions/<qid>.json` (others).
- Art: one frame in `assets/glimpse/`. No new module is needed, because `src/rooms/glimpse.js` handles it.

**New interaction in a room:**
- Implementation: inside that room's `src/rooms/<id>.js`, using the `ctx` helpers from `src/room.js`.
- Shared helpers: if a second room needs it, move it to `src/world-kit.js` (geometry and materials) or `src/world-textures.js` (canvas textures).

**New prop or object shared by rooms:**
- Implementation: `src/world-objects.js`. Use `put`, `wGroup`, `wBasic` from `src/world-kit.js`.

**New UI panel or overlay:**
- Markup: `index.html` (add section with `hidden` attribute).
- Styles: `src/style.css`.
- Logic: a new module in `src/` if it has state of its own. Import `closePanels` and `refreshUI` from `src/ui.js`. If it imports any ring module, check the ring rule first.

**New saved field:**
- Implementation: `fresh()` and `valid()` in `src/store.js`, plus a migration in the same file if the version changes. Document it in `docs/formats.md`.

**New audio palette or motif:**
- Content: `content/sound.json`. Engine: `src/sound.js`.

**Utilities:**
- Shared helpers: `src/helpers.js` (no imports from the ring).
- DOM and font constants: `src/env.js`.

**Tests:**
- End-to-end: extend `tools/smoke.mjs`. No unit test runner is configured.

## Special Directories

**`node_modules/`:**
- Purpose: npm dependencies (Three.js r128, Tone.js, Playwright).
- Generated: yes (by `npm install`).
- Committed: no. Excluded in `.gitignore`.

**`.planning/`:**
- Purpose: planning and codebase analysis output for GSD tooling.
- Generated: yes.
- Committed: decided by the project owner (currently untracked by default).

**`assets/rooms/rem/*/textures/`:**
- Purpose: glTF texture files for models.
- Generated: no (downloaded CC0 assets).
- Committed: yes.

**`docs/img/`:**
- Purpose: diagrams referenced from `docs/plan.md`.
- Generated: no.
- Committed: yes.

---

*Structure analysis: 2026-11-22*
