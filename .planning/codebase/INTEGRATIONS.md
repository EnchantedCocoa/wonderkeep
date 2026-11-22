---
last_mapped_commit: 1015063cd4fa98d688a5de4d4753022dfe089c95
last_mapped_at: 2026-11-22
---
# External Integrations

**Analysis Date:** 2026-11-22

Wonderkeep has no server, no database, no user accounts and no backend API. Everything runs in the browser. The external pieces are CDN-hosted libraries and fonts, and browser storage.

## APIs & External Services

**Content delivery (script and asset loading at run time):**
- cdnjs - Three.js r128 core (`window.THREE`)
  - Load point: `index.html` line 168
  - Version pinned in the URL (`/three.js/r128/three.min.js`); CLAUDE.md says keep r128
  - Test override: `tools/smoke.mjs` line 27 serves `node_modules/three/build/three.min.js` for this URL
- jsDelivr - Three.js examples and loaders, and Tone.js
  - `src/post.js` line 4: `https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/` (bloom, depth-of-field, shader passes)
  - `src/assets.js` line 2: `.../three@0.128.0/examples/js/loaders/GLTFLoader.js` (CC0 glTF models)
  - `src/sound.js` line 7: `https://cdn.jsdelivr.net/npm/tone@15.1.22/build/Tone.js` (loaded on the first Enter click, never before)
  - Test override: `tools/smoke.mjs` lines 28-30 route these URLs to local `node_modules`
- Google Fonts - `index.html` lines 9-11 (`fonts.googleapis.com` css2 request; `fonts.gstatic.com` preconnect)
  - Families: IM Fell English, Atkinson Hyperlegible
  - Test override: `tools/smoke.mjs` line 31 aborts these requests

**Failure behavior:**
- Three.js missing: `src/boot.js` shows "The 3D library did not load. Check your connection and reload."
- Tone.js missing: the game runs silent and the sound button reads "Sound unavailable" (tested in `tools/smoke.mjs` around lines 509-513)
- GLTFLoader missing: `src/assets.js` rejects with "GLTFLoader did not load"; placeholder shapes stay in place
- Fonts missing: the browser falls back to system fonts from the `--font-display` and `--font-ui` stacks in `src/style.css`

**Data and text APIs:** None. No `fetch()` to any third-party host. The only `fetch` is local content loading in `src/content.js` line 3 (`new URL('../content/' + f, import.meta.url)`).

**Test-mode results form:** The results code (`WR2-...`, built in `src/codes.js` and described in `docs/formats.md` line 88) is copied by the tester and pasted into a form owned by B. No form URL or endpoint is in the repo, and the app sends nothing. The form is outside this codebase.

## Data Storage

**Databases:**
- None. No database client, ORM or connection string in the repo.

**Browser storage (the only persistence):**
- `localStorage`
  - Saved progress: key `wonderkeep:v3`, read and written in `src/store.js` (`save()` at line 93). Migrates `wonderkeep:v2` and v1 keys on load (`src/store.js` lines 79-89). Corrupt saves are kept under `wonderkeep:v3:bad` (`src/store.js` line 83).
  - Selected question: `localStorage` key set in `src/hook.js` line 79 and read in `src/content.js` line 15 (fallback when `?q=` is absent)
  - Test-mode event log: key in `src/log.js` (read at line 5, written at line 10, capped by `CAP`)
- `sessionStorage`
  - Skip-intro flag and arrival place, set in `src/hook.js` line 79 and read and cleared in `src/main.js` lines 39-42
- All storage calls are wrapped in `try/catch`; when storage is unavailable the game keeps running in memory.
- Palace codes (`WK3-...`) are the way to move progress between devices. They are built in `src/codes.js` (base64url + SHA-256 checksum), with no server involved.

**File Storage:**
- Local filesystem only, as static files in `assets/` (`assets/intro/`, `assets/glimpse/`, `assets/rooms/`, `assets/CREDITS.md`). No upload, no cloud storage.

**Caching:**
- None at the application level. The browser HTTP cache handles CDN files.

## Authentication & Identity

**Auth Provider:**
- None. There are no accounts, logins, tokens or cookies.
- Tester identity in test mode is a self-entered tester code (CLAUDE.md, "Data"). It is stored only in the results code.

## Monitoring & Observability

**Error Tracking:**
- None. No Sentry, analytics or tag-manager code. `grep` for `gtag`, `plausible`, `sentry` and `analytics` found nothing in `src/`, `index.html` or `tools/`.

**Logs:**
- In-game event log for test mode, `src/log.js`, stored in `localStorage` (not sent anywhere). Visible through the test-mode screens in `src/test.js`.
- Browser console only otherwise.

## CI/CD & Deployment

**Hosting:**
- GitHub Pages, from this repo (CLAUDE.md, "Hosting"; README step 4). No deploy config files in the repo.

**CI Pipeline:**
- None. No `.github/workflows/`, no other CI config. Tests (`npm test`) are run by hand.

## Environment Configuration

**Required env vars:**
- None.

**Secrets location:**
- No secrets are used. No `.env` file is present. CLAUDE.md hard rule: no paid service, API key or connector without B's approval first. Current state: none in use.

## Webhooks & Callbacks

**Incoming:**
- None.

**Outgoing:**
- None. The app makes no requests to third-party endpoints beyond the CDN and font loads listed above.

## Tooling Connections (dev only, not shipped)

- Playwright (`playwright` 1.64.1) drives a local Chromium against a local http server that `tools/smoke.mjs` starts on a random port. It does not contact external services.
- `tools/check-content.mjs` checks `content/dream.json` against `content/questions.json` locally.

---

*Integration audit: 2026-11-22*
