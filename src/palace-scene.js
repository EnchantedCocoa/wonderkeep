// Keep(palace) 홀 장면: 세 날개, 열두 자리, 소품 자세, 덮개 천, 연결 실, 월드 공용 그룹
import { FONT_DISPLAY } from './env.js';
import { NODES, QUESTION } from './content.js';
import { PER_WING, SPOT_COUNT, WINGS, imgOf, isGold, placedAt, spotIndex, state } from './store.js';
import { bearingPos, makeCanvas, rad, speckle } from './helpers.js';
import { scene, texFrom } from './renderer.js';
import { archPath, dotTexture, emojiCache, glowTexture, makeEmoji, makeGlow, makeLabel, questionTex } from './textures.js';

/* ------------------------------------------------------------------ geometry helpers */
export function archFrameShape(wi, hi, t) {
  const ri = wi / 2, ro = ri + t, yS = hi - ri, s = new THREE.Shape();
  s.moveTo(-ro, 0); s.lineTo(-ro, yS); s.absarc(0, yS, ro, Math.PI, 0, true); s.lineTo(ro, 0); s.lineTo(ri, 0);
  s.lineTo(ri, yS); s.absarc(0, yS, ri, 0, Math.PI, false); s.lineTo(-ri, 0); s.lineTo(-ro, 0); return s;
}
export const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

/* ================================================================== PALACE */
export const R = 6.8, WALL_H = 5.0, HOLE_R = 1.25, LOCUS_R = 5.25;
// twelve spots, four per wing, from the study (left) round to the garden court (right)
export const SPOT_B = Array.from({ length: SPOT_COUNT }, (_, i) => -137.5 + i * 25);
export const WING_COLOR = [0xf0b060, 0xa8bcff, 0x96d8a0];
const wingB = (w) => (SPOT_B[w * PER_WING] + SPOT_B[w * PER_WING + PER_WING - 1]) / 2;
export const palace = new THREE.Group(); scene.add(palace);
export const palacePick = [];
const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6c9ae, roughness: 0.88, metalness: 0 });

