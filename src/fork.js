// 장소와 장소 사이의 굴 갈림길: B가 그린 굴 그림 위에, 여기서 이어지는 질문마다 터널 하나에 불이 켜지고, 하나를 골라 들어간다
import { $, reduceMotion } from './env.js';
import { IS_DREAM, NODES, TYPE, threadsOf } from './content.js';
import { isSeen } from './store.js';
import { W } from './palace-scene.js';
import { v3 } from './world-kit.js';
import { goTunnel } from './travel.js';

// each kind of thread has its own light, so a deeper tunnel reads differently from a leap
export const TINT = { deeper: 0xffa040, sideways: 0x6fd6ff, leap: 0xc58cff };
export const EYE = new THREE.Vector3(0, 1.6, 1.8); // the 3D camera, hidden behind the painting while you stand at the fork
const IMG = { w: 1920, h: 1045 };
// the five tunnel mouths in fork-burrow.jpg, and the light deep inside each (fractions of the painting)
const MOUTHS = [[0.138, 0.444], [0.308, 0.423], [0.505, 0.39], [0.694, 0.423], [0.885, 0.444]];
const LIGHTS = [[0.129, 0.461], [0.332, 0.463], [0.541, 0.45], [0.721, 0.467], [0.933, 0.491]];
const PICK = [2, 1, 3, 0, 4]; // with fewer branches, the middle tunnels open first and the rest stay caved in
const box = $('#fBox'), zoom = $('#fZoom');
const pct = (v) => (v * 100).toFixed(2) + '%';
const hex = (c) => '#' + new THREE.Color(c).getHexString();
const el = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };

// the tunnels from a place: places not seen first, at most five
export function branchesFrom(from) {
  const all = threadsOf(from);
  return [...all.filter((t) => !isSeen(t.to)), ...all.filter((t) => isSeen(t.to))].slice(0, 5);
}

export function build(g, from) {
  zoom.querySelectorAll('.hot,.f-glow,.f-cave').forEach((e) => e.remove()); zoom.classList.remove('dive'); zoom.style.transformOrigin = '';
  const bs = branchesFrom(from), slots = PICK.slice(0, bs.length).sort((a, b) => a - b);
  MOUTHS.forEach(([x, y], i) => { if (slots.includes(i)) return; const c = el('div', 'f-cave'); c.style.left = pct(x); c.style.top = pct(y); zoom.append(c); });
  bs.forEach((t, k) => {
    const i = slots[k], [mx, my] = MOUTHS[i], [lx, ly] = LIGHTS[i], been = isSeen(t.to), ty = TYPE[t.type] || TYPE.leap;
    // the light deep in the tunnel takes the colour of the thread
    const glow = el('div', 'f-glow' + (been ? ' been' : '')); glow.style.left = pct(lx); glow.style.top = pct(ly); glow.style.setProperty('--tint', been ? '#b0a090' : hex(TINT[t.type] || TINT.leap)); zoom.append(glow);
    // its label: where it leads (a small picture), what kind of thread, and the question
    const b = el('button', 'hot hot-branch'); b.type = 'button'; b.dataset.spot = 'branch:' + t.to; b.style.left = pct(mx); b.style.top = pct(my - 0.135);
    const tip = el('span', 'hot-tip');
    if (IS_DREAM) { const im = el('img', 'f-thumb'); im.src = `assets/fork/${t.to}.jpg`; im.alt = ''; tip.append(im); }
    const chip = el('span', 'hot-chip'); chip.textContent = `${ty.icon} ${ty.word}${been ? ' · been' : ''}`; tip.append(chip, document.createTextNode(been ? `${t.tease} (${NODES[t.to].title})` : t.tease));
    b.append(el('span', 'hot-mark'), tip); b.setAttribute('aria-label', `${ty.word}${been ? ', been there' : ''}: ${t.tease}`);
    const on = (v) => glow.classList.toggle('on', v);
    b.addEventListener('pointerenter', () => on(true)); b.addEventListener('pointerleave', () => on(false)); b.addEventListener('focus', () => on(true)); b.addEventListener('blur', () => on(false));
    b.addEventListener('click', (e) => { e.stopPropagation(); goTunnel(t.to, 'fork'); });
    zoom.append(b);
    // what the travel code needs: a point to move toward, and a hover hook for the card's thread list
    W.portals.push({ id: t.to, pick: { position: v3(0, 1.4, -4), userData: { hover: on } }, deep: v3(0, 1.4, -9), mouth: [mx, my] });
  });
  // walking into a tunnel: the painting rushes toward its mouth
  W.dive = (id) => { const P = W.portals.find((x) => x.id === id); if (!P) return; zoom.style.transformOrigin = `${pct(P.mouth[0])} ${pct(P.mouth[1])}`; zoom.classList.add('dive'); };
  layout();
  return { look: v3(0, 1.4, -4.6), fog: [0x140d08, 9, 22], bg: 0x0a0705 };
}

/* ------------------------------------------------------------------ the painting covers the screen and drifts a little with the pointer */
let W2 = 0, H2 = 0, aimX = 0, aimY = 0, gx = 0, gy = 0;
function layout() { const s = Math.max(innerWidth / IMG.w, innerHeight / IMG.h) * 1.05; W2 = IMG.w * s; H2 = IMG.h * s; box.style.width = W2 + 'px'; box.style.height = H2 + 'px'; }
addEventListener('resize', layout);
addEventListener('pointermove', (e) => { aimX = e.clientX / innerWidth - 0.5; aimY = e.clientY / innerHeight - 0.5; });
export function forkFrame() {
  const k = reduceMotion ? 1 : 0.06; gx += (aimX - gx) * k; gy += (aimY - gy) * k;
  box.style.transform = `translate(${(innerWidth - W2) / 2 - gx * (W2 - innerWidth) * 0.9}px,${(innerHeight - H2) / 2 - gy * (H2 - innerHeight) * 0.9}px)`;
}
