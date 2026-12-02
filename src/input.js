// 포인터와 키보드 입력, 시선 조작을 처리하는 모듈
import { $ } from './env.js';
import { JOURNEY, NODES, TYPE } from './content.js';
import { state } from './store.js';
import { clamp } from './helpers.js';
import { camera, canvas, inVR, pitch, yaw, setPitch, setYaw } from './renderer.js';
import { HOLE_R, R, palacePick, worldPick } from './palace-scene.js';
import { back, busy, climb, goTunnel, home, jumpIn, mode, nearestUnseen, openFork, recallPick, tween, setTween } from './travel.js';
import { toggleMap } from './map.js';
import { cardOpen, setCardOpen } from './card.js';
import { hook } from './hook.js';
import { openKeep } from './keep.js';
import { endRecall } from './recall.js';
import { closePanels, hoverMsg, panelOpen, refreshStatus, setHoverMsg } from './ui.js';
import { annotOn, setAnnotate } from './annotate.js';
import { bookOpen, closeBook, closeTry, openBook, storyOn, tryOpen } from './story.js';

/* ------------------------------------------------------------------ input */
export const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
let hovered = null, down = null, lastMotif = 0;
export function pickables() { return mode === 'palace' ? palacePick : mode === 'burrow' ? worldPick : mode === 'recall' ? recallPick : []; }
function hintFor(p) {
  if (!p) return '';
  if (p.kind === 'doorway') { const k = state.kept[p.i]; return k ? `${NODES[k.world].title}: ${k.sentence}` : ''; }
  if (p.kind === 'portal') return `${TYPE[p.type].icon} ${TYPE[p.type].word}: ${p.tease}`;
  if (p.kind === 'hole' && JOURNEY) return 'Jump into the well. It goes down into the question.';
  if (p.kind === 'hole') return nearestUnseen() ? 'Jump into the rabbit hole. It takes you to a place you have not seen.' : 'You have seen every place here. The map (M) takes you back to one.';
  if (p.kind === 'room') return p.tip;
  if (p.kind === 'plaque') return { keep: 'Keep this idea as a doorway in the hall.', back: 'Climb back up to the palace.' }[p.action] || '';
  return '';
}
export function setHover(m) {
  if (m === hovered) return; if (hovered && hovered.userData.hover) hovered.userData.hover(false);
  hovered = m; if (m && m.userData.hover) m.userData.hover(true);
  // a kept doorway plays its place's motif as you point at it, at most every 2.5 s
  const pk = m && m.userData.pick, k = pk && pk.kind === 'doorway' && mode === 'palace' && state.kept[pk.i];
  if (k && performance.now() - lastMotif > 2500) { lastMotif = performance.now(); window.dispatchEvent(new CustomEvent('motif', { detail: k.world })); }
  const msg = m && mode !== 'recall' ? hintFor(m.userData.pick) : '';
  canvas.classList.toggle('pointer', !!m); setHoverMsg(msg); refreshStatus(); // the status line keeps it for screen readers
  tipEl.textContent = msg; tipEl.hidden = !msg; if (msg) placeTip();
}
// the hover tooltip follows the pointer and stays on screen
const tipEl = $('#tip'); let px = 0, py = 0;
function placeTip() {
  const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  tipEl.style.left = Math.max(8, Math.min(innerWidth - w - 8, px + 16)) + 'px';
  tipEl.style.top = (py + 22 + h > innerHeight - 8 ? py - h - 12 : py + 22) + 'px';
}
// the nearest pickable thing under the ray; while a room's interaction runs, its own objects come first, even behind a door's wide hit area
export function rayHit(list) {
  const hits = raycaster.intersectObjects(list, false).filter((h) => h.object.userData.pick);
  const own = hits.find((h) => h.object.userData.pick.kind === 'room');
  return own ? own.object : hits.length ? hits[0].object : null;
}
function rayAt(x, y) { const r = canvas.getBoundingClientRect(); ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1); camera.updateMatrixWorld(); raycaster.setFromCamera(ndc, camera); }
function hoverAt(x, y) { if (busy || inVR) return; rayAt(x, y); setHover(rayHit(pickables())); }
// a room object with userData.drag ({ start, move, end }, each given the pointer's ray) is moved by dragging instead of turning the view
let dragging = null;
export function activate(m) {
  if (!m || busy) return; const p = m.userData.pick;
  if (hook) return;
  if (p.kind === 'doorway') { const k = state.kept[p.i]; if (k && mode === 'palace') goTunnel(k.world, 'map'); }
  else if (p.kind === 'portal') goTunnel(p.id);
  else if (p.kind === 'hole') jumpIn();
  else if (p.kind === 'room') { if (m.userData.activate) m.userData.activate(); }
  else if (p.kind === 'plaque') ({ keep: openKeep, back: climb, end: endRecall }[p.action] || (() => {}))();
}
canvas.addEventListener('pointerdown', (e) => {
  if (inVR) return;
  hoverAt(e.clientX, e.clientY);
  const d = hovered && hovered.userData.drag;
  if (d && !busy) { dragging = d; if (d.start) d.start(raycaster.ray); canvas.classList.add('dragging'); try { canvas.setPointerCapture(e.pointerId); } catch (_) {} return; }
  down = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false }; try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
});
canvas.addEventListener('pointermove', (e) => {
  if (inVR) return;
  px = e.clientX; py = e.clientY; if (!tipEl.hidden) placeTip();
  if (dragging) { rayAt(e.clientX, e.clientY); dragging.move(raycaster.ray); return; }
  if (down) {
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!down.moved && Math.hypot(dx, dy) > 6) { down.moved = true; canvas.classList.add('dragging'); setTween(null); }
    if (down.moved) { setYaw(down.yaw + dx * 0.0045); setPitch(clamp(down.pitch + dy * 0.0045, -1.2, 1.2)); }
  } else hoverAt(e.clientX, e.clientY);
});
canvas.addEventListener('pointerup', (e) => {
  if (dragging) { const d = dragging; dragging = null; canvas.classList.remove('dragging'); if (d.end) d.end(); return; }
  if (inVR || !down) return; const wasDrag = down.moved; down = null; canvas.classList.remove('dragging');
  if (!wasDrag) { hoverAt(e.clientX, e.clientY); if ($('#menu').hidden === false) $('#menu').hidden = true; activate(hovered); }
});
canvas.addEventListener('pointerleave', () => { if (!down && !dragging) setHover(null); });
const keys = {};
window.addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,textarea,select')) return;
  if (tryOpen() && e.key === 'Escape') { closeTry(); return; }
  if (bookOpen() && e.key === 'Escape') { closeBook(); return; }
  if (storyOn() && !panelOpen() && (e.key === 'j' || e.key === 'J') && !e.metaKey && !e.ctrlKey && !e.altKey) { if (bookOpen()) closeBook(); else openBook(); return; }
  if (e.key === 'Escape') {
    const open = panelOpen(); if (!$('#dialog').hidden && !$('#dialogRow .btn.quiet')) return; // a dialog with one way out stays
    closePanels(); $('#dialog').hidden = true; if (annotOn) setAnnotate(false); if (!open && mode === 'burrow') back(); return;
  }
  if ((e.key === 'm' || e.key === 'M') && !e.metaKey && !e.ctrlKey && !e.altKey) { if (mode !== 'recall' && !JOURNEY) toggleMap(); return; }
  if (mode === 'burrow' && !e.metaKey && !e.ctrlKey && !e.altKey) {
    if (e.key === 'h' || e.key === 'H') { home(); return; }
    if (e.key === 'i' || e.key === 'I') { setCardOpen(!cardOpen); return; }
    if (e.key === 'k' || e.key === 'K') { openKeep(); return; }
    if (e.key === 'd' || e.key === 'D') { openFork(); return; }
  }
  keys[e.key.toLowerCase()] = true;
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
export function walk(dt) {
  if (mode !== 'palace' || tween || inVR || busy) return;
  let f = 0, s = 0, turn = 0;
  if (keys.w || keys.arrowup) f += 1; if (keys.s || keys.arrowdown) f -= 1; if (keys.a) s -= 1; if (keys.d) s += 1;
  if (keys.arrowleft) turn += 1; if (keys.arrowright) turn -= 1;
  setYaw(yaw + (turn * dt * 1.5)); if (!f && !s) return;
  const fw = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), rt = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  camera.position.addScaledVector(fw, f * dt * 2.4).addScaledVector(rt, s * dt * 2.4);
  const r = Math.hypot(camera.position.x, camera.position.z);
  if (r > R - 0.9) camera.position.multiplyScalar(((R - 0.9) / r));
  else if (r < HOLE_R + 0.4) { const k = (HOLE_R + 0.4) / Math.max(r, 0.01); camera.position.x *= k; camera.position.z *= k; } // walking stops at the hole's edge
}
