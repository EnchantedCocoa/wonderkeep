import { makeGlow } from '../textures.js';
import { W, archFrameShape } from '../palace-scene.js';
import { archShape, canvasTex, flat, put, skyDome, v3, wBasic, wGroup, wMat } from '../world-kit.js';
import { gardenTex, larariumTex, mosaicTex, planksTex, pompeianTex, waterTex } from '../world-textures.js';
import { amphora, seahorse } from '../world-objects.js';
import { portal } from '../worlds.js';

// the trial's route through the atrium, in walking order: name, then where an object rests
const STOPS = [['the door', 4.2, 0, -7.6], ['the pool', 0.8, 0.2, -5.55], ['the column', -1.45, 0, -6.4], ['the shrine', -4.9, 0, -7.4], ['the couch', -3.4, 0.45, -9.25]];
let L = null; // what the interaction moves: the stops and the five things

// five small things to remember, built from primitives; each group is named for the answer buttons
function makeThings(bronze) {
  const mk = (name, build) => { const o = new THREE.Group(); o.name = name; build(o); o.traverse((m) => { if (m.isMesh) m.castShadow = true; }); o.visible = false; return o; };
  const red = wMat(0xb8322a, { roughness: 0.5 }), leaf = wMat(0x4f8a3a), blue = wMat(0x3d6fb0, { roughness: 0.4 }), silver = wMat(0xc8ccd2, { metalness: 0.5, roughness: 0.35 });
  return [
    mk('an apple', (o) => { put(o, new THREE.SphereGeometry(0.17, 20, 14), red, 0, 0.17, 0).scale.set(1, 0.9, 1); put(o, new THREE.CylinderGeometry(0.012, 0.012, 0.1, 6), wMat(0x4a3020), 0, 0.36, 0); put(o, new THREE.SphereGeometry(0.05, 8, 6), leaf, 0.05, 0.36, 0).scale.set(1, 0.3, 0.6); }),
    mk('a key', (o) => { put(o, new THREE.TorusGeometry(0.09, 0.025, 8, 20), bronze, 0, 0.3, 0); put(o, new THREE.CylinderGeometry(0.022, 0.022, 0.32, 8), bronze, 0, 0.06, 0); put(o, new THREE.BoxGeometry(0.08, 0.04, 0.03), bronze, 0.05, -0.06, 0); put(o, new THREE.BoxGeometry(0.06, 0.035, 0.03), bronze, 0.04, 0.0, 0); o.children.forEach((m) => (m.position.y += 0.12)); }),
    mk('a bell', (o) => { put(o, new THREE.LatheGeometry([[0.2, 0], [0.17, 0.04], [0.12, 0.14], [0.1, 0.26], [0.06, 0.31], [0, 0.32]].map(([x, y]) => new THREE.Vector2(x, y)), 24), wMat(0xc9a040, { metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide }), 0, 0, 0); put(o, new THREE.TorusGeometry(0.04, 0.012, 6, 12), bronze, 0, 0.35, 0); }),
    mk('a cup', (o) => { put(o, new THREE.CylinderGeometry(0.13, 0.09, 0.24, 20, 1, true), wMat(0x3d6fb0, { roughness: 0.4, side: THREE.DoubleSide }), 0, 0.15, 0); put(o, new THREE.CylinderGeometry(0.08, 0.08, 0.03, 16), blue, 0, 0.015, 0); put(o, new THREE.TorusGeometry(0.06, 0.015, 6, 12, Math.PI), blue, 0.13, 0.16, 0).rotation.z = -Math.PI / 2; }),
    mk('a fish', (o) => { put(o, new THREE.SphereGeometry(0.2, 18, 12), silver, 0, 0.14, 0).scale.set(1, 0.5, 0.28); put(o, new THREE.ConeGeometry(0.09, 0.14, 4), silver, -0.25, 0.14, 0).rotation.z = Math.PI / 2; put(o, new THREE.SphereGeometry(0.018, 6, 4), wMat(0x111111), 0.13, 0.17, 0.05); }),
  ];
}

