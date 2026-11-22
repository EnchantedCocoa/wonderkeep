---
last_mapped_commit: 1015063cd4fa98d688a5de4d4753022dfe089c95
last_mapped_at: 2026-11-22
---
# Technology Stack

**Analysis Date:** 2026-11-22

## Languages

**Primary:**
- JavaScript (ES modules, browser) - all game code in `src/*.js` and `src/rooms/*.js`, entry at `src/boot.js` (loaded by `index.html` line 169 as `type="module"`)
- HTML5 - `index.html` (game page), `prototype/rabbit-hole-palace.html` (original single-file prototype, kept as reference and fallback)
- CSS - `src/style.css` (linked from `index.html` line 12)

**Secondary:**
- JSON - all game content: `content/dream.json`, `content/questions.json`, `content/questions/<id>.json` (14 question files), `content/glimpses.json`, `content/halls.json`, `content/nodes.json`, `content/sound.json`
- Markdown - project docs in `docs/` (`docs/plan.md`, `docs/style.md`, `docs/formats.md`, `docs/done.md`, `docs/revision/`) and `CLAUDE.md`, `README.md`
- Node.js ESM (`.mjs`) - test and check tooling only: `tools/smoke.mjs`, `tools/check-content.mjs`
- Python - legacy build helpers only: `tools/legacy/mk_test.py` (not part of the runtime or the test run)

## Runtime

**Browser (the runtime that matters):**
- Modern browser with WebGL and ES module support. Rendering uses WebGL through Three.js; WebXR code exists in `src/xr.js`.
- Web Crypto (`crypto.subtle`) is required for palace and result codes in `src/codes.js`. It is available only on https or localhost, and the code shows a plain message otherwise.
- The site must be served over http(s). `src/boot.js` and `fetch()` in `src/content.js` do not work from `file://`. The README and CLAUDE.md say so.

**Node.js (tests and tooling only):**
- Node.js is not pinned: no `.nvmrc`, no `engines` field in `package.json`. Node's built-in `http`, `fs`, `path` and `url` modules are used by `tools/smoke.mjs` and `tools/check-content.mjs`.

**Package Manager:**
- npm
- Lockfile: present (`package-lock.json`, lockfileVersion 3)

## Frameworks

**Core:**
- Three.js r128 (`0.128.0`) - 3D scenes for the worlds, the palace (Keep) and the rooms. Pinned on purpose: CLAUDE.md says to keep r128 unless B approves an upgrade, because the 10 built worlds depend on it.
  - Loaded at runtime from cdnjs: `index.html` line 168 (`https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js`), which sets `window.THREE`
  - Loaded from jsDelivr when needed: `src/post.js` (`three@0.128.0/examples/js/` post-processing shaders and passes), `src/assets.js` (`loaders/GLTFLoader.js`)
  - Also an npm devDependency (`three` 0.128.0), used only by the test server to serve local copies
- No UI framework. The DOM is written by hand in `src/ui.js`, `src/card.js`, `src/map.js` and `src/recall.js`, with markup in `index.html`.

**Audio:**
- Tone.js 15.1.22 - procedural instrumental audio in `src/sound.js`. Loaded at runtime on the first Enter click from `https://cdn.jsdelivr.net/npm/tone@15.1.22/build/Tone.js` (`src/sound.js` line 7). Palettes are in `content/sound.json`.

