// The Keep's hall, styled after the intro's paintings: a moonlit round arcade, the lantern route, a doorway for each kept place; plus the shared world group
import { FONT_DISPLAY, FONT_UI } from './env.js';
import { HALL, JOURNEY, NODES, QUESTION } from './content.js';
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); // '#rrggbb' to [r, g, b]
const rgba = (hex, a) => `rgba(${rgbOf(hex).join(',')},${a})`;
import { state } from './store.js';
import { bearingPos, makeCanvas, rad, speckle, wrapLines } from './helpers.js';
import { camera, renderer, scene, texFrom } from './renderer.js';
import { dotTexture, glowTexture, makeGlow, questionTex } from './textures.js';
import { swapIn } from './assets.js';

/* ------------------------------------------------------------------ geometry helpers */
export function archFrameShape(wi, hi, t) {
  const ri = wi / 2, ro = ri + t, yS = hi - ri, s = new THREE.Shape();
  s.moveTo(-ro, 0); s.lineTo(-ro, yS); s.absarc(0, yS, ro, Math.PI, 0, true); s.lineTo(ro, 0); s.lineTo(ri, 0);
  s.lineTo(ri, yS); s.absarc(0, yS, ri, 0, Math.PI, false); s.lineTo(-ri, 0); s.lineTo(-ro, 0); return s;
}
export const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

/* ================================================================== PALACE */
export const R = 6.8, WALL_H = 5.0, HOLE_R = 1.25;
// sixteen doorway places along the wall, in the order the ideas were kept, from left round to right
export const DOOR_B = Array.from({ length: 16 }, (_, i) => -140 + (i * 280) / 15), DOOR_R = R - 0.4;
export const palace = new THREE.Group(); scene.add(palace);
export const palacePick = [];
export const palaceUpdates = []; // per-frame updates for things in the hall
// the redesigned hall (round columns, carved arches, real stone, shadows); ?oldkeep shows the first, blockier one for comparison
export const NEW_KEEP = !new URLSearchParams(location.search).has('oldkeep');
const TL = new THREE.TextureLoader(), ANISO = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
// CC0 textures from Poly Haven (assets/CREDITS.md), tiled; colour maps are tinted by each question's hall colours
export function keepTex(file, srgb, rep) {
  const t = TL.load(new URL(`../assets/keep/tex/${file}`, import.meta.url).href); if (srgb) t.encoding = THREE.sRGBEncoding;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANISO; if (rep) t.repeat.set(rep[0], rep[1]); return t;
}
export const marbleMat = (rep, color, o = {}) => new THREE.MeshStandardMaterial({ color, map: keepTex('marble_01_diff_1k.jpg', true, rep), normalMap: keepTex('marble_01_nor_gl_1k.jpg', false, rep), roughnessMap: keepTex('marble_01_rough_1k.jpg', false, rep), roughness: 1, normalScale: new THREE.Vector2(0.8, 0.8), ...o });
const stoneMat = NEW_KEEP ? marbleMat([3, 0.4], HALL.stone) : new THREE.MeshStandardMaterial({ color: HALL.stone, roughness: 0.88, metalness: 0 });

