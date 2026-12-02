// Keep 홀의 여섯 자리(시계, 난로, 문, 의자, 계단, 창)와 입구의 연습 자리 세 곳, 그리고 각 자리에 놓이는 기념품의 3D 모형
import { JOURNEY } from './content.js';
import { bearingPos, makeCanvas } from './helpers.js';
import { texFrom } from './renderer.js';
import { BAYS, DOOR_B, R, afterDoorways, cloths, palace, palaceUpdates } from './palace-scene.js';
import { load } from './journey.js';
import { makeGlow } from './textures.js';

// each scene's spot along the lantern route, left to right; the practice spots are by the entrance
const BAY_OF = { sleeplab: 1, replay: 3, cats: 6, paralysis: 9, threat: 12, lucid: 14 };
const PRAC_BAY = { candle: 16, key: 17, feather: 18 }; // BAYS 160, 180, 200
const SPOT_R = R - 0.45;
const LOOK_Y = { sleeplab: 1.25, replay: 0.55, cats: 1.05, paralysis: 0.75, threat: 0.6, lucid: 1.5, key: 0.1, candle: 0.55, feather: 1.45 };

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };
const canvasMap = (w, h, draw) => { const c = makeCanvas(w, h), g = c.getContext('2d'); draw(g, w, h); return texFrom(c); };
function woodMap(base, dark) {
  return canvasMap(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); g.strokeStyle = dark; g.globalAlpha = 0.35;
    for (let i = 0; i < 40; i++) { g.lineWidth = 1 + Math.random() * 2; g.beginPath(); const x = Math.random() * w; g.moveTo(x, 0); g.bezierCurveTo(x + 8, h * 0.3, x - 8, h * 0.7, x + 4, h); g.stroke(); }
  });
}
const wood = M(0x6a4428, { map: woodMap('#7a5232', '#3a2412') }), darkWood = M(0x4a2e1a, { map: woodMap('#55361f', '#24140a') });
const stone = M(0x8c8698, { roughness: 0.95 }), brass = M(0xc9a24a, { metalness: 0.6, roughness: 0.35 });

// a group standing in a bay, its +z facing the middle of the hall
function bay(b, r = SPOT_R) { const g = new THREE.Group(); g.position.copy(bearingPos(b, r)); g.lookAt(0, 0, 0); palace.add(g); return g; }
// a warm light that comes on when a spot is filled: the Keep relights as you learn
function lamp(g, y, z) { const l = new THREE.PointLight(0xffc27a, 0, 3.6, 2); l.position.set(0, y, z); g.add(l); return l; }

