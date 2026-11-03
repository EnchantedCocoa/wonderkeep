// 앱을 시작하고 테스트 훅 window.__palace를 노출하는 진입 모듈
import { loaderEl } from './env.js';
import * as content from './content.js';
const { NODES } = content;
import { DEMO, EMPTY, LOCI_COUNT, state, withPath } from './store.js';
import { loadFonts } from './helpers.js';
import { camera, renderer } from './renderer.js';
import { W, dome, floor, floorTexture, loci, nicheBacks, nicheTex, nicheTexture, numberTexture, plasterTexture, renderLocus, skyTexture, wall, well, wellTexture, setNicheTex } from './palace-scene.js';
import { back, busy, climb, dig, enterBurrow, enterPalace, goTunnel, home, mode, setView } from './travel.js';
import { inspect, keep, openKeep, place } from './keep.js';
import { endRecall, markStop, revealStop, startRecall } from './recall.js';
import { closePanels, resetTo, toggleHints } from './ui.js';
import { setAnnotate } from './annotate.js';
import { setCardOpen } from './card.js';
import { detectVR } from './xr.js';
import { frame, resize } from './loop.js';

/* ------------------------------------------------------------------ start */
(async function start() {
  await loadFonts();
  floor.material.map = floorTexture(); floor.material.needsUpdate = true;
  wall.material.map = plasterTexture(); wall.material.needsUpdate = true;
  dome.material.map = skyTexture(); dome.material.needsUpdate = true;
  well.material.map = wellTexture(); well.material.needsUpdate = true;
  setNicheTex(nicheTexture()); nicheBacks.forEach((b) => { b.material.map = nicheTex; b.material.needsUpdate = true; });
  loci.forEach((L, i) => { L.plate.material.map = numberTexture(i + 1); L.plate.material.needsUpdate = true; });
  for (let i = 0; i < LOCI_COUNT; i++) renderLocus(i);
  resize(); enterPalace();
  renderer.setAnimationLoop(frame);
  loaderEl.classList.add('gone'); setTimeout(() => loaderEl.remove(), 600);
  detectVR();
  window.__palace = { portalAt: (id) => { const P = W && W.portals.find((o) => o.id === id); if (!P) return null; camera.updateMatrixWorld(); const v = P.pick.position.clone().project(camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight }; }, visit: (id) => { if (!NODES[id] || busy) return; closePanels(); if (mode === 'recall') endRecall(); state.current = id; withPath(state); enterBurrow(); }, hints: toggleHints, dig, goTunnel, back, home, content, card: setCardOpen, portals: () => (W ? W.portals.map((P) => P.id) : []), openKeep, keep, climb, place, inspect, startRecall, revealStop, markStop, endRecall, setAnnotate, resetTo, DEMO, EMPTY, state: () => state, mode: () => mode, setView: (p, l) => setView(new THREE.Vector3(...p), new THREE.Vector3(...l)) };
  window.dispatchEvent(new Event('palace-ready'));
})();
