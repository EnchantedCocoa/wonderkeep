---
last_mapped_commit: 1015063cd4fa98d688a5de4d4753022dfe089c95
last_mapped_at: 2026-11-22
---
# Testing Patterns

**Analysis Date:** 2026-11-22

## Test Framework

**Runner:**
- No unit-test runner (no Jest, Vitest, or Mocha). Tests are plain Node `.mjs` scripts that exit with a code.
- End-to-end runner: Playwright, pinned in `package.json` as `"playwright": "1.64.1"` (devDependency).
- Content check: `tools/check-content.mjs`, plain Node, no dependencies.
- Config: none. There is no `playwright.config.*`. Browser options are passed inline in `tools/smoke.mjs`.

**Assertion Library:**
- None. A local helper `must(ok, message)` throws `new Error('<area>: ' + message)` on failure. Each test function defines its own `must`, prefixed with the area name (for example `'rooms: '`, `'test mode: '`).
- Page-level checks use Playwright `p.isVisible`, `p.isHidden`, `p.isDisabled`, `p.textContent`, and regex matches on visible text.

**Run Commands:**
```bash
npm install                     # install playwright, three@0.128.0, tone (node_modules is gitignored)
npm test                        # node tools/check-content.mjs && node tools/smoke.mjs
node tools/check-content.mjs    # content rules only, no browser
node tools/smoke.mjs            # full browser run; PAGE=prototype/rabbit-hole-palace.html to test the prototype
npm run serve                   # http-server on port 8000 for manual checks (no-cache)
```
- No watch mode is configured.
- No coverage command exists. No coverage tool is installed.
- Browser setup: Playwright needs Chromium installed (`npx playwright install chromium`); this is not scripted in `package.json`.

**Headless WebGL flags (required):**
```js
chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
```
- Use `deviceScaleFactor: 1` and a 1280x720 viewport (`tools/smoke.mjs`). Pixel ratio above 1 makes screenshots time out under SwiftShader, per `CLAUDE.md`.

## Test File Organization

**Location:**
- All tests live in `tools/`, separate from the source. There are no co-located `*.test.js` files in `src/`.
- `tools/smoke.mjs`: the browser suite (about 500 lines).
- `tools/check-content.mjs`: the content validator.
- `tools/legacy/` (`flow2.js`, `worlds_shot.js`, `mk_test.py`): old headless scripts that use `file://` pages and a local three. Per `CLAUDE.md`, port them to `tools/smoke.mjs`; do not run them as they are.

**Naming:**
- One file per kind of check, named for what it covers. No `*.spec.*` or `*.test.*` naming.

**Structure:**
```
tools/
├── smoke.mjs            # browser suite: rooms, flow, testMode, hookFlow, holeFlow,
│                        #   acrossFlow, questions, sound, nav, journey
├── check-content.mjs    # content/*.json rules (no browser)
└── legacy/              # old scripts, reference only
```

## Test Structure

**Suite Organization:**
The smoke file is a sequence of `async function`s, each taking the Playwright page `p`, run in order from a try block at the bottom:
```js
// tools/smoke.mjs (bottom of file)
try {
  // ... each suite awaited in order (rooms, flow, testMode, ... acrossFlow, questions)
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
} catch (e) { failed = true; console.error('FAIL:', e.message); }
if (errors.length) { failed = true; console.error('Page errors:\n' + errors.join('\n')); }
await browser.close(); server.close();
console.log(failed ? 'SMOKE TEST FAILED' : `SMOKE TEST PASSED (${worlds.length} worlds, ${page})`);
process.exit(failed ? 1 : 0);
```

Each suite follows the same shape:
```js
async function rooms(p) {
  const must = (ok, m) => { if (!ok) throw new Error('rooms: ' + m); };
  const R = () => p.evaluate(() => window.__palace.room());
  await p.evaluate(() => window.__palace.resetTo(window.__palace.EMPTY));
  await p.evaluate(() => window.__palace.visit('rem'));
  await p.waitForFunction(() => window.__palace.idle() && window.__palace.room() && window.__palace.room().stage === 'predict', null, { timeout: 15000 });
  must(await p.isHidden('#worldcard') && await p.isDisabled('#btnKeep'), 'the card or Keep comes before the prediction');
  // ...
  console.log('rooms ok: predict, see, read, leave; ...');
}
```

