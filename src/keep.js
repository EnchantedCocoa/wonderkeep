// 아이디어 간직(소품과 단서), Keep 안내 투어, 자리 놓기, 자세, 동사로 잇기, 살펴보기
import { $ } from './env.js';
import { NODES, WORLD } from './content.js';
import { CUE_MAX, PER_WING, POSES, SPOT_COUNT, VERBS, WINGS, holdingId, imgOf, isKept, iso, now, placedAt, placedWorld, propOf, save, spotIndex, spotName, state, wingIndex, words, setHoldingId } from './store.js';
import { bearingPos } from './helpers.js';
import { inVR } from './renderer.js';
import { LOCUS_R, SPOT_B, renderLinks, renderSpot, spots } from './palace-scene.js';
import { PALACE_EYE, PALACE_LOOK, buildVRPanel, mode, refreshWorldInfo, travel } from './travel.js';
import { closePanels, refreshUI, say } from './ui.js';
import { track } from './log.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export function viewSpot(i, dur, done) {
  const pos = bearingPos(SPOT_B[i], LOCUS_R), dir = pos.clone().normalize();
  travel(pos.clone().sub(dir.multiplyScalar(2.9)).setY(1.8), pos.clone().setY(spots[i].top + 0.4), dur || 900, done);
}

/* ------------------------------------------------------------------ keep: choose a prop, write a cue */
export let keepChoice = 0;
export function openKeep() {
  if (mode !== 'burrow' || state.current === 'root') return;
  if (isKept(state.current)) { say(`‘${NODES[state.current].title}’ is already in your Keep or satchel.`); return; }
  if (inVR) { keep(0, NODES[state.current].title); return; }
  closePanels(); const w = WORLD[state.current];
  $('#keepTitle').textContent = `Keep ‘${w.title}’`;
  const box = $('#keepChoices'); box.innerHTML = '';
  w.props.forEach((p, k) => {
    const b = el('button', 'choice'); b.type = 'button'; b.append(el('span', 'em', p.img), el('span', 'lb', p.label));
    b.setAttribute('aria-pressed', String(k === 0));
    b.addEventListener('click', () => { keepChoice = k; box.querySelectorAll('.choice').forEach((x, j) => x.setAttribute('aria-pressed', String(j === k))); });
    box.appendChild(b);
  });
  keepChoice = 0; $('#keepCue').value = ''; cueCount(); $('#keepPanel').hidden = false; box.querySelector('.choice').focus({ preventScroll: true });
}
// the cue stops at 12 words
export function cueCount() {
  const inp = $('#keepCue'), ws = words(inp.value);
  if (ws.length > CUE_MAX) inp.value = ws.slice(0, CUE_MAX).join(' ') + ' ';
  const n = Math.min(ws.length, CUE_MAX); $('#keepCount').textContent = `${n} of ${CUE_MAX} words`; $('#keepConfirm').disabled = n === 0;
}
export function keep(propIdx, cue) {
  const id = state.current; if (id === 'root' || isKept(id)) return;
  const ws = words(cue).slice(0, CUE_MAX); if (!ws.length) { say('Write a cue in your own words first: what will remind you of this idea?'); return; }
  const prop = WORLD[id].props[propIdx || 0];
  state.satchel.push({ world: id, prop: prop.id, cue: ws.join(' '), keptAt: iso() }); save();
  track('keep', { world: id, prop: prop.id, cueWords: ws.length });
  if (!holdingId) setHoldingId(id);
  closePanels(); refreshWorldInfo(); buildVRPanel(); refreshUI();
  say(`Kept ${prop.img} ‘${NODES[id].title}’. Follow another thread, or go back to the Keep to place it.`);
}

/* ------------------------------------------------------------------ the lantern tour, once, before the first placing */
export let tour = null;
export function startTour() {
  if (mode !== 'palace' || tour) return;
  closePanels(); tour = { k: 0, t0: now() }; $('#tourPanel').hidden = false; tourStep(); refreshUI();
}
function tourStep() {
  if (!tour) return;
  const k = tour.k, w = WINGS[Math.floor(k / PER_WING)];
  $('#tourText').textContent = `${w.word} · ${w.name}: ${w.spots[k % PER_WING]}`;
  $('#tourDots').innerHTML = WINGS.map((_, j) => `<i class="${j < Math.floor(k / PER_WING) ? 'yes' : j === Math.floor(k / PER_WING) ? 'on' : ''}"></i>`).join('');
  viewSpot(k, k ? 1200 : 1500, () => { if (tour && tour.k === k) tour.timer = setTimeout(() => { if (!tour) return; tour.k++; if (tour.k >= SPOT_COUNT) endTour(false); else tourStep(); }, 2400); });
}
export function endTour(skipped) {
  if (!tour) return; clearTimeout(tour.timer);
  track('tour_end', { sec: Math.round((now() - tour.t0) / 1000), skipped });
  tour = null; state.tourDone = true; save(); $('#tourPanel').hidden = true;
  travel(PALACE_EYE, PALACE_LOOK, 900); refreshUI();
  say(state.satchel.length ? 'Now place what you kept. Each idea goes in the wing for its word; its open spots glow.' : 'That is the Keep. Go into the question to find ideas worth keeping.');
}

