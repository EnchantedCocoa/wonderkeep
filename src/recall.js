// palace 회상 산책의 진행과 채점
import { $ } from './env.js';
import { state } from './store.js';
import { bearingPos } from './helpers.js';
import { inVR } from './renderer.js';
import { LOCI_B, LOCUS_R, loci, setLocusHidden } from './palace-scene.js';
import { makePlaque } from './world-kit.js';
import { PALACE_EYE, PALACE_LOOK, busy, mode, recallPick, recallPlaques, travel, setMode } from './travel.js';
import { closePanels, refreshUI, renderRecall, say } from './ui.js';
import { setHover } from './input.js';

/* ------------------------------------------------------------------ recall walk */
export let recall = null;
export function startRecall() {
  if (mode !== 'palace' || busy) return;
  const order = state.placed.map((p, i) => (p ? i : -1)).filter((i) => i >= 0);
  if (order.length < 2) { say('Place at least two discoveries before you start a recall walk.'); return; }
  closePanels(); setHover(null); setMode('recall');
  recall = { order, k: 0, revealed: false, results: [] };
  order.forEach((i) => setLocusHidden(i, true)); gotoStop(); refreshUI();
}
function gotoStop() {
  const i = recall.order[recall.k], pos = bearingPos(LOCI_B[i], LOCUS_R), dir = pos.clone().normalize();
  recall.revealed = false; travel(pos.clone().sub(dir.multiplyScalar(2.7)).setY(1.65), pos.clone().setY(1.55), 1100, buildRecallPlaques);
  renderRecall();
}
export function revealStop() { if (!recall || recall.revealed) return; const i = recall.order[recall.k]; setLocusHidden(i, false); loci[i].pop = 1; recall.revealed = true; renderRecall(); buildRecallPlaques(); }
export function markStop(got) {
  if (!recall || !recall.revealed) return; recall.results.push(got); recall.k++;
  if (recall.k >= recall.order.length) { recall.done = true; renderRecall(); buildRecallPlaques(); } else gotoStop();
}
export function walkAgain() { if (!recall) return; recall.order.forEach((i) => setLocusHidden(i, true)); recall = { order: recall.order, k: 0, revealed: false, results: [] }; gotoStop(); }
export function endRecall() {
  if (recall) state.placed.forEach((p, i) => setLocusHidden(i, false));
  recall = null; setMode('palace'); recallPlaques.visible = false; closePanels(); travel(PALACE_EYE, PALACE_LOOK, 1000); refreshUI();
}
export function buildRecallPlaques() { // in-world buttons, shown only in a headset
  while (recallPlaques.children.length) { const p = recallPlaques.children.pop(); p.material.map.dispose(); p.material.dispose(); }
  recallPick.length = 0; if (!recall || !inVR) { recallPlaques.visible = false; return; }
  const acts = recall.done ? [['Walk again', 'again'], ['Finish', 'end']] : recall.revealed ? [['I remembered it', 'yes'], ['I didn\u2019t', 'no']] : [['Reveal', 'reveal']];
  const i = recall.order[Math.min(recall.k, recall.order.length - 1)], pos = bearingPos(LOCI_B[i], LOCUS_R), toward = pos.clone().normalize().multiplyScalar(-1.25);
  const centre = pos.clone().add(toward).setY(1.05), side = new THREE.Vector3(-toward.z, 0, toward.x).normalize();
  acts.forEach(([t, a], k) => { const p = makePlaque(t, a, 0.9); p.position.copy(centre).addScaledVector(side, (k - (acts.length - 1) / 2) * 1.05); p.lookAt(pos.clone().add(toward.clone().multiplyScalar(2.7 / 1.25)).setY(1.6)); recallPlaques.add(p); recallPick.push(p); });
  recallPlaques.visible = true;
}

/* ================================================================== HUD */
export const statusEl = $('#status');

// 다른 모듈에서 값을 바꿀 때 쓰는 setter
export function setRecall(v) { return (recall = v); }
