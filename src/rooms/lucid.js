import { FONT_DISPLAY, FONT_UI } from '../env.js';
import { makeGlow, makeLabel } from '../textures.js';
import { W, WORLD_EYE, archFrameShape } from '../palace-scene.js';
import { canvasTex, cloudSea, cloudTex, flat, puffs, put, skyDome, v3, wBasic, wGroup, wMat } from '../world-kit.js';
import { bigEye, dartEye, greekTemple } from '../world-objects.js';
import { portal } from '../worlds.js';

const TRACE_N = 360; // samples across the strip, one a frame: about six seconds
let Z = null; // what the interaction moves: the eye, the trace strip, the sum

// the floating sum, redrawn when its text changes
function setSum(text) {
  if (Z.sum) { Z.g.remove(Z.sum); Z.sum.material.map.dispose(); Z.sum.material.dispose(); }
  Z.sum = null; Z.sumText = text; if (!text) return;
  Z.sum = makeLabel(text, 0.9, { bg: 'rgba(0,0,0,0)', stroke: null, fg: '#4b358f', family: FONT_DISPLAY, weight: 400, fontSize: 96 });
  Z.sum.position.set(-1.2, 4.0, -7.5); Z.g.add(Z.sum);
}
function sumFloat(t) { if (Z.sum) Z.sum.position.y = 4.0 + Math.sin(t * 0.7) * 0.1; }
// the strip: a grid, the eye's left-right position as a line, and the lab's notes under it
function drawTrace() {
  const cv = Z.trace.image, c = cv.getContext('2d'), w = cv.width, h = cv.height, top = 64, mid = 190, amp = 92;
  c.clearRect(0, 0, w, h);
  c.fillStyle = 'rgba(22,20,48,.9)'; c.beginPath(); c.roundRect ? c.roundRect(0, 0, w, h, 26) : c.rect(0, 0, w, h); c.fill();
  c.strokeStyle = 'rgba(200,190,255,.14)'; c.lineWidth = 2;
  for (let x = 40; x < w; x += 64) { c.beginPath(); c.moveTo(x, top); c.lineTo(x, h - 50); c.stroke(); }
  [mid - amp, mid, mid + amp].forEach((y) => { c.beginPath(); c.moveTo(24, y); c.lineTo(w - 24, y); c.stroke(); });
  c.font = `700 46px ${FONT_UI}`; c.fillStyle = '#f2d9a0'; c.textBaseline = 'middle'; c.fillText('The lab: your eye movements', 30, 36);
  c.font = `600 34px ${FONT_UI}`; c.fillStyle = 'rgba(230,225,255,.85)'; c.fillText('left', w - 84, mid + amp); c.fillText('right', w - 92, mid - amp);
  c.strokeStyle = '#8fe0ff'; c.lineWidth = 7; c.lineJoin = 'round'; c.beginPath();
  for (let i = 0; i < TRACE_N; i++) { const x = 24 + (i / (TRACE_N - 1)) * (w - 120), y = mid - Z.samples[i] * amp; i ? c.lineTo(x, y) : c.moveTo(x, y); }
  c.stroke();
  c.font = `700 36px ${FONT_UI}`; c.fillStyle = '#f2d9a0';
  Z.marks.forEach((m) => { const x = 24 + (m.at / (TRACE_N - 1)) * (w - 120); c.fillText(m.text, Math.max(28, x - 10), h - 30); });
  Z.trace.needsUpdate = true;
}

