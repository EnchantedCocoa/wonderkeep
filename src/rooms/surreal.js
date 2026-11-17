import { dotTexture, makeGlow } from '../textures.js';
import { W } from '../palace-scene.js';
import { fakeShadow, flat, put, rnd, skyDome, v3, wGroup, wMat } from '../world-kit.js';
import { clockFaceTex, sandTex } from '../world-textures.js';
import { meltingClock } from '../world-objects.js';
import { portal } from '../worlds.js';

export function build(g) {
  skyDome(g, [[0, '#4f78b0'], [0.3, '#93b6d4'], [0.45, '#efd7a6'], [0.5, '#f4bf78'], [0.52, '#a8784a'], [1, '#5a4028']], { glows: [[0.64, 0.47, 170, 'rgba(255,220,150,.6)']], disc: [0.64, 0.475, 14, '#fff2c8'], wisps: [[0.38, 'rgba(255,255,255,.35)', 10]] });
  flat(put(g, new THREE.PlaneGeometry(240, 240), wMat(0xffffff, { map: sandTex(), roughness: 1 })));
  flat(put(g, new THREE.PlaneGeometry(300, 40), wMat(0x4f7fa0, { roughness: 0.3 }), 0, 0.03, -80));
  const cliffM = wMat(0xb07a4a, { flatShading: true, roughness: 1 });
  for (let i = 0; i < 10; i++) { const c = put(g, new THREE.DodecahedronGeometry(rnd(4, 9), 0), cliffM, rnd(-70, -22), rnd(1, 4), rnd(-70, -38)); c.scale.set(rnd(1, 2), rnd(0.8, 1.6), rnd(0.8, 1.4)); c.rotation.y = rnd(0, 3); }
  const blockM = wMat(0x6a4a30, { roughness: 0.9 }), face = clockFaceTex(6, 52, { numerals: true });
  put(g, new THREE.BoxGeometry(1.6, 0.6, 1.0), blockM, -1.6, 0.3, -4.4);
  const mc1 = meltingClock(0.36, 'edge', face); mc1.position.set(-0.8, 0.61, -4.3); g.add(mc1);
  put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(-2.2, 0.6, -4.6), v3(-2.3, 1.4, -4.7), v3(-2.1, 1.9, -4.6), v3(-1.5, 2.05, -4.5)]), 30, 0.05, 6), wMat(0x3a2a1a));
  const hang = wGroup(g, -1.62, 2.06, -4.5); hang.rotation.y = Math.PI / 2; hang.add(meltingClock(0.3, 'hang', face));
  fakeShadow(g, -2.6, -3.9, 3.2, 1.0, 0.5, 0.28);
  const apple = wGroup(g, 0.7, 3.2, -10.5);
  put(apple, new THREE.SphereGeometry(0.5, 24, 18), wMat(0x86b23a, { roughness: 0.45 })).scale.set(1, 0.92, 1);
  put(apple, new THREE.CylinderGeometry(0.02, 0.03, 0.22, 6), wMat(0x4a3220), 0, 0.52, 0);
  put(apple, new THREE.SphereGeometry(0.1, 10, 6), wMat(0x3e7a2a), 0.1, 0.56, 0).scale.set(1.4, 0.3, 0.7);
  W.updates.push((t) => { apple.position.y = 3.2 + Math.sin(t * 0.8) * 0.12; apple.rotation.y = t * 0.2; });
  // a labyrinth in the sand with a light that keeps running it
  const lab = wGroup(g, -1.0, 0, -8.6), stoneM = wMat(0xd8c6a0, { roughness: 0.95 });
  for (let k = 1; k <= 5; k++) { const t = put(lab, new THREE.TorusGeometry(0.32 * k + 0.2, 0.07, 6, 48, Math.PI * 2 - 0.5), stoneM, 0, 0.07, 0); t.rotation.x = -Math.PI / 2; t.rotation.z = (k % 2 ? 0 : Math.PI) + 0.3 * k; t.scale.z = 1.6; }
  const orb = makeGlow(0x9fe8ff, 0.5, 1); lab.add(orb);
  const trailN = 14, trailPos = new Float32Array(trailN * 3), trailGeo = new THREE.BufferGeometry(); trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  lab.add(new THREE.Points(trailGeo, new THREE.PointsMaterial({ size: 0.12, map: dotTexture, color: 0x9fe8ff, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })));
  W.updates.push((t) => {
    for (let i = 0; i < trailN; i++) { const tt = t - i * 0.06, r = 0.52 + 1.28 * (0.5 + 0.5 * Math.sin(tt * 0.35)), a = tt * 1.6; trailPos[i * 3] = Math.cos(a) * r; trailPos[i * 3 + 1] = 0.18; trailPos[i * 3 + 2] = Math.sin(a) * r; }
    trailGeo.attributes.position.needsUpdate = true; orb.position.set(trailPos[0], 0.2, trailPos[2]);
  });
  // a lightbulb on impossibly long legs
  const bl = wGroup(g, 3.6, 0, -8.6), legM = wMat(0x2a2018, { roughness: 0.8 }), top = v3(0, 4.0, 0);
  [[0.9, 0.5], [-0.8, 0.6], [0.6, -0.8], [-0.7, -0.6]].forEach(([x, z]) => { const foot = v3(x, 0, z), mid = foot.clone().lerp(top, 0.5).add(v3(x * 0.15, 0, z * 0.15)); put(bl, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([foot, mid, top]), 20, 0.035, 6), legM); put(bl, new THREE.SphereGeometry(0.07, 8, 6), legM, x, 0.05, z); });
  put(bl, new THREE.CylinderGeometry(0.16, 0.18, 0.28, 16), wMat(0xa89a80, { metalness: 0.5, roughness: 0.35 }), 0, 4.12, 0);
  const bulb = put(bl, new THREE.SphereGeometry(0.42, 24, 18), wMat(0xfff4d8, { emissive: 0xffd27a, emissiveIntensity: 0.9, roughness: 0.1 }), 0, 4.62, 0);
  const bg2 = makeGlow(0xffe0a0, 2.4, 0.45); bg2.position.set(0, 4.62, 0); bl.add(bg2);
  W.updates.push((t) => { bulb.material.emissiveIntensity = 0.8 + 0.25 * Math.sin(t * 2.4); });
  fakeShadow(g, 2.2, -7.6, 3.4, 1.4, 0.5, 0.2);
  g.add(new THREE.HemisphereLight(0xc4daf2, 0xb08a5a, 0.75));
  const sun = new THREE.DirectionalLight(0xffe2b0, 1.35); sun.position.set(9, 5, -11); g.add(sun);
  portal(g, 'replay', lab, { at: v3(-1.0, 0.3, -8.6), r: 1.4 });
  portal(g, 'lucid', bl, { at: v3(3.6, 4.5, -8.6), r: 0.9 });
  return { look: v3(0, 1.6, -8), fog: [0xf2c68a, 40, 120], bg: 0xf2c68a };
}
