/* ================================================================== WORLDS: every idea is a place you stand in */
const world = new THREE.Group(); world.visible = false; scene.add(world);
const worldPick = [];
let W = null, vrPanel = null;
const WORLD_EYE = new THREE.Vector3(0, 1.6, 0);
const SHARED_TEX = new Set([glowTexture, dotTexture, questionTex]);
const PLACES = {
  root: 'Somewhere between waking and sleep',
  rem: 'A sleep lab, 4:10 a.m.',
  paralysis: 'A bedroom, 3:07 a.m.',
  nightmare: 'The Royal Academy, London, 1782',
  surreal: 'A Catalan shore, as Dalí dreamed it',
  replay: 'Inside a rat’s maze, after lights-out',
  loci: 'A Roman house, where orators stored their speeches',
  threat: 'A forest at night',
  lucid: 'Above the clouds, inside a lucid dream',
  temples: 'The sanctuary of Asclepius at Epidaurus, 4th century BCE',
};
const TEASE = {
  'root>rem': 'An eye, darting back and forth behind its lid.',
  'root>replay': 'A tiny maze. A light keeps running the same route.',
  'root>threat': 'Something in that tree is watching you.',
  'root>temples': 'A small temple where people went to sleep on purpose.',
  'rem>paralysis': 'The sleeper hasn’t moved a muscle in twenty minutes.',
  'rem>lucid': 'The eye trace just jumped: left, right, left, right.',
  'rem>replay': 'A lab rat, also fast asleep.',
  'paralysis>nightmare': 'A painting of exactly this feeling.',
  'paralysis>lucid': 'Read the clock, look away, read it again. Did the time change?',
  'nightmare>surreal': 'An easel. The clock on it is starting to melt.',
  'nightmare>temples': 'A Greek vase. The figure on it is asleep in a temple.',
  'surreal>replay': 'A labyrinth in the sand. A light keeps running it.',
  'surreal>lucid': 'A lightbulb on impossibly long legs. Would you notice you were dreaming?',
  'replay>loci': 'An archway at the end of the maze. The brain region that maps mazes also helps memory champions.',
  'replay>threat': 'Two huge eyes, watching over the maze wall.',
  'loci>replay': 'A bronze seahorse. The brain’s memory hub, the hippocampus, is named after one.',
  'loci>temples': 'A household shrine. Some Greeks went further and slept in temples.',
  'threat>rem': 'A tent, softly lit. Someone inside is fast asleep.',
  'threat>lucid': 'A lantern. What if you could turn and face whatever is chasing you?',
  'lucid>rem': 'A giant eye, darting left and right.',
  'lucid>temples': 'A temple, floating on a cloud.',
  'temples>nightmare': 'A curtain stirring in the dark. Not every dream that visits is kind.',
  'temples>threat': 'A snake coiled by the steps, sacred to Asclepius.',
};

/* ------------------------------------------------------------------ world helpers */
function seeded(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
let RNG = Math.random;
const rnd = (a, b) => a + RNG() * (b - a);
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const wMat = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.85, metalness: 0 }, o || {}));
const wBasic = (color, o) => new THREE.MeshBasicMaterial(Object.assign({ color }, o || {}));
function put(parent, geo, m, x, y, z) { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); parent.add(o); return o; }
function wGroup(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); parent.add(g); return g; }
function flat(mesh) { mesh.rotation.x = -Math.PI / 2; return mesh; }
function canvasTex(w, h, draw, repeat) { const c = makeCanvas(w, h); draw(c.getContext('2d'), w, h); return texFrom(c, repeat); }
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16), k = (v) => Math.round(clamp(f < 0 ? v * (1 + f) : v + (255 - v) * f, 0, 255));
  return `rgb(${k(n >> 16)},${k((n >> 8) & 255)},${k(n & 255)})`;
}
function softBlob(c, x, y, r, col) { const rg = c.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.fillRect(x - r, y - r, r * 2, r * 2); }
function noiseTex(base, o = {}) {
  const S = o.size || 512;
  return canvasTex(S, S, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    (o.blobs || []).forEach(([col, n, r0, r1]) => { for (let i = 0; i < n; i++) { const x = rnd(0, w), y = rnd(0, h), r = rnd(r0, r1); for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) softBlob(c, x + dx, y + dy, r, col); } });
    if (o.extra) o.extra(c, w, h);
    if (o.speck) speckle(c, w, h, o.speck[0], o.speck[1], o.speck[2], o.speck[3]);
  }, o.repeat);
}
function makePlaque(text, action, width) {
  const { tex, aspect } = labelTexture(text, { fontSize: 54, bg: 'rgba(247,240,224,0.97)', fg: '#2a2546', stroke: 'rgba(109,74,126,0.95)' });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, width / aspect), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, fog: false }));
  m.userData.pick = { kind: 'plaque', action }; m.userData.hover = (on) => m.scale.setScalar(on ? 1.07 : 1); m.renderOrder = 7; return m;
}

function skyDome(g, stops, o = {}) {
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
function room(g, o) {
  const { w, z0, z1, h } = o, d = z1 - z0, cz = (z0 + z1) / 2;
  flat(put(g, new THREE.PlaneGeometry(w, d), o.floor, 0, 0, cz));
  put(g, new THREE.PlaneGeometry(w, d), o.ceil, 0, h, cz).rotation.x = Math.PI / 2;
  put(g, new THREE.PlaneGeometry(w, h), o.wall, 0, h / 2, z0);
  put(g, new THREE.PlaneGeometry(w, h), o.wall, 0, h / 2, z1).rotation.y = Math.PI;
  put(g, new THREE.PlaneGeometry(d, h), o.wall, -w / 2, h / 2, cz).rotation.y = Math.PI / 2;
  put(g, new THREE.PlaneGeometry(d, h), o.wall, w / 2, h / 2, cz).rotation.y = -Math.PI / 2;
}
function framed(g, tex, w, h, x, y, z, ry, frameMat, tint) {
  const f = wGroup(g, x, y, z); f.rotation.y = ry || 0;
  put(f, new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.07), frameMat, 0, 0, 0.035);
  put(f, new THREE.PlaneGeometry(w, h), tint ? wBasic(tint, { map: tex }) : wMat(0xffffff, { map: tex, roughness: 0.8 }), 0, 0, 0.072);
  return f;
}
function motes(g, n, color, box, speed, size, opacity) {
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
function cloudTex() { return canvasTex(256, 160, (c) => { for (let i = 0; i < 16; i++) softBlob(c, rnd(56, 200), rnd(62, 108), rnd(26, 54), 'rgba(255,255,255,.5)'); }); }
function cloudSea(g, tex, n, y0, y1, r0, r1, tint, op) {
  const m = new THREE.SpriteMaterial({ map: tex, color: tint, transparent: true, opacity: op, depthWrite: false, fog: false });
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(m); const a = rnd(0, Math.PI * 2), r = rnd(r0, r1); s.position.set(Math.cos(a) * r, rnd(y0, y1), Math.sin(a) * r); const k = rnd(5, 12); s.scale.set(k * 1.6, k, 1); g.add(s); }
}
function puffs(g, x, y, z, n, spread, tint, op) {
  const m = new THREE.SpriteMaterial({ map: cloudTex(), color: tint, transparent: true, opacity: op, depthWrite: false, fog: false });
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(m); s.position.set(x + rnd(-spread, spread), y + rnd(-0.3, 0.3), z + rnd(-spread * 0.6, spread * 0.6)); const k = rnd(1.6, 2.8) * spread; s.scale.set(k * 1.6, k, 1); g.add(s); }
}
function fakeShadow(g, x, z, sx, sz, rot, op) {
  const tex = canvasTex(128, 128, (c) => softBlob(c, 64, 64, 62, 'rgba(0,0,0,1)'));
  const m = put(g, new THREE.PlaneGeometry(sx, sz), wBasic(0x000000, { map: tex, transparent: true, opacity: op || 0.3, depthWrite: false }), x, 0.015, z);
  flat(m); m.rotation.z = rot || 0; return m;
}
function archShape(wi, hi) {
  const ri = wi / 2, s = new THREE.Shape(); s.moveTo(-ri, 0); s.lineTo(-ri, hi - ri); s.absarc(0, hi - ri, ri, Math.PI, 0, true); s.lineTo(ri, 0); s.closePath();
  const geo = new THREE.ShapeGeometry(s, 24), p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + ri) / wi, p.getY(i) / hi);
  return geo;
}

