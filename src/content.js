// Loads the active question's places (dream.json and glimpses.json, or content/questions/<id>.json) and exports the places, doors, threads and teasers
import { JOURNEY_QS, setJourneyQ } from './journey.js';

const load = async (f) => {
  const res = await fetch(new URL(`../content/${f}`, import.meta.url));
  if (!res.ok) throw new Error(`content/${f}: HTTP ${res.status}`);
  return res.json();
};
const [dream, glimpses, bank, fallback, sound, halls, story] = await Promise.all([load('dream.json'), load('glimpses.json'), load('questions.json'), load('nodes.json'), load('sound.json'), load('halls.json'), load('story.json')]);

// ?drafts shows cards whose claims are not checked yet, for review only
export const DRAFTS = new URLSearchParams(location.search).has('drafts');
export const BANK = bank.questions;
export const SOUND = sound.palettes;
// the question on the shelf you last picked: ?q=<id> wins, then the saved choice, then the dream question
export const QUESTION_KEY = 'wonderkeep:question';
const asked = new URLSearchParams(location.search).get('q') || (() => { try { return localStorage.getItem(QUESTION_KEY); } catch (e) { return null; } })();
export const Q = BANK.find((q) => q.id === asked) || BANK.find((q) => q.id === dream.question);
export const QID = Q.id, IS_DREAM = QID === dream.question;
// the dream question and five others are played as experiment scenes and the Keep (scenes/, keepwalk.js); ?classic keeps the old places and word doors
export const JOURNEY = JOURNEY_QS.includes(QID) && !new URLSearchParams(location.search).has('classic');
setJourneyQ(QID);
export const QUESTION = Q.text;
export const DOORS = Q.doors; // [{ word, opens }]
export const HALL = { ...halls.default, ...(halls[QID] || {}) }; // the hall's colours for this question
const own = IS_DREAM ? null : await load(`questions/${QID}.json`);

const info = Object.fromEntries(bank.dreamWorlds.worlds.map((w) => [w.id, w]));
const G = Object.fromEntries((IS_DREAM ? glimpses.glimpses : own.places).map((g) => [g.id, g]));
// a place's teaser: the glimpse card's own, else the question bank's
const teaseOf = (id) => (G[id] ? G[id].tease : info[id] ? info[id].teaser : '');
// a glimpse takes the same shape as a place in dream.json: one painted frame, a short card, one or two doors, no prediction
const asWorld = (g) => ({
  id: g.id, word: g.word, title: g.title, place: g.place, tier: 'glimpse', frame: !!g.frame, card: g.card, summary: g.keyPoints[0],
  keyPoints: g.keyPoints.map((text) => ({ text })), links: g.doors.filter((d) => d.term).map((d) => ({ term: d.term, to: d.to, type: d.type })), props: [], keyTerms: [],
  threads: g.doors.map((d) => ({ to: d.to, type: d.type, tease: teaseOf(d.to) })),
  claims: g.claims, checked: g.claims.every((c) => c.checked), across: g.across || null,
});
export const WORLD = IS_DREAM
  ? Object.fromEntries([...dream.worlds.map((w) => [w.id, w]), ...glimpses.glimpses.map((g) => [g.id, asWorld(g)])])
  : Object.fromEntries(own.places.map((g) => [g.id, asWorld(g)]));
export const live = (id) => id === 'root' || !!WORLD[id];
// the painted places (the storybook screen), for the dream question only for now
export const STORY = IS_DREAM ? Object.fromEntries(Object.entries(story.places).filter(([id]) => WORLD[id])) : {};

// the places under a door word: the question bank's order for dreams, the file's order for the others
const order = IS_DREAM ? bank.dreamWorlds.worlds.map((w) => [w.id, w.door]) : own.places.map((p) => [p.id, p.word]);
export const worldsUnder = (word) => order.filter(([id, w]) => w === word && WORLD[id]).map(([id]) => ({ ...WORLD[id], tease: teaseOf(id) }));
// From the hall (root) every place is a door, under its word, in door-word order.
export function threadsOf(id) {
  if (id === 'root') return DOORS.flatMap((d) => worldsUnder(d.word).map((w) => ({ to: w.id, type: 'door', word: d.word, tease: w.tease })));
  return WORLD[id].threads.filter((t) => live(t.to));
}
export const threadTo = (from, to) => threadsOf(from).find((t) => t.to === to) || null;
// a door from a place into another question's place: { q, to, tease, text } with text the other question, or null
export const acrossOf = (id) => { const a = WORLD[id] && WORLD[id].across, q = a && BANK.find((x) => x.id === a.q); return q ? { ...a, text: q.text } : null; };
export const cardShown = (id) => id !== 'root' && (WORLD[id].checked || DRAFTS);

const island = IS_DREAM ? dream.island : { title: Q.text, place: own.island.place || 'The Keep', text: own.island.text };
export const NODES = { root: { title: island.title, text: island.text, next: threadsOf('root').map((t) => t.to), images: fallback.nodes.root.images } };
export const PLACES = { root: island.place };
for (const w of Object.values(WORLD)) {
  NODES[w.id] = { title: w.title, text: cardShown(w.id) || !fallback.nodes[w.id] ? w.card : fallback.nodes[w.id].text, next: threadsOf(w.id).map((t) => t.to), images: w.props.map((p) => p.img) };
  PLACES[w.id] = w.place;
}
export const TYPE = { deeper: { icon: '↓', word: 'Deeper' }, sideways: { icon: '↔', word: 'Sideways' }, leap: { icon: '↗', word: 'Leap' }, across: { icon: '⇢', word: 'Another question' }, door: { icon: '→', word: 'Door' } };
