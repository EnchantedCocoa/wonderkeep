// The idea card (text, linked words, the doors on), and the question in the hall whose words are doors
import { $ } from './env.js';
import { DOORS, JOURNEY, NODES, PLACES, TYPE, WORLD, acrossOf, cardShown, live, threadsOf, worldsUnder } from './content.js';
import { isKept, isSeen, state } from './store.js';
import { W } from './palace-scene.js';
import { track } from './log.js';
import { goTunnel, surface } from './travel.js';
import { switchQuestion } from './hook.js';

export let cardOpen = false;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const ORDER = { deeper: 0, sideways: 1, leap: 2 };
// doors on from a place: only to places not seen yet, deeper first, then sideways, then leaps, at most three
export const doorsFrom = (id) => threadsOf(id).filter((t) => !isSeen(t.to)).sort((a, b) => ORDER[a.type] - ORDER[b.type]).slice(0, 3);
// the places this one leads to that you have already been to
export const seenFrom = (id) => threadsOf(id).filter((t) => isSeen(t.to) && t.to !== id);

// hovering a thread on the card lights its object in the world, and the other way round
function glowPortal(id, on) { const P = W && W.portals.find((o) => o.id === id); if (P) P.pick.userData.hover(on); }
function threadButton(t, label) {
  const b = el('button', 'thread'); b.type = 'button'; b.dataset.to = t.to;
  const ty = TYPE[t.type]; b.append(el('span', 'ty', `${ty.icon} ${ty.word}`), el('span', 'tz', label || t.tease));
  if (isSeen(t.to)) b.append(el('span', 'seen', `Seen: ${NODES[t.to].title}`));
  b.addEventListener('pointerenter', () => glowPortal(t.to, true)); b.addEventListener('pointerleave', () => glowPortal(t.to, false));
  b.addEventListener('focus', () => glowPortal(t.to, true)); b.addEventListener('blur', () => glowPortal(t.to, false));
  b.addEventListener('click', () => goTunnel(t.to, t.type === 'door' ? 'door' : 'object'));
  return b;
}
// the card's text, with its linked words as buttons; a word linking to a seen place stays plain text
function cardText(id) {
  const p = $('#wcText'); p.textContent = '';
  const text = NODES[id].text, links = cardShown(id) ? WORLD[id].links.filter((l) => live(l.to) && !isSeen(l.to) && text.includes(l.term)) : [];
  const marks = links.map((l) => ({ l, at: text.indexOf(l.term) })).sort((a, b) => a.at - b.at);
  let i = 0;
  for (const { l, at } of marks) {
    if (at < i) continue;
    p.append(text.slice(i, at));
    const b = el('button', 'link', l.term); b.type = 'button'; b.title = `${TYPE[l.type].word}: ${NODES[l.to].title}`;
    b.setAttribute('aria-label', `${l.term}, ${TYPE[l.type].word.toLowerCase()} thread to ${NODES[l.to].title}`);
    b.addEventListener('click', () => goTunnel(l.to, 'link')); p.append(b); i = at + l.term.length;
  }
  p.append(text.slice(i));
}
// the question in the hall: its words are doors, and each lists every place behind it
export let pulled = null;
export function renderIsland() {
  const q = $('#qText'); q.textContent = '';
  // the dream question: the words are not doors; the well in the floor is the way in
  if (JOURNEY) { q.textContent = NODES.root.title; $('#qOpens').textContent = 'The well in the middle of the floor goes down into the question. Jump in to explore, and bring back a keepsake from each place. Then walk the Keep to see what you remember.'; $('#qWorlds').textContent = ''; return; }
  const words = Object.fromEntries(DOORS.map((d) => [d.word, d]));
  // door words can be phrases ("Mona Lisa", "still stand"), so split on the door words themselves, longest first
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), re = new RegExp(`\\b(${DOORS.map((d) => d.word).sort((a, b) => b.length - a.length).map(esc).join('|')})\\b`);
  NODES.root.title.split(re).filter(Boolean).forEach((part) => {
    const d = words[part];
    if (!d) { q.append(part); return; }
    const b = el('button', 'door', part); b.type = 'button'; b.setAttribute('aria-expanded', String(pulled === part)); b.setAttribute('aria-describedby', 'qOpens');
    const show = () => showDoor(part); b.addEventListener('pointerenter', show); b.addEventListener('focus', show);
    b.addEventListener('click', () => { pulled = part; (state.pulled ||= []).includes(part) || state.pulled.push(part); track('word_pull', { word: part }); renderIsland(); showDoor(part); });
    q.append(b);
  });
  showDoor(pulled);
}
function showDoor(word) {
  const d = DOORS.find((x) => x.word === word), ul = $('#qWorlds'); ul.textContent = '';
  $('#qOpens').textContent = d ? `${word}: ${d.opens}` : 'Each glowing word is a door. Point at one to see the question it opens.';
  $('#qText').querySelectorAll('.door').forEach((b) => b.classList.toggle('on', b.textContent === word));
  if (!d) return;
  worldsUnder(word).forEach((w) => { const li = el('li'); li.append(threadButton({ to: w.id, type: 'door', tease: w.tease })); ul.append(li); });
}
export function renderCard() {
  const id = state.current; if (id === 'root') return; // the hall has no card
  $('#worldcard').hidden = !cardOpen;
  $('#wcPlace').textContent = PLACES[id]; $('#wcTitle').textContent = NODES[id].title;
  cardText(id);
  $('#wcDraft').hidden = cardShown(id);
  const ul = $('#wcThreads'); ul.textContent = '';
  const doors = doorsFrom(id), been = seenFrom(id);
  doors.forEach((t) => { const li = el('li'); li.append(threadButton(t)); ul.append(li); });
  const a = acrossOf(id);
  if (a) {
    const li = el('li'), b = el('button', 'thread across'); b.type = 'button'; b.dataset.q = a.q; b.dataset.to = a.to;
    b.append(el('span', 'ty', `${TYPE.across.icon} ${TYPE.across.word}`), el('span', 'tz', a.tease), el('span', 'seen', a.text));
    b.addEventListener('click', () => { track('across', { from: id, q: a.q, to: a.to }); switchQuestion(a.q, a.to); });
    li.append(b); ul.append(li);
  }
  if (!doors.length) { const li = el('li'), b = el('button', 'btn primary', 'Surface'); b.type = 'button'; b.id = 'btnSurface'; b.addEventListener('click', surface); li.append(b, el('p', 'small', 'Every door from here leads somewhere you have been. Surface to the map to find a place still dark.')); ul.append(li); }
  $('#wcBeen').textContent = been.length ? `You have been to: ${been.map((t) => NODES[t.to].title).join(', ')}.` : '';
  $('#wcFind').textContent = isKept(id) ? 'You kept this idea.' : doors.length ? 'Glowing things in this place lead on too.' : '';
  $('#btnContinue').hidden = true; // the way on is always open now: doors are in the room and on the card
}
export function setCardOpen(on) {
  cardOpen = on; $('#worldcard').hidden = !on;
  const t = $('#btnCard'); if (t) { t.textContent = on ? 'Hide card' : 'Show idea card'; t.setAttribute('aria-expanded', String(on)); }
  window.dispatchEvent(new CustomEvent('card', { detail: on }));
}
$('#btnCardClose').addEventListener('click', () => setCardOpen(false));
