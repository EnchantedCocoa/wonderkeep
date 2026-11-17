// 월드의 아이디어 카드, 연결 단어, 스레드 목록, 질문 섬의 단어 문을 그리는 모듈
import { $ } from './env.js';
import { DOORS, NODES, PLACES, TYPE, WORLD, cardShown, live, threadsOf, worldsUnder } from './content.js';
import { isKept, state } from './store.js';
import { W } from './palace-scene.js';
import { track } from './log.js';
import { goTunnel } from './travel.js';
import { room } from './room.js';

export let cardOpen = false;
const seen = (id) => state.trail.includes(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// hovering a thread on the card lights its object in the world, and the other way round
function glowPortal(id, on) { const P = W && W.portals.find((o) => o.id === id); if (P) P.pick.userData.hover(on); }
function threadButton(t, label) {
  const b = el('button', 'thread'); b.type = 'button'; b.dataset.to = t.to;
  const ty = TYPE[t.type]; b.append(el('span', 'ty', `${ty.icon} ${ty.word}`), el('span', 'tz', label || t.tease));
  if (seen(t.to)) b.append(el('span', 'seen', `Seen: ${NODES[t.to].title}`));
  b.addEventListener('pointerenter', () => glowPortal(t.to, true)); b.addEventListener('pointerleave', () => glowPortal(t.to, false));
  b.addEventListener('focus', () => glowPortal(t.to, true)); b.addEventListener('blur', () => glowPortal(t.to, false));
  b.addEventListener('click', () => goTunnel(t.to, 'object'));
  return b;
}
// the card's text, with its linked words as buttons
function cardText(id) {
  const p = $('#wcText'); p.textContent = '';
  const text = NODES[id].text, links = cardShown(id) ? WORLD[id].links.filter((l) => live(l.to) && text.includes(l.term)) : [];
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
// the question island: the question's words are doors
export let pulled = null;
function renderIsland() {
  const q = $('#qText'); q.textContent = '';
  const words = Object.fromEntries(DOORS.map((d) => [d.word, d]));
  NODES.root.title.split(/(\s+|\?)/).filter(Boolean).forEach((part) => {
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
  const id = state.current, root = id === 'root';
  $('#worldcard').classList.toggle('island', root); $('#worldcard').hidden = !cardOpen;
  $('#wcPlace').textContent = PLACES[id]; $('#wcTitle').textContent = NODES[id].title;
  $('#islandBox').hidden = !root; $('#cardBox').hidden = root;
  if (root) { renderIsland(); return; }
  cardText(id);
  $('#wcDraft').hidden = cardShown(id);
  const ul = $('#wcThreads'); ul.textContent = '';
  threadsOf(id).forEach((t) => { const li = el('li'); li.append(threadButton(t)); ul.append(li); });
  $('#wcFind').textContent = isKept(id) ? 'You kept this idea.' : 'Glowing things in this place lead on too.';
  // the way on shows only once the room is done; Continue gets you there from the card
  const stage = room && room.stage, leaving = stage === 'leave';
  ['#wcThreadsTitle', '#wcThreads', '#wcFind'].forEach((q) => ($(q).hidden = !leaving));
  $('#btnContinue').hidden = stage !== 'read';
}
export function setCardOpen(on) {
  cardOpen = on; $('#worldcard').hidden = !on;
  const t = $('#btnCard'); if (t) { t.textContent = on ? 'Hide card' : 'Show idea card'; t.setAttribute('aria-expanded', String(on)); }
  window.dispatchEvent(new CustomEvent('card', { detail: on }));
}
