// A glimpse: one painted frame (assets/glimpse/glimpse-<id>.jpg) that drifts slowly and leans with the pointer, in place of a built room
import { reduceMotion } from '../env.js';
import { W } from '../palace-scene.js';
import { put, v3, wBasic } from '../world-kit.js';

const loader = new THREE.TextureLoader();
let px = 0, py = 0; // the pointer, -1 to 1
window.addEventListener('pointermove', (e) => { px = (e.clientX / innerWidth) * 2 - 1; py = (e.clientY / innerHeight) * 2 - 1; });

export function build(g, id) {
  const tex = loader.load(`assets/glimpse/glimpse-${id}.jpg`); tex.encoding = THREE.sRGBEncoding;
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
