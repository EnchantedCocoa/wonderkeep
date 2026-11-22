---
last_mapped_commit: 1015063cd4fa98d688a5de4d4753022dfe089c95
last_mapped_at: 2026-11-22
---
# Codebase Concerns

**Analysis Date:** 2026-11-22

## Tech Debt

**Duplicated content and prototype code shipped beside the game:**
- Issue: The game reads `content/dream.json`, `content/questions.json`, `content/questions/<id>.json`, `content/glimpses.json` and `content/nodes.json` (fallback text), while the original one-file prototype keeps its own `NODES`, `TEASE` and `PLACES` tables. Both are shipped to Pages.
- Files: `content/nodes.json`, `content/dream.json`, `prototype/rabbit-hole-palace.html` (~2,146 lines), `prototype/worlds.js` (1,020 lines), `prototype/maze.js`
- Impact: Text edits can land in one source and not the other. `prototype/worlds.js` and `prototype/maze.js` are documented as "reference only" but are still served. Dead copies make the "every claim sourced" rule harder to audit.
- Fix approach: Decide whether the prototype is kept as a fallback. If not, move it to a non-served folder or delete it, and retire `content/nodes.json` once every card's claims are checked (the file exists only for unchecked cards).

**Global mutable state and circular imports in the engine:**
- Issue: `src/travel.js`, `card`, `keep`, `recall`, `test`, `ui`, `annotate`, `input`, `xr` and `loop` import each other. The rule that "nothing at their top level may use another of them" is enforced only by convention. Shared state is exported as `let` bindings with `setX()` setters (e.g. `annotOn` in `src/annotate.js`).
- Files: `src/travel.js`, `src/ui.js`, `src/card.js`, `src/keep.js`, `src/recall.js`, `src/test.js`, `src/annotate.js`
- Impact: A top-level use added to one of these modules can produce an `undefined` import at load time, and the failure appears only in the browser, not in `npm test` until the page runs. Any module that writes a shared `let` without its setter breaks the other modules' view.
- Fix approach: Add a lint rule or a load-time check for import cycles (for example `madge --circular` in a script). Move shared state into one `state.js` owner with explicit setters.

**Screenshot annotation overlay shipped in the game:**
- Issue: `src/annotate.js` is a screenshot helper (its header says "for screenshots") that builds callouts with `innerHTML`. It is loaded by the same bundle as the game.
- Files: `src/annotate.js`
- Impact: Extra code and a second `innerHTML` path in production. The strings are static, so there is no current injection risk, but the path would be unsafe if a content string were ever routed through it.
- Fix approach: Gate the module behind a query flag with a dynamic `import()`, or move it to `tools/`.

**Test hooks exposed on `window` in production:**
- Issue: `window.__palace` (`src/main.js`) and `window.__wkClockOffset` (`src/store.js`, used by `now()`) are always defined. Setting the clock offset changes the spaced-review ("due") and gold rules.
- Files: `src/main.js`, `src/store.js`
- Impact: Anyone on a tester's device can move the clock to reach walks early, which skews the test-mode results that B collects. This is a research-data concern as well as a code one.
- Fix approach: Read the clock offset and the hook only when `?test` or a dev flag is set, and record the mode in the results code.