export function floorTexture() {
  const W = 2048, c = makeCanvas(W, W), g = c.getContext('2d'), cx = W / 2, cy = W / 2, s = W / 2 / R;
  // moonlit stone, as in the intro's paintings: pale violet in the middle, darker toward the walls
  const grd = g.createRadialGradient(cx, cy, HOLE_R * s, cx, cy, R * s);
  grd.addColorStop(0, HALL.floor[0]); grd.addColorStop(0.45, HALL.floor[1]); grd.addColorStop(1, HALL.floor[2]);
  g.fillStyle = grd; g.fillRect(0, 0, W, W);
  // soft drifts of dust, lighter, as if the moon lay on them
  for (let i = 0; i < 70; i++) {
    const a = Math.random() * Math.PI * 2, rr = Math.random() * R * 0.85 * s, x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr, r = (40 + Math.random() * 160);
    const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, Math.random() < 0.6 ? 'rgba(220,215,240,.10)' : 'rgba(40,34,70,.10)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  speckle(g, W, W, 70000, 'rgba(30,24,60,', 'rgba(235,230,255,', 0.08);
  const rings = [HOLE_R + 0.06, 1.95, 2.9, 3.75, 4.6, 5.45, 6.2, R];
  g.lineWidth = 3.5; g.strokeStyle = 'rgba(28,22,52,.55)'; // dark joints, like the paintings' ink lines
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
    g.fillStyle = j % 2 ? rgba(HALL.inlay[0], 0.38) : rgba(HALL.inlay[1], 0.22); g.fill();
  }
  // footprints in the dust, from the entrance to the middle: someone has been here
  for (let k = 0; k < 18; k++) {
    const side = k % 2 ? 1 : -1, y = cy + (R * 0.96 - k * 0.26) * s, x = cx + side * 0.08 * s + Math.sin(k * 0.7) * 5;
    if (y < cy + 2.0 * s) break;
    g.save(); g.translate(x, y); g.rotate(side * 0.08); g.fillStyle = 'rgba(38,30,66,.26)';
    g.beginPath(); g.ellipse(0, -6, 8, 12, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(0, 13, 6, 6.5, 0, 0, Math.PI * 2); g.fill(); g.restore();
  }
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
      g.fillStyle = 'rgba(220,215,245,.45)'; g.fillText(ch, 1.5, 1.5); g.fillStyle = 'rgba(30,24,56,.9)'; g.fillText(ch, 0, 0); g.restore();
      th += dir < 0 ? -w / rr : w / rr;
    }
  };
  carve(90, -1); carve(270, 1);
  return texFrom(c);
}
// cut stone blocks with dark ink joints, violet-grey under moonlight (the intro's hall painting)
export function plasterTexture() {
  const c = makeCanvas(512, 512), g = c.getContext('2d');
  const [wr, wg, wb] = rgbOf(HALL.wall); g.fillStyle = `rgb(${wr * 0.92},${wg * 0.92},${wb * 0.92})`; g.fillRect(0, 0, 512, 512);
  const rowH = 64;
  for (let r = 0; r < 512 / rowH; r++) {
    const off = (r % 2) * 64;
    for (let x = -off; x < 512; x += 128) {
      const v = 0.9 + Math.random() * 0.2; g.fillStyle = `rgb(${Math.round(wr * v)},${Math.round(wg * v)},${Math.round(wb * v)})`;
      g.fillRect(x + 2, r * rowH + 2, 124, rowH - 4);
    }
  }
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, rr = 30 + Math.random() * 90, rg = g.createRadialGradient(x, y, 0, x, y, rr);
    rg.addColorStop(0, Math.random() < 0.5 ? 'rgba(30,24,60,.10)' : 'rgba(220,215,245,.07)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  g.strokeStyle = 'rgba(30,24,54,.7)'; g.lineWidth = 3;
  for (let r = 0; r <= 512 / rowH; r++) { g.beginPath(); g.moveTo(0, r * rowH); g.lineTo(512, r * rowH); g.stroke(); }
  for (let r = 0; r < 512 / rowH; r++) { const off = (r % 2) * 64; for (let x = -off; x <= 512; x += 128) { g.beginPath(); g.moveTo(x, r * rowH); g.lineTo(x, (r + 1) * rowH); g.stroke(); } }
  speckle(g, 512, 512, 9000, 'rgba(30,24,60,', 'rgba(235,230,255,', 0.07);
  return texFrom(c, [14, 2.5]);
}
export function skyTexture() {
  const W = 2048, H = 1024, c = makeCanvas(W, H), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, H);
  // deep blue night with a few painted four-point stars, as in the paintings (not a field of real stars)
  gr.addColorStop(0, HALL.sky[0]); gr.addColorStop(0.6, HALL.sky[1]); gr.addColorStop(1, HALL.sky[2]);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  speckle(g, W, H, 30000, 'rgba(8,6,24,', 'rgba(120,115,180,', 0.08);
  for (let i = 0; i < 420; i++) {
    const y = Math.pow(Math.random(), 0.7) * H * 0.9, x = Math.random() * W;
    g.fillStyle = `rgba(230,225,255,${0.25 + Math.random() * 0.45})`; g.beginPath(); g.arc(x, y, 0.8 + Math.random() * 1.2, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 46; i++) {
    const y = 40 + Math.random() * H * 0.75, x = Math.random() * W, l = 7 + Math.random() * 12;
    g.strokeStyle = 'rgba(235,225,255,.75)'; g.lineWidth = 1.6; g.beginPath();
    g.moveTo(x - l, y); g.lineTo(x + l, y); g.moveTo(x, y - l); g.lineTo(x, y + l);
    g.moveTo(x - l * 0.45, y - l * 0.45); g.lineTo(x + l * 0.45, y + l * 0.45); g.moveTo(x - l * 0.45, y + l * 0.45); g.lineTo(x + l * 0.45, y - l * 0.45); g.stroke();
    g.fillStyle = '#fbf6ff'; g.beginPath(); g.arc(x, y, 1.6, 0, Math.PI * 2); g.fill();
  }
  return texFrom(c);
}
// floor, walls, dome; the inlay at the centre is where the hole used to be
export const floor = new THREE.Mesh(new THREE.RingGeometry(HOLE_R, R, 160, 2), new THREE.MeshStandardMaterial({ color: 0xa4a2b6, roughness: 0.9 }));
floor.rotation.x = -Math.PI / 2; palace.add(floor);
export const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, WALL_H, 128, 1, true), new THREE.MeshStandardMaterial({ side: THREE.BackSide, roughness: 0.95 }));
wall.position.y = WALL_H / 2; palace.add(wall);
export const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 72, 24, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false }));
dome.position.y = WALL_H; palace.add(dome);
const cornice = new THREE.Mesh(new THREE.TorusGeometry(R - 0.08, 0.14, NEW_KEEP ? 16 : 8, 160), stoneMat); cornice.rotation.x = Math.PI / 2; cornice.position.y = WALL_H; palace.add(cornice);
/* ------------------------------------------------------------------ the rabbit hole: the way down into the question */
const HOLE_D = 2.6; // how deep the shaft goes before the swirl
const wellTex = (() => {
  const c = makeCanvas(64, 512), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512), [r, gg, b] = rgbOf(HALL.wall);
  gr.addColorStop(0, `rgb(${r * 0.7},${gg * 0.7},${b * 0.7})`); gr.addColorStop(0.45, `rgb(${r * 0.3},${gg * 0.3},${b * 0.3})`); gr.addColorStop(1, '#040308');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 2; for (let y = 24; y < 300; y += 26 + (y % 7)) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y); g.stroke(); } // courses of stone, fading down
  return texFrom(c);
})();
const well = new THREE.Mesh(new THREE.CylinderGeometry(HOLE_R, HOLE_R * 0.8, HOLE_D, 64, 1, true), new THREE.MeshBasicMaterial({ map: wellTex, side: THREE.BackSide, fog: false }));
well.position.y = -HOLE_D / 2; palace.add(well);
// a slow swirl at the bottom in the hall's glow colour; it quickens while you point at the hole
const vortexMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uBoost: { value: 0 }, uGlow: { value: new THREE.Color(HALL.glow) }, uDeep: { value: new THREE.Color(HALL.sky[0]).multiplyScalar(0.5) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: [
    'uniform float uTime; uniform float uBoost; uniform vec3 uGlow; uniform vec3 uDeep; varying vec2 vUv;',
    'void main(){',
    '  vec2 p = vUv*2.0-1.0; float r = length(p); float a = atan(p.y, p.x);',
    '  float s = clamp(0.5 + 0.38*sin(a*5.0 + r*14.0 - uTime*(1.2+uBoost*2.2)) + 0.14*sin(a*3.0 - r*9.0 + uTime*0.8), 0.0, 1.0);',
    '  vec3 col = mix(uDeep, uGlow*0.8, s*(1.0-r*0.7));',
    '  col += vec3(1.0,0.79,0.38) * pow(max(0.0, 1.0-r*1.6), 2.0) * (0.45+0.6*uBoost);',
    '  gl_FragColor = vec4(col, 1.0 - smoothstep(0.96,1.0,r));',
    '}',
  ].join('\n'),
  transparent: true, depthWrite: false, fog: false,
});
const vortex = new THREE.Mesh(new THREE.CircleGeometry(HOLE_R * 0.8, 80), vortexMat);
vortex.rotation.x = -Math.PI / 2; vortex.position.y = -HOLE_D + 0.02; palace.add(vortex);
const lip = new THREE.Mesh(new THREE.TorusGeometry(HOLE_R, 0.07, 10, 140), stoneMat); lip.rotation.x = Math.PI / 2; lip.position.y = 0.02; palace.add(lip);
const holeGlow = makeGlow(HALL.glow, 3.0, 0.18); holeGlow.position.y = 0.15; palace.add(holeGlow);
const holePick = new THREE.Mesh(new THREE.CylinderGeometry(HOLE_R + 0.15, HOLE_R + 0.15, 0.8, 24), new THREE.MeshBasicMaterial({ visible: false }));
holePick.position.y = 0.1; holePick.userData.pick = { kind: 'hole' }; palace.add(holePick); palacePick.push(holePick);
let holeHover = false; holePick.userData.hover = (on) => { holeHover = on; };
palaceUpdates.push((t, dt) => {
  const u = vortexMat.uniforms; u.uTime.value = t; if (!fall.visible) u.uBoost.value += ((holeHover ? 1 : 0) - u.uBoost.value) * Math.min(1, dt * 6);
  holeGlow.material.opacity = 0.18 + u.uBoost.value * 0.22;
});
export const HOLE_DOWN = -HOLE_D + 0.6; // where the fall ends, just above the swirl

