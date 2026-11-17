# Data formats

These are the formats the game uses (`src/store.js`, `src/codes.js`, `src/log.js`, `src/test.js`). Spots are numbered 0 to 3 within each wing. Everything stays on the device unless the tester copies a code out by hand.

## Saved progress, v2

Key: `wonderkeep:v2` in localStorage. The game reads v2 first, then migrates v1 if there is no v2.

```json
{
  "v": 2,
  "createdAt": "2026-11-04T14:00:00Z",
  "question": "dream",
  "trail": ["root", "rem"],
  "current": "rem",
  "satchel": [{ "world": "rem", "prop": "eeg-strip", "cue": "a spiral behind closed eyes", "keptAt": "..." }],
  "placed": [{
    "world": "paralysis", "prop": "stone", "cue": "a stone on my chest",
    "wing": "we", "spot": 2, "pose": "on",
    "links": [{ "to": "rem", "verb": "happens during" }],
    "keptAt": "...", "walks": [{ "at": "...", "cueLevel": 0, "confidence": "sure", "correct": true }]
  }],
  "tourDone": false,
  "settings": { "muted": false, "volume": 0.8, "captions": false },
  "test": null
}
```

- `pose` is `on`, `in` or `hanging`. `cueLevel` is 0 for none, 1 motif, 2 silhouette, 3 place card. `confidence` is `guessing`, `think` or `sure`.
- `cue` is at most 12 words when typed in v2.
- An idea turns gold once `walks` holds a correct recall on two later days.
- If a save fails validation, the game starts fresh and leaves the bad value in place under `wonderkeep:v2:bad`, so it can still be recovered.

## Migrating v1

The v1 key is `rabbit-hole-palace:v1`: `{ v, trail, current, placed[6], satchel }`, where each item is `{ id, img, cue }`.

| v1 | v2 |
| --- | --- |
| `trail`, `current` | Copied |
| Satchel and placed `id` | `world` |
| `img` | `prop`: the world's prop with that emoji, otherwise its first prop |
| `cue` | Copied as written, even if over 12 words |
| `placed[i]` | Goes in the wing for that world's word, at the next open spot, in pedestal order, with pose `on` and no links or walks |

The v1 key is never deleted, so the prototype keeps working and a failed migration loses nothing. The migration runs once, because a v2 save then exists. An item whose world no longer exists is dropped and counted in the console.

## Palace code

Moves a palace to another device. Format: `WK2-` + base64url of the v2 save as JSON + `-` + a 4-character checksum (the first 4 base64url characters of its SHA-256).

- `settings` and `test` are left out, since they belong to the device.
- Pasting a code shows what it holds and asks before replacing anything. A wrong checksum or version shows a plain message and changes nothing.
- The code holds the tester's own cues, so the screen says so. The tester decides where it goes; the game never sends it.

## Event log

Kept on the device in `wonderkeep:v2:log`, only in test mode, as an array capped at 2,000 events. Each is `{ "t": <seconds since test start>, "e": <name>, ...fields }`.

| Event | Fields |
| --- | --- |
| `consent` | `code` |
| `hook_end` | `skipped`, `firstChoiceSec` |
| `word_pull` | `word` |
| `visit` | `world`, `from`, `via` (`object`, `link`, `door`, `map`, `back`, `home`), `threadType`, `depth` |
| `map_open`, `mute` | None |
| `predict` | `world`, `choice` (option index), `correct` |
| `interact` | `world`, `sec`, `shown` (whether Show me was used) |
| `keep` | `world`, `prop`, `cueWords` |
| `tour_end` | `sec`, `skipped` |
| `place`, `pose`, `link` | `world`, `sec`, plus `verb` for `link` |
| `recall_item` | `world`, `cueLevel`, `confidence`, `autoCorrect`, `finalCorrect` |
| `links_redrawn` | `made`, `correct` |
| `rating` | `q` (1 to 4), `value` |

The log records word counts rather than typed text, so cues, recall answers and dream text stay out of it.

## Results code

The last test screen shows this for pasting into B's form. Format: `WR1-` + base64url of the JSON below + `-` + the same checksum.

```json
{
  "v": 1, "code": "T07", "session": 1, "startedAt": "2026-11-04T14:00:00Z",
  "hook": { "skipped": false, "firstChoiceSec": 74 },
  "explore": { "worlds": 6, "words": ["why", "we"], "threads": { "deeper": 3, "sideways": 1, "leap": 2 }, "maxDepth": 4, "mapOpens": 2, "backs": 1, "keeps": 4 },
  "keep": { "tourSec": 58, "placeSec": [9, 12, 8, 10], "poseSec": [7, 9, 6, 8], "linkSec": [15, 11, 13], "links": 3 },
  "recall": { "items": 4, "correct": 3, "cueLevels": [0, 1, 0, 3], "confidence": ["sure", "think", "sure", "guessing"], "linksRedrawn": 2 },
  "ratings": [4, 3, 4, 5],
  "muted": false
}
```

- `session` is 1 for the test, 2 for the 1–2 day walk and 3 for the week-later walk. Later sessions fill in only `recall` and `ratings`.
- It holds no names and no typed text. The two typed questions and the two-sentence description go directly into the form, in the tester's own words.
- The page says this before showing the code, and shows the decoded values next to it, so testers can see what they're sharing.