**Patterns:**
- Setup: reset saved state through the test hook, then go to a known world. `window.__palace.resetTo(window.__palace.EMPTY)` or `DEMO`.
- Navigation: `window.__palace.visit(id)`, `enter(id, 'door')`, `goTunnel(id, 'object')`, `back()`.
- Waiting: `p.waitForFunction(() => window.__palace.idle(), ...)` before every assertion after a move. Use fixed `waitForTimeout` only for short UI settles (150–300 ms).
- Room skipping: `settle()` waits for idle then calls `window.__palace.finishRoom()` to jump to the leave stage.
- Teardown: `browser.close()` and `server.close()` at the end. There is no per-test teardown; `localStorage.clear()` is called at the start of suites that need a clean save.
- Logging on success: each suite logs one line, for example `console.log('keep ok: three sentences, three doorways in order')`. Keep this pattern so a passing run reads as a checklist.

**Errors surfaced by the page:**
- `p.on('pageerror', ...)` and `p.on('console', ...)` collect uncaught errors into `errors`. Console errors matching `/fonts|ERR_FAILED/` are ignored (blocked web fonts in the test). Any other page error fails the run.

## Test Hook

The game exposes a test hook on `window.__palace` (set in `src/main.js`; the prototype has its own in `prototype/rabbit-hole-palace.html`). Tests use it instead of clicking through the 3D scene. Methods used by the smoke test include:
- Navigation and state: `visit`, `enter`, `goTunnel`, `back`, `resetTo`, `EMPTY`, `DEMO`, `idle`, `room`, `finishRoom`.
- Room interaction: `choose(i)`, `showMe`, `toScreen(vec)` (for dragging a clock hand by mouse), and room-specific controls.
- Recall and keep: `keep(sentence)`, `startRecall`, and the recall panel elements by id (`#recallInput`, `#btnCheck`, `#conf-think`).
- Quality and look: `setQuality`, `setLook`, `post`.
- Clock: tests set `window.__wkClockOffset` (milliseconds) to move time forward for the return-visit walk (`src/store.js` `now()`).
- Test-mode timers: the `#timerText` and `#timerGo` elements.

When adding a test hook method, add it to `window.__palace` in `src/main.js` and keep the name matching the function it wraps.

## Mocking

**Framework:** Playwright request routing (`p.route`). No mocking library.

**Patterns used in `tools/smoke.mjs`:**
```js
// serve three r128 and Tone from node_modules so tests run offline
if (fs.existsSync(localThree)) await p.route('**/three.js/r128/three.min.js', r => r.fulfill({ path: localThree, contentType: 'text/javascript' }));
if (fs.existsSync(localTone)) await p.route('**/npm/tone@15.1.22/build/Tone.js', r => r.fulfill({ path: localTone, contentType: 'text/javascript' }));
// block web fonts
await p.route('**/fonts.googleapis.com/**', r => r.abort());
await p.route('**/fonts.gstatic.com/**', r => r.abort());
```

**What to Mock:**
- CDN libraries (three r128, Tone 15.1.22) with the local `node_modules` copies, so tests pass offline and the versions match `CLAUDE.md`.
- Web fonts, aborted, so the run does not depend on the network.

**What NOT to Mock:**
- The game's own modules, the scene, or localStorage. The smoke test runs the real code in a real browser. Save and migration behavior is tested with real `localStorage` values set through `p.evaluate` (see the codes and migration checks, which set v1 and v2 saves and read back v3).
- WebGL. It is real (SwiftShader), not stubbed.

## Fixtures and Factories

**Test Data:**
- Built-in saves: `DEMO` and `EMPTY` exported from `src/store.js` (`demo()` builds a three-place trail for the dream question). Use them through `window.__palace.resetTo(...)`.
- Secret strings: tests type a unique marker such as `const SECRET = 'zebracorn';` so they can check that typed text is stored and that it is not written to the test log (`src/log.js` never records typed text).
- Content fixtures are the real JSON files, not copies. `tools/smoke.mjs` reads `content/questions.json` to find the built worlds (`status === 'built'`).

**Location:**
- No fixtures directory. Test data is inline in the test or comes from `content/`.

## Coverage

**Requirements:** None enforced. No coverage threshold and no coverage tool.

**View Coverage:** Not available. If coverage is needed later, Playwright's `page.coverage` is the simplest starting point, but it is not configured.

**Practical coverage rule (from `CLAUDE.md`):** extend `tools/smoke.mjs` with each feature, and check reachability with `tools/check-content.mjs` (no dead-end threads).

