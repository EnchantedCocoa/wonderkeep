// 월드 생성과 해제, 카메라 이동, 화면 전환을 처리하는 모듈
import { $, FONT_DISPLAY, FONT_UI, reduceMotion } from './env.js';
import { JOURNEY, NODES, PLACES, WORLD, threadTo, threadsOf } from './content.js';
import { load as journey, loadData as journeyData } from './journey.js';
import { isKept, isSeen, save, state } from './store.js';
import { clamp, ease, roundRect, wrapLines } from './helpers.js';
import { PALACE_BG, camera, inVR, pitch, rig, scene, yaw, setPitch, setYaw } from './renderer.js';
import { emojiCache } from './textures.js';
import { FALL_BOTTOM, HOLE_DOWN, SHARED_TEX, fallShaftCtl, W, WORLD_EYE, palace, vrPanel, world, worldPick, setW, setVrPanel } from './palace-scene.js';
import { RNG, canvasTex, makePlaque, put, seeded, v3, wBasic, wGroup, setRNG } from './world-kit.js';
import { enterRoom, leaveRoom } from './room.js';
import { resetSpots } from './discover.js';
import { renderBurrow } from './burrow.js';
import { enterStory, leaveStory } from './story.js';
import { closePano } from './pano.js';
import { closePanels, refreshUI, say } from './ui.js';
import { setHover } from './input.js';
import { renderCard, renderIsland, setCardOpen } from './card.js';
import { endHook, hook, noteFirstChoice } from './hook.js';
import { openMap } from './map.js';
import { track } from './log.js';

/* ------------------------------------------------------------------ building and clearing worlds */
function clearWorld() {
  const emojiTexes = new Set(emojiCache.values());
  world.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    ms.forEach((m) => { if (m.map && !SHARED_TEX.has(m.map) && !emojiTexes.has(m.map)) m.map.dispose(); m.dispose(); });
  });
  while (world.children.length) world.remove(world.children[0]);
  worldPick.length = 0; setW(null); setVrPanel(null);
}
// rooms load on demand; the scene is built in one go once the module is here
async function buildWorld(id) {
  // a glimpse is a painted frame; the five rooms that became glimpses keep their 3D scene files for later
  const glimpse = WORLD[id] && WORLD[id].tier === 'glimpse', mod = await import(glimpse ? './rooms/glimpse.js' : './rooms/' + id + '.js');
  clearWorld();
  setW({ id, updates: [], portals: [], hint: false, look: v3(0, 1.5, -6) });
  setRNG(seeded(id)); resetSpots(id);
  const out = mod.build(world, id) || {};
  setRNG(Math.random);
  if (out.look) W.look = out.look;
  scene.background.set(out.bg != null ? out.bg : 0x101020);
  const f = out.fog || [0x101020, 30, 90]; scene.fog.color.set(f[0]); scene.fog.near = f[1]; scene.fog.far = f[2];
  buildVRPanel();
  return mod;
}
export function refreshWorldInfo() { renderCard(); }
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
export function buildVRPanel() {
  if (vrPanel) {
    vrPanel.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } const k = worldPick.indexOf(o); if (k >= 0) worldPick.splice(k, 1); });
    world.remove(vrPanel); setVrPanel(null);
  }
  if (!inVR || !W) return;
  const p = wGroup(world, -1.3, 0, -1.4); p.lookAt(v3(0, 0, 0));
  put(p, new THREE.PlaneGeometry(1.0, 0.71), wBasic(0xffffff, { map: vrCardTexture(state.current), toneMapped: false, fog: false }), 0, 1.45, 0);
  const back = makePlaque('Back to the palace', 'back', 0.5); back.position.set(-0.24, 0.98, 0.02); p.add(back); worldPick.push(back);
  if (state.current !== 'root') { const kp = makePlaque(isKept(state.current) ? 'Already kept' : 'Keep this', 'keep', 0.42); kp.position.set(0.28, 0.98, 0.02); p.add(kp); worldPick.push(kp); }
  setVrPanel(p);
}

/* ================================================================== VR helpers */
export const fadeSphere = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), new THREE.MeshBasicMaterial({ color: 0x120f22, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, fog: false }));
fadeSphere.renderOrder = 999; fadeSphere.visible = false; camera.add(fadeSphere);
export const recallPlaques = new THREE.Group(); recallPlaques.visible = false; scene.add(recallPlaques);
export const recallPick = [];

