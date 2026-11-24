# The storybook place screen

B approved the storybook mock (`prototype/storybook.html`, Jouvet's cats) on 2026-11-24. This turns it into the real place screen. Presentation is Dec 2, so the order below is also the cut order from the bottom.

## What changes

A place stops being a 3D room under web-app panels. It becomes one of B's paintings, lit by your lantern, with a guide beside you and a book in your hands.

- **The painting** fills the screen and drifts as you look. The room is dark; the lamp in the painting and your lantern light it. Motes drift in the light.
- **Things to find** are glints the lantern catches. Each one reacts (something moves, glows or gets drawn in ink) and writes one line of the place's card onto a slip that flies into the journal.
- **The Rabbit** reacts and wonders out loud. It never states a fact the card doesn't; facts stay in the lines.
- **Door words** glow into the painting once the line that holds them is found. Hovering shows the question; clicking falls down the hole to that place.
- **The keeper's journal** (corner, J) replaces the page, the card, the Kept list and the buttons. It holds the lines found so far, the idea once the page is full, every way on (each thread with its question, and "every tunnel from here" for the fork), the sources, and a wax seal to keep the page.
- Gone from a place: the action buttons, the status bar (kept for screen readers only), the Kept list, the hotspot dots, the card panel.

## What stays for now

- The hall, the intro, the recall walk and test mode are unchanged.
- The fork stays 3D until B paints the burrow junction (prompt below); it gets the warmer storybook palette in the meantime.
- The four built rooms (REM, replay, loci, lucid) keep their 3D scene, with the new journal and Rabbit, until B paints them. Their "try" interactions stay 3D for now.
- The other 13 questions use the stand-in frame drawn in code until their paintings exist; they get the journal and Rabbit with the card's sentences as finds placed on the stand-in.

## Content: `content/story.json`

One entry per place that has a painting. Positions are fractions of the 1920 × 1045 painting.

```json
"cats": {
  "img": "assets/glimpse/glimpse-cats.jpg",
  "light": [0.54, 0.27],
  "arrive": ["Shh. Don't wake it.", "Take the lantern and look around. Something in this lab doesn't add up."],
  "finds": [
    { "id": "dials", "at": [0.73, 0.37], "tip": "Whose experiment is this?", "line": "In the 1960s the French neuroscientist Michel Jouvet damaged a small region of the brainstem in cats, the dorsal pons.", "say": "One small spot in the brainstem, damaged on purpose.", "react": { "kind": "glow", "at": [[0.69, 0.235], [0.723, 0.25]] } }
  ],
  "doors": [{ "to": "paralysis", "term": "stayed still", "at": [0.12, 0.23] }],
  "full": "That's the page full. Keep it, or follow a word that glows."
}
```

- Every `line` must be a sentence (or a run of words) from the place's checked card, so the checker can prove it. The checker fails on a line that isn't in the card.
- `react.kind` is `glow` (warm light at points), `wiggle` (a region of the painting stirs: `box: [x, y, w, h]`) or `ink` (a path drawn on the painting in red ink, with an optional label).
- The idea shown when the page is full is the place's first key point.

## Build order

1. `src/story.js`: the painting, parallax, dark and lantern, motes, glints, reactions, slips, door words. Reads `content/story.json`. Used for every place that has an entry; others keep the 3D room.
2. The Rabbit and the journal as the place's whole interface; the old panels hidden in places. Keep (seal), ways on (threads and the fork), sources, Escape, keyboard.
3. Story entries for the 11 painted places (the 6 glimpses and the 5 painted rooms: paralysis, nightmare, surreal, threat, temples). Checker rule for lines.
4. Tests: the smoke test walks a painted place by keyboard, finds everything, keeps, follows a word, digs on to the fork.
5. When B's paintings arrive: REM, replay, loci, lucid, then the burrow junction (fork).
6. Later: the four tries redrawn on their paintings; the other 13 questions' paintings.

## Checklist

- [ ] story.js engine
- [ ] Rabbit and journal; old panels hidden in places
- [ ] story.json for the 11 painted places; checker rule
- [ ] Smoke test for a storybook place
- [ ] B: paintings for REM, replay, loci, lucid, the burrow junction
- [ ] Story entries for those five once painted

## Painting prompts for B

Generate in the same chat as the glimpse frames, and attach `assets/glimpse/glimpse-cats.jpg` as the style reference each time. Ask for 16:9 at 1920 × 1045 or larger. Each scene needs two or three clear objects to find, with the light falling on them; leave the bottom-left corner quiet, because the Rabbit stands there.

Style block (paste after each prompt):

```text
In the same style as the attached image: hand-drawn ink outlines with soft gouache colour, visible brush texture, a quiet night palette of indigo and violet with one warm amber lamp. Cinematic wide 16:9, seen at eye level. Keep the bottom-left corner dark and simple. No text, no letters, no numbers, no watermark, no border.
```

1. `glimpse-rem.jpg`, REM sleep: *A small sleep lab at 4 a.m. A person asleep on a narrow bed, face turned toward us, eyes closed, wires running from small electrodes on their scalp to a recording machine on a cart. A chart recorder's paper trace curls onto the floor. A round wall clock reads about ten past four. A desk lamp gives the one warm light; cold blue moonlight comes through a window.* STYLE
2. `glimpse-replay.jpg`, the sleeping rat: *A rat maze of low wooden walls on a lab table, seen from slightly above. At one end a small cheese; near it a white lab rat curled asleep in a corner of the maze. A thin wire runs up from the rat's head to a recording rig. Beside the table, an oscilloscope glows with a row of spikes. One warm lamp over the maze.* STYLE
3. `glimpse-loci.jpg`, the memory palace: *A Roman atrium at dusk: a shallow pool open to the sky in the middle, columns, a household shrine in a niche, a bench, a doorway leading on. Along a path through the room, a few ordinary objects have been left at distinct spots (a sandal on the bench, a lamp on the pool's rim, a scroll in the shrine). One warm oil lamp.* STYLE
4. `glimpse-lucid.jpg`, lucid dreaming: *A sleeper's bedroom that opens, past the end of the bed, into a dreamscape above the clouds: the far wall dissolves into sky and moonlit cloud tops, and a door stands alone on a cloud. On the bedside table, a lab laptop shows a line of eye movements. One warm reading lamp; the rest moonlight.* STYLE
5. `fork-burrow.jpg`, the burrow junction: *Inside a rabbit burrow, a round earthen chamber with roots hanging from the ceiling and a small lantern on the floor. Five tunnel mouths open in the far wall, side by side in a gentle arc, each dark inside with a faint glow deep down. Dust in the lantern light.* STYLE