## Content Tests (`tools/check-content.mjs`)

Runs without a browser and fails the process (`process.exit(1)`) on any rule break. It checks:
- Each built world exists in `content/dream.json`.
- Card length is 80 to 140 words; linked terms appear in the card; 2 to 4 linked words per card.
- Each world has 3 to 5 threads, at least 2 pointing to built worlds, and thread types match the door rule (`deeper`/`sideways` on the same door word, `leap` on a different word).
- Teasers are questions under 12 words ending in `?`.
- Exactly 3 props per world; `checked` on each world matches its claims.
- Every claim has a `source` URL, `checked`, `quote` (30 words or fewer), and `checkedOn`.
- Wikipedia is rejected as a source.
- Per-question files in `content/questions/<id>.json`: each place has a leap door, claims, and valid door types.

It prints a summary line, for example `content: N worlds and M glimpses, X claims, Y unchecked`. Unchecked claims are reported, not failed, unless they are on a built world (the `checked` agreement check).

## Test Types

**Unit Tests:**
- None. Pure helpers (`words`, `keyFor`, `migrateV2`) are exercised only through the browser suite and the save-migration checks.

**Integration Tests:**
- The smoke suite is the integration layer: one browser session walks rooms, the Keep, recall, test mode, codes, sound, the map, and the journey across worlds.
- Suites by area: `rooms` (stages, hero-room interactions by keyboard and mouse, glimpse, tooltip, quality tiers), `flow` (keep, recall walk, cue ladder, palace codes, migration), `testMode` (consent, tester code, timers, recall after timer), `hookFlow` and `holeFlow` (intro and entry), `acrossFlow`, `questions` (the shelf), `sound`, `nav` (doors, threads, Back and Home), `journey` (full path through the built worlds).

**E2E Tests:**
- The smoke suite is the only E2E layer. It runs against `index.html` by default, or against the prototype when `PAGE=prototype/rabbit-hole-palace.html` is set.

**Manual checks (required by `CLAUDE.md`, not automated):**
- Compare the feature to its section in `docs/plan.md` and the accessibility checklist in the plan (keyboard, no sound, reduced motion).
- Take a screenshot (`SHOT=/path/to.png npm test` saves the final page) and look at it.
- Run on a low-end laptop before release (build order step 8).

## Common Patterns

**Async waiting:**
```js
await p.waitForFunction(() => /Leave it at/.test(document.querySelector('#hintText').textContent), null, { timeout: 8000 });
await p.keyboard.press('Enter');
await p.waitForTimeout(150);
```
Wait for a text or state condition with a timeout. Use `waitForTimeout` only for short settles after input.

**Keyboard and mouse:**
```js
await p.focus('#remClock');
for (let k = 0; k < 24; k++) await p.keyboard.press('ArrowRight');
// drag the clock hand along an arc of screen points from window.__palace.toScreen(...)
await p.mouse.move(arc[0].x, arc[0].y); await p.mouse.down();
for (const pt of arc.slice(1)) await p.mouse.move(pt.x, pt.y, { steps: 2 });
await p.mouse.up();
```
Every hero-room interaction must be testable by keyboard. Test the keyboard path first.

**Error and failure checks:**
```js
// a damaged code must be refused with a plain message
must(pc.same && /missing or changed/.test(pc.err) && pc.old === '3:rem=eyes', 'palace code: ' + JSON.stringify(pc));
```
Assert the exact user-facing message with a regex, since messages are part of the UX (see `CONVENTIONS.md`, Error Handling).

**Regex on spoken text:**
- Many assertions match the exact wording of on-screen text, for example `/^1:00 a\.m\./` for the clock hint. When a text changes in the content or UI, update the matching regex in the same change.

**Time-based behavior:**
- Advance the clock with `window.__wkClockOffset` (milliseconds) for return-visit walks (1–2 days, about a week), instead of waiting in real time.

## Adding a Test

1. Find the suite whose area matches the feature (for example `rooms` for a room, `flow` for the Keep, `nav` for threads).
2. Add `must(...)` lines with a clear message prefixed by the suite name.
3. Use `window.__palace` for setup and navigation; use real clicks or keys for the behavior under test.
4. Add a `console.log('<area> ok: ...')` line on success.
5. If the feature changes content, add or update a rule in `tools/check-content.mjs`.
6. Run `npm test`. Read the first `FAIL:` line; do not guess from the message.

---

*Testing analysis: 2026-11-22*
