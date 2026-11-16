// 월드 씬 빌더 WORLDS와 다른 월드로 이어지는 포털
import { FONT_DISPLAY } from './env.js';
import { NODES, threadTo, threadsOf } from './content.js';
import { clamp } from './helpers.js';
import { dotTexture, glowTexture, makeGlow, makeLabel } from './textures.js';
import { W, WORLD_EYE, archFrameShape, worldPick } from './palace-scene.js';
import { archShape, canvasTex, cloudSea, cloudTex, fakeShadow, flat, framed, motes, puffs, put, rnd, room, skyDome, softBlob, v3, wBasic, wGroup, wMat } from './world-kit.js';
import { clockFaceTex, curtainTex, damaskTex, digitalTex, dirtTex, dryGrassTex, forestFloorTex, gardenTex, hypnogramTex, larariumTex, meltPaintingTex, monitorScreen, mosaicTex, nightWindowTex, nightmarePaintingTex, oilTex, panelTex, pavingTex, planksTex, plyTex, pompeianTex, sandTex, shavingsTex, tilesTex, wallpaperTex, waterTex } from './world-textures.js';
import { amphora, bedWithSleeper, bigEye, dartEye, greekTemple, island, meltingClock, seahorse } from './world-objects.js';

/* ------------------------------------------------------------------ portals: objects in the world that lead deeper */
function portal(g, id, obj, o) {
  const th = threadTo(W.id, id); if (!th) return null; // only threads in the content file glow
  const at = o.at, r = o.r || 0.9;
  const pick = put(g, new THREE.SphereGeometry(r, 10, 8), wBasic(0x000000, { visible: false }), at.x, at.y, at.z);
  const glow = makeGlow(0xffd27a, r * 2.6, 0.2); glow.position.copy(at); g.add(glow);
  const n = 7, pos = new Float32Array(n * 3), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const sp = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.11, map: dotTexture, color: 0xffe0a0, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  sp.position.copy(at); g.add(sp);
  const lh = clamp(at.distanceTo(WORLD_EYE) * 0.055, 0.22, 1.0);
  const label = makeLabel(NODES[id].title, lh); label.position.copy(at).add(v3(0, o.labelY != null ? o.labelY : r + lh * 0.8, 0)); label.visible = false; label.material.depthTest = false; label.renderOrder = 20; g.add(label);
  const P = { id, obj, pick, glow, sp, label, r, hover: false, s: 1, phase: rnd(0, 6), base: obj.scale.clone() };
  pick.userData.pick = { kind: 'portal', id, type: th.type, tease: th.tease };
  pick.userData.hover = (on) => { P.hover = on; };
  worldPick.push(pick); W.portals.push(P); return P;
}
// threads whose scene has no object of their own get a floating wisp near the eye
export function wisps(g) {
  const fwd = Math.atan2(W.look.x - WORLD_EYE.x, -(W.look.z - WORLD_EYE.z)), ang = [38, -38, 62, -62, 20];
  threadsOf(W.id).filter((t) => !W.portals.some((P) => P.id === t.to)).forEach((t, k) => {
    const a = fwd + (ang[k % ang.length] * Math.PI) / 180, at = v3(Math.sin(a) * 2.3, 1.75 + (k % 2) * 0.35, -Math.cos(a) * 2.3);
    const w = wGroup(g, at.x, at.y, at.z);
    put(w, new THREE.IcosahedronGeometry(0.13, 1), wBasic(0xffe6b0, { toneMapped: false }), 0, 0, 0);
    const halo = makeGlow(0xffc070, 0.7, 0.8); w.add(halo);
    W.updates.push((tt) => { w.position.y = at.y + Math.sin(tt * 1.4 + k) * 0.06; halo.material.opacity = 0.6 + 0.25 * Math.sin(tt * 3 + k); });
    portal(g, t.to, w, { at, r: 0.42 });
  });
}
export function portalUpdate(t, dt) {
  W.portals.forEach((P) => {
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.2 + P.phase);
    P.glow.material.opacity = P.hover ? 0.65 : 0.22 + 0.18 * pulse;
    P.s += ((P.hover ? 1.06 : 1) - P.s) * Math.min(1, dt * 8); P.obj.scale.copy(P.base).multiplyScalar(P.s);
    P.label.visible = P.hover || W.hint;
    const pa = P.sp.geometry.attributes.position;
    for (let i = 0; i < 7; i++) { const a = t * 0.9 + (i / 7) * Math.PI * 2 + P.phase; pa.setXYZ(i, Math.cos(a) * P.r * 0.95, Math.sin(t * 1.6 + i * 1.3) * P.r * 0.45, Math.sin(a) * P.r * 0.95); }
    pa.needsUpdate = true;
  });
}

