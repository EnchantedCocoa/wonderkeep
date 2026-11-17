import { makeGlow } from '../textures.js';
import { W, archFrameShape } from '../palace-scene.js';
import { archShape, canvasTex, flat, put, skyDome, v3, wBasic, wGroup, wMat } from '../world-kit.js';
import { gardenTex, larariumTex, mosaicTex, planksTex, pompeianTex, waterTex } from '../world-textures.js';
import { amphora, seahorse } from '../world-objects.js';
import { portal } from '../worlds.js';

export function build(g) {
  skyDome(g, [[0, '#4f8fd8'], [0.35, '#8ec0ec'], [0.5, '#d8ecf8'], [1, '#c8b8a0']], { wisps: [[0.2, 'rgba(255,255,255,.7)', 14], [0.32, 'rgba(255,255,255,.5)', 10]] });
  const H = 5;
  flat(put(g, new THREE.PlaneGeometry(12, 13), wMat(0xffffff, { map: mosaicTex(), roughness: 0.7 }), 0, 0, -3.5));
  const wallM = wMat(0xffffff, { map: pompeianTex(), roughness: 0.9 });
  put(g, new THREE.PlaneGeometry(12, H), wallM, 0, H / 2, -10);
  put(g, new THREE.PlaneGeometry(12, H), wallM, 0, H / 2, 3).rotation.y = Math.PI;
  put(g, new THREE.PlaneGeometry(13, H), wallM, -6, H / 2, -3.5).rotation.y = Math.PI / 2;
  put(g, new THREE.PlaneGeometry(13, H), wallM, 6, H / 2, -3.5).rotation.y = -Math.PI / 2;
  const beam = wMat(0xffffff, { map: planksTex('#4a3020', [3, 3], 6) });
  [[12, 4.4, 0, -7.8], [12, 5.4, 0, 0.3], [4.2, 3.2, -3.9, -4], [4.2, 3.2, 3.9, -4]].forEach(([w2, d2, x, z]) => { put(g, new THREE.PlaneGeometry(w2, d2), beam, x, H, z).rotation.x = Math.PI / 2; });
  const timber = wMat(0x3a2418);
  put(g, new THREE.BoxGeometry(3.8, 0.25, 0.25), timber, 0, H - 0.12, -2.4); put(g, new THREE.BoxGeometry(3.8, 0.25, 0.25), timber, 0, H - 0.12, -5.6);
  put(g, new THREE.BoxGeometry(0.25, 0.25, 3.4), timber, -1.8, H - 0.12, -4); put(g, new THREE.BoxGeometry(0.25, 0.25, 3.4), timber, 1.8, H - 0.12, -4);
  const shaftTex = canvasTex(64, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,240,210,.6)'); gr.addColorStop(1, 'rgba(255,240,210,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  put(g, new THREE.CylinderGeometry(2.3, 2.3, H, 4, 1, true), wBasic(0xffffff, { map: shaftTex, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0, H / 2, -4).rotation.y = Math.PI / 4;
  const rimM = wMat(0xf1ece2, { roughness: 0.4 }), PW = 3.2, PD = 2.8;
  put(g, new THREE.BoxGeometry(PW + 0.5, 0.2, 0.25), rimM, 0, 0.1, -4 + PD / 2 + 0.125);
  put(g, new THREE.BoxGeometry(PW + 0.5, 0.2, 0.25), rimM, 0, 0.1, -4 - PD / 2 - 0.125);
  put(g, new THREE.BoxGeometry(0.25, 0.2, PD), rimM, -PW / 2 - 0.125, 0.1, -4);
  put(g, new THREE.BoxGeometry(0.25, 0.2, PD), rimM, PW / 2 + 0.125, 0.1, -4);
  const wt = waterTex();
  flat(put(g, new THREE.PlaneGeometry(PW, PD), wMat(0xffffff, { map: wt, roughness: 0.15, metalness: 0.1, emissive: 0x1a4a6a, emissiveIntensity: 0.35 }), 0, 0.12, -4));
  W.updates.push((t) => { wt.offset.set(Math.sin(t * 0.2) * 0.05, t * 0.02); });
  const redM = wMat(0x9c2a1f, { roughness: 0.7 }), whiteM = wMat(0xf0ebe0, { roughness: 0.6 });
  [[-1.95, -2.15], [1.95, -2.15], [-1.95, -5.85], [1.95, -5.85]].forEach(([x, z]) => { put(g, new THREE.CylinderGeometry(0.25, 0.27, 1.7, 20), redM, x, 0.85, z); put(g, new THREE.CylinderGeometry(0.21, 0.24, H - 1.9, 20), whiteM, x, 1.7 + (H - 1.9) / 2, z); put(g, new THREE.BoxGeometry(0.6, 0.2, 0.6), whiteM, x, H - 0.1, z); });
  put(g, new THREE.PlaneGeometry(3.4, 3.4), wBasic(0xd8d8d0, { map: gardenTex() }), 0, 1.7, -9.98);
  [[-5.98, -1.4, Math.PI / 2], [-5.98, -4.4, Math.PI / 2], [5.98, -1.4, -Math.PI / 2], [5.98, -4.4, -Math.PI / 2], [5.98, -7.6, -Math.PI / 2]].forEach(([x, z, ry]) => { put(g, new THREE.PlaneGeometry(1.1, 2.3), wBasic(0x140e0a), x, 1.15, z).rotation.y = ry; });
  // a household shrine with a flame
  const lar = wGroup(g, -5.97, 0, -7.4); lar.rotation.y = Math.PI / 2;
  put(lar, archShape(0.9, 1.25), wBasic(0xd0c8c0, { map: larariumTex() }), 0, 1.12, 0.02);
  put(lar, new THREE.ExtrudeGeometry(archFrameShape(0.9, 1.25, 0.12), { depth: 0.18, bevelEnabled: false, curveSegments: 16 }), whiteM, 0, 1.12, 0);
  put(lar, new THREE.BoxGeometry(0.5, 0.3, 0.28), whiteM, 0, 1.0, 0.16);
  const flame = put(lar, new THREE.ConeGeometry(0.05, 0.16, 10), wMat(0xffd080, { emissive: 0xff9a30, emissiveIntensity: 1.5 }), 0, 1.24, 0.16);
  const ffl = makeGlow(0xffa040, 0.8, 0.8); ffl.position.set(0, 1.25, 0.18); lar.add(ffl);
  const fl = new THREE.PointLight(0xffa040, 0.9, 4, 2); fl.position.set(0, 1.4, 0.4); lar.add(fl);
  W.updates.push((t) => { const k = 1 + Math.sin(t * 12) * 0.08 + Math.sin(t * 7) * 0.06; flame.scale.set(1, k, 1); fl.intensity = 0.85 * k; });
  // a bronze seahorse at the pool's edge
  const bronze = wMat(0xa8723a, { metalness: 0.35, roughness: 0.45 });
  const sh = wGroup(g, 1.1, 0, -2.9);
  put(sh, new THREE.CylinderGeometry(0.14, 0.18, 0.5, 16), whiteM, 0, 0.25, 0);
  const sea = seahorse(bronze); sea.position.y = 0.5; sea.rotation.y = -0.35; sh.add(sea);
  // other things placed around the house, the way orators placed ideas
  const amp = amphora(1.4); amp.position.set(4.6, 0, -8.6); g.add(amp);
  const herm = wGroup(g, -4.5, 0, -1.8); put(herm, new THREE.BoxGeometry(0.4, 1.3, 0.4), whiteM, 0, 0.65, 0); put(herm, new THREE.BoxGeometry(0.5, 0.18, 0.3), whiteM, 0, 1.38, 0); put(herm, new THREE.SphereGeometry(0.17, 16, 12), whiteM, 0, 1.62, 0);
  const cnd = wGroup(g, 4.6, 0, -3.6); put(cnd, new THREE.CylinderGeometry(0.025, 0.04, 1.8, 8), bronze, 0, 0.9, 0); put(cnd, new THREE.CylinderGeometry(0.18, 0.06, 0.06, 12), bronze, 0, 1.82, 0);
  const cf = makeGlow(0xffb050, 0.45, 0.85); cf.position.set(0, 1.92, 0); cnd.add(cf);
  put(g, new THREE.BoxGeometry(1.2, 0.7, 0.7), wMat(0x5a3a22), -4.4, 0.35, -9.3);
  put(g, new THREE.BoxGeometry(1.24, 0.06, 0.74), bronze, -4.4, 0.55, -9.3);
  g.add(new THREE.HemisphereLight(0xfff2dc, 0x5a3a2a, 0.7));
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.1); sun.position.set(1.5, 10, -2); sun.target.position.set(0, 0, -4); g.add(sun); g.add(sun.target);
  portal(g, 'replay', sh, { at: v3(1.1, 1.05, -2.9), r: 0.65 });
  portal(g, 'temples', lar, { at: v3(-5.85, 1.6, -7.4), r: 0.8 });
  return { look: v3(0, 1.7, -7), fog: [0x6a5040, 30, 90], bg: 0xa8c8e8 };
}
