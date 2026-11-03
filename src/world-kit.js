// 월드 씬을 조립하는 공용 도구 함수
import { clamp, makeCanvas, speckle } from './helpers.js';
import { texFrom } from './renderer.js';
import { dotTexture, labelTexture } from './textures.js';
import { W } from './palace-scene.js';

/* ------------------------------------------------------------------ world helpers */
export function seeded(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export let RNG = Math.random;
export const rnd = (a, b) => a + RNG() * (b - a);
export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const wMat = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.85, metalness: 0 }, o || {}));
export const wBasic = (color, o) => new THREE.MeshBasicMaterial(Object.assign({ color }, o || {}));
export function put(parent, geo, m, x, y, z) { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); parent.add(o); return o; }
export function wGroup(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); parent.add(g); return g; }
export function flat(mesh) { mesh.rotation.x = -Math.PI / 2; return mesh; }
export function canvasTex(w, h, draw, repeat) { const c = makeCanvas(w, h); draw(c.getContext('2d'), w, h); return texFrom(c, repeat); }
export function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16), k = (v) => Math.round(clamp(f < 0 ? v * (1 + f) : v + (255 - v) * f, 0, 255));
  return `rgb(${k(n >> 16)},${k((n >> 8) & 255)},${k(n & 255)})`;
}
export function softBlob(c, x, y, r, col) { const rg = c.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, col); rg.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); c.fillStyle = rg; c.fillRect(x - r, y - r, r * 2, r * 2); }
export function noiseTex(base, o = {}) {
  const S = o.size || 512;
  return canvasTex(S, S, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    (o.blobs || []).forEach(([col, n, r0, r1]) => { for (let i = 0; i < n; i++) { const x = rnd(0, w), y = rnd(0, h), r = rnd(r0, r1); for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) softBlob(c, x + dx, y + dy, r, col); } });
    if (o.extra) o.extra(c, w, h);
    if (o.speck) speckle(c, w, h, o.speck[0], o.speck[1], o.speck[2], o.speck[3]);
  }, o.repeat);
}
export function makePlaque(text, action, width) {
  const { tex, aspect } = labelTexture(text, { fontSize: 54, bg: 'rgba(247,240,224,0.97)', fg: '#2a2546', stroke: 'rgba(109,74,126,0.95)' });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, width / aspect), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, fog: false }));
  m.userData.pick = { kind: 'plaque', action }; m.userData.hover = (on) => m.scale.setScalar(on ? 1.07 : 1); m.renderOrder = 7; return m;
}