export function build(g) {
  skyDome(g, [[0, '#3a4ab4'], [0.25, '#7a80da'], [0.42, '#e6a0c6'], [0.5, '#ffcc9a'], [0.6, '#e6a2c2'], [1, '#9a7cc8']], { glows: [[0.64, 0.42, 170, 'rgba(255,240,210,.65)']], disc: [0.64, 0.43, 18, '#fffaf0'], wisps: [[0.3, 'rgba(255,255,255,.5)', 14], [0.4, 'rgba(255,230,240,.5)', 12]] });
  g.add(new THREE.HemisphereLight(0xfff0f8, 0x8a74c8, 0.7));
  const sun = new THREE.DirectionalLight(0xffe2c0, 1.1); sun.position.set(8, 6, -10); g.add(sun);
  const stone = wMat(0xeedcc0, { roughness: 0.8 });
  put(g, new THREE.CylinderGeometry(2.3, 1.2, 0.9, 24), stone, 0, -0.45, 0);
  flat(put(g, new THREE.RingGeometry(2.2, 2.3, 64), wBasic(0xf2c260, { toneMapped: false, side: THREE.DoubleSide }), 0, 0.01, 0));
  const ct = cloudTex();
  cloudSea(g, ct, 110, -9, -2.5, 2.5, 55, 0xffe4f0, 0.8);
  cloudSea(g, ct, 30, 1, 7, 30, 60, 0xf6d6ea, 0.45);
  const stairs = wGroup(g, -6.8, -1.5, -11.5);
  for (let k = 0; k < 18; k++) { const a = k * 0.42; put(stairs, new THREE.BoxGeometry(1.1, 0.12, 0.42), stone, Math.cos(a) * 1.1, k * 0.32, Math.sin(a) * 1.1).rotation.y = -a; }
  W.updates.push((t) => { stairs.rotation.y = t * 0.08; });
  put(g, new THREE.ExtrudeGeometry(archFrameShape(1.6, 2.6, 0.24), { depth: 0.3, bevelEnabled: false, curveSegments: 20 }), stone, 6.8, 7.5, -13).rotation.z = Math.PI;
  const dw = wGroup(g, 0.9, 0.3, -11); dw.lookAt(v3(0, 0.3, 0));
  [-0.6, 0.6].forEach((x) => put(dw, new THREE.BoxGeometry(0.16, 2.3, 0.2), stone, x, 1.15, 0));
  put(dw, new THREE.BoxGeometry(1.36, 0.18, 0.22), stone, 0, 2.38, 0);
  put(dw, new THREE.PlaneGeometry(1.04, 2.2), wBasic(0xfff4dc, { toneMapped: false }), 0, 1.1, 0);
  puffs(g, 0.9, 0.0, -11, 5, 1.2, 0xffffff, 0.9);
  const sg = makeGlow(0xffe6b0, 3.0, 0.3); sg.position.set(-1.2, 4.0, -7.5); g.add(sg);
  const eye = bigEye(1.3); eye.position.set(-4.4, 2.6, -7.6); eye.lookAt(WORLD_EYE); g.add(eye);
  // the lab's eye trace, a strip of chart paper hung in the sky
  const trace = canvasTex(1024, 384, () => {}); const panel = put(g, new THREE.PlaneGeometry(4.0, 1.5), wBasic(0xffffff, { map: trace, transparent: true, toneMapped: false, fog: false }), 1.9, 3.3, -6.2); panel.lookAt(WORLD_EYE);
  Z = { g, eye, trace, samples: new Float32Array(TRACE_N), marks: [], gaze: null, sum: null, sumText: '8 − 6 = 2' };
  setSum(Z.sumText);
  W.updates.push((t, dt) => {
    sumFloat(t);
    const ir = eye.userData.iris;
    if (Z.gaze === null) dartEye(eye, t); else ir.position.x += (Z.gaze * 0.24 - ir.position.x) * Math.min(1, dt * 18);
    eye.position.y = 2.6 + Math.sin(t * 0.5) * 0.15;
    const n = Math.max(1, Math.min(30, Math.round(dt * 60))); Z.samples.copyWithin(0, n); Z.samples.fill(ir.position.x / 0.24, TRACE_N - n); Z.marks.forEach((m) => (m.at -= n)); Z.marks = Z.marks.filter((m) => m.at > -40); // 60 samples a second, whatever the frame rate
    drawTrace();
  });
  const tp = greekTemple(0.55); tp.position.set(4.7, 0.2, -9); tp.lookAt(v3(0, 0.2, 0)); g.add(tp);
  puffs(g, 4.7, 0.0, -9, 6, 1.6, 0xffffff, 0.9);
  W.updates.push((t) => { tp.position.y = 0.2 + Math.sin(t * 0.6) * 0.12; });
  portal(g, 'rem', eye, { at: v3(-4.4, 2.6, -7.6), r: 1.4 });
  portal(g, 'temples', tp, { at: v3(4.7, 1.1, -9), r: 1.7 });
  return { look: v3(0, 2.0, -8), fog: [0xe2a8c8, 45, 120], bg: 0xe2a8c8 };
}

