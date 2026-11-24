// 장소와 장소 사이의 굴 갈림길: 여기서 이어지는 질문마다 터널이 하나씩 열리고, 하나를 골라 들어간다
import { FONT_DISPLAY, reduceMotion } from './env.js';
import { IS_DREAM, NODES, TYPE, threadsOf } from './content.js';
import { isSeen } from './store.js';
import { W, worldPick } from './palace-scene.js';
import { canvasTex, noiseTex, put, rnd, v3, wBasic, wGroup, wMat, motes } from './world-kit.js';
import { makeGlow } from './textures.js';
import { addSpot } from './discover.js';
import { goTunnel } from './travel.js';

// each kind of thread has its own light, so a deeper tunnel reads differently from a leap
export const TINT = { deeper: 0xffa040, sideways: 0x6fd6ff, leap: 0xc58cff };
const R = 7, MOUTH = 0.85, LEN = 5;
export const EYE = new THREE.Vector3(0, 1.6, 1.8); // stand back a little, so every tunnel is in view
const loader = new THREE.TextureLoader();

// what waits at the end of a tunnel: the place's painted glimpse or a render of its room; a lit question mark until it loads
function endTexture(id, tint) {
  const col = '#' + new THREE.Color(tint).getHexString();
  const tex = canvasTex(512, 288, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); g.addColorStop(0, col); g.addColorStop(1, '#120c08');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,246,228,.75)'; c.font = `140px ${FONT_DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', w / 2, h / 2 + 6);
  });
  if (IS_DREAM) loader.load(`assets/fork/${id}.jpg`, (t) => { t.encoding = THREE.sRGBEncoding; tex.image = t.image; tex.needsUpdate = true; });
  return tex;
}
// the tunnels from a place: places not seen first, at most five
export function branchesFrom(from) {
  const all = threadsOf(from);
  return [...all.filter((t) => !isSeen(t.to)), ...all.filter((t) => isSeen(t.to))].slice(0, 5);
}

