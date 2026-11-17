// Loads content/dream.json, glimpses.json and questions.json, and exports the places, doors, threads and teasers
const load = async (f) => {
  const res = await fetch(new URL(`../content/${f}`, import.meta.url));
  if (!res.ok) throw new Error(`content/${f}: HTTP ${res.status}`);
  return res.json();
};
const [dream, glimpses, bank, fallback, sound] = await Promise.all([load('dream.json'), load('glimpses.json'), load('questions.json'), load('nodes.json'), load('sound.json')]);

// ?drafts shows cards whose claims are not checked yet, for review only
export const DRAFTS = new URLSearchParams(location.search).has('drafts');
export const BANK = bank.questions;
export const SOUND = sound.palettes;
export const Q = BANK.find((q) => q.id === dream.question);
export const QUESTION = Q.text;
export const DOORS = Q.doors; // [{ word, opens }]
const info = Object.fromEntries(bank.dreamWorlds.worlds.map((w) => [w.id, w]));
const G = Object.fromEntries(glimpses.glimpses.map((g) => [g.id, g]));
// a place's teaser: the glimpse card's own, else the question bank's
const teaseOf = (id) => (G[id] ? G[id].tease : info[id] ? info[id].teaser : '');
// a new glimpse takes the same shape as a place in dream.json: one painted frame, a short card, one or two doors, no prediction
const asWorld = (g) => ({
  id: g.id, word: g.word, title: g.title, place: g.place, tier: 'glimpse', card: g.card, summary: g.keyPoints[0],
  keyPoints: g.keyPoints.map((text) => ({ text })), links: [], props: [], keyTerms: [],
  threads: g.doors.map((d) => ({ to: d.to, type: d.type, tease: teaseOf(d.to) })),
  claims: g.claims, checked: g.claims.every((c) => c.checked),
});
export const WORLD = Object.fromEntries([...dream.worlds.map((w) => [w.id, w]), ...glimpses.glimpses.map((g) => [g.id, asWorld(g)])]);
export const live = (id) => id === 'root' || !!WORLD[id];

// the places under a door word, in the question bank's order
export const worldsUnder = (word) => bank.dreamWorlds.worlds.filter((w) => w.door === word && WORLD[w.id]).map((w) => ({ ...WORLD[w.id], tease: teaseOf(w.id) }));
// From the hall (root) every place is a door, under its word, in door-word order.
export function threadsOf(id) {
  if (id === 'root') return DOORS.flatMap((d) => worldsUnder(d.word).map((w) => ({ to: w.id, type: 'door', word: d.word, tease: w.tease })));
  return WORLD[id].threads.filter((t) => live(t.to));
}
export const threadTo = (from, to) => threadsOf(from).find((t) => t.to === to) || null;
export const cardShown = (id) => id !== 'root' && (WORLD[id].checked || DRAFTS);

export const NODES = { root: { title: dream.island.title, text: dream.island.text, next: threadsOf('root').map((t) => t.to), images: fallback.nodes.root.images } };
export const PLACES = { root: dream.island.place };
for (const w of Object.values(WORLD)) {
  NODES[w.id] = { title: w.title, text: cardShown(w.id) ? w.card : fallback.nodes[w.id].text, next: threadsOf(w.id).map((t) => t.to), images: w.props.map((p) => p.img) };
  PLACES[w.id] = w.place;
}
export const TYPE = { deeper: { icon: '↓', word: 'Deeper' }, sideways: { icon: '↔', word: 'Sideways' }, leap: { icon: '↗', word: 'Leap' }, door: { icon: '→', word: 'Door' } };
