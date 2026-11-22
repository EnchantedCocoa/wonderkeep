---
last_mapped_commit: 1015063cd4fa98d688a5de4d4753022dfe089c95
last_mapped_at: 2026-11-22
---
# Coding Conventions

**Analysis Date:** 2026-11-22

## Naming Patterns

**Files:**
- Lowercase, single-word or hyphenated: `src/card.js`, `src/palace-scene.js`, `src/world-kit.js`, `src/world-textures.js`.
- Room modules live in `src/rooms/<id>.js` where `<id>` is the room's world id: `src/rooms/rem.js`, `src/rooms/replay.js`, `src/rooms/loci.js`, `src/rooms/lucid.js`.
- Content question files use the question id: `content/questions/<id>.json` (for example `content/questions/mona-lisa.json`, `content/questions/seven-days.json`).
- Test and tooling scripts are `.mjs` in `tools/`: `tools/smoke.mjs`, `tools/check-content.mjs`.
- Legacy scripts in `tools/legacy/` and `prototype/` are reference only. Do not follow their style for new code.

**Functions:**
- camelCase for everything callable: `renderIsland()`, `threadButton()`, `doorsFrom()`, `sentenceCount()`, `migrateV1()`.
- Exported setters for shared mutable state use `setX()` (noted in `CLAUDE.md`): when a module changes a variable another module reads, expose `setX()` rather than assigning from outside.
- Predicates start with `is`/`has`/`can`: `isKept()`, `isSeen()` (from `src/store.js`).
- Factory helpers for DOM are named after the tag or role: `el(tag, cls, text)` in `src/card.js`; `put()`, `wGroup()`, `wMat()`, `wBasic()` for three.js objects in `src/world-kit.js`.

**Variables:**
- `const` by default, `let` when reassigned. The codebase is written with `const`/`let` throughout.
- Module-level singletons use short uppercase names when they are fixed handles: `W` (the scene handle in `src/palace-scene.js`), `R` (the room state in `src/rooms/rem.js`), `KEY`, `V2`, `V1` (storage keys in `src/store.js`).
- Constants that are configuration use `UPPER_SNAKE_CASE`: `SENT_MAX` (`src/store.js`), `IS_DREAM`, `QID`, `DOORS`, `HALL` (`src/content.js`), `QUESTION_KEY` (`src/content.js`), `MODELS` (`src/rooms/rem.js`).
- Short, domain-named locals are normal: `st`, `q`, `el`, `ws`, `inp`, `ty`. Keep names short when the scope is a few lines; use full words when the scope is larger.
- Save and test-mode fields are lowercase camelCase on the state object: `hookDone`, `createdAt`, `kept`, `seen`, `trail`, `settings.captions`.

**Types and data shapes:**
- No TypeScript and no JSDoc types. Shapes are documented in a header comment or inferred from JSON.
- Saved state is validated by a `valid(s)` function and version-tagged (`v: 3`). See `src/store.js`.
- Content objects use the JSON keys verbatim in JS: `w.links`, `w.threads`, `w.props`, `w.claims`, `t.type` (`deeper`, `sideways`, `leap`, `door`, `link`).

**Language of identifiers:**
- Identifiers and content-facing strings are English. Domain terms come from the plan in `docs/plan.md`: "Keep", "doorway", "recall walk", "room", "stage", "glimpse", "hero room", "thread", "door".

## Code Style

**Formatting:**
- No formatter config is committed. No `.prettierrc`, `.editorconfig`, or `biome.json` exists at the repo root.
- Indentation is two spaces in most modules (31 files) and four spaces in others (24 files). When editing a file, match the indentation already in it. Do not reformat a file you are not otherwise changing.
- Single quotes for strings in JavaScript (`'wonderkeep:v3'`, `'.mjs'`). Template literals for interpolation. Double quotes appear only in JSON and in HTML attributes.
- Semicolons are used on almost every statement. A few lines in `src/card.js` and `src/store.js` end without one (for example, a trailing arrow expression). Use a semicolon on any new statement.
- Several statements share a line when they are short and related, for example `const e = (m) => errors.push(...); if (...) ...`. Long single-line functions are common in `src/store.js` and `src/card.js`. Keep new code readable first; a multi-line block is fine.

