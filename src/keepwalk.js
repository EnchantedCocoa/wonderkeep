// 실험 장면 질문들의 Keep: 처음 올라오면 기억의 궁전 연습, 가져온 기념품 놓기, 불을 낮춘 회상 걷기, 마지막의 "왜 꿈을 꿀까?"
import { $, reduceMotion } from './env.js';
import { dayOf, load, loadData, now, practicedAnywhere, save, touredAnywhere } from './journey.js';
import { showSpot, spotView, syncSpots } from './keep-spots.js';
import { setHallLight } from './palace-scene.js';
import { PALACE_EYE, PALACE_LOOK, busy, jumpIn, mode, setMode, setView, travel } from './travel.js';
import { closePanels, refreshUI, say } from './ui.js';
import { setHover } from './input.js';
import { track } from './log.js';

const RABBIT = '<svg class="c-face" viewBox="40 0 92 150" aria-hidden="true"><g fill="#f3ece0" stroke="#2a2030" stroke-width="3" stroke-linejoin="round"><path d="M62 70 C48 34 50 6 62 4 C76 2 80 36 78 68"/><path d="M96 68 C98 30 108 2 120 6 C132 10 122 40 110 72"/><ellipse cx="86" cy="106" rx="42" ry="40"/><circle cx="70" cy="100" r="9" fill="none" stroke-width="2.5"/><circle cx="104" cy="100" r="9" fill="none" stroke-width="2.5"/><circle cx="71" cy="101" r="3" fill="#2a2030" stroke="none"/><circle cx="103" cy="101" r="3" fill="#2a2030" stroke="none"/><path d="M82 116 L90 116 L86 121 Z" fill="#d98a86" stroke-width="2"/></g></svg>';
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [b[i], b[k]] = [b[k], b[i]]; } return b; };
const wait = (ms) => new Promise((r) => setTimeout(r, reduceMotion ? 1 : ms));
const cap = (s) => s[0].toUpperCase() + s.slice(1);

let D = null; // content/journey.json
export let kw = null; // what the Keep is doing now: { kind, ... } for tests

/* ------------------------------------------------------------------ the Rabbit's panel */
let panel = null;
function ui() {
  if (panel) return panel;
  panel = el('aside', 'kw'); panel.id = 'kw'; panel.setAttribute('role', 'region'); panel.setAttribute('aria-label', 'The Keep'); panel.setAttribute('aria-live', 'polite');
  panel.innerHTML = `${RABBIT}<div class="kw-body"><p class="kw-kick" id="kwKick"></p><h3 class="kw-title" id="kwTitle"></h3><div id="kwText"></div><div class="kw-choices" id="kwChoices"></div><div id="kwFb"></div><div class="kw-row" id="kwRow"></div></div>`;
  $('#app').append(panel); return panel;
}
// show: kicker, title, paragraphs (strings or nodes), choices [[label, fn, cls]], buttons [[label, fn, cls, id]]
function show({ kick = '', title = '', text = [], choices = [], buttons = [], small = false }) {
  const p = ui(); p.hidden = false; p.classList.toggle('small', small); p.classList.toggle('dock', !small);
  $('#kwKick').textContent = kick; $('#kwTitle').textContent = title; $('#kwTitle').hidden = !title;
  const t = $('#kwText'); t.innerHTML = ''; text.forEach((x) => t.append(typeof x === 'string' ? el('p', null, x) : x));
  $('#kwFb').innerHTML = ''; const c = $('#kwChoices'); c.innerHTML = ''; c.classList.toggle('short', choices.every(([l]) => l.length < 26));
  choices.forEach(([label, fn, cls], i) => { const b = el('button', 'kw-choice ' + (cls || ''), label); b.type = 'button'; b.dataset.i = i; b.addEventListener('click', () => fn(b)); c.append(b); });
  const r = $('#kwRow'); r.innerHTML = '';
  buttons.forEach(([label, fn, cls, id]) => { const b = el('button', 'kw-btn ' + (cls || ''), label); b.type = 'button'; if (id) b.id = id; b.addEventListener('click', fn); r.append(b); });
  setTimeout(() => { const f = p.querySelector('.kw-choice:not([disabled]), .kw-btn'); if (f) f.focus({ preventScroll: true }); }, 80);
}
export function hidePanel() { if (panel) panel.hidden = true; }
const sourceLink = (s) => { const p = el('p', 'kw-src'), a = el('a', null, `Source: ${s.label}`); a.href = s.url; a.target = '_blank'; a.rel = 'noopener'; p.append(a); return p; };
const look = (id, dur) => new Promise((res) => { const v = spotView(id); travel(v.pos, v.look, dur || 1100, res); });
function busyKeep(kind) { closePanels(); setHover(null); setMode('keep'); kw = { kind }; $('#app').classList.add('keeping'); refreshUI(); }
function freeKeep() { setMode('palace'); kw = null; setHallLight(1); $('#app').classList.remove('keeping'); refreshUI(); }