export function floorTexture() {
  const W = 2048, c = makeCanvas(W, W), g = c.getContext('2d'), cx = W / 2, cy = W / 2, s = W / 2 / R;
  const grd = g.createRadialGradient(cx, cy, HOLE_R * s, cx, cy, R * s);
  grd.addColorStop(0, '#d8c9aa'); grd.addColorStop(0.55, '#c3b190'); grd.addColorStop(1, '#8f7e62');
  g.fillStyle = grd; g.fillRect(0, 0, W, W);
  speckle(g, W, W, 70000, 'rgba(90,70,40,', 'rgba(255,250,235,', 0.07);
  const rings = [HOLE_R + 0.06, 1.95, 2.9, 3.75, 4.6, 5.45, 6.2, R];
  g.lineWidth = 3; g.strokeStyle = 'rgba(112,94,66,.42)';
  rings.forEach((r) => { g.beginPath(); g.arc(cx, cy, r * s, 0, Math.PI * 2); g.stroke(); });
  for (let k = 3; k < rings.length; k++) {
    const r0 = rings[k - 1], r1 = rings[k], n = Math.round((2 * Math.PI * ((r0 + r1) / 2)) / 1.15), off = (k % 2) * 0.5;
    for (let j = 0; j < n; j++) {
      const a = ((j + off) / n) * Math.PI * 2; g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0 * s, cy + Math.sin(a) * r0 * s); g.lineTo(cx + Math.cos(a) * r1 * s, cy + Math.sin(a) * r1 * s); g.stroke();
    }
  }
  // violet and gold inlay around the hole
  const b0 = HOLE_R + 0.08, b1 = 1.9, n = 56;
  for (let j = 0; j < n; j++) {
    const a0 = (j / n) * Math.PI * 2, a1 = ((j + 1) / n) * Math.PI * 2;
    g.beginPath(); g.arc(cx, cy, b1 * s, a0, a1); g.arc(cx, cy, b0 * s, a1, a0, true); g.closePath();
    g.fillStyle = j % 2 ? 'rgba(109,74,126,.62)' : 'rgba(205,160,80,.5)'; g.fill();
  }
  // a coloured band under each wing
  WINGS.forEach((w, k) => {
    const a0 = rad(SPOT_B[k * PER_WING] - 12 - 90), a1 = rad(SPOT_B[k * PER_WING + PER_WING - 1] + 12 - 90);
    g.beginPath(); g.arc(cx, cy, 6.6 * s, a0, a1); g.arc(cx, cy, 6.0 * s, a1, a0, true); g.closePath();
    g.fillStyle = ['rgba(200,130,50,.45)', 'rgba(110,130,210,.45)', 'rgba(90,160,100,.45)'][k]; g.fill();
  });
  // the question, carved into the floor ring (near arc and far arc)
  const text = QUESTION;
  g.font = `66px ${FONT_DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const rr = 2.43 * s;
  const carve = (startDeg, dir) => { // dir -1: near arc (tops toward centre); +1: far arc (tops away)
    const total = [...text].reduce((acc, ch) => acc + g.measureText(ch).width + 3, 0);
    let th = rad(startDeg) + (dir < 0 ? total / rr / 2 : -total / rr / 2);
    for (const ch of text) {
      const w = g.measureText(ch).width + 3, mid = th + (dir < 0 ? -w / rr / 2 : w / rr / 2);
      g.save(); g.translate(cx + Math.cos(mid) * rr, cy + Math.sin(mid) * rr); g.rotate(dir < 0 ? mid - Math.PI / 2 : mid + Math.PI / 2);
      g.fillStyle = 'rgba(255,248,230,.55)'; g.fillText(ch, 1.5, 1.5); g.fillStyle = 'rgba(92,72,48,.92)'; g.fillText(ch, 0, 0); g.restore();
      th += dir < 0 ? -w / rr : w / rr;
    }
  };
  carve(90, -1); carve(270, 1);
  return texFrom(c);
}
export function plasterTexture() {
  const c = makeCanvas(512, 512), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#a99a7f'); gr.addColorStop(1, '#c2b395');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 30 + Math.random() * 90, rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, Math.random() < 0.5 ? 'rgba(120,100,70,.06)' : 'rgba(255,250,235,.07)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  speckle(g, 512, 512, 9000, 'rgba(90,70,40,', 'rgba(255,250,235,', 0.06);
  return texFrom(c, [10, 1]);
}
export function skyTexture() {
  const W = 2048, H = 1024, c = makeCanvas(W, H), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#0d0e29'); gr.addColorStop(0.55, '#1c1c46'); gr.addColorStop(0.86, '#3a2b5d'); gr.addColorStop(1, '#5b4064');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) {
    const y = Math.pow(Math.random(), 0.8) * H * 0.93, x = Math.random() * W, r = Math.random() < 0.06 ? 1.8 + Math.random() * 1.6 : 0.5 + Math.random() * 1.1;
    g.fillStyle = `rgba(255,${235 + Math.random() * 20},${200 + Math.random() * 55},${0.35 + Math.random() * 0.6})`;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    if (r > 2.4) { g.strokeStyle = 'rgba(255,240,210,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x + 7, y); g.moveTo(x, y - 7); g.lineTo(x, y + 7); g.stroke(); }
  }
  return texFrom(c);
}
const NICHE = [['rgba(226,170,98,1)', 'rgba(140,86,52,1)', 'rgba(52,32,26,1)'], ['rgba(160,180,240,1)', 'rgba(70,86,150,1)', 'rgba(22,26,62,1)'], ['rgba(170,220,150,1)', 'rgba(70,120,80,1)', 'rgba(24,46,34,1)']];
export function nicheTexture(w) {
  const c = makeCanvas(256, 448), g = c.getContext('2d'), [lo, mid, hi] = NICHE[w];
  archPath(g, 0, 0, 256, 448); g.save(); g.clip();
  const gr = g.createLinearGradient(0, 448, 0, 0);
  gr.addColorStop(0, lo); gr.addColorStop(0.32, mid); gr.addColorStop(1, hi);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 448);
  if (w === 0) for (let y = 150; y < 420; y += 54) { g.fillStyle = 'rgba(40,24,16,.5)'; g.fillRect(14, y, 228, 6); for (let x = 22; x < 230; x += 9 + (x % 7)) { g.fillStyle = `hsla(${(x * 37) % 360},35%,${30 + (x % 20)}%,.75)`; g.fillRect(x, y - 38 - (x % 9), 7, 38 + (x % 9)); } }
  if (w === 1) { g.fillStyle = 'rgba(240,244,255,.85)'; g.beginPath(); g.arc(128, 120, 34, 0, Math.PI * 2); g.fill(); g.fillStyle = mid; g.beginPath(); g.arc(142, 112, 30, 0, Math.PI * 2); g.fill(); }
  if (w === 2) for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${60 + i * 3},${120 + (i % 5) * 12},70,.55)`; g.beginPath(); g.ellipse(20 + ((i * 53) % 220), 250 + ((i * 31) % 190), 18, 8, i, 0, Math.PI * 2); g.fill(); }
  const rg = g.createRadialGradient(128, 370, 10, 128, 370, 190); rg.addColorStop(0, 'rgba(255,230,180,.45)'); rg.addColorStop(1, 'rgba(255,230,180,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 256, 448); g.restore();
  return texFrom(c);
}
export function wellTexture() {
  const c = makeCanvas(64, 256), g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#4b3550'); gr.addColorStop(0.5, '#1d1328'); gr.addColorStop(1, '#07050c'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  return texFrom(c);
}