export function build(g) {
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
  // a dining couch against the back wall, the last stop of the route
  const wood = wMat(0x5a3a22), cushion = wMat(0x8a3a2c, { roughness: 0.95 });
  put(g, new THREE.BoxGeometry(2.0, 0.32, 0.8), wood, -3.4, 0.2, -9.25);
  put(g, new THREE.BoxGeometry(1.9, 0.12, 0.74), cushion, -3.4, 0.4, -9.25);
  put(g, new THREE.BoxGeometry(2.0, 0.5, 0.12), wood, -3.4, 0.55, -9.65);
  [-1, 1].forEach((s) => put(g, new THREE.BoxGeometry(0.12, 0.35, 0.8), wood, -3.4 + s * 0.94, 0.5, -9.25));
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => put(g, new THREE.CylinderGeometry(0.04, 0.03, 0.06, 8), bronze, -3.4 + a * 0.9, 0.03, -9.25 + b * 0.32));
  g.add(new THREE.HemisphereLight(0xfff2dc, 0x5a3a2a, 0.7));
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.1); sun.position.set(1.5, 10, -2); sun.target.position.set(0, 0, -4); g.add(sun); g.add(sun.target);
  // the route for the trial: five stops, joined by a dotted line on the floor
  const stops = STOPS.map(([name, x, y, z]) => {
    const ring = flat(put(g, new THREE.CircleGeometry(0.42, 32), wBasic(0xb06a1e, { transparent: true, opacity: 0.85, depthWrite: false }), x, y + 0.02, z));
    const hit = put(g, new THREE.SphereGeometry(0.45, 12, 8), wBasic(0xffffff, { transparent: true, opacity: 0, depthWrite: false }), x, y + 0.25, z);
    const glow = makeGlow(0xffe2a0, 0.9, 0); glow.position.set(x, y + 0.3, z); g.add(glow);
    return { name, at: v3(x, y, z), ring, hit, glow, lv: 0, obj: null };
  });
  const dotM = wBasic(0x9a5a20, { transparent: true, opacity: 0.6, depthWrite: false });
  for (let k = 0; k < stops.length - 1; k++) {
    const a = stops[k].at, b = stops[k + 1].at, n = Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 0.45);
    for (let i = 1; i < n; i++) flat(put(g, new THREE.CircleGeometry(0.08, 10), dotM, a.x + ((b.x - a.x) * i) / n, 0.015, a.z + ((b.z - a.z) * i) / n));
  }
  L = { g, stops, things: makeThings(bronze) }; L.things.forEach((o) => g.add(o));
  W.updates.push((t, dt) => {
    stops.forEach((s) => { s.lv += ((s.on ? 1 : 0) - s.lv) * Math.min(1, dt * 6); s.ring.material.opacity = 0.75 + s.lv * 0.25; s.ring.scale.setScalar(1 + s.lv * (0.25 + 0.08 * Math.sin(t * 5))); s.glow.material.opacity = s.lv * 0.55; });
    L.things.forEach((o) => { if (o.userData.held) { o.position.y = 1.3 + Math.sin(t * 2.4) * 0.06; o.rotation.y = t * 0.8; } else if (o.userData.to) o.position.lerp(o.userData.to, Math.min(1, dt * 7)); });
  });
  portal(g, 'replay', sh, { at: v3(1.1, 1.05, -2.9), r: 0.65 });
  portal(g, 'temples', lar, { at: v3(-5.85, 1.6, -7.4), r: 0.8 });
  return { look: v3(0, 1.7, -7), fog: [0x6a5040, 30, 90], bg: 0xa8c8e8 };
}

