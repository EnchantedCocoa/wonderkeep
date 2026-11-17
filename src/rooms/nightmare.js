import { makeGlow } from '../textures.js';
import { W } from '../palace-scene.js';
import { framed, put, room, v3, wBasic, wGroup, wMat } from '../world-kit.js';
import { clockFaceTex, damaskTex, meltPaintingTex, nightmarePaintingTex, oilTex, planksTex } from '../world-textures.js';
import { amphora, meltingClock } from '../world-objects.js';
import { portal } from '../worlds.js';

export function build(g) {
  room(g, { w: 11, z0: -8, z1: 2.6, h: 5.4, floor: wMat(0xffffff, { map: planksTex('#4a3220', [4, 4]), roughness: 0.6 }), wall: wMat(0xffffff, { map: damaskTex() }), ceil: wMat(0xe8dcc4) });
  const wood = wMat(0x3a2418, { roughness: 0.6 }), gilt = wMat(0xc59a40, { metalness: 0.6, roughness: 0.35 });
  put(g, new THREE.BoxGeometry(11, 1.0, 0.08), wood, 0, 0.5, -7.96);
  put(g, new THREE.BoxGeometry(0.08, 1.0, 10.6), wood, -5.46, 0.5, -2.7);
  put(g, new THREE.BoxGeometry(0.08, 1.0, 10.6), wood, 5.46, 0.5, -2.7);
  put(g, new THREE.BoxGeometry(11, 0.1, 0.1), gilt, 0, 4.9, -7.94);
  put(g, new THREE.PlaneGeometry(5, 3), wBasic(0xfff1d6), 0, 5.38, -3.4).rotation.x = Math.PI / 2;
  framed(g, nightmarePaintingTex(), 2.6, 1.95, 0, 2.6, -7.94, 0, gilt);
  [[1.0, 0.8, -2.6, 3.6], [0.8, 1.0, -2.5, 2.2], [1.1, 0.75, 2.7, 3.7], [0.75, 0.95, 2.55, 2.25], [0.6, 0.5, -3.95, 2.9], [0.6, 0.75, 3.95, 2.95], [1.4, 0.6, 0, 4.2], [0.7, 0.55, -1.5, 4.3], [0.7, 0.55, 1.5, 4.3]].forEach(([w2, h2, x, y], k) => framed(g, oilTex(k), w2, h2, x, y, -7.94, 0, gilt));
  [[-5.44, Math.PI / 2], [5.44, -Math.PI / 2]].forEach(([x, ry], s) => [-5.6, -2.6, 0.4].forEach((z, k) => framed(g, oilTex(k + s * 3 + 1), 1.2, 0.9, x, 2.6 + (k % 2) * 0.3, z, ry, gilt)));
  put(g, new THREE.BoxGeometry(1.8, 0.42, 0.55), wMat(0x3a1814, { roughness: 0.7 }), 0, 0.21, -5.6);
  // a painter's easel; the clock on it is starting to melt
  const easel = wGroup(g, -2.5, 0, -5.0); easel.lookAt(v3(0, 0, 0));
  const ew = wMat(0x6a4a2c);
  put(easel, new THREE.BoxGeometry(0.05, 2.0, 0.05), ew, -0.38, 1.0, 0).rotation.z = -0.12;
  put(easel, new THREE.BoxGeometry(0.05, 2.0, 0.05), ew, 0.38, 1.0, 0).rotation.z = 0.12;
  put(easel, new THREE.BoxGeometry(0.05, 2.0, 0.05), ew, 0, 0.98, -0.4).rotation.x = 0.35;
  put(easel, new THREE.BoxGeometry(0.9, 0.05, 0.08), ew, 0, 0.82, 0.04);
  put(easel, new THREE.PlaneGeometry(0.8, 1.0), wMat(0xffffff, { map: meltPaintingTex() }), 0, 1.36, 0.07);
  const hold = wGroup(easel, 0.14, 1.865, 0.07); hold.rotation.y = Math.PI / 2; hold.add(meltingClock(0.2, 'hang', clockFaceTex(10, 8, { numerals: true })));
  // a Greek vase on a plinth
  const pl = wGroup(g, 2.7, 0, -4.8);
  put(pl, new THREE.BoxGeometry(0.62, 1.0, 0.62), wMat(0xe6e0d4, { roughness: 0.5 }), 0, 0.5, 0);
  const vase = amphora(0.95); vase.position.y = 1.0; pl.add(vase);
  W.updates.push((t) => { vase.rotation.y = t * 0.25; });
  const flames = [], lights = [];
  [-4.4, 4.4].forEach((x) => {
    const cs = wGroup(g, x, 0, -6.8);
    put(cs, new THREE.CylinderGeometry(0.03, 0.05, 1.7, 8), gilt, 0, 0.85, 0); put(cs, new THREE.CylinderGeometry(0.22, 0.25, 0.05, 12), gilt, 0, 0.03, 0); put(cs, new THREE.BoxGeometry(0.6, 0.03, 0.03), gilt, 0, 1.7, 0);
    [-0.28, 0, 0.28].forEach((dx) => { put(cs, new THREE.CylinderGeometry(0.02, 0.02, 0.16, 8), wMat(0xf2ead6), dx, 1.79, 0); const fl = makeGlow(0xffb050, 0.26, 0.9); fl.position.set(dx, 1.92, 0); cs.add(fl); flames.push(fl); });
    const pt = new THREE.PointLight(0xffa850, 0.9, 6, 2); pt.position.set(0, 2.0, 0); cs.add(pt); lights.push(pt);
  });
  W.updates.push((t) => { flames.forEach((f, i) => f.scale.setScalar(0.26 * (0.85 + Math.sin(t * 13 + i * 2) * 0.08 + Math.sin(t * 7.3 + i) * 0.06))); lights.forEach((l, i) => (l.intensity = 0.85 + Math.sin(t * 11 + i) * 0.1)); });
  g.add(new THREE.HemisphereLight(0xffe0b8, 0x40201a, 0.6));
  const spot = new THREE.SpotLight(0xffe6c0, 1.4, 12, 0.45, 0.6, 1.5); spot.position.set(0, 5.0, -4.2); spot.target.position.set(0, 2.6, -7.9); g.add(spot); g.add(spot.target);
  portal(g, 'surreal', easel, { at: v3(-2.5, 1.45, -5.0), r: 0.8 });
  portal(g, 'temples', pl, { at: v3(2.7, 1.42, -4.8), r: 0.55 });
  return { look: v3(0, 2.2, -7), fog: [0x1a0c0a, 14, 40], bg: 0x120806 };
}
