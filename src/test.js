// 테스트 모드(동의, 테스터 코드, 단계 타이머, 평가, 결과 코드), 팰리스 코드, 복습 산책 안내
import { $ } from './env.js';
import { NODES, WORLD } from './content.js';
import { clone, fresh, isDue, isValid, iso, now, save, state, setHoldingId, setState } from './store.js';
import { clearLog, readLog, setLogTest, track } from './log.js';
import { decode, encode } from './codes.js';
import { climb, enterPalace, mode } from './travel.js';
import { endRecall, recall, startRecall } from './recall.js';
import { closePanels, refreshUI, say } from './ui.js';
import { renderAllSpots } from './palace-scene.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (label, cls, fn, id) => { const b = el('button', 'btn small ' + (cls || ''), label); b.type = 'button'; if (id) b.id = id; b.addEventListener('click', fn); return b; };

/* ------------------------------------------------------------------ one dialog for consent, ratings, codes and returns */
export function dialog(title, body, actions) {
  const d = $('#dialog'); $('#dialogTitle').textContent = title; const b = $('#dialogBody'); b.innerHTML = ''; b.append(...body);
  const row = $('#dialogRow'); row.innerHTML = ''; actions.forEach(([t, cls, fn, id]) => row.append(btn(t, cls, fn, id)));
  d.hidden = false; setTimeout(() => { const f = d.querySelector('input,textarea,button'); if (f) f.focus({ preventScroll: true }); }, 60);
}
export const closeDialog = () => { $('#dialog').hidden = true; };

/* ------------------------------------------------------------------ test mode */
// phase minutes from the plan's 20-minute session
const PHASES = { explore: { min: 8, name: 'Explore' }, keep: { min: 4, name: 'The Keep' }, recall: { min: 2.5, name: 'Recall walk' } };
const T = () => state.test;
export function askConsent(after) {
  const inp = el('input'); inp.type = 'text'; inp.id = 'testerCode'; inp.maxLength = 8; inp.autocomplete = 'off'; inp.placeholder = 'e.g. T07';
  const lab = el('label', null, 'Your tester code (no names)'); lab.htmlFor = 'testerCode';
  dialog('Before you start', [
    el('p', null, 'This is a class test of Wonderkeep for T550. It takes about 20 minutes: explore a question, keep at least 4 ideas, place them in the Keep, then walk them from memory.'),
    el('p', null, 'The page counts what you do (places visited, ideas kept, recall right or wrong, your ratings) on this device only. It never records what you type. At the end it shows a short results code that you paste into the form yourself.'),
    lab, inp,
  ], [['Not now', 'quiet', () => { closeDialog(); if (after) after(); }], ['I agree, start', 'primary', () => { const c = inp.value.trim().toUpperCase(); if (!/^[A-Z0-9-]{1,8}$/.test(c)) { inp.focus(); say('Type your tester code first, like T07.'); return; } startTest(c); if (after) after(); }, 'btnConsent']]);
}
export function startTest(code) {
  closeDialog(); clearLog(); const at = iso();
  state.test = { code, session: 1, startedAt: at, phase: 'explore', phaseAt: at, sessionAt: { 1: 0 } }; save();
  setLogTest(state.test); track('consent', { code }); renderTimer(); refreshUI();
  window.dispatchEvent(new Event('test-start'));
}
function setPhase(ph) { const t = T(); t.phase = ph; t.phaseAt = iso(); save(); renderTimer(); }
export function toKeep() { if (!T()) return; setPhase('keep'); if (mode === 'burrow') climb(); else if (mode === 'palace') enterPalace(); }
export function toRecall() { if (!T()) return; setPhase('recall'); if (mode === 'palace') startRecall(); }
let timerIv = 0;
export function renderTimer() {
  const t = T(), box = $('#timer'); clearInterval(timerIv);
  if (!t || !PHASES[t.phase]) { box.hidden = true; return; }
  box.hidden = false;
  const tick = () => {
    const ph = PHASES[t.phase], left = ph.min * 60 - (now() - Date.parse(t.phaseAt)) / 1000, kept = state.satchel.length + state.placed.length;
    const mm = Math.floor(Math.max(0, left) / 60), ss = String(Math.floor(Math.max(0, left) % 60)).padStart(2, '0');
    $('#timerText').textContent = `${ph.name} · ${left > 0 ? `${mm}:${ss} left` : 'time is up'}` + (t.phase === 'explore' ? ` · ${kept} of 4 ideas kept` : t.phase === 'keep' ? ` · ${state.satchel.length} left to place` : '');
    const go = $('#timerGo');
    go.hidden = t.phase === 'recall'; go.textContent = t.phase === 'explore' ? 'Go to the Keep' : 'Start the recall walk';
    go.classList.toggle('primary', left <= 0 || (t.phase === 'explore' ? kept >= 4 : !state.satchel.length));
    box.classList.toggle('late', left <= 0);
  };
  tick(); timerIv = setInterval(tick, 1000);
}
$('#timerGo').addEventListener('click', () => { const t = T(); if (!t) return; if (t.phase === 'explore') toKeep(); else if (t.phase === 'keep') toRecall(); });

