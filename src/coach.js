// 처음 하는 사람을 위한 튜토리얼: 토끼가 한 번에 한 가지씩, 해야 할 곳에 고리를 두르고 직접 해 보게 한다
import { $ } from './env.js';
import { JOURNEY } from './content.js';
import { state, save } from './store.js';
import { W } from './palace-scene.js';
import { mode } from './travel.js';
import { hook } from './hook.js';
import { bookOpen, setQuiet, story, storyOn } from './story.js';
import { track } from './log.js';

const TOUCH = matchMedia('(hover: none)').matches;
// each step: where it applies, what to point at, what to say, and when it is done; "next" adds a Got it button
const STEPS = [
  { id: 'word', where: 'hall', target: '#qText', text: 'This is your question. Each glowing word is a door. Pick the word you are most curious about.', done: () => wordPicked },
  { id: 'place', where: 'hall', target: '#qWorlds', text: 'Each word opens onto a few places. Pick one, and you fall in.', done: () => mode === 'burrow' },
  { id: 'lantern', where: 'place', target: null, text: TOUCH ? 'You are inside an idea. Drag to look around the painting.' : 'You are inside an idea. Move your mouse: your lantern lights up the dark.', done: () => moved > 260, next: true },
  { id: 'find', where: 'place', target: () => firstGlint(), text: 'See the glint? Things that glint hold part of the idea. Click it (or Tab to it and press Enter).', done: () => !!story && story.found.size > 0 },
  { id: 'book', where: 'place', target: '#sBook', text: 'Your find was written into the keeper’s journal. Open it: click the book, or press J.', done: () => bookOpen(), delay: 4600 },
  { id: 'journal', where: 'journal', target: '#jWays', text: 'Your finds land here. These questions and the underlined words lead on; the red seal keeps the page for your memory palace. Close the journal when you are ready (Esc).', done: () => !bookOpen() },
  { id: 'on', where: 'place', target: () => document.querySelector('#story .door.on') || $('.s-hint'), text: 'When you want to go deeper, follow a glowing word, or press D to see every tunnel from here.', done: () => !!(W && W.fork) || (story && story.id !== placeAt) },
  { id: 'fork', where: 'fork', target: '.hot-branch .hot-tip', text: 'A fork in the burrow. Each tunnel follows a different question; the picture shows where it leads. Pick the one that pulls at you. The map shows the burrow you have dug.', done: () => sawFork && !(W && W.fork) },
];
let moved = 0, lastX = null, lastY = null, placeAt = null, stepStart = Date.now(), sawFork = false, wordPicked = false, rafOn = false;
const card = $('#coach'), ring = $('#coachRing');
const step = () => (typeof state.coach === 'number' ? state.coach : state.coach === 'done' ? -1 : 0);
const active = () => !JOURNEY && !window.__wkNoTutorial && step() >= 0 && step() < STEPS.length; // the smoke test turns it off, except where it tests it
const firstGlint = () => document.querySelector('#story .glint:not(.done)');
$('#qText').addEventListener('click', (e) => { if (e.target.closest('.door')) wordPicked = true; });
addEventListener('pointermove', (e) => { if (lastX != null) moved += Math.hypot(e.clientX - lastX, e.clientY - lastY); lastX = e.clientX; lastY = e.clientY; });

