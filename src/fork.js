// 장소와 장소 사이의 굴 갈림길: 360도 굴 그림 안에서, 여기서 이어지는 질문마다 터널 하나에 불이 켜지고, 하나를 골라 들어간다
import { $ } from './env.js';
import { IS_DREAM, NODES, TYPE, threadsOf } from './content.js';
import { isSeen } from './store.js';
import { W } from './palace-scene.js';
import { v3 } from './world-kit.js';
import { goTunnel } from './travel.js';
import { diveTo, openPano, project, renderPano, turnTo } from './pano.js';

// each kind of thread has its own light, so a deeper tunnel reads differently from a leap
export const TINT = { deeper: 0xffa040, sideways: 0x6fd6ff, leap: 0xc58cff };
export const EYE = new THREE.Vector3(0, 1.6, 1.8); // the 3D camera, hidden behind the painting while you stand at the fork
// the five tunnel mouths in the 360° burrow (assets/pano/fork.jpg), and the light deep inside each (fractions of the panorama)
const MOUTHS = [[0.268, 0.435], [0.384, 0.427], [0.5, 0.419], [0.617, 0.427], [0.736, 0.435]];
const LIGHTS = [[0.264, 0.462], [0.392, 0.454], [0.52, 0.446], [0.629, 0.458], [0.755, 0.481]];
const PICK = [2, 1, 3, 0, 4]; // with fewer branches, the middle tunnels open first and the rest stay caved in
const pins = $('#fPins'), root = $('#forkPaint');
const hex = (c) => '#' + new THREE.Color(c).getHexString();
const el = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };

// the tunnels from a place: places not seen first, at most five
export function branchesFrom(from) {
  const all = threadsOf(from);
  return [...all.filter((t) => !isSeen(t.to)), ...all.filter((t) => isSeen(t.to))].slice(0, 5);
}

export function build(g, from) {
  pins.textContent = ''; root.classList.remove('dive'); openPano('assets/pano/fork.jpg', 0.5);
  const pin = (e, [u, v]) => { e.dataset.u = u; e.dataset.v = v; if (e.tagName === 'BUTTON') e.addEventListener('focus', () => turnTo(u, v)); pins.append(e); return e; };
  const bs = branchesFrom(from), slots = PICK.slice(0, bs.length).sort((a, b) => a - b);
  MOUTHS.forEach((m, i) => { if (!slots.includes(i)) pin(el('div', 'f-cave'), m); });
  bs.forEach((t, k) => {
    const i = slots[k], [mx, my] = MOUTHS[i], [lx, ly] = LIGHTS[i], been = isSeen(t.to), ty = TYPE[t.type] || TYPE.leap;
    // the light deep in the tunnel takes the colour of the thread
    const glow = pin(el('div', 'f-glow' + (been ? ' been' : '')), [lx, ly]); glow.style.setProperty('--tint', been ? '#b0a090' : hex(TINT[t.type] || TINT.leap));
    // its label: where it leads (a small picture), what kind of thread, and the question
    const b = el('button', 'hot hot-branch hot-below'); b.type = 'button'; b.dataset.spot = 'branch:' + t.to;
    const tip = el('span', 'hot-tip');
    if (IS_DREAM) { const im = el('img', 'f-thumb'); im.src = `assets/fork/${t.to}.jpg`; im.alt = ''; tip.append(im); }
    const chip = el('span', 'hot-chip'); chip.textContent = `${ty.icon} ${ty.word}${been ? ' · been' : ''}`; tip.append(chip, document.createTextNode(been ? `${t.tease} (${NODES[t.to].title})` : t.tease));
    b.append(el('span', 'hot-mark'), tip); b.setAttribute('aria-label', `${ty.word}${been ? ', been there' : ''}: ${t.tease}`);
    const on = (v) => glow.classList.toggle('on', v);
    b.addEventListener('pointerenter', () => on(true)); b.addEventListener('pointerleave', () => on(false)); b.addEventListener('focus', () => on(true)); b.addEventListener('blur', () => on(false));
    b.addEventListener('click', (e) => { e.stopPropagation(); goTunnel(t.to, 'fork'); });
    pin(b, [mx, my + 0.085]); // labels sit on the floor under their tunnels, clear of the roots overhead
    // what the travel code needs: a point to move toward, and a hover hook for the card's thread list
    W.portals.push({ id: t.to, pick: { position: v3(0, 1.4, -4), userData: { hover: on } }, deep: v3(0, 1.4, -9), mouth: [mx, my] });
  });
  // walking into a tunnel: you turn to its mouth and rush in
  W.dive = (id) => { const P = W.portals.find((x) => x.id === id); if (!P) return; diveTo(P.mouth[0], P.mouth[1]); root.classList.add('dive'); };
  return { look: v3(0, 1.4, -4.6), fog: [0x140d08, 9, 22], bg: 0x0a0705 };
}

/* ------------------------------------------------------------------ each frame: draw the burrow and move the tunnel labels, glows and caved-in mouths with the view */
export function forkFrame() {
  renderPano();
  pins.querySelectorAll('[data-u]').forEach((e) => { const q = project(+e.dataset.u, +e.dataset.v); e.classList.toggle('away', !q); if (q) e.style.transform = `translate(${q.x}px,${q.y}px)`; });
}
