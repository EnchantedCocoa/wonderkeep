import { makeGlow } from '../textures.js';
import { W, archFrameShape } from '../palace-scene.js';
import { archShape, canvasTex, flat, put, skyDome, softBlob, v3, wBasic, wGroup, wMat } from '../world-kit.js';
import { plyTex, shavingsTex } from '../world-textures.js';
import { portal } from '../worlds.js';

const NEURONS = 14;
let R = null; // what the interaction moves: the rat, the floor spots, the neurons, the lights

// The memory replay room: a rat maze seen from a ledge. You steer the rat to the cheese; lights out, its place cells replay your run.
export function build(g) {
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
  const S = 1.3, WH = 0.5, cellPos = (r, c) => v3((c - 4) * S, B, (r - 9.4) * S);
  const walls = []; MAP.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '#') walls.push(cellPos(r, c)); }));
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(S, WH, S), wMat(0xffffff, { map: plyTex(), roughness: 0.8 }), walls.length), m4 = new THREE.Matrix4();
  walls.forEach((p, k) => { m4.makeTranslation(p.x, B + WH / 2, p.z); im.setMatrixAt(k, m4); }); g.add(im);
  const open = (r, c) => !!MAP[r] && MAP[r][c] === '.';
  const key = (r, c) => r * 20 + c;
  // floor spots, one per open square: each takes the colour of its place cell once the rat has been there, and flashes when that cell fires
  const spots = new Map();
  MAP.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') return; const p = cellPos(r, c); const m = flat(put(g, new THREE.CircleGeometry(0.42, 24), wBasic(0x7fe0ff, { transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false }), p.x, B + 0.015, p.z)); spots.set(key(r, c), { m, r, c, lv: 0, cell: -1 }); }));
  // the place cells, a row of neurons above the far wall: the next one in the row is given to each new square the rat reaches
  const neurons = [];
  for (let k = 0; k < NEURONS; k++) {
    const col = new THREE.Color().setHSL((k / NEURONS) * 0.8, 0.85, 0.6), x = (k - (NEURONS - 1) / 2) * 0.52;
    const n = put(g, new THREE.SphereGeometry(0.13, 16, 12), wMat(0x30343c, { emissive: col, emissiveIntensity: 0, roughness: 0.5 }), x, 0.25, -12.7);
    const glow = makeGlow(col.getHex(), 0.9, 0); glow.position.copy(n.position); g.add(glow);
    neurons.push({ n, glow, col, lv: 0, used: false });
  }
  put(g, new THREE.BoxGeometry(NEURONS * 0.52 + 0.3, 0.05, 0.05), wMat(0x50565e), 0, 0.25, -12.85); // the electrode bar they hang from
  // the rat, steered by you: body, head, ears, tail
  const fur = wMat(0x9a948c, { roughness: 0.9 }), pink = wMat(0xd89a94, { roughness: 0.7 });
  const rat = new THREE.Group(); g.add(rat);
  const body = put(rat, new THREE.SphereGeometry(1, 20, 14), fur, 0, 0.17, 0); body.scale.set(0.17, 0.15, 0.3);
  put(rat, new THREE.SphereGeometry(0.1, 16, 12), fur, 0, 0.17, -0.33).scale.set(1, 0.95, 1.4);
  put(rat, new THREE.SphereGeometry(0.025, 8, 6), pink, 0, 0.17, -0.47);
  [-1, 1].forEach((s) => { const e = put(rat, new THREE.SphereGeometry(0.05, 12, 8), pink, s * 0.07, 0.27, -0.27); e.scale.set(1, 1, 0.35); });
  put(rat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0, 0.12, 0.28), v3(0.06, 0.06, 0.5), v3(-0.05, 0.03, 0.72), v3(0.02, 0.03, 0.9)]), 16, 0.018, 6), pink);
  rat.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const start = cellPos(8, 4); rat.position.copy(start);
  const hemi = new THREE.HemisphereLight(0x8b9cc4, 0x2a2420, 0.5); g.add(hemi);
  const ratLight = new THREE.PointLight(0xffe6b0, 0.7, 4, 2); g.add(ratLight);
  R = { MAP, open, key, cellPos, B, spots, neurons, rat, hemi, ratLight, goal: [1, 7], at: [8, 4], want: start.clone(), face: 0 };
  W.updates.push((t, dt) => {
    rat.position.lerp(R.want, Math.min(1, dt * 12));
    rat.rotation.y += (((R.face - rat.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 10);
    ratLight.position.set(rat.position.x, B + 1.4, rat.position.z);
    if (!R.asleep) body.scale.y = 0.15 * (1 + 0.04 * Math.sin(t * 9));
    spots.forEach((s) => { s.lv = Math.max(0, s.lv - dt * 1.6); s.m.material.opacity = (s.cell >= 0 ? 0.18 : 0.05) + s.lv * 0.6; });
    neurons.forEach((nr) => { nr.lv = Math.max(0, nr.lv - dt * 2.2); nr.n.material.emissiveIntensity = (nr.used ? 0.25 : 0) + nr.lv * 2.2; nr.glow.material.opacity = nr.lv * 0.9; });
  });
  const goal = cellPos(1, 7), cheese = wGroup(g, goal.x, B, goal.z);
  put(cheese, new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.6, 0), new THREE.Vector2(0, 0.35)]), { depth: 0.4, bevelEnabled: false }), wMat(0xf3c54a, { roughness: 0.6 }), -0.25, 0, -0.2);
  R.cheese = cheese;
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
  const top = new THREE.SpotLight(0xdde8ff, 1.2, 40, 0.75, 0.8, 1); top.position.set(0, 14, -6); top.target.position.set(0, B, -6); top.castShadow = true; top.shadow.mapSize.set(1024, 1024); g.add(top); g.add(top.target); R.top = top;
  portal(g, 'loci', arch, { at: v3(ap.x, B + 1.2, ap.z), r: 1.1 });
  portal(g, 'threat', cat, { at: v3(3.2, 2.6, -17.5), r: 1.9 });
  return { look: v3(0, -1.9, -5.6), fog: [0x08090c, 12, 36], bg: 0x08090c };
}

