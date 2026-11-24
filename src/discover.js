// Hotspots in a place (discoveries that write the idea into the keeper's journal, the thing you can try) and the journal page, whose underlined words are the doors on
import { $ } from './env.js';
import { NODES, PLACES, TYPE, WORLD, cardShown, live, threadTo } from './content.js';
import { camera } from './renderer.js';
import { W } from './palace-scene.js';
import { isSeen, state } from './store.js';
import { track } from './log.js';
import { room } from './room.js';
import { goTunnel } from './travel.js';
import { setCardOpen } from './card.js';
import { refreshUI } from './ui.js';

// spots: { id, kind: 'discover' | 'try' | 'branch', at: Vector3 (world), tip, chip (a short label above the tip), act(), el }
export let spots = [];
let found = new Set();
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const linesOf = (id) => (WORLD[id] && WORLD[id].discoveries) || [];
export const foundAll = () => { const ds = linesOf(state.current); return ds.length > 0 && ds.every((d) => found.has(d.id)); };
export const isFound = (id) => found.has(id);

// a room module adds its spots while it builds; the discovery's tip and line come from the content file
export function addSpot(s) {
  const d = linesOf(W && W.id).find((x) => x.id === s.id);
  const spot = { kind: 'discover', tip: d ? d.tip : '', ...s };
  const b = el('button', `hot hot-${spot.kind}${spot.below ? ' hot-below' : ''}`); b.type = 'button'; b.dataset.spot = spot.id;
  b.setAttribute('aria-label', spot.chip ? `${spot.chip}: ${spot.tip}` : spot.tip);
  const tip = el('span', 'hot-tip'); if (spot.chip) tip.append(el('span', 'hot-chip', spot.chip)); tip.append(spot.tip);
  b.append(el('span', 'hot-mark'), tip);
  b.addEventListener('click', (e) => { e.stopPropagation(); activate(spot.id); });
  b.addEventListener('pointerdown', (e) => e.stopPropagation()); // a click on a spot is not the start of a look-around drag
  $('#hots').append(b); spot.el = b; spots.push(spot);
  return spot;
}
export function activate(id) {
  const s = spots.find((x) => x.id === id); if (!s || (!(W && W.fork) && (!room || room.stage !== 'explore'))) return;
  if (s.act) s.act();
  if (s.kind === 'discover') discover(id);
}
// marks a discovery found and writes its line into the journal
export function discover(id) {
  if (found.has(id) || !linesOf(state.current).some((d) => d.id === id)) return;
  found.add(id); track('discover', { world: state.current, id });
  spots.filter((x) => x.id === id).forEach((x) => { x.el.hidden = true; }); // gone at once, not on the next frame
  renderPage(id); refreshUI();
}
// called when a place (or the fork) is built: clears the last place's spots and journal
export function resetSpots(placeId) {
  spots = []; found = new Set(); $('#hots').textContent = '';
  renderPage();
}
// keeps each spot over its object on screen; hidden when behind the camera, off screen, or while you try something
const v = new THREE.Vector3();
export function positionSpots() {
  const busy = W && W.fork ? false : !room || room.stage !== 'explore', w = innerWidth, h = innerHeight; // the fork has no room; its tunnels are always up
  for (const s of spots) {
    const hide = busy || found.has(s.id);
    v.copy(s.at).project(camera);
    const off = hide || v.z > 1 || v.x < -0.98 || v.x > 0.98 || v.y < -0.95 || v.y > 0.95;
    s.el.hidden = off;
    if (!off) s.el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
  }
}

/* ------------------------------------------------------------------ the page: place name, the idea, and the keeper's journal, whose words lead on */
// a word that is a door: its question on hover or focus, its thread type, and whether you have been there
function wordDoor(term, to) {
  const th = threadTo(state.current, to), ty = TYPE[th ? th.type : 'leap'], been = isSeen(to);
  const b = el('button', 'word' + (been ? ' been' : ''), term); b.type = 'button'; b.dataset.to = to;
  const q = th ? th.tease : NODES[to].title;
  b.setAttribute('aria-label', `${term}: ${ty.word.toLowerCase()}, ${q}${been ? ` (been: ${NODES[to].title})` : ''}`);
  b.append(el('span', 'wtip', `${ty.icon} ${ty.word}: ${q}${been ? ` Been there: ${NODES[to].title}.` : ''}`));
  b.addEventListener('click', () => { track('word_door', { from: state.current, to, term }); goTunnel(to, 'link'); });
  return b;
}
// text with its door words made into buttons; doors is [{ term, to }], each term marked once, in order
function linkedText(box, text, doors) {
  const marks = doors.filter((d) => live(d.to) && d.to !== state.current && text.includes(d.term)).map((d) => ({ d, at: text.indexOf(d.term) })).sort((a, b) => a.at - b.at);
  let i = 0;
  for (const { d, at } of marks) { if (at < i) continue; box.append(text.slice(i, at), wordDoor(d.term, d.to)); i = at + d.term.length; }
  box.append(text.slice(i));
}
export function renderPage(justFound) {
  const id = state.current, box = $('#page');
  if (!id || id === 'root' || !WORLD[id] || (W && W.fork)) { box.hidden = true; return; }
  box.hidden = false;
  const w = WORLD[id], ds = linesOf(id), full = ds.length && ds.every((d) => found.has(d.id));
  $('#pagePlace').textContent = PLACES[id]; $('#pageTitle').textContent = NODES[id].title;
  // a place with things to find starts with a prompt; a place without them yet shows its card, with its words as doors
  const line = $('#pageLine'); line.textContent = '';
  if (ds.length) line.textContent = 'Look around. Things here hold the idea.';
  else linkedText(line, NODES[id].text, cardShown(id) ? w.links : []);
  line.hidden = !!full;
  const ol = $('#pageLines'); ol.textContent = '';
  ds.filter((d) => found.has(d.id)).forEach((d) => { const li = el('li', d.id === justFound ? 'new' : ''); linkedText(li, d.line, d.doors || []); ol.append(li);
    li.addEventListener('animationend', () => li.classList.remove('new')); // the writing-in clip would cut off a word's tip
  });
  const left = ds.filter((d) => !found.has(d.id)).length;
  $('#pageLeft').textContent = !ds.length ? 'Underlined words lead on. Or dig on to see every tunnel from here.' : left ? `${left === ds.length ? 'Nothing' : ds.length - left + ' of ' + ds.length} found. ${left === 1 ? 'One more thing' : left + ' things'} to find here. Underlined words lead on.` : 'The page is full. Keep this place if you want to remember it, or follow an underlined word.';
  $('#btnFullCard').hidden = !ds.length;
}
$('#btnFullCard').addEventListener('click', () => setCardOpen(true));
