// 그림책 장소 화면: 그림 한 장, 등불, 찾을 것, 토끼 안내자, 그리고 장소의 모든 것을 담는 키퍼의 수첩
import { $, reduceMotion } from './env.js';
import { NODES, PLACES, STORY, TYPE, WORLD, threadsOf } from './content.js';
import { isKept, isSeen, state } from './store.js';
import { track } from './log.js';
import { back, goTunnel, home, openFork } from './travel.js';
import { openKeep } from './keep.js';
import { refreshUI } from './ui.js';
import { closePano, openPano, project, renderPano, turnTo } from './pano.js';

const IMG = { w: 1920, h: 1045 };
const TOUCH = matchMedia('(hover: none)').matches; // no lantern on a touchscreen: the glints stay lit and the dark is lighter
export let story = null; // { id, s (its entry), found: Set }
export const storyOn = () => !!story;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const pct = (v) => (v * 100).toFixed(2) + '%';
const app = $('#app'), root = $('#story'), box = $('#sBox'), pins = $('#sPins'), img = $('#sPaint'), bubble = $('#sBubble'), rabbit = $('#sRabbit'), book = $('#sBook'), spread = $('#sSpread');

/* ------------------------------------------------------------------ entering and leaving a painted place */
export function enterStory(id) {
  const s = STORY[id]; leaveStory(); if (!s) return false;
  story = { id, s, found: new Set() };
  app.classList.add('instory'); root.hidden = false;
  img.src = s.img; img.alt = s.alt || PLACES[id];
  $('#sPlace').textContent = PLACES[id]; $('#sTitle').textContent = NODES[id].title; $('#sStamp').classList.remove('dim');
  root.querySelectorAll('.glint,.door,.react,.s-overlay').forEach((e) => e.remove());
  const pano = !!s.pano, host = pano ? pins : box; root.classList.toggle('pano', pano);
  if (pano) openPano(s.pano, s.view || 0.5); else closePano();
  // a 360° room says so as you arrive, so it is not taken for a flat picture
  const dragCue = $('#sDrag'); dragCue.classList.remove('on'); if (pano) { void dragCue.offsetWidth; dragCue.classList.add('on'); }
  const place = (e, at) => { if (pano) { e.dataset.u = at[0]; e.dataset.v = at[1]; e.addEventListener('focus', () => turnTo(at[0], at[1])); } else { e.style.left = pct(at[0]); e.style.top = pct(at[1]); } };
  // a real artwork set into the painting's empty frame, kept in its own shape
  if (s.overlay) { const o = el('img', 's-overlay'); o.src = s.overlay.src; o.alt = ''; Object.assign(o.style, { left: pct(s.overlay.box[0]), top: pct(s.overlay.box[1]), width: pct(s.overlay.box[2]), height: pct(s.overlay.box[3]) }); box.append(o); }
  s.finds.forEach((f) => {
    const g = el('button', 'glint'); g.type = 'button'; g.dataset.find = f.id; place(g, f.at);
    g.setAttribute('aria-label', f.tip); g.append(el('span', 'lbl', esc(f.tip)));
    g.addEventListener('click', (e) => { e.stopPropagation(); if (f.try) openTry(f, g); else find(f.id, g); });
    host.append(g); buildReact(f, host, place);
  });
  (s.doors || []).forEach((d) => {
    const th = threadsOf(id).find((t) => t.to === d.to); if (!th || !NODES[d.to]) return;
    const ty = TYPE[th.type] || TYPE.leap, b = el('button', d.at[1] > 0.6 ? 'door up' : 'door'); b.type = 'button'; b.dataset.to = d.to; place(b, d.at);
    b.innerHTML = `<span class="ty">${ty.icon} ${ty.word}</span>${esc(d.term)}<span class="q">${esc(th.tease)}${isSeen(d.to) ? ` (been: ${esc(NODES[d.to].title)})` : ''}</span>`;
    b.setAttribute('aria-label', `${d.term}: ${ty.word.toLowerCase()}, ${th.tease}`);
    b.addEventListener('click', (e) => { e.stopPropagation(); follow(d.to, 'word'); });
    host.append(b);
  });
  layout(); renderCount(); renderBook();
  const a = s.arrive || [];
  // one line on arrival, not a chain of them: the last one, which says what to do
  if (a.length) setTimeout(() => { if (story && story.id === id && !story.found.size && !quiet) say(a[a.length - 1], 5500); }, 900);
  setTimeout(() => { if (story && story.id === id) $('#sStamp').classList.add('dim'); }, 6000);
  return true;
}
export function leaveStory() {
  if (!story) return;
  closeTry(); closePano(); story = null; app.classList.remove('instory'); root.hidden = true; spread.hidden = true; bubble.classList.remove('on');
  document.querySelectorAll('.slip').forEach((e) => e.remove());
}