/* ------------------------------------------------------------------ world textures */
function planksTex(base, repeat, rows) {
  return canvasTex(512, 512, (c, w, h) => {
    const n = rows || 8, ph = h / n;
    for (let r = 0; r < n; r++) {
      let x = -rnd(0, 256);
      while (x < w) {
        const L = rnd(180, 340); c.fillStyle = shade(base, rnd(-0.14, 0.08)); c.fillRect(x, r * ph, L, ph);
        for (let k = 0; k < 6; k++) { c.strokeStyle = `rgba(0,0,0,${rnd(0.04, 0.1).toFixed(2)})`; c.lineWidth = 1; const yy = r * ph + rnd(2, ph - 2); c.beginPath(); c.moveTo(x, yy); c.bezierCurveTo(x + L * 0.3, yy + rnd(-3, 3), x + L * 0.6, yy + rnd(-3, 3), x + L, yy); c.stroke(); }
        c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, r * ph, 2, ph); x += L;
      }
      c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, r * ph, w, 2);
    }
    speckle(c, w, h, 3000, 'rgba(0,0,0,', 'rgba(255,255,255,', 0.05);
  }, repeat);
}
function tilesTex(base, grout, n, repeat) {
  return canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = grout; c.fillRect(0, 0, w, h); const s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = shade(base, rnd(-0.06, 0.06)); c.fillRect(i * s + 2, j * s + 2, s - 4, s - 4); }
    speckle(c, w, h, 4000, 'rgba(0,0,0,', 'rgba(255,255,255,', 0.05);
  }, repeat);
}
function clockFaceTex(hh, mm, o = {}) {
  return canvasTex(256, 256, (c, w) => {
    const R2 = w / 2;
    c.fillStyle = o.rim || '#b8892e'; c.beginPath(); c.arc(R2, R2, R2 - 2, 0, 7); c.fill();
    c.fillStyle = o.face || '#f3ead2'; c.beginPath(); c.arc(R2, R2, R2 - 16, 0, 7); c.fill();
    c.strokeStyle = '#2a2420'; c.fillStyle = '#2a2420'; c.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.lineWidth = i % 3 ? 3 : 6; c.beginPath(); c.moveTo(R2 + Math.sin(a) * (R2 - 26), R2 - Math.cos(a) * (R2 - 26)); c.lineTo(R2 + Math.sin(a) * (R2 - 42), R2 - Math.cos(a) * (R2 - 42)); c.stroke(); }
    if (o.numerals) { c.font = `30px ${FONT_DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; ['XII', 'III', 'VI', 'IX'].forEach((t, k) => { const a = (k * Math.PI) / 2; c.fillText(t, R2 + Math.sin(a) * (R2 - 64), R2 - Math.cos(a) * (R2 - 64)); }); }
    const hand = (a, len, wd) => { c.lineWidth = wd; c.beginPath(); c.moveTo(R2, R2); c.lineTo(R2 + Math.sin(a) * len, R2 - Math.cos(a) * len); c.stroke(); };
    hand((((hh % 12) + mm / 60) / 12) * Math.PI * 2, R2 * 0.45, 8); hand((mm / 60) * Math.PI * 2, R2 * 0.68, 5);
    c.beginPath(); c.arc(R2, R2, 7, 0, 7); c.fill();
  });
}
function digitalTex(text) {
  return canvasTex(256, 112, (c, w, h) => {
    c.fillStyle = '#0a0606'; c.fillRect(0, 0, w, h);
    c.font = `700 78px ${FONT_UI}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = '#ff2a1a'; c.shadowBlur = 18; c.fillStyle = '#ff4433'; c.fillText(text, w / 2, h / 2 + 4);
  });
}
function curtainTex(base) {
  return canvasTex(256, 256, (c, w, h) => { for (let x = 0; x < w; x++) { const f = 0.5 + 0.5 * Math.sin((x / w) * Math.PI * 10 + Math.sin(x / 37) * 0.8); c.fillStyle = shade(base, -0.5 + f * 0.6); c.fillRect(x, 0, 1, h); } });
}
function nightmarePaintingTex() {
  return canvasTex(640, 480, (c, w, h) => {
    const bg = c.createRadialGradient(w * 0.42, h * 0.58, 10, w * 0.42, h * 0.58, w * 0.75); bg.addColorStop(0, '#7a4a2a'); bg.addColorStop(0.5, '#3a1d12'); bg.addColorStop(1, '#0e0605'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.fillStyle = '#6e1212'; c.beginPath(); c.moveTo(w * 0.66, 0); c.bezierCurveTo(w * 0.74, h * 0.25, w * 0.62, h * 0.45, w * 0.76, h * 0.7); c.lineTo(w, h * 0.74); c.lineTo(w, 0); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(20,0,0,.6)'; c.lineWidth = 6;
    for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(w * (0.72 + k * 0.06), 0); c.bezierCurveTo(w * (0.78 + k * 0.05), h * 0.3, w * (0.7 + k * 0.06), h * 0.45, w * (0.8 + k * 0.04), h * 0.7); c.stroke(); }
    c.fillStyle = '#4a1a14'; c.fillRect(w * 0.14, h * 0.66, w * 0.66, h * 0.12);
    c.fillStyle = '#d9c9b0'; c.fillRect(w * 0.14, h * 0.62, w * 0.66, h * 0.06);
    c.fillStyle = '#f2e6d4'; c.beginPath(); c.ellipse(w * 0.5, h * 0.585, w * 0.25, h * 0.055, -0.04, 0, 7); c.fill();
    c.beginPath(); c.ellipse(w * 0.22, h * 0.64, w * 0.045, h * 0.05, 0.3, 0, 7); c.fill();
    c.lineWidth = 16; c.lineCap = 'round'; c.strokeStyle = '#f2e6d4'; c.beginPath(); c.moveTo(w * 0.28, h * 0.6); c.quadraticCurveTo(w * 0.22, h * 0.72, w * 0.2, h * 0.86); c.stroke();
    c.fillStyle = '#6a4228'; c.beginPath(); c.ellipse(w * 0.19, h * 0.69, w * 0.035, h * 0.06, 0.2, 0, 7); c.fill();
    c.fillStyle = '#1a1210'; c.beginPath(); c.ellipse(w * 0.44, h * 0.47, w * 0.06, h * 0.085, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(w * 0.44, h * 0.36, w * 0.035, 0, 7); c.fill();
    c.beginPath(); c.moveTo(w * 0.415, h * 0.34); c.lineTo(w * 0.405, h * 0.29); c.lineTo(w * 0.43, h * 0.33); c.fill();
    c.beginPath(); c.moveTo(w * 0.465, h * 0.34); c.lineTo(w * 0.475, h * 0.29); c.lineTo(w * 0.45, h * 0.33); c.fill();
    c.fillStyle = '#0b0605'; c.beginPath(); c.moveTo(w * 0.04, h * 0.05); c.lineTo(w * 0.36, h * 0.05); c.bezierCurveTo(w * 0.34, h * 0.25, w * 0.3, h * 0.4, w * 0.04, h * 0.45); c.closePath(); c.fill();
    c.fillStyle = '#3a302a'; c.beginPath(); c.moveTo(w * 0.24, h * 0.12); c.quadraticCurveTo(w * 0.31, h * 0.1, w * 0.33, h * 0.2); c.quadraticCurveTo(w * 0.35, h * 0.3, w * 0.31, h * 0.33); c.quadraticCurveTo(w * 0.27, h * 0.31, w * 0.26, h * 0.24); c.closePath(); c.fill();
    c.fillStyle = '#efe6cf'; c.beginPath(); c.arc(w * 0.295, h * 0.17, 4.5, 0, 7); c.fill();
    const vg = c.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.7); vg.addColorStop(0, 'rgba(255,200,120,0)'); vg.addColorStop(1, 'rgba(20,8,0,.55)'); c.fillStyle = vg; c.fillRect(0, 0, w, h);
    speckle(c, w, h, 6000, 'rgba(0,0,0,', 'rgba(255,230,190,', 0.06);
  });
}
function oilTex(kind) {
  return canvasTex(256, 200, (c, w, h) => {
    const pal = [['#2c3a2a', '#6b6a3f', '#c7a86a'], ['#1f2433', '#5a5f72', '#d6c49a'], ['#3a2418', '#7a4a2a', '#e0b070'], ['#202a2e', '#4d6366', '#b9b392']][kind % 4];
    if (kind % 3 === 2) {
      c.fillStyle = pal[0]; c.fillRect(0, 0, w, h); softBlob(c, w * 0.5, h * 0.4, 90, 'rgba(255,220,170,.18)');
      c.fillStyle = shade(pal[2], -0.15); c.beginPath(); c.ellipse(w / 2, h * 0.42, w * 0.12, h * 0.17, 0, 0, 7); c.fill();
      c.fillStyle = pal[1]; c.beginPath(); c.ellipse(w / 2, h * 0.98, w * 0.32, h * 0.35, 0, 0, 7); c.fill();
    } else {
      const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, pal[2]); sky.addColorStop(0.55, pal[1]); sky.addColorStop(1, pal[0]); c.fillStyle = sky; c.fillRect(0, 0, w, h);
      softBlob(c, w * rnd(0.2, 0.8), h * 0.3, 50, 'rgba(255,240,200,.45)');
      for (let k = 0; k < 4; k++) { c.fillStyle = shade(pal[0], rnd(-0.25, 0.15)); c.beginPath(); c.moveTo(0, h); let x = 0; c.lineTo(0, h * rnd(0.5, 0.75)); while (x < w) { x += rnd(20, 60); c.lineTo(x, h * rnd(0.52, 0.82)); } c.lineTo(w, h); c.fill(); }
    }
    const vg = c.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, w * 0.7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,5,0,.6)'); c.fillStyle = vg; c.fillRect(0, 0, w, h);
  });
}
function meltPaintingTex() {
  return canvasTex(320, 400, (c, w, h) => {
    const g2 = c.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, '#7fa3c4'); g2.addColorStop(0.55, '#f0d6a0'); g2.addColorStop(0.58, '#8a6a40'); g2.addColorStop(1, '#5a4228'); c.fillStyle = g2; c.fillRect(0, 0, w, h);
    c.fillStyle = '#3c2a1a'; c.fillRect(w * 0.12, h * 0.66, w * 0.45, h * 0.12);
    c.fillStyle = '#d6b052'; c.beginPath(); c.moveTo(w * 0.24, h * 0.665); c.quadraticCurveTo(w * 0.48, h * 0.6, w * 0.57, h * 0.665); c.quadraticCurveTo(w * 0.68, h * 0.7, w * 0.63, h * 0.88); c.quadraticCurveTo(w * 0.58, h * 0.93, w * 0.55, h * 0.8); c.quadraticCurveTo(w * 0.5, h * 0.7, w * 0.24, h * 0.69); c.closePath(); c.fill();
    c.fillStyle = '#f3ead2'; c.beginPath(); c.moveTo(w * 0.28, h * 0.668); c.quadraticCurveTo(w * 0.47, h * 0.62, w * 0.55, h * 0.67); c.quadraticCurveTo(w * 0.63, h * 0.71, w * 0.6, h * 0.85); c.quadraticCurveTo(w * 0.58, h * 0.88, w * 0.555, h * 0.79); c.quadraticCurveTo(w * 0.5, h * 0.69, w * 0.28, h * 0.685); c.closePath(); c.fill();
    c.strokeStyle = '#2a2420'; c.lineWidth = 3; c.beginPath(); c.moveTo(w * 0.42, h * 0.665); c.lineTo(w * 0.5, h * 0.655); c.moveTo(w * 0.42, h * 0.665); c.quadraticCurveTo(w * 0.52, h * 0.69, w * 0.57, h * 0.76); c.stroke();
    c.strokeStyle = '#2a1c12'; c.lineWidth = 6; c.beginPath(); c.moveTo(w * 0.82, h * 0.67); c.quadraticCurveTo(w * 0.8, h * 0.45, w * 0.64, h * 0.38); c.stroke();
    c.fillStyle = '#6a8a3a'; c.beginPath(); c.arc(w * 0.75, h * 0.22, 22, 0, 7); c.fill();
  });
}
function redFigureTex() {
  return canvasTex(512, 256, (c, w, h) => {
    const clay = '#c8703a'; c.fillStyle = '#17100c'; c.fillRect(0, 0, w, h);
    c.fillStyle = clay; c.fillRect(0, h * 0.3, w, h * 0.05); c.fillRect(0, h * 0.73, w, h * 0.04);
    const y0 = h * 0.4, y1 = h * 0.7;
    [0, 0.5].forEach((off) => {
      const X = w * off; c.fillStyle = clay;
      c.fillRect(X + w * 0.06, y1 - 14, w * 0.2, 4); c.fillRect(X + w * 0.07, y1 - 14, 3, 14); c.fillRect(X + w * 0.25, y1 - 14, 3, 14);
      c.beginPath(); c.ellipse(X + w * 0.15, y1 - 22, w * 0.07, 7, 0, 0, 7); c.fill(); c.beginPath(); c.arc(X + w * 0.075, y1 - 28, 7, 0, 7); c.fill();
      c.beginPath(); c.arc(X + w * 0.36, y0 + 8, 8, 0, 7); c.fill(); c.fillRect(X + w * 0.345, y0 + 16, 14, 46); c.fillRect(X + w * 0.405, y0 - 2, 3, 70);
      c.strokeStyle = clay; c.lineWidth = 3; c.beginPath(); for (let k = 0; k <= 20; k++) c.lineTo(X + w * 0.408 + Math.sin(k * 0.9) * 6, y0 + k * 3.3); c.stroke();
      c.fillRect(X + w * 0.45, y0 - 4, 10, 74);
    });
    c.strokeStyle = clay; c.lineWidth = 3;
    for (let x = 0; x < w; x += 24) { const y = h * 0.8; c.beginPath(); c.moveTo(x, y + 14); c.lineTo(x, y); c.lineTo(x + 16, y); c.lineTo(x + 16, y + 9); c.lineTo(x + 7, y + 9); c.stroke(); }
  });
}
function hypnogramTex() {
  return canvasTex(800, 500, (c, w, h) => {
    c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#24264a'; c.font = `40px ${FONT_DISPLAY}`; c.fillText('One night of sleep', 40, 58);
    c.font = `20px ${FONT_UI}`; c.fillStyle = '#4f4b6c'; c.fillText('REM (red) comes back about every 90 minutes and lasts longer toward morning', 40, 90);
    const rows = { W: 140, REM: 195, N1: 250, N2: 305, N3: 360 }, X = (m) => 110 + (m * 650) / 480;
    c.font = `700 18px ${FONT_UI}`; c.fillStyle = '#4f4b6c'; Object.entries(rows).forEach(([k, y]) => c.fillText(k, 40, y + 6));
    c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 1; Object.values(rows).forEach((y) => { c.beginPath(); c.moveTo(105, y); c.lineTo(765, y); c.stroke(); });
    const seq = [[0, 'W'], [10, 'N1'], [18, 'N2'], [35, 'N3'], [75, 'N2'], [85, 'REM'], [95, 'N2'], [120, 'N3'], [155, 'N2'], [175, 'REM'], [195, 'N2'], [215, 'N3'], [235, 'N2'], [262, 'REM'], [290, 'N2'], [330, 'N1'], [335, 'N2'], [350, 'REM'], [388, 'N2'], [420, 'W'], [424, 'N2'], [432, 'REM'], [475, 'W'], [480, 'W']];
    c.strokeStyle = '#24264a'; c.lineWidth = 3; c.beginPath();
    seq.forEach(([m, s], i) => { const y = rows[s]; if (i === 0) c.moveTo(X(m), y); else { c.lineTo(X(m), rows[seq[i - 1][1]]); c.lineTo(X(m), y); } }); c.stroke();
    c.fillStyle = '#c0392b'; seq.forEach(([m, s], i) => { if (s === 'REM' && seq[i + 1]) c.fillRect(X(m), rows.REM - 7, X(seq[i + 1][0]) - X(m), 14); });
    c.fillStyle = '#4f4b6c'; c.font = `18px ${FONT_UI}`; c.textAlign = 'center';
    [['11 pm', 0], ['1 am', 120], ['3 am', 240], ['5 am', 360], ['7 am', 480]].forEach(([l, m]) => c.fillText(l, X(m), 410));
  });
}
function monitorScreen() {
  const c = makeCanvas(512, 320), g2 = c.getContext('2d'), tex = texFrom(c);
  const cols = ['#9fe8ff', '#ffd27a', '#ffd27a', '#b8a6ff'];
  const draw = (t) => {
    g2.fillStyle = '#061018'; g2.fillRect(0, 0, 512, 320);
    g2.strokeStyle = 'rgba(111,214,255,.08)'; g2.lineWidth = 1; for (let x = 80; x < 512; x += 40) { g2.beginPath(); g2.moveTo(x, 40); g2.lineTo(x, 300); g2.stroke(); }
    g2.font = `700 18px ${FONT_UI}`; g2.fillStyle = '#6fd6ff'; g2.fillText('STAGE: REM', 16, 26);
    g2.font = `16px ${FONT_UI}`; g2.fillStyle = '#9fb3c4'; g2.fillText('04:10', 450, 26);
    [['EEG', 82], ['EYE L', 142], ['EYE R', 202], ['CHIN', 266]].forEach(([lab, y], k) => {
      g2.fillStyle = '#7f93a6'; g2.font = `14px ${FONT_UI}`; g2.fillText(lab, 12, y + 5);
      g2.strokeStyle = cols[k]; g2.lineWidth = 2; g2.beginPath();
      for (let x = 80; x < 504; x += 2) {
        const tt = t * 1.4 + x / 120; let v;
        if (k === 0) v = Math.sin(tt * 37) * 6 + Math.sin(tt * 23 + 1) * 5 + Math.sin(tt * 11) * 3;
        else if (k < 3) { const s = Math.tanh(Math.sin(tt * 2.1) * 6 + Math.sin(tt * 0.7) * 3) * 18; v = (k === 1 ? s : -s) + Math.sin(tt * 40) * 1.5; }
        else v = Math.sin(tt * 60) * 1.2;
        if (x === 80) g2.moveTo(x, y + v); else g2.lineTo(x, y + v);
      }
      g2.stroke();
    });
    tex.needsUpdate = true;
  };
  draw(0); return { tex, draw };
}
function nightWindowTex() {
  return canvasTex(256, 320, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0c1430'); gr.addColorStop(1, '#2c3c6a'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,240,${rnd(0.3, 0.9).toFixed(2)})`; c.fillRect(rnd(0, w), rnd(0, h * 0.7), 1.5, 1.5); }
    softBlob(c, 175, 85, 70, 'rgba(220,230,255,.45)'); c.fillStyle = '#f4f0dc'; c.beginPath(); c.arc(175, 85, 26, 0, 7); c.fill();
    c.fillStyle = '#05070f'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * 0.8); c.lineTo(50, h * 0.8); c.lineTo(70, h * 0.72); c.lineTo(90, h * 0.8); c.lineTo(150, h * 0.78); c.lineTo(150, h * 0.7); c.lineTo(175, h * 0.7); c.lineTo(175, h * 0.82); c.lineTo(w, h * 0.82); c.lineTo(w, h); c.fill();
  });
}
function mosaicTex() {
  return canvasTex(1024, 1024, (c, w, h) => {
    const S = 6;
    for (let y = 0; y < h; y += S) for (let x = 0; x < w; x += S) { c.fillStyle = shade('#ece2cf', rnd(-0.06, 0.03)); c.fillRect(x, y, S - 1, S - 1); }
    c.strokeStyle = '#1b1715'; c.lineWidth = 10; c.lineCap = 'square';
    const key = (x, y, s) => { c.beginPath(); c.moveTo(x, y + s); c.lineTo(x, y); c.lineTo(x + s * 0.8, y); c.lineTo(x + s * 0.8, y + s * 0.6); c.lineTo(x + s * 0.3, y + s * 0.6); c.lineTo(x + s * 0.3, y + s * 0.3); c.stroke(); };
    for (let x = 40; x < w - 60; x += 64) { key(x, 36, 52); key(x, h - 92, 52); }
    c.save(); c.translate(w / 2, h / 2);
    c.fillStyle = '#1b1715'; c.beginPath(); c.arc(0, 0, 150, 0, 7); c.fill();
    c.fillStyle = '#ece2cf'; c.beginPath(); c.arc(0, 0, 134, 0, 7); c.fill();
    for (let k = 0; k < 16; k++) { c.rotate((Math.PI * 2) / 16); c.fillStyle = k % 2 ? '#9c2a1f' : '#1b1715'; c.beginPath(); c.moveTo(0, 0); c.lineTo(120, -18); c.lineTo(120, 18); c.closePath(); c.fill(); }
    c.restore();
  });
}
function pompeianTex() {
  return canvasTex(1024, 512, (c, w, h) => {
    c.fillStyle = '#9c2a1f'; c.fillRect(0, 0, w, h);
    softBlob(c, w * 0.3, h * 0.4, 260, 'rgba(255,120,80,.12)'); softBlob(c, w * 0.75, h * 0.5, 260, 'rgba(80,10,0,.18)');
    c.fillStyle = '#efe6cf'; c.fillRect(0, 0, w, h * 0.12);
    c.strokeStyle = '#4a7a4a'; c.lineWidth = 6; c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, h * 0.06 + Math.sin(x / 40) * 10); c.stroke();
    c.fillStyle = '#1c1512'; c.fillRect(0, h * 0.76, w, h * 0.24);
    c.fillStyle = '#d8b04a'; c.fillRect(0, h * 0.755, w, 4); c.fillRect(0, h * 0.12, w, 4);
    [0, 0.5].forEach((o) => {
      c.fillStyle = '#1c1512'; c.fillRect(w * (o + 0.0), h * 0.12, w * 0.04, h * 0.64);
      c.strokeStyle = '#d8b04a'; c.lineWidth = 2; c.strokeRect(w * (o + 0.08), h * 0.2, w * 0.34, h * 0.48);
      c.fillStyle = '#efe6cf'; c.beginPath(); c.ellipse(w * (o + 0.25), h * 0.44, 22, 30, 0, 0, 7); c.fill();
      c.fillStyle = '#2a4a3a'; c.beginPath(); c.moveTo(w * (o + 0.25) - 26, h * 0.5); c.quadraticCurveTo(w * (o + 0.25), h * 0.36, w * (o + 0.25) + 26, h * 0.5); c.fill();
    });
    speckle(c, w, h, 9000, 'rgba(0,0,0,', 'rgba(255,220,200,', 0.06);
  }, [2, 1]);
}
function waterTex() {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#3a7a9a'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(220,245,255,.35)'; c.lineWidth = 2;
    for (let i = 0; i < 26; i++) { const y = rnd(0, h); c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin(x / 18 + i) * 4); c.stroke(); }
  }, [2, 2]);
}
function gardenTex() {
  return canvasTex(512, 512, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#cfe4f4'); gr.addColorStop(0.5, '#e8efe0'); gr.addColorStop(1, '#a8a088'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) softBlob(c, rnd(0, w), rnd(h * 0.45, h * 0.8), rnd(40, 80), 'rgba(60,110,50,.7)');
    c.fillStyle = '#f2ece0'; for (let x = 30; x < w; x += 110) c.fillRect(x, h * 0.18, 22, h * 0.6);
    c.fillStyle = '#c8b898'; c.fillRect(0, h * 0.15, w, 18);
  });
}
function larariumTex() {
  return canvasTex(256, 360, (c, w, h) => {
    c.fillStyle = '#b8402a'; c.fillRect(0, 0, w, h); softBlob(c, w / 2, h * 0.7, 160, 'rgba(255,200,120,.35)');
    c.strokeStyle = '#2f5a2a'; c.lineWidth = 9; c.lineCap = 'round';
    [-1, 1].forEach((s) => { c.beginPath(); for (let k = 0; k <= 30; k++) { const y = h * 0.9 - k * 7; c.lineTo(w / 2 + s * (60 + Math.sin(k * 0.6) * 22), y); } c.stroke(); });
    c.fillStyle = '#efe6cf'; c.beginPath(); c.arc(w / 2, h * 0.3, 18, 0, 7); c.fill(); c.fillRect(w / 2 - 14, h * 0.34, 28, 60);
  });
}
function damaskTex() {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#7a1a1c'; c.fillRect(0, 0, w, h);
    const motif = (x, y) => { c.fillStyle = 'rgba(40,0,6,.45)'; c.beginPath(); c.ellipse(x, y, 22, 36, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(170,50,50,.35)'; c.beginPath(); c.ellipse(x, y, 10, 18, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(40,0,6,.4)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 30, y + 40); c.quadraticCurveTo(x, y + 20, x + 30, y + 40); c.stroke(); };
    for (const [x, y] of [[64, 64], [192, 64], [0, 192], [128, 192], [256, 192]]) motif(x, y);
    speckle(c, w, h, 3000, 'rgba(0,0,0,', 'rgba(255,200,200,', 0.05);
  }, [7, 3]);
}
function wallpaperTex() {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#1e2642'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(160,180,230,.12)'; c.lineWidth = 2;
    for (let k = -4; k <= 4; k++) { c.beginPath(); c.moveTo(k * 64, 0); c.lineTo(k * 64 + h, h); c.stroke(); c.beginPath(); c.moveTo(k * 64 + h, 0); c.lineTo(k * 64, h); c.stroke(); }
    c.fillStyle = 'rgba(180,200,240,.12)'; for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { c.beginPath(); c.arc(x + 32, y + 32, 5, 0, 7); c.fill(); }
  }, [6, 3]);
}
function panelTex() {
  return canvasTex(512, 256, (c, w, h) => {
    c.fillStyle = '#b7c1bc'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = 3; for (let x = 0; x <= w; x += 128) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    c.fillStyle = 'rgba(0,0,0,.05)'; for (let y = 6; y < h; y += 12) for (let x = 6; x < w; x += 12) c.fillRect(x, y, 2, 2);
  }, [4, 1.5]);
}
function pavingTex() {
  return canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#8a7c62'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) { let x = (y / 64) % 2 ? -40 : 0; while (x < w) { const L = rnd(70, 140); c.fillStyle = shade('#cdbf9e', rnd(-0.1, 0.05)); c.fillRect(x + 3, y + 3, L - 6, 58); x += L; } }
    speckle(c, w, h, 8000, 'rgba(60,40,20,', 'rgba(255,250,230,', 0.1);
  }, [3, 4]);
}
const sandTex = () => noiseTex('#d4a468', { blobs: [['rgba(150,100,50,.22)', 18, 30, 90], ['rgba(255,230,180,.25)', 18, 30, 90]], extra: (c, w, h) => { c.strokeStyle = 'rgba(120,80,40,.16)'; c.lineWidth = 2; for (let y = 0; y < h; y += 14) { c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin((x / w) * Math.PI * 8 + y) * 3); c.stroke(); } }, speck: [9000, 'rgba(90,60,30,', 'rgba(255,240,210,', 0.12], repeat: [40, 40] });
const forestFloorTex = () => noiseTex('#1f2618', { blobs: [['rgba(70,50,30,.5)', 26, 20, 60], ['rgba(30,60,30,.5)', 20, 20, 70]], extra: (c, w, h) => { for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${Math.round(rnd(90, 150))},${Math.round(rnd(50, 80))},30,${rnd(0.2, 0.5).toFixed(2)})`; c.beginPath(); c.ellipse(rnd(0, w), rnd(0, h), rnd(3, 7), rnd(1.5, 3), rnd(0, 3), 0, 7); c.fill(); } }, speck: [8000, 'rgba(0,0,0,', 'rgba(160,140,100,', 0.15], repeat: [30, 30] });
const dirtTex = () => noiseTex('#5a4632', { blobs: [['rgba(30,20,10,.35)', 14, 20, 50], ['rgba(140,110,80,.3)', 14, 20, 50]], speck: [6000, 'rgba(0,0,0,', 'rgba(200,170,130,', 0.18], repeat: [1, 14] });
const dryGrassTex = () => noiseTex('#7a6e48', { blobs: [['rgba(60,70,30,.4)', 20, 30, 80], ['rgba(170,140,90,.35)', 20, 30, 80]], speck: [9000, 'rgba(40,30,10,', 'rgba(220,200,150,', 0.15], repeat: [50, 50] });
const shavingsTex = () => noiseTex('#cdb88e', { extra: (c, w, h) => { c.lineWidth = 2; for (let i = 0; i < 900; i++) { c.strokeStyle = `rgba(${Math.round(rnd(120, 200))},${Math.round(rnd(90, 150))},60,${rnd(0.3, 0.6).toFixed(2)})`; const x = rnd(0, w), y = rnd(0, h), r = rnd(3, 8); c.beginPath(); c.arc(x, y, r, rnd(0, 3), rnd(3, 6)); c.stroke(); } }, speck: [6000, 'rgba(60,40,20,', 'rgba(255,240,210,', 0.12], repeat: [24, 24] });
const plyTex = () => noiseTex('#d8c09a', { extra: (c, w, h) => { c.lineWidth = 2; for (let y = 0; y < h; y += 6) { c.strokeStyle = `rgba(120,80,40,${rnd(0.04, 0.14).toFixed(2)})`; c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + Math.sin(x / 70 + y / 30) * 4); c.stroke(); } }, speck: [3000, 'rgba(60,40,20,', 'rgba(255,240,210,', 0.08] });

/* ------------------------------------------------------------------ reusable objects */
function greekTemple(s) {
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
function bigEye(s) {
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
function dartEye(eye, t) { const ir = eye.userData.iris; ir.position.x = Math.tanh(Math.sin(t * 2.3) * 5 + Math.sin(t * 0.9 + 1) * 2) * 0.24; ir.position.y = -0.04 + Math.sin(t * 1.3) * 0.03; }
function island(g, x, y, z, r, grass) {
  const i = wGroup(g, x, y, z);
  put(i, new THREE.ConeGeometry(r, r * 1.9, 9, 2), wMat(0x6e5d86, { flatShading: true, roughness: 0.95 }), 0, -r * 0.95 - 0.1, 0).rotation.x = Math.PI;
  put(i, new THREE.CylinderGeometry(r, r * 0.97, 0.2, 28), wMat(grass, { roughness: 0.95 }), 0, -0.1, 0);
  return i;
}
function bedWithSleeper(g, x, z, o = {}) {
  const b = wGroup(g, x, 0, z);
  const wood = wMat(o.frame || 0x5b4636), sheet = wMat(o.sheet || 0xe8e4dc), blanket = wMat(o.blanket || 0x5a6f9c), skin = wMat(0xd9a990, { roughness: 0.6 }), hair = wMat(o.hair || 0x2b1d14);
  put(b, new THREE.BoxGeometry(2.1, 0.42, 1.1), wood, 0, 0.21, 0);
  put(b, new THREE.BoxGeometry(0.08, 1.0, 1.1), wood, -1.06, 0.5, 0);
  put(b, new THREE.BoxGeometry(2.0, 0.2, 1.0), sheet, 0, 0.52, 0);
  put(b, new THREE.BoxGeometry(0.42, 0.12, 0.7), sheet, -0.76, 0.68, 0);
  put(b, new THREE.BoxGeometry(1.42, 0.08, 1.06), blanket, 0.28, 0.66, 0);
  const body = put(b, new THREE.SphereGeometry(1, 20, 12), blanket, 0.2, 0.7, 0); body.scale.set(0.72, 0.14, 0.32);
  put(b, new THREE.SphereGeometry(0.135, 20, 14), skin, -0.74, 0.86, 0);
  put(b, new THREE.SphereGeometry(0.142, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, -0.76, 0.865, 0).rotation.z = Math.PI / 2;
  return { group: b, body };
}
function amphora(s, tex) {
  const a = new THREE.Group();
  const prof = [[0.001, 0], [0.11, 0], [0.12, 0.03], [0.08, 0.07], [0.15, 0.18], [0.21, 0.34], [0.22, 0.46], [0.18, 0.6], [0.1, 0.7], [0.075, 0.78], [0.09, 0.84], [0.1, 0.87], [0.001, 0.87]];
  put(a, lathe(prof, 40), wMat(0xffffff, { map: tex || redFigureTex(), roughness: 0.45 }));
  const hm = wMat(0x1a120e, { roughness: 0.5 });
  [-1, 1].forEach((sd) => { put(a, new THREE.TorusGeometry(0.07, 0.016, 8, 16, Math.PI), hm, sd * 0.13, 0.73, 0).rotation.z = sd > 0 ? -Math.PI / 2 : Math.PI / 2; });
  a.scale.setScalar(s); return a;
}
function meltingClock(r, mode, tex) {
  const geo = new THREE.PlaneGeometry(2 * r, 2 * r, 28, 28), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), d = mode === 'hang' ? Math.abs(x) : Math.max(0, x), f = Math.pow(d / r, 1.8);
    p.setZ(i, -f * r * (mode === 'hang' ? 1.6 : 1.3)); p.setX(i, x * (1 - 0.3 * f)); p.setY(i, y * (1 + 0.12 * f));
  }
  geo.computeVertexNormals();
  return flat(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5 })));
}
function seahorse(m) {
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

/* ------------------------------------------------------------------ portals: objects in the world that lead deeper */
function portal(g, id, obj, o) {
  const at = o.at, r = o.r || 0.9;
  const pick = put(g, new THREE.SphereGeometry(r, 10, 8), wBasic(0x000000, { visible: false }), at.x, at.y, at.z);
  const glow = makeGlow(0xffd27a, r * 2.6, 0.2); glow.position.copy(at); g.add(glow);
  const n = 7, pos = new Float32Array(n * 3), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const sp = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.09, map: dotTexture, color: 0xffe0a0, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  sp.position.copy(at); g.add(sp);
  const lh = clamp(at.distanceTo(WORLD_EYE) * 0.055, 0.22, 1.0);
  const label = makeLabel(NODES[id].title, lh); label.position.copy(at).add(v3(0, o.labelY != null ? o.labelY : r + lh * 0.8, 0)); label.visible = false; g.add(label);
  const P = { id, obj, pick, glow, sp, label, r, hover: false, s: 1, phase: rnd(0, 6), base: obj.scale.clone() };
  pick.userData.pick = { kind: 'portal', id, tease: TEASE[`${W.id}>${id}`] || '' };
  pick.userData.hover = (on) => { P.hover = on; };
  worldPick.push(pick); W.portals.push(P); return P;
}
function portalUpdate(t, dt) {
  W.portals.forEach((P) => {
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.2 + P.phase);
    P.glow.material.opacity = P.hover ? 0.6 : 0.14 + 0.14 * pulse;
    P.s += ((P.hover ? 1.06 : 1) - P.s) * Math.min(1, dt * 8); P.obj.scale.copy(P.base).multiplyScalar(P.s);
    P.label.visible = P.hover || W.hint;
    const pa = P.sp.geometry.attributes.position;
    for (let i = 0; i < 7; i++) { const a = t * 0.9 + (i / 7) * Math.PI * 2 + P.phase; pa.setXYZ(i, Math.cos(a) * P.r * 0.95, Math.sin(t * 1.6 + i * 1.3) * P.r * 0.45, Math.sin(a) * P.r * 0.95); }
    pa.needsUpdate = true;
  });
}
function toggleHints() { if (!W) return; W.hint = !W.hint; renderActions(); say(W.hint ? 'Hints on: every path from here is labeled.' : defaultMsg()); }

/* ================================================================== the ten worlds */
const WORLDS = {};

WORLDS.root = (g) => {
  skyDome(g, [[0, '#0b0b2a'], [0.3, '#1d1b4e'], [0.46, '#5a3f7e'], [0.5, '#c98a9a'], [0.53, '#4a3866'], [1, '#141030']], { stars: 900, glows: [[0.7, 0.2, 110, 'rgba(255,236,200,.35)'], [0.75, 0.5, 260, 'rgba(255,170,150,.18)']], disc: [0.7, 0.2, 24, '#fff3d6'] });
  g.add(new THREE.HemisphereLight(0x9c96ff, 0x2a2048, 0.85));
  const moon = new THREE.DirectionalLight(0xeadfff, 0.9); moon.position.set(3, 7, -8); g.add(moon);
  const ct = cloudTex();
  cloudSea(g, ct, 80, -8, -3, 3, 50, 0xc9b8ea, 0.8);
  cloudSea(g, ct, 30, -2, 3, 26, 55, 0xb5a2d8, 0.5);
  island(g, 0, 0, 0, 2.4, 0x6f8f62);
  const spots = { rem: v3(-4.2, 0.9, -5.8), replay: v3(-1.3, 1.9, -8.4), threat: v3(2.2, 1.3, -7.6), temples: v3(4.4, 0.6, -6.2) };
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
  room(g, { w: 8, z0: -5.2, z1: 2.6, h: 3, floor: wMat(0xffffff, { map: tilesTex('#8d9aa8', '#6b7682', 8, [5, 4]), roughness: 0.55 }), wall: wMat(0xffffff, { map: panelTex() }), ceil: wMat(0x8e979c) });
  put(g, new THREE.PlaneGeometry(1.6, 0.6), wBasic(0x6e7f92), 0, 2.99, -2.4).rotation.x = Math.PI / 2;
  const bed = bedWithSleeper(g, 0.2, -3.7, { blanket: 0x6a7fa8, frame: 0x8a8f96 });
  const capM = wMat(0x2b2f36);
  for (let i = 0; i < 7; i++) { const a = i * 0.9; put(bed.group, new THREE.SphereGeometry(0.02, 8, 6), capM, -0.74 + Math.cos(a) * 0.1, 0.95, Math.sin(a) * 0.1); }
  put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(-0.54, 0.98, -3.7), v3(-0.9, 1.25, -4.3), v3(-1.3, 1.45, -4.9), v3(-1.5, 1.4, -5.12)]), 30, 0.012, 5), wMat(0x3a4a6a));
  put(g, new THREE.BoxGeometry(0.34, 0.24, 0.1), wMat(0x50565e), -1.5, 1.4, -5.14);
  W.updates.push((t) => { bed.body.scale.y = 0.14 * (1 + 0.06 * Math.sin(t * 1.6)); });
  // the overnight monitor: brain, eyes, chin muscle
  const mon = wGroup(g, 2.3, 0, -3.6); mon.lookAt(v3(0, 0, 0));
  put(mon, new THREE.CylinderGeometry(0.3, 0.3, 0.04, 20), wMat(0x3a3f46), 0, 0.05, 0);
  put(mon, new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8), wMat(0x6a7078), 0, 0.6, 0);
  put(mon, new THREE.BoxGeometry(0.98, 0.64, 0.06), wMat(0x1d2126), 0, 1.42, 0);
  const scr = monitorScreen(); put(mon, new THREE.PlaneGeometry(0.9, 0.56), wBasic(0xffffff, { map: scr.tex, toneMapped: false }), 0, 1.42, 0.032);
  let acc = 0; W.updates.push((t, dt) => { acc += dt; if (acc > 0.09) { acc = 0; scr.draw(t); } });
  put(g, new THREE.CircleGeometry(0.3, 40), wBasic(0xd8d8d8, { map: clockFaceTex(4, 10), transparent: true }), 0.2, 2.25, -5.18);
  const hp = wGroup(g, -3.97, 1.6, -2.0); hp.rotation.y = Math.PI / 2;
  put(hp, new THREE.BoxGeometry(1.76, 1.12, 0.03), wMat(0x22262c), 0, 0, -0.01);
  put(hp, new THREE.PlaneGeometry(1.7, 1.06), wBasic(0xc8c8c8, { map: hypnogramTex() }), 0, 0, 0.01);
  put(g, new THREE.BoxGeometry(0.5, 0.56, 0.45), wMat(0x9aa0a6), -1.45, 0.28, -4.4);
  put(g, new THREE.CylinderGeometry(0.05, 0.08, 0.3, 12), wMat(0x5a5f66), -1.45, 0.71, -4.4);
  put(g, new THREE.CylinderGeometry(0.1, 0.17, 0.18, 16, 1, true), wMat(0xf0e2c0, { emissive: 0xffc070, emissiveIntensity: 0.6, side: THREE.DoubleSide }), -1.45, 0.92, -4.4);
  const lamp = new THREE.PointLight(0xffb870, 1.1, 5, 2); lamp.position.set(-1.45, 0.95, -4.3); g.add(lamp);
  // a lab rat asleep in its cage
  put(g, new THREE.BoxGeometry(1.0, 0.05, 0.4), wMat(0x9a8a72), -2.9, 1.15, -5.0);
  const cage = wGroup(g, -2.9, 1.175, -5.0);
  put(cage, new THREE.BoxGeometry(0.7, 0.06, 0.34), wMat(0xd8cfa8), 0, 0.03, 0);
  const bp = [], hx = 0.36, hz = 0.18, hy = 0.42;
  for (let x = -hx; x <= hx + 1e-6; x += 0.06) bp.push(x, 0, hz, x, hy, hz, x, 0, -hz, x, hy, -hz);
  for (let z = -hz; z <= hz + 1e-6; z += 0.06) bp.push(-hx, 0, z, -hx, hy, z, hx, 0, z, hx, hy, z);
  for (const y of [0, hy]) bp.push(-hx, y, -hz, hx, y, -hz, hx, y, -hz, hx, y, hz, hx, y, hz, -hx, y, hz, -hx, y, hz, -hx, y, -hz);
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
  cage.add(new THREE.LineSegments(bg, new THREE.LineBasicMaterial({ color: 0xc9cfd6 })));
  const fur = wMat(0xece6de, { roughness: 0.9 });
  const rat = put(cage, new THREE.SphereGeometry(1, 16, 12), fur, 0.04, 0.11, 0); rat.scale.set(0.11, 0.06, 0.075);
  put(cage, new THREE.SphereGeometry(0.05, 12, 10), fur, -0.08, 0.1, 0.03);
  put(cage, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0.14, 0.08, 0), v3(0.2, 0.07, 0.06), v3(0.12, 0.07, 0.12), v3(0.0, 0.07, 0.1)]), 12, 0.008, 5), wMat(0xe0a8a0));
  W.updates.push((t) => { rat.scale.y = 0.06 * (1 + 0.08 * Math.sin(t * 3)); });
  put(g, new THREE.BoxGeometry(0.18, 0.12, 0.22), wMat(0x2a2e33), 3.6, 2.6, -5.0);
  const led = makeGlow(0xff3030, 0.18, 0.9); led.position.set(3.6, 2.6, -4.87); g.add(led);
  W.updates.push((t) => { led.material.opacity = Math.sin(t * 3) > 0.6 ? 0.95 : 0.15; });
  g.add(new THREE.HemisphereLight(0x8090b8, 0x2b2f3a, 0.55));
  const ml = new THREE.PointLight(0x6fd6ff, 0.8, 4.5, 2); ml.position.set(2.0, 1.4, -3.2); g.add(ml);
  const over = new THREE.PointLight(0xa8b8d8, 0.6, 9, 2); over.position.set(0, 2.8, -2.4); g.add(over);
  portal(g, 'paralysis', bed.group, { at: v3(0.25, 0.85, -3.7), r: 0.95 });
  portal(g, 'lucid', mon, { at: v3(2.3, 1.42, -3.6), r: 0.6 });
  portal(g, 'replay', cage, { at: v3(-2.9, 1.4, -5.0), r: 0.5 });
  return { look: v3(0.2, 1.1, -4), fog: [0x141a26, 9, 30], bg: 0x0d1018 };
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
  portal(g, 'nightmare', painting, { at: v3(0.3, 1.85, -4.5), r: 0.75 });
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
  put(g, new THREE.BoxGeometry(2.2, 0.45, 0.6), wMat(0x3a1814, { roughness: 0.7 }), 0, 0.225, -3.4);
  // a painter's easel; the clock on it is starting to melt
  const easel = wGroup(g, -3.0, 0, -4.6); easel.lookAt(v3(0, 0, 0));
  const ew = wMat(0x6a4a2c);
  put(easel, new THREE.BoxGeometry(0.05, 2.0, 0.05), ew, -0.38, 1.0, 0).rotation.z = -0.12;
  put(easel, new THREE.BoxGeometry(0.05, 2.0, 0.05), ew, 0.38, 1.0, 0).rotation.z = 0.12;
  put(easel, new THREE.BoxGeometry(0.05, 2.0, 0.05), ew, 0, 0.98, -0.4).rotation.x = 0.35;
  put(easel, new THREE.BoxGeometry(0.9, 0.05, 0.08), ew, 0, 0.82, 0.04);
  put(easel, new THREE.PlaneGeometry(0.8, 1.0), wMat(0xffffff, { map: meltPaintingTex() }), 0, 1.36, 0.07);
  const hold = wGroup(easel, 0.14, 1.865, 0.07); hold.rotation.y = Math.PI / 2; hold.add(meltingClock(0.2, 'hang', clockFaceTex(10, 8, { numerals: true })));
  // a Greek vase on a plinth
  const pl = wGroup(g, 3.1, 0, -4.4);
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
  portal(g, 'surreal', easel, { at: v3(-3.0, 1.45, -4.6), r: 0.8 });
  portal(g, 'temples', pl, { at: v3(3.1, 1.42, -4.4), r: 0.55 });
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
  const lab = wGroup(g, -3.0, 0, -7.2), stoneM = wMat(0xd8c6a0, { roughness: 0.95 });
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
  portal(g, 'replay', lab, { at: v3(-3.0, 0.3, -7.2), r: 1.4 });
  portal(g, 'lucid', bl, { at: v3(3.6, 4.5, -8.6), r: 0.9 });
  return { look: v3(0, 1.6, -8), fog: [0xf2c68a, 40, 120], bg: 0xf2c68a };
};

WORLDS.replay = (g) => {
  skyDome(g, [[0, '#0d1018'], [0.5, '#0f1218'], [1, '#08090c']], { glows: [[0.75, 0.02, 240, 'rgba(220,235,255,.25)']] });
  flat(put(g, new THREE.PlaneGeometry(80, 80), wMat(0xffffff, { map: shavingsTex(), roughness: 1 })));
  const MAP = ['#########', '#.....#.#', '#.###.#.#', '#.#...#.#', '#.#.###.#', '#...#...#', '###.#.#.#', '#.....#.#', '####.####'];
  const S = 1.3, WH = 1.25, cellPos = (r, c) => v3((c - 4) * S, 0, (r - 9.2) * S);
  const walls = []; MAP.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '#') walls.push(cellPos(r, c)); }));
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(S, WH, S), wMat(0xffffff, { map: plyTex(), roughness: 0.8 }), walls.length), m4 = new THREE.Matrix4();
  walls.forEach((p, k) => { m4.makeTranslation(p.x, WH / 2, p.z); im.setMatrixAt(k, m4); }); g.add(im);
  const open = (r, c) => !!MAP[r] && MAP[r][c] === '.';
  const key = (r, c) => r * 20 + c, prev = new Map([[key(8, 4), null]]), q = [[8, 4]];
  while (q.length) { const [r, c] = q.shift(); if (r === 1 && c === 7) break; for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nr = r + dr, nc = c + dc; if (open(nr, nc) && !prev.has(key(nr, nc))) { prev.set(key(nr, nc), [r, c]); q.push([nr, nc]); } } }
  const route = []; let cur = [1, 7]; while (cur) { route.unshift(cellPos(cur[0], cur[1])); cur = prev.get(key(cur[0], cur[1])); }
  // place cells: floor spots that light up when the replaying light passes
  const cells = [];
  MAP.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') return; const p = cellPos(r, c); const m = flat(put(g, new THREE.CircleGeometry(0.4, 24), wBasic(0x7fe0ff, { transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false }), p.x, 0.015, p.z)); cells.push({ m, p, lv: 0 }); }));
  const orb = makeGlow(0xbff0ff, 0.9, 1); g.add(orb);
  put(g, new THREE.SphereGeometry(0.07, 12, 10), wBasic(0xeaffff), 0, 0, 0).visible = false;
  const ol = new THREE.PointLight(0x8fe8ff, 1.6, 5, 2); g.add(ol);
  const L = route.length - 1;
  W.updates.push((t, dt) => {
    const u = (t * 1.5) % (2 * L), s = u < L ? u : 2 * L - u, i = Math.min(L - 1, Math.floor(s)), f = s - i;
    const p = route[i].clone().lerp(route[i + 1], f); orb.position.set(p.x, 0.65, p.z); ol.position.set(p.x, 0.9, p.z);
    cells.forEach((cl) => { if (Math.hypot(cl.p.x - p.x, cl.p.z - p.z) < 0.7) cl.lv = 1; cl.lv = Math.max(0, cl.lv - dt * 0.45); cl.m.material.opacity = 0.05 + cl.lv * 0.6; });
  });
  const goal = cellPos(1, 7), cheese = wGroup(g, goal.x, 0, goal.z);
  put(cheese, new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.6, 0), new THREE.Vector2(0, 0.35)]), { depth: 0.4, bevelEnabled: false }), wMat(0xf3c54a, { roughness: 0.6 }), -0.25, 0, -0.2);
  [[-0.1, 0.1], [0.08, 0.06], [-0.18, 0.22]].forEach(([x, y]) => put(cheese, new THREE.CircleGeometry(0.035, 10), wMat(0xc89a2a), x, y, 0.205));
  // an archway at the end of the maze
  const ap = cellPos(1, 1), arch = wGroup(g, ap.x, 0, ap.z); arch.lookAt(v3(0, 0, 0));
  put(arch, new THREE.ExtrudeGeometry(archFrameShape(1.0, 2.0, 0.2), { depth: 0.25, bevelEnabled: false, curveSegments: 20 }), wMat(0xf2ede4, { roughness: 0.5 }), 0, 0, -0.12);
  put(arch, archShape(1.0, 2.0), wBasic(0xfff1c8, { toneMapped: false, transparent: true, opacity: 0.85 }), 0, 0, 0);
  const ag = makeGlow(0xffe2a8, 2.6, 0.45); ag.position.set(0, 1.1, 0.2); arch.add(ag);
  // something huge watching over the far wall
  const eyeTex = canvasTex(128, 128, (c) => { softBlob(c, 64, 64, 62, 'rgba(255,220,90,.5)'); c.fillStyle = '#e8c23a'; c.beginPath(); c.ellipse(64, 64, 44, 36, 0, 0, 7); c.fill(); c.fillStyle = '#0a0806'; c.beginPath(); c.ellipse(64, 64, 6, 32, 0, 0, 7); c.fill(); });
  const cat = wGroup(g, 3.2, 4.2, -18.5);
  const catEyes = [-0.85, 0.85].map((x) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: eyeTex, transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.position.x = x; s.scale.set(1.2, 1.0, 1); cat.add(s); return s; });
  W.updates.push((t) => { const b = Math.sin(t * 0.45) > 0.96 ? 0.08 : 1.0; catEyes.forEach((s) => (s.scale.y += (b - s.scale.y) * 0.3)); cat.position.x = 3.2 + Math.sin(t * 0.2) * 0.6; });
  g.add(new THREE.HemisphereLight(0x8b9cc4, 0x2a2420, 0.5));
  const top = new THREE.SpotLight(0xdde8ff, 1.2, 40, 0.75, 0.8, 1); top.position.set(0, 16, -6); top.target.position.set(0, 0, -6); g.add(top); g.add(top.target);
  portal(g, 'loci', arch, { at: v3(ap.x, 1.2, ap.z), r: 1.1 });
  portal(g, 'threat', cat, { at: v3(3.2, 4.2, -18.5), r: 1.9 });
  return { look: v3(0, 0.9, -6), fog: [0x08090c, 12, 36], bg: 0x08090c };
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
    const b = rnd(-1.1, 1.1), d = rnd(9, 22), pr = wGroup(g, Math.sin(b) * d, rnd(0.5, 1.3), -Math.cos(b) * d);
    const ms = [-0.09, 0.09].map((x) => { const s = new THREE.Sprite(eyeM.clone()); s.position.x = x; s.scale.setScalar(0.16); pr.add(s); return s; });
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
  skyDome(g, [[0, '#5468d0'], [0.25, '#9a98e8'], [0.42, '#f0b6d2'], [0.5, '#ffd8b0'], [0.6, '#f4bfd0'], [1, '#c4a2e4']], { glows: [[0.64, 0.42, 170, 'rgba(255,240,210,.65)']], disc: [0.64, 0.43, 18, '#fffaf0'], wisps: [[0.3, 'rgba(255,255,255,.5)', 14], [0.4, 'rgba(255,230,240,.5)', 12]] });
  g.add(new THREE.HemisphereLight(0xfff0f8, 0xa08ad8, 1.0));
  const sun = new THREE.DirectionalLight(0xfff2dc, 0.9); sun.position.set(8, 6, -10); g.add(sun);
  const stone = wMat(0xe9e2f2, { roughness: 0.8 });
  put(g, new THREE.CylinderGeometry(2.3, 1.2, 0.9, 24), stone, 0, -0.45, 0);
  flat(put(g, new THREE.RingGeometry(2.2, 2.3, 64), wBasic(0xf2c260, { toneMapped: false, side: THREE.DoubleSide }), 0, 0.01, 0));
  const ct = cloudTex();
  cloudSea(g, ct, 110, -9, -2.5, 2.5, 55, 0xfff0f6, 0.85);
  cloudSea(g, ct, 30, 1, 7, 30, 60, 0xffe6f0, 0.5);
  const stairs = wGroup(g, -6.8, -1.5, -11.5);
  for (let k = 0; k < 18; k++) { const a = k * 0.42; put(stairs, new THREE.BoxGeometry(1.1, 0.12, 0.42), stone, Math.cos(a) * 1.1, k * 0.32, Math.sin(a) * 1.1).rotation.y = -a; }
  W.updates.push((t) => { stairs.rotation.y = t * 0.08; });
  put(g, new THREE.ExtrudeGeometry(archFrameShape(1.6, 2.6, 0.24), { depth: 0.3, bevelEnabled: false, curveSegments: 20 }), stone, 6.8, 7.5, -13).rotation.z = Math.PI;
  const dw = wGroup(g, 0.9, 0.3, -11); dw.lookAt(v3(0, 0.3, 0));
  [-0.6, 0.6].forEach((x) => put(dw, new THREE.BoxGeometry(0.16, 2.3, 0.2), stone, x, 1.15, 0));
  put(dw, new THREE.BoxGeometry(1.36, 0.18, 0.22), stone, 0, 2.38, 0);
  put(dw, new THREE.PlaneGeometry(1.04, 2.2), wBasic(0xfff4dc, { toneMapped: false }), 0, 1.1, 0);
  puffs(g, 0.9, 0.0, -11, 5, 1.2, 0xffffff, 0.9);
  const sum = makeLabel('8 − 6 = 2', 0.7, { bg: 'rgba(0,0,0,0)', stroke: null, fg: '#fff6dc', family: FONT_DISPLAY, weight: 400, fontSize: 96 }); sum.position.set(-1.2, 4.0, -7.5); g.add(sum);
  const sg = makeGlow(0xffe6b0, 3.0, 0.3); sg.position.copy(sum.position); g.add(sg);
  W.updates.push((t) => { sum.position.y = 4.0 + Math.sin(t * 0.7) * 0.1; });
  const eye = bigEye(1.3); eye.position.set(-4.4, 2.6, -7.6); eye.lookAt(WORLD_EYE); g.add(eye);
  W.updates.push((t) => { dartEye(eye, t); eye.position.y = 2.6 + Math.sin(t * 0.5) * 0.15; });
  const tp = greekTemple(0.55); tp.position.set(4.7, 0.2, -9); tp.lookAt(v3(0, 0.2, 0)); g.add(tp);
  puffs(g, 4.7, 0.0, -9, 6, 1.6, 0xffffff, 0.9);
  W.updates.push((t) => { tp.position.y = 0.2 + Math.sin(t * 0.6) * 0.12; });
  portal(g, 'rem', eye, { at: v3(-4.4, 2.6, -7.6), r: 1.4 });
  portal(g, 'temples', tp, { at: v3(4.7, 1.1, -9), r: 1.7 });
  return { look: v3(0, 2.0, -8), fog: [0xf0c8dc, 40, 110], bg: 0xf0c8dc };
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
  [-2.0, -4.0, -10.0, -12.0].forEach((z) => { put(g, new THREE.BoxGeometry(1.9, 0.1, 0.8), wool, -4.8, 0.17, z); const b = put(g, new THREE.SphereGeometry(1, 14, 10), cloak, -4.6, 0.26, z); b.scale.set(0.7, 0.12, 0.28); put(g, new THREE.SphereGeometry(0.12, 12, 10), skin, -5.5, 0.3, z); });
  // a curtain stirring in a dark doorway
  const cur = wGroup(g, -5.86, 0, -8.2); cur.rotation.y = Math.PI / 2;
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
  portal(g, 'nightmare', cur, { at: v3(-5.75, 1.2, -8.2), r: 0.95 });
  portal(g, 'threat', snake, { at: v3(2.1, 0.35, -10.4), r: 0.75 });
  return { look: v3(0, 2.0, -12), fog: [0xc08e7c, 35, 120], bg: 0xc08e7c };
};

/* ------------------------------------------------------------------ building and clearing worlds */
function clearWorld() {
  const emojiTexes = new Set(emojiCache.values());
  world.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    ms.forEach((m) => { if (m.map && !SHARED_TEX.has(m.map) && !emojiTexes.has(m.map)) m.map.dispose(); m.dispose(); });
  });
  while (world.children.length) world.remove(world.children[0]);
  worldPick.length = 0; W = null; vrPanel = null;
}
function buildWorld(id) {
  clearWorld();
  W = { id, updates: [], portals: [], hint: false, look: v3(0, 1.5, -6) };
  RNG = seeded(id);
  const out = WORLDS[id](world) || {};
  RNG = Math.random;
  if (out.look) W.look = out.look;
  scene.background.set(out.bg != null ? out.bg : 0x101020);
  const f = out.fog || [0x101020, 30, 90]; scene.fog.color.set(f[0]); scene.fog.near = f[1]; scene.fog.far = f[2];
  W.updates.push(portalUpdate);
  buildVRPanel();
}
function refreshWorldInfo() {
  const id = state.current, node = NODES[id], n = node.next.length;
  $('#wcPlace').textContent = PLACES[id]; $('#wcTitle').textContent = node.title; $('#wcText').textContent = node.text;
  $('#wcFind').textContent = (isKept(id) ? 'Kept. ' : '') + `Look around: ${n} glowing things here lead deeper.`;
}
let bannerTimer = 0;
function showBanner() {
  const b = $('#banner'); $('#bnPlace').textContent = PLACES[state.current]; $('#bnTitle').textContent = NODES[state.current].title;
  b.classList.add('on'); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => b.classList.remove('on'), reduceMotion ? 1400 : 2400);
}
function vrCardTexture(id) {
  const node = NODES[id];
  return canvasTex(900, 640, (c, w, h) => {
    c.fillStyle = '#f6efdf'; roundRect(c, 4, 4, w - 8, h - 8, 28); c.fill(); c.lineWidth = 6; c.strokeStyle = '#6d4a7e'; c.stroke();
    c.textBaseline = 'alphabetic'; c.fillStyle = '#6d4a7e'; c.font = `italic 34px ${FONT_DISPLAY}`; c.fillText(PLACES[id], 48, 78, w - 96);
    c.fillStyle = '#24264a'; c.font = `64px ${FONT_DISPLAY}`; c.fillText(node.title, 48, 150, w - 96);
    c.fillStyle = '#3d3a55'; c.font = `34px ${FONT_UI}`; wrapLines(c, node.text, w - 96).forEach((l, i) => c.fillText(l, 48, 214 + i * 46));
    c.fillStyle = '#9a6512'; c.font = `italic 30px ${FONT_DISPLAY}`; c.fillText((isKept(id) ? 'Kept. ' : '') + 'Point at anything glowing to go deeper.', 48, h - 44, w - 96);
  });
}
function buildVRPanel() {
  if (vrPanel) {
    vrPanel.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } const k = worldPick.indexOf(o); if (k >= 0) worldPick.splice(k, 1); });
    world.remove(vrPanel); vrPanel = null;
  }
  if (!inVR || !W) return;
  const p = wGroup(world, -1.3, 0, -1.4); p.lookAt(v3(0, 0, 0));
  put(p, new THREE.PlaneGeometry(1.0, 0.71), wBasic(0xffffff, { map: vrCardTexture(state.current), toneMapped: false, fog: false }), 0, 1.45, 0);
  const back = makePlaque('Back to the palace', 'back', 0.5); back.position.set(-0.24, 0.98, 0.02); p.add(back); worldPick.push(back);
  if (state.current !== 'root') { const kp = makePlaque(isKept(state.current) ? 'Already kept' : 'Keep this', 'keep', 0.42); kp.position.set(0.28, 0.98, 0.02); p.add(kp); worldPick.push(kp); }
  vrPanel = p;
}