/* ------------------------------------------------------------------ the first visit: how the rabbit hole works */
const TOUR = [
  ['Follow your curiosity down', 'Every question here has a hole under it. The well in the middle of the floor goes down into this one: why do we dream?'],
  ['Live the experiment', 'Each tunnel drops you into a real experiment, like a sleep lab at night or Jouvet\'s sleeping cats. You don\'t read about it. You try it.'],
  ['Pick the next tunnel', 'When one ends, it shows the tunnels that lead off it. Take whichever you are curious about. There is no wrong order.'],
  ['Bring something back', 'Each experiment gives you a keepsake. Climb back up the well whenever you like, and I\'ll show you how to keep it here so it stays with you.'],
];
let skipNow = null; // what Escape does while a tutorial is open
export async function tour() {
  D = D || await loadData(); busyKeep('tour');
  const done = () => { skipNow = null; const j = load(); j.toured = true; save(j); freeKeep(); hallHint(); };
  skipNow = done;
  const step = (i) => {
    if (i >= TOUR.length) { done(); return; }
    kw.step = i; const [title, text] = (D.tour || TOUR)[i] || TOUR[i], last = i === TOUR.length - 1;
    show({ kick: `How it works · ${i + 1} of ${TOUR.length}`, title, text: [text],
      buttons: [[last ? 'Got it' : 'Next', () => step(i + 1), 'primary', 'kwGo'], ...(last ? [] : [['Skip', done, 'quiet', 'kwSkip']])] });
  };
  step(0);
}
// Escape closes an open menu or panel first, and only then skips the tutorial
const panelUp = () => ['#menu', '#helpPanel', '#notePanel'].some((q) => { const x = document.querySelector(q); return x && !x.hidden; });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && skipNow && !panelUp()) { e.stopPropagation(); skipNow(); } }, true);

/* ------------------------------------------------------------------ in the hall: the Rabbit points at the well */
export async function hallHint() {
  D = D || await loadData(); if (mode !== 'palace') return;
  const j = load(), n = j.placed.length, total = D.order.length;
  const btns = [['Jump into the well', () => { hidePanel(); jumpIn(); }, 'primary', 'kwJump']];
  if (n) btns.push(['Walk the Keep', () => startWalk(), '', 'kwWalk']);
  btns.push(['How it works', () => tour(), 'quiet', 'kwHow'], ['Hide', hidePanel, 'quiet']);
  const text = !Object.keys(j.done).length
    ? [D.hint || 'The keeper\'s well in the middle of the floor goes down into the question. Jump in, and find out for yourself what sleeping brains do.']
    : n >= total ? ['Every spot in your Keep is filled. Walk it again to see what stayed, or go back down the well.'] : [`${n} of ${total} spots in your Keep are filled. The well is waiting.`];
  show({ kick: 'The Rabbit', text, buttons: btns, small: true });
}

