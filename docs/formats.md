# Data formats

These are the formats the game uses (`src/store.js`, `src/codes.js`, `src/log.js`, `src/test.js`). Everything stays on the device unless the tester copies a code out by hand.

## Saved progress, v3

Key: `wonderkeep:v3` in localStorage. The game reads v3 first. With no v3 it migrates v2, and with no v2 it migrates v1 through v2.

```json
{
  "v": 3,
  "createdAt": "2026-11-20T14:00:00Z",
  "question": "dream",
  "trail": ["root", "rem", "replay"],
  "path": ["root", "rem", "replay"],
  "current": "replay",
  "seen": ["rem", "replay"],
  "kept": [{
    "world": "rem",
    "sentence": "my eyes race while my body is switched off",
    "keptAt": "2026-11-20T15:00:00Z",
    "walks": [{ "at": "...", "cueLevel": 1, "confidence": "think", "points": [true, true, false] }]
  }],
  "hookDone": true,
  "pulled": ["we"],
  "settings": { "muted": false, "volume": 0.8, "captions": false },
  "test": null
}
```

- `kept` is in the order the places were kept. That order is the hall's doorway order and the recall walk's order.
- `sentence` is at most 25 words when typed in v3.
- `cueLevel` is 0 for none, 1 the place's sound, 2 a glimpse of its doorway, 3 the kept sentence. `confidence` is `guessing`, `think` or `sure`.
- `points` has one entry per key point of that place (a glimpse, which has none, has one point: its summary). Each is whether the tester ticked it.
- Gold: on at least two different days after the day it was kept, a walk has every point `true`. Due: not gold, kept before today, and not walked today.
- `seen` is filled in by step 2b. Migration derives it from `trail`.
- If a v3 save fails validation, the game starts fresh and leaves the bad value under `wonderkeep:v3:bad`, so it can still be recovered.

## Migrating v2

The v2 key is `wonderkeep:v2`: `{ v: 2, trail, path, current, satchel[], placed[], tourDone, hookDone, pulled, settings, test }`. Placed items carry `wing`, `spot`, `pose`, `links` and `walks` with `correct`.

| v2 | v3 |
| --- | --- |
| `placed`, then `satchel` | `kept`, sorted by `keptAt` (ties keep that order) |
| `cue` | `sentence`, copied as written |
| A walk's `correct: true` or `false` | `points`: all `true` or all `false`, one per key point |
| `wing`, `spot`, `pose`, `links`, `prop`, `tourDone` | Dropped |
| `trail` | Copied; `seen` is its unique places other than `root` |
| `path`, `current`, `hookDone`, `pulled`, `settings`, `test` | Copied |

The v2 key is never deleted, so a failed migration loses nothing. An item whose world no longer exists is dropped.

## Migrating v1

The v1 key is `rabbit-hole-palace:v1`: `{ v, trail, current, placed[6], satchel }`, where each item is `{ id, img, cue }`. It becomes a v2 save as before (each placed item goes in the wing for its word, at the next open spot, with pose `on`), and that v2 save then migrates to v3 as above. The v1 key is never deleted.

## Palace code

Moves a palace to another device. Format: `WK3-` + base64url of the v3 save as JSON + `-` + a 4-character checksum (the first 4 base64url characters of its SHA-256).

- `settings` and `test` are left out, since they belong to the device. The code carries `seen` and `kept` with the rest of the save.
- An older `WK2-` code is decoded and then migrated as a v2 save.
- Pasting a code shows what it holds and asks before replacing anything. A wrong checksum or version shows a plain message and changes nothing.
- The code holds the tester's own sentences, so the screen says so. The tester decides where it goes; the game never sends it.

## Event log

Kept on the device in `wonderkeep:v2:log`, only in test mode, as an array capped at 2,000 events. Each is `{ "t": <seconds since test start>, "e": <name>, ...fields }`.

| Event | Fields |
| --- | --- |
| `consent` | `code` |
| `hook_end` | `skipped`, `firstChoiceSec` |
| `word_pull` | `word` |
| `visit` | `world`, `from`, `via` (`object`, `link`, `door`, `map`, `back`, `home`), `threadType`, `depth` |
| `map_open`, `mute`, `surface` | None |
| `predict` | `world`, `choice` (option index), `correct` |
| `interact` | `world`, `sec`, `shown` (whether Show me was used) |
| `keep` | `world`, `words` (the sentence's word count) |
| `recall_item` | `world`, `cueLevel`, `confidence`, `points` (how many), `recalled` (how many ticked) |
| `rating` | `q` (1 to 4), `value` |

The log records counts rather than typed text, so kept sentences, recall answers, the connect answers and dream text stay out of it.

## Results code

The last test screen shows this for pasting into B's form. Format: `WR2-` + base64url of the JSON below + `-` + the same checksum.

```json
{
  "v": 2, "code": "T07", "session": 1, "startedAt": "2026-11-20T14:00:00Z",
  "hook": { "skipped": false, "firstChoiceSec": 31 },
  "explore": { "places": 7, "words": ["Why", "we"], "threads": { "deeper": 2, "sideways": 1, "leap": 3 }, "maxDepth": 4, "mapOpens": 2, "backs": 1, "surfaced": 1 },
  "predict": { "asked": 3, "correct": 1 },
  "interact": { "done": 3, "shown": 0, "sec": [41, 38, 55] },
  "keep": { "kept": 4, "words": [9, 12, 7, 15] },
  "recall": { "items": 4, "points": 11, "recalled": 8, "cueLevels": [0, 1, 0, 2], "confidence": ["sure", "think", "sure", "guessing"] },
  "ratings": [4, 3, 4, 5],
  "muted": false
}
```

- `session` is 1 for the test, 2 for the 1–2 day walk and 3 for the week-later walk. Later sessions fill in only `recall` and `ratings`.
- It holds no names and no typed text. The two typed questions and the two-sentence description go directly into the form, in the tester's own words.
- The page says this before showing the code, and shows the decoded values next to it, so testers can see what they're sharing.
