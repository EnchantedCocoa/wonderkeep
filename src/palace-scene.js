// palace 홀 장면과 월드 공용 그룹을 만드는 모듈
import { FONT_DISPLAY, FONT_UI } from './env.js';
import { NODES, QUESTION } from './content.js';
import { LOCI_COUNT, state } from './store.js';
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
export const LOCI_B = [-96, -58, -19, 19, 58, 96];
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
export function nicheTexture() {
  const c = makeCanvas(256, 448), g = c.getContext('2d');
  archPath(g, 0, 0, 256, 448); g.save(); g.clip();
  const gr = g.createLinearGradient(0, 448, 0, 0);
  gr.addColorStop(0, 'rgba(226,170,98,1)'); gr.addColorStop(0.32, 'rgba(150,96,82,1)'); gr.addColorStop(1, 'rgba(48,34,72,1)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 448);
  const rg = g.createRadialGradient(128, 370, 10, 128, 370, 190); rg.addColorStop(0, 'rgba(255,220,160,.55)'); rg.addColorStop(1, 'rgba(255,220,160,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 256, 448); g.restore();
  return texFrom(c);
}
export function wellTexture() {
  const c = makeCanvas(64, 256), g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#4b3550'); gr.addColorStop(0.5, '#1d1328'); gr.addColorStop(1, '#07050c'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  return texFrom(c);
}
export function numberTexture(n) {
  const c = makeCanvas(128, 128), g = c.getContext('2d');
  g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fillStyle = '#26284f'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#d7a548'; g.stroke();
  g.font = `700 70px ${FONT_UI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f6d58f'; g.fillText(String(n), 64, 69);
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

// niches behind each locus
export let nicheTex;
export const nicheBacks = [];
LOCI_B.forEach((b) => {
  const grp = new THREE.Group(); grp.position.copy(bearingPos(b, R - 0.32)); grp.lookAt(0, 0, 0);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 3.15), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, fog: false }));
  back.position.set(0, 1.575, -0.12); grp.add(back); nicheBacks.push(back);
  const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(archFrameShape(1.8, 3.15, 0.24), { depth: 0.32, bevelEnabled: false, curveSegments: 28 }), stoneMat);
  frame.position.z = -0.17; grp.add(frame);
  palace.add(grp);
});
// columns between niches
const colGeo = lathe([[0, 0], [0.33, 0], [0.33, 0.12], [0.28, 0.2], [0.22, 0.3], [0.2, 0.55], [0.18, 4.5], [0.24, 4.62], [0.31, 4.74], [0.34, 4.92], [0, 4.92]], 28);
[-115, -77, -38.5, 0, 38.5, 77, 115].forEach((b) => { const col = new THREE.Mesh(colGeo, stoneMat); col.position.copy(bearingPos(b, R - 0.42)); palace.add(col); });

// pedestals (loci)
const pedestalGeo = lathe([[0, 0], [0.56, 0], [0.56, 0.08], [0.48, 0.13], [0.42, 0.21], [0.38, 0.84], [0.44, 0.91], [0.53, 0.98], [0.53, 1.06], [0, 1.06]], 36);
export const loci = [];
for (let i = 0; i < LOCI_COUNT; i++) {
  const grp = new THREE.Group(); grp.position.copy(bearingPos(LOCI_B[i], LOCUS_R)); grp.lookAt(0, 0, 0); palace.add(grp);
  const ped = new THREE.Mesh(pedestalGeo, stoneMat); grp.add(ped);
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.43, 40), new THREE.MeshBasicMaterial({ color: 0xf2b84b, transparent: true, opacity: 0.5, toneMapped: false }));
  top.rotation.x = -Math.PI / 2; top.position.y = 1.064; grp.add(top);
  const plate = new THREE.Mesh(new THREE.CircleGeometry(0.155, 32), new THREE.MeshBasicMaterial({ toneMapped: false }));
  plate.position.set(0, 0.6, 0.405); grp.add(plate);
  const proxy = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.95, 12), new THREE.MeshBasicMaterial({ visible: false }));
  proxy.position.y = 1.47; proxy.userData.pick = { kind: 'locus', i }; grp.add(proxy); palacePick.push(proxy);
  const holder = new THREE.Group(); grp.add(holder);
  const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: questionTex, transparent: true, depthWrite: false, toneMapped: false })); q.scale.set(0.8, 0.8, 1); q.position.y = 1.85; q.visible = false; grp.add(q);
  const L = { grp, ped, top, plate, proxy, holder, q, emoji: null, aura: null, label: null, hidden: false, hover: false, pop: 0 };
  proxy.userData.hover = (on) => { L.hover = on; };
  loci.push(L);
}
export function locusItemWorld(i) { return loci[i].grp.localToWorld(new THREE.Vector3(0, 1.85, 0)); }
function clearHolder(L) {
  while (L.holder.children.length) { const o = L.holder.children.pop(); if (o.material) { if (o.material.map && !emojiCache.has(o.userData.emoji) && o !== L.aura) o.material.map.dispose(); o.material.dispose(); } }
  L.emoji = L.aura = L.label = null;
}
export function renderLocus(i, pop) {
  const L = loci[i], p = state.placed[i]; clearHolder(L);
  if (p) {
    const node = NODES[p.id];
    L.aura = makeGlow(0xb48fd0, 1.55, 0.55); L.aura.position.y = 1.85; L.holder.add(L.aura);
    L.emoji = makeEmoji(p.img, 0.9); L.emoji.userData.emoji = p.img; L.emoji.position.y = 1.85; L.holder.add(L.emoji);
    L.label = makeLabel(node.title, 0.4); L.label.position.y = 2.7; L.holder.add(L.label);
    L.top.material.color.set(0xb993d6); L.top.material.opacity = 0.65;
    if (pop) L.pop = 1;
  } else {
    L.top.material.color.set(0xf2b84b); L.top.material.opacity = 0.5;
  }
  setLocusHidden(i, L.hidden);
}
export function setLocusHidden(i, hidden) {
  const L = loci[i]; L.hidden = hidden; L.holder.visible = !hidden; L.q.visible = hidden && !!state.placed[i];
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

// the walking route (lantern dots on the floor, pedestal 1 to 6)
const ROUTE_R = 4.3, ROUTE_N = 40;
const routeDots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.06, 12), new THREE.MeshBasicMaterial({ color: 0xf2b84b, transparent: true, opacity: 0.7, toneMapped: false }), ROUTE_N);
{
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), sc = new THREE.Vector3(1, 1, 1);
  for (let k = 0; k < ROUTE_N; k++) { m4.compose(bearingPos(LOCI_B[0] + ((LOCI_B[5] - LOCI_B[0]) * k) / (ROUTE_N - 1), ROUTE_R, 0.014), q, sc); routeDots.setMatrixAt(k, m4); }
}
palace.add(routeDots);

// palace light
palace.add(new THREE.HemisphereLight(0x5d62a6, 0x6e5440, 0.55));
palace.add(new THREE.AmbientLight(0xffffff, 0.08));
const holeLight = new THREE.PointLight(0xa478e6, 2.4, 7.5, 2); holeLight.position.set(0, 0.5, 0); palace.add(holeLight);
const warmA = new THREE.PointLight(0xffc77a, 1.5, 15, 2); warmA.position.set(0, 4.3, -2.6); palace.add(warmA);
const warmB = new THREE.PointLight(0xffc77a, 0.7, 12, 2); warmB.position.set(0, 3.4, 3.8); palace.add(warmB);

/* ================================================================== WORLDS: every idea is a place you stand in */
export const world = new THREE.Group(); world.visible = false; scene.add(world);
export const worldPick = [];
export let W = null, vrPanel = null;
export const WORLD_EYE = new THREE.Vector3(0, 1.6, 0);
export const SHARED_TEX = new Set([glowTexture, dotTexture, questionTex]);

// 다른 모듈에서 값을 바꿀 때 쓰는 setter
export function setNicheTex(v) { return (nicheTex = v); }
export function setW(v) { return (W = v); }
export function setVrPanel(v) { return (vrPanel = v); }