// the walk ends: in test mode, the four ratings come next
window.addEventListener('walk-end', (e) => { const t = T(); if (t && (t.phase === 'recall' || t.phase === 'keep' || t.phase === 'explore')) { t.walk = e.detail; t.phase = 'ratings'; save(); renderTimer(); } });
window.addEventListener('walk-closed', () => { const t = T(); if (t && t.phase === 'ratings') askRatings(); });

const RATINGS = [
  ['I felt I was inside the places I visited.', 'Not at all', 'Completely'],
  ['I always knew where I was and how to get back.', 'Never', 'Always'],
  ['The sound…', 'distracted me', 'helped me focus'],
  ['I wanted to keep exploring.', 'Not at all', 'Very much'],
];
export function askRatings() {
  const sets = RATINGS.map(([q, lo, hi], k) => {
    const f = el('fieldset', 'rating'); f.append(el('legend', null, `${k + 1}. ${q}`));
    const row = el('div', 'scale'); row.append(el('span', 'end', lo));
    for (let v = 1; v <= 5; v++) { const l = el('label'), r = el('input'); r.type = 'radio'; r.name = 'r' + k; r.value = v; r.id = `r${k}v${v}`; l.append(r, el('span', null, String(v))); row.append(l); }
    row.append(el('span', 'end', hi)); f.append(row); return f;
  });
  dialog('Four quick ratings', [el('p', null, 'From 1 to 5. There are no right answers.'), ...sets], [['Show my results code', 'primary', () => {
    const vals = RATINGS.map((_, k) => { const c = document.querySelector(`input[name=r${k}]:checked`); return c ? +c.value : null; });
    if (vals.includes(null)) { say('Pick a number for each of the four ratings.'); return; }
    vals.forEach((value, k) => track('rating', { q: k + 1, value })); const t = T(); t.ratings = vals; t.phase = 'done'; t.done = (t.done || []).concat(t.session); save(); renderTimer(); showResults();
  }, 'btnRatings']]);
}
// builds the results code from the on-device log; it holds counts, never typed text
export function results() {
  const t = T(), from = (t.sessionAt && t.sessionAt[t.session]) || 0, log = readLog().filter((e) => e.t >= from), of = (n) => log.filter((e) => e.e === n);
  const visits = of('visit'), worlds = new Set(visits.map((v) => v.world).filter((w) => w !== 'root'));
  const words = new Set([...of('word_pull').map((e) => e.word), ...[...worlds].map((w) => WORLD[w] && WORLD[w].word).filter(Boolean)]);
  const threads = { deeper: 0, sideways: 0, leap: 0 }; visits.forEach((v) => { if (threads[v.threadType] != null && v.via !== 'back' && v.via !== 'home') threads[v.threadType]++; });
  const hook = of('hook_end')[0], tour = of('tour_end')[0], items = of('recall_item'), lr = of('links_redrawn')[0];
  const out = { v: 1, code: t.code, session: t.session, startedAt: t.startedAt };
  if (t.session === 1) {
    out.hook = { skipped: hook ? hook.skipped : null, firstChoiceSec: hook ? hook.firstChoiceSec : null };
    out.explore = { worlds: worlds.size, words: [...words], threads, maxDepth: Math.max(0, ...visits.map((v) => v.depth || 0)), mapOpens: of('map_open').length, backs: visits.filter((v) => v.via === 'back').length, keeps: of('keep').length };
    out.keep = { tourSec: tour ? tour.sec : null, placeSec: of('place').map((e) => e.sec), poseSec: of('pose').map((e) => e.sec), linkSec: of('link').map((e) => e.sec), links: of('link').length };
  }
  out.recall = { items: items.length, correct: items.filter((e) => e.finalCorrect).length, cueLevels: items.map((e) => e.cueLevel), confidence: items.map((e) => e.confidence), linksRedrawn: lr ? lr.correct : 0 };
  out.ratings = t.ratings || []; out.muted = !!(state.settings && state.settings.muted);
  return out;
}
export async function showResults() {
  const r = results(); let code;
  try { code = await encode('WR1', r); } catch (e) { say(e.message); return; }
  const ta = el('textarea', 'code'); ta.readOnly = true; ta.value = code; ta.rows = 4; ta.id = 'resultsCode'; ta.setAttribute('aria-label', 'Your results code');
  const pre = el('pre', 'decoded', JSON.stringify(r, null, 1));
  dialog(`Thank you, ${r.code}`, [
    el('p', null, 'Copy this code into the form. It holds only the counts below: no names and nothing you typed. Then answer the form’s two questions in your own words.'),
    ta, el('p', 'small', 'What the code contains:'), pre,
  ], [['Copy code', 'quiet', () => copy(ta)], ['Done', 'primary', closeDialog]]);
}
function copy(ta) { ta.select(); try { navigator.clipboard.writeText(ta.value).then(() => say('Copied.'), () => document.execCommand('copy')); } catch (e) { document.execCommand('copy'); } }
export function resumeTest() { const t = T(); if (t) { setLogTest(t); renderTimer(); } }