/* ------------------------------------------------------------------ place, pose, link */
export let placing = null; // { world, i, t0 } while the pose and link steps are open
let heldAt = now();
export function hold(id) { setHoldingId(id); heldAt = now(); }
export function openSpotsFor(id) { const w = wingIndex(WORLD[id].word); return [0, 1, 2, 3].map((k) => w * PER_WING + k).filter((i) => !placedAt(i)); }
export function place(i) {
  if (tour || placing) return;
  const p = placedAt(i); if (p) return inspect(i);
  const id = holdingId || (state.satchel[0] && state.satchel[0].world);
  if (!id) { say('Your satchel is empty. Go into the question to find something worth keeping.'); return; }
  const want = WORLD[id].word, w = WINGS[Math.floor(i / PER_WING)];
  if (w.word !== want) { const ww = WINGS[wingIndex(want)]; say(`‘${NODES[id].title}’ came through the word “${want}”, so it lives in the ${want} wing, ${ww.name}. Its open spots glow.`); return; }
  const k = state.satchel.findIndex((s) => s.world === id); if (k < 0) return;
  const it = state.satchel.splice(k, 1)[0];
  state.placed.push({ ...it, wing: want, spot: i % PER_WING, pose: 'on', links: [], walks: [] }); save();
  track('place', { world: id, sec: Math.round((now() - heldAt) / 1000) });
  hold(state.satchel.length ? state.satchel[0].world : null);
  renderSpot(i, true); viewSpot(i, 800); refreshUI();
  placing = { world: id, i, t0: now() }; openPose();
}
function openPose() {
  closePanels(); const p = placedWorld(placing.world);
  $('#poseTitle').textContent = `How does ${imgOf(p)} sit at ${spotName(placing.i).split(' in ')[0]}?`;
  const row = $('#poseRow'); row.innerHTML = '';
  Object.entries(POSES).forEach(([k, label], j) => { const b = el('button', 'btn small' + (j ? '' : ' primary'), label); b.type = 'button'; b.dataset.pose = k; b.addEventListener('click', () => setPose(k)); row.append(b); });
  $('#posePanel').hidden = false; row.querySelector('button').focus({ preventScroll: true });
}
export function setPose(pose) {
  if (!placing) return; const p = placedWorld(placing.world); p.pose = pose; save(); renderSpot(placing.i); renderLinks();
  track('pose', { world: p.world, sec: Math.round((now() - placing.t0) / 1000) });
  placing.t0 = now(); $('#posePanel').hidden = true;
  if (state.placed.length > 1) openLink(); else finishPlacing();
}
function openLink() {
  const p = placedWorld(placing.world), sel = $('#linkTo'), verb = $('#linkVerb');
  $('#linkTitle').textContent = `Link ‘${NODES[p.world].title}’ to another idea`;
  sel.innerHTML = ''; state.placed.filter((q) => q.world !== p.world).forEach((q) => { const o = el('option', null, `${imgOf(q)} ${NODES[q.world].title}`); o.value = q.world; sel.append(o); });
  verb.innerHTML = ''; VERBS.forEach((v) => { const o = el('option', null, v); o.value = v; verb.append(o); });
  linkPreview(); $('#linkPanel').hidden = false; verb.focus({ preventScroll: true });
}
export function linkPreview() { const p = placing && placedWorld(placing.world); if (p) $('#linkSentence').textContent = `“${NODES[p.world].title} ${$('#linkVerb').value} ${NODES[$('#linkTo').value].title}.”`; }
export function makeLink(skip) {
  if (!placing) return; const p = placedWorld(placing.world);
  if (!skip) { const to = $('#linkTo').value, verb = $('#linkVerb').value; p.links = p.links.filter((l) => l.to !== to).concat([{ to, verb }]); save(); renderLinks(); track('link', { world: p.world, sec: Math.round((now() - placing.t0) / 1000), verb }); }
  $('#linkPanel').hidden = true; finishPlacing();
}
function finishPlacing() {
  const id = placing.world; placing = null; refreshUI();
  travel(PALACE_EYE, PALACE_LOOK, 900);
  say(`‘${NODES[id].title}’ now lives at ${spotName(spotIndex(WORLD[id].word, placedWorld(id).spot))}.` + (state.satchel.length ? ' Place the next one.' : ' When you are ready, start a recall walk.'));
}

/* ------------------------------------------------------------------ inspect */
export let inspecting = -1;
export function inspect(i) {
  const p = placedAt(i); if (!p) return; closePanels(); inspecting = i;
  $('#inspectTitle').textContent = `${imgOf(p)} ${NODES[p.world].title}`; $('#inspectText').textContent = WORLD[p.world].summary;
  $('#inspectCue').textContent = `Your cue: “${p.cue}” · ${POSES[p.pose].toLowerCase()} ${spotName(i)}`;
  $('#inspectLinks').textContent = p.links.map((l) => `${p.world === l.to ? '' : NODES[p.world].title} ${l.verb} ${NODES[l.to].title}.`).join(' ');
  $('#inspectPanel').hidden = false; viewSpot(i, 800);
}
export function returnToSatchel(i) {
  const p = placedAt(i); if (!p) return;
  state.placed = state.placed.filter((q) => q !== p); state.placed.forEach((q) => { q.links = q.links.filter((l) => l.to !== p.world); });
  state.satchel.unshift({ world: p.world, prop: p.prop, cue: p.cue, keptAt: p.keptAt }); hold(p.world); save();
  renderSpot(i); renderLinks(); closePanels(); refreshUI(); say(`Moved ‘${NODES[p.world].title}’ back to your satchel. Click an open spot in its wing to place it.`);
}
export const propLabel = (it) => propOf(it.world, it.prop).label;

// 다른 모듈에서 값을 바꿀 때 쓰는 setter
export function setInspecting(v) { return (inspecting = v); }
export function setPlacing(v) { return (placing = v); }
