// 360도로 그린 열쇠지기의 홀: 바닥의 우물(토끼굴)과, 간직한 장소마다 아치 하나에 선 문을 그림 위에 핀으로 꽂고, 회상 산책도 여기서 걷는다
import { $ } from './env.js';
import { IS_DREAM, NODES } from './content.js';
import { isDue, state } from './store.js';
import { inVR } from './renderer.js';
import { doorways } from './palace-scene.js';
import { closePano, diveTo, openPano, project, renderPano, turnTo } from './pano.js';
import { goTunnel, jumpIn, mode, nearestUnseen } from './travel.js';
import { refreshStatus, setHoverMsg } from './ui.js';

// the arches of the painted hall (assets/pano/keep.jpg) in lantern-route order: front left, round to the right, behind you, and back
// each is [u, v, half the arch's width in u]; the well's opening is the rabbit hole
const ARCHES = [[0.288, 0.5, 0.024], [0.356, 0.5, 0.022], [0.425, 0.5, 0.021], [0.573, 0.5, 0.021], [0.64, 0.5, 0.023], [0.71, 0.5, 0.025],
  [0.78, 0.505, 0.028], [0.855, 0.49, 0.028], [0.985, 0.51, 0.03], [0.055, 0.47, 0.036], [0.138, 0.48, 0.03], [0.218, 0.5, 0.026]];
const WELL = [0.5, 0.645, 0.1];
const root = $('#hallPaint'), pins = $('#hPins'), tip = $('#tip');
let on = false, lastMotif = 0;
export const hallOn = () => on;
const el = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };

// the hover line: the same tooltip and status line the 3D hall used
function hint(e, msg) {
  setHoverMsg(msg); refreshStatus(); tip.textContent = msg; tip.hidden = !msg;
  if (!msg) return; const r = e.getBoundingClientRect(), w = tip.offsetWidth;
  tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; tip.style.top = Math.max(8, r.top - tip.offsetHeight - 10) + 'px';
}
function pin(e, [u, v, w]) {
  e.dataset.u = u; e.dataset.v = v; e.dataset.w = w; pins.append(e);
  if (e.tagName === 'BUTTON') e.addEventListener('focus', () => turnTo(u, v));
  return e;
}
const holeMsg = () => (nearestUnseen() ? 'Jump into the rabbit hole. It takes you to a place you have not seen.' : 'You have seen every place here. The map (M) takes you back to one.');

function build() {
  const walking = mode === 'recall'; // on a recall walk the doorways are dark and say nothing about their place
  pins.textContent = ''; root.classList.remove('dive'); root.classList.toggle('walk', walking);
  if (!walking) {
    const well = pin(el('button', 'h-well'), WELL); well.type = 'button'; well.setAttribute('aria-label', 'The rabbit hole. ' + holeMsg());
    const show = () => hint(well, holeMsg()), hide = () => hint(well, '');
    well.addEventListener('pointerenter', show); well.addEventListener('pointerleave', hide); well.addEventListener('focus', show); well.addEventListener('blur', hide);
    well.addEventListener('click', (e) => { e.stopPropagation(); hide(); jumpIn(); });
  }
  // one doorway per kept place, in the order kept; the arch's cloth gives way to a framed glimpse of the place
  state.kept.slice(0, ARCHES.length).forEach((k, i) => {
    const b = pin(el('button', 'h-door' + (isDue(k) && !walking ? ' due' : '')), ARCHES[i]); b.type = 'button'; b.dataset.world = k.world; b.dataset.i = i;
    const title = NODES[k.world].title, line = k.sentence ? `${title}: ${k.sentence}` : `${title}. No line of your own yet.`;
    const pic = el('span', 'h-pic');
    if (IS_DREAM) { const im = el('img'); im.src = `assets/fork/${k.world}.jpg`; im.alt = ''; pic.append(im); }
    const cap = el('span', 'h-cap'); cap.textContent = `${i + 1} · ${title}`;
    const num = el('span', 'h-num'); num.textContent = i + 1; num.setAttribute('aria-hidden', 'true');
    b.append(pic, num, cap); b.setAttribute('aria-label', walking ? `Doorway ${i + 1}` : `Doorway ${i + 1}: ${line}`);
    if (walking) { b.tabIndex = -1; return; }
    const show = () => {
      hint(b, line);
      if (performance.now() - lastMotif > 2500) { lastMotif = performance.now(); window.dispatchEvent(new CustomEvent('motif', { detail: k.world })); } // its place's motif, as in the 3D hall
    }, hide = () => hint(b, '');
    b.addEventListener('pointerenter', show); b.addEventListener('pointerleave', hide); b.addEventListener('focus', show); b.addEventListener('blur', hide);
    b.addEventListener('click', (e) => { e.stopPropagation(); hide(); goTunnel(k.world, 'map'); });
  });
}
// the hall is painted whenever you stand in it, except during the intro, the recall walk and in VR, which keep the 3D hall
export function openHall() {
  if (inVR) return;
  on = true; root.hidden = false; $('#app').classList.add('inhall'); openPano('assets/pano/keep.jpg', 0.5); build();
}
export function closeHall() {
  if (!on) return;
  on = false; root.hidden = true; $('#app').classList.remove('inhall'); pins.textContent = ''; tip.hidden = true; setHoverMsg(''); closePano();
}
// the recall walk: the view turns to a doorway's arch, or back to the well
export function faceArch(i) { const a = ARCHES[i]; if (on && a) turnTo(a[0] + 0.1, a[1]); } // the doorway sits left of the walk's panel, not behind it
export function faceFront() { if (on) turnTo(0.5, 0.5 + 0.08 / Math.PI); }
// falling in: the view turns down into the well and narrows
export function hallDive() { diveTo(WELL[0], WELL[1] + 0.04); root.classList.add('dive'); }

/* ------------------------------------------------------------------ each frame: draw the hall and keep the well and doorways on their arches, sized to them */
export function hallFrame() {
  renderPano();
  pins.querySelectorAll('[data-u]').forEach((e) => {
    const u = +e.dataset.u, v = +e.dataset.v, w = +e.dataset.w, q = project(u, v), a = q && project(u - w, v), c = q && project(u + w, v);
    e.classList.toggle('away', !q);
    if (q) e.style.transform = `translate(${q.x}px,${q.y}px)`;
    if (a && c) e.style.setProperty('--w', Math.max(40, Math.hypot(c.x - a.x, c.y - a.y)).toFixed(0) + 'px');
    // a doorway follows its state in the walk: dark shows only its number; a glimpse shows the place dimly
    const D = e.dataset.i != null && doorways[+e.dataset.i];
    if (D) { e.classList.toggle('dark', D.dark); e.classList.toggle('glimpse', D.dark && D.glimpse); }
  });
}