// floor, walls, dome
export const floor = new THREE.Mesh(new THREE.RingGeometry(HOLE_R, R, 160, 2), new THREE.MeshStandardMaterial({ roughness: 0.9 }));
floor.rotation.x = -Math.PI / 2; palace.add(floor);
export const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, WALL_H, 128, 1, true), new THREE.MeshStandardMaterial({ side: THREE.BackSide, roughness: 0.95 }));
wall.position.y = WALL_H / 2; palace.add(wall);
export const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 72, 24, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false }));
dome.position.y = WALL_H; palace.add(dome);
const cornice = new THREE.Mesh(new THREE.TorusGeometry(R - 0.08, 0.14, 8, 160), stoneMat); cornice.rotation.x = Math.PI / 2; cornice.position.y = WALL_H; palace.add(cornice);
const skirting = new THREE.Mesh(new THREE.TorusGeometry(R - 0.05, 0.09, 6, 160), stoneMat); skirting.rotation.x = Math.PI / 2; skirting.position.y = 0.06; palace.add(skirting);

// niches behind each spot, tinted by wing
export const nicheBacks = [];
SPOT_B.forEach((b) => {
  const grp = new THREE.Group(); grp.position.copy(bearingPos(b, R - 0.32)); grp.lookAt(0, 0, 0);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.9), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, fog: false }));
  back.position.set(0, 1.45, -0.12); grp.add(back); nicheBacks.push(back);
  const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(archFrameShape(1.5, 2.9, 0.22), { depth: 0.32, bevelEnabled: false, curveSegments: 28 }), stoneMat);
  frame.position.z = -0.17; grp.add(frame);
  palace.add(grp);
});
// columns between the wings
const colGeo = lathe([[0, 0], [0.33, 0], [0.33, 0.12], [0.28, 0.2], [0.22, 0.3], [0.2, 0.55], [0.18, 4.5], [0.24, 4.62], [0.31, 4.74], [0.34, 4.92], [0, 4.92]], 28);
[-150, -50, 50, 150].forEach((b) => { const col = new THREE.Mesh(colGeo, stoneMat); col.position.copy(bearingPos(b, R - 0.42)); palace.add(col); });
// each wing's name over its niches, and its own light
export const wingLabels = WINGS.map((w, k) => {
  const l = makeLabel(`${w.word} · ${w.name}`, 0.42, { family: FONT_DISPLAY, weight: 400, bg: 'rgba(20,20,44,.72)', stroke: '#' + WING_COLOR[k].toString(16) });
  l.position.copy(bearingPos(wingB(k), R - 0.9, 3.75)); palace.add(l);
  const lt = new THREE.PointLight(WING_COLOR[k], 1.1, 7.5, 2); lt.position.copy(bearingPos(wingB(k), 4.2, 3.2)); palace.add(lt);
  return l;
});