/* ------------------------------------------------------------------ the follow-up walk on a return visit */
export function welcomeBack() {
  const due = state.placed.filter(isDue); if (!due.length || mode !== 'palace') return false;
  const t = T(), next = t && t.phase === 'done' && t.session < 3 ? t.session + 1 : null;
  dialog('Welcome back', [el('p', null, `${due.length} of the ideas you placed ${due.length === 1 ? 'is' : 'are'} due for a walk. Walking them now, from memory, is what makes them stay.`),
    ...(next ? [el('p', null, `This counts as test walk ${next} for ${t.code}.`)] : [])],
  [['Not now', 'quiet', closeDialog], ['Walk now', 'primary', () => {
    closeDialog();
    if (next) { t.session = next; t.phase = 'recall'; t.phaseAt = iso(); t.ratings = []; (t.sessionAt ||= {})[next] = Math.round((now() - Date.parse(t.startedAt)) / 1000); save(); setLogTest(t); renderTimer(); }
    startRecall();
  }, 'btnWalkNow']]);
  return true;
}

/* ------------------------------------------------------------------ palace code: move a palace to another device */
const portable = () => { const s = clone(state); delete s.settings; delete s.test; return s; };
export async function showPalaceCode() {
  closePanels(); let code; try { code = await encode('WK2', portable()); } catch (e) { say(e.message); return; }
  const ta = el('textarea', 'code'); ta.readOnly = true; ta.value = code; ta.rows = 5; ta.setAttribute('aria-label', 'Your palace code');
  dialog('Your palace code', [el('p', null, `It holds your ${state.placed.length + state.satchel.length} ideas, including the cues you wrote. Paste it into Wonderkeep on another device under More → Load a palace code. The game never sends it anywhere.`), ta],
    [['Copy code', 'quiet', () => copy(ta)], ['Done', 'primary', closeDialog]]);
}
export function loadPalaceCode() {
  closePanels(); const ta = el('textarea', 'code'); ta.rows = 5; ta.id = 'loadCode'; ta.setAttribute('aria-label', 'Paste a palace code');
  const msg = el('p', 'small'); msg.setAttribute('role', 'status');
  dialog('Load a palace code', [el('p', null, 'Paste a code that starts with WK2. You’ll see what it holds before anything changes.'), ta, msg], [['Cancel', 'quiet', closeDialog], ['Check the code', 'primary', async () => {
    let s; try { s = await decode(ta.value, 'WK2'); } catch (e) { msg.textContent = e.message; return; }
    if (!isValid({ ...s, settings: {}, test: null })) { msg.textContent = 'The code is readable but its palace doesn’t fit this version of Wonderkeep, so nothing changed.'; return; }
    const names = s.placed.concat(s.satchel).map((p) => NODES[p.world].title).join(', ') || 'no ideas yet';
    dialog('Replace your palace?', [el('p', null, `This code holds ${s.placed.length} placed and ${s.satchel.length} unplaced ideas: ${names}. Your current palace on this device will be replaced.`)],
      [['Keep mine', 'quiet', closeDialog], ['Replace it', 'primary', () => { replaceState({ ...fresh(), ...s, settings: state.settings, test: state.test }); closeDialog(); say('Palace loaded.'); }, 'btnReplace']]);
  }, 'btnCheckCode']]);
}
export function replaceState(s) {
  if (recall) endRecall();
  setState(s); setHoldingId(state.satchel.length ? state.satchel[0].world : null); save(); renderAllSpots(); enterPalace(); refreshUI();
}