/* ------------------------------------------------------------------ the interaction: run, then sleep */
const DIRS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
const NAMES = { ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right' };
// the shortest way between two squares, without the first one
function pathTo(from, to) {
  const prev = new Map([[R.key(...from), null]]), q = [from];
  while (q.length) {
    const [r, c] = q.shift(); if (r === to[0] && c === to[1]) break;
    for (const [dr, dc] of Object.values(DIRS)) { const n = [r + dr, c + dc]; if (R.open(...n) && !prev.has(R.key(...n))) { prev.set(R.key(...n), [r, c]); q.push(n); } }
  }
  if (!prev.has(R.key(...to))) return [];
  const out = []; for (let cur = to; cur && R.key(...cur) !== R.key(...from); cur = prev.get(R.key(...cur))) out.unshift(cur);
  return out;
}
export function interaction(ctx) {
  const seq = [], t0 = performance.now(); let queue = [], timer = 0, phase = 'run', used = 0, runSec = 0, gone = false;
  // entering a square fires its place cell, giving it one the first time
  const enter = (r, c) => {
    const s = R.spots.get(R.key(r, c));
    if (s.cell < 0 && used < NEURONS) { s.cell = used++; R.neurons[s.cell].used = true; s.m.material.color.copy(R.neurons[s.cell].col); }
    s.lv = 1; if (s.cell >= 0) { R.neurons[s.cell].lv = 1; seq.push(s); }
  };
  const step = ([dr, dc]) => {
    if (phase !== 'run') return false;
    const [r, c] = R.at, n = [r + dr, c + dc]; if (!R.open(...n)) return false;
    R.at = n; R.want.copy(R.cellPos(...n)); R.face = Math.atan2(-dc, -dr); enter(...n);
    if (n[0] === R.goal[0] && n[1] === R.goal[1]) sleep();
    return true;
  };
  // walks a queue of squares, one every 0.22 s (clicks and Show me)
  const walkQueue = () => { clearInterval(timer); timer = setInterval(() => { const n = queue.shift(); if (!n || !step([n[0] - R.at[0], n[1] - R.at[1]])) { clearInterval(timer); queue = []; } }, ctx.reduceMotion ? 120 : 220); };
  const goTo = (to) => { if (phase !== 'run') return; queue = pathTo(R.at, to); walkQueue(); };
  // lights out: the rat curls up; the cells fire again in the same order, faster, while nothing moves
  function sleep() {
    phase = 'sleep'; clearInterval(timer); runSec = Math.round((performance.now() - t0) / 1000);
    ctx.setHint('Lights out. The rat sleeps. Watch the cells above the maze.');
    let k = 0; const dim = setInterval(() => { k = Math.min(1, k + 0.08); R.top.intensity = 1.2 * (1 - 0.98 * k); R.hemi.intensity = 0.5 * (1 - 0.9 * k); R.ratLight.intensity = 0.7 * (1 - k); if (k >= 1) clearInterval(dim); }, ctx.reduceMotion ? 10 : 60);
    R.asleep = true; R.rat.children[0].scale.y = 0.11;
    const gap = 90; // ms between cells in the replay; your run took far longer
    let i = 0; setTimeout(() => {
      if (gone) return;
      timer = setInterval(() => {
        if (i < seq.length) { const s = seq[i++]; s.lv = 1; R.neurons[s.cell].lv = 1; return; }
        clearInterval(timer);
        const fast = Math.max(2, Math.round((runSec * 1000) / Math.max(1, seq.length * gap)));
        setTimeout(() => ctx.onDone(`Your run took ${runSec} seconds. Asleep, the same cells fired in the same order in ${((seq.length * gap) / 1000).toFixed(1)} seconds, about ${fast} times faster.`), ctx.reduceMotion ? 100 : 1200);
      }, gap);
    }, ctx.reduceMotion ? 200 : 1600);
  }
  // keyboard: the arrow keys anywhere in the room, plus four buttons for touch and screen readers
  const onKey = (e) => { if (!DIRS[e.key] || (e.target.closest && e.target.closest('input,textarea,select'))) return; e.preventDefault(); queue = []; clearInterval(timer); step(DIRS[e.key]); };
  window.addEventListener('keydown', onKey);
  const pad = document.createElement('div'); pad.className = 'pad'; pad.setAttribute('role', 'group'); pad.setAttribute('aria-label', 'Steer the rat');
  for (const k of ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight']) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn quiet'; b.textContent = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' }[k]; b.setAttribute('aria-label', NAMES[k]); b.addEventListener('click', () => step(DIRS[k])); pad.append(b); }
  ctx.addControl(pad);
  // the mouse: click any square and the rat runs there
  R.spots.forEach((s) => ctx.pick(s.m, { tip: 'Send the rat here', click: () => goTo([s.r, s.c]) }));
  ctx.pick(R.cheese, { tip: 'Send the rat to the cheese', click: () => goTo(R.goal) });
  ctx.setHint('Steer the rat to the cheese: arrow keys, or click a square. Each new square gets its own cell above the maze.');
  enter(...R.at);
  return {
    showMe() { goTo(R.goal); },
    dispose() { gone = true; clearInterval(timer); window.removeEventListener('keydown', onKey); pad.remove(); },
  };
}
