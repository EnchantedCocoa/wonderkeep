// The REM sleep lab, and its interaction: move the clock through the night and watch the stages change
import { W } from '../palace-scene.js';
import { makeCanvas } from '../helpers.js';
import { texFrom } from '../renderer.js';
import { put, room, v3, wBasic, wGroup, wMat } from '../world-kit.js';
import { NIGHT, clockFaceTex, hypnogramTex, monitorScreen, panelTex, tilesTex } from '../world-textures.js';
import { bedWithSleeper } from '../world-objects.js';
import { portal } from '../worlds.js';
import { swapIn } from '../assets.js';
import { addSpot } from '../discover.js';
import { startTry } from '../room.js';

const MODELS = new URLSearchParams(location.search).get('models') !== 'off';
let R = null; // what the interaction moves: the monitor, the clock, the night bar

export function build(g) {
  // a small lab at night: one amber desk lamp by the sleeper, moonlight through a window, everything else in indigo
  room(g, { w: 5.6, z0: -4.4, z1: 1.9, h: 2.8, floor: wMat(0x4a5080, { map: tilesTex('#8d9aa8', '#6b7682', 8, [4, 4]), roughness: 0.5 }), wall: wMat(0x2e3462, { map: panelTex(), roughness: 0.9 }), ceil: wMat(0x171932) }); // indigo night, as in the intro paintings
  // EEG electrodes are painted on the scalp, above the hairline
  const bed = bedWithSleeper(g, 0.35, -2.9, { blanket: 0x5a6fa0, frame: 0x6a6f80, electrodes: true }); bed.group.scale.setScalar(1.18);
  // the eyes under closed lids: in REM they jump side to side, in other stages they rest
  let look = 0, want = 0, next = 0, burst = 0, now = 0;
  W.updates.push((t) => {
    now = t;
    if (R.scr.stage === 'REM' || t < burst) { if (t > next) { want = [-1, 1, -1, 0, 1][Math.floor(t * 7) % 5]; next = t + 0.18 + (Math.floor(t * 13) % 4) * 0.08; } } else want = 0;
    look += (want - look) * 0.5; bed.look(look);
  });
  W.updates.push((t) => bed.breathe(t, 0.06, 1.6));
  // the wires from the cap run to the recorder on the wall
  put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(-0.62, 1.06, -2.9), v3(-0.9, 1.5, -3.5), v3(-1.5, 1.45, -4.1), v3(-1.75, 1.3, -4.33)]), 30, 0.012, 5), wMat(0x3a4a6a));
  put(g, new THREE.BoxGeometry(0.4, 0.28, 0.12), wMat(0x50566a), -1.75, 1.3, -4.34);
  // the overnight monitor: brain, eyes, chin muscle
  const mon = wGroup(g, 1.95, 0, -2.5); mon.lookAt(v3(0, 0, 0.6));
  put(mon, new THREE.CylinderGeometry(0.3, 0.3, 0.04, 20), wMat(0x3a3f46), 0, 0.05, 0);
  put(mon, new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8), wMat(0x6a7078), 0, 0.6, 0);
  put(mon, new THREE.BoxGeometry(1.1, 0.72, 0.06), wMat(0x1d2126), 0, 1.42, 0);
  const scr = monitorScreen(); put(mon, new THREE.PlaneGeometry(1.0, 0.63), wBasic(0xffffff, { map: scr.tex, toneMapped: false }), 0, 1.42, 0.032);
  let acc = 0; W.updates.push((t, dt) => { acc += dt; if (acc > 0.09) { acc = 0; scr.draw(t); } });
  const clock = put(g, new THREE.CircleGeometry(0.3, 40), wBasic(0xb8b8c8, { map: clockFaceTex(4, 10), transparent: true }), 0.75, 2.12, -4.38);
  // under the clock, a bar of the night that fills in as you pass through it (hidden until the interaction starts)
  const barCanvas = makeCanvas(512, 40), bar = put(g, new THREE.PlaneGeometry(1.3, 0.1), wBasic(0xffffff, { map: texFrom(barCanvas), toneMapped: false, transparent: true }), 0.75, 1.72, -4.37);
  bar.visible = false;
  R = { scr, clock, bar, barCanvas };
  const hp = wGroup(g, -0.75, 1.95, -4.37);
  put(hp, new THREE.BoxGeometry(1.32, 0.84, 0.03), wMat(0x22262c), 0, 0, -0.01);
  put(hp, new THREE.PlaneGeometry(1.26, 0.79), wBasic(0x9a9ab0, { map: hypnogramTex() }), 0, 0, 0.01);
  // nightstand and the lamp: the one warm light in the room
  const stand = put(g, new THREE.BoxGeometry(0.5, 0.6, 0.45), wMat(0x6a5a4a), -1.3, 0.3, -3.35);
  const lampBase = put(g, new THREE.CylinderGeometry(0.05, 0.08, 0.3, 12), wMat(0x5a5f66), -1.3, 0.75, -3.35);
  const lampShade = put(g, new THREE.CylinderGeometry(0.1, 0.17, 0.18, 16, 1, true), wBasic(0xffd9a0, { side: THREE.DoubleSide, toneMapped: false }), -1.3, 0.97, -3.35);
  // CC0 models from Poly Haven replace the simple shapes once they load (?models=off keeps the shapes, to compare)
  if (MODELS) {
    const here = W, stale = () => W !== here, M = 'assets/rooms/rem/';
    swapIn(g, bed.frame, M + 'old_bed_frame/old_bed_frame_1k.gltf', { stale });
    swapIn(g, [stand], M + 'painted_wooden_nightstand/painted_wooden_nightstand_1k.gltf', { stale, by: 'height' });
    swapIn(g, [lampBase, lampShade], M + 'desk_lamp_arm_01/desk_lamp_arm_01_1k.gltf', { stale, by: 'height', grow: 1.7 });
  }
  const lamp = new THREE.PointLight(0xffa040, 2.6, 6, 2); lamp.position.set(-1.05, 1.2, -3.05); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.004; lamp.shadow.radius = 4; g.add(lamp);
  // a window on the right wall, and moonlight falling across the floor
  const win = wGroup(g, 2.79, 1.55, -1.6); win.rotation.y = -Math.PI / 2;
  put(win, new THREE.PlaneGeometry(1.3, 1.5), wBasic(0x8fa4ff, { toneMapped: false }), 0, 0, 0);
  [[0, 0, 0.06, 1.5], [0, 0, 1.3, 0.06], [-0.65, 0, 0.08, 1.6], [0.65, 0, 0.08, 1.6], [0, 0.78, 1.4, 0.08], [0, -0.78, 1.4, 0.08]].forEach(([x, y, w, h]) => put(win, new THREE.BoxGeometry(w, h, 0.05), wMat(0x2a2c40), x, y, 0.02));
  const moon = new THREE.SpotLight(0x7f95ff, 1.5, 12, 0.5, 0.6, 1.2); moon.position.set(6.5, 3.6, -1.6); moon.target.position.set(-0.8, 0, -1.2); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.003; g.add(moon, moon.target);
  // a lab rat asleep in its cage
  put(g, new THREE.BoxGeometry(1.0, 0.05, 0.4), wMat(0x6a5a4a), -2.2, 1.05, -4.15);
  const cage = wGroup(g, -2.2, 1.075, -4.15);
  put(cage, new THREE.BoxGeometry(0.7, 0.06, 0.34), wMat(0xd8cfa8), 0, 0.03, 0);
  const bp = [], hx = 0.36, hz = 0.18, hy = 0.42;
  for (let x = -hx; x <= hx + 1e-6; x += 0.06) bp.push(x, 0, hz, x, hy, hz, x, 0, -hz, x, hy, -hz);
  for (let z = -hz; z <= hz + 1e-6; z += 0.06) bp.push(-hx, 0, z, -hx, hy, z, hx, 0, z, hx, hy, z);
  for (const y of [0, hy]) bp.push(-hx, y, -hz, hx, y, -hz, hx, y, -hz, hx, y, hz, hx, y, hz, -hx, y, hz, -hx, y, hz, -hx, y, -hz);
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
  cage.add(new THREE.LineSegments(bg, new THREE.LineBasicMaterial({ color: 0x9aa0b6 })));
  const fur = wMat(0xece6de, { roughness: 0.9 });
  const rat = put(cage, new THREE.SphereGeometry(1, 16, 12), fur, 0.04, 0.11, 0); rat.scale.set(0.11, 0.06, 0.075);
  put(cage, new THREE.SphereGeometry(0.05, 12, 10), fur, -0.08, 0.1, 0.03);
  put(cage, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0.14, 0.08, 0), v3(0.2, 0.07, 0.06), v3(0.12, 0.07, 0.12), v3(0.0, 0.07, 0.1)]), 12, 0.008, 5), wMat(0xe0a8a0));
  W.updates.push((t) => { rat.scale.y = 0.06 * (1 + 0.08 * Math.sin(t * 3)); });
  g.add(new THREE.HemisphereLight(0x4a56a8, 0x14122a, 0.16));
  const ml = new THREE.PointLight(0x6fd6ff, 0.7, 3.5, 2); ml.position.set(1.6, 1.4, -2.1); g.add(ml);
  g.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) { o.castShadow = !o.geometry.type.startsWith('Plane'); o.receiveShadow = true; } });
  portal(g, 'paralysis', bed.group, { at: v3(0.4, 0.95, -2.9), r: 0.95 });
  portal(g, 'lucid', mon, { at: v3(1.95, 1.42, -2.5), r: 0.6 });
  portal(g, 'replay', cage, { at: v3(-2.2, 1.3, -4.15), r: 0.5 });
  // what there is to find here: the eyes, the still body, and the clock you can run through the night
  addSpot({ id: 'eyes', at: v3(-0.55, 1.12, -2.9), act: () => { burst = now + 3; } });
  addSpot({ id: 'limp', at: v3(1.05, 0.9, -2.6) });
  addSpot({ id: 'clock', kind: 'try', at: v3(0.75, 2.12, -4.3), act: startTry });
  return { look: v3(0.15, 1.15, -3), fog: [0x10122a, 8, 26], bg: 0x0a0b18 };
}

