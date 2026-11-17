import { W } from '../palace-scene.js';
import { put, room, v3, wBasic, wGroup, wMat } from '../world-kit.js';
import { clockFaceTex, hypnogramTex, monitorScreen, panelTex, tilesTex } from '../world-textures.js';
import { bedWithSleeper } from '../world-objects.js';
import { portal } from '../worlds.js';

export function build(g) {
  // a small lab at night: one amber desk lamp by the sleeper, moonlight through a window, everything else in indigo
  room(g, { w: 5.6, z0: -4.4, z1: 1.9, h: 2.8, floor: wMat(0x6a70a0, { map: tilesTex('#8d9aa8', '#6b7682', 8, [4, 4]), roughness: 0.5 }), wall: wMat(0x4a5288, { map: panelTex(), roughness: 0.9 }), ceil: wMat(0x23264a) });
  const bed = bedWithSleeper(g, 0.35, -2.9, { blanket: 0x5a6fa0, frame: 0x6a6f80 }); bed.group.scale.setScalar(1.18);
  const capM = wMat(0x2b2f36);
  for (let i = 0; i < 7; i++) { const a = i * 0.9; put(bed.group, new THREE.SphereGeometry(0.02, 8, 6), capM, -0.74 + Math.cos(a) * 0.1, 0.95, Math.sin(a) * 0.1); }
  W.updates.push((t) => { bed.body.scale.y = 0.14 * (1 + 0.06 * Math.sin(t * 1.6)); });
  // the wires from the cap run to the recorder on the wall
  put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(-0.52, 1.14, -2.9), v3(-0.9, 1.5, -3.5), v3(-1.5, 1.45, -4.1), v3(-1.75, 1.3, -4.33)]), 30, 0.012, 5), wMat(0x3a4a6a));
  put(g, new THREE.BoxGeometry(0.4, 0.28, 0.12), wMat(0x50566a), -1.75, 1.3, -4.34);
  // the overnight monitor: brain, eyes, chin muscle
  const mon = wGroup(g, 1.95, 0, -2.5); mon.lookAt(v3(0, 0, 0.6));
  put(mon, new THREE.CylinderGeometry(0.3, 0.3, 0.04, 20), wMat(0x3a3f46), 0, 0.05, 0);
  put(mon, new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8), wMat(0x6a7078), 0, 0.6, 0);
  put(mon, new THREE.BoxGeometry(1.1, 0.72, 0.06), wMat(0x1d2126), 0, 1.42, 0);
  const scr = monitorScreen(); put(mon, new THREE.PlaneGeometry(1.0, 0.63), wBasic(0xffffff, { map: scr.tex, toneMapped: false }), 0, 1.42, 0.032);
  let acc = 0; W.updates.push((t, dt) => { acc += dt; if (acc > 0.09) { acc = 0; scr.draw(t); } });
  put(g, new THREE.CircleGeometry(0.3, 40), wBasic(0xb8b8c8, { map: clockFaceTex(4, 10), transparent: true }), 0.75, 2.12, -4.38);
  const hp = wGroup(g, -0.75, 1.95, -4.37);
  put(hp, new THREE.BoxGeometry(1.32, 0.84, 0.03), wMat(0x22262c), 0, 0, -0.01);
  put(hp, new THREE.PlaneGeometry(1.26, 0.79), wBasic(0x9a9ab0, { map: hypnogramTex() }), 0, 0, 0.01);
  // nightstand and the lamp: the one warm light in the room
  put(g, new THREE.BoxGeometry(0.5, 0.6, 0.45), wMat(0x6a5a4a), -1.3, 0.3, -3.35);
  put(g, new THREE.CylinderGeometry(0.05, 0.08, 0.3, 12), wMat(0x5a5f66), -1.3, 0.75, -3.35);
  put(g, new THREE.CylinderGeometry(0.1, 0.17, 0.18, 16, 1, true), wBasic(0xffd9a0, { side: THREE.DoubleSide, toneMapped: false }), -1.3, 0.97, -3.35);
  const lamp = new THREE.PointLight(0xffa040, 3.4, 6, 2); lamp.position.set(-1.05, 1.2, -3.05); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.004; lamp.shadow.radius = 4; g.add(lamp);
  // a window on the right wall, and moonlight falling across the floor
  const win = wGroup(g, 2.79, 1.55, -1.6); win.rotation.y = -Math.PI / 2;
  put(win, new THREE.PlaneGeometry(1.3, 1.5), wBasic(0x8fa4ff, { toneMapped: false }), 0, 0, 0);
  [[0, 0, 0.06, 1.5], [0, 0, 1.3, 0.06], [-0.65, 0, 0.08, 1.6], [0.65, 0, 0.08, 1.6], [0, 0.78, 1.4, 0.08], [0, -0.78, 1.4, 0.08]].forEach(([x, y, w, h]) => put(win, new THREE.BoxGeometry(w, h, 0.05), wMat(0x2a2c40), x, y, 0.02));
  const moon = new THREE.SpotLight(0x7f95ff, 1.5, 12, 0.5, 0.6, 1.2); moon.position.set(6.5, 3.6, -1.6); moon.target.position.set(-0.8, 0, -1.2); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.003; g.add(moon, moon.target);
  // a lab rat asleep in its cage
  put(g, new THREE.BoxGeometry(1.0, 0.05, 0.4), wMat(0x6a5a4a), -2.2, 1.05, -4.15);
  const cage = wGroup(g, -2.2, 1.075, -4.15);
  put(cage, new THREE.BoxGeometry(0.7, 0.06, 0.34), wMat(0xd8cfa8), 0, 0.03, 0);
  const bp = [], hx = 0.36, hz = 0.18, hy = 0.42;
  for (let x = -hx; x <= hx + 1e-6; x += 0.06) bp.push(x, 0, hz, x, hy, hz, x, 0, -hz, x, hy, -hz);
  for (let z = -hz; z <= hz + 1e-6; z += 0.06) bp.push(-hx, 0, z, -hx, hy, z, hx, 0, z, hx, hy, z);
  for (const y of [0, hy]) bp.push(-hx, y, -hz, hx, y, -hz, hx, y, -hz, hx, y, hz, hx, y, hz, -hx, y, hz, -hx, y, hz, -hx, y, -hz);
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
  cage.add(new THREE.LineSegments(bg, new THREE.LineBasicMaterial({ color: 0x9aa0b6 })));
  const fur = wMat(0xece6de, { roughness: 0.9 });
  const rat = put(cage, new THREE.SphereGeometry(1, 16, 12), fur, 0.04, 0.11, 0); rat.scale.set(0.11, 0.06, 0.075);
  put(cage, new THREE.SphereGeometry(0.05, 12, 10), fur, -0.08, 0.1, 0.03);
  put(cage, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0.14, 0.08, 0), v3(0.2, 0.07, 0.06), v3(0.12, 0.07, 0.12), v3(0.0, 0.07, 0.1)]), 12, 0.008, 5), wMat(0xe0a8a0));
  W.updates.push((t) => { rat.scale.y = 0.06 * (1 + 0.08 * Math.sin(t * 3)); });
  g.add(new THREE.HemisphereLight(0x4a56a8, 0x14122a, 0.16));
  const ml = new THREE.PointLight(0x6fd6ff, 0.7, 3.5, 2); ml.position.set(1.6, 1.4, -2.1); g.add(ml);
  g.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) { o.castShadow = !o.geometry.type.startsWith('Plane'); o.receiveShadow = true; } });
  portal(g, 'paralysis', bed.group, { at: v3(0.4, 0.95, -2.9), r: 0.95 });
  portal(g, 'lucid', mon, { at: v3(1.95, 1.42, -2.5), r: 0.6 });
  portal(g, 'replay', cage, { at: v3(-2.2, 1.3, -4.15), r: 0.5 });
  return { look: v3(0.15, 1.15, -3), fog: [0x10122a, 8, 26], bg: 0x0a0b18 };
}
