# What counts as done

Each feature passes when every check does. `Auto` means `npm test` covers it; `Hand` means a person looks. Tick a box only after seeing it pass. Everything in the accessibility section applies to every feature.

## Restructure (build step 1)

- [x] Auto: `index.html` loads with no page errors and visits all 10 worlds
- [x] Auto: dig, follow a portal, keep, climb, place, recall and reload work by real clicks, with the same log as the prototype
- [x] Hand: screenshots of all 10 worlds compared with the prototype's
- [ ] Hand: opens from the public GitHub Pages link in a private window, with fonts and no login
- [x] Auto: no build step, Three.js still r128

## Dream content

- [x] Auto: every built world has a card of 80–140 words, 2–4 links found in the card's text, 3–5 threads, 3 props and sources
- [x] Auto: deeper and sideways stay under one word, leap crosses words, teasers are questions under 12 words
- [ ] Auto: every claim has `checked: true` before the card ships
- [ ] Hand: B reads each card aloud

## Navigation

- [x] Auto: the game reads `content/dream.json`, and no world text remains in code
- [x] Auto: every world is reachable from the question, and every thread leads to a live world, with unbuilt targets hidden
- [x] Auto: a door shows its question on hover and on keyboard focus; "do", "is", "the" and "?" are never doors
- [x] Auto: Back, Home, breadcrumb and depth meter stay correct along a scripted path
- [ ] Hand: thread types show an icon and a word

## The Keep

- [x] Auto: keep, tour, place, pose and link work end to end, and cues stop at 12 words
- [x] Auto: a v1 save migrates to v2 as `docs/formats.md` says and leaves the v1 key alone
- [x] Auto: a palace code round-trips, and a damaged one changes nothing
- [ ] Hand: each wing and spot is distinct in a screenshot; keeping an idea takes about a minute

## Recall walk

- [x] Auto: nothing is revealed before an answer or a pass; confidence comes before the reveal
- [x] Auto: the cue ladder runs motif, silhouette, place card, and the level is recorded
- [x] Auto: lenient scoring can be overruled; missed ideas return in the next walk
- [x] Auto: with a faked clock, due ideas flicker, and gold needs recall on two later days

## Test mode

- [x] Auto: consent comes first, and timers run with no helper
- [x] Auto: a scripted session yields a results code that decodes to the right values
- [x] Auto: the code and log contain none of the typed text used in the script
- [ ] Hand: B pastes a code into the real form; a tester runs it alone in about 19 minutes

## Sound

- [ ] Auto: nothing plays before the Enter click, and everything works if Tone.js fails to load
- [ ] Auto: at most 8 voices and one reverb; the melody drops and ambience falls about 10 dB while a card is open
- [ ] Hand: each world's motif returns in the palace and the recall walk; mute, volume and captions work

## Hook

- [ ] Auto: skippable from 0:05, and first choice is logged
- [ ] Hand: first choice at about 80 seconds; silent until the first cloth lifts

## New worlds and map

- [ ] Auto: overnight therapy and Jouvet's cats pass the content, visit and flow checks
- [ ] Auto: the map draws question, word, world; seen, reachable and path states are correct
- [ ] Hand: each new world is unlike the others in a screenshot

## Accessibility and release

- [ ] Every action works by keyboard: Tab, Enter, M, Esc, H
- [ ] A text view lists each world's description, card and doors for a screen reader
- [ ] Reduced motion swaps the fall and camera moves for fades
- [ ] Works with no sound; meaningful sounds have captions
- [ ] Body text is at least 18 px, contrast meets WCAG AA
- [ ] Holds 30 fps on an older laptop, lowering quality on its own when it can't
- [ ] Works with mouse, trackpad and touch in current Chrome, Safari, Firefox and Edge
- [ ] Needs no headset, account or install