/* ------------------------------------------------------------------ the painting covers the screen and drifts with your gaze */
let W = 0, H = 0, aimX = 0, aimY = 0, gx = 0, gy = 0, lx = innerWidth / 2, ly = innerHeight / 2, idle = 0, t0 = performance.now(), last = t0;
function layout() {
  const s = Math.max(innerWidth / IMG.w, innerHeight / IMG.h) * 1.07; W = IMG.w * s; H = IMG.h * s;
  box.style.width = W + 'px'; box.style.height = H + 'px';
  box.querySelectorAll('.react.wiggle').forEach((r) => { r.style.backgroundSize = `${W}px ${H}px`; r.style.backgroundPosition = `${-r._box[0] * W}px ${-r._box[1] * H}px`; });
}
addEventListener('resize', () => { if (story) layout(); sizeMotes(); });
addEventListener('pointermove', (e) => { lx = e.clientX; ly = e.clientY; aimX = e.clientX / innerWidth - 0.5; aimY = e.clientY / innerHeight - 0.5; idle = 0; });
const cv = $('#sMotes'), cx = cv.getContext('2d'); let motes = [];
function sizeMotes() { cv.width = innerWidth; cv.height = innerHeight; motes = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.8, v: 0.002 + Math.random() * 0.006, p: Math.random() * 6 })); }
sizeMotes();
// called from the frame loop while a painted place is up
export function storyFrame(now) {
  if (!story) return;
  const t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now; idle += dt;
  const k = reduceMotion ? 1 : 0.06; gx += (aimX - gx) * k; gy += (aimY - gy) * k;
  const ox = (innerWidth - W) / 2 - gx * (W - innerWidth) * 0.9, oy = (innerHeight - H) / 2 - gy * (H - innerHeight) * 0.9 + (reduceMotion ? 0 : Math.sin(t * 0.15) * 6);
  const flick = reduceMotion ? 0 : Math.sin(t * 7.3) * 4 + Math.sin(t * 13.1) * 3, L = story.s.light || [0.5, 0.3];
  let bx, by;
  if (story.s.pano) {
    // 360°: draw the sphere, then move every pin to where its point of the painting is now (hidden when behind you)
    renderPano();
    pins.querySelectorAll('[data-u]').forEach((e) => { const q = project(+e.dataset.u, +e.dataset.v); e.classList.toggle('away', !q); if (q) e.style.transform = `translate(${q.x}px,${q.y}px)`; });
    const q = project(L[0], L[1]); bx = q ? q.x : -2000; by = q ? q.y + flick : -2000;
  } else {
    box.style.transform = `translate(${ox}px,${oy}px)`;
    bx = ox + L[0] * W; by = oy + L[1] * H + flick;
  }
  const st = root.style;
  st.setProperty('--lx', lx + 'px'); st.setProperty('--ly', ly + 'px'); st.setProperty('--bx', bx + 'px'); st.setProperty('--by', by + 'px');
  $('#sLantern').style.transform = `translate(${lx}px,${ly}px)`;
  root.querySelectorAll('.glint').forEach((g) => { const r = g.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - lx, r.top + r.height / 2 - ly); g.style.setProperty('--near', TOUCH ? '0.8' : Math.max(0, 1 - d / 260).toFixed(2)); });
  cx.clearRect(0, 0, cv.width, cv.height);
  for (const m of motes) {
    if (!reduceMotion) { m.y -= m.v * dt * 6; m.x += Math.sin(t * 0.4 + m.p) * 0.00025; if (m.y < 0) m.y = 1; }
    const px = m.x * cv.width - gx * 40, py = m.y * cv.height - gy * 30;
    const light = Math.max(0, 1 - Math.hypot(px - bx, py - by) / 420) + Math.max(0, 1 - Math.hypot(px - lx, py - ly) / 240);
    cx.fillStyle = `rgba(255,214,150,${Math.min(0.85, 0.08 + light * 0.7)})`; cx.beginPath(); cx.arc(px, py, m.r, 0, 7); cx.fill();
  }
  // a nudge when nothing has been found for a while
  if (idle > 45 && story.found.size < story.s.finds.length && !busy && !quiet) { idle = 0; const f = story.s.finds.find((x) => !story.found.has(x.id)); say(`Try the lantern over there. ${f.tip}`); }
}

