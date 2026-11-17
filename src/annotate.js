// 스크린샷용 주석 오버레이
import { $ } from './env.js';
import { clamp } from './helpers.js';
import { camera } from './renderer.js';
import { doorwayWorld } from './palace-scene.js';
import { mode } from './travel.js';
import { renderActions } from './ui.js';

/* ------------------------------------------------------------------ annotations (for screenshots) */
export let annotOn = false;
const ANN = [
  { n: 1, text: '<b>Go in.</b> The question\u2019s words are doors; each idea is a place.', at: () => project(new THREE.Vector3(0, 0.02, 0.9)), box: [-570, -25] },
  { n: 2, text: '<b>Trail.</b> The path your curiosity took.', at: () => { const d = domAt('#trailList', 'bottom'); d.y += 16; return d; }, box: [-250, 22] },
  { n: 3, text: '<b>Keep.</b> Write what sparked something in one sentence of your own.', at: () => domAt('#kept', 'left'), box: [-262, 44] },
  { n: 4, text: '<b>Doorways.</b> Each place you kept waits along the lantern route, in order.', at: () => project(doorwayWorld(0)), box: [-150, -205] },
  { n: 5, text: '<b>Recall walk.</b> The doorways go dark; you say what each idea was, then tick what you got.', at: () => { const d = domAt('#btnRecall', 'top'); d.y -= 16; return d; }, box: [-150, -104] },
];
function project(v) { const p = v.clone().project(camera); return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, ok: p.z < 1 }; }
function domAt(sel, side) {
  const el = $(sel); if (!el) return { x: -99, y: -99, ok: false }; const r = el.getBoundingClientRect(), app = $('#app').getBoundingClientRect();
  const x = side === 'left' ? r.left : side === 'right' ? r.right : r.left + r.width / 2, y = side === 'top' ? r.top : side === 'bottom' ? r.bottom : r.top + r.height / 2;
  return { x: x - app.left, y: y - app.top, ok: r.width > 0 };
}
export function setAnnotate(on) {
  annotOn = on && mode === 'palace'; const a = $('#annot'); a.hidden = !annotOn;
  a.querySelectorAll('.callout,.badge').forEach((e) => e.remove());
  if (annotOn) ANN.forEach((c) => { const b = document.createElement('div'); b.className = 'badge'; b.textContent = c.n; b.dataset.n = c.n; const t = document.createElement('div'); t.className = 'callout'; t.innerHTML = `${c.n}. ${c.text}`; t.dataset.n = c.n; a.append(t, b); });
  renderActions(); if (annotOn) positionAnnotations();
}
export function positionAnnotations() {
  const a = $('#annot'), svg = $('#annotSvg'); let lines = '';
  ANN.forEach((c) => {
    const p = c.at(), b = a.querySelector(`.badge[data-n="${c.n}"]`), t = a.querySelector(`.callout[data-n="${c.n}"]`); if (!b || !t) return;
    const bx = clamp(p.x + c.box[0], 8, innerWidth - 236), by = clamp(p.y + c.box[1], 8, innerHeight - 70);
    b.style.left = p.x + 'px'; b.style.top = p.y + 'px'; t.style.left = bx + 'px'; t.style.top = by + 'px';
    b.style.display = t.style.display = p.ok ? '' : 'none';
    const tx = clamp(p.x, bx + 14, bx + 214), ty = p.y < by ? by : by + t.offsetHeight;
    if (p.ok) lines += `<line x1="${p.x}" y1="${p.y}" x2="${tx}" y2="${ty}" stroke="#f2b84b" stroke-width="2" stroke-dasharray="5 4"/>`;
  });
  svg.innerHTML = lines;
}