/* ================================================================== the ten worlds */
export const WORLDS = {};

WORLDS.root = (g) => {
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
};

WORLDS.rem = (g) => {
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
};

WORLDS.paralysis = (g) => {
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
  portal(g, 'nightmare', painting, { at: v3(0.3, 1.85, -4.5), r: 0.75, labelY: -0.72 });
  portal(g, 'lucid', ck, { at: v3(1.55, 0.64, -3.9), r: 0.42 });
  return { look: v3(0.1, 1.05, -4), fog: [0x0a0d18, 7, 24], bg: 0x05060c };
};

WORLDS.nightmare = (g) => {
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
};

WORLDS.surreal = (g) => {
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
};

WORLDS.replay = (g) => {
  skyDome(g, [[0, '#0d1018'], [0.5, '#0f1218'], [1, '#08090c']], { glows: [[0.75, 0.02, 240, 'rgba(220,235,255,.25)']] });
  const B = -1.8;
  flat(put(g, new THREE.PlaneGeometry(80, 80), wMat(0xffffff, { map: shavingsTex(), roughness: 1 }), 0, B, 0));
  // the viewing ledge you stand on, with a rail
  const ledgeM = wMat(0x5a5f68, { roughness: 0.7 }), railM = wMat(0x9aa2ac, { metalness: 0.4, roughness: 0.4 });
  put(g, new THREE.BoxGeometry(3.2, 0.2, 3.0), ledgeM, 0, -0.1, 0.6);
  put(g, new THREE.BoxGeometry(0.4, 1.7, 0.4), ledgeM, 0, B + 0.85, 1.6);
  put(g, new THREE.BoxGeometry(3.2, 0.05, 0.05), railM, 0, 1.0, -0.88);
  [-1.5, -0.5, 0.5, 1.5].forEach((x) => put(g, new THREE.BoxGeometry(0.05, 1.0, 0.05), railM, x, 0.5, -0.88));
  const MAP = ['#########', '#.....#.#', '#.###.#.#', '#.#...#.#', '#.#.###.#', '#...#...#', '###.#.#.#', '#.....#.#', '####.####'];
  const S = 1.3, WH = 1.1, cellPos = (r, c) => v3((c - 4) * S, B, (r - 9.4) * S);
  const walls = []; MAP.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '#') walls.push(cellPos(r, c)); }));
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(S, WH, S), wMat(0xffffff, { map: plyTex(), roughness: 0.8 }), walls.length), m4 = new THREE.Matrix4();
  walls.forEach((p, k) => { m4.makeTranslation(p.x, B + WH / 2, p.z); im.setMatrixAt(k, m4); }); g.add(im);
  const open = (r, c) => !!MAP[r] && MAP[r][c] === '.';
  const key = (r, c) => r * 20 + c, prev = new Map([[key(8, 4), null]]), q = [[8, 4]];
  while (q.length) { const [r, c] = q.shift(); if (r === 1 && c === 7) break; for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nr = r + dr, nc = c + dc; if (open(nr, nc) && !prev.has(key(nr, nc))) { prev.set(key(nr, nc), [r, c]); q.push([nr, nc]); } } }
  const route = []; let cur = [1, 7]; while (cur) { route.unshift(cellPos(cur[0], cur[1])); cur = prev.get(key(cur[0], cur[1])); }
  // place cells: floor spots that light up as the replaying light passes, then fade
  const cells = [];
  MAP.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') return; const p = cellPos(r, c); const m = flat(put(g, new THREE.CircleGeometry(0.42, 24), wBasic(0x7fe0ff, { transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false }), p.x, B + 0.015, p.z)); cells.push({ m, p, lv: 0 }); }));
  const orb = makeGlow(0xbff0ff, 0.8, 1); g.add(orb);
  const ol = new THREE.PointLight(0x8fe8ff, 1.4, 5, 2); g.add(ol);
  const L = route.length - 1;
  W.updates.push((t, dt) => {
    const u = (t * 1.5) % (2 * L), s = u < L ? u : 2 * L - u, i = Math.min(L - 1, Math.floor(s)), f = s - i;
    const p = route[i].clone().lerp(route[i + 1], f); orb.position.set(p.x, B + 0.6, p.z); ol.position.set(p.x, B + 0.9, p.z);
    cells.forEach((cl) => { if (Math.hypot(cl.p.x - p.x, cl.p.z - p.z) < 0.7) cl.lv = 1; cl.lv = Math.max(0, cl.lv - dt * 0.4); cl.m.material.opacity = 0.06 + cl.lv * 0.45; });
  });
  const goal = cellPos(1, 7), cheese = wGroup(g, goal.x, B, goal.z);
  put(cheese, new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.6, 0), new THREE.Vector2(0, 0.35)]), { depth: 0.4, bevelEnabled: false }), wMat(0xf3c54a, { roughness: 0.6 }), -0.25, 0, -0.2);
  [[-0.1, 0.1], [0.08, 0.06], [-0.18, 0.22]].forEach(([x, y]) => put(cheese, new THREE.CircleGeometry(0.035, 10), wMat(0xc89a2a), x, y, 0.205));
  // an archway at the far end of the maze
  const ap = cellPos(1, 1), arch = wGroup(g, ap.x, B, ap.z); arch.lookAt(v3(0, B, 0));
  put(arch, new THREE.ExtrudeGeometry(archFrameShape(1.0, 2.0, 0.2), { depth: 0.25, bevelEnabled: false, curveSegments: 20 }), wMat(0xf2ede4, { roughness: 0.5 }), 0, 0, -0.12);
  put(arch, archShape(1.0, 2.0), wBasic(0xfff1c8, { toneMapped: false, transparent: true, opacity: 0.85 }), 0, 0, 0);
  const ag = makeGlow(0xffe2a8, 2.6, 0.45); ag.position.set(0, 1.1, 0.2); arch.add(ag);
  // something huge, watching over the far wall
  const eyeTex = canvasTex(128, 128, (c) => { softBlob(c, 64, 64, 62, 'rgba(255,220,90,.5)'); c.fillStyle = '#e8c23a'; c.beginPath(); c.ellipse(64, 64, 44, 36, 0, 0, 7); c.fill(); c.fillStyle = '#0a0806'; c.beginPath(); c.ellipse(64, 64, 6, 32, 0, 0, 7); c.fill(); });
  const cat = wGroup(g, 3.2, 2.6, -17.5);
  const catEyes = [-0.85, 0.85].map((x) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: eyeTex, transparent: true, depthWrite: false, fog: false, toneMapped: false })); sp.position.x = x; sp.scale.set(1.2, 1.0, 1); cat.add(sp); return sp; });
  W.updates.push((t) => { const b = Math.sin(t * 0.45) > 0.96 ? 0.08 : 1.0; catEyes.forEach((sp) => (sp.scale.y += (b - sp.scale.y) * 0.3)); cat.position.x = 3.2 + Math.sin(t * 0.2) * 0.6; });
  g.add(new THREE.HemisphereLight(0x8b9cc4, 0x2a2420, 0.5));
  const top = new THREE.SpotLight(0xdde8ff, 1.2, 40, 0.75, 0.8, 1); top.position.set(0, 14, -6); top.target.position.set(0, B, -6); g.add(top); g.add(top.target);
  portal(g, 'loci', arch, { at: v3(ap.x, B + 1.2, ap.z), r: 1.1 });
  portal(g, 'threat', cat, { at: v3(3.2, 2.6, -17.5), r: 1.9 });
  return { look: v3(0, -1.2, -6.5), fog: [0x08090c, 12, 36], bg: 0x08090c };
};

WORLDS.loci = (g) => {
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
};

WORLDS.threat = (g) => {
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
};

WORLDS.lucid = (g) => {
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
};

WORLDS.temples = (g) => {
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
};