// the twelve spots: every one a different thing to leave an idea on, in or under
const M = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.8, metalness: 0 }, o || {}));
const wood = M(0x7a5230), darkWood = M(0x3a3048), brass = M(0xc9a04a, { roughness: 0.4, metalness: 0.6 }), marble = M(0xe9e7ef, { roughness: 0.5 });
const glass = M(0xdfefff, { transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false }), clay = M(0xb5653e), water = M(0x6fa8c8, { emissive: 0x1d3e58, roughness: 0.2 });
function m(g, geo, mat, x, y, z, rx, ry, rz) { const o = new THREE.Mesh(geo, mat); o.position.set(x || 0, y || 0, z || 0); o.rotation.set(rx || 0, ry || 0, rz || 0); g.add(o); return o; }
const Box = (a, b, c) => new THREE.BoxGeometry(a, b, c), Cyl = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n || 24);
const SPOT_BUILD = [
  (g) => { m(g, Box(0.5, 0.08, 0.5), wood, 0, 0.04); m(g, Cyl(0.07, 0.09, 1.0), wood, 0, 0.55); m(g, Box(0.62, 0.05, 0.46), wood, 0, 1.08, 0, -0.35); return 1.15; },
  (g) => { m(g, Cyl(0.3, 0.36, 0.06), wood, 0, 0.03); m(g, Cyl(0.04, 0.04, 0.95), brass, 0, 0.5); m(g, new THREE.TorusGeometry(0.34, 0.02, 8, 40), brass, 0, 1.3, 0, 0, 0, 0.4); m(g, Cyl(0.16, 0.05, 0.06), brass, 0, 0.98); return 1.0; },
  (g) => { m(g, Box(0.62, 0.3, 0.52), wood, 0, 0.15); [0x7a2e2e, 0x2e4a7a, 0x6a5a2a, 0x2e6a4a, 0x5a2e6a].forEach((c, k) => m(g, Box(0.6 - k * 0.04, 0.13, 0.44 - k * 0.02), M(c), 0, 0.365 + k * 0.135, 0, 0, (k % 2 ? 0.25 : -0.18) * (k / 2))); return 0.98; },
  (g) => { m(g, Cyl(0.42, 0.42, 0.05, 36), wood, 0, 0.8); m(g, Cyl(0.05, 0.07, 0.78), wood, 0, 0.4); m(g, Cyl(0.25, 0.3, 0.04), wood, 0, 0.02); [[-0.25, 0.1], [0.22, 0.18], [0.05, -0.27]].forEach(([x, z]) => { m(g, Cyl(0.03, 0.03, 0.18, 10), M(0xf3ead2), x, 0.92, z); const f = makeGlow(0xffc070, 0.22, 0.9); f.position.set(x, 1.05, z); g.add(f); }); return 0.83; },
  (g) => { m(g, Box(0.62, 1.2, 0.62), marble, 0, 0.6); m(g, Box(0.74, 0.06, 0.74), marble, 0, 1.23); m(g, Box(0.74, 0.08, 0.74), marble, 0, 0.04); return 1.26; },
  (g) => { m(g, Box(0.7, 0.6, 0.4), darkWood, 0, 0.3); const mi = m(g, new THREE.CircleGeometry(0.4, 40), M(0xcfd8ff, { metalness: 1, roughness: 0.08 }), 0, 1.3, -0.15); mi.scale.y = 1.4; const fr = m(g, new THREE.TorusGeometry(0.4, 0.03, 8, 48), brass, 0, 1.3, -0.15); fr.scale.y = 1.4; return 0.6; },
  (g) => { m(g, Box(0.6, 0.75, 0.6), darkWood, 0, 0.375); m(g, Box(0.56, 0.62, 0.56), glass, 0, 1.06); m(g, Box(0.6, 0.04, 0.6), brass, 0, 1.39); return 0.75; },
  (g) => { m(g, Box(1.05, 0.08, 0.42), darkWood, 0, 0.5); [[-0.45, -0.16], [0.45, -0.16], [-0.45, 0.16], [0.45, 0.16]].forEach(([x, z]) => m(g, Box(0.06, 0.46, 0.06), darkWood, x, 0.23, z)); return 0.54; },
  (g) => { m(g, lathe([[0, 0], [0.3, 0], [0.3, 0.06], [0.12, 0.15], [0.1, 0.7], [0.16, 0.78], [0, 0.78]], 24), stoneMat); const bowl = new THREE.MeshStandardMaterial({ color: 0xcfc3aa, roughness: 0.9, side: THREE.DoubleSide }); m(g, lathe([[0, 0.78], [0.42, 0.84], [0.5, 0.95], [0.46, 0.96], [0.38, 0.88], [0, 0.86]], 32), bowl); m(g, new THREE.CircleGeometry(0.4, 32), water, 0, 0.9, 0, -Math.PI / 2); return 0.92; },
  (g) => { m(g, lathe([[0, 0], [0.25, 0], [0.25, 0.08], [0.18, 0.14], [0.22, 0.3], [0.38, 0.6], [0.4, 0.8], [0.3, 1.0], [0.24, 1.06], [0.3, 1.12], [0, 1.12]], 28), clay); return 1.12; },
  (g) => { m(g, Cyl(0.32, 0.38, 0.6, 8), stoneMat, 0, 0.3); m(g, Cyl(0.44, 0.44, 0.05, 36), brass, 0, 0.63); m(g, Box(0.03, 0.22, 0.32), brass, 0, 0.74, 0, 0.55); return 0.66; },
  (g) => { m(g, Cyl(0.62, 0.66, 0.35, 36), stoneMat, 0, 0.175); m(g, new THREE.CircleGeometry(0.56, 36), water, 0, 0.33, 0, -Math.PI / 2); m(g, Cyl(0.08, 0.1, 0.6), stoneMat, 0, 0.6); m(g, Cyl(0.26, 0.08, 0.08, 24), stoneMat, 0, 0.92); return 0.96; },
];
const ringGeo = new THREE.RingGeometry(0.34, 0.44, 40);
const clothGeo = (() => { const g = lathe([[0, 0.78], [0.1, 0.76], [0.3, 0.62], [0.44, 0.34], [0.52, 0.06], [0.56, 0]], 28); const a = g.attributes.position; for (let k = 0; k < a.count; k++) { const y = a.getY(k), r = Math.hypot(a.getX(k), a.getZ(k)); if (r > 0.2) { const t = Math.atan2(a.getZ(k), a.getX(k)), w = 1 + 0.07 * Math.sin(t * 7) * (1 - y); a.setX(k, a.getX(k) * w); a.setZ(k, a.getZ(k) * w); } } g.computeVertexNormals(); return g; })();
const clothMat = new THREE.MeshStandardMaterial({ color: 0xe8dfcc, roughness: 1, transparent: true, side: THREE.DoubleSide });
export const spots = [];
for (let i = 0; i < SPOT_COUNT; i++) {
  const grp = new THREE.Group(); grp.position.copy(bearingPos(SPOT_B[i], LOCUS_R)); grp.lookAt(0, 0, 0); palace.add(grp);
  const top = SPOT_BUILD[i](grp), w = Math.floor(i / PER_WING);
  const ring = m(grp, ringGeo, new THREE.MeshBasicMaterial({ color: WING_COLOR[w], transparent: true, opacity: 0, toneMapped: false, depthWrite: false }), 0, top + 0.02, 0, -Math.PI / 2);
  const proxy = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.95, 12), new THREE.MeshBasicMaterial({ visible: false }));
  proxy.position.y = 1.47; proxy.userData.pick = { kind: 'spot', i }; grp.add(proxy); palacePick.push(proxy);
  const holder = new THREE.Group(); grp.add(holder);
  const cloth = new THREE.Mesh(clothGeo, clothMat.clone()); cloth.position.y = top; cloth.visible = false; grp.add(cloth);
  const L = { grp, top, ring, proxy, holder, cloth, wing: w, emoji: null, aura: null, label: null, sil: null, itemY: top + 0.5, hidden: false, hover: false, pop: 0, lift: 0 };
  proxy.userData.hover = (on) => { L.hover = on; };
  spots.push(L);
}
export function spotItemWorld(i) { return spots[i].grp.localToWorld(new THREE.Vector3(0, spots[i].itemY, 0)); }
function clearHolder(L) {
  if (L.sil) { L.grp.remove(L.sil); L.sil.material.dispose(); }
  L.holder.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map && !emojiCache.has(o.userData.emoji) && o !== L.aura) o.material.map.dispose(); o.material.dispose(); } });
  while (L.holder.children.length) L.holder.remove(L.holder.children[0]);
  L.emoji = L.aura = L.label = L.sil = null;
}
// pose: on the spot, inside a glass dome on it, or hanging from a bracket above it
export function renderSpot(i, pop) {
  const L = spots[i], p = placedAt(i); clearHolder(L);
  if (p) {
    const img = imgOf(p), t = L.top, y = t + (p.pose === 'hanging' ? 1.0 : p.pose === 'in' ? 0.3 : 0.5), sz = p.pose === 'in' ? 0.5 : 0.8;
    L.aura = makeGlow(isGold(p) ? 0xf2b84b : 0xb48fd0, sz * 1.8, 0.55); L.aura.position.y = y; L.holder.add(L.aura);
    L.emoji = makeEmoji(img, sz); L.emoji.userData.emoji = img; L.emoji.userData.size = sz; L.emoji.position.y = y; L.holder.add(L.emoji);
    if (p.pose === 'in') m(L.holder, new THREE.SphereGeometry(0.4, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), glass.clone(), 0, t);
    if (p.pose === 'hanging') { m(L.holder, Cyl(0.025, 0.025, 1.75, 8), brass.clone(), 0, t + 0.875, -0.45); m(L.holder, Cyl(0.02, 0.02, 0.45, 8), brass.clone(), 0, t + 1.72, -0.24, Math.PI / 2); m(L.holder, Cyl(0.006, 0.006, 0.34, 6), M(0x333333), 0, t + 1.55); }
    L.sil = makeEmoji(img, sz); L.sil.material = L.sil.material.clone(); L.sil.material.color.set(0x000000); L.sil.userData.emoji = img; L.sil.position.y = y + 0.85; L.sil.visible = false; L.grp.add(L.sil);
    L.label = makeLabel(NODES[p.world].title, 0.34); L.label.position.y = y + 0.72; L.holder.add(L.label);
    L.itemY = y; if (pop) L.pop = 1;
  } else L.itemY = L.top + 0.5;
  setSpotHidden(i, L.hidden);
}
export function setSpotHidden(i, hidden) {
  const L = spots[i], has = !!placedAt(i); L.hidden = hidden; L.holder.visible = !hidden;
  L.cloth.visible = hidden && has; L.cloth.position.y = L.top; L.cloth.material.opacity = 1; L.lift = 0;
  if (L.sil) L.sil.visible = false;
}
export function showSilhouette(i) { const L = spots[i]; if (L.sil) { L.sil.visible = true; L.sil.position.y = L.top + 1.1; L.sil.scale.set(0.5, 0.5, 1); } }
export function liftCloth(i) { const L = spots[i]; L.lift = 0.001; L.holder.visible = true; if (L.sil) L.sil.visible = false; }
export function renderAllSpots() { for (let i = 0; i < SPOT_COUNT; i++) renderSpot(i); renderLinks(); }

