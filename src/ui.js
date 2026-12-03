// 상태 메시지, 패널, 버튼, 길 표시(breadcrumb), 가방 목록 등 HUD 갱신
import { $ } from './env.js';
import { JOURNEY, NODES } from './content.js';
import { DEMO, EMPTY, demo, fresh, isKept, state } from './store.js';
import { inVR } from './renderer.js';
import { W } from './palace-scene.js';
import { back, climb, goTunnel, home, jumpIn, mode, openFork } from './travel.js';
import { load as journey, reset as resetJourney } from './journey.js';
import { startWalk } from './keepwalk.js';
import { closeMap, mapOpen, openMap } from './map.js';
import { keep, openKeep, sentenceCount, unkeep } from './keep.js';
import { endRecall, recall, renderRecall, startRecall, statusEl } from './recall.js';
import { askConsent, closeDialog, loadPalaceCode, replaceState, showPalaceCode } from './test.js';
import { annotOn, setAnnotate } from './annotate.js';
import { enterVR } from './xr.js';
import { hook, openShelf, startHook } from './hook.js';
import { room } from './room.js';
import { replayTutorial } from './coach.js';
import { foundAll } from './discover.js';

export function toggleHints() { if (!W) return; W.hint = !W.hint; renderActions(); say(W.hint ? 'Hints on: every path from here glows.' : defaultMsg()); }
export let baseMsg = '', hoverMsg = '';
export function say(t) { baseMsg = t; statusEl.textContent = hoverMsg || baseMsg; }
export function refreshStatus() { statusEl.textContent = hoverMsg || baseMsg; }
function defaultMsg() {
  if (mode === 'burrow' && W && W.fork) return `Pick a tunnel: each follows a different question from ${NODES[state.current].title}. Back returns you there.`;
  if (mode === 'burrow' && room && room.stage !== 'explore') return 'Trying it out. When it is done, the room is yours again.';
  if (mode === 'burrow') return 'Drag to look around and tap the glowing marks. Underlined words lead on, or dig on to see every tunnel from here.';
  if (mode === 'recall' || mode === 'keep') return '';
  if (JOURNEY) return journey().placed.length ? `Jump into the well: ${WELL_SUB.toLowerCase()} Walk the Keep: ${WALK_SUB.toLowerCase()}` : `The well in the middle of the floor goes down into the question. Jump in to explore, and bring back a keepsake from each place.`;
  if (state.kept.length) return 'Your kept places stand as doorways along the lantern route. Pick a word of the question to go on, or start a recall walk.';
  return 'Each glowing word of the question is a door. Point at one to see the places behind it.';
}
// the breadcrumb: the thread from the question down to here, with a depth meter
export function renderTrail() {
  const ol = $('#trailList'); ol.innerHTML = '';
  const t = state.path, max = window.innerWidth < 760 ? 2 : 5, start = Math.max(0, t.length - max);
  if (start > 0) { const li = document.createElement('li'); li.className = 'more'; li.innerHTML = '<span>\u2026</span>'; ol.appendChild(li); }
  t.slice(start).forEach((id, k, arr) => {
    const li = document.createElement('li'), last = k === arr.length - 1;
    const s = document.createElement(last || mode !== 'burrow' ? 'span' : 'button'); s.textContent = NODES[id].title;
    if (!last && mode === 'burrow') { s.type = 'button'; s.addEventListener('click', () => { state.path.length = start + k + 2; goTunnel(id, 'back'); }); }
    li.appendChild(s); if (last) li.setAttribute('aria-current', 'step'); ol.appendChild(li);
  });
  const d = t.length - 1; $('#depth').textContent = d ? `Depth ${d}` : 'At the question'; $('#depth').dataset.d = Math.min(d, 6);
}
// the Kept list: each place with your sentence, and a way to remove it
function renderKept() {
  $('#kept').hidden = mode === 'recall' || JOURNEY; // during the walk the list would give the answers away; the dream question keeps things at spots instead
  const ul = $('#keptList'); ul.innerHTML = ''; const n = state.kept.length; $('#kept').classList.toggle('empty-kept', !n);
  $('#keptCount').textContent = n ? String(n) : ''; $('#keptEmpty').hidden = n > 0;
  state.kept.forEach((k) => {
    const li = document.createElement('li'); li.className = 'item';
    const t = document.createElement('span'), nm = document.createElement('span'), ht = document.createElement('span');
    nm.className = 'nm'; nm.textContent = NODES[k.world].title; ht.className = 'ht'; ht.textContent = k.sentence || 'No line of your own yet.'; t.append(nm, ht);
    const rm = button('Remove', 'small quiet', () => unkeep(k.world)); rm.setAttribute('aria-label', `Remove ${NODES[k.world].title}`); rm.disabled = mode === 'recall';
    li.append(t, rm); ul.appendChild(li);
  });
}
function button(label, cls, onClick, id) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (cls || ''); b.textContent = label; if (id) b.id = id; b.addEventListener('click', onClick); return b; }
// a short plain line under a button that names a story idea; screen readers hear it as the button's description
const WELL_SUB = 'Go down into the question and explore. Bring back a keepsake from each place.';
const WALK_SUB = 'Go round the keepsakes you’ve placed and see what you remember.';
function explained(b, sub) {
  const label = b.textContent, sp = document.createElement('span'); sp.className = 'sub'; sp.id = b.id + 'Sub'; sp.textContent = sub;
  b.setAttribute('aria-label', label); b.setAttribute('aria-describedby', sp.id); b.classList.add('two'); b.append(sp); return b;
}
export let vrSupported = false;
export function renderActions() {
  const box = $('#actions'); box.innerHTML = '';
  if (mode === 'palace') {
    if (hook) return;
    if (JOURNEY) { box.append(explained(button('Jump into the well', 'primary', jumpIn, 'btnWell'), WELL_SUB)); if (journey().placed.length) box.append(explained(button('Walk the Keep', '', startWalk, 'btnWalkKeep'), WALK_SUB)); }
    else { const r = button('Start recall walk', state.kept.length ? 'primary' : '', startRecall, 'btnRecall'); r.disabled = !state.kept.length; box.append(r); }
    box.append(button('Change question', '', changeQuestion, 'btnShelf'));
  } else if (mode === 'burrow') {
    if (W && W.fork) {
      const b = button(`Back to ${NODES[state.current].title}`, '', back, 'btnPrev'); b.setAttribute('aria-keyshortcuts', 'Escape'); box.append(b);
      const h = button('Home', '', home, 'btnHome'); h.setAttribute('aria-keyshortcuts', 'H'); box.append(h);
    } else {
      if (state.current !== 'root') { const k = button(isKept(state.current) ? 'Kept' : 'Keep this place', foundAll() && !isKept(state.current) ? 'primary glow' : 'primary', openKeep, 'btnKeep'); k.disabled = isKept(state.current) || !room || room.stage !== 'explore'; k.setAttribute('aria-keyshortcuts', 'K'); box.append(k); }
      const d = button('Dig on ↓', 'dig', openFork, 'btnFork'); d.disabled = !room || room.stage !== 'explore'; d.setAttribute('aria-keyshortcuts', 'D'); box.append(d);
      const b = button('Back', '', back, 'btnPrev'); b.disabled = state.path.length < 2; b.setAttribute('aria-keyshortcuts', 'Escape'); box.append(b);
      if (state.current !== 'root') { const h = button('Home', '', home, 'btnHome'); h.setAttribute('aria-keyshortcuts', 'H'); box.append(h); }
    }
  } else if (mode === 'recall') {
    box.append(button('End walk', 'quiet', endRecall, 'btnEnd'));
  }
  if (vrSupported && !inVR) box.append(button('Enter VR', '', enterVR, 'btnVR'));
  const more = button('More', 'quiet', toggleMenu, 'btnMore'); more.setAttribute('aria-haspopup', 'true'); more.setAttribute('aria-expanded', String(!$('#menu').hidden)); box.append(more);
}
export function closePanels() { ['#keepPanel', '#helpPanel', '#notePanel'].forEach((s) => ($(s).hidden = true)); $('#menu').hidden = true; closeMap(); }
export const panelOpen = () => mapOpen || ['#keepPanel', '#helpPanel', '#notePanel', '#menu', '#dialog'].some((q) => !$(q).hidden);
export function refreshUI() { $('#hallQuestion').hidden = mode !== 'palace' || !!hook; renderTrail(); renderKept(); renderActions(); renderRecall(); hoverMsg = ''; say(defaultMsg()); }
function toggleMenu() { const m = $('#menu'); m.hidden = !m.hidden; const b = $('#btnMore'); if (b) b.setAttribute('aria-expanded', String(!m.hidden)); if (!m.hidden) m.querySelector('button:not([disabled])').focus({ preventScroll: true }); }