/* ------------------------------------------------------------------ the six spots */
function clock(g) {
  g.add(box(0.62, 1.7, 0.4, darkWood, 0, 0.85, 0.25), box(0.74, 0.52, 0.46, darkWood, 0, 1.96, 0.25), box(0.8, 0.08, 0.5, darkWood, 0, 2.26, 0.25));
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.21, 40), new THREE.MeshBasicMaterial({ map: canvasMap(256, 256, (c, w) => {
    c.fillStyle = '#efe4c8'; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.strokeStyle = '#2a2030'; c.lineWidth = 6;
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; c.beginPath(); c.moveTo(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); c.lineTo(128 + Math.sin(a) * 118, 128 - Math.cos(a) * 118); c.stroke(); }
    c.lineWidth = 9; c.beginPath(); c.moveTo(128, 128); c.lineTo(128, 60); c.moveTo(128, 128); c.lineTo(180, 150); c.stroke();
  }) }));
  face.position.set(0, 1.97, 0.485); g.add(face);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.9), M(0x1c1626, { roughness: 0.3 })); glass.position.set(0, 0.95, 0.452); g.add(glass);
  const pend = new THREE.Group(); pend.position.set(0, 1.36, 0.455); g.add(pend);
  const rod = box(0.02, 0.62, 0.01, brass, 0, -0.31, 0), bob = new THREE.Mesh(new THREE.CircleGeometry(0.08, 24), brass); bob.position.set(0, -0.62, 0.006); pend.add(rod, bob);
  return { update: (t) => { pend.rotation.z = Math.sin(t * 2.2) * 0.22; } };
}
function hearth(g) {
  g.add(box(0.26, 1.1, 0.46, stone, -0.62, 0.55, 0.23), box(0.26, 1.1, 0.46, stone, 0.62, 0.55, 0.23), box(1.66, 0.14, 0.56, stone, 0, 1.17, 0.26), box(1.0, 1.1, 0.06, M(0x0c0a10), 0, 0.55, 0.03), box(1.66, 0.08, 0.8, stone, 0, 0.04, 0.4));
  [-0.12, 0.12].forEach((x, i) => { const log = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 10), M(0x4a2e1a)); log.rotation.z = Math.PI / 2; log.rotation.y = i ? 0.4 : -0.3; log.position.set(x * 0.4, 0.14, 0.22); g.add(log); });
  const embers = makeGlow(0xff7a2a, 0.9, 0.7); embers.position.set(0, 0.22, 0.24); g.add(embers);
  return { update: (t) => { const k = 1 + Math.sin(t * 9) * 0.1 + Math.sin(t * 5.3) * 0.08; embers.material.opacity = 0.6 * k; } };
}
function door(g) {
  const planks = M(0x6a4428, { map: canvasMap(256, 512, (c, w, h) => {
    c.fillStyle = '#6e4628'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2e1a0c'; c.lineWidth = 6;
    for (let x = 64; x < w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    c.lineWidth = 14; [110, 400].forEach((y) => { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); });
  }) });
  g.add(box(1.0, 2.1, 0.08, planks, 0, 1.05, 0.08), box(0.1, 2.2, 0.14, darkWood, -0.55, 1.1, 0.08), box(0.1, 2.2, 0.14, darkWood, 0.55, 1.1, 0.08), box(1.2, 0.1, 0.14, darkWood, 0, 2.2, 0.08));
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), brass); knob.position.set(0.36, 1.05, 0.16); g.add(knob);
}
function chair(g) {
  const velvet = M(0x7a2a3a, { roughness: 0.95 });
  g.add(box(0.84, 0.2, 0.7, velvet, 0, 0.46, 0.5), box(0.84, 0.9, 0.16, velvet, 0, 0.98, 0.18), box(0.14, 0.3, 0.72, velvet, -0.46, 0.66, 0.5), box(0.14, 0.3, 0.72, velvet, 0.46, 0.66, 0.5));
  [[-0.36, 0.2], [0.36, 0.2], [-0.36, 0.8], [0.36, 0.8]].forEach(([x, z]) => g.add(box(0.07, 0.36, 0.07, darkWood, x, 0.18, z)));
}
function stairs(g) {
  for (let k = 0; k < 5; k++) { const h = 0.2 * (k + 1); g.add(box(0.42, h, 0.6, wood, -0.9 + k * 0.42, h / 2, 0.38)); }
  const rail = box(2.2, 0.05, 0.05, darkWood, 0, 1.25, 0.66); rail.rotation.z = Math.atan2(0.8, 1.68); g.add(rail);
  [-0.9, 0, 0.9].forEach((x, k) => g.add(box(0.04, 0.85, 0.04, darkWood, x, 0.2 * (k * 2 + 1) + 0.42, 0.66)));
}
function windowSpot(g) {
  const sky = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, map: canvasMap(256, 360, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2c3a7a'); gr.addColorStop(1, '#7c8ccc'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fbf3d8'; c.beginPath(); c.arc(170, 80, 34, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(Math.random() * w, Math.random() * h * 0.7, Math.random() * 1.6, 0, 7); c.fill(); }
  }) });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.5), sky); pane.position.set(0, 1.55, 0.05); g.add(pane);
  g.add(box(1.24, 0.07, 0.07, darkWood, 0, 1.55, 0.08), box(0.07, 1.6, 0.07, darkWood, 0, 1.55, 0.08), box(1.3, 0.08, 0.34, stone, 0, 0.78, 0.15));
  g.add(box(1.24, 0.08, 0.1, darkWood, 0, 2.32, 0.08), box(0.08, 1.6, 0.1, darkWood, -0.6, 1.55, 0.08), box(0.08, 1.6, 0.1, darkWood, 0.6, 1.55, 0.08));
  const glow = makeGlow(0x9aa8ff, 1.8, 0.25); glow.position.set(0, 1.55, 0.3); g.add(glow);
}

