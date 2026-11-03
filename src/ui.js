// 상태 메시지, 패널, 버튼, 흔적 목록 등 HUD 갱신
import { $ } from './env.js';
import { NODES } from './content.js';
import { DEMO, EMPTY, LOCI_COUNT, clone, holdingId, isKept, save, state, setHoldingId, setState } from './store.js';
import { inVR } from './renderer.js';
import { W, loci, renderLocus } from './palace-scene.js';
import { PALACE_EYE, PALACE_LOOK, back, climb, dig, enterPalace, goTunnel, home, mode, recallPlaques, travel } from './travel.js';
import { cardOpen, setCardOpen } from './card.js';
import { inspecting, keep, keepChoice, nextEmptyLocus, openKeep, place, returnToSatchel, setInspecting } from './keep.js';
import { endRecall, markStop, recall, revealStop, startRecall, statusEl, walkAgain, setRecall } from './recall.js';
import { annotOn, setAnnotate } from './annotate.js';
import { enterVR } from './xr.js';

export function toggleHints() { if (!W) return; W.hint = !W.hint; renderActions(); say(W.hint ? 'Hints on: every path from here is labeled.' : defaultMsg()); }
export let baseMsg = '', hoverMsg = '';
export function say(t) { baseMsg = t; statusEl.textContent = hoverMsg || baseMsg; }
export function refreshStatus() { statusEl.textContent = hoverMsg || baseMsg; }
function defaultMsg() {
  if (mode === 'burrow') return state.current === 'root' ? 'Each glowing word of the question is a door. Point at one to see where it leads.' : 'Drag to look around. The threads on the card and anything glowing here lead on.';
  if (mode === 'recall') return '';
  if (state.satchel.length) return `Click an empty pedestal to place ${state.satchel.find((s) => s.id === holdingId)?.img || ''} \u2018${NODES[holdingId || state.satchel[0].id].title}\u2019.`;
  if (state.placed.some(Boolean)) return 'Drag to look around. Dig for more, or start a recall walk.';
  return 'Drag to look around, then click the glowing hole to dig into the question.';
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
function renderSatchel() {
  const ul = $('#satchelList'); ul.innerHTML = ''; const n = state.satchel.length;
  $('#satchelCount').textContent = n ? `${n} to place` : '';
  $('#satchelEmpty').hidden = n > 0;
  state.satchel.forEach((s) => {
    const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.className = 'item';
    const on = s.id === holdingId; b.setAttribute('aria-pressed', String(on));
    b.innerHTML = '<span class="em" aria-hidden="true"></span><span><span class="nm"></span><span class="ht"></span></span>';
    b.querySelector('.em').textContent = s.img; b.querySelector('.nm').textContent = NODES[s.id].title;
    b.querySelector('.ht').textContent = on ? (mode === 'palace' ? 'Click a pedestal to place it' : 'Place it back in the palace') : 'Select to place next';
    b.addEventListener('click', () => { setHoldingId(s.id); renderSatchel(); say(defaultMsg()); });
    li.appendChild(b); ul.appendChild(li);
  });
  const btn = $('#btnPlaceNext'), nx = nextEmptyLocus();
  btn.hidden = !(n && mode === 'palace' && nx >= 0); if (!btn.hidden) btn.textContent = `Place on pedestal ${nx + 1}`;
}
function button(label, cls, onClick, id) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (cls || ''); b.textContent = label; if (id) b.id = id; b.addEventListener('click', onClick); return b; }
export let vrSupported = false;
export function renderActions() {
  const box = $('#actions'); box.innerHTML = '';
  if (mode === 'palace') {
    box.append(button('Dig into the hole', 'primary', () => dig(false), 'btnDig'));
    const r = button('Start recall walk', '', startRecall, 'btnRecall'); r.disabled = state.placed.filter(Boolean).length < 2; box.append(r);
    box.append(button(annotOn ? 'Hide notes' : 'Show notes', 'quiet', () => setAnnotate(!annotOn), 'btnAnnot'));
  } else if (mode === 'burrow') {
    if (state.current !== 'root') { const k = button(isKept(state.current) ? 'Already kept' : 'Keep this', 'primary', openKeep, 'btnKeep'); k.disabled = isKept(state.current); box.append(k); }
    const b = button('Back', '', back, 'btnPrev'); b.disabled = state.path.length < 2; b.setAttribute('aria-keyshortcuts', 'Escape'); box.append(b);
    if (state.current !== 'root') { const h = button('Home', '', home, 'btnHome'); h.setAttribute('aria-keyshortcuts', 'H'); box.append(h); }
    const c = button(cardOpen ? 'Hide card' : 'Show idea card', 'quiet', () => setCardOpen(!cardOpen), 'btnCard'); c.setAttribute('aria-expanded', String(cardOpen)); c.setAttribute('aria-keyshortcuts', 'I'); box.append(c);
    box.append(button('Back to the palace', 'quiet', climb, 'btnBack'));
    box.append(button(W && W.hint ? 'Hide hints' : 'Show hints', 'quiet', toggleHints, 'btnHint'));
  } else if (mode === 'recall') {
    box.append(button('End walk', 'quiet', endRecall, 'btnEnd'));
  }
  if (vrSupported && !inVR) box.append(button('Enter VR', '', enterVR, 'btnVR'));
  const more = button('More', 'quiet', toggleMenu, 'btnMore'); more.setAttribute('aria-haspopup', 'true'); more.setAttribute('aria-expanded', String(!$('#menu').hidden)); box.append(more);
}
export function renderRecall() {
  const panel = $('#recallPanel'); if (!recall) { panel.hidden = true; return; }
  panel.hidden = false; const n = recall.order.length;
  $('#recallDots').innerHTML = recall.order.map((_, k) => `<i class="${k < recall.results.length ? (recall.results[k] ? 'yes' : 'no') : k === recall.k ? 'on' : ''}"></i>`).join('');
  const row = $('#recallRow'); row.innerHTML = '';
  if (recall.done) {
    const got = recall.results.filter(Boolean).length;
    $('#recallTitle').textContent = 'Walk complete';
    $('#recallText').innerHTML = `<span class="big">${got} of ${n}</span><br>rebuilt from memory. Try the walk again tomorrow; spacing it out is what makes it stick.`;
    row.append(button('Walk again', 'small quiet', walkAgain), button('Finish', 'small primary', endRecall));
    return;
  }
  const i = recall.order[recall.k], p = state.placed[i];
  if (!recall.revealed) {
    $('#recallTitle').textContent = `Stop ${recall.k + 1} of ${n}: pedestal ${i + 1}`;
    $('#recallText').textContent = 'What did you leave here? Say it out loud first, then reveal it.';
    const b = button('Reveal', 'small primary', revealStop, 'btnReveal'); row.append(b); setTimeout(() => b.focus({ preventScroll: true }), 50);
  } else {
    $('#recallTitle').textContent = `${p.img} ${NODES[p.id].title}`;
    $('#recallText').textContent = p.cue ? `Your cue: \u201c${p.cue}\u201d. Did you get it?` : 'Did you get it?';
    row.append(button('I didn\u2019t', 'small quiet', () => markStop(false), 'btnNo'), button('I remembered it', 'small primary', () => markStop(true), 'btnYes'));
  }
}
export function closePanels() { ['#keepPanel', '#inspectPanel', '#helpPanel'].forEach((s) => ($(s).hidden = true)); $('#menu').hidden = true; setInspecting(-1); }
export function refreshUI() { renderTrail(); renderSatchel(); renderActions(); renderRecall(); hoverMsg = ''; say(defaultMsg()); }
function toggleMenu() { const m = $('#menu'); m.hidden = !m.hidden; const b = $('#btnMore'); if (b) b.setAttribute('aria-expanded', String(!m.hidden)); if (!m.hidden) m.querySelector('button:not([disabled])').focus({ preventScroll: true }); }

