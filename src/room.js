// A place is for exploring: you look, find things, follow doors and keep it, in any order. Trying a hero room's
// interaction is a short detour from that: predict, do, see, then back to exploring. Owns the prediction and reveal panels.
import { $, reduceMotion } from './env.js';
import { WORLD } from './content.js';
import { markSeen } from './store.js';
import { W, world, worldPick } from './palace-scene.js';
import { renderCard, setCardOpen } from './card.js';
import { refreshUI } from './ui.js';
import { track } from './log.js';
import { addDoorSpots, discover, positionSpots, renderPage } from './discover.js';

export const STAGES = ['explore', 'predict', 'do', 'see'];
export let room = null; // { world, stage, mod, choice, correct, t0, shown, interaction, note, tried }

const predictOf = (id) => (WORLD[id] && WORLD[id].predict) || null;

// called by travel.enterBurrow() once the scene and its spots are built; mod is the room's module
export function enterRoom(id, mod) {
  leaveRoom();
  room = { world: id, stage: 'explore', mod, choice: null, correct: null, t0: 0, shown: false, interaction: null, note: '', tried: false };
  markSeen(id); addDoorSpots(); setStage('explore');
}
// starts the room's interaction, asking its prediction first when it has one
export function startTry() {
  if (!room || room.stage !== 'explore' || !(room.mod && room.mod.interaction)) return;
  setStage(predictOf(room.world) ? 'predict' : 'do');
}
export function next() {
  if (!room) return;
  const at = room.stage;
  if (at === 'predict') setStage('do');
  else if (at === 'do') setStage(predictOf(room.world) ? 'see' : 'explore');
  else if (at === 'see') { room.tried = true; if (room.mod.tryFinds) discover(room.mod.tryFinds); setStage('explore'); }
}
export function setStage(s) {
  room.stage = s;
  $('#predictPanel').hidden = s !== 'predict'; $('#revealPanel').hidden = s !== 'see'; $('#hintLine').hidden = s !== 'do';
  if (s === 'predict') renderPredict();
  else if (s === 'do') startDo();
  else if (s === 'see') renderReveal();
  if (s !== 'explore') setCardOpen(false);
  window.dispatchEvent(new CustomEvent('stage', { detail: { world: room.world, stage: s } }));
  renderCard(); renderPage(); positionSpots(); refreshUI();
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

// test helper: stop any interaction and stand in the place, free to explore
export function finishRoom() {
  if (!room) return;
  dispose(); if (room.stage !== 'explore') setStage('explore');
}
// called before any move out of a room
export function leaveRoom() {
  dispose(); room = null;
  ['#predictPanel', '#revealPanel', '#hintLine'].forEach((q) => ($(q).hidden = true));
}

$('#btnRead').addEventListener('click', () => { if (room && room.stage === 'see') next(); });
$('#btnShowMe').addEventListener('click', showMe);
