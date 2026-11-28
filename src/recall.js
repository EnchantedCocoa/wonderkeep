// The recall walk: retrace the kept places in order. Type the idea, take cues if needed, rate your confidence, then tick the key points you had.
import { $ } from './env.js';
import { NODES, WORLD } from './content.js';
import { isGold, iso, now, pointsOf, save, state } from './store.js';
import { bearingPos } from './helpers.js';
import { DOOR_B, DOOR_R, doorways, setDoorway } from './palace-scene.js';
import { PALACE_EYE, PALACE_LOOK, busy, mode, recallPlaques, travel, setMode } from './travel.js';
import { closePanels, refreshUI, say } from './ui.js';
import { setHover } from './input.js';
import { faceArch, faceFront, hallOn, openHall } from './hall.js';
import { track } from './log.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (label, cls, fn, id) => { const b = el('button', 'btn small ' + (cls || ''), label); b.type = 'button'; if (id) b.id = id; b.addEventListener('click', fn); return b; };
const focusSoon = (sel) => setTimeout(() => { const x = $(sel); if (x) x.focus({ preventScroll: true }); }, 60);

// recall = { order, k, stage, answer, passed, cueLevel, confidence, ticks, results }; typed text lives only here, in memory
export let recall = null;
const item = () => state.kept[recall.order[recall.k]];
function faceDoor(i, dur) {
  if (hallOn()) { faceArch(i); return; } // the painted hall turns to the doorway's arch
  const pos = bearingPos(DOOR_B[i], DOOR_R), dir = pos.clone().normalize();
  travel(pos.clone().sub(dir.multiplyScalar(2.9)).setY(1.8), pos.clone().setY(1.3), dur || 1100);
}

export function startRecall() {
  if (mode !== 'palace' || busy) return;
  if (!state.kept.length) { say('Keep at least one place before you start a recall walk.'); return; }
  closePanels(); setHover(null); setMode('recall');
  recall = { order: state.kept.slice(0, DOOR_B.length).map((_, i) => i), k: 0, results: [], t0: now() };
  doorways.forEach((_, i) => setDoorway(i, { dark: true, glimpse: false }));
  openHall(); // the hall again, lights down, its doorways dark and silent
  window.dispatchEvent(new CustomEvent('scene', { detail: 'recall' }));
  gotoStop(); refreshUI();
}
function gotoStop() {
  Object.assign(recall, { stage: 'ask', answer: '', passed: false, cueLevel: 0, confidence: null, ticks: [] });
  faceDoor(recall.order[recall.k]); renderRecall();
}
// the cue ladder, made of the place: its sound, then a glimpse of its doorway, then your own sentence
export function askCue() {
  if (!recall || recall.stage !== 'ask' || recall.cueLevel >= 3) return;
  const typed = $('#recallInput'); if (typed) recall.answer = typed.value;
  recall.cueLevel++;
  if (recall.cueLevel === 1) window.dispatchEvent(new CustomEvent('motif', { detail: item().world }));
  if (recall.cueLevel === 2) setDoorway(recall.order[recall.k], { glimpse: true });
  renderRecall();
}
export function answer(text, pass) {
  if (!recall || recall.stage !== 'ask') return;
  recall.answer = pass ? '' : (text || '').trim(); recall.passed = !recall.answer;
  if (recall.passed) { recall.confidence = 'guessing'; reveal(); } else { recall.stage = 'confidence'; renderRecall(); }
}
export function rate(c) { if (!recall || recall.stage !== 'confidence' || !['guessing', 'think', 'sure'].includes(c)) return; recall.confidence = c; reveal(); }
function reveal() {
  recall.stage = 'reveal'; recall.ticks = pointsOf(item().world).map(() => false);
  setDoorway(recall.order[recall.k], { dark: false, glimpse: false }); renderRecall();
}
export function tick(j, on) { if (recall && recall.stage === 'reveal' && j >= 0 && j < recall.ticks.length) recall.ticks[j] = !!on; }
export function confirmTicks() {
  if (!recall || recall.stage !== 'reveal') return;
  if (recall.k > 0) { recall.stage = 'connect'; renderRecall(); } else nextStop();
}
// saves the walk for this place and moves on; the connect answer is never kept
export function nextStop() {
  if (!recall || (recall.stage !== 'reveal' && recall.stage !== 'connect')) return;
  const k = item(), points = recall.ticks.slice();
  k.walks.push({ at: iso(), cueLevel: recall.cueLevel, confidence: recall.confidence, points }); save();
  track('recall_item', { world: k.world, cueLevel: recall.cueLevel, confidence: recall.confidence, points: points.length, recalled: points.filter(Boolean).length });
  recall.results.push({ world: k.world, cueLevel: recall.cueLevel, confidence: recall.confidence, points: points.length, recalled: points.filter(Boolean).length });
  recall.k++;
  if (recall.k < recall.order.length) { gotoStop(); return; }
  recall.stage = 'done'; travel(PALACE_EYE, PALACE_LOOK, 1000); faceFront(); renderRecall();
  window.dispatchEvent(new CustomEvent('walk-end', { detail: { results: recall.results } }));
}
export function endRecall() {
  doorways.forEach((_, i) => setDoorway(i, { dark: false, glimpse: false }));
  recall = null; setMode('palace'); recallPlaques.visible = false; closePanels(); travel(PALACE_EYE, PALACE_LOOK, 1000); openHall(); refreshUI();
  window.dispatchEvent(new CustomEvent('scene', { detail: 'palace' })); window.dispatchEvent(new Event('walk-closed'));
}
export function buildRecallPlaques() { recallPlaques.visible = false; } // the recall walk needs typing, so it has no headset version