// where you are now, in the steps' terms
function here() {
  if (hook || !$('#dialog').hidden || !$('#shelf').hidden) return null;
  if (mode === 'palace') return 'hall';
  if (mode !== 'burrow' || !W) return null;
  if (W.fork) return 'fork';
  if (storyOn()) return bookOpen() ? 'journal' : 'place';
  return null;
}
function advance(to) {
  const s = STEPS[step()]; if (s) track('tutorial', { step: s.id, done: true });
  state.coach = to >= STEPS.length ? 'done' : to; save(); stepStart = Date.now();
  if (state.coach === 'done') { hide(); setQuiet(false); toast(); }
}
function hide() { card.hidden = true; ring.hidden = true; }
function jump(to) { track('tutorial', { step: STEPS[step()].id, skipped: 'ahead' }); state.coach = to; save(); stepStart = Date.now(); placeAt = null; moved = 0; }
function toast() {
  card.hidden = false; ring.hidden = true; $('#coachStep').textContent = 'That’s it';
  $('#coachText').textContent = 'Keep wandering. Keep what you want to remember, and walk your Keep later to see what stayed with you.';
  $('#coachNext').hidden = true; $('#coachSkip').hidden = true;
  setTimeout(() => { if (state.coach === 'done') card.hidden = true; }, 6000);
}
// every quarter second: is the current step done, and does it apply where you stand?
function tick() {
  if (!active()) return;
  let s = STEPS[step()];
  // a place reached by a word skips nothing it still needs; the fork step waits for the first fork
  if (s.done()) { advance(step() + 1); s = STEPS[step()]; if (!s) return; }
  const at = here();
  // you can get ahead of the tutorial (the hole skips picking a word; D skips the journal): it catches up to where you are
  const idx = (id) => STEPS.findIndex((x) => x.id === id), forkAt = idx('fork');
  if ((at === 'place' || at === 'journal') && s.where === 'hall') { jump(idx('lantern')); return; }
  if (at === 'fork' && step() < forkAt) { jump(forkAt); return; }
  if (s.id === 'fork' && at === 'fork') sawFork = true;
  if (s.id === 'lantern' && at === 'place' && placeAt == null) { placeAt = story && story.id; moved = 0; }
  if (s.id === 'on' && placeAt == null && story) placeAt = story.id;
  if (at !== s.where || Date.now() - stepStart < (s.delay || 0)) { hide(); return; } // a step can wait a moment, so the slip lands in the book first
  setQuiet(at === 'place' || at === 'journal');
  if (card.hidden || $('#coachText').dataset.id !== s.id) show(s);
}
function show(s) {
  card.hidden = false;
  $('#coachStep').textContent = `Step ${step() + 1} of ${STEPS.length}`;
  const t = $('#coachText'); t.textContent = s.text; t.dataset.id = s.id;
  $('#coachNext').hidden = !s.next; $('#coachSkip').hidden = false;
  if (!rafOn) { rafOn = true; requestAnimationFrame(place); }
}
// the ring follows its target (paintings drift); the note always sits in the same place, where the Rabbit speaks
function place() {
  if (card.hidden || !active()) { rafOn = false; return; }
  const s = STEPS[step()], tg = typeof s.target === 'function' ? s.target() : s.target ? document.querySelector(s.target) : null;
  const r = tg && tg.getBoundingClientRect(), pad = 10, inStory = storyOn() && !(W && W.fork);
  if (r && r.width) { ring.hidden = false; Object.assign(ring.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' }); } else ring.hidden = true;
  card.classList.toggle('by-rabbit', inStory); card.classList.toggle('in-hall', mode === 'palace'); // in the hall the question's panel is on the left
  requestAnimationFrame(place);
}
$('#coachNext').addEventListener('click', () => { if (active()) advance(step() + 1); });
$('#coachSkip').addEventListener('click', () => { track('tutorial', { step: STEPS[step()] && STEPS[step()].id, skipped: true }); state.coach = 'done'; save(); hide(); setQuiet(false); });
setInterval(tick, 250);

// from the menu: start again from wherever you stand
export function replayTutorial() {
  const at = here(); placeAt = null; moved = 0; sawFork = false; wordPicked = false; stepStart = Date.now();
  state.coach = at === 'fork' ? STEPS.findIndex((s) => s.id === 'fork') : at === 'place' || at === 'journal' ? STEPS.findIndex((s) => s.id === 'lantern') : 0; save();
  card.hidden = true; $('#coachText').dataset.id = ''; tick();
}
export function skipTutorial() { state.coach = 'done'; save(); hide(); setQuiet(false); }
export const tutorialStep = () => (active() ? STEPS[step()].id : null);