/* ------------------------------------------------------------------ coming back up the well */
// from: the scene you climbed out of (or null on a plain visit)
export async function arrive(fromWell) {
  D = D || await loadData(); const j = load(); syncSpots(j);
  if (fromWell) { setView(new THREE.Vector3(0, -1.4, 0.05), new THREE.Vector3(0, 6, -0.6)); await new Promise((r) => travel(new THREE.Vector3(0, 2.0, 1.6), new THREE.Vector3(0, 1.1, -3), 1300, r)); }
  if (j.pending.length) { if (!j.practiced && !practicedAnywhere()) practice(); else placeAll(); return; }
  if (!fromWell && !touredAnywhere() && !Object.keys(j.done).length) { tour(); return; }
  if (j.placed.length && !j.walks.some((w) => dayOf(w.at) === dayOf(now()))) { welcome(j); return; }
  hallHint();
}
function welcome(j) {
  busyKeep('welcome');
  show({ kick: 'Welcome back', title: 'Walk your Keep first?', text: [`You left ${j.placed.length === 1 ? 'one thing' : `${j.placed.length} things`} in your Keep. Walking past them from memory, on a new day, is what makes them stay.`],
    buttons: [['Walk now', () => startWalk(), 'primary', 'kwWalkNow'], ['Not now', () => { freeKeep(); hallHint(); }, 'quiet']] });
}