/* ------------------------------------------------------------------ the Rabbit */
let sayTimer = 0, busy = false, quiet = false;
// while the tutorial speaks in a place, the Rabbit keeps its arrival lines and nudges to itself
export function setQuiet(v) { if (v && !quiet) bubble.classList.remove('on'); quiet = v; }
export function say(text, ms = 6500) {
  bubble.textContent = text; bubble.classList.add('on'); rabbit.classList.remove('talk'); void rabbit.getBoundingClientRect(); rabbit.classList.add('talk');
  clearTimeout(sayTimer); sayTimer = setTimeout(() => bubble.classList.remove('on'), ms);
}

/* ------------------------------------------------------------------ reactions: what a found thing does */
function buildReact(f, host, place) {
  const r = f.react; if (!r) return;
  if (r.kind === 'glow') r.at.forEach((at) => { const g = el('div', 'react glow'); g.dataset.find = f.id; place(g, at); host.append(g); });
  else if (r.kind === 'wiggle') { const w = el('div', 'react wiggle'); w.dataset.find = f.id; w._box = r.box; Object.assign(w.style, { left: pct(r.box[0]), top: pct(r.box[1]), width: pct(r.box[2]), height: pct(r.box[3]), backgroundImage: `url(${story.s.img})` }); box.append(w); }
  else if (r.kind === 'ink') {
    const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'react ink'); s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('preserveAspectRatio', 'none'); s.dataset.find = f.id;
    Object.assign(s.style, { left: pct(r.box[0]), top: pct(r.box[1]), width: pct(r.box[2]), height: pct(r.box[3]), transform: r.skew ? `skewY(${r.skew}deg)` : '' });
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', r.d); p.setAttribute('vector-effect', 'non-scaling-stroke'); s.append(p);
    if (r.label) { const t = el('span', 'react inklbl', esc(r.label)); t.dataset.find = f.id; t.style.left = pct(r.box[0] + r.box[2] * 0.6); t.style.top = pct(r.box[1] + r.box[3] * 0.55); box.append(t); }
    box.append(s);
  }
}
function react(id) { root.querySelectorAll(`.react[data-find="${id}"]`).forEach((e) => { e.classList.remove('on'); void e.getBoundingClientRect(); e.classList.add('on'); }); }

