// Keeping a place: one tap from anywhere in it; your own line comes later, in the hall. Kept places become doorways in the hall.
import { $ } from './env.js';
import { NODES } from './content.js';
import { SENT_MAX, isKept, iso, save, state, words } from './store.js';
import { inVR } from './renderer.js';
import { renderDoorways } from './palace-scene.js';
import { buildVRPanel, mode, refreshWorldInfo } from './travel.js';
import { room } from './room.js';
import { closePanels, refreshUI, say } from './ui.js';
import { track } from './log.js';

export function openKeep() {
  const id = state.current;
  if (mode !== 'burrow' || id === 'root' || !room) return;
  if (isKept(id)) { say(`You already kept ‘${NODES[id].title}’.`); return; }
  keep(''); // one tap: your own line is written later, when you place it in the Keep
}
// the sentence stops at 25 words
export function sentenceCount() {
  const inp = $('#keepSentence'), ws = words(inp.value);
  if (ws.length > SENT_MAX) inp.value = ws.slice(0, SENT_MAX).join(' ') + ' ';
  const n = Math.min(ws.length, SENT_MAX); $('#keepCount').textContent = `${n} of ${SENT_MAX} words`; $('#keepConfirm').disabled = n === 0;
}
export function keep(sentence) {
  const id = state.current; if (id === 'root' || isKept(id)) return;
  const ws = words(sentence || '').slice(0, SENT_MAX);
  state.kept.push({ world: id, sentence: ws.join(' '), keptAt: iso(), walks: [] }); save();
  track('keep', { world: id, words: ws.length });
  closePanels(); renderDoorways(); refreshWorldInfo(); buildVRPanel(); refreshUI();
  say(`Kept ‘${NODES[id].title}’. It waits for you as a doorway in the hall, where you will give it a line of your own.`);
}
export function unkeep(world) {
  if (!isKept(world)) return;
  state.kept = state.kept.filter((k) => k.world !== world); save(); renderDoorways(); refreshUI();
}