/* ------------------------------------------------------------------ the practice: three lost things by the door */
async function practice() {
  busyKeep('practice'); const items = D.practice.items; kw.step = 'intro';
  let stopped = false;
  const finishPractice = () => { stopped = true; skipNow = null; const j = load(); j.practiced = true; save(j); items.forEach((it) => showSpot(it.id, true, false)); placeAll(); };
  const skip = ['Skip practice', () => { track('kw_practice_skip', { step: kw && kw.step }); finishPractice(); }, 'quiet', 'kwSkip'];
  skipNow = skip[1];
  await new Promise((r) => travel(new THREE.Vector3(0, 1.9, 1.4), new THREE.Vector3(0, 1.2, 6), 1200, r)); if (stopped) return;
  show({ kick: 'The Rabbit', title: 'Before you set it down', text: ['The keeper never wrote things down. They left each thing they wanted to remember at a spot in the Keep, as a picture too strange to forget, then walked past the spots to bring it all back.', 'Try it with three things the keeper lost by the door: a key, a candle and a feather.'],
    buttons: [['Show me', () => placePractice(0), 'primary', 'kwGo'], skip] });
  async function placePractice(i) {
    if (stopped) return;
    if (i >= items.length) { turnAway(); return; }
    const it = items[i]; kw.step = 'place'; kw.i = i; await look(it.id, 900); if (stopped) return;
    const opts = shuffle([['plain', it.plain], ['vivid', it.vivid]]);
    show({ kick: `Practice ${i + 1} of 3`, title: `Leave ${it.object} on ${it.spot}`, text: ['Which picture will you remember tomorrow?'],
      choices: opts.map(([kind, label]) => [label, (b) => picked(kind, b)]), buttons: [skip] });
    function picked(kind, b) {
      track('kw_practice_pick', { item: it.id, kind }); showSpot(it.id, true, true);
      $('#kwChoices').querySelectorAll('button').forEach((x) => { x.disabled = true; }); b.classList.add(kind === 'vivid' ? 'right' : 'wrong');
      const fb = kind === 'vivid' ? 'Yes. Big, strange and moving pictures stick. See it there now, on ' + it.spot + '.' : `That one slips away by tomorrow. Make it big, strange or moving: ${it.vivid}`;
      $('#kwFb').append(el('p', 'kw-fb', fb));
      $('#kwRow').append(Object.assign(el('button', 'kw-btn primary', i + 1 < items.length ? 'Next' : 'Done'), { type: 'button', id: 'kwNext', onclick: () => placePractice(i + 1) }));
      setTimeout(() => { const x = $('#kwNext'); if (x) x.focus({ preventScroll: true }); }, 60);
    }
  }
  async function turnAway() {
    kw.step = 'away'; items.forEach((it) => showSpot(it.id, true, false));
    show({ kick: 'The Rabbit', text: ['Now turn away, and walk back to the door in your head.'], buttons: [skip] });
    await new Promise((r) => travel(PALACE_EYE, PALACE_LOOK, 1100, r)); await wait(900);
    let right = 0;
    for (let i = 0; i < items.length; i++) { if (stopped) return; right += await askPractice(i); }
    if (stopped) return;
    kw.step = 'result'; skipNow = null;
    show({ kick: 'The method of loci', title: `${right} of 3 from memory`, text: [D.practice.result, sourceLink(D.practice.source), 'Now do it for real, with what you brought back up the well.'],
      buttons: [['Set it down', () => { stopped = true; const j = load(); j.practiced = true; save(j); items.forEach((it) => showSpot(it.id, true, false)); placeAll(); }, 'primary', 'kwGo']] });
  }
  function askPractice(i) {
    return new Promise(async (res) => {
      const it = items[i]; kw.step = 'recall'; kw.i = i; await look(it.id, 900); if (stopped) return;
      show({ kick: `Walk back ${i + 1} of 3`, title: `What was on ${it.spot}?`, choices: items.map((x) => [cap(x.object), (b) => answer(x.id === it.id, b)]), buttons: [skip] });
      function answer(ok, b) {
        showSpot(it.id, true, true); $('#kwChoices').querySelectorAll('button').forEach((x) => { x.disabled = true; if (x.textContent === cap(it.object)) x.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        $('#kwFb').append(el('p', 'kw-fb', ok ? 'Yes.' : `It was ${it.object}: ${it.vivid}`));
        $('#kwRow').append(Object.assign(el('button', 'kw-btn primary', 'Next'), { type: 'button', id: 'kwNext', onclick: () => res(ok ? 1 : 0) }));
        setTimeout(() => { const x = $('#kwNext'); if (x) x.focus({ preventScroll: true }); }, 60);
      }
    });
  }
}

/* ------------------------------------------------------------------ setting down what you brought back */
async function placeAll() {
  busyKeep('place'); const j = load(), queue = j.pending.slice();
  for (const id of queue) {
    const k = D.scenes[id].keepsake; kw.scene = id; await look(id, 1100);
    showSpot(id, true, true);
    await new Promise((res) => show({ kick: `From ${D.scenes[id].title}`, title: `${cap(k.object)}, on ${k.spot}`, text: [el('p', 'kw-pic', k.picture), (() => { const p = el('p', 'kw-mean'); p.append(el('b', null, 'Why it is here: '), k.meaning); return p; })(), sourceLink(k.source), 'Picture it there for a moment, moving.'],
      buttons: [['I can see it', res, 'primary', 'kwSeen']] }));
    const jj = load(); jj.pending = jj.pending.filter((x) => x !== id); if (!jj.placed.some((p) => p.scene === id)) jj.placed.push({ scene: id, at: new Date(now()).toISOString() }); save(jj);
    track('kw_place', { scene: id });
  }
  kw.step = 'ready';
  show({ kick: 'The Rabbit', title: 'Now from memory', text: ['The lights go down, and the things you left fade out. Walk past each spot and bring back what you left there, and what it means.'],
    buttons: [['Start the walk', () => startWalk(), 'primary', 'kwWalkGo']] });
}

/* ------------------------------------------------------------------ the recall walk */
export async function startWalk() {
  D = D || await loadData(); const j = load(); if (!j.placed.length || busy) return;
  busyKeep('walk'); syncSpots(j, true); setHallLight(0.5);
  const route = D.order.filter((id) => j.placed.some((p) => p.scene === id)), queue = route.slice(), first = {}, tries = {};
  kw.route = route;
  while (queue.length) {
    const id = queue.shift(); tries[id] = (tries[id] || 0) + 1; kw.scene = id;
    const ok = await askSpot(id, tries[id] > 1 ? 'Walk · one more try' : `Walk · spot ${route.indexOf(id) + 1} of ${route.length}`, tries[id] > 1);
    if (first[id] == null) first[id] = ok;
    if (!ok && tries[id] < 2) queue.push(id); // a miss comes back once, at the end of the walk
  }
  kw.step = 'done'; const got = route.filter((id) => first[id]).length, jj = load();
  jj.walks.push({ at: new Date(now()).toISOString(), n: route.length, first: got }); save(jj);
  track('kw_walk', { n: route.length, first: got });
  syncSpots(jj); setHallLight(1);
  await new Promise((r) => travel(PALACE_EYE, PALACE_LOOK, 1000, r));
  const missed = route.filter((id) => !first[id]).map((id) => D.scenes[id].keepsake.object);
  const allSix = route.length === D.order.length;
  show({ kick: 'Walk done', title: `${got} of ${route.length} right first time`, text: [missed.length ? `Worth another look: ${missed.join(', ')}.` : 'Every spot came back.', allSix ? 'Every spot in your Keep is filled.' : `${D.order.length - route.length} spot${D.order.length - route.length === 1 ? ' is' : 's are'} still under a cloth. Go back down the well to fill ${D.order.length - route.length === 1 ? 'it' : 'them'}.`, 'Walk it again tomorrow: remembering on a new day is what makes it stay.'],
    buttons: allSix ? [['Go on', () => why(), 'primary', 'kwDone']] : [['Back to the hall', () => { freeKeep(); hallHint(); }, 'primary', 'kwDone']] });
}
// one spot: which thing, then what it means; resolves true if both were right
function askSpot(id, kick, again) {
  return new Promise(async (res) => {
    const k = D.scenes[id].keepsake; kw.step = 'object'; await look(id, 1000);
    const miss = (b, rightLabel) => {
      showSpot(id, true, true); $('#kwChoices').querySelectorAll('button').forEach((x) => { x.disabled = true; if (x.textContent === rightLabel) x.classList.add('right'); }); b.classList.add('wrong');
      $('#kwFb').append(el('p', 'kw-pic', k.picture), (() => { const p = el('p', 'kw-mean'); p.append(el('b', null, 'It means: '), k.meaning); return p; })(), el('p', 'kw-fb', again ? 'Look at it once more before you go on.' : 'This spot comes back at the end of the walk.'));
      $('#kwRow').append(Object.assign(el('button', 'kw-btn primary', 'Next'), { type: 'button', id: 'kwNext', onclick: () => res(false) }));
      setTimeout(() => { const x = $('#kwNext'); if (x) x.focus({ preventScroll: true }); }, 60);
    };
    // a question with only two spots adds a couple of things that were never left anywhere, so the answer isn't a coin toss
    const objs = [...D.order.map((s) => D.scenes[s].keepsake.object), ...(D.decoys || [])];
    show({ kick, title: `What did you leave on ${k.spot}?`, choices: objs.map((o) => [cap(o), (b) => {
      if (o !== k.object) { track('kw_recall', { scene: id, stage: 'object', ok: false }); miss(b, cap(k.object)); return; }
      kw.step = 'meaning'; b.classList.add('right');
      const opts = shuffle([k.meaning, ...k.wrong]);
      show({ kick, title: `Yes, ${k.object}. What does it mean?`, choices: opts.map((m) => [m, (bb) => {
        if (m !== k.meaning) { track('kw_recall', { scene: id, stage: 'meaning', ok: false }); miss(bb, k.meaning); return; }
        track('kw_recall', { scene: id, stage: 'meaning', ok: true }); showSpot(id, true, true); bb.classList.add('right');
        $('#kwChoices').querySelectorAll('button').forEach((x) => { x.disabled = true; });
        $('#kwFb').append(el('p', 'kw-fb', 'Yes.'));
        setTimeout(() => res(true), reduceMotion ? 400 : 1100);
      }]) });
    }]) });
  });
}

/* ------------------------------------------------------------------ the end: so, why do we dream? */
async function why() {
  kw.kind = 'why'; const jj = load(); jj.why = true; save(jj);
  const ul = el('ul', 'kw-why');
  D.order.forEach((id) => { const k = D.scenes[id].keepsake, li = el('li'); li.append(el('b', null, `${cap(k.object)}, on ${k.spot}: `), k.meaning); ul.append(li); });
  show({ kick: 'The Rabbit', title: D.why.intro, text: ['Walk it in your head: here is what your Keep holds.', ul, D.why.close],
    buttons: [['Back to the hall', () => { freeKeep(); hallHint(); }, 'primary', 'kwDone']] });
  track('kw_why', {});
}

// a fresh journey, for testing and the menu
export function setD(v) { D = v; }