/* ------------------------------------------------------------------ the keepsakes */
function strip(g) {
  const tex = canvasMap(1024, 64, (c, w, h) => {
    c.fillStyle = '#f4efe2'; c.fillRect(0, 0, w, h); c.lineWidth = 2;
    ['#3a6fd8', '#c0392b', '#2a2030'].forEach((col, k) => { c.strokeStyle = col; c.beginPath(); for (let x = 0; x <= w; x += 4) { const y = 12 + k * 18 + Math.sin(x * (0.05 + k * 0.04)) * (k === 0 && x % 300 < 120 ? 7 : 2); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); });
  });
  tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(4, 1);
  const N = 240, turns = 3.2, y0 = 0.35, y1 = 1.55, wd = 0.11, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = t * turns * Math.PI * 2, y = y0 + (y1 - y0) * t, x = Math.cos(a) * 0.4, z = 0.25 + Math.sin(a) * 0.3;
    pos.push(x, y, z, x, y + wd, z); uv.push(t, 0, t, 1);
    if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.9 })); g.add(m);
  return { update: (t) => { m.rotation.y = Math.sin(t * 0.8) * 0.06; } };
}
function cheese(g) {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 20, 1, false, 0, Math.PI / 3), M(0xf2c94c, { roughness: 0.6 })); g.add(c);
  let a = 0;
  return { update: (t, dt) => { const sp = 1.5 + ((t * 0.5) % 4); a += dt * sp; c.position.set(Math.cos(a) * 0.55, 0.14, 0.42 + Math.sin(a) * 0.22); c.rotation.y = -a; } };
}
function collar(g) {
  const h = new THREE.Group(); h.position.set(0.36, 1.03, 0.2); g.add(h);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.028, 10, 32), M(0xc0392b, { roughness: 0.6 })); ring.position.y = -0.1; h.add(ring);
  const plate = box(0.11, 0.15, 0.025, M(0xf2ede0), 0, -0.29, 0.01), tog = box(0.03, 0.06, 0.04, M(0x2a2030), 0, -0.27, 0.03); tog.rotation.x = 0.4; h.add(plate, tog);
  return { update: (t) => { h.rotation.z = Math.sin(t * 1.3) * 0.12; } };
}
function shadow(g) {
  const dark = new THREE.MeshBasicMaterial({ color: 0x06040c, transparent: true, opacity: 0.88 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.62, 18), dark); body.position.set(0, 0.86, 0.38);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 14), dark); head.position.set(0, 1.3, 0.36);
  const eyes = [-0.05, 0.05].map((x) => { const e = makeGlow(0xd8d4ff, 0.07, 0.9); e.position.set(x, 1.32, 0.5); return e; });
  g.add(body, head, ...eyes);
  return { update: (t) => { const dx = Math.sin(t * 0.9) * 0.02; eyes[0].position.x = -0.05 + dx; eyes[1].position.x = 0.05 + dx; } };
}
function shoe(g) {
  const s = new THREE.Group(); g.add(s);
  const sole = box(0.34, 0.05, 0.13, M(0xf2ede0), 0, 0.025, 0), upper = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(0x3a6fd8));
  upper.scale.set(0.34, 0.2, 0.13); upper.position.y = 0.05; const stripe = box(0.14, 0.02, 0.135, M(0xf2c94c), -0.02, 0.09, 0); s.add(sole, upper, stripe);
  return { update: (t) => { const k = (Math.sin(t * 2.4) + 1) / 2; s.position.set(-0.06 + k * 0.08, 0.6 + k * 0.1, 0.38); s.rotation.z = 0.15 + k * 0.25; } };
}
function eye(g) {
  const e = new THREE.Group(); e.position.set(0, 1.55, 0.3); g.add(e);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.34, 28, 20), M(0xf6f2ea, { roughness: 0.4 })); e.add(ball);
  const iris = new THREE.Mesh(new THREE.CircleGeometry(0.15, 28), M(0x3a5aa0)), pupil = new THREE.Mesh(new THREE.CircleGeometry(0.07, 20), M(0x05040a));
  iris.position.z = 0.335; pupil.position.z = 0.337; const look = new THREE.Group(); look.add(iris, pupil); e.add(look);
  return { update: (t) => { const ph = Math.floor(t / 0.7) % 4; look.rotation.y += ((ph % 2 ? 0.5 : -0.5) - look.rotation.y) * 0.2; } };
}
// the practice: a key on the doormat, a candle on the bench, a feather on the coat hook
function doormat(g) { g.add(box(1.0, 0.03, 0.6, M(0x8a5a3a, { map: canvasMap(128, 64, (c, w, h) => { c.fillStyle = '#8a5a3a'; c.fillRect(0, 0, w, h); c.fillStyle = '#5a3420'; for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 8, h); }) }), 0, 0.015, 0.7)); }
function bench(g) { g.add(box(1.0, 0.08, 0.36, wood, 0, 0.45, 0.4)); [-0.42, 0.42].forEach((x) => g.add(box(0.08, 0.42, 0.3, wood, x, 0.21, 0.4))); }
function hookBoard(g) { g.add(box(0.7, 0.14, 0.04, wood, 0, 1.65, 0.06)); [-0.2, 0.2].forEach((x) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 8), brass); p.rotation.x = Math.PI / 2; p.position.set(x, 1.62, 0.14); g.add(p); }); }
function key(g) {
  const k = new THREE.Group(); k.position.set(0, 0.05, 0.7); k.rotation.x = -Math.PI / 2; g.add(k);
  const iron = M(0x5a5a66, { metalness: 0.5, roughness: 0.5 });
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 8, 24), iron); bow.position.x = -0.28;
  k.add(bow, box(0.4, 0.035, 0.035, iron, 0, 0, 0), box(0.04, 0.08, 0.035, iron, 0.16, -0.05, 0), box(0.04, 0.06, 0.035, iron, 0.08, -0.04, 0));
  return { update: (t) => { k.position.y = 0.05 + Math.abs(Math.sin(t * 1.6)) * 0.03; } };
}
function candleProp(g) {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.26, 12), M(0xefe4cc, { emissive: 0x6a3a10, emissiveIntensity: 0.4 })); c.position.set(0.1, 0.62, 0.4);
  const drip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.4, 8), M(0xefe4cc)); drip.position.set(0.1, 0.3, 0.6);
  const f = makeGlow(0xffb050, 0.35, 0.95); f.position.set(0.1, 0.82, 0.4); g.add(c, drip, f);
  return { update: (t) => f.scale.setScalar(0.35 * (1 + Math.sin(t * 11) * 0.08)) };
}
function feather(g) {
  const tex = canvasMap(64, 256, (c, w, h) => {
    c.fillStyle = 'rgba(0,0,0,0)'; c.fillRect(0, 0, w, h); c.fillStyle = '#2e8a6a'; c.beginPath(); c.ellipse(32, 120, 26, 116, 0, 0, 7); c.fill();
    c.fillStyle = '#1f4fa0'; c.beginPath(); c.ellipse(32, 60, 16, 22, 0, 0, 7); c.fill(); c.fillStyle = '#e8c47a'; c.beginPath(); c.ellipse(32, 60, 8, 11, 0, 0, 7); c.fill();
    c.strokeStyle = '#f2ede0'; c.lineWidth = 2; c.beginPath(); c.moveTo(32, 30); c.lineTo(32, 256); c.stroke();
  });
  const f = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.56), new THREE.MeshStandardMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, roughness: 0.8 }));
  const h = new THREE.Group(); h.position.set(-0.2, 1.62, 0.18); f.position.y = -0.28; h.add(f); g.add(h);
  return { update: (t) => { h.rotation.z = Math.sin(t * 1.7) * 0.15; } };
}