**Linting:**
- No ESLint, Prettier, or Biome config. Do not add one unless the user asks.
- The only automated checks are `npm test` (see `TESTING.md`), which runs `tools/check-content.mjs` and `tools/smoke.mjs`.
- `console.log` is not used in `src/`. Use `console.warn` for recoverable problems (see Logging).

**Comments and language:**
- Comments are written in English or Korean, and the project mixes both. About half of `src/*.js` headers are Korean (for example `src/codes.js`, `src/sound.js`, `src/post.js`, `src/test.js`) and about half are English (for example `src/card.js`, `src/store.js`, `src/room.js`, `src/keep.js`). `tools/check-content.mjs` has a Korean header.
- Newer modules (the room system, `src/room.js`, `src/keep.js`, `src/card.js`, `src/store.js`, `src/hook.js`) use English headers. For new files, follow the Korean-header rule in the user's global `CLAUDE.md` only if the user confirms; otherwise match the nearest sibling module.
- Every module starts with a one-line header comment saying what the module does. Examples: `src/store.js` ("Saved progress (v3), migration from v2 and v1, localStorage, and the due and gold rules."), `src/rooms/rem.js` ("The REM sleep lab, and its interaction: ..."). Keep this pattern for new modules.
- Inline comments explain why, not what, and often carry the design reason from the plan: `// the dream question keeps the old key, so earlier saves still open`, `// tests move the clock with window.__wkClockOffset (milliseconds)`.
- No JSDoc or TSDoc blocks.

## Import Organization

**Order:**
1. Local env and helper imports first (`import { $ } from './env.js';`, `import { makeCanvas } from '../helpers.js';`).
2. Content and store (`./content.js`, `./store.js`).
3. Scene and renderer (`./palace-scene.js`, `./renderer.js`, `./world-kit.js`).
4. Feature modules and UI (`./travel.js`, `./ui.js`, `./room.js`, `./log.js`).
5. Named imports only. Three.js is a global (`THREE`), loaded by `src/boot.js` from the CDN. Do not add `import * as THREE from 'three'` in game code.

**Path style:**
- Relative paths with explicit `.js` extensions: `'./store.js'`, `'../world-kit.js'`. No bare specifiers in `src/`.
- Bare specifiers only in `tools/` (`import { chromium } from 'playwright';`) and `package.json` dependencies, which are for tests and local serving only.
- No path aliases. Do not introduce any.

**Import cycles:**
- Several modules import each other: `src/travel.js`, `src/card.js`, `src/keep.js`, `src/recall.js`, `src/test.js`, `src/ui.js`, `src/annotate.js`, `src/input.js`, `src/xr.js`, `src/loop.js`. Per `CLAUDE.md`, nothing at the top level of these modules may use another of them. Lower modules (`src/store.js`, `src/content.js`, `src/env.js`, `src/helpers.js`, `src/textures.js`) must not import the upper group.
- When adding an import, check the direction. Use the function inside a function body, never at module evaluation time.

**Barrel files:**
- None. Each module is imported directly by path.

## Error Handling

**Patterns:**
- Storage access is always wrapped in `try`/`catch` with a no-op or a fallback, because localStorage can be blocked. Example from `src/store.js`:
  ```js
  export function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable: keep going in memory */ } }
  ```
  Keep this shape for any new storage access. The catch body explains what the game does instead.
- Load and parse failures fall back to a fresh state, not an error screen. `load()` in `src/store.js` starts fresh on bad JSON or unreadable saves.
- User-facing errors use a `userMessage` property on the thrown error, shown by `src/boot.js`:
  ```js
  throw Object.assign(new Error('WebGL unavailable'), { userMessage: 'This prototype needs WebGL, which this browser has turned off.' });
  ```
  Plain-language messages are written for a non-technical reader, in the second person or as a plain statement. Examples in `src/codes.js`: `'That doesn’t look like a code. Paste the whole thing, from the first letter to the last.'`
- Errors from user input (codes, text) are returned as messages in the UI through `say()` (`src/ui.js`) or a `msg` element, not thrown to the top level. See `src/test.js` lines around `encode`/`readPalaceCode` for the pattern: `try { code = await encode(...) } catch (e) { say(e.message); return; }`.
- Optional features degrade silently. Sound failure sets `captions = true` and continues (`src/sound.js`). Post-processing failure logs a `console.warn` and turns off (`src/post.js`). Model load failure keeps the placeholder shape (`src/assets.js`).
- Promise chains on images use `.catch(() => {})` when a missing picture should leave a blank frame (`src/rooms/glimpse.js`).