$('#keepConfirm').addEventListener('click', () => keep(keepChoice, $('#keepCue').value));
$('#keepCancel').addEventListener('click', closePanels);
$('#keepCue').addEventListener('keydown', (e) => { if (e.key === 'Enter') keep(keepChoice, e.target.value); });
$('#inspectClose').addEventListener('click', () => { closePanels(); travel(PALACE_EYE, PALACE_LOOK, 900); });
$('#inspectReturn').addEventListener('click', () => { if (inspecting >= 0) returnToSatchel(inspecting); });
$('#helpClose').addEventListener('click', closePanels);
$('#btnPlaceNext').addEventListener('click', () => { const i = nextEmptyLocus(); if (i >= 0) place(i); });
$('#mHelp').addEventListener('click', () => { closePanels(); $('#helpPanel').hidden = false; $('#helpClose').focus({ preventScroll: true }); });
$('#mTop').addEventListener('click', () => { closePanels(); if (mode === 'recall') endRecall(); if (mode === 'burrow') home(); else dig(true); });
$('#mEmpty').addEventListener('click', () => resetTo(EMPTY));
$('#mDemo').addEventListener('click', () => resetTo(DEMO));
$('#mVR').addEventListener('click', () => { closePanels(); enterVR(); });
export function resetTo(s) {
  closePanels(); setRecall(null); recallPlaques.visible = false; setState(clone(s)); setHoldingId(state.satchel.length ? state.satchel[0].id : null); save();
  for (let i = 0; i < LOCI_COUNT; i++) { loci[i].hidden = false; renderLocus(i); }
  enterPalace(); say(s === EMPTY ? 'A fresh palace. Click the glowing hole to dig into the question.' : 'The demo palace is back: three ideas placed, one waiting in the satchel.');
}

// 다른 모듈에서 값을 바꿀 때 쓰는 setter
export function setHoverMsg(v) { return (hoverMsg = v); }
export function setVrSupported(v) { return (vrSupported = v); }
