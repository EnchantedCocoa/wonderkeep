# Wonderkeep revision plan

Nov 15, 2026 · @B H

All four problems are real, and they share one cause: the build spread thin across 9 rooms and 5 systems instead of making a few things good. The plan is fewer, deeper rooms, a journey that always moves outward, and a palace that is your own trail. Nothing here is built yet; it starts once you mark the decisions at the end.

## At a glance

| Your concern | What causes it in the current build | Proposed fix |
| --- | --- | --- |
| Looks like a 90s 3D game | Flat-colored primitives, no shadows, no post-processing, emoji as props, text labels floating in 3D | One art direction, proven on a single room first: real lighting and shadows, CC0 models and textures, emoji removed |
| Rooms are too simple | Every room is the same loop: look, read a card, click a glowing thing | One core interaction per room where you do the idea before you read it |
| Journey is strange and loops back | Only 9 worlds, each wired to 2 to 4 of the same 9, behind four layers (hall, hole, island, word) | Threads lead only to places you have not seen; a larger graph made of a few hero rooms plus many light "glimpses"; two layers instead of four |
| Palace walk is confusing and not evidence-based | Twelve spots seen from one point is not a route; emoji on furniture is not imagery; the walk tests where an emoji sits, not what the idea is | Your trail is your palace: the recall walk retraces the places you visited and asks you to explain each idea, with feedback and spaced return visits |

## 1. Visual quality

The rooms look dated because they are built the way 90s games were: boxes and cylinders in flat colors, lit evenly, with no shadows. Emoji stand in for props and text labels float in the scene, which breaks the illusion further. More geometry of the same kind will not fix it. The fix is lighting, materials and real models, applied under one art direction.

| Direction | What changes | Cost | Risk |
| --- | --- | --- | --- |
| A. Lit diorama (recommended) | Soft shadows, one key light per room, image-based lighting, PBR textures, CC0 glTF models in place of primitives, bloom, vignette and depth of field. Emoji replaced by small models or illustrated cutouts. Labels move to HTML tooltips | Free. Three.js stays at r128, which has the loaders and post-processing. Assets from Poly Haven, ambientCG, Quaternius and Kenney, all CC0 | Asset hunting takes time; each room should stay under about 5 MB |
| B. Painted panorama | Each room is a 360° painted backdrop with a few 3D objects in front | Highest look per hour, but the backdrops must be generated, which is a paid service and needs your approval | You cannot walk into a painting; historical rooms need careful prompting and fact-checking |
| C. Paper theatre | Commit to a flat, layered cut-paper style with parallax, so low fidelity reads as a choice | Free; I draw the layers in SVG | Illustration quality depends on me; less presence than A |

I recommend A, borrowing B's trick where a free photographic panorama fits, such as the night forest or the sky above the clouds. The honest target is a polished indie web piece, not a console game.

Before touching all rooms, I would rebuild one room in the new direction and show you. If it does not clear your bar, we change direction after one session instead of nine.

## 2. What you do in each room

Every room today is the same three steps: look around, read a card, click something glowing. The room illustrates the idea but never lets you do it. Each hero room should have one core interaction that is the idea itself, in the same four beats:

1. Predict: the room asks a question you half know, and you commit to a guess.
2. Do: you act out the phenomenon with the mouse or keyboard, for 30 to 60 seconds.
3. See: the room shows what really happens, against your guess.
4. Read: the idea card opens only now, short, as the explanation of what you just did.

| Room | Core interaction | Card checked? |
| --- | --- | --- |
| REM sleep, the sleep lab | Guess where in the night the vivid dreams fall. Then drag the clock through the night: the brain trace changes, the sleeper's eyes dart, and each REM period runs longer toward morning | Yes |
| Memory replay, the rat maze | Steer the rat to the cheese yourself. Lights out: the cells that fired on your run fire again, in your order, while the rat sleeps | Yes |
| Memory palaces, the Roman atrium | A one-minute trial of the method: leave three objects along a route through the atrium, look away, then walk it and name them | Yes |
| Lucid dreaming, above the clouds | The lab is listening. Signal left, right, left with the arrow keys, as lucid dreamers do with their eyes, then answer a simple sum from inside the dream | Yes |
| Sleep paralysis, the bedroom | The clock reads 3:07. Try to move: the keys do nothing, and something seems to be in the room. Then the room explains why | No, 3 claims open |
| The Nightmare, Royal Academy | The gallery is dark. Sweep the lantern over the painting, guess what it shows, then see what its first viewers saw | No, 1 claim open |

The rule that keeps this honest is the one already in the plan: anything that moves or sounds must either show the idea or be a door, because decoration lowers learning (Sundararajan & Adesope 2020). Predicting before you are told and doing rather than watching are well-supported in the learning literature, but I have not re-checked those sources in this session. I will verify them before they go into the plan.

