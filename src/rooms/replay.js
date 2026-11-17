import { makeGlow } from '../textures.js';
import { W, archFrameShape } from '../palace-scene.js';
import { archShape, canvasTex, flat, put, skyDome, softBlob, v3, wBasic, wGroup, wMat } from '../world-kit.js';
import { plyTex, shavingsTex } from '../world-textures.js';
import { portal } from '../worlds.js';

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
  const S = 1.3, WH = 1.1, cellPos = (r, c) => v3((c - 4) * S, B, (r - 9.4) * S);
  const walls = []; MAP.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '#') walls.push(cellPos(r, c)); }));
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(S, WH, S), wMat(0xffffff, { map: plyTex(), roughness: 0.8 }), walls.length), m4 = new THREE.Matrix4();
  walls.forEach((p, k) => { m4.makeTranslation(p.x, B + WH / 2, p.z); im.setMatrixAt(k, m4); }); g.add(im);
  const open = (r, c) => !!MAP[r] && MAP[r][c] === '.';
  const key = (r, c) => r * 20 + c, prev = new Map([[key(8, 4), null]]), q = [[8, 4]];
  while (q.length) { const [r, c] = q.shift(); if (r === 1 && c === 7) break; for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nr = r + dr, nc = c + dc; if (open(nr, nc) && !prev.has(key(nr, nc))) { prev.set(key(nr, nc), [r, c]); q.push([nr, nc]); } } }
  const route = []; let cur = [1, 7]; while (cur) { route.unshift(cellPos(cur[0], cur[1])); cur = prev.get(key(cur[0], cur[1])); }
  // place cells: floor spots that light up as the replaying light passes, then fade
  const cells = [];
  MAP.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') return; const p = cellPos(r, c); const m = flat(put(g, new THREE.CircleGeometry(0.42, 24), wBasic(0x7fe0ff, { transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false }), p.x, B + 0.015, p.z)); cells.push({ m, p, lv: 0 }); }));
  const orb = makeGlow(0xbff0ff, 0.8, 1); g.add(orb);
  const ol = new THREE.PointLight(0x8fe8ff, 1.4, 5, 2); g.add(ol);
  const L = route.length - 1;
  W.updates.push((t, dt) => {
    const u = (t * 1.5) % (2 * L), s = u < L ? u : 2 * L - u, i = Math.min(L - 1, Math.floor(s)), f = s - i;
    const p = route[i].clone().lerp(route[i + 1], f); orb.position.set(p.x, B + 0.6, p.z); ol.position.set(p.x, B + 0.9, p.z);
    cells.forEach((cl) => { if (Math.hypot(cl.p.x - p.x, cl.p.z - p.z) < 0.7) cl.lv = 1; cl.lv = Math.max(0, cl.lv - dt * 0.4); cl.m.material.opacity = 0.06 + cl.lv * 0.45; });
  });
  const goal = cellPos(1, 7), cheese = wGroup(g, goal.x, B, goal.z);
  put(cheese, new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.6, 0), new THREE.Vector2(0, 0.35)]), { depth: 0.4, bevelEnabled: false }), wMat(0xf3c54a, { roughness: 0.6 }), -0.25, 0, -0.2);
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
  g.add(new THREE.HemisphereLight(0x8b9cc4, 0x2a2420, 0.5));
  const top = new THREE.SpotLight(0xdde8ff, 1.2, 40, 0.75, 0.8, 1); top.position.set(0, 14, -6); top.target.position.set(0, B, -6); g.add(top); g.add(top.target);
  portal(g, 'loci', arch, { at: v3(ap.x, B + 1.2, ap.z), r: 1.1 });
  portal(g, 'threat', cat, { at: v3(3.2, 2.6, -17.5), r: 1.9 });
  return { look: v3(0, -1.2, -6.5), fog: [0x08090c, 12, 36], bg: 0x08090c };
}
