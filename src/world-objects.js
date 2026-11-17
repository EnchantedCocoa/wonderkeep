// 여러 월드에서 다시 쓰는 3D 오브젝트
import { lathe } from './palace-scene.js';
import { flat, put, v3, wBasic, wGroup, wMat } from './world-kit.js';
import { redFigureTex } from './world-textures.js';

/* ------------------------------------------------------------------ reusable objects */
export function greekTemple(s) {
  const t = new THREE.Group(), stone = wMat(0xeee4cf, { roughness: 0.75 }), shadeM = wMat(0xb9ab8e, { roughness: 0.9 });
  [[4.6, 3.0], [4.3, 2.7], [4.0, 2.4]].forEach(([w, d], k) => put(t, new THREE.BoxGeometry(w, 0.16, d), stone, 0, 0.08 + k * 0.16, 0));
  const y0 = 0.48, ch = 2.1, colGeo = new THREE.CylinderGeometry(0.13, 0.16, ch, 14), capGeo = new THREE.BoxGeometry(0.4, 0.09, 0.4);
  const col = (x, z) => { put(t, colGeo, stone, x, y0 + ch / 2, z); put(t, capGeo, stone, x, y0 + ch + 0.045, z); };
  for (const z of [1.0, -1.0]) [-1.65, -0.99, -0.33, 0.33, 0.99, 1.65].forEach((x) => col(x, z));
  [-0.33, 0.33].forEach((z) => [-1.65, 1.65].forEach((x) => col(x, z)));
  put(t, new THREE.BoxGeometry(2.6, 1.9, 1.3), shadeM, 0, y0 + 0.95, 0);
  const ey = y0 + ch + 0.09; put(t, new THREE.BoxGeometry(4.0, 0.36, 2.4), stone, 0, ey + 0.18, 0);
  const tri = new THREE.Shape([new THREE.Vector2(-2.05, 0), new THREE.Vector2(2.05, 0), new THREE.Vector2(0, 0.62)]);
  put(t, new THREE.ExtrudeGeometry(tri, { depth: 2.5, bevelEnabled: false }), stone, 0, ey + 0.36, -1.25);
  t.scale.setScalar(s); return t;
}
export function bigEye(s) {
  const e = new THREE.Group();
  put(e, new THREE.SphereGeometry(1, 32, 20), wMat(0xf7f2ea, { roughness: 0.3 })).scale.set(1, 0.6, 0.5);
  const iris = wGroup(e, 0, -0.04, 0.5);
  put(iris, new THREE.CircleGeometry(0.27, 32), wMat(0x3f74c2, { roughness: 0.35, emissive: 0x10264a, emissiveIntensity: 0.5 }), 0, 0, 0.004);
  put(iris, new THREE.RingGeometry(0.24, 0.27, 32), wBasic(0x1c2a4a), 0, 0, 0.006);
  put(iris, new THREE.CircleGeometry(0.12, 24), wBasic(0x07070c), 0, 0, 0.008);
  put(iris, new THREE.CircleGeometry(0.04, 12), wBasic(0xffffff), 0.08, 0.08, 0.01);
  put(e, new THREE.SphereGeometry(1.04, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.36), wMat(0xc98f7a, { roughness: 0.6, side: THREE.DoubleSide })).scale.set(1, 0.62, 0.53);
  const lashM = wBasic(0x231814);
  for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.225; const l = put(e, new THREE.BoxGeometry(0.025, 0.22, 0.025), lashM, Math.sin(a) * 0.86, 0.36, Math.cos(a) * 0.46); l.rotation.z = -a * 0.7; l.rotation.x = 0.6; }
  e.scale.setScalar(s); e.userData.iris = iris; return e;
}
export function dartEye(eye, t) { const ir = eye.userData.iris; ir.position.x = Math.tanh(Math.sin(t * 2.3) * 5 + Math.sin(t * 0.9 + 1) * 2) * 0.24; ir.position.y = -0.04 + Math.sin(t * 1.3) * 0.03; }
export function island(g, x, y, z, r, grass) {
  const i = wGroup(g, x, y, z);
  put(i, new THREE.ConeGeometry(r, r * 1.1, 9, 2), wMat(0x6e5d86, { flatShading: true, roughness: 0.95 }), 0, -r * 0.55 - 0.1, 0).rotation.x = Math.PI;
  put(i, new THREE.CylinderGeometry(r, r * 0.97, 0.2, 28), wMat(grass, { roughness: 0.95 }), 0, -0.1, 0);
  return i;
}
export function bedWithSleeper(g, x, z, o = {}) {
  const b = wGroup(g, x, 0, z);
  const wood = wMat(o.frame || 0x5b4636), sheet = wMat(o.sheet || 0xe8e4dc), blanket = wMat(o.blanket || 0x5a6f9c), skin = wMat(0xd9a487, { roughness: 0.6, emissive: 0x3a2018, emissiveIntensity: 0.25 }), hair = wMat(o.hair || 0x4a3020);
  const frame = [put(b, new THREE.BoxGeometry(2.1, 0.42, 1.1), wood, 0, 0.21, 0), put(b, new THREE.BoxGeometry(0.08, 1.0, 1.1), wood, -1.06, 0.5, 0)]; // a model can replace these
  put(b, new THREE.BoxGeometry(2.0, 0.2, 1.0), sheet, 0, 0.52, 0);
  // a soft pillow, dented where the head rests
  const pillow = put(b, new THREE.SphereGeometry(1, 24, 12), sheet, -0.78, 0.66, 0); pillow.scale.set(0.24, 0.075, 0.4);
  // the body as a shape under the blanket: shoulders, chest, hips, two legs, the feet lifting the cover at the end
  const blob = (x, y, zz, sx, sy, sz) => { const m = put(b, new THREE.SphereGeometry(1, 20, 12), blanket, x, y, zz); m.scale.set(sx, sy, sz); return m; };
  const chest = new THREE.Group(); chest.position.set(-0.22, 0.66, 0); b.add(chest);
  // kept below the face, so the head rests on the pillow instead of sinking behind the chest
  [[-0.2, 0.0, 0, 0.2, 0.08, 0.25], [0.06, 0.0, 0, 0.26, 0.075, 0.23]].forEach(([cx, cy, cz, sx, sy, sz]) => { const m = put(chest, new THREE.SphereGeometry(1, 20, 12), blanket, cx, cy, cz); m.scale.set(sx, sy, sz); });
  blob(0.22, 0.65, 0, 0.26, 0.065, 0.22);
  blob(0.58, 0.645, 0, 0.36, 0.05, 0.19); // the legs together, tapering to the feet
  [-0.07, 0.07].forEach((zz) => blob(0.9, 0.67, zz, 0.06, 0.055, 0.055));
  put(b, new THREE.BoxGeometry(1.5, 0.04, 1.06), blanket, 0.22, 0.63, 0); // the blanket's flat edges hang to the sides
  put(b, new THREE.BoxGeometry(0.1, 0.045, 1.07), sheet, -0.5, 0.66, 0); // the sheet turned down over its top
  // the sleeper: lying on the back, face up, the top of the head toward the headboard
  const head = new THREE.Group(); head.position.set(-0.72, 0.79, 0.01); head.rotation.x = o.turnHead ?? 0.75; b.add(head); // turned on the pillow toward the room (+z), so the face can be seen
  put(head, new THREE.SphereGeometry(0.12, 24, 16), skin).scale.set(1.05, 0.85, 0.72);
  const hairCap = put(head, new THREE.SphereGeometry(0.127, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), hair); hairCap.scale.set(1.05, 0.88, 0.76); hairCap.rotation.z = Math.PI * 0.66; // over the back and top of the head, clear of the brows
  const dark = wMat(0x3a2418, { roughness: 0.8 }), lip = wMat(0xa8645a, { roughness: 0.6 }), blush = wMat(0xe0a090, { roughness: 0.7, transparent: true, opacity: 0.45 });
  // the face, drawn on the head's surface: y at (x, z) on the head's ellipsoid, plus a lift
  const surf = (x, zz, up = 0) => 0.102 * Math.sqrt(Math.max(0, 1 - (x / 0.126) ** 2 - (zz / 0.0864) ** 2)) + up;
  const line = (pts, r, m) => put(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([px, pz, up]) => v3(px, surf(px, pz, up), pz))), 12, r, 5), m);
  [-1, 1].forEach((s) => {
    line([[-0.002, s * 0.017, 0.004], [0.004, s * 0.03, 0.005], [-0.002, s * 0.043, 0.003]], 0.003, dark); // closed eyes: a lash line curving toward the cheek
    line([[-0.03, s * 0.014, 0.003], [-0.037, s * 0.03, 0.004], [-0.031, s * 0.047, 0.002]], 0.0045, dark); // the brows, arched
    const ch = put(head, new THREE.SphereGeometry(0.018, 12, 8), blush, 0.035, surf(0.035, s * 0.05) - 0.008, s * 0.05); ch.scale.set(1, 0.4, 1); // a little colour in the cheeks
  });
  const bridge = put(head, new THREE.SphereGeometry(1, 16, 10), skin, 0.025, surf(0.025, 0) + 0.006, 0); bridge.scale.set(0.028, 0.012, 0.009); // the nose: a ridge down from the brows
  put(head, new THREE.SphereGeometry(0.012, 14, 10), skin, 0.048, surf(0.048, 0) + 0.008, 0).scale.set(1, 0.9, 1.3); // and its tip
  line([[0.078, -0.017, 0.001], [0.081, 0, 0.003], [0.078, 0.017, 0.001]], 0.0035, lip); // the mouth, shut, a soft line
  [-1, 1].forEach((s) => { const ear = put(head, new THREE.SphereGeometry(0.024, 12, 8), skin, -0.005, 0.0, s * 0.085); ear.scale.set(1, 1.2, 0.45); });
  put(b, new THREE.CylinderGeometry(0.04, 0.045, 0.1, 12), skin, -0.6, 0.71, 0).rotation.z = Math.PI / 2; // the neck, mostly under the sheet
  // one arm resting on the blanket, in a pyjama sleeve, the hand open
  const sleeve = wMat(o.sleeve || 0x8a9cc4, { roughness: 0.8 });
  const arm = (from, to, r, m) => { const d = to.clone().sub(from), c = put(b, new THREE.CylinderGeometry(r, r, d.length(), 12), m, ...from.clone().add(to).multiplyScalar(0.5).toArray()); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); put(b, new THREE.SphereGeometry(r, 12, 8), m, ...to.toArray()); return c; };
  const shoulder = new THREE.Vector3(-0.44, 0.7, 0.22), elbow = new THREE.Vector3(-0.16, 0.72, 0.26), wrist = new THREE.Vector3(0.06, 0.73, 0.15);
  put(b, new THREE.SphereGeometry(0.05, 12, 8), sleeve, ...shoulder.toArray()); arm(shoulder, elbow, 0.045, sleeve); arm(elbow, wrist, 0.04, sleeve);
  const hand = put(b, new THREE.SphereGeometry(0.04, 12, 8), skin, 0.1, 0.73, 0.13); hand.scale.set(1.3, 0.55, 0.9);
  // breathing: the chest rises and falls; amt is how much, speed how fast
  const breathe = (t, amt = 0.05, speed = 1.4) => { chest.scale.y = 1 + amt * Math.sin(t * speed); };
  return { group: b, body: chest, head, breathe, frame };
}
export function amphora(s, tex) {
  const a = new THREE.Group();
  const prof = [[0.001, 0], [0.11, 0], [0.12, 0.03], [0.08, 0.07], [0.15, 0.18], [0.21, 0.34], [0.22, 0.46], [0.18, 0.6], [0.1, 0.7], [0.075, 0.78], [0.09, 0.84], [0.1, 0.87], [0.001, 0.87]];
  put(a, lathe(prof, 40), wMat(0xffffff, { map: tex || redFigureTex(), roughness: 0.45 }));
  const hm = wMat(0x1a120e, { roughness: 0.5 });
  [-1, 1].forEach((sd) => { put(a, new THREE.TorusGeometry(0.07, 0.016, 8, 16, Math.PI), hm, sd * 0.13, 0.73, 0).rotation.z = sd > 0 ? -Math.PI / 2 : Math.PI / 2; });
  a.scale.setScalar(s); return a;
}
export function meltingClock(r, mode, tex) {
  const geo = new THREE.PlaneGeometry(2 * r, 2 * r, 28, 28), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), d = mode === 'hang' ? Math.abs(x) : Math.max(0, x), f = Math.pow(d / r, 1.8);
    p.setZ(i, -f * r * (mode === 'hang' ? 1.6 : 1.3)); p.setX(i, x * (1 - 0.3 * f)); p.setY(i, y * (1 + 0.12 * f));
  }
  geo.computeVertexNormals();
  return flat(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5 })));
}
export function seahorse(m) {
  const s = new THREE.Group();
  const pts = [v3(0, 0.95, 0), v3(0.12, 0.82, 0), v3(0.14, 0.62, 0), v3(0.08, 0.42, 0), v3(-0.04, 0.27, 0), v3(-0.06, 0.14, 0), v3(0.04, 0.06, 0), v3(0.12, 0.12, 0), v3(0.08, 0.2, 0)];
  put(s, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.slice(0, 5)), 24, 0.085, 10), m);
  put(s, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.slice(4)), 24, 0.04, 8), m);
  put(s, new THREE.SphereGeometry(0.12, 16, 12), m, 0.1, 0.62, 0).scale.set(1, 1.4, 0.8);
  put(s, new THREE.SphereGeometry(0.1, 16, 12), m, 0.02, 1.0, 0);
  put(s, new THREE.CylinderGeometry(0.028, 0.035, 0.22, 8), m, 0.13, 0.95, 0).rotation.z = 1.15;
  put(s, new THREE.ConeGeometry(0.05, 0.12, 6), m, -0.01, 1.1, 0);
  put(s, new THREE.CircleGeometry(0.11, 12, 0, Math.PI), wMat(0x8a5a2a, { metalness: 0.3, roughness: 0.5, side: THREE.DoubleSide }), -0.02, 0.6, 0).rotation.z = Math.PI / 2;
  put(s, new THREE.SphereGeometry(0.022, 8, 6), wBasic(0x111111), 0.06, 1.02, 0.08);
  return s;
}
