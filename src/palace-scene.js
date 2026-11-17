// The Keep's hall: floor, walls, the hole, the lantern route, and a doorway for each kept place; plus the shared world group
import { FONT_DISPLAY, FONT_UI } from './env.js';
import { NODES, QUESTION } from './content.js';
import { state } from './store.js';
import { bearingPos, makeCanvas, rad, speckle, wrapLines } from './helpers.js';
import { scene, texFrom } from './renderer.js';
import { dotTexture, glowTexture, makeGlow, questionTex } from './textures.js';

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
// two columns frame the ends of the doorway route
const colGeo = lathe([[0, 0], [0.33, 0], [0.33, 0.12], [0.28, 0.2], [0.22, 0.3], [0.2, 0.55], [0.18, 4.5], [0.24, 4.62], [0.31, 4.74], [0.34, 4.92], [0, 4.92]], 28);
[-152, 152].forEach((b) => { const col = new THREE.Mesh(colGeo, stoneMat); col.position.copy(bearingPos(b, R - 0.42)); palace.add(col); });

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
export function renderDoorways() {
  doorways.forEach((D) => {
    const k = palacePick.indexOf(D.plane); if (k >= 0) palacePick.splice(k, 1);
    D.tex.dispose(); D.darkTex.dispose(); D.plane.material.dispose(); D.frame.material.dispose(); doorGroup.remove(D.grp);
  });
  doorways.length = 0;
  state.kept.slice(0, DOOR_B.length).forEach((k, i) => {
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
}
// dark: black with only its number; glimpse (while dark): the picture at 35 % brightness
export function setDoorway(i, o) {
  const D = doorways[i]; if (!D) return; Object.assign(D, o);
  const m = D.plane.material; m.map = D.dark && !D.glimpse ? D.darkTex : D.tex; m.color.setScalar(D.dark && D.glimpse ? 0.35 : 1); m.needsUpdate = true;
}
export const doorwayWorld = (i) => (doorways[i] ? doorways[i].plane.getWorldPosition(new THREE.Vector3()) : bearingPos(DOOR_B[i], DOOR_R, 1.3));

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

// the lantern route: dots on the floor past every doorway, first to last
const ROUTE_R = 4.3, ROUTE_N = 64;
const routeDots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.06, 12), new THREE.MeshBasicMaterial({ color: 0xf2b84b, transparent: true, opacity: 0.7, toneMapped: false }), ROUTE_N);
{
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), sc = new THREE.Vector3(1, 1, 1), b0 = DOOR_B[0], b1 = DOOR_B[DOOR_B.length - 1];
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
export function setHallLight(k) { hallLights.forEach(([l, base]) => { l.intensity = base * k; }); }

/* ================================================================== WORLDS: every idea is a place you stand in */
export const world = new THREE.Group(); world.visible = false; scene.add(world);
export const worldPick = [];
export let W = null, vrPanel = null;
export const WORLD_EYE = new THREE.Vector3(0, 1.6, 0);
export const palaceUpdates = []; // per-frame updates for things in the hall
export const SHARED_TEX = new Set([glowTexture, dotTexture, questionTex]);

// paints the hall's canvas textures once the fonts are in
export function paintPalace() {
  floor.material.map = floorTexture(); floor.material.needsUpdate = true;
  wall.material.map = plasterTexture(); wall.material.needsUpdate = true;
  dome.material.map = skyTexture(); dome.material.needsUpdate = true;
  well.material.map = wellTexture(); well.material.needsUpdate = true;
  renderDoorways();
}

export function setW(v) { return (W = v); }
export function setVrPanel(v) { return (vrPanel = v); }