/* ================================================================== camera + travel */
export const PALACE_EYE = new THREE.Vector3(0, 2.25, 5.75), PALACE_LOOK = new THREE.Vector3(0, 0.75, -2.6);
function anglesFor(pos, look) { const d = look.clone().sub(pos); return { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) }; }
export function setView(pos, look) { camera.position.copy(pos); const a = anglesFor(pos, look); setYaw(a.yaw); setPitch(a.pitch); }
export let tween = null;
function tweenTo(pos, look, dur, done) {
  const a = anglesFor(pos, look); let dy = a.yaw - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  tween = { t0: performance.now(), dur: reduceMotion ? 1 : dur, fromPos: camera.position.clone(), toPos: pos.clone(), fromYaw: yaw, dYaw: dy, fromPitch: pitch, dPitch: a.pitch - pitch, done };
}
export function travel(pos, look, dur, done) { // world coords
  if (inVR) { // teleport the rig instead of moving the head
    rig.position.set(pos.x, 0, pos.z); rig.rotation.set(0, anglesFor(pos, look).yaw, 0); if (done) done(); return;
  }
  tweenTo(pos, look, dur || 900, done);
}
export function stepTween(now) {
  const k = clamp((now - tween.t0) / tween.dur, 0, 1), e = ease(k);
  camera.position.lerpVectors(tween.fromPos, tween.toPos, e); setYaw(tween.fromYaw + tween.dYaw * e); setPitch(tween.fromPitch + tween.dPitch * e);
  if (k >= 1) { const d = tween.done; tween = null; if (d) d(); }
}
const fadeEl = $('#fade');
function fade(on, cb, ms) {
  const d = reduceMotion ? 60 : (ms || 380);
  fadeEl.style.transitionDuration = d + 'ms'; fadeEl.style.opacity = on ? '1' : '0';
  fadeSphere.visible = true; fadeTarget = on ? 1 : 0; fadeSpeed = 1000 / d;
  setTimeout(() => { if (!on) fadeSphere.visible = inVR && fadeSphere.material.opacity > 0.01; if (cb) cb(); }, d + 30);
}
export let fadeTarget = 0, fadeSpeed = 3;