export function build(g, from) {
  // the chamber: a hollow of packed earth, roots overhead, one warm lantern on the floor
  const earth = noiseTex('#3a2a1c', { blobs: [['rgba(20,12,6,.45)', 30, 20, 70], ['rgba(110,80,50,.28)', 24, 10, 40]], speck: [9000, 'rgba(0,0,0,', 'rgba(255,230,190,', 0.08], repeat: [4, 2] });
  // the walls are drawn first and write no depth, so the tunnels, which run on past them, are seen all the way down
  const walls = put(g, new THREE.SphereGeometry(8, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.62), wMat(0x6a4c34, { map: earth, side: THREE.BackSide, roughness: 1, depthWrite: false }), 0, -1.2, 0);
  walls.renderOrder = -1;
  const floor = put(g, new THREE.CircleGeometry(7.9, 40), wMat(0x4a3424, { map: earth, roughness: 1 }), 0, 0, 0); floor.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 14; i++) {
    const a = rnd(0, Math.PI * 2), r = rnd(1.5, 6), x = Math.cos(a) * r, z = Math.sin(a) * r, top = 5.2 - r * 0.35;
    const pts = [v3(x, top, z), v3(x + rnd(-0.4, 0.4), top - rnd(0.6, 1.2), z + rnd(-0.4, 0.4)), v3(x + rnd(-0.6, 0.6), top - rnd(1.4, 2.4), z + rnd(-0.6, 0.6))];
    put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, rnd(0.015, 0.05), 5), wMat(0x5a4030, { roughness: 1 }));
  }
  const lantern = wGroup(g, 0, 0, -1.4);
  put(lantern, new THREE.CylinderGeometry(0.09, 0.11, 0.26, 10), wBasic(0xffd9a0, { toneMapped: false }), 0, 0.13, 0);
  const lg = makeGlow(0xffb060, 1.4, 0.55); lg.position.set(0, 0.15, 0); lantern.add(lg);
  const warm = new THREE.PointLight(0xffa860, 2.4, 12, 1.6); warm.position.set(0, 0.6, -1.4); g.add(warm);
  g.add(new THREE.HemisphereLight(0x8a7a9a, 0x2a1a0c, 0.5));
  motes(g, 70, 0xffd8a0, [-4, 4, 0.2, 3.5, -5, 1], 0.05, 0.05, 0.6);

  // the tunnels, on an arc in front of you
  const bs = branchesFrom(from), n = bs.length, spread = Math.min(76, 19 * (n - 1));
  bs.forEach((t, k) => {
    const deg = n === 1 ? 0 : -spread / 2 + (spread * k) / (n - 1), a = (deg * Math.PI) / 180;
    const dir = v3(Math.sin(a), 0, -Math.cos(a)), mouth = dir.clone().multiplyScalar(R).setY(1.45);
    const been = isSeen(t.to), tint = been ? 0x8a8070 : TINT[t.type] || TINT.leap;
    const tun = wGroup(g, mouth.x, mouth.y, mouth.z); tun.lookAt(mouth.clone().add(dir));
    // the bore: earth inside, lit from deep down
    const bore = put(tun, new THREE.CylinderGeometry(MOUTH, MOUTH * 0.75, LEN, 24, 1, true), wMat(0x5a402c, { map: earth, side: THREE.BackSide, roughness: 1 }), 0, 0, LEN / 2);
    bore.rotation.x = Math.PI / 2;
    const ring = put(tun, new THREE.TorusGeometry(MOUTH, 0.06, 8, 40), wBasic(tint, { toneMapped: false, transparent: true, opacity: been ? 0.35 : 0.85, fog: false }), 0, 0, 0);
    const deep = new THREE.PointLight(tint, been ? 0.6 : 2.2, LEN + 2, 2); deep.position.set(0, 0, LEN * 0.55); tun.add(deep);
    // the place at the end, like light at the end of a tunnel
    const pic = put(tun, new THREE.PlaneGeometry(MOUTH * 1.36, MOUTH * 0.77), wBasic(been ? 0x9a9a9a : 0xffffff, { map: endTexture(t.to, tint), toneMapped: false, fog: false }), 0, 0, LEN - 0.4);
    pic.rotation.y = Math.PI;
    const halo = makeGlow(tint, MOUTH * 3.2, been ? 0.12 : 0.3); tun.add(halo);
    // the mouth is what you point at; a hover brightens the ring and draws you a little way in
    const pick = put(g, new THREE.CircleGeometry(MOUTH, 24), wBasic(0x000000, { visible: false }), mouth.x, mouth.y, mouth.z); pick.lookAt(v3(0, mouth.y, 0));
    const P = { id: t.to, pick, deep: mouth.clone().add(dir.clone().multiplyScalar(LEN * 0.8)), hover: false };
    pick.userData.pick = { kind: 'portal', id: t.to, type: t.type, tease: t.tease };
    pick.userData.hover = (on) => { P.hover = on; };
    worldPick.push(pick); W.portals.push(P);
    W.updates.push((tt) => {
      const on = P.hover ? 1 : 0;
      ring.material.opacity += ((been ? 0.35 : 0.85) + on * 0.15 - ring.material.opacity) * 0.2;
      halo.material.opacity = (been ? 0.12 : 0.28) + on * 0.25 + (reduceMotion || been ? 0 : 0.06 * Math.sin(tt * 2 + k));
      deep.intensity = (been ? 0.6 : 2.2) * (1 + on * 0.5);
    });
    // its label: what kind of thread, and the question it follows
    const ty = TYPE[t.type] || TYPE.leap;
    // labels take turns above and below their tunnels, so neighbours never overlap
    const below = k % 2 === 1;
    addSpot({ id: 'branch:' + t.to, kind: 'branch', below, at: mouth.clone().setY(below ? mouth.y - MOUTH - 0.35 : mouth.y + MOUTH + 0.35), chip: `${ty.icon} ${ty.word}${been ? ' · been' : ''}`, tip: been ? `${t.tease} (${NODES[t.to].title})` : t.tease, act: () => goTunnel(t.to, 'fork') });
  });
  return { look: v3(0, 1.35, -R), fog: [0x140d08, 9, 22], bg: 0x0a0705, branches: bs };
}
