# Spec: every question on the shelf

B asked for all 14 questions now, with no waves. Each question other than dreams gets three places per door word, its own hall, and stand-in pictures until painted frames exist.

## One file per question: `content/questions/<id>.json`

`<id>` is the question's id in `content/questions.json` (forget, sky, alone, dinosaurs, pyramids, seven-days, writing, languages, roman, mona-lisa, laugh, music, birds). The door words are the `doors[].word` values there, spelled exactly the same.

```json
{
  "_note": "Places for <question>, written and fact-checked on 2026-11-17.",
  "id": "forget",
  "island": { "text": "40 to 60 words shown in the hall when you arrive.", "place": "The Keep" },
  "places": [
    {
      "id": "forget-ebbinghaus",
      "word": "Why",
      "title": "The forgetting curve",
      "place": "Berlin, 1880s",
      "tease": "How fast does a new memory fade?",
      "card": "40 to 60 words.",
      "keyPoints": ["One or two lines a player could recall, 20 words or fewer each."],
      "doors": [{ "to": "forget-<other>", "type": "sideways" }, { "to": "forget-<other>", "type": "leap" }],
      "claims": [
        { "text": "The claim in your words.", "source": "https://...", "checked": true, "quote": "Words copied exactly from the source, 30 words or fewer.", "checkedOn": "2026-11-17" }
      ]
    }
  ]
}
```

## Rules (`tools/check-content.mjs` enforces them)

- Exactly three places per door word, so a question with three door words has nine places, and `seven-days` has twelve.
- Every place has at least one door coming in from another place in the same file.
- `id` starts with the question id and a hyphen, is lower case, and is unique.
- `title` is two to five words. `place` is a real place and time you could stand in, under eight words.
- `tease` is a question of fewer than 12 words ending in `?`.
- `card` is 40 to 60 words, plain English for a curious 12-year-old, with no claim that is not in `claims`.
- `keyPoints` holds one or two lines.
- `doors` holds exactly two doors, to other places in the same file. `deeper` and `sideways` go to a place under the same word, and `leap` goes to a place under a different word. Each place has at least one leap.
- Every claim has a real source URL that you opened, `checked: true`, an exact quote from that page, and `checkedOn`. Use journals, museums, universities, encyclopaedias such as Britannica, and agencies (NASA, NOAA, NIH). Wikipedia is not a source. A claim you cannot check is cut, not kept.
- Where science is still arguing, say so ("one idea is", "no one is sure").
- The `island.text` names no answer. It invites the player to look around, like the dream question's: "No one knows for sure. Scientists still argue over several rival explanations. Look around, and follow whatever catches your eye."

## Engine (built by the main session)

- The active question is `state` of a small key, `wonderkeep:question`, and `?q=<id>` overrides it. `content.js` loads that question's places at start, so the rest of the game sees one question as before. Choosing another question saves and reloads.
- Each question keeps its own progress: `wonderkeep:v3` stays for dreams, so old saves still work, and `wonderkeep:v3:<id>` is used for the others.
- The shelf opens every question. A Change question item in the menu opens it again after the intro.
- Halls: `content/halls.json` gives each question a palette (stone, floor, sky, cloth, candle) and the floor carving shows its question.
- A place shows a stand-in drawn on a canvas (the place, the title and the word, in the hall's colours) until its painting is in `assets/glimpse/glimpse-<id>.jpg` and the place has `"frame": true`.
- Threads between questions: `content/questions.json` lists each question's `threadsInto`. For each of those, exactly one place in the file carries `"across": { "q": "<other question id>", "to": "<a place id there>", "tease": "<that place's tease, copied exactly>" }`. A place carries at most one. The card shows it as a door to another question; taking it opens that question's hall and falls into that place. Pick the pair where the link is real, and name the link in your card if it fits.