**Testing:**
- Playwright 1.64.1 (devDependency, `playwright` package) - headless Chromium driver for `tools/smoke.mjs`. Launched with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist` (CLAUDE.md, Testing section).
- No unit test framework. The test suite is one script, `tools/smoke.mjs`, run through `npm test`.

**Build/Dev:**
- No build step. CLAUDE.md hard rule: "Plain HTML, CSS and ES modules, with libraries from a CDN, so the site runs on GitHub Pages as-is."
- `npx http-server` - the `serve` script (`package.json`) fetches http-server through npx at run time. It is not in `devDependencies`.
- No bundler, transpiler, linter or formatter config files found (no `.eslintrc*`, `.prettierrc*`, `vite.config.*`, `webpack.config.*`, `tsconfig.json`).

**Fonts (external, not a framework):**
- Google Fonts: IM Fell English and Atkinson Hyperlegible, loaded in `index.html` lines 9-11. The test server blocks them (`tools/smoke.mjs` line 31).

## Key Dependencies

**Critical (runtime, loaded from CDN, not installed):**
- `three` r128 - whole 3D layer; see Frameworks
- `tone` 15.1.22 - sound engine; game still runs silent if it fails (`src/sound.js`, tested in `tools/smoke.mjs` around line 509)
- Google Fonts - typography (`--font-display`, `--font-ui` in `src/style.css`, `src/env.js` exports `FONT_DISPLAY` and `FONT_UI`)

**Critical (dev, installed via `npm install`):**
- `three` 0.128.0 - local copy used by the smoke test, so the test runs offline (`tools/smoke.mjs` lines 20, 28)
- `tone` ^15.1.22 - local copy used by the smoke test (`tools/smoke.mjs` lines 21, 29)
- `playwright` 1.64.1 - browser automation for tests

**Transitive (installed by `tone`, dev only):**
- `standardized-audio-context`, `automation-events`, `@babel/runtime`, `tslib` (see `package-lock.json`)

**Infrastructure:**
- GitHub Pages - hosting target, from the repo root. No config file for it in the repo (no `.github/` directory, no CNAME).
- No CI workflow files exist (`.github/` is absent).

**Ignored by git (`.gitignore`):**
- `node_modules/`, `.DS_Store`, `*.log`, `test-results/`, `assets/intro-src/`, `assets/glimpse-src/`

## Configuration

**Environment:**
- No environment variables are read. No `process.env` or `import.meta.env` in `src/`. No `.env` file exists in the repo root.
- Runtime configuration comes from URL query parameters and browser storage:
  - `?q=<id>` - selects a question (`src/content.js` line 15)
  - `?drafts` - previews unchecked cards (CLAUDE.md, "What exists")
  - `?test` - opens the test-mode consent screen
  - `?quality=` - post-processing quality tier (`src/post.js`)
  - `?look=film|paint|off` - visual look, default `film` (`src/post.js` line 6)
- Storage keys: `wonderkeep:v3` (saves, migrates v2 and v1 through `src/store.js`), plus a question key and an event-log key used by `src/log.js` and `src/hook.js`. Details in `docs/formats.md`.

**Build:**
- No build configuration. The files served are the files in the repo.
- Tone.js and Three.js are fetched by URL at run time. Their versions are fixed in the URL strings, not in a lockfile for the browser.
- Mixed CDNs: Three.js core comes from cdnjs, while Three.js examples and Tone.js come from jsDelivr. Any change to one needs a check of the other.

**Code notes:**
- `src/codes.js` header comment still says the codes are `WK2`/`WR1`, while `docs/formats.md` and CLAUDE.md say `WK3`/`WR2`. Check the code before relying on either prefix.

## Platform Requirements

**Development:**
- A static file server for http (`npm run serve`, which uses `npx http-server -p 8000 -c-1 .`), or any static server
- `npm install` for the test suite (Playwright and local copies of Three.js and Tone.js)
- Chromium for Playwright (`npx playwright install chromium` is needed on a fresh machine; not documented in the repo)
- Headless WebGL support (SwiftShader fallback is in the test launch flags)

**Production:**
- GitHub Pages, serving the repo as static files. No server-side code, no database, no build output.
- Browser must support WebGL, ES modules, `localStorage`, `sessionStorage` and Web Crypto. The game shows a message and continues in memory when storage is unavailable (`src/store.js`, `src/log.js`).
- Reduced motion, keyboard use and silent play are required by CLAUDE.md. They are not platform constraints but affect the stack choices above.

---

*Stack analysis: 2026-11-22*
