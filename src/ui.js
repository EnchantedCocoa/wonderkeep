// 상태 메시지, 패널, 버튼, 길 표시(breadcrumb), 가방 목록 등 HUD 갱신
import { $ } from './env.js';
import { NODES } from './content.js';
import { DEMO, EMPTY, demo, fresh, isKept, state } from './store.js';
import { inVR } from './renderer.js';
import { W } from './palace-scene.js';
import { back, climb, dig, goTunnel, home, mode } from './travel.js';
import { cardOpen, setCardOpen } from './card.js';
import { keep, openKeep, sentenceCount, unkeep } from './keep.js';
import { endRecall, recall, renderRecall, startRecall, statusEl } from './recall.js';
import { askConsent, closeDialog, loadPalaceCode, replaceState, showPalaceCode } from './test.js';
import { annotOn, setAnnotate } from './annotate.js';
import { enterVR } from './xr.js';
import { hook, startHook } from './hook.js';
import { room } from './room.js';

export function toggleHints() { if (!W) return; W.hint = !W.hint; renderActions(); say(W.hint ? 'Hints on: every path from here glows.' : defaultMsg()); }
export let baseMsg = '', hoverMsg = '';
export function say(t) { baseMsg = t; statusEl.textContent = hoverMsg || baseMsg; }
export function refreshStatus() { statusEl.textContent = hoverMsg || baseMsg; }
function defaultMsg() {
  if (mode === 'burrow') return state.current === 'root' ? 'Each glowing word of the question is a door. Point at one to see where it leads.' : 'Drag to look around. The threads on the card and anything glowing here lead on.';
  if (mode === 'recall') return '';
  if (state.kept.length) return 'Your kept places stand as doorways along the lantern route. Go into the question for more, or start a recall walk.';
  return 'Drag to look around, then go into the question through the glowing hole.';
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
  $('#kept').hidden = mode === 'recall'; // during the walk the list would give the answers away
  const ul = $('#keptList'); ul.innerHTML = ''; const n = state.kept.length;
  $('#keptCount').textContent = n ? String(n) : ''; $('#keptEmpty').hidden = n > 0;
  state.kept.forEach((k) => {
    const li = document.createElement('li'); li.className = 'item';
    const t = document.createElement('span'), nm = document.createElement('span'), ht = document.createElement('span');
    nm.className = 'nm'; nm.textContent = NODES[k.world].title; ht.className = 'ht'; ht.textContent = k.sentence; t.append(nm, ht);
    const rm = button('Remove', 'small quiet', () => unkeep(k.world)); rm.setAttribute('aria-label', `Remove ${NODES[k.world].title}`); rm.disabled = mode === 'recall';
    li.append(t, rm); ul.appendChild(li);
  });
}
function button(label, cls, onClick, id) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (cls || ''); b.textContent = label; if (id) b.id = id; b.addEventListener('click', onClick); return b; }
export let vrSupported = false;
export function renderActions() {
  const box = $('#actions'); box.innerHTML = '';
  if (mode === 'palace') {
    if (hook) return;
    box.append(button('Go into the question', state.kept.length ? '' : 'primary', () => dig(false), 'btnDig'));
    const r = button('Start recall walk', state.kept.length ? 'primary' : '', startRecall, 'btnRecall'); r.disabled = !state.kept.length; box.append(r);
  } else if (mode === 'burrow') {
    const stage = room && room.stage, leaving = stage === 'leave', readable = leaving || stage === 'read';
    if (state.current !== 'root') { const k = button(isKept(state.current) ? 'Already kept' : 'Keep this', 'primary', openKeep, 'btnKeep'); k.disabled = isKept(state.current) || !leaving; box.append(k); }
    const b = button('Back', '', back, 'btnPrev'); b.disabled = state.path.length < 2; b.setAttribute('aria-keyshortcuts', 'Escape'); box.append(b);
    if (state.current !== 'root') { const h = button('Home', '', home, 'btnHome'); h.setAttribute('aria-keyshortcuts', 'H'); box.append(h); }
    const c = button(cardOpen ? 'Hide card' : 'Show idea card', 'quiet', () => setCardOpen(!cardOpen), 'btnCard'); c.setAttribute('aria-expanded', String(cardOpen)); c.setAttribute('aria-keyshortcuts', 'I'); c.hidden = !readable; box.append(c);
    box.append(button('Back to the Keep', 'quiet', climb, 'btnBack'));
    box.append(button(W && W.hint ? 'Hide hints' : 'Show hints', 'quiet', toggleHints, 'btnHint'));
  } else if (mode === 'recall') {
    box.append(button('End walk', 'quiet', endRecall, 'btnEnd'));
  }
  if (vrSupported && !inVR) box.append(button('Enter VR', '', enterVR, 'btnVR'));
  const more = button('More', 'quiet', toggleMenu, 'btnMore'); more.setAttribute('aria-haspopup', 'true'); more.setAttribute('aria-expanded', String(!$('#menu').hidden)); box.append(more);
}
export function closePanels() { ['#keepPanel', '#helpPanel'].forEach((s) => ($(s).hidden = true)); $('#menu').hidden = true; }
export const panelOpen = () => ['#keepPanel', '#helpPanel', '#menu', '#dialog'].some((q) => !$(q).hidden);
export function refreshUI() { renderTrail(); renderKept(); renderActions(); renderRecall(); hoverMsg = ''; say(defaultMsg()); }
function toggleMenu() { const m = $('#menu'); m.hidden = !m.hidden; const b = $('#btnMore'); if (b) b.setAttribute('aria-expanded', String(!m.hidden)); if (!m.hidden) m.querySelector('button:not([disabled])').focus({ preventScroll: true }); }

$('#keepConfirm').addEventListener('click', () => keep($('#keepSentence').value));
$('#keepCancel').addEventListener('click', closePanels);
$('#keepSentence').addEventListener('input', sentenceCount);
$('#keepSentence').addEventListener('keydown', (e) => { if (e.key === 'Enter') keep(e.target.value); });
$('#helpClose').addEventListener('click', closePanels);
$('#mHelp').addEventListener('click', () => { closePanels(); $('#helpPanel').hidden = false; $('#helpClose').focus({ preventScroll: true }); });
$('#mTop').addEventListener('click', () => { closePanels(); if (mode === 'recall') endRecall(); if (mode === 'burrow') home(); else dig(true); });
$('#mReplay').addEventListener('click', () => { closePanels(); if (mode === 'palace') startHook(); else say('The intro plays in the Keep. Go back to the Keep first.'); });
$('#mCode').addEventListener('click', showPalaceCode);
$('#mLoad').addEventListener('click', loadPalaceCode);
$('#mTest').addEventListener('click', () => { closePanels(); askConsent(); });
$('#mEmpty').addEventListener('click', () => resetTo(EMPTY));
$('#mDemo').addEventListener('click', () => resetTo(DEMO));
$('#mVR').addEventListener('click', () => { closePanels(); enterVR(); });
export function resetTo(which) {
  closePanels(); closeDialog(); const s = which === DEMO ? demo() : fresh(); s.settings = state.settings; s.test = state.test; s.hookDone = !!state.hookDone;
  replaceState(s); say(which === DEMO ? 'The demo palace is back: three places kept as doorways.' : 'A fresh palace. Go into the question through the glowing hole.');
}

// 다른 모듈에서 값을 바꿀 때 쓰는 setter
export function setHoverMsg(v) { return (hoverMsg = v); }
export function setVrSupported(v) { return (vrSupported = v); }