// threads of light between linked ideas, with the verb at the middle
export const linkGroup = new THREE.Group(); palace.add(linkGroup);
export function renderLinks() {
  linkGroup.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
  while (linkGroup.children.length) linkGroup.remove(linkGroup.children[0]);
  for (const p of state.placed) for (const l of p.links) {
    const q = state.placed.find((x) => x.world === l.to); if (!q) continue;
    const a = spotItemWorld(spotIndex(p.wing, p.spot)), b = spotItemWorld(spotIndex(q.wing, q.spot)), mid = a.clone().lerp(b, 0.5).multiplyScalar(0.7).setY(Math.max(a.y, b.y) + 1.1);
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    linkGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.018, 6, false), new THREE.MeshBasicMaterial({ color: 0xf2c86b, transparent: true, opacity: 0.75, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false })));
    const lab = makeLabel(l.verb, 0.26, { weight: 400, bg: 'rgba(40,30,20,.75)' }); lab.position.copy(curve.getPoint(0.5)).add(new THREE.Vector3(0, 0.12, 0)); linkGroup.add(lab);
  }
}

// the rabbit hole
const holeGroup = new THREE.Group(); palace.add(holeGroup);
export const rim = new THREE.Mesh(new THREE.TorusGeometry(HOLE_R, 0.075, 16, 140), new THREE.MeshStandardMaterial({ color: 0xd9a441, emissive: 0x9a6514, emissiveIntensity: 0.7, roughness: 0.35, metalness: 0.6 }));
rim.rotation.x = Math.PI / 2; rim.position.y = 0.03; holeGroup.add(rim);
export const well = new THREE.Mesh(new THREE.CylinderGeometry(HOLE_R, HOLE_R * 0.82, 1.3, 64, 1, true), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false }));
well.position.y = -0.65; holeGroup.add(well);
export const vortexMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uBoost: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: [
    'uniform float uTime; uniform float uBoost; varying vec2 vUv;',
    'void main(){',
    '  vec2 p = vUv*2.0-1.0; float r = length(p); float a = atan(p.y, p.x);',
    '  float s1 = sin(a*5.0 + r*14.0 - uTime*(1.2+uBoost*1.8));',
    '  float s2 = sin(a*3.0 - r*9.0 + uTime*0.8);',
    '  float s = clamp(0.5 + 0.38*s1 + 0.14*s2, 0.0, 1.0);',
    '  vec3 deep = vec3(0.05,0.03,0.11); vec3 violet = vec3(0.52,0.34,0.66); vec3 gold = vec3(1.0,0.79,0.38);',
    '  vec3 col = mix(deep, violet, s*(1.0-r*0.6));',
    '  col += gold * pow(max(0.0, 1.0-r*1.5), 2.0) * (0.6+0.5*uBoost);',
    '  col += gold * smoothstep(0.8,1.0,r) * 0.22 * (0.5+0.5*sin(a*24.0+uTime*2.0));',
    '  float alpha = 1.0 - smoothstep(0.97,1.0,r);',
    '  gl_FragColor = vec4(col, alpha);',
    '}',
  ].join('\n'),
  transparent: true, depthWrite: false,
});
const vortex = new THREE.Mesh(new THREE.CircleGeometry(HOLE_R * 0.99, 80), vortexMat);
vortex.rotation.x = -Math.PI / 2; vortex.position.y = -0.12; holeGroup.add(vortex);
export const holeGlow = makeGlow(0x9b6fd4, 3.4, 0.2); holeGlow.position.y = 0.3; holeGroup.add(holeGlow);
const holePick = new THREE.Mesh(new THREE.CylinderGeometry(HOLE_R + 0.25, HOLE_R + 0.25, 1.2, 24), new THREE.MeshBasicMaterial({ visible: false }));
holePick.position.y = 0.4; holePick.userData.pick = { kind: 'hole' }; holeGroup.add(holePick); palacePick.push(holePick);
export let holeHover = false; holePick.userData.hover = (on) => { holeHover = on; };
// rising motes
export const PN = 110, pPos = new Float32Array(PN * 3), pSpd = new Float32Array(PN);
for (let i = 0; i < PN; i++) {
  const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * HOLE_R * 0.9;
  pPos[i * 3] = Math.cos(a) * r; pPos[i * 3 + 1] = -0.1 + Math.random() * 2.4; pPos[i * 3 + 2] = Math.sin(a) * r; pSpd[i] = 0.18 + Math.random() * 0.4;
}
export const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
const holeMotes = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.06, map: dotTexture, color: 0xf2b84b, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
holeGroup.add(holeMotes);

