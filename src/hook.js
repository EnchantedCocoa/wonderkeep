// 도입부(lite) "잊어버린 관리인": 문턱 화면, 덮개 덮인 홀, 등불, 사라지는 일지, 질문 선반
import { $, FONT_DISPLAY, reduceMotion } from './env.js';
import { BANK, DOORS, Q } from './content.js';
import { SPOT_COUNT, now, save, state } from './store.js';
import { bearingPos } from './helpers.js';
import { makeGlow, makeLabel } from './textures.js';
import { palace, palaceUpdates, setHallLight, spots } from './palace-scene.js';
import { PALACE_EYE, PALACE_LOOK, dig, mode, travel } from './travel.js';
import { closePanels, refreshUI, say } from './ui.js';
import { enableSound, motif, setScene } from './sound.js';
import { track } from './log.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export let hook = null; // { t0, step, timers } while the intro runs
let enteredAt = 0, logged = false;

/* ------------------------------------------------------------------ the threshold: the click that starts the sound */
export function threshold(after) {
  const t = $('#threshold'); t.hidden = false; $('#btnFull').hidden = !document.fullscreenEnabled;
  const go = (withSound) => {
    t.hidden = true; enteredAt = now();
    if (withSound) enableSound(); else { state.settings.muted = true; save(); }
    after();
  };
  $('#btnEnter').onclick = () => go(true); $('#btnEnterQuiet').onclick = () => go(false);
  $('#btnFull').onclick = () => { document.documentElement.requestFullscreen().catch(() => {}); };
  setTimeout(() => $('#btnEnter').focus({ preventScroll: true }), 60);
}

/* ------------------------------------------------------------------ the hall as the keeper left it */
const props = new THREE.Group(); props.visible = false; palace.add(props);
const dust = new THREE.MeshBasicMaterial({ color: 0x5a4a38, transparent: true, opacity: 0.38, depthWrite: false });
// footprints from the door toward the hole that stop mid-floor
for (let k = 0; k < 9; k++) {
  const f = new THREE.Mesh(new THREE.CircleGeometry(0.09, 16), dust); f.scale.set(0.6, 1.35, 1); f.rotation.x = -Math.PI / 2;
  f.position.set((k % 2 ? 0.13 : -0.13) - 0.6 + k * 0.03, 0.016, 5.9 - k * 0.42); props.add(f);
}
const stone = new THREE.MeshStandardMaterial({ color: 0xd6c9ae, roughness: 0.9 });
const bare = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 1.0, 24), stone); bare.position.set(-2.5, 0.5, -2.2); props.add(bare);
const fallen = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe8dfcc, roughness: 1 }));
fallen.scale.set(1.2, 0.18, 0.9); fallen.position.set(-1.95, 0.02, -1.7); props.add(fallen);
// a chair turned toward the shelf
const wood = new THREE.MeshStandardMaterial({ color: 0x5a3c26, roughness: 0.8 }), chair = new THREE.Group(); chair.position.set(2.6, 0, 2.4); chair.rotation.y = 2.3; props.add(chair);
[[0.45, 0.05, 0.45, 0, 0.48, 0], [0.45, 0.55, 0.05, 0, 0.78, -0.2]].forEach(([w, h, d, x, y, z]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); m.position.set(x, y, z); chair.add(m); });
[[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]].forEach(([x, z]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.46, 0.05), wood); m.position.set(x, 0.23, z); chair.add(m); });
// the lantern: it lights itself, then drifts to you
const lantern = new THREE.Group(); props.add(lantern);
const lanternBody = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.24, 6), new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.9, toneMapped: false })); lantern.add(lanternBody);
const flame = makeGlow(0xffc070, 1.6, 0); lantern.add(flame);
const lanternLight = new THREE.PointLight(0xffc77a, 0, 6, 2); lantern.add(lanternLight);
const FIRST = 5; // the cloth the lantern lifts first: the plinth facing the door
let question = null;

let stir = 0, hall = 1;
palaceUpdates.push((t, dt) => {
  if (!props.visible) return;
  const k = hook ? hook.lantern : 1;
  flame.material.opacity = k * (0.75 + (reduceMotion ? 0 : 0.15 * Math.sin(t * 9) + 0.08 * Math.sin(t * 23)));
  lanternLight.intensity = k * 1.6; lanternBody.material.opacity = 0.2 + 0.7 * k;
  if (!reduceMotion) lantern.position.y += Math.sin(t * 1.7) * 0.0015;
  if (stir > 0) { stir = Math.max(0, stir - dt * 0.35); spots.forEach((L, i) => { if (L.cloth.visible && L.lift === 0) L.cloth.rotation.y = Math.sin(t * 6 + i) * 0.08 * stir; }); }
  if (hook && hook.lifted && hall < 1) { hall = Math.min(1, hall + dt * (reduceMotion ? 2 : 0.25)); setHallLight(hall); }
  if (hook && hook.target != null) { const L = spots[hook.target]; L.ring.material.opacity = 0.4 + 0.4 * (0.5 + 0.5 * Math.sin(t * 4)); }
});
function drape(on) { spots.forEach((L) => { L.holder.visible = !on; L.cloth.visible = on; L.cloth.position.y = L.top; L.cloth.material.opacity = 1; L.lift = 0; }); }

