import { glowTexture, makeGlow } from '../textures.js';
import { W } from '../palace-scene.js';
import { flat, motes, put, rnd, skyDome, v3, wBasic, wGroup, wMat } from '../world-kit.js';
import { dirtTex, forestFloorTex } from '../world-textures.js';
import { portal } from '../worlds.js';

export function build(g) {
  skyDome(g, [[0, '#04060d'], [0.38, '#0b1226'], [0.49, '#1c2848'], [0.52, '#0b0f1a'], [1, '#05060a']], { stars: 600, glows: [[0.7, 0.3, 90, 'rgba(200,215,255,.3)']], disc: [0.7, 0.3, 20, '#eef0ff'] });
  flat(put(g, new THREE.PlaneGeometry(140, 140), wMat(0xffffff, { map: forestFloorTex(), roughness: 1 })));
  const pg = new THREE.PlaneGeometry(1.7, 36, 1, 40), pp = pg.attributes.position;
  for (let i = 0; i < pp.count; i++) pp.setX(i, pp.getX(i) + Math.sin((pp.getY(i) + 18) * 0.13) * 1.1);
  flat(put(g, pg, wMat(0xffffff, { map: dirtTex(), roughness: 1 }), 0, 0.012, -16));
  const pathX = (z) => Math.sin((2 - z) * 0.13) * 1.1;
  const N = 110, trunkM = wMat(0x2a2018, { roughness: 1 }), leafM = wMat(0x1a2a22, { roughness: 1, flatShading: true });
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.22, 5, 7), trunkM, N);
  const tiers = [[1.6, 2.6], [1.25, 2.2], [0.9, 1.8]].map(([r, h]) => new THREE.InstancedMesh(new THREE.ConeGeometry(r, h, 8), leafM, N));
  const avoid = [v3(-3.4, 0, -6.6), v3(2.5, 0, -4.4)], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  let placed = 0, tries = 0;
  while (placed < N && tries++ < 5000) {
    const a = rnd(0, Math.PI * 2), d = rnd(3.4, 40), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (z < 3 && z > -34 && Math.abs(x - pathX(z)) < 1.9) continue;
    if (avoid.some((p) => Math.hypot(p.x - x, p.z - z) < 2.4)) continue;
    const s = rnd(0.8, 1.5); sc.set(s, s, s); q.setFromEuler(new THREE.Euler(0, rnd(0, 6), 0));
    m4.compose(v3(x, 2.5 * s, z), q, sc); trunks.setMatrixAt(placed, m4);
    [3.2, 4.6, 5.8].forEach((hy, k) => { m4.compose(v3(x, hy * s, z), q, sc); tiers[k].setMatrixAt(placed, m4); });
    placed++;
  }
  trunks.count = placed; tiers.forEach((t) => (t.count = placed)); g.add(trunks); tiers.forEach((t) => g.add(t));
  // a tent, softly lit, with someone asleep inside
  const tent = wGroup(g, -3.4, 0, -6.6); tent.lookAt(v3(0, 0, 0));
  put(tent, new THREE.ConeGeometry(1.35, 1.8, 4, 1, true), wMat(0xc87a3a, { emissive: 0xff8a30, emissiveIntensity: 0.5, side: THREE.DoubleSide, roughness: 0.9 }), 0, 0.9, 0).rotation.y = Math.PI / 4;
  const door = put(tent, new THREE.CircleGeometry(0.42, 3), wBasic(0xffc070, { toneMapped: false }), 0, 0.4, 0.78); door.rotation.set(-0.49, 0, Math.PI / 2);
  const tg = makeGlow(0xffa040, 2.6, 0.5); tg.position.set(0, 0.6, 0.9); tent.add(tg);
  const tl = new THREE.PointLight(0xff9a40, 1.4, 6, 2); tl.position.set(0, 0.7, 1.2); tent.add(tl);
  // a lantern on a stump
  const st = wGroup(g, 2.5, 0, -4.4);
  put(st, new THREE.CylinderGeometry(0.34, 0.42, 0.55, 12), wMat(0x4a3420), 0, 0.275, 0);
  flat(put(st, new THREE.CircleGeometry(0.34, 16), wMat(0x8a6a48), 0, 0.552, 0));
  const lan = wGroup(st, 0, 0.55, 0), iron = wMat(0x1a1a1a, { metalness: 0.4, roughness: 0.6 });
  put(lan, new THREE.BoxGeometry(0.22, 0.03, 0.22), iron, 0, 0.015, 0);
  put(lan, new THREE.ConeGeometry(0.17, 0.12, 4), iron, 0, 0.38, 0).rotation.y = Math.PI / 4;
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => put(lan, new THREE.BoxGeometry(0.02, 0.3, 0.02), iron, a * 0.1, 0.17, b * 0.1));
  put(lan, new THREE.CylinderGeometry(0.06, 0.07, 0.16, 12), wMat(0xffe0a0, { emissive: 0xffb050, emissiveIntensity: 1.2 }), 0, 0.12, 0);
  const lg = makeGlow(0xffb860, 1.6, 0.6); lg.position.set(0, 0.17, 0); lan.add(lg);
  const ll = new THREE.PointLight(0xffb060, 1.6, 7, 2); ll.position.set(0, 0.3, 0); lan.add(ll);
  W.updates.push((t) => { ll.intensity = 1.5 + Math.sin(t * 9) * 0.12 + Math.sin(t * 5.3) * 0.08; });
  // eyes in the dark
  const eyeM = new THREE.SpriteMaterial({ map: glowTexture, color: 0xffb030, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const pairs = [];
  for (let i = 0; i < 8; i++) {
    const b = rnd(-1.0, 1.0), d = rnd(7, 18), pr = wGroup(g, Math.sin(b) * d, rnd(0.6, 1.4), -Math.cos(b) * d);
    const ms = [-0.11, 0.11].map((x) => { const s = new THREE.Sprite(eyeM.clone()); s.position.x = x; s.scale.setScalar(0.26); pr.add(s); return s; });
    pairs.push({ pr, ms, ph: rnd(0, 10), x0: pr.position.x, mv: i === 0 });
  }
  W.updates.push((t) => pairs.forEach((p) => { const o = Math.sin(t * 0.6 + p.ph) > 0.9 ? 0.02 : 0.9; p.ms.forEach((m) => (m.material.opacity = o)); if (p.mv) p.pr.position.x = p.x0 + Math.sin(t * 0.3) * 3; }));
  motes(g, 50, 0xc8ff7a, [-12, 12, 0.3, 3, -16, 2], 0.05, 0.07, 0.9);
  g.add(new THREE.HemisphereLight(0x3a4a7a, 0x0b0d12, 0.45));
  const moon = new THREE.DirectionalLight(0xa8b8ff, 0.55); moon.position.set(10, 14, -14); g.add(moon);
  portal(g, 'rem', tent, { at: v3(-3.4, 0.9, -6.6), r: 1.15 });
  portal(g, 'lucid', st, { at: v3(2.5, 0.75, -4.4), r: 0.55 });
  return { look: v3(0, 1.3, -8), fog: [0x0a0f1e, 6, 30], bg: 0x070a14 };
}