**Pending revision items (open in `docs/revision/checklist.md`):**
- Issue: The following are unchecked: the redone intro door frame; the Fuseli painting in the Nightmare gallery frame (portrait frame, landscape painting, letterboxed in `src/rooms/glimpse.js`); shortening five converted glimpse cards to 40–60 words; sound palettes for six new glimpses (they use the hall's palette); painted frames for the 120 new places (stand-ins drawn in code until then); the hand accessibility checklist; the older-laptop run; GitHub Pages.
- Files: `docs/revision/checklist.md`, `docs/revision/frame-prompts.md`, `content/glimpses.json`, `src/rooms/glimpse.js`
- Impact: Five glimpse cards exceed the plan's length rule, and `tools/check-content.mjs` applies the 40–60 word check only to new glimpses. Most of the 120 places show stand-ins, so the look is uneven across questions.
- Fix approach: Extend the card-length check to converted glimpses (or record an explicit exception list), and track painted-frame coverage per place in one table.

## Known Bugs

**Corrupt or older save data may throw during load:**
- Symptoms: On load, a corrupt or unparseable `wonderkeep:v3` value is backed up to `:bad` and reset (guarded). The v2 and v1 migration path parses the stored value without a `try`, so a bad older save can throw before the game starts.
- Files: `src/store.js` (lines ~79–93; migration at ~87–88)
- Trigger: A browser with a damaged `wonderkeep:v2` or `wonderkeep:v1` value (or a value written by a different build).
- Workaround: Clear the site's localStorage. Recheck the code path before relying on this, because the surrounding `try` was not fully read.

**Progress is only in one browser's localStorage:**
- Symptoms: Clearing site data, switching browsers, or a private window loses the palace. The palace code (`WK3`) restores the Keep, but the code is a manual copy.
- Files: `src/store.js`, `src/codes.js`
- Trigger: Any of the above. Testers are told to keep their code; nothing reminds them to do so.
- Workaround: Save the palace code before clearing data.

**Per-question saves are separate keys:**
- Symptoms: Dreams uses `wonderkeep:v3`; the other 13 questions use `wonderkeep:v3:<id>`. The `:bad` backup key and the code format are per key, so a restore must target the right question.
- Files: `src/store.js`, `src/content.js`, `src/hook.js`
- Trigger: Switching questions, or a partial migration.
- Workaround: Use the question's own palace code.

## Security Considerations

**Third-party scripts loaded without Subresource Integrity:**
- Risk: Three.js r128 comes from cdnjs (`index.html` line 168). Tone.js (`src/sound.js`), GLTFLoader (`src/assets.js`) and the post-processing passes (`src/post.js`) come from jsDelivr. None has an `integrity` attribute. A compromised CDN response would run in the page, which also holds the dream text in localStorage.
- Files: `index.html`, `src/sound.js`, `src/assets.js`, `src/post.js`
- Current mitigation: Versions are pinned (three r128, tone 15.1.22). The smoke test routes Tone to `node_modules`.
- Recommendations: Add `integrity` and `crossorigin` attributes for the script tags in `index.html`. For the dynamic imports, pin the hash in code and check it after fetch, or vendor the files into `assets/vendor/` (free and allowed by CLAUDE.md, no build step needed).

**Dream text and recall answers stored in localStorage:**
- Risk: The spec says dream text never leaves the device. That holds for the network, but any script that runs on the origin (including a future CDN compromise, above) can read it. The event log in `src/log.js` also writes to localStorage.
- Files: `src/store.js`, `src/log.js`, `src/recall.js`
- Current mitigation: No server; nothing is posted automatically. The results code is designed to omit typed text (checked by `tools/smoke.mjs`).
- Recommendations: Confirm with a test that `src/log.js` never records typed recall text. Describe the local-only storage in the consent screen. Consider clearing the log after the results code is made.

**Debug-style URL flags change behaviour for anyone:**
- Risk: `?drafts` shows cards whose claims are unchecked (`src/content.js`). `?test`, `?models=off`, `?look=` and `?quality=` change the experience with no visible marker.
- Files: `src/content.js`, `src/main.js`, `src/post.js`, `src/assets.js`
- Current mitigation: `?drafts` is documented as review-only.
- Recommendations: Drop `?drafts` from the public build, or have it print a banner. Keep `?test` as the only path that writes results.

## Performance Bottlenecks

**Post-processing and shadows on low-end hardware:**
- Problem: The default "film" look runs bloom, depth of field (`BokehPass`), vignette and grain, with shadows enabled. The quality tiers drop after frames average over 33 ms for 2 s, and never climb back.
- Files: `src/post.js`, `src/renderer.js`, `docs/style.md`
- Cause: Full-screen passes at pixel ratio up to 2 on the high tier. The low-end laptop run (checklist step 5) has not been done.
- Improvement path: Run the older-laptop check. Allow the tier to climb back after a stable period to avoid the one-way drop. Measure the first-frame time for each room, since each room loads its own models.

**Large models and textures loaded on demand:**
- Problem: The REM room loads three Poly Haven glTF models and textures (about 3.2 MB total) through GLTFLoader from jsDelivr. The hall, 15 glimpse frames and 120 place frames are loaded as JPEG/images.
- Files: `src/assets.js`, `src/rooms/rem.js`, `assets/glimpse/`, `assets/CREDITS.md`
- Cause: Assets are not sized or preloaded per tier, and each place frame is 1920 px.
- Improvement path: Ship 1024 px or smaller versions for the low tier, and preload only the next place's frame.

**Full-scene rebuild of the hall on each visit:**
- Problem: `src/palace-scene.js` (342 lines) rebuilds 16 doorway bays, cloths and the rabbit-hole vortex shader for each visit, with the cloths' lathe geometry rebuilt when a place is kept.
- Files: `src/palace-scene.js`, `src/world-textures.js`
- Cause: No caching of geometry between visits.
- Improvement path: Build cloths once and toggle visibility; profile on the low tier first.

## Fragile Areas

**Engine modules with cross-imports:**
- Files: `src/travel.js` (197 lines), `src/card.js`, `src/keep.js`, `src/recall.js`, `src/test.js`, `src/ui.js`
- Why fragile: See the circular-import entry in Tech Debt. Several modules use `window` events (`scene`, `card`, `motif`, `stage`) as a second channel, so a missed event leaves sound or the card out of step.
- Safe modification: Add a new event through the existing ones only after checking all listeners. Run `npm test` after each change; the smoke test visits every world and every question.
- Test coverage: The smoke test covers navigation, the Keep, recall, test mode and the four interactive rooms. It does not check for import cycles.

**Room framework and interactions:**
- Files: `src/room.js`, `src/rooms/rem.js`, `src/rooms/replay.js`, `src/rooms/loci.js` (162 lines), `src/rooms/lucid.js`, `src/rooms/glimpse.js`
- Why fragile: Each room must walk arrive, predict, do, see, read, leave, and each interaction must provide keyboard, Show me and reduced-motion paths. A new room that skips one of these stages breaks the reveal or the log.
- Safe modification: Copy an existing room, keep `interaction(ctx)` returning `{showMe, dispose}`, and extend the smoke test for the new room.
- Test coverage: Interactions are driven by the smoke test. Reduced-motion and no-sound paths are checked by hand only (checklist step 5 is open).

**Content validation depends on one checker:**
- Files: `tools/check-content.mjs`, `content/dream.json`, `content/questions/*.json`, `content/glimpses.json`
- Why fragile: The rules (word counts, `checked` flags, quotes, `checkedOn`, no `wikipedia.org` source, door-to-place links) are all in one script. The claims' `quote` fields are not verified against the cited page by the script; the spot-check of one quote is the only check recorded.
- Safe modification: Add a rule to `check-content.mjs` with each new content type, and check a sample of quotes against their pages before a release.
- Test coverage: The script runs first in `npm test`, so a failure stops the smoke test.

## Scaling Limits

**Content per question:**
- Current capacity: 14 questions; dreams has 15 places, each other question has 6 (two per door word, or three in the later round, so the count per question varies, e.g. seven-days has 12 in total). About 120 places in total, each with claims and sources.
- Limit: The hall's door list is built from the question's words at runtime. Long lists of places under one word are hard to read on the map (the map puts six labels under one word).
- Scaling path: Cap places per door word or group them on the map by sub-theme before adding more places.

**Client-only storage and tests:**
- Current capacity: One browser per tester; no server.
- Limit: Results depend on testers copying codes into B's form. The smoke test needs local `node_modules` and network access for Three.js from cdnjs.
- Scaling path: Vendor Three.js and Tone (see Security) so the tests run offline; keep the copy-paste results code for the study.

## Dependencies at Risk

**Three.js r128 (2020):**
- Risk: The build is pinned at r128 by CLAUDE.md because the ten worlds depend on it. r128 is old and no longer receives fixes. The post-processing passes come from `examples/js` of the same version.
- Impact: Security or browser-compat fixes after r128 will not arrive. Upgrading means changing `BokehPass`, `EffectComposer` and GLTFLoader usage.
- Migration plan: Do not upgrade without B's approval (CLAUDE.md). If an upgrade is approved, do it in one step with a screenshot check of each world.

**Version drift between `package.json` and the CDN:**
- Risk: `package.json` pins `three` 0.128.0 and `tone` ^15.1.22 (a caret range), but the browser loads Three from cdnjs and Tone from jsDelivr at fixed URLs. The test environment serves Tone from `node_modules` only.
- Impact: The tests may pass on the local Tone while the page loads a different build from the CDN.
- Migration plan: Pin Tone exactly (`15.1.22`) in `package.json` and check the CDN URL matches.

**Playwright pinned at 1.64.1 (dev only):**
- Risk: The headless WebGL flags (`--use-angle=swiftshader`) depend on the Chromium build. A browser update can change them.
- Impact: Screenshot and smoke tests may time out.
- Migration plan: Record the Chromium version with the test results when the flags are changed.

## Missing Critical Features

**No accessibility audit by hand yet:**
- Problem: Checklist step 5 ("Accessibility checklist by hand") is open. Keyboard and reduced-motion paths are covered by the smoke test, but screen-reader behaviour in the 3D hall (door words are DOM, rooms are WebGL) has not been checked.
- Blocks: Calling the build ready for testers. CLAUDE.md requires working with no sound, by keyboard and with reduced motion.

**Text size below the plan's minimum in places:**
- Problem: The Kept panel text is 14 px and buttons are 14 px, and tooltips are small (`docs/revision/context-notes.md`, Nov 17 step 5). The plan's minimum is 18 px for reading text.
- Blocks: Meeting the accessibility checklist as written.

**No release path yet:**
- Problem: GitHub Pages is not set up (needs a repository name from B and a push). The `npm run serve` path is the only way to open the game, since `src/boot.js` needs http.
- Blocks: Testers' plain public link (D6 and hosting in CLAUDE.md).

## Test Coverage Gaps

**Real-device and low-end performance:**
- What's not tested: Frame time on older hardware; quality-tier drops in practice; first-visit load time with the 3.2 MB REM assets on a slow connection.
- Files: `src/post.js`, `src/assets.js`, `src/rooms/rem.js`
- Risk: Testers on older laptops see a low-quality or slow experience and the study data is skewed.
- Priority: High

**No-sound and reduced-motion paths:**
- What's not tested: The whole intro and each room with sound blocked (Tone fails to load) and with `prefers-reduced-motion` set in the browser. The smoke test aborts the Tone route late (line ~509) but does not walk the game in that state.
- Files: `src/sound.js`, `src/hook.js`, `src/cutscene.js`, `tools/smoke.mjs`
- Risk: A missing sound file blocks a step, or motion plays through reduced-motion settings.
- Priority: High

**Save migration and corrupt data:**
- What's not tested: A corrupt `wonderkeep:v2` or `v1` value (the migration path noted in Known Bugs) and a palace code moved between devices.
- Files: `src/store.js`, `src/codes.js`
- Risk: Lost palaces for testers who return after a browser update.
- Priority: Medium

**Content quotes:**
- What's not tested: Whether each `quote` matches its cited page. Only one quote was spot-checked (Project Ozma).
- Files: `content/dream.json`, `content/questions/*.json`, `content/glimpses.json`
- Risk: A claim on screen cites a page that does not say it, which breaks the core rule of the project.
- Priority: High

---

*Concerns audit: 2026-11-22*
