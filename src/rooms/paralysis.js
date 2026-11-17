import { glowTexture, makeGlow } from '../textures.js';
import { W } from '../palace-scene.js';
import { flat, framed, put, rnd, room, v3, wBasic, wGroup, wMat } from '../world-kit.js';
import { curtainTex, digitalTex, nightWindowTex, nightmarePaintingTex, planksTex, wallpaperTex } from '../world-textures.js';
import { bedWithSleeper } from '../world-objects.js';
import { portal } from '../worlds.js';

export function build(g) {
  room(g, { w: 6.4, z0: -4.6, z1: 2.4, h: 2.8, floor: wMat(0xffffff, { map: planksTex('#5a4632', [3, 3]) }), wall: wMat(0xffffff, { map: wallpaperTex() }), ceil: wMat(0x1c2032) });
  const win = wGroup(g, -3.18, 1.55, -3.3); win.rotation.y = Math.PI / 2;
  put(win, new THREE.PlaneGeometry(1.0, 1.3), wBasic(0xffffff, { map: nightWindowTex(), toneMapped: false }), 0, 0, 0.01);
  const fr = wMat(0xd8d4cc);
  [[0, 0.68, 1.16, 0.08], [0, -0.68, 1.16, 0.08], [-0.54, 0, 0.08, 1.44], [0.54, 0, 0.08, 1.44], [0, 0, 1.0, 0.04], [0, 0, 0.04, 1.3]].forEach(([x, y, w2, h2]) => put(win, new THREE.BoxGeometry(w2, h2, 0.06), fr, x, y, 0.03));
  const ctx = curtainTex('#3c4466');
  const cl = put(win, new THREE.PlaneGeometry(0.45, 1.9), wMat(0xffffff, { map: ctx, side: THREE.DoubleSide }), -0.78, -0.1, 0.09);
  const cr = put(win, new THREE.PlaneGeometry(0.45, 1.9), wMat(0xffffff, { map: ctx, side: THREE.DoubleSide }), 0.78, -0.1, 0.09);
  W.updates.push((t) => { cl.rotation.y = Math.sin(t * 0.7) * 0.06; cr.rotation.y = -Math.sin(t * 0.6 + 1) * 0.06; });
  const wg = makeGlow(0x9fb8ff, 2.2, 0.3); wg.position.set(-3.0, 1.55, -3.3); g.add(wg);
  const patch = flat(put(g, new THREE.PlaneGeometry(1.0, 1.6), wBasic(0x9fb8ff, { transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }), -2.0, 0.012, -3.3)); patch.rotation.z = 0.25;
  const bed = bedWithSleeper(g, 0.1, -3.4, { blanket: 0x3c4a72, sheet: 0xbfc6d6, frame: 0x3a2a20 });
  W.updates.push((t) => { bed.body.scale.y = 0.14 * (1 + 0.04 * Math.sin(t * 1.1)); });
  // the presence on the sleeper's chest
  const shadowM = wBasic(0x040408, { transparent: true, opacity: 0.88 });
  const sh = wGroup(g, -0.25, 0.78, -3.4);
  put(sh, new THREE.SphereGeometry(1, 18, 14), shadowM, 0, 0.36, 0).scale.set(0.26, 0.36, 0.22);
  put(sh, new THREE.SphereGeometry(0.16, 16, 12), shadowM, 0.02, 0.84, 0.02);
  [-0.1, 0.13].forEach((x) => put(sh, new THREE.ConeGeometry(0.04, 0.14, 6), shadowM, x, 0.99, 0));
  const smokeM = new THREE.SpriteMaterial({ map: glowTexture, color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false });
  for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(smokeM); s.position.set(rnd(-0.3, 0.3), rnd(0.1, 0.9), rnd(-0.2, 0.1)); s.scale.setScalar(rnd(0.5, 0.9)); sh.add(s); }
  const eyes = [-0.03, 0.09].map((x) => { const e = makeGlow(0xe6ecff, 0.09, 0.95); e.position.set(x, 0.86, 0.2); sh.add(e); return e; });
  W.updates.push((t) => { sh.position.y = 0.78 + Math.sin(t * 0.8) * 0.015; const o = Math.sin(t * 0.5) > 0.97 ? 0.05 : 0.95; eyes.forEach((e) => (e.material.opacity = o)); });
  const gilt = wMat(0xb88a3a, { metalness: 0.5, roughness: 0.4 });
  const painting = framed(g, nightmarePaintingTex(), 1.16, 0.87, 0.3, 1.85, -4.58, 0, gilt, 0x9c96a8);
  put(g, new THREE.BoxGeometry(0.5, 0.55, 0.42), wMat(0x3a2a20), 1.55, 0.275, -3.95);
  const ck = wGroup(g, 1.55, 0.55, -3.9); ck.lookAt(v3(0, 0.55, 0));
  put(ck, new THREE.BoxGeometry(0.3, 0.14, 0.12), wMat(0x15100e), 0, 0.07, 0);
  put(ck, new THREE.PlaneGeometry(0.26, 0.11), wBasic(0xffffff, { map: digitalTex('3:07'), toneMapped: false }), 0, 0.07, 0.061);
  const rg = makeGlow(0xff3020, 0.7, 0.35); rg.position.set(1.55, 0.65, -3.8); g.add(rg);
  const rl = new THREE.PointLight(0xff3020, 0.5, 2.2, 2); rl.position.set(1.5, 0.75, -3.7); g.add(rl);
  const door = wGroup(g, 3.18, 0, -0.9); door.rotation.y = -Math.PI / 2;
  put(door, new THREE.PlaneGeometry(0.9, 2.05), wMat(0x2a2220), 0, 1.025, 0.01);
  put(door, new THREE.PlaneGeometry(0.9, 0.02), wBasic(0xffd9a0, { toneMapped: false }), 0, 0.012, 0.02);
  g.add(new THREE.HemisphereLight(0x30406a, 0x0a0a10, 0.34));
  const moonL = new THREE.DirectionalLight(0xa8bcff, 0.85); moonL.position.set(-6, 4, -3.2); moonL.target.position.set(0, 0.6, -3.4); g.add(moonL); g.add(moonL.target);
  portal(g, 'nightmare', painting, { at: v3(0.3, 1.85, -4.5), r: 0.75 });
  portal(g, 'lucid', ck, { at: v3(1.55, 0.64, -3.9), r: 0.42 });
  return { look: v3(0.1, 1.05, -4), fog: [0x0a0d18, 7, 24], bg: 0x05060c };
}
