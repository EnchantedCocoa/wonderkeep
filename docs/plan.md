> Exported from the Wonderkeep build plan doc on claude.ai (Oct 31, 2026). The doc stays the master copy for decisions; this file is the build reference.

# Wonderkeep build plan

## Revision of Nov 15

After the Nov 4 test, the plan was revised: every hero room gets one interaction that is its idea (predict, do, see, read), the hole and island give way to word doors in the hall with a map on M, more places come in as painted glimpses, and the trail itself becomes the palace (one kept sentence per place, recalled along the lantern route). The revision plan, its implementation spec and the checklist are in `docs/revision/`. Where this file and the revision disagree, the revision wins. Sections below on the Keep's wings, props, poses and links describe the old design.

Oct 28, 2026 · @B H

Wonderkeep moves to the browser with four upgrades: an opening hook, sound that shifts by world, question words as doors, and a research-based palace. The test on Nov 4, 2026 gets a smaller build, which fits only if we run about two build sessions a day. Nothing gets built until you mark decisions D1–D7 at the end.

## At a glance

The plan gives each of the six immersion questions in Nunes and Heimann's HBR article a concrete answer, in the order they say the questions must be met. Today's prototype answers four of them partly and two not at all.

| Question | What answers it in Wonderkeep | Where | Prototype today |
| --- | --- | --- | --- |
| Where am I? (presence) | A threshold click with headphones and fullscreen, the keeper's empty hall, and a place card and sound bed in every world | Hook, every world | Worlds and place cards; no threshold, no sound |
| Who am I with? (discourse) | The Rabbit, a guide who reacts to the words you pull and the ideas you keep; thinkers quoted in their own words; later, a friend walks your palace | Hook, worlds, palace | Nothing |
| What can I do? (agency) | Pull any of three words, follow 3–5 threads per world, and choose what to keep, which prop, where it goes and what it links to | Question island, worlds, palace | Two doors per world |
| What is happening? (understanding) | Teasers phrased as questions, a map of where you are under the question, and details planted in the hook that pay off later | Worlds, map, palace | Idea cards and teasers |
| Am I making progress? (goal pursuit) | A bridge grows for each word you pull, a depth meter, a lantern that brightens with each idea kept, recall results, ideas due for review | Everywhere | A keepsake count |
| Why does this matter? (meaning-making) | One theme throughout: every night your brain decides what to keep, and here you decide too. You end by writing your own answer on the last page of the keeper's journal, and keep a postcard of your palace | Hook, palace, ending | Nothing |

Who-am-I-with is the weakest fit for a solo tool, so the guide talks back and a later mode lets a friend walk your palace. The article's own audit becomes a test question: a week later, do people describe the ideas or only the spectacle?

## The hook

Recommended: “The keeper who forgot.” You walk up to the Keep at night and find that someone has just left. About 80 seconds after you click Enter, you choose your first question.

| Time | You see | You hear | You do |
| --- | --- | --- | --- |
| 0:00 | Black screen: “Wonderkeep. Best with headphones, lights low.” Buttons: Enter, Enter without sound, Fullscreen where the browser allows it | Silence | Click Enter, which starts the sound, as browsers require |
| 0:05 | A path through dark trees to the Keep; one window high up is lit | Wind, gravel underfoot, no music | Walk toward the window; a drag hint appears only after 5 idle seconds |
| 0:15 | The door stands open. Inside, a lantern flares on by itself | A slow tick | Step in; Skip intro stays on screen |
| 0:25 | The round hall: shapes under dust cloths, footprints in the dust that stop mid-floor, one bare pedestal with its cloth on the ground, a chair turned toward the shelf | Faint whispers from under the cloths | Look around |
| 0:35 | A journal lies open. In someone else's hand: “I kept everything I wondered about here. Now I can't remember why.” The ink fades as you read | Still no music | Read |
| 0:50 | The lantern drifts to you. Its light lifts the nearest cloth: no object, just a question in the air, “Why do we dream?” | The Wonderkeep motif arrives for the first time: four notes that end unresolved | Take the lantern and shine it on the cloth |
| 1:05 | The other cloths stir and the shelf of questions lights up around the hall. Any question under the lantern's light shows its doors | The motif, softer | Shine it on a question |
| 1:15 | The journal's next line: “Which one would you keep?” | Hall tone | Your first choice |

The Enter click is the article's threshold moment: light and sound change at once. The lantern is its strong visual cue at entry, and the prop you receive at the outset.

How the mystery pays off:

- You never learn who the keeper was.
- The lantern is the one tool you use all the way through: it lifts cloths here, opens a door when you shine it on a word, and lights each spot in the recall walk.
- Each idea you keep brings back one smudged line of the journal.
- The last page stays blank until you write your own answer to your question; then it is signed with your name. The keeper was always going to be you, the kind of twist that reframes events that the article counts among ritual moments.
- The bare pedestal is waiting for a question of your own, once the ask-your-own-question mode exists; until then it stays bare.
- The cloths return in the recall walk, where your kept props wait under them.
- Questions not built yet stay under their cloths, so a short shelf still looks deliberate.
- Every return visit opens the same way: the lantern lights itself, and ideas due for review flicker.
- After you choose, each question plays a short entrance of its own. For dreams, you fall up into the night sky, and the optional “last dream you remember” prompt moves there; it still never leaves the device.

Rules:

- Skip intro appears at 0:05. Return visits skip to the hall, with Replay intro in the menu.
- Nothing blocks: a cloth you don't light lifts by itself, and the lantern comes to you after a few seconds.
- No instruction text after the Enter screen and no music until the first cloth lifts. The only hint is a drag icon after 5 idle seconds.
- The mystery is a frame, never a puzzle that gates learning; interesting but irrelevant details lowered learning by g = −0.33 across 58 studies (Sundararajan & Adesope 2020).
- At most three lines of text on screen at once.
- Reduced motion swaps the walk and camera moves for slow fades. Without sound, captions carry the hall: “\[whispers under the cloths\]”.
- Every on-screen fact gets checked before build.

For Nov 4 the lite version ships: the threshold, the hall with its unexplained details, the lantern lifting a cloth, the journal's first lines and the shelf lighting up, at 0.25 session, since the hall already exists. After the test come the outdoor path (0.25), plus the journal that fills in as you keep and each question's own entrance (0.5).

| Option | What happens | Does the mystery pay off? | Build (sessions) |
| --- | --- | --- | --- |
| A. The keeper who forgot (recommended) | An empty Keep, covered questions and a fading journal | Yes: you become the keeper | 0.25 lite, +0.5 full |
| B. The door that wasn't there | A plain door with light under it appears in an ordinary room | No | 0.25 |
| C. Questions going dark | Questions shine as stars and wink out unless someone wonders about them; entering one relights it | Partly: lit stars become your map, but it can feel like a guilt trip | 0.5 |
| D. Falling asleep (the earlier plan) | Bed at 11:48 p.m., a dream, then the question | Only for the dream question, so it becomes that question's entrance | 0.25 |

