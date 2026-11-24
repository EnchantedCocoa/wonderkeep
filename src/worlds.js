// Portals: objects in a room that lead to another room. The room scenes are in src/rooms/.
import { threadTo, threadsOf } from './content.js';
import { isSeen } from './store.js';
import { dotTexture, makeGlow } from './textures.js';
import { W, WORLD_EYE, worldPick } from './palace-scene.js';
import { put, rnd, v3, wBasic, wGroup } from './world-kit.js';

/* ------------------------------------------------------------------ portals: objects in the world that lead deeper */
export function portal(g, id, obj, o) {
  return null; // places no longer lead on by glowing objects: the journal's words and the fork between places do
  const th = threadTo(W.id, id); if (!th || isSeen(id)) return null; // only threads in the content file glow, and only toward places not seen yet
  const at = o.at, r = o.r || 0.9;
  const pick = put(g, new THREE.SphereGeometry(r, 10, 8), wBasic(0x000000, { visible: false }), at.x, at.y, at.z);
  const glow = makeGlow(0xffa040, r * 1.9, 0.2); glow.position.copy(at); g.add(glow); // a warm halo, kept small so it doesn't wash the room out
  const n = 7, pos = new Float32Array(n * 3), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const sp = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.06, map: dotTexture, color: 0xff9a30, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  sp.position.copy(at); g.add(sp);
  const P = { id, obj, pick, glow, sp, r, hover: false, s: 1, phase: rnd(0, 6), base: obj.scale.clone() };
  pick.userData.pick = { kind: 'portal', id, type: th.type, tease: th.tease };
  pick.userData.hover = (on) => { P.hover = on; };
  worldPick.push(pick); W.portals.push(P); return P;
}
// threads whose scene has no object of their own get a floating wisp near the eye
export function wisps(g) {
  const fwd = Math.atan2(W.look.x - WORLD_EYE.x, -(W.look.z - WORLD_EYE.z)), ang = [38, -38, 62, -62, 20];
  threadsOf(W.id).filter((t) => !isSeen(t.to) && !W.portals.some((P) => P.id === t.to)).forEach((t, k) => {
    // a small amber ember, like the lantern light in the paintings: a hot core in a soft halo, a little way off
    const a = fwd + (ang[k % ang.length] * Math.PI) / 180, at = v3(Math.sin(a) * 3, 1.7 + (k % 2) * 0.3, -Math.cos(a) * 3);
    const w = wGroup(g, at.x, at.y, at.z);
    put(w, new THREE.SphereGeometry(0.03, 12, 8), wBasic(0xffb45a, { toneMapped: false, fog: false }), 0, 0, 0);
    const halo = makeGlow(0xff9a30, 0.42, 0.75); w.add(halo);
    W.updates.push((tt) => { w.position.y = at.y + Math.sin(tt * 1.1 + k) * 0.05; halo.material.opacity = 0.55 + 0.2 * Math.sin(tt * 2.4 + k); });
    portal(g, t.to, w, { at, r: 0.32 });
  });
}
export function portalUpdate(t, dt) {
  W.portals.forEach((P) => {
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.2 + P.phase);
    P.glow.material.opacity = P.hover || W.hint ? 0.65 : 0.22 + 0.18 * pulse;
    P.s += ((P.hover ? 1.06 : 1) - P.s) * Math.min(1, dt * 8); P.obj.scale.copy(P.base).multiplyScalar(P.s);
    const pa = P.sp.geometry.attributes.position;
    for (let i = 0; i < 7; i++) { const a = t * 0.9 + (i / 7) * Math.PI * 2 + P.phase; pa.setXYZ(i, Math.cos(a) * P.r * 0.95, Math.sin(t * 1.6 + i * 1.3) * P.r * 0.45, Math.sin(a) * P.r * 0.95); }
    pa.needsUpdate = true;
  });
}
