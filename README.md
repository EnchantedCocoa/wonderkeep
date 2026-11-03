# Wonderkeep starter

Everything needed to continue building Wonderkeep in Claude Code.

| Path | What it is |
|---|---|
| `CLAUDE.md` | The instruction file Claude Code reads at the start of every session: rules, what exists, the target design, current choices, build order |
| `docs/plan.md` | The full build plan, exported from the claude.ai doc, with its diagrams in `docs/img/` |
| `prototype/rabbit-hole-palace.html` | The working prototype (10 worlds, palace, recall walk) |
| `content/questions.json` | The 14-question bank and the dream question's 15 worlds |
| `tools/smoke.mjs` | Headless test: loads the game, fails on errors, visits every world (passes on the prototype) |
| `reference/` | Screenshots of the built worlds and the palace |

## Start

1. Unzip this folder somewhere you'll keep it, for example `Documents/wonderkeep`.
2. Open the folder in Claude Code: in the desktop app, choose the folder; in a terminal, `cd` into it and run `claude`.
3. Paste this as your first message:

> Read CLAUDE.md, then the "How it's built" and "Navigation" sections of docs/plan.md. Session 1: initialize git and commit everything as it is. Run `npm install` and `npm test` to confirm the prototype passes. Then split prototype/rabbit-hole-palace.html into index.html, src/ ES modules and content/ files without changing behavior; keep window.__palace working so `npm test` passes against index.html. Then write content/dream.json: for each built dream world, an idea card (80–140 words, 2–4 linked words), 3–5 typed threads (deeper, sideways, leap) with teasers, 3 props and sources, marking anything unverified as "checked": false. Finally write docs/formats.md (saved progress v2 and v1 migration, palace code, results code, event log) and docs/done.md (pass/fail checks per feature). Commit, then show me a summary and anything you need me to decide.

4. When you want a public link for testers, tell Claude Code: "Put this on GitHub as a new repo and turn on GitHub Pages." It will ask you to sign in to GitHub the first time.

To change a decision (hook, guide, sound, palace, questions, test data, scope), edit "Current choices" in `CLAUDE.md` so every later session follows it.
