// 아이디어를 간직하고 받침대에 놓고 살펴보는 동작
import { $ } from './env.js';
import { NODES } from './content.js';
import { holdingId, isKept, save, state, setHoldingId } from './store.js';
import { bearingPos } from './helpers.js';
import { inVR } from './renderer.js';
import { LOCI_B, LOCUS_R, renderLocus } from './palace-scene.js';
import { buildVRPanel, mode, refreshWorldInfo, travel } from './travel.js';
import { closePanels, refreshUI, say } from './ui.js';

/* ------------------------------------------------------------------ keep / place / inspect */
export let keepChoice = 0;
export function openKeep() {
  if (mode !== 'burrow' || state.current === 'root') return;
  if (isKept(state.current)) { say(`\u2018${NODES[state.current].title}\u2019 is already in your palace or satchel.`); return; }
  if (inVR) { keep(0, ''); return; }
  closePanels(); const node = NODES[state.current];
  $('#keepTitle').textContent = `Keep \u2018${node.title}\u2019`;
  const box = $('#keepChoices'); box.innerHTML = '';
  node.images.forEach((img, k) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'choice'; b.textContent = img;
    b.setAttribute('aria-label', `Use ${img} as the image`); b.setAttribute('aria-pressed', String(k === 0));
    b.addEventListener('click', () => { keepChoice = k; box.querySelectorAll('.choice').forEach((x, j) => x.setAttribute('aria-pressed', String(j === k))); });
    box.appendChild(b);
  });
  keepChoice = 0; $('#keepCue').value = ''; $('#keepPanel').hidden = false; box.querySelector('.choice').focus({ preventScroll: true });
}
export function keep(imgIdx, cue) {
  const id = state.current; if (id === 'root' || isKept(id)) return;
  const node = NODES[id]; state.satchel.push({ id, img: node.images[imgIdx || 0], cue: (cue || '').trim() }); save();
  if (!holdingId) setHoldingId(id);
  closePanels(); refreshWorldInfo(); buildVRPanel(); refreshUI();
  say(`Kept ${node.images[imgIdx || 0]} \u2018${node.title}\u2019. Follow something glowing to go deeper, or climb back up to place it.`);
}
export function nextEmptyLocus() { return state.placed.findIndex((p) => !p); }
export function place(i) {
  if (state.placed[i]) return inspect(i);
  const id = holdingId || (state.satchel[0] && state.satchel[0].id);
  if (!id) { say('Your satchel is empty. Dig into the hole to find something worth keeping.'); return; }
  const k = state.satchel.findIndex((s) => s.id === id); if (k < 0) return;
  const item = state.satchel.splice(k, 1)[0]; state.placed[i] = item; save();
  setHoldingId(state.satchel.length ? state.satchel[0].id : null);
  renderLocus(i, true); refreshUI();
  say(`Placed ${item.img} \u2018${NODES[item.id].title}\u2019 on pedestal ${i + 1}.` + (state.satchel.length ? '' : ' When you are ready, start a recall walk.'));
}
export let inspecting = -1;
export function inspect(i) {
  const p = state.placed[i]; if (!p) return; closePanels(); inspecting = i;
  const node = NODES[p.id];
  $('#inspectTitle').textContent = `${p.img} ${node.title}`; $('#inspectText').textContent = node.text;
  $('#inspectCue').textContent = p.cue ? `Your cue: \u201c${p.cue}\u201d` : 'No cue yet.'; $('#inspectPanel').hidden = false;
  const pos = bearingPos(LOCI_B[i], LOCUS_R), dir = pos.clone().normalize();
  travel(pos.clone().sub(dir.multiplyScalar(2.9)).setY(1.65), pos.clone().setY(1.6), 800);
}
export function returnToSatchel(i) {
  const p = state.placed[i]; if (!p) return; state.placed[i] = null; state.satchel.unshift(p); setHoldingId(p.id); save();
  renderLocus(i); closePanels(); refreshUI(); say(`Moved \u2018${NODES[p.id].title}\u2019 back to your satchel. Click any empty pedestal to place it.`);
}

// 다른 모듈에서 값을 바꿀 때 쓰는 setter
export function setInspecting(v) { return (inspecting = v); }