/* ------------------------------------------------------------------ the interaction: signal from inside the dream, then answer a sum */
const SIGNAL = ['L', 'R', 'L', 'R'];
const ARROW = { L: '←', R: '→' };
export function interaction(ctx) {
  let phase = 'signal', seq = [], pairs = 0, last = '', back = 0, wait = 0, auto = false, gone = false; const timers = [];
  const later = (f, ms) => { const id = setTimeout(() => { if (!gone) f(); }, ctx.reduceMotion ? Math.min(ms, 200) : ms); timers.push(id); return id; };
  Z.marks = []; setSum('');
  const box = document.createElement('div'); box.className = 'pad'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Move your eyes'); ctx.addControl(box);
  const btn = (label, aria, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn quiet'; b.textContent = label; b.setAttribute('aria-label', aria); b.addEventListener('click', fn); box.append(b); return b; };
  btn('←', 'Look left', () => look('L')); btn('→', 'Look right', () => look('R'));
  const doneBtn = btn('Done', 'That is my answer', () => answer()); doneBtn.hidden = true;
  const progress = () => SIGNAL.map((d, i) => (i < seq.length ? ARROW[d] : '·')).join(' ');
  const signalHint = () => ctx.setHint(`The lab is listening. Tell them you know you are dreaming: look left, right, left, right with the arrow keys.  ${progress()}`);
  // one eye movement: the eye swings that way, the trace draws it, then the eye drifts back to the middle
  function look(d) {
    if (phase !== 'signal' && phase !== 'answer') return;
    Z.gaze = d === 'L' ? -1 : 1; clearTimeout(back); back = later(() => (Z.gaze = 0), 380);
    if (phase === 'signal') {
      seq = seq.concat(d); if (seq.some((x, i) => x !== SIGNAL[i])) seq = d === 'L' ? ['L'] : [];
      signalHint();
      if (seq.length === SIGNAL.length) { phase = 'heard'; Z.marks.push({ at: TRACE_N - 1, text: 'signal' }); later(ask, 1200); }
      return;
    }
    if (d === 'R' && last === 'L') { pairs++; Z.marks.push({ at: TRACE_N - 1, text: String(pairs) }); }
    last = d; doneBtn.hidden = pairs === 0;
    ctx.setHint(`Answer with your eyes: one left-right for each. So far: ${pairs}. Stop when you are done.`);
    clearTimeout(wait); if (pairs > 0) wait = later(answer, 3000);
  }
  // the lab answers back with a sum, as the 2021 teams did
  function ask() {
    phase = 'answer'; Z.gaze = 0; setSum('8 − 6 = ?');
    ctx.setHint('The lab saw your signal. They ask: eight minus six? Answer with your eyes: one left-right for each.');
    if (auto) [['L', 300], ['R', 700], ['L', 1100], ['R', 1500]].forEach(([d, ms]) => later(() => look(d), ms));
  }
  function answer() {
    if (phase !== 'answer' || pairs === 0) return;
    phase = 'done'; clearTimeout(wait); doneBtn.hidden = true; Z.gaze = 0; setSum(`8 − 6 = ${pairs}`);
    Z.marks.push({ at: TRACE_N - 1, text: `answer ${pairs}` });
    ctx.setHint(pairs === 2 ? 'The lab reads two. Right.' : `The lab reads ${pairs}.`);
    const how = `${pairs} left-right ${pairs === 1 ? 'swing' : 'swings'}`;
    later(() => ctx.onDone(`You signalled left, right, left, right, then answered with ${how}${pairs === 2 ? ', which is right' : ''}. In the 2021 study, a lucid dreamer asked eight minus six answered two the same way, from inside REM sleep.`), 1800);
  }
  const onKey = (e) => {
    if (e.target.closest && e.target.closest('input,textarea,select')) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); look(e.key === 'ArrowLeft' ? 'L' : 'R'); }
    if (e.key === 'Enter' && phase === 'answer' && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); answer(); }
  };
  window.addEventListener('keydown', onKey);
  Z.gaze = 0; signalHint();
  return {
    showMe() {
      if (auto) return; auto = true;
      if (phase === 'signal') { seq = []; SIGNAL.forEach((d, i) => later(() => look(d), 300 + i * 420)); } else if (phase === 'answer') { pairs = 0; last = ''; ask(); }
    },
    dispose() { gone = true; timers.forEach(clearTimeout); window.removeEventListener('keydown', onKey); box.remove(); Z.gaze = null; if (phase !== 'done') setSum(Z.sumText === '' || Z.sumText === '8 − 6 = ?' ? '8 − 6 = 2' : Z.sumText); },
  };
}