/* ------------------------------------------------------------------ the intro itself, about 75 seconds, nothing blocks */
export function startHook() {
  if (hook) return;
  closePanels(); hook = { t0: now(), lantern: 0, timers: [], target: null };
  $('#app').classList.add('hooking'); props.visible = true; drape(true); hall = 0.18; setHallLight(hall);
  lantern.position.set(0, 1.4, 0); setScene('hook');
  travel(PALACE_EYE.clone().setY(1.75), new THREE.Vector3(0, 1.2, -2), reduceMotion ? 1 : 2500);
  const at = (sec, fn) => hook.timers.push(setTimeout(() => { if (hook) fn(); }, sec * 1000));
  at(2.5, () => { flare(); });
  at(5, () => { $('#btnSkipIntro').hidden = false; });
  at(9, () => journal('I kept everything I wondered about here. Now I can’t remember why.', true));
  at(22, () => { drift(); });
  at(34, () => { if (hook && hook.target != null) liftFirst(); }); // a cloth you don't light lifts by itself
  refreshUI();
}
function flare() { const t0 = performance.now(); const up = () => { if (!hook) return; hook.lantern = Math.min(1, (performance.now() - t0) / 1500); if (hook.lantern < 1) requestAnimationFrame(up); }; up(); }
function drift() {
  const L = spots[FIRST], to = bearingPos(-12.5, 3.6, 1.6), from = lantern.position.clone(), t0 = performance.now(), dur = reduceMotion ? 10 : 3500;
  const go = () => { if (!hook) return; const k = Math.min(1, (performance.now() - t0) / dur); lantern.position.lerpVectors(from, to, k * k * (3 - 2 * k)); if (k < 1) requestAnimationFrame(go); };
  go(); hook.target = FIRST; travel(bearingPos(-12.5, 1.6, 1.75), bearingPos(-12.5, 5.25, L.top + 0.3), reduceMotion ? 1 : 3500);
  $('#journal').classList.add('hint');
}
export function liftFirst() {
  if (!hook || hook.lifted) return; hook.lifted = true; const L = spots[FIRST]; spots[FIRST].ring.material.opacity = 0; hook.target = null;
  L.lift = 0.001; stir = 1; motif('root'); setScene('palace');
  question = makeLabel(Q.text, 0.5, { family: FONT_DISPLAY, weight: 400, bg: 'rgba(20,18,40,.78)' }); question.position.copy(bearingPos(-12.5, 5.0, L.top + 1.15)); props.add(question);
  hook.timers.push(setTimeout(() => { if (hook) { journal('Which one would you keep?'); openShelf(); } }, reduceMotion ? 1500 : 4500));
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
    if (q.id === Q.id) {
      b.setAttribute('aria-describedby', 'shelfOpens');
      const show = () => { $('#shelfOpens').textContent = DOORS.map((d) => `${d.word}: ${d.opens}`).join(' · '); };
      b.addEventListener('pointerenter', show); b.addEventListener('focus', show);
      b.addEventListener('click', () => choose(q.id));
    } else { b.disabled = true; b.append(el('span', 'veil', ' still under its cloth')); }
    li.append(b); box.append(li);
  });
  $('#shelf').hidden = false; $('#shelfOpens').textContent = '';
  setTimeout(() => { const f = box.querySelector('button:not([disabled])'); if (f) f.focus({ preventScroll: true }); }, 60);
}
function choose() { endHook(false); dig(true); }
export function skipHook() { endHook(true); say('Go into the question through the glowing hole, or pick it from the shelf.'); }
export function endHook(skipped) {
  if (!hook) { $('#shelf').hidden = true; return; }
  hook.timers.forEach(clearTimeout); hook.skipped = skipped; state.hookDone = true; save();
  hook = null; props.visible = false; if (question) { props.remove(question); question.material.map.dispose(); question.material.dispose(); question = null; }
  spots.forEach((L) => { L.cloth.rotation.y = 0; }); drape(false); hall = 1; setHallLight(1);
  for (let i = 0; i < SPOT_COUNT; i++) spots[i].ring.material.opacity = 0;
  $('#app').classList.remove('hooking'); $('#shelf').hidden = true; $('#journal').hidden = true; $('#btnSkipIntro').hidden = true;
  lastSkipped = skipped; if (mode === 'palace') { travel(PALACE_EYE, PALACE_LOOK, 900); setScene('palace'); }
  refreshUI();
}
// logs the hook once, at the first step into the question
let lastSkipped = null;
export function noteDig() {
  if (logged || !enteredAt) return; logged = true;
  track('hook_end', { skipped: lastSkipped === null ? true : lastSkipped, firstChoiceSec: Math.round((now() - enteredAt) / 1000) });
}

$('#btnSkipIntro').addEventListener('click', () => skipHook());
$('#shelfClose').addEventListener('click', () => { $('#shelf').hidden = true; if (hook) skipHook(); });