For Dec 2, I recommend four or five hero rooms with real interactions, not nine. The four fact-checked rooms above are the natural set.

## 3. The shape of the journey

The journey loops because the graph is tiny and closed: 9 worlds with 26 threads that all point back into the same 9. After three moves, most doors lead somewhere you have been. It feels convoluted because there are four layers before the first idea (hall, hole, island, word) and three different ways back (Back, Home, Back to the Keep).

Proposed changes:

- **Doors only lead outward.** A thread to a place you have already seen stops being a door and folds into one quiet line ("you came through REM sleep"). Every room shows two or three places you have not been.
- **A bigger graph in two tiers.** Four or five hero rooms carry the full interaction. Around them sit 15 to 20 "glimpses": one striking image or small scene, a 40 to 60 word card and one or two doors. A glimpse costs about a tenth of a hero room, so the dream question can reach about 20 places instead of 9. The six planned worlds that are not built yet (overnight therapy, Jouvet's cats, babies' sleep, blind dreamers, random sparks, hidden wishes) start as glimpses.
- **Open ends.** Some threads leave the dream question for a neighbor, such as why we forget. Even one glimpse behind each makes the edge of the map feel open instead of walled.
- **Two layers, one way back.** Threshold, then the hall, where the question's words are the doors. The hole and the island go. One Back, and a map.
- **The map becomes central.** It shows what you have seen and what is still dark, so "where next?" always has an answer. It was last in the old build order; it moves up.
- **A journey has an end.** When you choose to surface, or after about eight places, you rise back through your trail. That trail is what the recall walk uses, which is the next section.

The real cost of a larger graph is fact-checking, not building: every glimpse needs a sourced, checked claim. Truly open-ended travel, where you ask your own question and rooms are generated, needs a paid model API. That stays later and would need your approval.

## 4. The memory palace

You are right that the current Keep does not follow the evidence it cites. It borrows the look of a memory palace without the parts that make one work, and it tests the wrong thing. The sources below are the ones already in docs/plan.md.

| What the evidence asks for | What the current build does |
| --- | --- |
| A route you know and walk in order (Legge et al. 2012; Bass & Oswald 2014) | Twelve spots seen from the middle of one hall, met for the first time after exploring, in a 40-second tour |
| An image you form yourself that ties the idea to the place (Bertsch et al. 2007 on generating) | One of three emoji, set on furniture with a pose button |
| Loci help with ordered lists; the trials are mostly word lists (Twomey & Kroneisen 2021) | Used for concepts, where the evidence is thin |
| Recall of the idea itself, with feedback (Rowland 2014) | "What did you keep here?", scored by a keyword. It tests which label sits where, not whether you understand the idea |
| Short steps while placing (McFadyen et al. 2021) | Prop, cue, wing, spot, pose, verb link: six interface steps per idea, none about the idea |

**Proposed redesign: your trail is your palace.** The rooms you visited, in the order you visited them, are the loci. Each is already a distinct place you stood in, and after section 2 it is a place where you did something. That binds idea and place by experience instead of by dragging an emoji.

- **Keep** becomes one step at the end of a room: write the idea in one sentence of your own. No prop menu, no pose, no placing.
- **The recall walk** retraces your trail in order. At each stop you see only the doorway of the room, dimmed. You type what the idea was, then the room lights up and shows its two or three key points, and you tick the ones you got. Scoring by key points replaces the keyword match.
- **Cues** stay as a ladder, but made of the place: its sound, then a glimpse of the room, then your own sentence.
- **One connecting question** per stop replaces verb links: how does this idea relate to the one before it on your trail?
- **Spacing** stays: the same walk on the day, after one or two days and after about a week, with missed ideas first (Cepeda et al. 2008).
- **The hall** stays as the hub and shows your trail as lit doorways along the lantern route. The twelve furniture spots, wings, props and poses go.

Two honest limits. First, no version of this is scientifically validated as a whole; only its parts are. Retrieval with feedback, spacing and writing in your own words have broad support, so the redesign leans on those and treats place as the cue. Using visited rooms as loci is my design inference from Legge et al., not a tested result. Second, the way to find out is your own follow-up: count key points recalled after one or two days.

The alternative is a classic palace done properly: a corridor you walk in first person, with images you describe yourself. It is closer to the textbook method, but it costs more to build and its evidence is still for lists.

## 5. The intro as a cutscene

The intro becomes a 40-second animated cutscene that plays before the 3D world, then hands you the lantern in the hall. Today's intro asks the weakest part of the build, the 3D hall, to carry the mystery. A directed sequence can control framing, light and pacing, and it can show the outdoor path that was cut from the first build.