/* ------------------------------------------------------------------ finding things */
// a line with the place's door words as buttons
function linked(line, cls) {
  let html = esc(line);
  (story.s.doors || []).forEach((d) => { if (line.includes(d.term) && NODES[d.to]) html = html.replace(esc(d.term), `<button type="button" class="${cls}" data-to="${d.to}">${esc(d.term)}</button>`); });
  return html;
}
export function find(id, from) {
  if (!story || story.found.has(id)) return;
  const f = story.s.finds.find((x) => x.id === id); if (!f) return;
  story.found.add(id); busy = true; track('discover', { world: story.id, id });
  root.querySelector(`.glint[data-find="${id}"]`).classList.add('done');
  react(id); bubble.classList.remove('on'); // the found line is the only box; the Rabbit stays quiet
  const sid = story.id, done = () => { busy = false; if (!story || story.id !== sid) return; book.classList.remove('glow'); void book.offsetWidth; book.classList.add('glow'); renderCount(); renderBook(); afterFind(f); };
  // a slip writes the line, then flies into the journal
  const s = el('div', 'slip', `<p>${linked(f.line, 'w')}</p>`); s.setAttribute('aria-hidden', 'true'); document.body.append(s);
  const r = (from || book).getBoundingClientRect();
  s.style.left = Math.min(innerWidth - s.offsetWidth - 16, Math.max(16, r.left - s.offsetWidth / 2)) + 'px';
  s.style.top = Math.max(16, Math.min(innerHeight - s.offsetHeight - 150, r.top - s.offsetHeight - 20)) + 'px';
  $('#sLive').textContent = `Written in the journal: ${f.line}`;
  setTimeout(() => {
    const b = book.getBoundingClientRect(); s.style.left = b.left + b.width / 2 - s.offsetWidth / 2 + 'px'; s.style.top = b.top - s.offsetHeight / 2 + 'px'; s.classList.add('fly');
    setTimeout(() => { s.remove(); done(); }, reduceMotion ? 30 : 900);
  }, reduceMotion ? 1600 : 3600);
}
function afterFind(f) {
  const doorsNow = (story.s.doors || []).filter((d) => story.s.finds.some((x) => story.found.has(x.id) && x.line.includes(d.term)));
  doorsNow.forEach((d) => { const b = root.querySelector(`.door[data-to="${d.to}"]`); if (b) b.classList.add('on'); });
  if (story.found.size === story.s.finds.length) setTimeout(() => story && say(story.s.full || 'That’s the page full. Keep it, or follow a word that glows.', 9000), 300);
}
export const pageFull = () => !!story && story.found.size === story.s.finds.length;

/* ------------------------------------------------------------------ the keeper's journal */
function renderCount() { $('#sCount').textContent = story ? `${story.found.size} of ${story.s.finds.length}` : ''; }
function renderBook() {
  if (!story) return;
  const { id, s } = story, w = WORLD[id];
  $('#jPlace').textContent = PLACES[id]; $('#jTitle').textContent = NODES[id].title;
  const ol = $('#jLines'); ol.textContent = '';
  s.finds.forEach((f) => { const li = el('li', story.found.has(f.id) ? '' : 'gap', story.found.has(f.id) ? linked(f.line, 'w') : '…'); ol.append(li); });
  const srcs = [...new Map((w.claims || []).filter((c) => c.checked).map((c) => [c.source, c])).keys()];
  $('#jSrc').innerHTML = srcs.length ? 'Sources: ' + srcs.map((u, k) => `<a href="${u}" target="_blank" rel="noopener">${esc(new URL(u).hostname.replace(/^www\./, ''))}</a>`).join(', ') : '';
  const full = pageFull(), left = s.finds.length - story.found.size;
  const idea = (w.keyPoints && w.keyPoints[0] ? w.keyPoints[0].text : w.summary) || '';
  $('#jIdea').textContent = full ? (/[.?!]$/.test(idea) ? idea : idea + '.') : `Not clear yet. ${left} more ${left === 1 ? 'thing' : 'things'} to find here.`;
  // every way on: each thread with its question, the fork, back and up
  const ul = $('#jWays'); ul.textContent = '';
  threadsOf(id).forEach((t) => {
    const d = (s.doors || []).find((x) => x.to === t.to), ty = TYPE[t.type] || TYPE.leap, li = el('li'), b = el('button', '', `<small>${ty.icon} ${ty.word}${d ? ' · ' + esc(d.term) : ''}${isSeen(t.to) ? ' · been' : ''}</small>${esc(t.tease)}`);
    b.type = 'button'; b.dataset.to = t.to; li.append(b); ul.append(li);
  });
  const k = $('#jKeep'); k.disabled = isKept(id); $('#jKeepTxt').textContent = isKept(id) ? 'Kept in the Keep' : 'Keep this page';
  $('#jBack').disabled = state.path.length < 2;
}
export function openBook() { if (!story) return; renderBook(); spread.hidden = false; $('#jClose').focus({ preventScroll: true }); track('journal', { world: story.id }); }
export function closeBook() { if (spread.hidden) return; spread.hidden = true; book.focus({ preventScroll: true }); }
export const bookOpen = () => !spread.hidden;
function follow(to, via) { closeBook(); say('Down we go!', 1600); track('word_door', { from: story && story.id, to, via }); goTunnel(to, 'link'); }
book.addEventListener('click', openBook);
spread.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab') return;
  const f = [...spread.querySelectorAll('button:not([disabled]),a[href]')].filter((x) => x.offsetParent), first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});