### What acclaimed art games do in their first minutes

Nine widely praised art games open with a handful of shared moves, and the keeper hook borrows the moves, not the scenes.

| Game | Recognition | How it opens | What Wonderkeep takes |
| --- | --- | --- | --- |
| [Journey](https://www.cgmagonline.com/articles/features/journey-its-all-about-that-first-step/) (2012) | BAFTA Artistic Achievement; MoMA collection | A small figure in a vast desert, no interface, no words; a distant mountain with a beam of light is the goal, and wind pushes you back if you stray | The lit window on the path: show the goal, don't tell it |
| [Shadow of the Colossus](https://cavac.at/cavacopedia/Shadow_of_the_Colossus) (2005) | BAFTA Artistic Achievement | A long ride across a bridge into an empty land, a body laid on an altar, a voice from nowhere; story and score held back on purpose | Arrival as a passage; restraint in words and music |
| [Inside](https://www.npr.org/sections/alltechconsidered/2017/12/31/573832118/reading-the-game-inside) (2016) | BAFTA Artistic Achievement; MoMA collection | A boy running through a dark forest, no tutorial, almost no sound; dead pigs hint that something bad happened | No instruction text; mystery told by the room, such as the footprints that stop |
| [Myst](https://giantbomb.com/wiki/Games/Myst) (1993) | MoMA collection | A narrator falls through a starry void and his book keeps falling; touching it takes you to a deserted island | A book left by someone absent |
| [Return of the Obra Dinn](https://tvtropes.org/pmwiki/pmwiki.php/Recap/ReturnOfTheObraDinn) (2018) | BAFTA Artistic Achievement; MoMA collection | Rowed out late to a ghost ship with no crew; a book's preface asks you to finish its author's work, and a pocket watch lets you relive each death | One tool for the whole game, handed over at the start: the lantern |
| [Tunic](<https://en.wikipedia.org/wiki/Tunic_(video_game)>) (2022) | BAFTA Artistic Achievement | A fox wakes on a shore with no directions; manual pages in a script you can't read still teach you how to play | Fragments pieced together; details for those who look |
| [Gris](https://en.wikipedia.org/wiki/Gris) (2018) | Not checked | A girl in a statue's palm tries to sing and chokes; the hand crumbles and the world has no color, which returns as you progress | A loss restored by playing: the journal's lost lines |
| [What Remains of Edith Finch](https://en.wikipedia.org/wiki/What_Remains_of_Edith_Finch) (2017) | Not checked | A boy on a boat opens a journal and Edith's voice begins; everything comes secondhand | A journal written for someone else, so its exposition feels natural |
| [Outer Wilds](<https://media.gdcvault.com/GDC+2021/AndrewWoodward_Game+Narrative+Review_OuterWilds+(2).pdf>) (2019) | Not checked | You wake at a campfire under the stars; the curator asks what you intend to do; every 22-minute loop restarts at that fire | “Which one would you keep?” instead of an order; every visit opens the same way |

Recognition comes from the lists of [BAFTA Artistic Achievement winners](https://en.wikipedia.org/wiki/British_Academy_Games_Award_for_Artistic_Achievement) and [games in MoMA's collection](https://en.wikipedia.org/wiki/List_of_video_games_in_the_Museum_of_Modern_Art). Left out on purpose: a beam of light on a mountain, a red cloak, a watch used on corpses, a statue's hand, a campfire.

## Sound

Sound is generated live in the browser: quiet under reading, fuller between ideas, with a motif per world that returns in the palace as a recall cue.

| Finding | Rule it sets |
| --- | --- |
| Adding background music to narrated lessons cut retention by about 40% and transfer by 39–60% ([Moreno & Mayer 2000](https://tecfa.unige.ch/tecfa/teaching/methodo/Moreno_Mayer00.pdf)) | While an idea card is open, the melody drops out and only ambience plays, about 10 dB down (a starting value to tune) |
| Across 97 studies music had no overall effect (r = .03), but it slightly hurt reading (r = −.11) and memory (r = −.09) ([Kämpfe et al. 2011](https://www.gwern.net/doc/music/music-distraction/2011-kampfe.pdf)) | Music swells only between readings: the hook, travel, the palace, the recall walk |
| Lyrics hurt reading comprehension; instrumental music was not significantly different from quiet ([Perham & Currie 2014](https://www.gwern.net/doc/music/music-distraction/2014-perham.pdf), n = 30) | Instrumental only, never speech under text |
| The same background music at study and at a test 48 hours later improved recall ([Smith 1985](https://scilit.com/publications/35f88f5e56e792724f5129882d761891)); such context effects are reliable but shrink when stronger cues are present ([Smith & Vela 2001](https://doi.org/10.3758/BF03196157)) | Each world has a motif, which plays where you place that idea and is the first cue in the recall walk |
| Spatialized sound raised presence ([Hendrix & Barfield 1996](https://experts.umn.edu/en/publications/presence-in-virtual-environments-as-a-function-of-visual-and-audi/)) | Doors hum softly from where they stand, panned in 3D |
| Audio that plays on its own for more than 3 seconds needs a way to pause, stop or set its volume ([WCAG 1.4.2](https://www.w3.org/WAI/WCAG20/Understanding/audio-control)) | Sound starts only on the Enter click; mute (M) and volume stay on screen |

How the mix changes through a session:

| Moment | What plays | Level |
| --- | --- | --- |
| Hook | A slow tick and whispers under the cloths, then the Wonderkeep motif as the shelf lights up | Full |
| Question island | Wind and chimes; the motif ends on an unresolved note, like a question | Medium |
| Exploring a world | The world's ambience plus sparse notes from its palette | Medium |
| Reading an idea card | Ambience only | About −10 dB |
| Passing through a door | A 2–4 second swell into the next world's motif | Full |
| The palace | A warm, slow bed; each placed idea plays its world's motif as you near it | Medium |
| Recall walk | The palace bed; motifs only when you ask for a cue | Low |
| Ending | The Wonderkeep motif resolves for the first time | Full |

A palette for each of the 12 worlds in the test build, all synthesized, with no recordings:

| World | Mood and scale | Ambience | Motif voice |
| --- | --- | --- | --- |
| Question island | Open, wondering; D Lydian | Wind, distant chimes | Bell |
| Sleep lab, 4:10 a.m. | Clinical calm; C minor pentatonic | Fluorescent hum, beeps in time with the EEG trace | Sine blips |
| Bedroom, 3:07 a.m. | Still and tense; a low drone | Clock tick, slow breathing | Muted low piano |
| Royal Academy, 1782 | Gothic; D minor | Candle crackle, room murmur | Harpsichord-like pluck |
| Catalan shore | Uncanny; whole-tone | Waves, gulls | A melody that slowly detunes, like melting |
| Rat maze | Curious; C major | Quiet lab | The motif replayed fast, echoing the replay the world shows |
| Roman atrium | Calm; D Dorian | Fountain | Lyre-like pluck |
| Night forest | Watchful; A minor | Insects, wind, a distant howl, a heartbeat that quickens near doors | Low horn |
| Above the clouds | Weightless; F Lydian | Shimmering pad | Bells that follow your cursor, so you steer the music the way a lucid dreamer steers a dream |
| Epidaurus | Ancient; E Phrygian | Braziers, cicadas | Reed drone |
| Overnight therapy (new) | Healing; a major key at dawn | Dawn birds | One melody played twice: the second time its clashing harmony is gone, as the hypothesis says the feeling fades and the memory stays |
| Jouvet's cats (new) | Playful | Lab hum, a purr | Pizzicato |

Two ways to make it, and a later mix of both:

| Option | How it works | Adapts live | Download | Rights | Build (sessions) |
| --- | --- | --- | --- | --- | --- |
| Procedural with [Tone.js 15.1.22](https://cdn.jsdelivr.net/npm/tone@15.1.22/build/Tone.js) (recommended) | Synths and noise generators play rule-based phrases from each world's palette, in the way [generative.fm](https://medium.com/@metalex9/making-generative-music-in-the-browser-bfb552a26b0b) does | Fully: level, density, motif, cursor | Our code only; the library loads from jsDelivr | MIT-licensed library; the output is ours | 1.0 |
| AI-generated stems | Loops made ahead of time, for example with [Lyria RealTime](https://ai.google.dev/gemini-api/docs/realtime-music-generation?hl=en), then crossfaded | Volume and crossfades only | About 1 MB per minute-long stem; 23 MB for 2 stems in each of 12 worlds | Terms to check; Lyria's API is experimental and its output watermarked | 1.0–1.5, plus generating |
| Hybrid, later | The procedural engine plus a few generated one-shot sounds | Mostly | Small | As above, for the samples | +0.5 |

Limits: at most 8 voices and one shared reverb, so older laptops stay smooth. Each palette is also tagged by era, mood and place, so a new world starts from its tags instead of hand-tuning.

## Navigation

You start by pulling on a word of the question instead of picking one of two doors. Every world then offers 3–5 threads that go deeper, sideways or across, and a map keeps you oriented.

1. The question island shows “Why do we dream?” in large letters. Three words glow: Why (what dreams might be for), we (what happens to us while we dream) and dream (what dreams are like, and what people made of them).
2. Hovering a word unfolds its doors around it, each with a teaser question. Nothing loads until you choose.
3. Each world has an idea card of 80–140 words, with 2–4 of its words working as links.
4. Each world also holds 3–5 glowing objects. Every object and linked word is a thread of one of three types:
   - Deeper: a closer look along the same line (REM sleep to sleep paralysis).
   - Sideways: another world under the same word (REM sleep to babies' sleep).
   - Leap: a world under a different word (sleep paralysis to Fuseli's The Nightmare).
5. The map (M) shows the question at the center, its three words as branches, worlds you've seen lit, worlds you can reach dim, and your path as a line.
6. Back returns to the last world and Home to the question island; a breadcrumb shows your thread.
7. After 30 seconds idle, the Rabbit points at a door and says why it might interest you.
8. Each word you explore grows a bridge from the question island, and a depth meter shows how far down a thread you are.
9. At the end, the island shows which words you pulled and your browsing style: hunter, busybody or dancer.

| Finding | Rule it sets |
| --- | --- |
| Curiosity improved memory for trivia answers a day later, and even for unrelated faces shown while people waited ([Gruber et al. 2014](https://neurosciencenews.com/curiosity-memory-learning-neuroscience-1388/)) | “Keep this” appears right after an answer lands, while curiosity is high |
| Curiosity peaks when people are about half sure of an answer, and higher curiosity predicted better recall 11–16 days later ([Kang et al. 2009](https://www.cmu.edu/dietrich/sds/docs/loewenstein/WickCandleLearning.pdf)) | Teasers are questions people half know: under 12 words, concrete, answer withheld |
| People browsing Wikipedia 15 minutes a day for 21 days split into hunters, who build tight networks, and busybodies, who roam loosely ([Lydon-Staley et al. 2021](https://www.eurekalert.org/news-releases/616800), 149 people) | Deeper threads serve hunters; sideways threads serve busybodies |
| A study of 482,760 Wikipedia readers in 50 countries added dancers, who leap between fields ([Zhou et al. 2024](https://www.eurekalert.org/news-releases/1062753)) | Leap threads serve dancers, and the end screen names your style |
| Learners with little prior knowledge got more lost in networked hypertext than in a hierarchy ([Amadieu et al. 2009](https://research.ou.nl/ws/files/1022307/Amadieu-etal_LI_2009.pdf), n = 24) | Links cross freely between words, but the map is drawn as a hierarchy: question, word, world |
| At least one decision should visibly change the experience (Nunes & Heimann 2026) | Each word you pull grows a bridge; each idea you keep brightens the lantern |

The worlds under each word, 12 of them live for the test:

| Word | World | Place | Status | Teaser |
| --- | --- | --- | --- | --- |
| Why | Memory replay | A rat maze seen from a ledge | Built | What is the rat doing in its sleep? |
| Why | Memory palaces | A Roman atrium | Built | Can you store a memory in a room? |
| Why | Threat rehearsal ([Revonsuo 2000](https://cambridge.org/core/journals/behavioral-and-brain-sciences/article/reinterpretation-of-dreams-an-evolutionary-hypothesis-of-the-function-of-dreaming/EE0E7DB39E361540D2DDA79C262EDA7E)) | A forest at night | Built | Is your brain rehearsing danger? |
| Why | Overnight therapy ([Walker & van der Helm 2009](https://walkerlab.berkeley.edu/reprints/WalkerVanDerHelm_PsychBull_2009.pdf)) | A bedroom at dawn | New for Nov 4 | Does sleep take the sting out of a bad day? |
| Why | Random sparks ([Hobson & McCarley 1977](https://en.wikipedia.org/wiki/Activation-synthesis_hypothesis)) | To design | Later | Are dreams noise the brain tries to read? |
| Why | Hidden wishes ([Freud 1899](https://en.wikipedia.org/wiki/Die_Traumdeutung)) | A Vienna study, 1899 | Later | Was Freud right that every dream is a wish? |
| we | REM sleep | A sleep lab, 4:10 a.m. | Built | What is your brain doing at 4 a.m.? |
| we | Sleep paralysis | A bedroom, 3:07 a.m. | Built | Why can't you move when you wake at 3 a.m.? |
| we | Jouvet's cats ([how the experiment worked](https://www.iflscience.com/why-dont-we-act-out-our-dreams-we-found-out-when-we-zapped-cats-dorsal-pons-79368)) | A sleep lab in Lyon, 1960s | New for Nov 4 | What happens when a sleeping cat's brakes fail? |
| we | Babies' sleep ([Sleep Foundation](https://www.sleepfoundation.org/baby-sleep/baby-sleep-cycle)) | A nursery | Later | Who spends half of sleep in REM? |
| we | Blind dreamers ([Meaidi et al. 2014](https://research.regionh.dk/en/publications/the-sensory-construction-of-dreams-and-nightmare-frequency-in-con/)) | A world made of sound | After the test | What do you dream if you've never seen? |
| dream | The Nightmare | The Royal Academy, 1782 | Built | Who painted a demon on a sleeper's chest? |
| dream | Surrealism | A Catalan shore | Built | Why are the clocks melting? |
| dream | Lucid dreaming | Above the clouds | Built | Can you know you're dreaming, and steer? |
| dream | Dream temples | Epidaurus | Built | Would you sleep in a temple for an answer? |

The question mark could later become a fourth door: how do we know any of this? Tapping linked words isn't new; [Hole](https://apps.apple.com/us/app/hole-rabbit-hole-learning/id6756195992), an iOS app from Dec 2025, does it with a topic map. Here the question's own words are the doors, and every thread lands in a place you can keep.

### The worlds under each word

![The worlds under each word](img/worlds-map.png)

Threads also cross between words, such as sleep paralysis to The Nightmare; the map stays a tree so it reads at a glance.

## The question bank

Wonderkeep opens on a shelf of 14 questions instead of one. Each was picked because its words open different fields, part of its answer is still unknown or surprising, and it has real places and eras to step into.

The door rule: a door is a word or phrase of the question that carries meaning, and hovering it shows the question it opens. Words like “do,” “is” and “the” are never doors, and neither is the question mark. If a door's question can't be written naturally in under ten words, it isn't a door.

| Question | Field | Doors, and the question each opens | Threads into | When |
| --- | --- | --- | --- | --- |
| Why do we dream? | Mind | Why: What could dreaming be for? · we: What happens to us, and who else dreams? · dream: What are dreams like, and what have people made of them? | Forget (sleep sorts memories) | Built |
| Why do we forget? | Memory | Why: Why would a brain throw memories away? · we: Does everyone forget? · forget: Where does a lost memory go? | Dream; writing (Plato feared writing would weaken memory); seven days (the “magical number seven”) | Wave 1 |
| Why is the sky blue? | Physics, color | Why: What turns sunlight blue? · sky: What color are other skies? · blue: Why was blue so hard to name and to make? | Pyramids (Egyptian blue pigment); alone (the sky on Mars) | Wave 1 |
| Are we alone in the universe? | Space, life | we: What counts as life? · alone: Has anyone ever called? · universe: Where could life be hiding? | Dinosaurs (asteroids); languages (how would we talk to aliens?) | Wave 1 |
| Why did the dinosaurs disappear? | Deep time | Why: What wiped them out? · dinosaurs: What were they really like? · disappear: Did they really disappear? | Birds (birds are dinosaurs); alone | Wave 1 |
| How did Egyptians build the pyramids? | History, engineering | How: How do you move a two-ton block? · Egyptians: Who did the work? · pyramids: Why build pyramids at all? | Writing (a builder's papyrus diary); sky (Egyptian blue) | Wave 1 |
| Why are there seven days in a week? | History, astronomy | Why: Who decided on seven? · seven: Why does seven show up everywhere? · days: Where do the day names come from? · week: Has a week always been seven days? | Forget (seven items in memory); languages (day names) | Wave 1 |
| Why did people start writing? | History, language | Why: What was the first thing anyone wrote? · people: Who invented writing, and how many times? · writing: How did pictures become letters? | Forget; pyramids (hieroglyphs); languages | Wave 1 |
| Why do we speak different languages? | Language | we: Did everyone once speak one language? · speak: Can animals talk? · languages: How are languages born, and how do they die? | Writing; birds (birdsong); alone | Wave 2 |
| Why do Roman buildings still stand? | History, materials | Roman: How did the Romans build? · buildings: Which ones are still standing? · still stand: Why haven't they crumbled? | The Roman atrium of the memory palace; pyramids | Wave 2 |
| Why is the Mona Lisa so famous? | Art | Why: What makes a painting famous? · Mona Lisa: Who was she? · famous: What does fame do to a painting? | Laugh (her smile); sky (Leonardo on why far hills look blue) | Wave 2 |
| Why do we laugh? | Mind, animals | Why: What is laughter for? · we: Who else laughs? · laugh: What makes something funny? | Music; Mona Lisa | Wave 2 |
| Why does music give us chills? | Mind, sound | Why: Why would sound move us? · music: What turns sound into music? · chills: What are chills, exactly? | Laugh; birds (birdsong) | Wave 2 |
| How do birds find their way? | Animals, senses | How: What senses steer them? · birds: Which birds fly farthest? · their way: Who teaches them the route? | Dinosaurs; music | Wave 2 |

The threads are what make the shelf one world instead of 14: a rabbit hole that starts at the pyramids can surface at the color of the sky, or at writing as the first memory outside the head. The thread notes are leads for the fact-check pass, not checked facts yet.

A new question with one world behind each door costs about 0.9 sessions: 3 worlds at 0.2 each, the pace of the last world build, 3 idea cards at about 0.06, and 0.1 for its island and palace wings. Threads into other questions add depth without new worlds. Wave 1 is 7 × 0.9 = 6.3 sessions on my best guess, or 10.3 with the usual 1.64× slip, which fits between Nov 5 and Dec 1 alongside the fixes and backdrops. Wave 2 follows after Dec 4.

Putting forget and sky into the Nov 4 test instead adds about 2 sessions (1.8 for the two questions, 0.25 for a question picker). That takes the test build to about 9 sessions on my best guess, which fits at two a day, and 14.8 with slip, which needs three.

## The palace

The round hall becomes the Keep: three wings that mirror the question's three words, a distinct spot for each idea along one lantern route, and recall before any reveal.

Today's palace has six identical pedestals in one room, the system picks each keepsake, and recall is a reveal you grade yourself. Each row below names a finding and what it changes.

| Finding | What the Keep does |
| --- | --- |
| The method of loci beat controls with g = 0.65 across 13 randomized trials, mostly with word lists and students, at high risk of bias ([Twomey & Kroneisen 2021](https://journals.sagepub.com/doi/10.1177/1747021821993457)) | Uses loci, and says plainly that the evidence is for lists rather than concepts |
| A virtual building explored for up to 5 minutes worked about as well as a familiar home; loci users were 10–16% more accurate than controls ([Legge et al. 2012](https://www.psych.ualberta.ca/~cml/papers/LeggEtal2012.pdf), 142 students, desktop) | A 60-second lantern tour of the Keep before you place anything |
| 40 days of 30-minute training took novices from 26 to 62 of 72 words, still 22 above baseline after 4 months ([Dresler et al. 2017](https://www.sciencedaily.com/releases/2017/03/170308131236.htm)) | One session builds a palace, not a skill, so the design plans for return visits |
| With each list in its own room and each word at its own spot, people recalled 70% of a fifth list, versus 50% without the method ([Bass & Oswald 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4116757/), d = 0.70) | Every spot is unique, the three wings look and sound different, and each question gets its own palace |
| Generating material yourself beat reading it, d = 0.40 across 86 studies and 0.64 after a day or more ([Bertsch et al. 2007](https://mcdaniel97.github.io/Publications/Bertsch%20et%20al.%202007.pdf)) | You write a cue of up to 12 words in your own words |
| Simply choosing what to study improved memory a day later ([Murty et al. 2015](https://davachilab.psychology.columbia.edu/sites/default/files/content/docs/The%20simple%20act%20of%20choosing%20influences%20declarative%20memory.pdf)) | You choose the prop and its spot |
| Bizarre images helped only in mixed lists and only at short delays ([Zoller et al. 1989](https://link.springer.com/article/10.3758/BF03334588)) | Props interact with their spot instead of being weird, and a calm palace makes them stand out |
| Retrieval practice beat restudy with g = 0.50; 0.73 with feedback, and 0.69 at delays of a day or more ([Rowland 2014](https://courseware.epfl.ch/assets/courseware/v1/fdde2f0aa590bf3b1324077a6bf1540c/asset-v1%3AEPFL%2BDEMO%2B2020%2Btype%40asset%2Bblock/Rowland2014-meta-analysis.pdf), 159 effects) | Recall is typed before anything is shown, and every answer gets feedback |
| For a test a week away, the best gap between study sessions was about 20–40% of that week ([Cepeda et al. 2008](https://www.evullab.org/pdf/CepedaVulRohrerWixtedPashler-PS-2008.pdf), 1,354 people) | Walks on the day, after 1–2 days and after about a week |
| Successive relearning kept 75–91% after 2–7 days and 60–76% after 3–4 weeks ([Rawson et al. 2018](https://www.sec-ed.co.uk/content/best-practice/a-teacher-s-guide-to-retrieval-practice-successive-relearning)) | An idea turns gold only after you recall it on two later days |
| Concept maps improved retention across 55 studies and 5,818 participants ([Nesbit & Adesope 2006](https://www.sfu.ca/~jcnesbit/research/nesbitadesope2006.htm)) | You link each idea to another with a verb, and a thread of light shows the link |
| Walking through doorways caused no forgetting on its own, but more interference under working-memory load ([McFadyen et al. 2021](https://discovery-pp.ucl.ac.uk/10123784/1/s40359-021-00536-3.pdf)) | Rooms are fine; each placing step stays short |
| Two distinct VR contexts beat one for high-presence learners, 92% vs 76% recall after a week, with no gain at low presence ([Essoe et al. 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9732332/)) | Each world looks and sounds distinct, and the test measures presence |

Keeping an idea takes about a minute, split between the world and the Keep:

1. In the world, click Keep this. Pick one of three props from that world and write your cue (about 25 seconds).
2. The first time you enter the Keep, the lantern walks you along the route once (about 60 seconds).
3. Place the prop on an open spot in its word's wing (about 10 seconds).
4. Pose it: on the spot, inside it, or hanging from it (about 10 seconds).
5. Link it to an idea you kept, with a verb such as causes, explains, happens during, is an example of or argues against (about 15 seconds).

The recall walk:

1. The lantern leads you along the route, and each prop sits under a cloth.
2. Type what you kept there, or pass.
3. Stuck? Ask for a cue: first the world's motif, then the prop's silhouette, then the place card.
4. Rate your confidence before the reveal: guessing, think so, or sure.
5. The reveal shows your cue and the idea's one-line summary. A lenient keyword match scores it, and you can overrule it.
6. At the end, redraw the threads between ideas from memory.
7. Missed ideas come back in the next walk, and ideas that are due flicker when you return. There are no push notifications.

Two caveats. The loci evidence comes mostly from word lists, so the Keep leans on retrieval, feedback and spacing, which have broader support. Headsets are no clear win either: [Krokos et al. (2019)](https://umdrightnow.umd.edu/people-recall-information-better-through-virtual-reality-says-new-umd-study) found 8.8% better recall than on a desktop (n = 40), while [Makransky et al. (2019)](https://imotions.com/blog/adding-immersive-virtual-reality-to-a-science-lab-simulation-causes-more-presence-but-less-learning) found VR raised presence but lowered learning (n = 52).

[Topos](https://apps.apple.com/app/id6758406420), an iOS app from 2026, already pairs AI memory palaces built from your real places with SM-2 spaced repetition. The Keep differs by growing from your own path through a question.

### Layout of the Keep

![Layout of the Keep](img/keep-layout.png)

The wings, their spots and their light are a first proposal: a study, a moonlit gallery and a garden court, each unlike the others so the spots don't blur.

## Accessibility

Going non-VR pays off only if the browser version works for people who use a keyboard, a screen reader, captions or an old laptop. The build counts as done when every box below is ticked.

- [ ] Every action works by keyboard: Tab between doors, Enter to go, M for the map, Esc for Back, H for Home
- [ ] A text view lists each world's description, idea card and doors as plain page text, so a screen reader can travel the same graph
- [ ] The reduced-motion setting swaps the fall and camera moves for fades
- [ ] Sound is optional: mute, volume, and captions for every sound that carries meaning
- [ ] Thread types show an icon and a word, never color alone
- [ ] Body text is at least 18 px, and contrast meets WCAG AA
- [ ] Idea cards use plain words and pass a read-aloud check
- [ ] It holds 30 frames per second on an older laptop with built-in graphics, lowering quality on its own when it can't
- [ ] It works with a mouse, a trackpad or a touchscreen, in current Chrome, Safari, Firefox and Edge
- [ ] Nothing needs a headset, an account or an install

## How it's built

The ten worlds stay. What changes is that all content moves into one data file, so adding a world or a thread no longer means editing code.

- Content file: one JSON file holds the question and its words, every world, every thread with its type and teaser, idea-card text, sources, props and sound palette.
- Scene kits: today's world builders become kits the content file calls by name. New worlds reuse the shared pieces, such as sky domes, rooms and particles.
- Sound: Tone.js 15.1.22, loaded from jsDelivr and started by the Enter click. A conductor reads each world's palette.
- 3D: Three.js r128, as now, to avoid an upgrade mid-build. The WebXR path is frozen, not maintained.
- Progress: saved in the browser under a new key, with old palaces carried over. A palace code lets a tester continue on another device.
- Test data: no server. The last test screen shows a short results code that testers paste into a form you set up. Dream text never leaves the device.
- Why not the platform's database: declaring it makes the page organization-only, so classmates outside your account couldn't open it.
- Checks: the existing headless browser tests grow to cover every world being reachable, no thread ending in a dead end, and keep, place and recall working end to end. One manual run happens on a low-end laptop.

One world in the content file:

```json
{
  "id": "rem", "word": "we", "title": "REM sleep",
  "place": "A sleep lab, 4:10 a.m.", "scene": "rem",
  "card": "During REM sleep your eyes dart while your body lies still...",
  "links": [{ "term": "still", "to": "paralysis", "type": "deeper" }],
  "doors": [
    { "object": "bed", "to": "paralysis", "type": "deeper",
      "tease": "Why can't you move when you wake at 3 a.m.?" },
    { "object": "cat-on-the-bench", "to": "cats", "type": "deeper",
      "tease": "What happens when a sleeping cat's brakes fail?" }
  ],
  "props": ["eeg-strip", "electrode-cap", "clock-410"],
  "sound": { "scale": "C minor pentatonic", "ambience": ["hum", "eeg"], "motif": "sine" },
  "keyTerms": ["REM", "rapid eye movement", "vivid dreams"],
  "sources": ["https://www.sleepfoundation.org/baby-sleep/baby-sleep-cycle"]
}
```

## Nov 4 test

A self-guided 20-minute session lets everyone test at once, with a 3-minute recall walk 1–2 days later. With about 8 testers, results are read as patterns, not statistics.

| Minutes | Step | What gets logged |
| --- | --- | --- |
| 0.5 | Consent screen and a tester code, no names | Code, start time |
| 1.25 | The hook | Skipped or not, time to first choice |
| 8 | Explore with an on-screen timer; keep at least 4 ideas | Worlds visited, words pulled, thread types, depth, map and Back use, keeps |
| 4 | Tour the Keep, then place, pose and link 4 ideas | Time per step, links made |
| 2.5 | Recall walk | Typed recall, cue level used, confidence, links redrawn |
| 2.5 | Four ratings and two typed questions | Answers |

That totals 18.75 minutes. The ratings run from 1 to 5:

1. I felt I was inside the places I visited.
2. I always knew where I was and how to get back.
3. The sound distracted me (1) or helped me focus (5).
4. I wanted to keep exploring.

The typed questions: What made you pick your first word? Where did you feel lost or bored?

Follow-ups:

- Nov 5–6: a message with the same link. The recall walk runs on the same device, or anywhere with the palace code, followed by one question: describe Wonderkeep to a friend in two sentences.
- Nov 11, optional: a third walk and the same question, the article's week-later check.

The rules below are set now, by my judgment, so the results can't be read to fit them.

| If | Then |
| --- | --- |
| Median time to first choice is over 2 minutes, or more than a third skip the hook | Keep the hook lite and shorten it |
| Median sound rating is 2 or lower, or more than a quarter mute | Ambience only while reading, melody only in travel |
| Most paths stay under one word, or one thread type makes up over 80% of choices | Make the other words and thread types more visible |
| Median orientation rating is 2 or lower | Open the map by default |
| Immediate recall is under half of the ideas kept | Simplify keeping and placing |
| Descriptions name visuals but no ideas | Strengthen the theme and the ending |

With 8 testers, a paired comparison would detect even a large effect (dz = 0.65, the size from the loci meta-analysis) only 36% of the time; 80% needs 21 people. So there are no significance tests, only counts, medians and the typed answers. Expect about 6 of 8 back for the follow-up, the rate [Kang et al. (2009)](https://www.cmu.edu/dietrich/sds/docs/loewenstein/WickCandleLearning.pdf) saw (12 of 16).

Before the test:

- [ ] Ask Karen or a TF whether classmate testing needs anything beyond the in-page consent
- [ ] Open the link in a private window to check it works without your login
- [ ] Ask testers to bring earbuds; eight laptops playing sound in one room won't work
- [ ] Set up the results form (I'll draft its questions)
- [ ] Collect tester codes and a way to message each tester for the follow-up

## Schedule

The test build needs 7.0 build sessions on my best guess, and 11.5 if it slips the way student projects usually do. A session is one stretch of my building that ends in a tested, published version; both big builds so far needed a second session to finish.

| Package | Delivers | Best guess (sessions) | Tier |
| --- | --- | --- | --- |
| Navigation engine | Content file, word doors, linked words, typed threads, Back and Home | 1.0 | Floor |
| Writing and fact-check | 12 idea cards, about 50 teasers, a source for every claim | 0.75 | Floor |
| The Keep | Wings, unique spots, lantern route, props, cues, poses, links | 1.0 | Floor |
| Recall walk | Typed recall, cue ladder, confidence, feedback, link recall | 0.75 | Floor |
| Test mode | Consent, timers, ratings, results code, palace code | 0.5 | Floor |
| Follow-up walk | A return visit opens the recall walk | 0.25 | Floor |
| Checks | Reachability tests, accessibility checklist, low-end laptop run | 0.5 | Floor |
| Sound | Engine, 12 palettes, ducking, controls, captions | 1.0 | Test build |
| Hook, lite | Threshold, lantern, covered hall, the journal's first line, the shelf lighting up | 0.25 | Test build |
| Two new worlds | Overnight therapy, Jouvet's cats | 0.5 | Test build |
| Map | Map view, breadcrumb, depth meter | 0.5 | Test build |
| Hook, full | The journal that fills in, and each question's own entrance | 0.5 | After the test |
| Blind dreamers | A world built from sound | 0.5 | After the test |
| Ending | Your answer, browsing style, postcard download | 0.5 | After the test |
| Spaced reviews | Due markers, the week-later walk | 0.25 | After the test |

The floor build is 4.75 sessions, the test build adds 2.25 for 7.0, and the full build adds 1.75 for 8.75. In [Buehler et al. (1994)](https://bear.warrington.ufl.edu/brenner/mar7588/Papers/buehler-et-al-1994.pdf), students' best guesses for finishing an honors thesis averaged 33.9 days against 55.5 actual, 1.64 times longer, and only 29.7% finished by their best guess. At that rate the tiers become 7.8, 11.5 and 14.3 sessions.

From Oct 29 to the noon freeze on Nov 3 is 5.5 days: 5.5 sessions at one a day, 11 at two, 16.5 at three. Each session starts when you message me, and “continue” is enough.

Build order follows value, so the cut order is its reverse:

1. Navigation engine and writing, by Oct 30
2. The Keep, recall walk, test mode and follow-up walk, by Nov 1
3. Sound, the lite hook, the two new worlds and the map, by Nov 2
4. Checks, on the morning of Nov 3

Your checkpoints:

- [ ] Oct 30, 2026: click through the word doors and threads, and approve the 12 idea cards (45 minutes)
- [ ] Nov 1, 2026: build a palace and do a recall walk (45 minutes)
- [ ] Nov 2, 2026: run the full test flow with sound (45 minutes)
- [ ] Nov 3, 2026: after the noon freeze, watch one person pilot it (30 minutes); fixes only after that

That is 2 hours 45 minutes before the test, on top of memo draft 1. Anything not working at noon on Nov 3 is switched off for the test, last-built first: the map, then the new worlds, then the hook, then sound. The floor stays, because without it there is nothing to test.

### Sessions needed against sessions available

![Sessions needed against sessions available](img/sessions-chart.png)

At two a day the test build's best guess fits with 4 sessions to spare, and its slip case runs half a session over. That half session is the map, first in the cut order. At one a day, even the floor fits only if nothing slips.

### Timeline to Dec 4

![Timeline](img/timeline.png)

Build sessions run Oct 29 to Nov 3, with your three checkpoints inside them. Everything after the test is fixes, a second round and polish.

## Risks

The two biggest risks are that the immersion I'm adding fights the learning, and that the build slips. Each risk carries its base rate where one exists.

| Risk | What the evidence says | Counter | Early warning |
| --- | --- | --- | --- |
| Sound hurts reading | Music cut retention by about 40% in narrated lessons (Moreno & Mayer 2000); reading r = −.11 across 8 studies (Kämpfe et al. 2011) | The melody drops out under reading; instrumental only; mute | A sound rating of 2 or lower, or many mutes |
| Spectacle crowds out ideas | Interesting but irrelevant details lowered learning, g = −0.33 across 58 studies and over 7,500 students ([Sundararajan & Adesope 2020](https://inspire.acu.edu.au/articles/seductive-details)) | Every moving or sounding object either shows evidence for the idea or is a door | Follow-up descriptions name visuals, not ideas |
| People get lost | Learners with little prior knowledge got more lost in networked hypertext (Amadieu et al. 2009) | A hierarchical map, the breadcrumb, Home and the Rabbit's nudges | An orientation rating of 2 or lower |
| Loci don't help with concepts | The evidence is mostly from lists, in 13 trials at high risk of bias (Twomey & Kroneisen 2021) | Lean on retrieval with feedback and spacing; score link recall separately | Link recall far below item recall |
| Too few testers to tell | With 8, a large effect shows up 36% of the time; 80% needs 21 | Counts and medians, rules set in advance, typed answers | Known already |
| The build slips | 29.7% of students finished by their best guess, and the average took 1.64 times as long (Buehler et al. 1994) | The floor build, the cut order, the noon freeze on Nov 3 | A checkpoint missed by a day |
| A fact is wrong | No base rate found | A source on every card; you read every card at the first checkpoint | A claim without a source |
| Slow on old laptops | No base rate found | Quality drops on its own below 30 frames per second; one run on a low-end laptop | Frames taking over 33 ms |
| Testers don't return | 12 of 16 returned in Kang et al. (2009), so expect about 6 of 8 | A reminder message; the palace code for another device | Fewer than 5 back by Nov 6 |
| The link won't open for classmates | Unknown until checked | The private-window check before Nov 3; no organization-only features | The check fails |

Only three risks have a usable number: about a 30% chance the build lands on its best guess, about 75% of testers returning, and a 36% chance of detecting even a large effect. The rest point in a direction or have no anchor, and are marked that way.

## Already out there

Each piece of Wonderkeep exists somewhere. I found nothing that turns a question's own words into places and then builds a palace from your path for spaced recall, though my search this month was not exhaustive.

| Product | What it does | Overlap with Wonderkeep |
| --- | --- | --- |
| [Hole – Rabbit Hole Learning](https://apps.apple.com/us/app/hole-rabbit-hole-learning/id6756195992) (iOS, Dec 2025) | Tap highlighted terms, a topic map, a shortest-path game, AI chat | Linked words and a map; no places, no memory features |
| [The Rabbit Hole](https://rabbitholeorg.org/) (web) | Builds an AI knowledge graph from your question; click nodes to go on | A question-first graph; nothing for retention |
| [WikiGalaxy, later WikiVerse](https://www.engadget.com/2014-12-09-chrome-experiment-wikigalaxy.html) (Owen Cornec, 2014) | Wikipedia as a 3D galaxy, articles as stars clustered by their links | The map as a sky of ideas |
| [Topos: AI Memory Palace](https://apps.apple.com/app/id6758406420) (iOS, 2026) | Palaces of your real places, AR pins, AI flashcards, SM-2 spacing | A palace plus spacing, not tied to exploring |
| [LOCI — Memory Palace Trainer](https://queststoredb.com/game/loci-memory-palace-trainer-1262691056918468/) (Quest, Aug 2026, early access) | Place objects at landmarks, then recall them, with rising difficulty | A loci drill in a headset |
| [Librarium](https://mixed-news.com/en/new-quest-app-trains-your-memory-in-vr/) (Quest 2, 2022) | A 3D memory palace for flashcard decks such as test prep | A palace for given content, in a headset |
| [generative.fm](https://medium.com/@metalex9/making-generative-music-in-the-browser-bfb552a26b0b) | Generative music in the browser with Tone.js | The sound technique |
| [The Deep Sea](https://flowingdata.com/2019/12/05/scroll-scroll-scroll-through-the-depths-of-the-ocean/) (Neal Agarwal) | A scroll-down descent through the ocean | An earlier hook idea, a scroll-down descent |

## Decisions for you

Mark each row Approve, Change or Discuss. Once D1–D7 are marked I start building; D8 and D9 can wait.

| # | Decision | My recommendation | Other options | Your call |
| --- | --- | --- | --- | --- |
| D1 | Hook | The keeper who forgot: lite for Nov 4, the journal after; falling asleep becomes the dream question's entrance | The door that wasn't there; questions going dark |  |
| D2 | Guide | The Rabbit from your Dear T550 art, as text only for the test | No guide; the Rabbit plus a Fox who keeps the palace |  |
| D3 | Sound | Procedural, with Tone.js | AI-generated stems; a hybrid later |  |
| D4 | Palace | The Keep, with three wings that mirror the question | The round hall plus rooms; the current hall with better spots |  |
| D5 | Words and worlds | The question bank: dream for Nov 4, the 7 wave-1 questions by Dec 2, every door following the door rule | Forget and sky in the Nov 4 test too (+2 sessions); swap questions in or out of the bank |  |
| D6 | Test data | A results code pasted into your form; nothing stored online | The platform database, which makes the link organization-only |  |
| D7 | Scope for Nov 4 | The test build at about two sessions a day, cut in the order under Schedule, frozen at noon on Nov 3 | The floor build at one session a day; the full build at three |  |
| D8 | Ask-your-own-question mode | After Dec 4: it needs a Claude sign-in and runs on each viewer's own account | A demo for Dec 2 |  |
| D9 | One-line description | “An immersive learning tool for the web where you follow your curiosity from idea to idea, stepping into each one, and keep what you want to remember in a memory palace you build and walk through.” | Another wording you prefer |  |

## Sources

Immersion:

- Nunes, J. C., & Heimann, W. (2026). Why the best immersive experiences succeed. Harvard Business Review, July–August 2026, reprint R2604E (your PDF)

Memory:

- [Twomey & Kroneisen (2021), method of loci meta-analysis](https://journals.sagepub.com/doi/10.1177/1747021821993457)
- [Dresler et al. (2017), memory training, via ScienceDaily](https://www.sciencedaily.com/releases/2017/03/170308131236.htm)
- [Legge et al. (2012), virtual loci on a desktop](https://www.psych.ualberta.ca/~cml/papers/LeggEtal2012.pdf)
- [Bass & Oswald (2014), loci and proactive interference](https://pmc.ncbi.nlm.nih.gov/articles/PMC4116757/)
- [Bertsch et al. (2007), generation effect meta-analysis](https://mcdaniel97.github.io/Publications/Bertsch%20et%20al.%202007.pdf)
- [Murty et al. (2015), choosing and memory](https://davachilab.psychology.columbia.edu/sites/default/files/content/docs/The%20simple%20act%20of%20choosing%20influences%20declarative%20memory.pdf)
- [Zoller, Workman & Kroll (1989), the bizarre mnemonic](https://link.springer.com/article/10.3758/BF03334588)
- [Rowland (2014), testing effect meta-analysis](https://courseware.epfl.ch/assets/courseware/v1/fdde2f0aa590bf3b1324077a6bf1540c/asset-v1%3AEPFL%2BDEMO%2B2020%2Btype%40asset%2Bblock/Rowland2014-meta-analysis.pdf)
- [Cepeda et al. (2008), spacing and retention](https://www.evullab.org/pdf/CepedaVulRohrerWixtedPashler-PS-2008.pdf)
- [Rawson et al. (2018), successive relearning, via SecEd](https://www.sec-ed.co.uk/content/best-practice/a-teacher-s-guide-to-retrieval-practice-successive-relearning)
- [Nesbit & Adesope (2006), concept map meta-analysis](https://www.sfu.ca/~jcnesbit/research/nesbitadesope2006.htm)
- [McFadyen et al. (2021), doorways and forgetting](https://discovery-pp.ucl.ac.uk/10123784/1/s40359-021-00536-3.pdf)
- [Essoe et al. (2022), context, presence and VR learning](https://pmc.ncbi.nlm.nih.gov/articles/PMC9732332/)
- [Krokos et al. (2019), headset versus desktop recall, via UMD](https://umdrightnow.umd.edu/people-recall-information-better-through-virtual-reality-says-new-umd-study)
- [Makransky et al. (2019), more presence but less learning, via iMotions](https://imotions.com/blog/adding-immersive-virtual-reality-to-a-science-lab-simulation-causes-more-presence-but-less-learning)

Curiosity and navigation:

- [Gruber et al. (2014), curiosity and memory, via Neuroscience News](https://neurosciencenews.com/curiosity-memory-learning-neuroscience-1388/)
- [Kang et al. (2009), curiosity and recall](https://www.cmu.edu/dietrich/sds/docs/loewenstein/WickCandleLearning.pdf)
- [Lydon-Staley et al. (2021), hunters and busybodies, via EurekAlert](https://www.eurekalert.org/news-releases/616800)
- [Zhou et al. (2024), browsing styles across 50 countries, via EurekAlert](https://www.eurekalert.org/news-releases/1062753)
- [Amadieu et al. (2009), hypertext structure and disorientation](https://research.ou.nl/ws/files/1022307/Amadieu-etal_LI_2009.pdf)

Sound:

- [Moreno & Mayer (2000), music in multimedia lessons](https://tecfa.unige.ch/tecfa/teaching/methodo/Moreno_Mayer00.pdf)
- [Kämpfe et al. (2011), background music meta-analysis](https://www.gwern.net/doc/music/music-distraction/2011-kampfe.pdf)
- [Perham & Currie (2014), lyrics and reading](https://www.gwern.net/doc/music/music-distraction/2014-perham.pdf)
- [Smith (1985), background music as a context cue](https://scilit.com/publications/35f88f5e56e792724f5129882d761891)
- [Smith & Vela (2001), context-dependent memory meta-analysis](https://doi.org/10.3758/BF03196157)
- [Hendrix & Barfield (1996), spatial sound and presence](https://experts.umn.edu/en/publications/presence-in-virtual-environments-as-a-function-of-visual-and-audi/)
- [WCAG 1.4.2, Audio Control](https://www.w3.org/WAI/WCAG20/Understanding/audio-control)

Risks and planning:

- [Sundararajan & Adesope (2020), seductive details meta-analysis](https://inspire.acu.edu.au/articles/seductive-details)
- [Buehler et al. (1994), the planning fallacy](https://bear.warrington.ufl.edu/brenner/mar7588/Papers/buehler-et-al-1994.pdf)

Dream science for the worlds:

- [Revonsuo (2000), threat simulation theory](https://cambridge.org/core/journals/behavioral-and-brain-sciences/article/reinterpretation-of-dreams-an-evolutionary-hypothesis-of-the-function-of-dreaming/EE0E7DB39E361540D2DDA79C262EDA7E)
- [Walker & van der Helm (2009), sleep and emotional memory](https://walkerlab.berkeley.edu/reprints/WalkerVanDerHelm_PsychBull_2009.pdf)
- [Activation-synthesis hypothesis (Hobson & McCarley 1977), Wikipedia](https://en.wikipedia.org/wiki/Activation-synthesis_hypothesis)
- [The Interpretation of Dreams (Freud 1899), Wikipedia](https://en.wikipedia.org/wiki/Die_Traumdeutung)
- [Jouvet's cats, via IFLScience](https://www.iflscience.com/why-dont-we-act-out-our-dreams-we-found-out-when-we-zapped-cats-dorsal-pons-79368)
- [Baby sleep cycles, Sleep Foundation](https://www.sleepfoundation.org/baby-sleep/baby-sleep-cycle)
- [Meaidi et al. (2014), dreams of blind people](https://research.regionh.dk/en/publications/the-sensory-construction-of-dreams-and-nightmare-frequency-in-con/)

Tools and products:

- [Tone.js 15.1.22 on jsDelivr](https://cdn.jsdelivr.net/npm/tone@15.1.22/build/Tone.js)
- [generative.fm, how it is made](https://medium.com/@metalex9/making-generative-music-in-the-browser-bfb552a26b0b)
- [Lyria RealTime, Gemini API docs](https://ai.google.dev/gemini-api/docs/realtime-music-generation?hl=en)
- [Hole – Rabbit Hole Learning, App Store](https://apps.apple.com/us/app/hole-rabbit-hole-learning/id6756195992)
- [The Rabbit Hole](https://rabbitholeorg.org/)
- [WikiGalaxy, Engadget](https://www.engadget.com/2014-12-09-chrome-experiment-wikigalaxy.html)
- [WikiVerse, Hyperallergic](https://hyperallergic.com/exploring-the-art-galaxy-in-the-wikiverse-a-3-d-visualization-of-wikipedia)
- [Topos: AI Memory Palace, App Store](https://apps.apple.com/app/id6758406420)
- [LOCI — Memory Palace Trainer, Quest store listing](https://queststoredb.com/game/loci-memory-palace-trainer-1262691056918468/)
- [Librarium, Mixed News](https://mixed-news.com/en/new-quest-app-trains-your-memory-in-vr/)
- [The Deep Sea, FlowingData](https://flowingdata.com/2019/12/05/scroll-scroll-scroll-through-the-depths-of-the-ocean/)