/* ------------------------------------------------------------------ the recall panel */
export function renderRecall() {
  const panel = $('#recallPanel'); if (!recall) { panel.hidden = true; return; }
  panel.hidden = false; const n = recall.order.length, body = $('#recallBody'); body.innerHTML = '';
  $('#recallDots').innerHTML = recall.order.map((_, k) => { const r = recall.results[k]; return `<i class="${r ? (r.recalled === r.points ? 'yes' : 'no') : k === recall.k ? 'on' : ''}"></i>`; }).join('');
  const title = $('#recallTitle'), row = el('div', 'row');
  if (recall.stage === 'done') {
    const pts = recall.results.reduce((a, r) => a + r.points, 0), got = recall.results.reduce((a, r) => a + r.recalled, 0);
    const gold = state.kept.filter(isGold).length, missed = recall.results.filter((r) => r.recalled < r.points);
    title.textContent = 'Walk complete';
    body.append(el('p', 'big', `${got} of ${pts}`), el('p', null, 'key points recalled.'));
    const ul = el('ul', 'drawn'); recall.results.forEach((r) => ul.append(el('li', null, `${NODES[r.world].title}: ${r.recalled} of ${r.points}`))); body.append(ul);
    body.append(el('p', null, (missed.length ? `Worth another visit: ${missed.map((r) => NODES[r.world].title).join(', ')}. ` : '') +
      (gold ? `${gold} place${gold > 1 ? 's are' : ' is'} gold now. ` : '') + 'Walk again tomorrow, then in about a week: a place turns gold once you recall every point on two later days.'));
    row.append(btn('Finish', 'primary', endRecall, 'btnEnd2')); body.append(row); focusSoon('#btnEnd2'); return;
  }
  const k = item();
  if (recall.stage === 'ask') {
    title.textContent = `Doorway ${recall.k + 1} of ${n}`;
    const lab = el('label', null, 'What was the idea behind this doorway? Type it before anything is shown.'); lab.htmlFor = 'recallInput'; body.append(lab);
    const inp = el('input'); inp.type = 'text'; inp.id = 'recallInput'; inp.autocomplete = 'off'; inp.value = recall.answer; inp.setAttribute('aria-describedby', 'recallCues'); body.append(inp);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') answer(inp.value); });
    const cues = el('div', 'cues'); cues.id = 'recallCues'; cues.setAttribute('aria-live', 'polite');
    if (recall.cueLevel >= 1) cues.append(el('p', 'cap', '♪ The sound of the place plays.'));
    if (recall.cueLevel >= 2) cues.append(el('p', 'cap', 'The doorway shows a glimpse of the place.'));
    if (recall.cueLevel >= 3) cues.append(el('p', 'cap', k.sentence ? `Your own sentence: “${k.sentence}”` : `The place in a line: ${(WORLD[k.world] && WORLD[k.world].summary) || NODES[k.world].title}`));
    body.append(cues);
    const c = btn(['Need a cue? Hear the place', 'Another cue: a glimpse of it', 'Last cue: your own sentence', 'No more cues'][recall.cueLevel], 'quiet', askCue, 'btnCue'); c.disabled = recall.cueLevel >= 3;
    row.append(c, btn('Pass', 'quiet', () => answer('', true), 'btnPass'), btn('Check', 'primary', () => answer($('#recallInput').value), 'btnCheck'));
    body.append(row); focusSoon('#recallInput'); return;
  }
  if (recall.stage === 'confidence') {
    title.textContent = `Doorway ${recall.k + 1} of ${n}`;
    body.append(el('p', null, 'How sure are you, before you look?'));
    [['guessing', 'Guessing'], ['think', 'I think so'], ['sure', 'Sure']].forEach(([c, t]) => row.append(btn(t, 'quiet', () => rate(c), 'conf-' + c)));
    body.append(row); setTimeout(() => row.querySelector('button').focus({ preventScroll: true }), 60); return;
  }
  title.textContent = NODES[k.world].title;
  if (recall.stage === 'reveal') {
    body.append(el('p', 'cue', recall.passed ? 'You passed on this one.' : `You wrote: “${recall.answer}”`));
    const f = el('fieldset', 'points'); f.append(el('legend', null, 'Tick each point your answer had.'));
    pointsOf(k.world).forEach((p, j) => {
      const lab = el('label', 'point'), cb = el('input'); cb.type = 'checkbox'; cb.id = 'pt' + j; cb.checked = recall.ticks[j];
      cb.addEventListener('change', () => tick(j, cb.checked)); lab.append(cb, ' ', p); f.append(lab);
    });
    body.append(f);
    row.append(btn('Next', 'primary', confirmTicks, 'btnTicks')); body.append(row); focusSoon('#pt0'); return;
  }
  // connect: one open question, not scored and never saved
  const prev = state.kept[recall.order[recall.k - 1]];
  const lab = el('label', null, `How does this connect to the place before it, ${NODES[prev.world].title}? (Optional. Not saved.)`); lab.htmlFor = 'connectInput';
  const ta = el('textarea'); ta.id = 'connectInput'; ta.rows = 2;
  body.append(lab, ta);
  row.append(btn(recall.k + 1 < n ? 'Next doorway' : 'Finish the walk', 'primary', nextStop, 'btnNext')); body.append(row); focusSoon('#connectInput');
}

/* ================================================================== HUD */
export const statusEl = $('#status');

export function setRecall(v) { return (recall = v); }
