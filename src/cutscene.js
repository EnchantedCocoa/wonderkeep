// 도입부 컷신: 그려진 다섯 장면을 겹쳐 천천히 움직이고, 일지 글씨와 등불 빛, 먼지를 코드로 더한다
import { $, reduceMotion } from './env.js';
import { caption } from './sound.js';

const SRC = (n) => new URL(`../assets/intro/intro-${n}.jpg`, import.meta.url).href;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const img = (n, cls) => { const i = el('img', cls); i.src = SRC(n); i.alt = ''; i.decoding = 'async'; return i; };
let run = null; // { root, timers, anims, raf, done }

// one shot: its layers, how long it holds, and the slow camera move over it
function shot(layers, sec, from, to, origin) {
  const s = el('div', 'shot'); s.append(...layers); s.style.transformOrigin = origin || '50% 50%';
  s.move = () => (reduceMotion ? null : s.animate([{ transform: from }, { transform: to }], { duration: (sec + 2) * 1000, easing: 'ease-in-out', fill: 'both' }));
  return s;
}
function dust(canvas) {
  const g = canvas.getContext('2d'), P = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.8, v: 0.004 + Math.random() * 0.012, p: Math.random() * 6 }));
  const tick = (t) => {
    if (!run) return; const w = (canvas.width = canvas.clientWidth), h = (canvas.height = canvas.clientHeight);
    g.clearRect(0, 0, w, h);
    for (const d of P) { d.y -= d.v / 60; if (d.y < -0.02) d.y = 1.02; const x = (d.x + Math.sin(t / 2300 + d.p) * 0.012) * w; g.fillStyle = `rgba(255,226,170,${0.10 + 0.16 * (0.5 + 0.5 * Math.sin(t / 900 + d.p))})`; g.beginPath(); g.arc(x, d.y * h, d.r, 0, 7); g.fill(); }
    run.raf = requestAnimationFrame(tick);
  };
  if (!reduceMotion) run.raf = requestAnimationFrame(tick);
}

// plays about 25 seconds and ends on the title, then calls done; stopCutscene ends it early
export function playCutscene(done) {
  if (run) return;
  const root = $('#cutscene'), stage = el('div', 'stage'); root.innerHTML = ''; root.hidden = false; root.classList.remove('out');
  run = { root, timers: [], anims: [], raf: 0, done };
  const glow = (x, y, size, cls) => { const d = el('div', 'glow ' + (cls || '')); d.style.cssText = `left:${x}%;top:${y}%;width:${size}%`; return d; };
  // 1 the path: far plate, the lit window, near trees that move faster
  const s1 = shot([img('1-path', 'plate'), glow(67.4, 38.5, 5, 'flicker')], 4.5, 'scale(1.02)', 'scale(1.12)', '66% 40%');
  const trees = img('1-trees', 'plate trees'); trees.move = () => (reduceMotion ? null : trees.animate([{ transform: 'scale(1.06)' }, { transform: 'scale(1.42)' }], { duration: 6500, easing: 'ease-in', fill: 'both' }));
  s1.append(trees);
  // 2 the door: the lantern lights itself
  const lit = img('2-door-lit', 'plate over');
  const s2 = shot([img('2-door', 'plate'), lit], 4, 'scale(1.0)', 'scale(1.14)', '52% 62%');
  // 3 the hall: one lit candle is dimmed so the lantern stays the first light
  const s3 = shot([img('3-hall', 'plate'), el('div', 'dim')], 4, 'scale(1.12) translateX(2.5%)', 'scale(1.12) translateX(-2.5%)');
  // 4 the journal: the line writes itself, then the ink fades
  const ink = el('div', 'ink'); ink.append(el('p', 'l1', 'I kept everything I wondered about here.'), el('p', 'l2', 'Now I can’t remember why.'));
  const s4 = shot([img('4-journal', 'plate'), ink], 5.5, 'scale(1.0)', 'scale(1.08)', '50% 55%');
  // 5 the cloth lifts, and the light that comes out of it becomes the title
  const lifted = img('5-lifted', 'plate over');
  const s5 = shot([img('5-cloth', 'plate'), lifted], 4, 'scale(1.0)', 'scale(1.1)', '50% 46%');
  const title = el('div', 'title-card'); title.innerHTML = `<div class="bloom"></div><h1 aria-label="Wonderkeep">${wordmark()}</h1><p>wonder \u00b7 wander \u00b7 keep</p>`;
  const motes = el('canvas', 'motes'), shots = [s1, s2, s3, s4, s5];
  stage.append(...shots, motes); root.append(stage, title); dust(motes);
  const at = (sec, fn) => run.timers.push(setTimeout(() => { if (run) fn(); }, sec * 1000));
  const show = (s, text) => { shots.forEach((x) => x.classList.toggle('on', x === s)); const a = s.move(); if (a) run.anims.push(a); caption(text); };
  show(s1, 'wind in the trees'); const ta = trees.move(); if (ta) run.anims.push(ta);
  at(4.5, () => show(s2, 'a slow tick begins')); at(6, () => lit.classList.add('on'));
  at(8.5, () => show(s3, 'whispers under the cloths'));
  at(12.5, () => { show(s4, 'the tick, slower'); ink.classList.add('write'); }); at(16.3, () => ink.classList.add('fade'));
  at(17.8, () => show(s5, 'the lantern hums'));
  at(19.2, () => { lifted.classList.add('on'); window.dispatchEvent(new CustomEvent('motif', { detail: 'root' })); });
  at(20.6, () => title.classList.add('on'));
  at(25.5, () => stopCutscene());
}
// the wordmark: its second letter is drawn as an o with the stem of an a, so it reads wonder and wander
export function wordmark() {
  return 'W<svg class="oa" viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="27" cy="39" rx="19" ry="20" fill="none" stroke="currentColor" stroke-width="8.5"/><path class="stem" d="M49.5 20 V52 q0 6 7 6" fill="none" stroke="currentColor" stroke-width="7.5" stroke-linecap="round"/></svg>nderkeep';
}
export function stopCutscene(silent) {
  if (!run) return; const r = run; run = null;
  r.timers.forEach(clearTimeout); cancelAnimationFrame(r.raf);
  r.root.classList.add('out'); setTimeout(() => { if (!run) { r.root.hidden = true; r.root.innerHTML = ''; } }, reduceMotion ? 60 : 1300);
  if (!silent && r.done) r.done();
}
export const cutscenePlaying = () => !!run;
