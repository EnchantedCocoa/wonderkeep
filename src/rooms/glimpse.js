// A glimpse: one painted frame (assets/glimpse/glimpse-<id>.jpg) that drifts slowly and leans with the pointer, in place of a built room
import { FONT_DISPLAY, FONT_UI, reduceMotion } from '../env.js';
import { HALL, IS_DREAM, WORLD } from '../content.js';
import { speckle, wrapLines } from '../helpers.js';
import { archPath } from '../textures.js';
import { W } from '../palace-scene.js';
import { put, v3, wBasic } from '../world-kit.js';

const loader = new THREE.TextureLoader();
let px = 0, py = 0; // the pointer, -1 to 1
window.addEventListener('pointermove', (e) => { px = (e.clientX / innerWidth) * 2 - 1; py = (e.clientY / innerHeight) * 2 - 1; });

// a real artwork set into a frame's empty space, letterboxed to keep its shape: rect is x, y, width, height in frame pixels
const INSET = { nightmare: { src: 'assets/glimpse/nightmare-painting.jpg', rect: [842, 324, 240, 380] } };
const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
// until a place has its painted frame, a stand-in in the hall's colours: an arch, the place, the title and the door word
function standIn(g, id) {
  const w = WORLD[id], cx = 960, gr = g.createLinearGradient(0, 0, 0, 1045);
  gr.addColorStop(0, HALL.sky[0]); gr.addColorStop(0.6, HALL.sky[1]); gr.addColorStop(1, HALL.sky[2]); g.fillStyle = gr; g.fillRect(0, 0, 1920, 1045);
  speckle(g, 1920, 1045, 26000, 'rgba(0,0,0,', 'rgba(255,255,255,', 0.06);
  const glow = g.createRadialGradient(cx, 560, 20, cx, 560, 520); glow.addColorStop(0, 'rgba(255,190,110,.28)'); glow.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = glow; g.fillRect(0, 0, 1920, 1045);
  archPath(g, cx - 300, 170, 600, 760); g.lineWidth = 10; g.strokeStyle = 'rgba(242,217,166,.55)'; g.stroke();
  g.textAlign = 'center'; g.fillStyle = 'rgba(242,217,166,.75)'; g.font = `28px ${FONT_UI}`; g.fillText(`${w.word}  ·  ${w.place}`, cx, 790);
  // a long title shrinks until it fits in three lines, so it stays clear of the place line
  let size = 84, lines;
  do { g.font = `${size}px ${FONT_DISPLAY}`; lines = wrapLines(g, w.title, 520); } while (lines.length > 3 && (size -= 8) >= 52);
  g.fillStyle = '#f6ead0'; lines.forEach((l, k) => g.fillText(l, cx, 520 + k * size * 1.14));
  g.fillStyle = 'rgba(242,217,166,.6)'; g.font = `italic 30px ${FONT_DISPLAY}`; g.fillText('a painting is still to come', cx, 880);
}
function frameTexture(id) {
  const src = `assets/glimpse/glimpse-${id}.jpg`, inset = INSET[id];
  if (!IS_DREAM) { // the other questions have no frames yet: draw the stand-in; a place with "frame": true swaps in its painting
    const c = document.createElement('canvas'); c.width = 1920; c.height = 1045;
    const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; const g = c.getContext('2d');
    standIn(g, id);
    if (WORLD[id].frame) img(src).then((frame) => { g.drawImage(frame, 0, 0, 1920, 1045); tex.needsUpdate = true; }).catch(() => {});
    return tex;
  }
  if (!inset) { const t = loader.load(src); t.encoding = THREE.sRGBEncoding; return t; }
  const c = document.createElement('canvas'); c.width = 1920; c.height = 1045;
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding;
  Promise.all([img(src), img(inset.src)]).then(([frame, art]) => {
    const g = c.getContext('2d'), [x, y, w, h] = inset.rect, k = Math.min(w / art.width, h / art.height), aw = art.width * k, ah = art.height * k;
    g.drawImage(frame, 0, 0, 1920, 1045);
    g.fillStyle = '#0d0b14'; g.fillRect(x, y, w, h); // the bars
    g.drawImage(art, x + (w - aw) / 2, y + (h - ah) / 2, aw, ah);
    tex.needsUpdate = true;
  }).catch(() => {});
  return tex;
}

export function build(g, id) {
  const tex = frameTexture(id);
  // 8 m away, a little larger than the view, so it can move without showing its edges (frames are 1920 x 1045)
  const D = 8, H = 11.4, Wd = H * (1920 / 1045);
  const plane = put(g, new THREE.PlaneGeometry(Wd, H), wBasic(0xffffff, { map: tex, toneMapped: false, fog: false }), 0, 1.6, -D);
  if (!reduceMotion) {
    let ox = 0, oy = 0;
    W.updates.push((t) => {
      ox += (-px * 0.35 - ox) * 0.03; oy += (py * 0.2 - oy) * 0.03;
      plane.position.set(Math.sin(t * 0.05) * 0.25 + ox, 1.6 + Math.sin(t * 0.037) * 0.12 + oy, -D);
      plane.scale.setScalar(1 + 0.02 * Math.sin(t * 0.03));
    });
  }
  return { look: v3(0, 1.6, -D), fog: [0x0b0b18, 30, 90], bg: 0x0b0b18 };
}