/* ------------------------------------------------------------------ the long fall: a deep shaft under the swirl, shown only while you drop */
// lit rings rush past, motes stream up, and dream things tumble by; the swirl waits at the very bottom
export const FALL_D = 34, FALL_BOTTOM = -HOLE_D - FALL_D;
const fall = new THREE.Group(); fall.visible = false; palace.add(fall);
const fallTex = (() => {
  const c = makeCanvas(128, 256), g = c.getContext('2d'), [r, gg, b] = rgbOf(HALL.wall);
  g.fillStyle = `rgb(${r * 0.62},${gg * 0.58},${b * 0.7})`; g.fillRect(0, 0, 128, 256);
  speckle(g, 128, 256, 700, 'rgba(0,0,0,', 'rgba(255,255,255,', 0.22);
  g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2;
  for (let y = 0; y < 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); for (let x = (y / 32) % 2 ? 0 : 32; x < 128; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } }
  const t = texFrom(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, (HOLE_D + FALL_D) / 2.2); return t;
})();
const shaft = new THREE.Mesh(new THREE.CylinderGeometry(HOLE_R, HOLE_R * 0.8, HOLE_D + FALL_D, 48, 1, true), new THREE.MeshLambertMaterial({ map: fallTex, emissive: 0x6e6090, emissiveMap: fallTex, side: THREE.BackSide }));
shaft.position.y = -(HOLE_D + FALL_D) / 2; fall.add(shaft); // from the rim down, standing in for the short well while you fall
const ringMat = new THREE.MeshBasicMaterial({ color: HALL.glow, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
for (let y = -HOLE_D - 2; y > -HOLE_D - FALL_D + 2; y -= 3.2) { const ring = new THREE.Mesh(new THREE.TorusGeometry(HOLE_R * 0.78, 0.025, 6, 64), ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = y; fall.add(ring); }
const moteN = 420, motePos = new Float32Array(moteN * 3);
for (let i = 0; i < moteN; i++) { const a = Math.random() * Math.PI * 2, r = 0.15 + Math.random() * 0.8; motePos.set([Math.cos(a) * r, -Math.random() * (HOLE_D + FALL_D), Math.sin(a) * r], i * 3); }
const moteGeo = new THREE.BufferGeometry(); moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ map: dotTexture, color: 0xffe2a8, size: 0.03, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
fall.add(motes);
// dream things tumbling down with you: books, a pillow, a clock, a candle, a moon
const tumblers = [];
const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
const clockFace = (() => { const c = makeCanvas(128, 128), g = c.getContext('2d'); g.fillStyle = '#f3ead6'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.strokeStyle = '#3a2a1c'; g.lineWidth = 6; g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 26); g.moveTo(64, 64); g.lineTo(92, 74); g.stroke(); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.fillStyle = '#3a2a1c'; g.fillRect(64 + Math.cos(a) * 48 - 2, 64 + Math.sin(a) * 48 - 2, 4, 4); } return texFrom(c); })();
const makers = [
  () => { const b = new THREE.Group(); b.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.26), [lam(0xe8dcc0), lam(0xe8dcc0), lam(0x7a2f3a), lam(0x7a2f3a), lam(0xe8dcc0), lam(0x7a2f3a)])); return b; },
  () => new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.2), [lam(0xe8dcc0), lam(0xe8dcc0), lam(0x2f4a6a), lam(0x2f4a6a), lam(0xe8dcc0), lam(0x2f4a6a)]),
  () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 10), lam(0xd9d2e8)); m.scale.set(1.5, 0.45, 1); return m; },
  () => { const g = new THREE.Group(), body = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 28), [lam(0x8a5a2a), new THREE.MeshBasicMaterial({ map: clockFace }), lam(0x8a5a2a)]); g.add(body); return g; },
  () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 12), lam(0xf3ead6))); const f = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc46a })); f.scale.y = 1.6; f.position.y = 0.15; g.add(f); return g; },
  () => new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 12), new THREE.MeshBasicMaterial({ color: 0xf6e7b8 })),
];
for (let i = 0; i < 14; i++) {
  const o = makers[i % makers.length](), a = i * 2.4, r = 0.45 + (i % 3) * 0.12;
  o.position.set(Math.cos(a) * r, -HOLE_D - 1.5 - i * 2.2, Math.sin(a) * r); o.rotation.set(i, i * 0.7, i * 1.3);
  o.userData.spin = new THREE.Vector3(0.6 + (i % 4) * 0.4, 0.8 + (i % 3) * 0.5, 0.4 + (i % 5) * 0.3); fall.add(o); tumblers.push(o);
}
const fallLight = new THREE.PointLight(0xffd9a0, 0, 7, 1.6); fall.add(fallLight);
palaceUpdates.push((t, dt) => {
  if (!fall.visible) return;
  tumblers.forEach((o) => { o.rotation.x += o.userData.spin.x * dt; o.rotation.y += o.userData.spin.y * dt; o.rotation.z += o.userData.spin.z * dt; o.position.y -= dt * 1.4; });
  const p = moteGeo.attributes.position; for (let i = 0; i < moteN; i++) { let y = p.getY(i) + dt * 3; if (y > 0) y -= HOLE_D + FALL_D; p.setY(i, y); } p.needsUpdate = true;
});
// warm up once while you stand in the hall: build the shaders (the shaft's light changes every lit material) and send its textures to the GPU, so the jump doesn't stall
let fallWarm = false;
palaceUpdates.push((t) => {
  if (fallWarm || t < 2 || !renderer) return; fallWarm = true;
  fall.visible = true; renderer.compile(scene, camera); fall.visible = false;
  [fallTex, clockFace, dotTexture].forEach((tx) => renderer.initTexture(tx));
});
// start: the deep shaft opens under the swirl; step(y, k): the camera is at depth y, k is 0..1 through the fall; end: put it all back
export const fallShaftCtl = {
  start() { fall.visible = true; well.visible = false; holeGlow.visible = false; vortex.position.y = -HOLE_D - FALL_D + 0.05; fallLight.intensity = 0.9; },
  step(y, k) { fallLight.position.set(0, y - 0.6, 0); vortexMat.uniforms.uBoost.value = 1 + k * 3; ringMat.opacity = 0.35 + 0.4 * k; },
  end() { fall.visible = false; well.visible = true; holeGlow.visible = true; vortex.position.y = -HOLE_D + 0.02; fallLight.intensity = 0; ringMat.opacity = 0.55; },
};
const skirting = new THREE.Mesh(new THREE.TorusGeometry(R - 0.05, 0.09, NEW_KEEP ? 14 : 6, 160), stoneMat); skirting.rotation.x = Math.PI / 2; skirting.position.y = 0.06; palace.add(skirting);
/* ------------------------------------------------------------------ the arcade, as in the intro's hall painting */
// one round-arched bay behind each doorway place, and three more behind the entrance; piers stand between them
export const BAYS = [...DOOR_B, 160, 180, 200];
const ARCH_W = 1.62, ARCH_H = 3.05, PIER_H = 2.25, ARC_R = R - 0.2;
const archStone = NEW_KEEP ? marbleMat([0.8, 0.8], HALL.stone) : new THREE.MeshStandardMaterial({ color: HALL.stone, roughness: 0.9 });
const archGeo = NEW_KEEP
  ? new THREE.ExtrudeGeometry(archFrameShape(ARCH_W, ARCH_H, 0.22), { depth: 0.18, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 3, curveSegments: 40 })
  : new THREE.ExtrudeGeometry(archFrameShape(ARCH_W, ARCH_H, 0.26), { depth: 0.24, bevelEnabled: false, curveSegments: 18 });