| Shot | Seconds | Picture | Sound | Words on screen |
| --- | --- | --- | --- | --- |
| 1 | 0 to 8 | Night. A path through black trees. Far off, one lit window high in the Keep | Wind | None |
| 2 | 8 to 15 | The door stands ajar. Inside, a lantern flares on by itself | A slow tick begins | None |
| 3 | 15 to 24 | The hall. Shapes under dust cloths, footprints that stop mid-floor, a chair turned toward an empty shelf | Whispers under the cloths | None |
| 4 | 24 to 34 | A journal lies open. A line writes itself, then the ink fades | The tick, slower | "I kept everything I wondered about here. Now I can't remember why." |
| 5 | 34 to 42 | The lantern drifts to the nearest cloth and lifts it. Nothing is under it but a question, glowing | Four notes that end unresolved | "Why do we dream?" |

The last frame matches the live hall, so the cut into 3D is invisible: the lantern is now yours, and the journal asks "Which one would you keep?" You never see the keeper. The first choice lands at about 50 seconds.

| Way to make it | How it looks | Cost | Risk |
| --- | --- | --- | --- |
| A. Painted frames, animated in the browser (recommended) | Five painted frames, each cut into two or three depth layers. Code adds slow parallax, lantern flicker, drifting dust and the fading ink | Paid: about 5 to 10 generated images. I would quote the cost and wait for your approval. About 2 to 3 MB to download | Frames must match each other in style; I regenerate until they do |
| B. Generated video clips | Five clips of about 8 seconds. The most cinematic | Paid, and more than A. I would quote first. About 10 to 20 MB | Shots drift in style, small glitches are hard to fix, and one wrong detail means regenerating a whole clip |
| C. Shadow-play, hand-built | Silhouettes, light and type that I animate in SVG, like a shadow puppet film | Free | A lower ceiling, though a strict silhouette style hides it well |

I recommend A. It gets most of the look of video, stays sharp on any screen, and lets me fix one layer without redoing a shot. The rules from the original plan still hold: the Enter click comes first so sound can start, Skip appears at 0:05, at most three lines of text, captions for every sound, and return visits skip it. With reduced motion on, it plays as five stills with fades.

Decided on Nov 15: option A, with frames you generate yourself in Nano Banana or ChatGPT, so there is no extra cost. The prompts are in Intro frame prompts.

## Order of work to Dec 4

The revision is about nine to ten build sessions, and there are 17 days to the Dec 2 presentation. The riskiest step goes first, so a wrong direction costs one session.

1. **One room, done properly (1 to 2 sessions).** REM sleep rebuilt in the new art direction with its predict, do, see, read interaction. You review it. Nothing else visual starts until it clears your bar. This can be ready for memo draft 2 on Nov 18 as a before and after.
2. **Journey restructure (1 session).** Outward-only doors, two layers, one Back, the map, surfacing. Logic and interface only, no art.
3. **Trail as palace (1 session).** One-sentence keep, the retrace walk, key-point scoring, saved palaces carried over. The furniture spots, props, poses and links come out.
4. **Three more hero rooms (about 1 session each).** Memory replay, memory palaces, lucid dreaming.
5. **Glimpses (1 to 2 sessions, mostly fact-checking).** Ten to fifteen light places around the hero rooms.
6. **Checks and a public link (half a session).** The test suite, a run on an older laptop, GitHub Pages.

If time runs short, the cuts are the number of glimpses first, then the fourth hero room. The intro cutscene from section 5 slots in after step 1 and takes about one session, plus generating its frames if you approve that. Sound was not among your concerns, so it stays and is only adjusted to the new flow. Rooms that are not rebuilt by Dec 2 become glimpses instead of staying in the old style.

## Decisions for you

I start on step 1 as soon as R1 and R2 are marked. The rest can follow.

| # | Decision | My recommendation | Other options |
| --- | --- | --- | --- |
| R1 | Art direction | A, lit diorama with free CC0 assets | B, generated painted panoramas (paid, needs your approval); C, paper theatre |
| R2 | First room to rebuild | REM sleep | Memory replay; any room you care about most |
| R3 | Scope for Dec 2 | Four or five hero rooms plus glimpses | Rebuild all nine rooms, thinner |
| R4 | Palace model | Your trail is your palace | A classic walk-through corridor; keep the current Keep and patch it |
| R5 | Drop the hole and the question island | Yes, the hall's words become the doors | Keep the island as the first room |
| R6 | The 8 unchecked claims | I check them against their sources and report each one | You check them |
| R7 | How to make the intro cutscene | Decided: A, painted frames animated in the browser, generated by you | B, generated video clips (paid, more); C, hand-built shadow-play (free) |

One open question: did the Nov 4 class test run on this build or on the prototype, and is there tester feedback I should read before starting? It would sharpen sections 2 to 4.
