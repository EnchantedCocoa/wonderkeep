// REM 장소의 "해 보기": 밤 11시부터 아침 7시까지 시계를 돌리며 수면 단계와 REM이 언제 오는지 본다 (2D, 그림책 화면용)
import { NIGHT } from '../world-textures.js';

const END = 480, STEP = 5;
const NAME = { W: 'awake', N1: 'light sleep', N2: 'light sleep', N3: 'deep sleep', REM: 'REM sleep' };
const LEVEL = { W: 0, REM: 1, N1: 2, N2: 3, N3: 4 }; // rows of the night strip, top to bottom
const stageAt = (m) => { let s = NIGHT[0][1]; for (const [at, st] of NIGHT) if (at <= m) s = st; return s; };
const timeText = (m) => { const t = 23 * 60 + m, h = Math.floor(t / 60) % 24, mm = t % 60; return `${h % 12 || 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'a.m.' : 'p.m.'}`; };

export const intro = 'Turn the clock through the night, from 11 p.m. to 7 a.m. Drag the hand, or use the slider and arrow keys.';
export function mount(box, { done, reduceMotion }) {
  const ticks = Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `<line x1="${Math.sin(a) * 84}" y1="${-Math.cos(a) * 84}" x2="${Math.sin(a) * 96}" y2="${-Math.cos(a) * 96}"/>`; }).join('');
  box.innerHTML = `<div class="t-clock">
    <svg class="t-face" viewBox="-110 -110 220 220" aria-hidden="true"><circle r="104" class="rim"/><circle r="100" class="dial"/><g class="ticks">${ticks}</g>
      <line class="hh" x1="0" y1="0" x2="0" y2="-52"/><line class="mh" x1="0" y1="0" x2="0" y2="-80"/><circle r="6" class="pin"/></svg>
    <div class="t-side">
      <p class="t-time" aria-live="polite"></p>
      <canvas class="t-night" width="480" height="84" aria-hidden="true"></canvas>
      <label class="sr" for="tClockRange">Time of night</label><input type="range" id="tClockRange" min="0" max="${END}" step="${STEP}" value="0">
      <button type="button" class="t-show">Show me the whole night</button>
    </div></div>`;
  const face = box.querySelector('.t-face'), hh = box.querySelector('.hh'), mh = box.querySelector('.mh'), out = box.querySelector('.t-time'), range = box.querySelector('input'), cv = box.querySelector('canvas'), g = cv.getContext('2d');
  let m = 0, fm = 0, finished = false, shown = false, anim = 0;
  function draw() {
    const t = 23 * 60 + m;
    hh.setAttribute('transform', `rotate(${((t % 720) / 720) * 360})`); mh.setAttribute('transform', `rotate(${(t % 60) * 6})`);
    const st = stageAt(m); out.innerHTML = `<b>${timeText(m)}</b> ${NAME[st]}`; range.value = m; range.setAttribute('aria-valuetext', `${timeText(m)}, ${NAME[st]}`);
    // the night so far, as a strip: one row per stage, REM in lamplight
    const W = cv.width, H = cv.height, x = (min) => (min / END) * W, row = (s) => 6 + LEVEL[s] * ((H - 12) / 4);
    g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(90,60,40,.12)'; g.fillRect(0, 0, W, H);
    g.lineWidth = 2; g.strokeStyle = '#5a4632'; g.beginPath();
    NIGHT.forEach(([at, s], i) => { if (at > m) return; const to = Math.min((NIGHT[i + 1] || [END])[0], m); g.lineTo(x(at), row(s)); g.lineTo(x(to), row(s)); if (s === 'REM') { g.save(); g.fillStyle = '#e8a53a'; g.fillRect(x(at), row(s) - 5, Math.max(2, x(to) - x(at)), 10); g.restore(); } });
    g.stroke();
    if (m >= END && !finished) { finished = true; setTimeout(() => done({ shown }), reduceMotion ? 50 : 700); }
  }
  const set = (v) => { m = Math.max(0, Math.min(END, Math.round(v / STEP) * STEP)); draw(); };
  range.addEventListener('input', () => { cancelAnimationFrame(anim); fm = +range.value; set(fm); });
  // dragging the minute hand: one turn is an hour, and it only goes forward through the night
  let last = null;
  const angle = (e) => { const r = face.getBoundingClientRect(); return (Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180) / Math.PI; };
  face.addEventListener('pointerdown', (e) => { last = angle(e); face.setPointerCapture(e.pointerId); cancelAnimationFrame(anim); });
  face.addEventListener('pointermove', (e) => { if (last == null) return; const a = angle(e); let d = a - last; d = ((d + 540) % 360) - 180; last = a; fm = Math.max(0, Math.min(END, fm + Math.max(0, d) / 6)); set(fm); });
  face.addEventListener('pointerup', () => { last = null; });
  box.querySelector('.t-show').addEventListener('click', () => {
    shown = true; cancelAnimationFrame(anim); const t0 = performance.now(), from = fm, dur = reduceMotion ? 1 : 6000;
    const step = (now) => { const k = Math.min(1, (now - t0) / dur); fm = from + (END - from) * k; set(fm); if (k < 1) anim = requestAnimationFrame(step); };
    anim = requestAnimationFrame(step);
  });
  draw(); setTimeout(() => range.focus({ preventScroll: true }), 50);
  return () => cancelAnimationFrame(anim);
}