// the dark of each niche: an arch-shaped panel just in front of the wall, darker toward the top
const nicheShape = (() => { const ri = ARCH_W / 2, s = new THREE.Shape(); s.moveTo(-ri, 0); s.lineTo(-ri, ARCH_H - ri); s.absarc(0, ARCH_H - ri, ri, Math.PI, 0, true); s.lineTo(ri, 0); s.lineTo(-ri, 0); return s; })();
const nicheTex = (() => { const c = makeCanvas(64, 256), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#0e0c20'); gr.addColorStop(0.7, '#1e1b36'); gr.addColorStop(1, '#2e2a48'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); return texFrom(c); })();
const nicheGeo = new THREE.ShapeGeometry(nicheShape, 18);
{ // ShapeGeometry's uv is in shape units; stretch it to 0..1 so the gradient fills the arch
  const uv = nicheGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / ARCH_W + 0.5, uv.getY(i) / ARCH_H);
}
const nicheMat = new THREE.MeshStandardMaterial({ map: nicheTex, roughness: 1 });
const pierGeo = new THREE.BoxGeometry(0.5, PIER_H, 0.36), capGeo = new THREE.BoxGeometry(0.64, 0.14, 0.46), baseGeo = new THREE.BoxGeometry(0.62, 0.18, 0.44);
const faceIn = (o) => { o.lookAt(0, o.position.y, 0); return o; };
// the redesign: a carved moulding round each arch with a keystone, and a round fluted column with a moulded base and capital between bays
const mouldGeo = new THREE.ExtrudeGeometry(archFrameShape(ARCH_W + 0.44, ARCH_H + 0.22, 0.09), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 3, curveSegments: 40 });
const keyGeo = (() => { const s = new THREE.Shape(); s.moveTo(-0.09, 0); s.lineTo(0.09, 0); s.lineTo(0.14, 0.36); s.lineTo(-0.14, 0.36); s.lineTo(-0.09, 0); return new THREE.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 2 }); })();
const COL_R = 0.15, BASE_H = 0.24, CAP_H = 0.3;
const colBaseGeo = lathe([[0, 0], [0.27, 0], [0.27, 0.07], [0.25, 0.085], [0.25, 0.1], [0.22, 0.12], [0.235, 0.15], [0.2, 0.19], [0.18, 0.21], [COL_R + 0.01, 0.23], [COL_R, BASE_H], [0, BASE_H]], 40);
const colShaftGeo = (() => {
  const h = PIER_H - BASE_H - CAP_H, g = new THREE.CylinderGeometry(COL_R * 0.9, COL_R, h, 96, 6, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 - 0.07 * Math.pow(Math.max(0, Math.cos(a * 20)), 3); p.setX(i, x * k); p.setZ(i, z * k); } // twenty flutes
  g.computeVertexNormals(); g.translate(0, BASE_H + h / 2, 0); return g;
})();
const colCapGeo = lathe([[0, 0], [COL_R * 0.92, 0], [COL_R * 0.92 + 0.03, 0.03], [COL_R * 0.92, 0.05], [0.17, 0.1], [0.23, 0.17], [0.27, 0.2], [0, 0.2]], 40);
colCapGeo.translate(0, PIER_H - CAP_H, 0);
const abacusGeo = new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(), w = 0.27; s.moveTo(-w, -w); s.lineTo(w, -w); s.lineTo(w, w); s.lineTo(-w, w); s.lineTo(-w, -w); return s; })(), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
abacusGeo.rotateX(-Math.PI / 2); abacusGeo.translate(0, PIER_H - CAP_H + 0.2, 0);
const colMat = NEW_KEEP ? marbleMat([2, 1], HALL.stone) : null;
const shade = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
BAYS.forEach((b, i) => {
  const arch = faceIn(new THREE.Mesh(archGeo, archStone)); arch.position.copy(bearingPos(b, ARC_R)); faceIn(arch); palace.add(NEW_KEEP ? shade(arch) : arch);
  const niche = faceIn(new THREE.Mesh(nicheGeo, nicheMat)); niche.position.copy(bearingPos(b, R - 0.06)); faceIn(niche); palace.add(niche);
  const next = BAYS[(i + 1) % BAYS.length], mid = b + (((next - b + 360) % 360) / 2);
  if (!NEW_KEEP) { [[pierGeo, PIER_H / 2], [capGeo, PIER_H + 0.07], [baseGeo, 0.09]].forEach(([geo, y]) => { const m = new THREE.Mesh(geo, archStone); m.position.copy(bearingPos(mid, R - 0.2, y)); faceIn(m); palace.add(m); }); return; }
  const mould = faceIn(new THREE.Mesh(mouldGeo, archStone)); mould.position.copy(bearingPos(b, ARC_R - 0.02)); mould.position.y = -0.11; faceIn(mould); mould.translateZ(0.2); palace.add(mould);
  const key = faceIn(new THREE.Mesh(keyGeo, archStone)); key.position.copy(bearingPos(b, ARC_R, ARCH_H + 0.04)); faceIn(key); key.translateZ(0.02); palace.add(shade(key));
  const col = new THREE.Group(); col.position.copy(bearingPos(mid, R - 0.42)); faceIn(col); palace.add(col);
  [colBaseGeo, colShaftGeo, colCapGeo, abacusGeo].forEach((geo) => col.add(shade(new THREE.Mesh(geo, colMat))));
});
// a ledge above the arcade, then a band of small arched windows letting in the moon
const ledge = new THREE.Mesh(new THREE.TorusGeometry(R - 0.14, 0.12, NEW_KEEP ? 16 : 6, 160), archStone); ledge.rotation.x = Math.PI / 2; ledge.position.y = ARCH_H + 0.45; palace.add(ledge);
const winShape = (() => { const w = 0.2, h = 0.82, s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(-w, h - w); s.absarc(0, h - w, w, Math.PI, 0, true); s.lineTo(w, 0); s.lineTo(-w, 0); return s; })();
const winGeo = new THREE.ShapeGeometry(winShape, 12), winMat = new THREE.MeshBasicMaterial({ color: 0x9aa4dc, toneMapped: false, fog: false });
const shaftTex = (() => { const c = makeCanvas(64, 256), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(200,210,255,.55)'); gr.addColorStop(1, 'rgba(200,210,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); return texFrom(c); })();
const shaftMat = new THREE.MeshBasicMaterial({ map: shaftTex, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
// windows over every second bay, mirrored about the view in (bearing 0), plus one over the entrance
const WIN_B = BAYS.filter((b, i) => (i < 8 ? i % 2 === 0 : i < 16 ? i % 2 === 1 : i === 17)), WIN_Y = ARCH_H + 0.7;
WIN_B.forEach((b) => {
  const win = faceIn(new THREE.Mesh(winGeo, winMat)); win.position.copy(bearingPos(b, R - 0.03, WIN_Y)); faceIn(win); palace.add(win);
});
// two beams of moonlight slanting down from the windows either side of the view in, as in the painting
[-28, 28].forEach((b) => {
  const top = bearingPos(b, R - 0.25, WIN_Y + 0.45), foot = bearingPos(b * 0.55, R * 0.4, 0), len = top.distanceTo(foot);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.85, len, 16, 1, true), shaftMat);
  beam.position.copy(top).add(foot).multiplyScalar(0.5); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(foot).normalize()); palace.add(beam);
});
// ribs up the dome, meeting at the top
const ribMat = new THREE.MeshStandardMaterial({ color: 0x3a3660, roughness: 0.9 });
for (let k = 0; k < 8; k++) {
  const rib = new THREE.Mesh(new THREE.TorusGeometry(R - 0.06, 0.07, NEW_KEEP ? 12 : 6, 40, Math.PI / 2), ribMat);
  rib.position.y = WALL_H; rib.rotation.y = (k / 8) * Math.PI * 2; palace.add(rib);
}
// cloth-covered shapes in the bays that hold no kept place yet; keeping a place lifts its cloth
const clothMat = new THREE.MeshStandardMaterial({ color: HALL.cloth, roughness: 1, vertexColors: true });
function clothGeo(h, w, seed) {
  // profile, as in the painting: a small round head, sloping shoulders, a body that widens down to a hem pooled on the floor
  const pts = [], N = NEW_KEEP ? 64 : 32, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let k = 0; k <= N; k++) {
    const t = k / N, y = t * h;
    const body = w * (1.0 - 0.35 * t) + w * 0.38 * (1 - sm(0, 0.12, t)); // wider at the floor, flaring at the hem
    const head = w * 0.58 * Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.84) / 0.16, 2))); // a round top
    const r = t < 0.72 ? body : t < 0.84 ? body + (head - body) * sm(0.72, 0.84, t) : head;
    pts.push(new THREE.Vector2(Math.max(0.012, r), y));
  }
  const geo = new THREE.LatheGeometry(pts, NEW_KEEP ? 128 : 72), p = geo.attributes.position, col = new Float32Array(p.count * 3);
  const lean = Math.sin(seed * 3.1) * 0.05;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), t = y / h, down = 1 - t;
    // long soft folds that start below the shoulders and deepen toward the hem; creases are narrower than ridges
    const s = Math.sin(a * 5 + seed), crease = -Math.pow(Math.abs(Math.sin(a * 4 + seed * 1.7)), 0.5) + 0.6;
    const fold = (0.55 * s + 0.45 * crease) * sm(0.9, 0.62, t);
    const pool = 1 + 0.16 * Math.sin(a * 3 + seed * 2.1) * (1 - sm(0, 0.1, t)); // an uneven hem
    const fine = NEW_KEEP ? 0.008 * Math.sin(a * 9 + y * 5 + seed) * Math.sin(y * 7 + a * 2) * (0.4 + down) : 0; // small creases, as real cloth has
    const f = (1 + (0.03 + 0.17 * down) * fold + fine) * pool;
    p.setXYZ(i, x * f + lean * y, y, z * f);
    const shade = 0.82 + 0.18 * t + 0.1 * fold; // darker in the creases and near the floor
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = Math.min(1, shade);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals(); return geo;
}
export const cloths = BAYS.map((b, i) => {
  const h = 1.25 + ((i * 37) % 7) * 0.13, w = 0.32 + ((i * 53) % 5) * 0.03, m = new THREE.Mesh(clothGeo(h, w, i * 1.7), clothMat);
  m.position.copy(bearingPos(b, DOOR_R - 0.15)); m.rotation.y = i; if (NEW_KEEP) { m.castShadow = true; m.receiveShadow = true; } palace.add(m); return m;
});
// one candle on a stone stand by a pier, right of the view in: the hall's one warm light besides the lantern route
const candleB = (BAYS[10] + BAYS[11]) / 2, candleAt = bearingPos(candleB, R - 0.75), STAND_H = 1.05;
const stand = new THREE.Mesh(lathe([[0, 0], [0.2, 0], [0.2, 0.08], [0.09, 0.16], [0.07, STAND_H - 0.1], [0.14, STAND_H - 0.04], [0.14, STAND_H], [0, STAND_H]], 16), archStone);
stand.position.copy(candleAt); palace.add(stand);
const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.24, 12), new THREE.MeshStandardMaterial({ color: 0xefe4cc, roughness: 0.7, emissive: 0x6a3a10, emissiveIntensity: 0.4 }));
candle.position.copy(candleAt).setY(STAND_H + 0.12); palace.add(candle);
const flame = makeGlow(0xffb050, 0.8, 0.95); flame.position.copy(candleAt).setY(STAND_H + 0.32); palace.add(flame);
const candleLight = new THREE.PointLight(0xffa850, 2.2, 6, 2); candleLight.position.copy(candleAt).setY(STAND_H + 0.45); palace.add(candleLight);
let candleBase = 2.2, hallK = 1;
palaceUpdates.push((t) => { const k = 1 + Math.sin(t * 11) * 0.06 + Math.sin(t * 6.3) * 0.05; flame.scale.setScalar(0.8 * k); candleLight.intensity = candleBase * k * hallK; });