**Patterns to avoid (observed in the codebase):**
- Empty `catch` blocks are common and are acceptable only when a comment says why. Do not add a bare `catch (e) {}`.
- `navigator.clipboard` and `requestFullscreen` calls use `.then(..., ...)` or `.catch(() => {})` (`src/test.js`, `src/hook.js`). Keep the fallback.

## Logging

**Framework:** `console` only, no logger library.

**Patterns:**
- `console.warn` for recoverable problems: `console.warn('v1 migration dropped ${dropped} item(s) whose world no longer exists')` (`src/store.js`), `console.warn('model kept as a placeholder:', url, ...)` (`src/assets.js`), `console.warn('Sound is off:', ...)` (`src/sound.js`).
- No `console.log` in `src/`. Use the event log in `src/log.js` instead.
- `src/log.js` stores test-mode events in localStorage only when test mode is on, and never records typed text ("入力한 글은 기록하지 않는다" — typed text is not recorded). Use `track(name, data)` for test events. Do not record a dream sentence or a typed answer.

## Comments

**When to Comment:**
- At the top of every module (one line, what it owns).
- Above a non-obvious rule: thresholds, migration decisions, a sensitive order of operations, a reason from the plan. Example: `// the sentence stops at 25 words` above `sentenceCount()` in `src/keep.js`.
- Above a sentence of the content that encodes a research claim, point to its source in the content file, not in the code.
- Do not comment obvious code.

**JSDoc/TSDoc:**
- Not used. Do not add it.

## Function Design

**Size:**
- Many functions are short one-liners. Longer modules (`src/rooms/rem.js`, `src/test.js`) keep each interaction in its own function, with a `build(g)` and an `interaction(ctx)` export for room modules.

**Parameters:**
- Positional for two or three values (`threadButton(t, label)`, `pick(mesh, {tip, click, drag, hover})`).
- Object parameter for options: `bed.group.scale`, `room(g, { w, z0, z1, h, floor, wall, ceil })`, `bedWithSleeper(g, 0.35, -2.9, { blanket, frame, electrodes })`.
- Use the options-object form when a call has more than three values or any optional values.

**Return values:**
- Return early to skip work: `if (mode !== 'burrow' || id === 'root' || !room || room.stage !== 'leave') return;` (`src/keep.js`).
- Room interactions return `{ showMe, dispose }` (see `src/room.js` and the room modules).

## Module Design

**Exports:**
- Named exports only. There are no `export default` declarations in `src/`.
- Export state through a getter binding and a setter, not by mutating an imported object.
  ```js
  export let cardOpen = false;          // src/card.js
  export let pulled = null;             // src/card.js
  ```
- Export constants that other modules read: `SENT_MAX`, `keyFor()`, `fresh()`, `EMPTY`, `DEMO`.

**Barrel Files:**
- Not used.

## Content Conventions

These apply to the JSON files, and tests enforce them (see `TESTING.md`).

- Every factual claim has a `source` (an `https://` URL), a `quote`, `checked`, and `checkedOn`. Unverified claims are marked `"checked": false` and never ship. Per `CLAUDE.md`, a fact on screen needs a source in the content file.
- Wikipedia is not an allowed source. `tools/check-content.mjs` rejects it.
- Card text is 80 to 140 words. Each card has 2 to 4 linked words, and each linked word appears in the card text.
- Threads are typed `deeper`, `sideways` or `leap`. `deeper` and `sideways` stay on the same door word; `leap` changes it. Teasers are questions under 12 words ending in `?`.
- Door words are words or phrases that open a question. Never `do`, `is`, `the`.
- Keep the text of content files in the same language as the on-screen text (English).

## Adding Code: Checklist

1. Match the module's indentation and quote style (single quotes).
2. Add a one-line header comment at the top of new modules.
3. Import with relative `.js` paths; check the cycle rule in `CLAUDE.md`.
4. Wrap storage access in `try`/`catch` with a comment on the fallback.
5. Use named exports; expose state changes through `setX()`.
6. Add an assertion for the new behavior in `tools/smoke.mjs` (see `TESTING.md`).
7. Run `npm test` before reporting the work done.

---

*Convention analysis: 2026-11-22*