/* ------------------------------------------------------------------ the interaction: 11 p.m. to 7 a.m. */
export const tryFinds = 'clock'; // running the night through writes the clock's line into the journal
const END = 480, STEP = 5;
const NAME = { W: 'awake', N1: 'light sleep', N2: 'light sleep', N3: 'deep sleep', REM: 'REM sleep' };
const stageAt = (m) => { let s = NIGHT[0][1]; for (const [at, st] of NIGHT) if (at <= m) s = st; return s; };
const timeOf = (m) => { const t = 23 * 60 + m, h = Math.floor(t / 60) % 24, mm = t % 60; return { h, mm, h12: h % 12 || 12, ap: h < 12 ? 'a.m.' : 'p.m.' }; };
const timeText = (m) => { const { h12, mm, ap } = timeOf(m); return `${h12}:${String(mm).padStart(2, '0')} ${ap}`; };
// the night bar: the part you have passed, with the REM periods in it lit
function drawBar(m) {
  const c = R.barCanvas, g = c.getContext('2d'), x = (min) => 4 + (min / END) * (c.width - 8);
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = 'rgba(20,22,44,.85)'; g.fillRect(0, 8, c.width, 24);
  g.fillStyle = 'rgba(160,170,200,.55)'; g.fillRect(4, 12, x(m) - 4, 16);
  NIGHT.forEach(([at, st], i) => { if (st !== 'REM' || at > m) return; const to = Math.min(NIGHT[i + 1][0], m); g.fillStyle = '#ffb347'; g.fillRect(x(at), 10, x(to) - x(at), 20); });
  R.bar.material.map.needsUpdate = true;
}
export function interaction(ctx) {
  let m = 0, done = false, timer = 0;
  const slider = document.createElement('input');
  Object.assign(slider, { type: 'range', min: 0, max: END, step: STEP, value: 0, id: 'remClock' });
  slider.setAttribute('aria-label', 'Time of night');
  const set = (v) => {
    m = Math.max(0, Math.min(END, Math.round(v / STEP) * STEP)); slider.value = m;
    const st = stageAt(m), { h12, mm, h } = timeOf(m);
    R.scr.stage = st; R.scr.clock = `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    const old = R.clock.material.map; R.clock.material.map = clockFaceTex(h12 % 12, mm); old.dispose();
    drawBar(m);
    slider.setAttribute('aria-valuetext', `${timeText(m)}, ${NAME[st]}`);
    ctx.setHint(m < END ? `${timeText(m)}: ${NAME[st]}. Move the clock on to 7 a.m.` : `7:00 a.m.: morning.`);
    if (m >= END && !done) { done = true; setTimeout(ctx.onDone, ctx.reduceMotion ? 100 : 900); }
  };
  let fm = 0; // the night in minutes, unrounded, for smooth dragging
  slider.addEventListener('input', () => { fm = +slider.value; set(fm); });
  // drag the clock hand round: a quarter turn of the hour hand is three hours
  const face = new THREE.Plane(new THREE.Vector3(0, 0, 1), -R.clock.position.z), hit = new THREE.Vector3(), C = R.clock.position;
  const angle = (ray) => (ray.intersectPlane(face, hit) ? (Math.atan2(hit.x - C.x, hit.y - C.y) * 180) / Math.PI : null);
  let last = null;
  ctx.pick(R.clock, { tip: 'Drag the clock hand round to move through the night', drag: {
    start: (ray) => { last = angle(ray); },
    move: (ray) => { const a = angle(ray); if (a == null || last == null) return; const d = ((a - last + 540) % 360) - 180; last = a; fm = Math.max(0, Math.min(END, fm + d * 2)); set(fm); },
  } });
  R.bar.visible = true; ctx.addControl(slider); set(0);
  setTimeout(() => slider.focus({ preventScroll: true }), 60);
  return {
    // plays the night for you: smoothly, or in four jumps with reduced motion
    showMe() { clearInterval(timer); timer = setInterval(() => { fm = m + (ctx.reduceMotion ? 120 : 10); set(fm); if (m >= END) clearInterval(timer); }, ctx.reduceMotion ? 700 : 120); },
    dispose() { clearInterval(timer); slider.remove(); },
  };
}