/* ------------------------------------------------------------------ doorways: one per kept place, in the order kept */
// until step 1 supplies room thumbnails, a doorway shows its number and the place's name
function doorTexture(id, n) {
  const c = makeCanvas(256, 396), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 396); gr.addColorStop(0, '#2a2552'); gr.addColorStop(1, '#13112c'); g.fillStyle = gr; g.fillRect(0, 0, 256, 396);
  const rg = g.createRadialGradient(128, 320, 10, 128, 320, 220); rg.addColorStop(0, 'rgba(255,196,110,.38)'); rg.addColorStop(1, 'rgba(255,196,110,0)'); g.fillStyle = rg; g.fillRect(0, 0, 256, 396);
  g.textAlign = 'center'; g.fillStyle = '#f2d9a6';
  g.font = `28px ${FONT_UI}`; g.fillText(String(n), 128, 50);
  g.font = `40px ${FONT_DISPLAY}`; wrapLines(g, NODES[id].title, 216).forEach((l, k) => g.fillText(l, 128, 180 + k * 46));
  return texFrom(c);
}
function darkTexture(n) {
  const c = makeCanvas(256, 396), g = c.getContext('2d'); g.fillStyle = '#05040c'; g.fillRect(0, 0, 256, 396);
  g.textAlign = 'center'; g.fillStyle = 'rgba(242,217,166,.7)'; g.font = `64px ${FONT_UI}`; g.fillText(String(n), 128, 220);
  return texFrom(c);
}
const doorGroup = new THREE.Group(); palace.add(doorGroup);
const doorGeo = new THREE.PlaneGeometry(1.1, 1.7), frameGeo = new THREE.PlaneGeometry(1.24, 1.84);
export const doorways = []; // { grp, plane, frame, tex, darkTex, world, dark, glimpse, hover }
export const afterDoorways = []; // run once the doorways and cloths are redrawn (the dream question's Keep spots)
export function renderDoorways() {
  doorways.forEach((D) => {
    const k = palacePick.indexOf(D.plane); if (k >= 0) palacePick.splice(k, 1);
    D.tex.dispose(); D.darkTex.dispose(); D.plane.material.dispose(); D.frame.material.dispose(); doorGroup.remove(D.grp);
  });
  doorways.length = 0;
  (JOURNEY ? [] : state.kept).slice(0, DOOR_B.length).forEach((k, i) => { // the dream question keeps its keepsakes at fixed spots instead
    const grp = new THREE.Group(); grp.position.copy(bearingPos(DOOR_B[i], DOOR_R)); grp.lookAt(0, 0, 0); doorGroup.add(grp);
    const frame = new THREE.Mesh(frameGeo, new THREE.MeshBasicMaterial({ color: 0xf2b84b, transparent: true, opacity: 0.8, toneMapped: false, fog: false }));
    frame.position.y = 1.3; grp.add(frame);
    const tex = doorTexture(k.world, i + 1), darkTex = darkTexture(i + 1);
    const plane = new THREE.Mesh(doorGeo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false }));
    plane.position.set(0, 1.3, 0.01); grp.add(plane);
    const D = { grp, plane, frame, tex, darkTex, world: k.world, dark: false, glimpse: false, hover: false };
    plane.userData.pick = { kind: 'doorway', i }; plane.userData.hover = (on) => { D.hover = on; }; palacePick.push(plane);
    doorways.push(D);
  });
  cloths.forEach((m, i) => (m.visible = i >= doorways.length || i >= DOOR_B.length)); // a kept place's cloth is lifted
  afterDoorways.forEach((f) => f());
}
// dark: black with only its number; glimpse (while dark): the picture at 35 % brightness
export function setDoorway(i, o) {
  const D = doorways[i]; if (!D) return; Object.assign(D, o);
  const m = D.plane.material; m.map = D.dark && !D.glimpse ? D.darkTex : D.tex; m.color.setScalar(D.dark && D.glimpse ? 0.35 : 1); m.needsUpdate = true;
}
export const doorwayWorld = (i) => (doorways[i] ? doorways[i].plane.getWorldPosition(new THREE.Vector3()) : bearingPos(DOOR_B[i], DOOR_R, 1.3));