/* ------------------------------------------------------------------ the interaction: leave five things along the route, then walk it and name them */
const cap = (s) => s[0].toUpperCase() + s.slice(1);
export function interaction(ctx) {
  const order = L.things.slice().sort(() => Math.random() - 0.5); // a new order every visit
  const names = L.things.map((o) => o.name); // the answer buttons keep one fixed order
  let k = 0, phase = 'place', right = 0, auto = false, gone = false, asking = false; const timers = [];
  const later = (f, ms) => timers.push(setTimeout(() => { if (!gone) f(); }, ctx.reduceMotion ? Math.min(ms, 150) : ms));
  L.things.forEach((o) => { o.visible = false; o.userData.held = false; o.userData.to = null; });
  L.stops.forEach((s) => { s.obj = null; s.on = false; s.ring.material.color.set(0xb06a1e); });
  const box = document.createElement('div'); box.className = 'pad'; box.setAttribute('role', 'group'); ctx.addControl(box);
  const buttons = (list) => box.replaceChildren(...list.map(([label, fn, aria]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn quiet'; b.textContent = label; if (aria) b.setAttribute('aria-label', aria); b.addEventListener('click', fn); return b; }));
  const light = (i) => L.stops.forEach((s, j) => (s.on = j === i));
  // one thing at a time floats over the pool; you leave it at the glowing stop
  function offer() {
    const o = order[k]; o.visible = true; o.userData.held = true; o.userData.to = null; o.position.set(0, 1.3, -4); light(k);
    ctx.setHint(`${cap(o.name)}. Leave it at ${L.stops[k].name}: click the glowing spot, or press Enter.`);
    box.setAttribute('aria-label', 'Place the object'); buttons([[`Leave it at ${L.stops[k].name}`, place]]);
    if (auto) later(place, 500);
  }
  function place() {
    if (phase !== 'place' || !order[k] || !order[k].userData.held) return; // only once the next thing is showing
    const o = order[k], s = L.stops[k]; o.userData.held = false; o.rotation.y = 0.5; o.userData.to = s.at.clone(); s.obj = o;
    ctx.setHint(`${cap(o.name)} at ${s.name}.`); k++; buttons([]);
    if (k < STOPS.length) later(offer, 700); else { phase = 'wait'; later(hide, 1800); }
  }
  // the things vanish; then the route lights up one stop at a time
  function hide() {
    light(-1); L.things.forEach((o) => (o.visible = false));
    ctx.setHint('They are gone. Now walk the route in your mind.');
    later(() => { phase = 'name'; k = 0; ask(); }, auto ? 800 : 2200);
  }
  function ask() {
    asking = true; light(k); ctx.setHint(`What did you leave at ${L.stops[k].name}? Pick one, or press 1 to 5.`);
    box.setAttribute('aria-label', 'Name the object');
    buttons(names.map((n, i) => [`${i + 1} ${n.split(' ')[1]}`, () => answer(i), n]));
    if (auto) later(() => answer(names.indexOf(L.stops[k].obj.name)), 500);
  }
  function answer(i) {
    if (phase !== 'name' || !asking) return; asking = false;
    const s = L.stops[k], ok = names[i] === s.obj.name; if (ok) right++;
    s.obj.visible = true; s.ring.material.color.set(ok ? 0x3f9a4a : 0xc0402a);
    k++; buttons([]);
    if (k < STOPS.length) { later(ask, 700); return; }
    phase = 'done'; light(-1); L.stops.forEach((st) => (st.on = true));
    ctx.setHint(`You named ${right} of ${STOPS.length}.`);
    later(() => ctx.onDone(`You named ${right} of ${STOPS.length} things at their places after one look, by walking the route in your mind.`), 1800);
  }
  const onKey = (e) => {
    if (e.target.closest && e.target.closest('input,textarea,select,button')) return;
    if (phase === 'place' && e.key === 'Enter') { e.preventDefault(); place(); }
    if (phase === 'name' && /^[1-5]$/.test(e.key)) { e.preventDefault(); answer(+e.key - 1); }
  };
  window.addEventListener('keydown', onKey);
  L.stops.forEach((s, j) => ctx.pick(s.hit, { tip: cap(s.name.replace('the ', '')), click: () => { if (phase === 'place' && j === k) place(); } }));
  offer();
  return {
    showMe() { auto = true; if (phase === 'place') place(); else if (phase === 'name' && asking) answer(names.indexOf(L.stops[k].obj.name)); },
    dispose() { gone = true; timers.forEach(clearTimeout); window.removeEventListener('keydown', onKey); box.remove(); },
  };
}