$('#keepConfirm').addEventListener('click', () => keep($('#keepSentence').value));
$('#keepCancel').addEventListener('click', closePanels);
$('#keepSentence').addEventListener('input', sentenceCount);
$('#keepSentence').addEventListener('keydown', (e) => { if (e.key === 'Enter') keep(e.target.value); });
$('#helpClose').addEventListener('click', closePanels);
$('#mNote').addEventListener('click', () => { closePanels(); $('#notePanel').hidden = false; $('#notePanel').scrollTop = 0; $('#noteClose').focus({ preventScroll: true }); });
$('#noteClose').addEventListener('click', () => { $('#notePanel').hidden = true; const m = $('#btnMore'); if (m) m.focus({ preventScroll: true }); });
$('#mHelp').addEventListener('click', () => { closePanels(); $('#helpPanel').hidden = false; $('#helpClose').focus({ preventScroll: true }); });
$('#mMap').addEventListener('click', () => { closePanels(); openMap(); });
// the shelf of questions lives in the Keep: from a world or a recall walk, go there first, then open it
function changeQuestion() {
  closePanels();
  if (hook) { say('The shelf of questions opens when the intro ends.'); return; }
  if (mode === 'recall') endRecall();
  if (mode === 'burrow') climb(openShelf); else if (mode === 'palace') openShelf();
}
$('#mShelf').addEventListener('click', changeQuestion);
$('#mTutorial').addEventListener('click', () => { closePanels(); replayTutorial(); });
$('#mReplay').addEventListener('click', () => { closePanels(); if (mode === 'palace') startHook(); else say('The intro plays in the Keep. Go back to the Keep first.'); });
$('#mCode').addEventListener('click', showPalaceCode);
$('#mLoad').addEventListener('click', loadPalaceCode);
$('#mTest').addEventListener('click', () => { closePanels(); askConsent(); });
$('#mEmpty').addEventListener('click', () => resetTo(EMPTY));
$('#mDemo').addEventListener('click', () => resetTo(DEMO));
// the dream question's journey has no map, tutorial or palace codes; it can be started over
if (JOURNEY) {
  ['#mMap', '#mTutorial', '#mCode', '#mLoad', '#mEmpty', '#mDemo'].forEach((s) => { $(s).hidden = true; });
  $('#mJourney').hidden = false;
  $('#app').classList.add('journey');
  $('#helpPanel ol').innerHTML = ['The well in the middle of the Keep\'s floor goes down into the question. Each scene down there puts you inside a real experiment, and you run it yourself.',
    'When a scene ends you keep one thing. Follow a thread to the next scene, or climb back up the well.',
    'Back in the Keep, you leave each thing at its own spot as a strange picture. That is the keeper\'s way of remembering, the method of loci.',
    'Then the lights go down and you walk the spots from memory. Walk them again on a later day to make them stay.'].map((t) => `<li>${t}</li>`).join('');
  $('#helpPanel ol + p').textContent = 'Tab and Enter work everywhere, and each scene lists its own keys before you start. In the Keep, W A S D walks and the arrow keys turn. N turns the sound on or off.';
  $('#mJourney').addEventListener('click', () => { closePanels(); if (!confirm('Start the journey over? Your Keep will be emptied.')) return; resetJourney(); location.reload(); });
}
$('#mVR').addEventListener('click', () => { closePanels(); enterVR(); });
export function resetTo(which) {
  closePanels(); closeDialog(); const s = which === DEMO ? demo() : fresh(); s.settings = state.settings; s.test = state.test; s.hookDone = !!state.hookDone; s.coach = which === DEMO ? state.coach : 0; // an empty palace starts the tutorial again
  replaceState(s); say(which === DEMO ? 'The demo palace is back: three places kept as doorways.' : 'A fresh palace. Pick a word of the question to step in.');
}

// 다른 모듈에서 값을 바꿀 때 쓰는 setter
export function setHoverMsg(v) { return (hoverMsg = v); }
export function setVrSupported(v) { return (vrSupported = v); }