/* ================================================================== modes */
export let mode = 'palace', busy = false;
// the hall is home: state.current 'root' means you stand in it
export function enterPalace() {
  leaveRoom(); state.current = 'root'; state.path = ['root']; save(); mode = 'palace'; palace.visible = true; world.visible = false; leaveStory(); closePano(); clearWorld(); resetSpots('root'); $('#app').classList.remove('infork'); renderBurrow();
  $('#app').classList.remove('inworld'); $('#banner').classList.remove('on');
  scene.background.copy(PALACE_BG); scene.fog.color.set(0x1b1c38); scene.fog.near = 15; scene.fog.far = 34;
  if (inVR) { rig.position.set(PALACE_EYE.x, 0, PALACE_EYE.z); rig.rotation.set(0, anglesFor(PALACE_EYE, PALACE_LOOK).yaw, 0); } else setView(PALACE_EYE, PALACE_LOOK);
  renderIsland(); refreshUI(); window.dispatchEvent(new CustomEvent('scene', { detail: 'palace' }));
}
export async function enterBurrow() {
  const mod = await buildWorld(state.current);
  $('#app').classList.remove('infork'); renderBurrow(); enterStory(state.current);
  mode = 'burrow'; palace.visible = false; world.visible = true;
  $('#app').classList.add('inworld');
  if (inVR) { rig.position.set(0, 0, 0); rig.rotation.set(0, anglesFor(WORLD_EYE, W.look).yaw, 0); } else setView(WORLD_EYE, W.look);
  setCardOpen(false); refreshWorldInfo(); refreshUI(); showBanner(); window.dispatchEvent(new CustomEvent('scene', { detail: state.current }));
  enterRoom(state.current, mod);
}
// from the hall into a place: via a door word (door), a kept doorway or the map (map)
export function enter(id, via = 'door') {
  if (mode !== 'palace' || busy || !NODES[id] || id === 'root') return;
  busy = true; closePanels(); setHover(null);
  if (hook) endHook(!!hook.skipped); // stepping in from the intro's shelf ends the intro
  const go = () => fade(true, () => {
    if (!isSeen(id)) dugFrom(id, 'root');
    state.current = id; state.path = ['root', id]; state.trail.push(id); save();
    const th = threadTo('root', id);
    track('visit', { world: id, from: 'root', via, threadType: th ? th.type : null, depth: 1 });
    noteFirstChoice();
    enterBurrow().then(() => fade(false, () => { busy = false; refreshUI(); }));
  }, 360);
  // a place picked by its word, or the hole itself, is reached by falling down the rabbit hole; a kept doorway or the map just goes
  if (inVR || (via !== 'door' && via !== 'hole')) { go(); return; }
  tweenTo(new THREE.Vector3(0, 2.0, 1.2), new THREE.Vector3(0, -2, 0), 650, () => tweenTo(new THREE.Vector3(0, HOLE_DOWN, 0.02), new THREE.Vector3(0, HOLE_DOWN - 3, 0), 550, go));
}
// jumping into the hole itself: it takes you to the nearest place you have not seen
export function jumpIn() {
  if (mode !== 'palace' || busy) return;
  if (JOURNEY) { wellDown(); return; }
  const id = nearestUnseen();
  if (!id) { say('You have seen every place under this question. Pick one on the map (M) to go back.'); return; }
  enter(id, 'hole');
}
// a journey question: the well always leads to its first scene (to its doors once you have been there)
async function wellDown() {
  busy = true; closePanels(); setHover(null);
  const first = (await journeyData()).first;
  const url = `scenes/${first}.html` + (journey().done[first] ? '?doors' : '');
  track('well', { to: url });
  // the screen ends on the swirl's light, and the sleep lab opens from the same light (see scenes/sleeplab.html)
  const go = () => {
    try { sessionStorage.setItem('wk-fell', '1'); } catch (e) { /* no storage: the lab just opens */ }
    fadeEl.style.background = WELL_LIGHT;
    fade(true, () => { if (window.__wkLeave) window.__wkLeave(url); else location.assign(url); }, 520);
  };
  if (inVR || reduceMotion) { go(); return; }
  $('#app').classList.add('falling'); fallShaftCtl.start(); // the deep shaft opens as you step up, so the look over the rim shows how far down it goes
  // step up to the rim and look over, tip over the edge, then the long fall
  tweenTo(new THREE.Vector3(0, 1.75, 2.1), new THREE.Vector3(0, -1.6, 0), 950, () =>
    tweenTo(new THREE.Vector3(0, 1.25, 0.3), new THREE.Vector3(0, -3, 0.06), 650, () => longFall(go)));
}
const WELL_LIGHT = 'radial-gradient(circle at 50% 50%,#fff3d6 0%,#b99ae8 40%,#2a1d46 100%)';
// down the deep shaft: speeding up, turning slowly, the view widening; the light swallows the screen near the bottom
function longFall(done) {
  const t0 = performance.now(), D = 2600, y0 = camera.position.y, y1 = FALL_BOTTOM + 1.3, yaw0 = yaw, fov0 = camera.fov;
  let left = false;
  const step = (now) => {
    const k = Math.min(1, (now - t0) / D), e = k * k * (1.5 - 0.5 * k), y = y0 + (y1 - y0) * e;
    camera.position.set(Math.sin(k * 11) * 0.06 * k, y, 0.02 + Math.cos(k * 8) * 0.06 * k);
    setPitch(-1.5); setYaw(yaw0 + k * k * 2.6);
    camera.fov = fov0 + 24 * Math.sin(Math.min(1, k * 1.25) * Math.PI / 2); camera.updateProjectionMatrix();
    fallShaftCtl.step(y, k);
    if (k > 0.78 && !left) { left = true; done(); }
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
// via: object, link, door, map, back or home. path is the thread from the question down to here.
// Moves room to room; from the hall it hands over to enter(), and toward the hall it climbs.
// the place each place was first reached from, for the burrow map
function dugFrom(id, from) { if (!state.dug) state.dug = {}; if (!state.dug[id]) state.dug[id] = from; }
// via: object, link (a word), fork (a tunnel), burrow (a branch on the burrow map, with its path), door, map, back or home
export function goTunnel(id, via = 'object', path) {
  if (mode === 'palace') { enter(id, via); return; }
  if (id === 'root') { climb(); return; }
  if (mode !== 'burrow' || busy || !NODES[id] || id === state.current) return;
  busy = true; leaveRoom(); closePanels(); setHover(null);
  const from = state.current, th = threadTo(from, id), P = W && W.portals.find((o) => o.id === id), target = P ? P.pick.position.clone() : null;
  const go = () => fade(true, () => {
    if (!isSeen(id) && via !== 'back' && via !== 'home') dugFrom(id, via === 'burrow' ? path[path.length - 2] : from);
    if (via === 'back') state.path.pop(); else if (via === 'home') state.path = ['root']; else if (via === 'map') state.path = ['root', id]; else if (via === 'burrow') state.path = path.slice(); else state.path.push(id);
    state.current = id; state.trail.push(id); save();
    track('visit', { world: id, from, via, threadType: th ? th.type : null, depth: state.path.length - 1 });
    enterBurrow().then(() => fade(false, () => { busy = false; refreshUI(); }));
  }, 360);
  if (inVR || !target || via === 'back' || via === 'home' || via === 'map' || via === 'burrow') go();
  else if (W.fork) { if (W.dive) W.dive(id); tweenTo(target.clone(), P.deep, 850, go); } // into the tunnel
  else tweenTo(camera.position.clone().lerp(target, 0.5), target, 750, go);
}
export function back() { if (mode === 'burrow' && W && W.fork) { leaveFork(); return; } if (mode === 'burrow' && state.path.length > 1) goTunnel(state.path[state.path.length - 2], 'back'); }

/* ------------------------------------------------------------------ the fork: between places, every tunnel from here, each with its question */
export async function openFork() {
  if (mode !== 'burrow' || busy || !W || W.fork || state.current === 'root') return;
  busy = true; leaveRoom(); closePanels(); setHover(null); setCardOpen(false);
  const from = state.current, mod = await import('./fork.js');
  track('fork', { from, branches: mod.branchesFrom(from).map((t) => t.to) });
  const go = () => fade(true, () => {
    leaveStory(); clearWorld();
    setW({ id: 'fork', fork: true, from, updates: [], portals: [], hint: false, look: v3(0, 1.4, -4.6) });
    setRNG(seeded('fork:' + from)); resetSpots('fork');
    const out = mod.build(world, from);
    setRNG(Math.random); W.look = out.look;
    scene.background.set(out.bg); scene.fog.color.set(out.fog[0]); scene.fog.near = out.fog[1]; scene.fog.far = out.fog[2];
    $('#app').classList.add('infork');
    if (inVR) { rig.position.set(mod.EYE.x, 0, mod.EYE.z); rig.rotation.set(0, 0, 0); } else setView(mod.EYE, W.look);
    refreshUI(); renderBurrow(); window.dispatchEvent(new CustomEvent('scene', { detail: 'fork' }));
    fade(false, () => { busy = false; });
  }, 420);
  // the floor gives way: you sink a little before the dark
  if (inVR) go(); else tweenTo(camera.position.clone().setY(camera.position.y - 1.1), W.look.clone().setY(-1), 650, go);
}
// back out of the fork into the place you came from
function leaveFork() {
  if (busy) return; busy = true; setHover(null);
  fade(true, () => enterBurrow().then(() => fade(false, () => { busy = false; refreshUI(); })), 360);
}
export function home() { climb(); }
// the nearest place not seen yet: breadth-first along the doors from here, else the first in door-word order, else null
export function nearestUnseen() {
  const start = state.current, seenQ = new Set([start]), q = [start];
  while (q.length) {
    const id = q.shift();
    for (const t of threadsOf(id)) { if (seenQ.has(t.to)) continue; if (!isSeen(t.to)) return t.to; seenQ.add(t.to); q.push(t.to); }
  }
  const any = threadsOf('root').find((t) => !isSeen(t.to)); return any ? any.to : null;
}
// no door left from here: up to the hall, with the map open and the nearest dark place lit
export function surface() {
  track('surface', {}); const suggest = nearestUnseen();
  if (mode === 'burrow') climb(() => openMap({ suggest })); else openMap({ suggest });
}
// back up to the hall; after() runs once you stand there
export function climb(after) {
  if (mode !== 'burrow' || busy) return;
  busy = true; leaveRoom(); closePanels(); setHover(null);
  const go = () => fade(true, () => { enterPalace(); fade(false, () => { busy = false; refreshUI(); if (typeof after === 'function') after(); }); });
  const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)).multiplyScalar(0.6);
  if (inVR) go(); else tweenTo(camera.position.clone().setY(camera.position.y + 1.6), camera.position.clone().add(fwd).setY(camera.position.y + 9), 600, go);
}

// 다른 모듈에서 값을 바꿀 때 쓰는 setter
export function setTween(v) { return (tween = v); }
export function setMode(v) { return (mode = v); }
export function setBusy(v) { return (busy = v); }