$('#jClose').addEventListener('click', closeBook);
spread.addEventListener('click', (e) => {
  if (e.target === spread) { closeBook(); return; }
  const b = e.target.closest('button[data-to]'); if (b) follow(b.dataset.to, b.classList.contains('w') ? 'word' : 'way');
});
// door words on a flying slip work too
document.addEventListener('click', (e) => { const b = e.target.closest('.slip button[data-to]'); if (b) follow(b.dataset.to, 'word'); });
$('#jKeep').addEventListener('click', () => { if (!story) return; openKeep(); renderBook(); say('Kept. It’ll wait for you in the Keep, and you’ll give it your own words there.'); refreshUI(); });
$('#jFork').addEventListener('click', () => { closeBook(); openFork(); });
$('#jBack').addEventListener('click', () => { closeBook(); back(); });
$('#jHome').addEventListener('click', () => { closeBook(); home(); });
$('#jMore').addEventListener('click', () => { closeBook(); const m = $('#menu'); m.hidden = false; const f = m.querySelector('button:not([disabled])'); if (f) f.focus({ preventScroll: true }); });

/* ------------------------------------------------------------------ trying it: guess first, then do it on paper, then see; the line goes in the journal */
const tryBox = $('#sTry'), tryQ = $('#tryQ'), tryBody = $('#tryBody');
let trying = null;
export const tryOpen = () => !!trying;
async function openTry(f, from) {
  if (trying || !story) return;
  const p = WORLD[story.id].predict, mod = await import(`./tries/${f.try}.js`);
  trying = { f, from, mod, p, dispose: null, t0: 0, correct: null, world: story.id };
  tryBox.hidden = false; root.classList.add('trying'); say(p ? 'Guess first. Then we find out.' : 'Go on, try it.', 3500);
  if (p) {
    tryQ.textContent = p.question; tryBody.textContent = '';
    const row = el('div', 't-choices');
    p.options.forEach((o, i) => { const b = el('button', 'mv', esc(o)); b.type = 'button'; b.addEventListener('click', () => { trying.correct = i === p.answer; track('predict', { world: trying.world, choice: i, correct: trying.correct }); startDo(); }); row.append(b); });
    tryBody.append(row); row.querySelector('button').focus({ preventScroll: true });
  } else startDo();
}
function startDo() {
  tryQ.textContent = trying.mod.intro; tryBody.textContent = ''; trying.t0 = performance.now();
  trying.dispose = trying.mod.mount(tryBody, { reduceMotion, done: ({ shown, note }) => seeIt(shown, note) });
}
function seeIt(shown, note) {
  if (!trying) return;
  track('interact', { world: trying.world, sec: Math.round((performance.now() - trying.t0) / 1000), shown: !!shown });
  const { p, correct } = trying;
  tryQ.textContent = correct === true ? 'Your guess was right.' : correct === false ? 'Your guess was off.' : 'There it is.';
  tryBody.textContent = ''; if (note) tryBody.append(el('p', 't-note', esc(note))); if (p) tryBody.append(el('p', 't-reveal', esc(p.reveal)));
  const b = el('button', 'mv dig', 'Write it in the journal'); b.type = 'button';
  b.addEventListener('click', () => { const { f, from } = trying; closeTry(); find(f.id, from); });
  tryBody.append(b); b.focus({ preventScroll: true });
}
export function closeTry() {
  if (!trying) return;
  if (trying.dispose) trying.dispose();
  const back = trying.from; trying = null; tryBox.hidden = true; tryBody.textContent = ''; root.classList.remove('trying');
  if (back && back.isConnected) back.focus({ preventScroll: true });
}
$('#tryClose').addEventListener('click', closeTry);