// the lantern route: dots on the floor past every doorway, first to last
const ROUTE_R = 4.3, ROUTE_N = 64;
const routeDots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.06, 12), new THREE.MeshBasicMaterial({ color: 0xf2b84b, transparent: true, opacity: 0.7, toneMapped: false }), ROUTE_N);
{
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), sc = new THREE.Vector3(1, 1, 1), b0 = DOOR_B[0], b1 = DOOR_B[DOOR_B.length - 1];
  for (let k = 0; k < ROUTE_N; k++) { m4.compose(bearingPos(b0 + ((b1 - b0) * k) / (ROUTE_N - 1), ROUTE_R, 0.014), q, sc); routeDots.setMatrixAt(k, m4); }
}
palace.add(routeDots);

// palace light
// palace light: cool moonlight from the windows above, a faint violet glow at the middle, and the one candle
palace.add(new THREE.HemisphereLight(new THREE.Color(HALL.moon).multiplyScalar(0.78), 0x1e1a34, 0.3));
palace.add(new THREE.AmbientLight(0xb8b8ff, 0.05));
const moon = new THREE.DirectionalLight(HALL.moon, NEW_KEEP ? 0.75 : 0.6); moon.position.set(-3, 9, 2); moon.target.position.set(0, 0, -1); palace.add(moon); palace.add(moon.target);
if (NEW_KEEP) {
  // the columns, arches and cloths throw soft moon shadows across the floor
  moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.02; moon.shadow.radius = 3;
  Object.assign(moon.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 24 }); moon.shadow.camera.updateProjectionMatrix();
  floor.receiveShadow = true;
  // a lantern hanging on a chain over the well (CC0 model, Poly Haven), its warm light on the stone
  const LANT_Y = 3.55, chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, WALL_H + R - LANT_Y - 0.4, 6), new THREE.MeshStandardMaterial({ color: 0x2a2420, metalness: 0.7, roughness: 0.5 }));
  chain.position.y = LANT_Y + (WALL_H + R - LANT_Y) / 2; palace.add(chain);
  const lantHold = new THREE.Group(); lantHold.position.y = LANT_Y - 0.3; palace.add(lantHold);
  const lantStand = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, 0.45), new THREE.MeshBasicMaterial({ visible: false })); lantStand.position.y = 0.35; lantHold.add(lantStand);
  swapIn(lantHold, [lantStand], new URL('../assets/keep/lantern_chandelier_01/lantern_chandelier_01_1k.gltf', import.meta.url).href, { by: 'height' }).then((m) => { if (m) m.traverse((x) => { if (x.isMesh) x.castShadow = false; }); });
  const lantGlow = makeGlow(0xffc070, 1.6, 0.55); lantGlow.position.y = LANT_Y + 0.05; palace.add(lantGlow);
  const lantLight = new THREE.PointLight(0xffb868, 1.4, 10, 1.6); lantLight.position.y = LANT_Y; palace.add(lantLight);
}
const holeLight = new THREE.PointLight(HALL.glow, 0.6, 6, 2); holeLight.position.set(0, 0.5, 0); palace.add(holeLight);
const warmA = new THREE.PointLight(0xffc77a, 0.2, 12, 2); warmA.position.set(0, 4.3, -2.6); palace.add(warmA);
// the intro dims the hall to near dark; 1 is full light (the candle follows through hallK)
const hallLights = palace.children.filter((o) => o.isLight && o !== candleLight).map((l) => [l, l.intensity]);
export function setHallLight(k) { hallK = k; hallLights.forEach(([l, base]) => { l.intensity = base * k; }); }