// the lantern route (dots on the floor, from the study round to the garden court)
const ROUTE_R = 4.3, ROUTE_N = 64;
const routeDots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.06, 12), new THREE.MeshBasicMaterial({ color: 0xf2b84b, transparent: true, opacity: 0.7, toneMapped: false }), ROUTE_N);
{
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), sc = new THREE.Vector3(1, 1, 1), b0 = SPOT_B[0], b1 = SPOT_B[SPOT_COUNT - 1];
  for (let k = 0; k < ROUTE_N; k++) { m4.compose(bearingPos(b0 + ((b1 - b0) * k) / (ROUTE_N - 1), ROUTE_R, 0.014), q, sc); routeDots.setMatrixAt(k, m4); }
}
palace.add(routeDots);

// palace light
palace.add(new THREE.HemisphereLight(0x5d62a6, 0x6e5440, 0.55));
palace.add(new THREE.AmbientLight(0xffffff, 0.08));
const holeLight = new THREE.PointLight(0xa478e6, 2.4, 7.5, 2); holeLight.position.set(0, 0.5, 0); palace.add(holeLight);
const warmA = new THREE.PointLight(0xffc77a, 1.0, 15, 2); warmA.position.set(0, 4.3, -2.6); palace.add(warmA);
const warmB = new THREE.PointLight(0xffc77a, 0.7, 12, 2); warmB.position.set(0, 3.4, 3.8); palace.add(warmB);
// the intro dims the hall to near dark; 1 is full light
const hallLights = palace.children.filter((o) => o.isLight).map((l) => [l, l.intensity]);
export function setHallLight(k) { hallLights.forEach(([l, base]) => { l.intensity = base * k; }); wingLabels.forEach((w) => { w.visible = k >= 1; }); }

