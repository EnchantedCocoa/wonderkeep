import { makeGlow } from '../textures.js';
import { W } from '../palace-scene.js';
import { flat, put, rnd, skyDome, v3, wBasic, wGroup, wMat } from '../world-kit.js';
import { curtainTex, dryGrassTex, pavingTex } from '../world-textures.js';
import { greekTemple } from '../world-objects.js';
import { portal } from '../worlds.js';

export function build(g) {
  skyDome(g, [[0, '#2a2860'], [0.28, '#5e4a8a'], [0.42, '#d48a7c'], [0.5, '#f6c07a'], [0.52, '#8a6a58'], [1, '#3a2c26']], { glows: [[0.64, 0.47, 200, 'rgba(255,200,130,.6)']], disc: [0.64, 0.48, 16, '#fff0c8'], wisps: [[0.36, 'rgba(255,200,170,.45)', 12]] });
  g.add(new THREE.HemisphereLight(0xf4c0b0, 0x40302c, 0.65));
  const sun = new THREE.DirectionalLight(0xffb878, 1.15); sun.position.set(18, 6, -24); g.add(sun);
  flat(put(g, new THREE.PlaneGeometry(220, 220), wMat(0xffffff, { map: dryGrassTex(), roughness: 1 }), 0, -0.02, 0));
  flat(put(g, new THREE.PlaneGeometry(18, 24), wMat(0xffffff, { map: pavingTex(), roughness: 0.9 }), 0, 0, -6));
  const hillM = wMat(0x6a6448, { flatShading: true, roughness: 1 });
  for (let i = 0; i < 9; i++) { const b = rnd(-1.6, 1.6), d = rnd(60, 85); put(g, new THREE.SphereGeometry(rnd(22, 38), 10, 6), hillM, Math.sin(b) * d, -4, -Math.cos(b) * d).scale.y = rnd(0.2, 0.35); }
  const tp = greekTemple(1.6); tp.position.set(0.8, 0, -14.5); g.add(tp);
  const stone = wMat(0xe6dcc6, { roughness: 0.8 });
  for (let z = -1; z >= -13; z -= 2) put(g, new THREE.CylinderGeometry(0.17, 0.2, 3.0, 12), stone, -3.6, 1.5, z);
  put(g, new THREE.BoxGeometry(0.5, 0.3, 14), stone, -3.6, 3.15, -7);
  put(g, new THREE.BoxGeometry(2.8, 0.25, 14), wMat(0x8a5a3a), -4.8, 3.4, -7);
  put(g, new THREE.BoxGeometry(0.25, 3.3, 14), stone, -6.0, 1.65, -7);
  put(g, new THREE.BoxGeometry(2.6, 0.12, 14), stone, -4.8, 0.06, -7);
  const wool = wMat(0xd8ccb0), cloak = wMat(0x7a4a3a), skin = wMat(0xc9956f);
  [-2.0, -4.0, -8.0, -12.4].forEach((z) => { put(g, new THREE.BoxGeometry(1.9, 0.1, 0.8), wool, -4.8, 0.17, z); const b = put(g, new THREE.SphereGeometry(1, 14, 10), cloak, -4.6, 0.26, z); b.scale.set(0.7, 0.12, 0.28); put(g, new THREE.SphereGeometry(0.12, 12, 10), skin, -5.5, 0.3, z); });
  // a curtain stirring in a dark doorway
  const cur = wGroup(g, -5.86, 0, -10.2); cur.rotation.y = Math.PI / 2;
  put(cur, new THREE.PlaneGeometry(1.2, 2.3), wBasic(0x050303), 0, 1.15, 0.01);
  const cm = put(cur, new THREE.PlaneGeometry(1.1, 2.2, 8, 1), wMat(0xffffff, { map: curtainTex('#6a1a1a'), side: THREE.DoubleSide }), 0, 1.12, 0.05);
  const cpos = cm.geometry.attributes.position, cx0 = Float32Array.from(cpos.array);
  W.updates.push((t) => { for (let i = 0; i < cpos.count; i++) { const x = cx0[i * 3], y = cx0[i * 3 + 1]; cpos.setZ(i, Math.sin(t * 1.3 + x * 5) * 0.05 * (1.1 - y / 2.2)); } cpos.needsUpdate = true; });
  // the snake by the steps
  const coil = []; for (let k = 0; k <= 60; k++) { const a = k * 0.32, r = 0.42 - k * 0.0045; coil.push(v3(Math.cos(a) * r, 0.06 + k * 0.004, Math.sin(a) * r)); }
  coil.push(v3(0.05, 0.42, 0.06), v3(0.1, 0.55, 0.18));
  const snake = wGroup(g, 2.1, 0, -10.4), scale = wMat(0x4a6a2a, { roughness: 0.5 });
  put(snake, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 160, 0.045, 8), scale);
  put(snake, new THREE.SphereGeometry(0.07, 12, 8), scale, 0.12, 0.57, 0.22).scale.set(1, 0.7, 1.4);
  W.updates.push((t) => { snake.rotation.y = Math.sin(t * 0.5) * 0.15; });
  // the god's own symbol: a staff with a snake
  const rod = wGroup(g, 3.4, 0, -5.8);
  put(rod, new THREE.BoxGeometry(0.7, 1.1, 0.7), stone, 0, 0.55, 0);
  put(rod, new THREE.CylinderGeometry(0.03, 0.03, 1.6, 8), wMat(0x8a6a3a), 0, 1.9, 0);
  const helix = []; for (let k = 0; k <= 40; k++) { const a = k * 0.5; helix.push(v3(Math.cos(a) * 0.07, 1.2 + k * 0.033, Math.sin(a) * 0.07)); }
  put(rod, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix), 120, 0.022, 6), wMat(0x8a7a40, { metalness: 0.4, roughness: 0.5 }));
  const oliveM = wMat(0x6f7a58, { flatShading: true, roughness: 1 }), barkM = wMat(0x5a4632);
  [[5.5, -3], [7.5, -6], [6.2, -10], [8.6, -12.5], [9.2, -2]].forEach(([x, z]) => { put(g, new THREE.CylinderGeometry(0.12, 0.2, 1.6, 6), barkM, x, 0.8, z); for (let k = 0; k < 4; k++) put(g, new THREE.IcosahedronGeometry(rnd(0.6, 0.9), 0), oliveM, x + rnd(-0.6, 0.6), rnd(1.8, 2.4), z + rnd(-0.6, 0.6)); });
  const braziers = [];
  [[-1.6, -10.4], [3.6, -10.4]].forEach(([x, z]) => {
    const b = wGroup(g, x, 0, z), bronze = wMat(0x6a4a2a, { metalness: 0.4, roughness: 0.5 });
    [0, 2.1, 4.2].forEach((a) => put(b, new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), bronze, Math.cos(a) * 0.18, 0.45, Math.sin(a) * 0.18));
    put(b, new THREE.SphereGeometry(0.28, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), bronze, 0, 0.98, 0);
    const f = put(b, new THREE.ConeGeometry(0.16, 0.42, 10), wMat(0xffc070, { emissive: 0xff8a20, emissiveIntensity: 1.6 }), 0, 1.15, 0);
    const gl2 = makeGlow(0xff9a40, 1.6, 0.6); gl2.position.set(0, 1.15, 0); b.add(gl2);
    const pt = new THREE.PointLight(0xff9a40, 1.2, 7, 2); pt.position.set(0, 1.4, 0); b.add(pt);
    braziers.push({ f, pt });
  });
  W.updates.push((t) => braziers.forEach((b, i) => { const k = 1 + Math.sin(t * 11 + i) * 0.1 + Math.sin(t * 6.7 + i * 2) * 0.08; b.f.scale.set(1, k, 1); b.pt.intensity = 1.1 * k; }));
  portal(g, 'nightmare', cur, { at: v3(-5.75, 1.2, -10.2), r: 0.95 });
  portal(g, 'threat', snake, { at: v3(2.1, 0.35, -10.4), r: 0.75 });
  return { look: v3(0, 2.0, -12), fog: [0xc08e7c, 35, 120], bg: 0xc08e7c };
}
