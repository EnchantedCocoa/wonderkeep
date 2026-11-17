// content/dream.json과 questions.json을 불러와 월드, 문, 스레드, 소품을 내보내는 모듈
const load = async (f) => {
  const res = await fetch(new URL(`../content/${f}`, import.meta.url));
  if (!res.ok) throw new Error(`content/${f}: HTTP ${res.status}`);
  return res.json();
};
const [dream, bank, fallback, sound] = await Promise.all([load('dream.json'), load('questions.json'), load('nodes.json'), load('sound.json')]);

// ?drafts shows cards whose claims are not checked yet, for review only
export const DRAFTS = new URLSearchParams(location.search).has('drafts');
export const BANK = bank.questions;
export const SOUND = sound.palettes;
export const Q = BANK.find((q) => q.id === dream.question);
export const QUESTION = Q.text;
export const DOORS = Q.doors; // [{ word, opens }]
export const WORLD = Object.fromEntries(dream.worlds.map((w) => [w.id, w]));
const info = Object.fromEntries(bank.dreamWorlds.worlds.map((w) => [w.id, w]));
export const live = (id) => id === 'root' || !!WORLD[id];

export const worldsUnder = (word) => dream.worlds.filter((w) => w.word === word).map((w) => ({ ...w, tease: info[w.id].teaser }));
// From the hall (root) every place is a door, under its word, in door-word order.
export function threadsOf(id) {
  if (id === 'root') return DOORS.flatMap((d) => worldsUnder(d.word).map((w) => ({ to: w.id, type: 'door', word: d.word, tease: w.tease })));
  return WORLD[id].threads.filter((t) => live(t.to));
}
export const threadTo = (from, to) => threadsOf(from).find((t) => t.to === to) || null;
export const cardShown = (id) => id !== 'root' && (WORLD[id].checked || DRAFTS);

export const NODES = { root: { title: dream.island.title, text: dream.island.text, next: threadsOf('root').map((t) => t.to), images: fallback.nodes.root.images } };
export const PLACES = { root: dream.island.place };
for (const w of dream.worlds) {
  NODES[w.id] = { title: w.title, text: cardShown(w.id) ? w.card : fallback.nodes[w.id].text, next: threadsOf(w.id).map((t) => t.to), images: w.props.map((p) => p.img) };
  PLACES[w.id] = w.place;
}
export const TYPE = { deeper: { icon: '↓', word: 'Deeper' }, sideways: { icon: '↔', word: 'Sideways' }, leap: { icon: '↗', word: 'Leap' }, door: { icon: '→', word: 'Door' } };
