// 포인터와 키보드 입력, 시선 조작을 처리하는 모듈
import { $ } from './env.js';
import { NODES, QUESTION, TYPE, WORLD } from './content.js';
import { PER_WING, WINGS, holdingId, imgOf, placedAt, spotName, state } from './store.js';
import { clamp } from './helpers.js';
import { camera, canvas, inVR, pitch, yaw, setPitch, setYaw } from './renderer.js';
import { HOLE_R, R, palacePick, worldPick } from './palace-scene.js';
import { back, busy, climb, dig, goTunnel, home, mode, recallPick, tween, setTween } from './travel.js';
import { cardOpen, setCardOpen } from './card.js';
import { hook, liftFirst } from './hook.js';
import { openKeep, place } from './keep.js';
import { endRecall } from './recall.js';
import { closePanels, hoverMsg, panelOpen, refreshStatus, setHoverMsg } from './ui.js';
import { annotOn, setAnnotate } from './annotate.js';
import { room } from './room.js';

/* ------------------------------------------------------------------ input */
export const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
let hovered = null, down = null;
export function pickables() { return mode === 'palace' ? palacePick : mode === 'burrow' ? worldPick : mode === 'recall' ? recallPick : []; }
function hintFor(p) {
  if (!p) return '';
  if (p.kind === 'hole') return state.current !== 'root' ? `Click to go back down to \u2018${NODES[state.current].title}\u2019.` : `Click to go into \u2018${QUESTION}\u2019.`;
  if (p.kind === 'spot') {
    const it = placedAt(p.i), name = spotName(p.i); if (it) return `${name}: ${imgOf(it)} ${NODES[it.world].title}. Click to look closer.`;
    if (!holdingId) return `${name[0].toUpperCase() + name.slice(1)} is open.`;
    const here = WINGS[Math.floor(p.i / PER_WING)].word, want = WORLD[holdingId].word;
    return here === want ? `Click to place \u2018${NODES[holdingId].title}\u2019 at ${name}.` : `This is the ${here} wing. \u2018${NODES[holdingId].title}\u2019 goes in the ${want} wing.`;
  }
  if (p.kind === 'portal') return `${TYPE[p.type].icon} ${TYPE[p.type].word}: ${p.tease}`;
  if (p.kind === 'room') return p.tip;
  if (p.kind === 'plaque') return { keep: 'Keep this idea in your satchel.', back: 'Climb back up to the palace.' }[p.action] || '';
  return '';
}
export function setHover(m) {
  if (m === hovered) return; if (hovered && hovered.userData.hover) hovered.userData.hover(false);
  hovered = m; if (m && m.userData.hover) m.userData.hover(true);
  const pk = m && m.userData.pick, near = pk && pk.kind === 'spot' && mode === 'palace' && placedAt(pk.i); if (near) window.dispatchEvent(new CustomEvent('spot-near', { detail: near.world }));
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
export function rayHit(list) { const hits = raycaster.intersectObjects(list, false); for (const h of hits) if (h.object.userData.pick) return h.object; return null; }
function hoverAt(x, y) {
  if (busy || inVR) return; const r = canvas.getBoundingClientRect(); ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  camera.updateMatrixWorld(); raycaster.setFromCamera(ndc, camera); setHover(rayHit(pickables()));
}
export function activate(m) {
  if (!m || busy) return; const p = m.userData.pick;
  if (hook) { if (p.kind === 'spot' && p.i === hook.target) liftFirst(); return; }
  if (p.kind === 'hole') dig(false);
  else if (p.kind === 'spot') { if (mode === 'palace') place(p.i); }
  else if (p.kind === 'portal') goTunnel(p.id);
  else if (p.kind === 'room') { if (m.userData.activate) m.userData.activate(); }
  else if (p.kind === 'plaque') ({ keep: openKeep, back: climb, end: endRecall }[p.action] || (() => {}))();
}
canvas.addEventListener('pointerdown', (e) => { if (inVR) return; down = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false }; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} });
canvas.addEventListener('pointermove', (e) => {
  if (inVR) return;
  px = e.clientX; py = e.clientY; if (!tipEl.hidden) placeTip();
  if (down) {
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!down.moved && Math.hypot(dx, dy) > 6) { down.moved = true; canvas.classList.add('dragging'); setTween(null); }
    if (down.moved) { setYaw(down.yaw + dx * 0.0045); setPitch(clamp(down.pitch + dy * 0.0045, -1.2, 1.2)); }
  } else hoverAt(e.clientX, e.clientY);
});
canvas.addEventListener('pointerup', (e) => {
  if (inVR || !down) return; const wasDrag = down.moved; down = null; canvas.classList.remove('dragging');
  if (!wasDrag) { hoverAt(e.clientX, e.clientY); if ($('#menu').hidden === false) $('#menu').hidden = true; activate(hovered); }
});
canvas.addEventListener('pointerleave', () => { if (!down) setHover(null); });
const keys = {};
window.addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,textarea,select')) return;
  if (e.key === 'Escape') {
    const open = panelOpen(); if (!$('#dialog').hidden && !$('#dialogRow .btn.quiet')) return; // a dialog with one way out stays
    closePanels(); $('#dialog').hidden = true; if (annotOn) setAnnotate(false); if (!open && mode === 'burrow') back(); return;
  }
  if (mode === 'burrow' && !e.metaKey && !e.ctrlKey && !e.altKey) {
    if (e.key === 'h' || e.key === 'H') { home(); return; }
    if (e.key === 'i' || e.key === 'I') { if (room && (room.stage === 'read' || room.stage === 'leave')) setCardOpen(!cardOpen); return; }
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
  if (r > R - 0.9) camera.position.multiplyScalar(((R - 0.9) / r)); else if (r < HOLE_R + 0.45) { const k = (HOLE_R + 0.45) / Math.max(r, 0.01); camera.position.x *= k; camera.position.z *= k; }
}