/* ================================================================== WORLDS: every idea is a place you stand in */
export const world = new THREE.Group(); world.visible = false; scene.add(world);
export const worldPick = [];
export let W = null, vrPanel = null;
export const WORLD_EYE = new THREE.Vector3(0, 1.6, 0);
export const SHARED_TEX = new Set([glowTexture, dotTexture, questionTex]);

// paints the hall's canvas textures once the fonts are in
export function paintPalace() {
  floor.material.map = floorTexture(); floor.material.needsUpdate = true;
  if (NEW_KEEP) {
    // polished stone: the painted floor keeps its rings, inlay and carved question, with real stone relief and sheen over it
    Object.assign(floor.material, { normalMap: keepTex('marble_01_nor_gl_1k.jpg', false, [7, 7]), roughnessMap: keepTex('marble_01_rough_1k.jpg', false, [7, 7]), roughness: 0.75, normalScale: new THREE.Vector2(0.5, 0.5) });
    // cut castle stone, tinted by the question's wall colour
    const c = new THREE.Color(HALL.wall).multiplyScalar(1.25);
    Object.assign(wall.material, { color: c, map: keepTex('castle_brick_07_diff_1k.jpg', true, [22, 3]), normalMap: keepTex('castle_brick_07_nor_gl_1k.jpg', false, [22, 3]), roughnessMap: keepTex('castle_brick_07_rough_1k.jpg', false, [22, 3]), roughness: 1 });
    wall.material.needsUpdate = true; floor.material.needsUpdate = true;
  } else { wall.material.map = plasterTexture(); wall.material.needsUpdate = true; }
  dome.material.map = skyTexture(); dome.material.needsUpdate = true;
  renderDoorways();
}

export function setW(v) { return (W = v); }
export function setVrPanel(v) { return (vrPanel = v); }
