// Hotspots in a place: discoveries that write the idea into the keeper's journal, the thing you can try, and the doors on
import { $ } from './env.js';
import { NODES, PLACES, WORLD } from './content.js';
import { camera } from './renderer.js';
import { W } from './palace-scene.js';
import { state } from './store.js';
import { track } from './log.js';
import { room } from './room.js';
import { goTunnel } from './travel.js';
import { setCardOpen } from './card.js';
import { refreshUI } from './ui.js';

// spots: { id, kind: 'discover' | 'try' | 'door', at: Vector3 (world), tip, act(), el }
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
  const b = el('button', `hot hot-${spot.kind}`); b.type = 'button'; b.dataset.spot = spot.id;
  b.setAttribute('aria-label', spot.tip); b.append(el('span', 'hot-mark'), el('span', 'hot-tip', spot.tip));
  b.addEventListener('click', (e) => { e.stopPropagation(); activate(spot.id); });
  b.addEventListener('pointerdown', (e) => e.stopPropagation()); // a click on a spot is not the start of a look-around drag
  $('#hots').append(b); spot.el = b; spots.push(spot);
  return spot;
}
export function activate(id) {
  const s = spots.find((x) => x.id === id); if (!s || !room || room.stage !== 'explore') return;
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
// called by the room when it builds: the doors on become spots too, so they can be reached by keyboard
export function resetSpots(placeId) {
  spots = []; found = new Set(); $('#hots').textContent = '';
  if (!placeId || placeId === 'root') { renderPage(); return; }
}
export function addDoorSpots() {
  (W ? W.portals : []).forEach((P) => {
    const t = P.pick.userData.pick;
    addSpot({ id: 'door:' + P.id, kind: 'door', at: P.pick.position.clone(), tip: `${t.tease} (${NODES[P.id].title})`, act: () => goTunnel(P.id, 'object') });
  });
  renderPage();
}
// keeps each spot over its object on screen; hidden when behind the camera, off screen, or while you try something
const v = new THREE.Vector3();
export function positionSpots() {
  const busy = !room || room.stage !== 'explore', w = innerWidth, h = innerHeight;
  for (const s of spots) {
    const hide = busy || (s.kind !== 'door' && found.has(s.id));
    v.copy(s.at).project(camera);
    const off = hide || v.z > 1 || v.x < -0.98 || v.x > 0.98 || v.y < -0.95 || v.y > 0.95;
    s.el.hidden = off;
    if (!off) s.el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
  }
}

/* ------------------------------------------------------------------ the page: place name, the idea in a line, and the keeper's journal */
const wordsIn = (s) => s.trim().split(/\s+/).length;
export function renderPage(justFound) {
  const id = state.current, box = $('#page');
  if (!id || id === 'root' || !WORLD[id]) { box.hidden = true; return; }
  box.hidden = false;
  const w = WORLD[id], ds = linesOf(id), text = NODES[id].text;
  $('#pagePlace').textContent = PLACES[id]; $('#pageTitle').textContent = NODES[id].title;
  // a short glimpse card is the whole idea, so it shows in full; a longer card waits behind its summary
  const short = !ds.length && wordsIn(text) <= 75;
  const full = ds.length && ds.every((d) => found.has(d.id));
  $('#pageLine').textContent = short ? text : (ds.length ? 'Look around. Things here hold the idea.' : w.summary || '');
  $('#pageLine').hidden = !!full;
  const ol = $('#pageLines'); ol.textContent = '';
  ds.filter((d) => found.has(d.id)).forEach((d) => { const li = el('li', d.id === justFound ? 'new' : '', d.line); ol.append(li); });
  const left = ds.filter((d) => !found.has(d.id)).length;
  $('#pageLeft').textContent = !ds.length ? '' : left ? `${left === ds.length ? 'Nothing' : ds.length - left + ' of ' + ds.length} found. ${left === 1 ? 'One more thing' : left + ' things'} to find here.` : 'The page is full. Keep this place if you want to remember it.';
  $('#btnFullCard').hidden = short;
}
$('#btnFullCard').addEventListener('click', () => setCardOpen(true));
