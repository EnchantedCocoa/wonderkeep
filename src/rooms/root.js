import { dotTexture, makeGlow } from '../textures.js';
import { W, WORLD_EYE } from '../palace-scene.js';
import { cloudSea, cloudTex, motes, put, rnd, skyDome, v3, wGroup, wMat } from '../world-kit.js';
import { bigEye, dartEye, greekTemple, island } from '../world-objects.js';
import { portal } from '../worlds.js';

export function build(g) {
  skyDome(g, [[0, '#0b0b2a'], [0.3, '#1d1b4e'], [0.46, '#5a3f7e'], [0.5, '#c98a9a'], [0.53, '#4a3866'], [1, '#141030']], { stars: 900, glows: [[0.7, 0.2, 110, 'rgba(255,236,200,.35)'], [0.75, 0.5, 260, 'rgba(255,170,150,.18)']], disc: [0.7, 0.2, 24, '#fff3d6'] });
  g.add(new THREE.HemisphereLight(0x9c96ff, 0x2a2048, 0.85));
  const moon = new THREE.DirectionalLight(0xeadfff, 0.9); moon.position.set(3, 7, -8); g.add(moon);
  const ct = cloudTex();
  cloudSea(g, ct, 80, -8, -3, 3, 50, 0xc9b8ea, 0.8);
  cloudSea(g, ct, 30, -2, 3, 26, 55, 0xb5a2d8, 0.5);
  island(g, 0, 0, 0, 2.4, 0x6f8f62);
  const spots = { rem: v3(-4.0, 0.5, -5.6), replay: v3(-1.2, 0.2, -7.0), threat: v3(2.0, 0.9, -7.8), temples: v3(4.2, 0.3, -6.0) };
  const pathMat = new THREE.PointsMaterial({ size: 0.09, map: dotTexture, color: 0xffd27a, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
  Object.values(spots).forEach((p) => {
    island(g, p.x, p.y, p.z, 1.35, 0x7a9a68);
    const dir = p.clone().setY(0).normalize(), start = dir.clone().multiplyScalar(2.1).setY(0.06), end = p.clone().sub(dir.clone().multiplyScalar(1.15)).setY(p.y + 0.06);
    const mid = start.clone().lerp(end, 0.5).add(v3(0, 0.9, 0));
    g.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(new THREE.QuadraticBezierCurve3(start, mid, end).getPoints(26)), pathMat));
  });
  W.updates.push((t) => { pathMat.opacity = 0.6 + 0.3 * Math.sin(t * 2); });
  // an eye darting under its lid
  const eye = bigEye(0.6); eye.position.copy(spots.rem).add(v3(0, 0.62, 0)); eye.lookAt(WORLD_EYE); g.add(eye);
  W.updates.push((t) => dartEye(eye, t));
  portal(g, 'rem', eye, { at: eye.position.clone(), r: 0.85 });
  // a tiny hedge maze with a light running a lap
  const mz = wGroup(g, spots.replay.x, spots.replay.y, spots.replay.z); const hedge = wMat(0x355f33), S = 0.3;
  const MAP = ['#######', '#.....#', '#.###.#', '#.#.#.#', '#.###.#', '#.....#', '#######'];
  MAP.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '#') put(mz, new THREE.BoxGeometry(S, 0.22, S), hedge, (c - 3) * S, 0.11, (r - 3) * S); }));
  const ringCells = []; for (let c = 1; c <= 5; c++) ringCells.push([1, c]); for (let r = 2; r <= 5; r++) ringCells.push([r, 5]); for (let c = 4; c >= 1; c--) ringCells.push([5, c]); for (let r = 4; r >= 2; r--) ringCells.push([r, 1]);
  const runner = makeGlow(0x9fe8ff, 0.45, 0.95); mz.add(runner);
  put(mz, new THREE.ConeGeometry(0.1, 0.06, 3), wMat(0xf3c54a), 0, 0.05, 0);
  W.updates.push((t) => { const u = (t * 3) % ringCells.length, i = Math.floor(u), f = u - i, a = ringCells[i], b = ringCells[(i + 1) % ringCells.length]; runner.position.set(((a[1] + (b[1] - a[1]) * f) - 3) * S, 0.2, ((a[0] + (b[0] - a[0]) * f) - 3) * S); });
  portal(g, 'replay', mz, { at: spots.replay.clone().add(v3(0, 0.3, 0)), r: 1.15 });
  // a dark tree with something watching
  const tr = wGroup(g, spots.threat.x, spots.threat.y, spots.threat.z), dark = wMat(0x161a26, { flatShading: true });
  put(tr, new THREE.CylinderGeometry(0.08, 0.14, 1.4, 6), dark, 0, 0.7, 0);
  [[0.9, 1.0, 1.1], [0.7, 0.9, 1.6], [0.5, 0.8, 2.05]].forEach(([r, h, y]) => put(tr, new THREE.ConeGeometry(r, h, 7), dark, 0, y, 0));
  const te = [-0.09, 0.09].map((x) => { const e = makeGlow(0xffb030, 0.16, 1); e.position.set(x, 1.45, 0.62); tr.add(e); return e; });
  W.updates.push((t) => { const o = Math.sin(t * 0.7) > 0.93 ? 0.05 : 1; te.forEach((e) => (e.material.opacity = o)); });
  portal(g, 'threat', tr, { at: spots.threat.clone().add(v3(0, 1.1, 0)), r: 1.05 });
  // a temple where people slept on purpose
  const tp = greekTemple(0.34); tp.position.copy(spots.temples); tp.lookAt(v3(0, spots.temples.y, 0)); g.add(tp);
  portal(g, 'temples', tp, { at: spots.temples.clone().add(v3(0, 0.6, 0)), r: 1.0 });
  for (let i = 0; i < 7; i++) { const a = rnd(0, Math.PI * 2), d = rnd(16, 32); island(g, Math.cos(a) * d, rnd(-2, 5), Math.sin(a) * d, rnd(0.8, 2), 0x6a8a60); }
  motes(g, 120, 0xffd9a0, [-9, 9, -1, 6, -14, 4], 0.25, 0.06, 0.7);
  return { look: v3(0, 1.4, -6), fog: [0x2a2350, 30, 95], bg: 0x141030 };
}
