// Every room walks the same stages: arrive, predict, do, see, read, leave. Owns the prediction and reveal panels.
import { $, reduceMotion } from './env.js';
import { WORLD } from './content.js';
import { markSeen } from './store.js';
import { W, world, worldPick } from './palace-scene.js';
import { renderCard, setCardOpen } from './card.js';
import { refreshUI } from './ui.js';
import { track } from './log.js';

export const STAGES = ['arrive', 'predict', 'do', 'see', 'read', 'leave'];
export let room = null; // { world, stage, mod, choice, correct, t0, shown, interaction }
let timer = 0;

const predictOf = (id) => (WORLD[id] && WORLD[id].predict) || null;
const isGlimpse = (id) => id === 'root' || !WORLD[id] || WORLD[id].tier === 'glimpse';
function applies(s) {
  if (s === 'predict' || s === 'see') return !!predictOf(room.world);
  if (s === 'do') return !!(room.mod && room.mod.interaction);
  return true;
}

// called by travel.enterBurrow() once the scene is built; mod is the room's module
export function enterRoom(id, mod) {
  leaveRoom();
  room = { world: id, stage: 'arrive', mod, choice: null, correct: null, t0: 0, shown: false, interaction: null, note: '' };
  if (isGlimpse(id)) { setStage('read'); setStage('leave'); return; }
  setStage('arrive');
  const r = room;
  timer = setTimeout(() => { if (room === r) next(); }, reduceMotion ? 100 : 1600);
}
export function next() {
  if (!room) return;
  let i = STAGES.indexOf(room.stage) + 1;
  while (i < STAGES.length && !applies(STAGES[i])) i++;
  if (i < STAGES.length) setStage(STAGES[i]);
}
export function setStage(s) {
  room.stage = s;
  $('#predictPanel').hidden = s !== 'predict'; $('#revealPanel').hidden = s !== 'see'; $('#hintLine').hidden = s !== 'do';
  if (s === 'predict') renderPredict();
  else if (s === 'do') startDo();
  else if (s === 'see') renderReveal();
  else if (s === 'read') { markSeen(room.world); setCardOpen(true); }
  window.dispatchEvent(new CustomEvent('stage', { detail: { world: room.world, stage: s } }));
  renderCard(); refreshUI();
  if (s === 'read') { const c = $('#btnContinue'); if (!c.hidden) c.focus({ preventScroll: true }); }
}

function renderPredict() {
  const p = predictOf(room.world), box = $('#predictChoices'); box.textContent = '';
  $('#predictQ').textContent = p.question;
  p.options.forEach((o, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'choice'; b.textContent = o; b.addEventListener('click', () => choose(i)); box.append(b); });
  box.firstChild.focus({ preventScroll: true });
}
export function choose(i) {
  if (!room || room.stage !== 'predict') return;
  const p = predictOf(room.world);
  room.choice = i; room.correct = i === p.answer;
  track('predict', { world: room.world, choice: i, correct: room.correct });
  next();
}
function renderReveal() {
  const p = predictOf(room.world);
  $('#revealTitle').textContent = `You guessed: ${p.options[room.choice]}`;
  $('#revealText').textContent = room.note ? `${room.note} ${p.reveal}` : p.reveal; // note: what your own run showed, from the interaction
  $('#btnRead').focus({ preventScroll: true });
}

// the interaction: the room module gets a small toolkit and returns { dispose(), showMe() }
export function startDo() {
  const r = room;
  room.t0 = performance.now(); $('#hintText').textContent = '';
  const ctx = {
    g: world, onDone, reduceMotion,
    setHint: (t) => { if (room === r) $('#hintText').textContent = t; },
    addControl: (el) => { if (room === r) $('#hintControls').append(el); }, // an HTML control for keyboard, touch and screen readers

    addUpdate: (fn) => W.updates.push(fn),
    // makes a mesh in the room pointable: tip on hover, click, or drag ({ start, move, end } with the pointer's ray); undone when the interaction ends
    pick: (mesh, h = {}) => { Object.assign(mesh.userData, { pick: { kind: 'room', tip: h.tip || '' }, hover: h.hover, activate: h.click, drag: h.drag }); worldPick.push(mesh); picks.push(mesh); },
  };
  room.interaction = room.mod.interaction(ctx) || null;
}
export function showMe() {
  if (!room || room.stage !== 'do') return;
  room.shown = true;
  if (room.interaction && room.interaction.showMe) room.interaction.showMe(); else onDone();
}
export function onDone(note) {
  if (!room || room.stage !== 'do') return;
  if (typeof note === 'string') room.note = note;
  track('interact', { world: room.world, sec: Math.round((performance.now() - room.t0) / 1000), shown: room.shown });
  dispose(); next();
}
let picks = [];
function dispose() {
  if (room && room.interaction && room.interaction.dispose) room.interaction.dispose(); if (room) room.interaction = null; $('#hintControls').textContent = '';
  picks.forEach((m) => { const k = worldPick.indexOf(m); if (k >= 0) worldPick.splice(k, 1); for (const f of ['pick', 'hover', 'activate', 'drag']) delete m.userData[f]; }); picks = [];
}

// test helper: skip to the end of the room
export function finishRoom() {
  if (!room) return;
  clearTimeout(timer); dispose();
  if (STAGES.indexOf(room.stage) < STAGES.indexOf('read')) setStage('read');
  if (room.stage !== 'leave') setStage('leave');
}
// called before any move out of a room
export function leaveRoom() {
  clearTimeout(timer); dispose(); room = null;
  ['#predictPanel', '#revealPanel', '#hintLine'].forEach((q) => ($(q).hidden = true));
}

$('#btnRead').addEventListener('click', () => { if (room && room.stage === 'see') next(); });
$('#btnContinue').addEventListener('click', () => { if (room && room.stage === 'read') next(); });
$('#btnShowMe').addEventListener('click', showMe);