/* ------------------------------------------------------------------ build */
const FURN = { sleeplab: clock, replay: hearth, cats: door, paralysis: chair, threat: stairs, lucid: windowSpot };
const PROP = { sleeplab: strip, replay: cheese, cats: collar, paralysis: shadow, threat: shoe, lucid: eye, key, candle: candleProp, feather };
const PRAC = { key: doormat, candle: bench, feather: hookBoard };
export const SPOTS = {}; // id -> { b, furn, prop, light, cloth }
const updaters = [];
function add(id, b, makeFurn, cloth) {
  const furn = bay(b), propG = bay(b); const u = makeFurn(furn); if (u) updaters.push([furn, u.update]);
  const p = PROP[id](propG); if (p) updaters.push([propG, p.update]);
  const light = cloth && BAY_OF[id] != null ? lamp(furn, 1.9, 1.0) : null;
  SPOTS[id] = { b, furn, prop: propG, light, cloth }; furn.visible = false; propG.visible = false;
}
if (JOURNEY) {
  Object.entries(BAY_OF).forEach(([id, i]) => add(id, DOOR_B[i], FURN[id], cloths[i]));
  Object.entries(PRAC_BAY).forEach(([id, i]) => add(id, BAYS[i], PRAC[id], cloths[i]));
  palaceUpdates.push((t, dt) => updaters.forEach(([g, f]) => { if (g.visible) f(t, dt); }));
  afterDoorways.push(() => syncSpots(load()));
}

// a spot shows its furniture (its cloth lifted) and, if asked, its keepsake
export function showSpot(id, furn, prop) {
  const S = SPOTS[id]; if (!S) return;
  S.furn.visible = !!furn; S.prop.visible = !!prop; if (S.cloth) S.cloth.visible = !furn; if (S.light) S.light.intensity = furn ? 0.5 : 0;
}
// where to stand to look at a spot
// on a wide screen the Rabbit's panel sits on the right, so the spot is framed left of centre; on a narrow one the panel is below, so the spot sits high
export function spotView(id) {
  const S = SPOTS[id], at = bearingPos(S.b, SPOT_R, LOOK_Y[id]), wide = innerWidth >= 860, tall = innerHeight > innerWidth;
  const dist = (PRAC_BAY[id] != null ? 2.7 : 3.3) * (wide ? 1 : tall ? 1.4 : 1.15);
  const look = at.clone();
  if (wide) look.add(bearingPos(S.b + 90, dist * 0.34)); else look.y -= dist * 0.3;
  return { pos: bearingPos(S.b, SPOT_R - dist, 1.75), look };
}
// the hall as the journey has it: placed spots filled, the practice spots ready once it has been done
export function syncSpots(j, hideProps) {
  if (!JOURNEY) return;
  Object.keys(BAY_OF).forEach((id) => { const on = j.placed.some((p) => p.scene === id); showSpot(id, on, on && !hideProps); });
  Object.keys(PRAC_BAY).forEach((id) => showSpot(id, true, false));
}
