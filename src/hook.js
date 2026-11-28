// The intro, "the keeper who forgot": the threshold, the painted cutscene (cutscene.js), then the journal line and the shelf of questions
import { $, reduceMotion } from './env.js';
import { BANK, Q, QUESTION_KEY } from './content.js';
import { now, save, state } from './store.js';
import { palaceUpdates, setHallLight } from './palace-scene.js';
import { PALACE_EYE, PALACE_LOOK, mode, travel } from './travel.js';
import { playCutscene, stopCutscene, wordmark } from './cutscene.js';
import { closePanels, refreshUI } from './ui.js';
import { closeHall, openHall } from './hall.js';
import { enableSound, motif, setScene } from './sound.js';
import { track } from './log.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export let hook = null; // { t0, timers, lit, skipped } while the intro runs
let enteredAt = 0, logged = false;

/* ------------------------------------------------------------------ the threshold: the click that starts the sound */
export function threshold(after) {
  const t = $('#threshold'); t.hidden = false; $('#thTitle').innerHTML = wordmark(); $('#btnFull').hidden = !document.fullscreenEnabled;
  const go = (withSound) => {
    t.hidden = true; enteredAt = now();
    if (withSound) enableSound(); else { state.settings.muted = true; save(); }
    after();
  };
  $('#btnEnter').onclick = () => go(true); $('#btnEnterQuiet').onclick = () => go(false);
  $('#btnFull').onclick = () => { document.documentElement.requestFullscreen().catch(() => {}); };
  setTimeout(() => $('#btnEnter').focus({ preventScroll: true }), 60);
}

// the hall waits dim under the cutscene and comes up once it ends
let hall = 1;
palaceUpdates.push((t, dt) => { if (hook && hook.lit && hall < 1) { hall = Math.min(1, hall + dt * (reduceMotion ? 2 : 0.25)); setHallLight(hall); } });

/* ------------------------------------------------------------------ the intro itself: nothing blocks, Skip shows at 0:05 */
export function startHook() {
  if (hook) return;
  closePanels(); closeHall(); hook = { t0: now(), timers: [], lit: false, skipped: false };
  $('#app').classList.add('hooking'); hall = 0.18; setHallLight(hall); setScene('hook');
  travel(PALACE_EYE.clone().setY(1.75), new THREE.Vector3(0, 1.2, -2), reduceMotion ? 1 : 2500);
  hook.timers.push(setTimeout(() => { if (hook) $('#btnSkipIntro').hidden = false; }, 5000));
  playCutscene(() => afterCutscene());
  refreshUI();
}
// the cutscene ends (or is skipped): the journal asks, and the shelf of questions opens
function afterCutscene() {
  if (!hook || hook.lit) return; hook.lit = true; stopCutscene(true);
  $('#btnSkipIntro').hidden = true; motif('root'); setScene('palace');
  journal('Which one would you keep?'); openShelf();
}
// the journal: at most three lines, in someone else's hand, fading as you read
function journal(text, fades) {
  const j = $('#journal'); j.textContent = text; j.hidden = false; j.classList.remove('fade', 'hint'); void j.offsetWidth;
  if (fades) j.classList.add('fade');
}

/* ------------------------------------------------------------------ the shelf of questions */
export function openShelf() {
  const box = $('#shelfList'); box.innerHTML = '';
  BANK.forEach((q) => {
    const li = el('li'), b = el('button', 'shelfq', q.text); b.type = 'button';
    b.setAttribute('aria-describedby', 'shelfOpens');
    const show = () => { $('#shelfOpens').textContent = q.doors.map((d) => `${d.word}: ${d.opens}`).join(' · '); };
    b.addEventListener('pointerenter', show); b.addEventListener('focus', show);
    if (q.id === Q.id) {
      b.classList.add('current');
      // the question then hangs in the hall with its words lit
      b.addEventListener('click', () => { endHook(!!(hook && hook.skipped)); setTimeout(() => { const d = $('#qText .door'); if (d) d.focus({ preventScroll: true }); }, 60); });
    } else b.addEventListener('click', () => switchQuestion(q.id));
    li.append(b); box.append(li);
  });
  $('#shelf').hidden = false; $('#shelfOpens').textContent = '';
  setTimeout(() => { const f = box.querySelector('button:not([disabled])'); if (f) f.focus({ preventScroll: true }); }, 60);
}
// another question: save the choice and reload into its own hall, with its own progress; the intro is not played again
export const SKIP_INTRO = 'wonderkeep:skipIntro';
// arrive: a place there to fall into once its hall is up (a door between questions)
export const ARRIVE = 'wonderkeep:arrive';
export function switchQuestion(id, arrive) {
  track('question_switch', { from: Q.id, to: id, arrive: arrive || null }); save();
  try { localStorage.setItem(QUESTION_KEY, id); sessionStorage.setItem(SKIP_INTRO, '1'); if (arrive) sessionStorage.setItem(ARRIVE, arrive); } catch (e) { /* storage unavailable: ?q= still works */ }
  const u = new URL(location.href); u.searchParams.set('q', id); location.assign(u.href);
}
// Skip ends the cutscene early; the shelf still opens
export function skipHook() { if (!hook) return; hook.skipped = true; afterCutscene(); }
export function endHook(skipped) {
  if (!hook) { $('#shelf').hidden = true; return; }
  hook.timers.forEach(clearTimeout); stopCutscene(true); state.hookDone = true; save();
  hook = null; hall = 1; setHallLight(1);
  $('#app').classList.remove('hooking'); $('#shelf').hidden = true; $('#journal').hidden = true; $('#btnSkipIntro').hidden = true;
  lastSkipped = skipped; if (mode === 'palace') { travel(PALACE_EYE, PALACE_LOOK, 900); setScene('palace'); openHall(); }
  refreshUI();
}
// logs the hook once, at the first step into a place
let lastSkipped = null;
export function noteFirstChoice() {
  if (logged || !enteredAt) return; logged = true;
  track('hook_end', { skipped: lastSkipped === null ? true : lastSkipped, firstChoiceSec: Math.round((now() - enteredAt) / 1000) });
}

$('#btnSkipIntro').addEventListener('click', () => skipHook());
$('#shelfClose').addEventListener('click', () => { $('#shelf').hidden = true; if (hook) endHook(true); });
