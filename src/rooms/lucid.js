import { FONT_DISPLAY } from '../env.js';
import { makeGlow, makeLabel } from '../textures.js';
import { W, WORLD_EYE, archFrameShape } from '../palace-scene.js';
import { cloudSea, cloudTex, flat, puffs, put, skyDome, v3, wBasic, wGroup, wMat } from '../world-kit.js';
import { bigEye, dartEye, greekTemple } from '../world-objects.js';
import { portal } from '../worlds.js';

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
  const sum = makeLabel('8 − 6 = 2', 0.9, { bg: 'rgba(0,0,0,0)', stroke: null, fg: '#4b358f', family: FONT_DISPLAY, weight: 400, fontSize: 96 }); sum.position.set(-1.2, 4.0, -7.5); g.add(sum);
  const sg = makeGlow(0xffe6b0, 3.0, 0.3); sg.position.copy(sum.position); g.add(sg);
  W.updates.push((t) => { sum.position.y = 4.0 + Math.sin(t * 0.7) * 0.1; });
  const eye = bigEye(1.3); eye.position.set(-4.4, 2.6, -7.6); eye.lookAt(WORLD_EYE); g.add(eye);
  W.updates.push((t) => { dartEye(eye, t); eye.position.y = 2.6 + Math.sin(t * 0.5) * 0.15; });
  const tp = greekTemple(0.55); tp.position.set(4.7, 0.2, -9); tp.lookAt(v3(0, 0.2, 0)); g.add(tp);
  puffs(g, 4.7, 0.0, -9, 6, 1.6, 0xffffff, 0.9);
  W.updates.push((t) => { tp.position.y = 0.2 + Math.sin(t * 0.6) * 0.12; });
  portal(g, 'rem', eye, { at: v3(-4.4, 2.6, -7.6), r: 1.4 });
  portal(g, 'temples', tp, { at: v3(4.7, 1.1, -9), r: 1.7 });
  return { look: v3(0, 2.0, -8), fog: [0xe2a8c8, 45, 120], bg: 0xe2a8c8 };
}