export function skyDome(g, stops, o = {}) {
  const tex = canvasTex(1024, 512, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); stops.forEach(([p, col]) => gr.addColorStop(p, col)); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < (o.stars || 0); i++) {
      const r = rnd(0, 1) < 0.05 ? 1.7 : rnd(0.5, 1.1); c.fillStyle = `rgba(255,246,226,${rnd(0.3, 1).toFixed(2)})`;
      c.beginPath(); c.arc(rnd(0, w), Math.pow(rnd(0, 1), 1.4) * h * 0.47, r, 0, 7); c.fill();
    }
    (o.wisps || []).forEach(([v, col, n]) => { for (let i = 0; i < n; i++) { const x = rnd(0, w), y = v * h + rnd(-14, 14), rw = rnd(50, 150); c.save(); c.translate(x, y); c.scale(1, 0.2); softBlob(c, 0, 0, rw, col); c.restore(); } });
    (o.glows || []).forEach(([u, v, r, col]) => softBlob(c, u * w, v * h, r, col));
    if (o.disc) { const [u, v, r, col] = o.disc; c.fillStyle = col; c.beginPath(); c.arc(u * w, v * h, r, 0, 7); c.fill(); }
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(90, 48, 24), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -2; g.add(m); return m;
}
export function room(g, o) {
  const { w, z0, z1, h } = o, d = z1 - z0, cz = (z0 + z1) / 2;
  flat(put(g, new THREE.PlaneGeometry(w, d), o.floor, 0, 0, cz));
  put(g, new THREE.PlaneGeometry(w, d), o.ceil, 0, h, cz).rotation.x = Math.PI / 2;
  put(g, new THREE.PlaneGeometry(w, h), o.wall, 0, h / 2, z0);
  put(g, new THREE.PlaneGeometry(w, h), o.wall, 0, h / 2, z1).rotation.y = Math.PI;
  put(g, new THREE.PlaneGeometry(d, h), o.wall, -w / 2, h / 2, cz).rotation.y = Math.PI / 2;
  put(g, new THREE.PlaneGeometry(d, h), o.wall, w / 2, h / 2, cz).rotation.y = -Math.PI / 2;
}
export function framed(g, tex, w, h, x, y, z, ry, frameMat, tint) {
  const f = wGroup(g, x, y, z); f.rotation.y = ry || 0;
  put(f, new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.07), frameMat, 0, 0, 0.035);
  put(f, new THREE.PlaneGeometry(w, h), tint ? wBasic(tint, { map: tex }) : wMat(0xffffff, { map: tex, roughness: 0.8 }), 0, 0, 0.072);
  return f;
}
export function motes(g, n, color, box, speed, size, opacity) {
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = rnd(box[0], box[1]); pos[i * 3 + 1] = rnd(box[2], box[3]); pos[i * 3 + 2] = rnd(box[4], box[5]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: size || 0.06, map: dotTexture, color, transparent: true, opacity: opacity || 0.8, depthWrite: false, blending: THREE.AdditiveBlending })));
  W.updates.push((t, dt) => {
    const a = geo.attributes.position.array;
    for (let i = 0; i < n; i++) { a[i * 3 + 1] += speed * dt; a[i * 3] += Math.sin(t * 0.6 + i) * 0.003; if (a[i * 3 + 1] > box[3]) a[i * 3 + 1] = box[2]; }
    geo.attributes.position.needsUpdate = true;
  });
}
export function cloudTex() { return canvasTex(256, 160, (c) => { for (let i = 0; i < 16; i++) softBlob(c, rnd(56, 200), rnd(62, 108), rnd(26, 54), 'rgba(255,255,255,.5)'); }); }
export function cloudSea(g, tex, n, y0, y1, r0, r1, tint, op) {
  const m = new THREE.SpriteMaterial({ map: tex, color: tint, transparent: true, opacity: op, depthWrite: false, fog: false });
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(m); const a = rnd(0, Math.PI * 2), r = rnd(r0, r1); s.position.set(Math.cos(a) * r, rnd(y0, y1), Math.sin(a) * r); const k = rnd(5, 12); s.scale.set(k * 1.6, k, 1); g.add(s); }
}
export function puffs(g, x, y, z, n, spread, tint, op) {
  const m = new THREE.SpriteMaterial({ map: cloudTex(), color: tint, transparent: true, opacity: op, depthWrite: false, fog: false });
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(m); s.position.set(x + rnd(-spread, spread), y + rnd(-0.3, 0.3), z + rnd(-spread * 0.6, spread * 0.6)); const k = rnd(1.6, 2.8) * spread; s.scale.set(k * 1.6, k, 1); g.add(s); }
}
export function fakeShadow(g, x, z, sx, sz, rot, op) {
  const tex = canvasTex(128, 128, (c) => softBlob(c, 64, 64, 62, 'rgba(0,0,0,1)'));
  const m = put(g, new THREE.PlaneGeometry(sx, sz), wBasic(0x000000, { map: tex, transparent: true, opacity: op || 0.3, depthWrite: false }), x, 0.015, z);
  flat(m); m.rotation.z = rot || 0; return m;
}
export function archShape(wi, hi) {
  const ri = wi / 2, s = new THREE.Shape(); s.moveTo(-ri, 0); s.lineTo(-ri, hi - ri); s.absarc(0, hi - ri, ri, Math.PI, 0, true); s.lineTo(ri, 0); s.closePath();
  const geo = new THREE.ShapeGeometry(s, 24), p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + ri) / wi, p.getY(i) / hi);
  return geo;
}

// 다른 모듈에서 값을 바꿀 때 쓰는 setter
export function setRNG(v) { return (RNG = v); }