/* ================================================================== WORLDS: every idea is a place you stand in */
export const world = new THREE.Group(); world.visible = false; scene.add(world);
export const worldPick = [];
export let W = null, vrPanel = null;
export const WORLD_EYE = new THREE.Vector3(0, 1.6, 0);
export const palaceUpdates = []; // per-frame updates for things in the hall, such as the intro's lantern
export const SHARED_TEX = new Set([glowTexture, dotTexture, questionTex]);

// paints the hall's canvas textures once the fonts are in
export function paintPalace() {
  floor.material.map = floorTexture(); floor.material.needsUpdate = true;
  wall.material.map = plasterTexture(); wall.material.needsUpdate = true;
  dome.material.map = skyTexture(); dome.material.needsUpdate = true;
  well.material.map = wellTexture(); well.material.needsUpdate = true;
  const tex = WINGS.map((_, k) => nicheTexture(k));
  nicheBacks.forEach((b, i) => { b.material.map = tex[Math.floor(i / PER_WING)]; b.material.needsUpdate = true; });
  for (let i = 0; i < SPOT_COUNT; i++) renderSpot(i);
  renderLinks();
}

// 다른 모듈에서 값을 바꿀 때 쓰는 setter
export function setW(v) { return (W = v); }
export function setVrPanel(v) { return (vrPanel = v); }
