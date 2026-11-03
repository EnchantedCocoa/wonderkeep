// 회상 산책: 덮개 아래 소품을 먼저 적어 떠올리고, 단서 사다리, 확신도, 정답 확인, 연결 다시 긋기
import { $ } from './env.js';
import { NODES, PLACES, WORLD } from './content.js';
import { VERBS, imgOf, iso, isGold, now, placedAt, propOf, save, spotIndex, spotName, state } from './store.js';
import { linkGroup, liftCloth, renderLinks, renderSpot, setSpotHidden, showSilhouette, spots } from './palace-scene.js';
import { PALACE_EYE, PALACE_LOOK, busy, mode, recallPlaques, travel, setMode } from './travel.js';
import { viewSpot } from './keep.js';
import { closePanels, refreshUI, say } from './ui.js';
import { setHover } from './input.js';
import { track } from './log.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (label, cls, fn, id) => { const b = el('button', 'btn small ' + (cls || ''), label); b.type = 'button'; if (id) b.id = id; b.addEventListener('click', fn); return b; };

// lenient keyword match against the title, key terms, the prop and the tester's own cue
const STOP = new Set('the and for that this with from was were are you your its into out about there their they them what when then than have has had not but just like some very'.split(' '));
const toks = (s) => (s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
const stem = (w) => w.replace(/(ing|ed|es|s)$/, '').slice(0, 5);
export function autoScore(answer, p) {
  const target = new Set([NODES[p.world].title, ...WORLD[p.world].keyTerms, p.cue, propOf(p.world, p.prop).label].flatMap(toks).map(stem));
  return toks(answer).some((w) => target.has(stem(w)));
}

export let recall = null;
export function startRecall() {
  if (mode !== 'palace' || busy) return;
  const order = state.placed.map((p) => spotIndex(p.wing, p.spot)).sort((a, b) => a - b);
  if (!order.length) { say('Place at least one idea before you start a recall walk.'); return; }
  closePanels(); setHover(null); setMode('recall');
  recall = { order, k: 0, results: [], drawn: [], t0: now() };
  order.forEach((i) => setSpotHidden(i, true)); linkGroup.visible = false; gotoStop(); refreshUI(); window.dispatchEvent(new CustomEvent('scene', { detail: 'recall' }));
}
function gotoStop() { Object.assign(recall, { stage: 'ask', answer: '', passed: false, cueLevel: 0, confidence: null, auto: false, final: false }); viewSpot(recall.order[recall.k], 1100); renderRecall(); }
const cur = () => placedAt(recall.order[recall.k]);
// the cue ladder: the world's motif, then the prop's silhouette, then the place card
export function askCue() {
  if (!recall || recall.stage !== 'ask' || recall.cueLevel >= 3) return;
  const typed = $('#recallInput'); if (typed) recall.answer = typed.value;
  recall.cueLevel++; const p = cur();
  if (recall.cueLevel === 1) window.dispatchEvent(new CustomEvent('motif', { detail: p.world }));
  if (recall.cueLevel === 2) showSilhouette(recall.order[recall.k]);
  renderRecall();
}
export function answer(text, pass) {
  if (!recall || recall.stage !== 'ask') return;
  recall.answer = pass ? '' : (text || '').trim(); recall.passed = !recall.answer;
  if (recall.passed) { recall.confidence = 'guessing'; reveal(); } else { recall.stage = 'confidence'; renderRecall(); }
}
export function rate(c) { if (!recall || recall.stage !== 'confidence') return; recall.confidence = c; reveal(); }
function reveal() { const i = recall.order[recall.k], p = cur(); recall.stage = 'reveal'; recall.auto = !recall.passed && autoScore(recall.answer, p); recall.final = recall.auto; liftCloth(i); spots[i].pop = 1; renderRecall(); }
export function overrule() { if (recall && recall.stage === 'reveal' && !recall.passed) { recall.final = !recall.final; renderRecall(); } }
export function nextStop() {
  if (!recall || recall.stage !== 'reveal') return;
  const p = cur(); p.walks.push({ at: iso(), cueLevel: recall.cueLevel, confidence: recall.confidence, correct: recall.final }); save();
  track('recall_item', { world: p.world, cueLevel: recall.cueLevel, confidence: recall.confidence, autoCorrect: recall.auto, finalCorrect: recall.final });
  recall.results.push({ world: p.world, cueLevel: recall.cueLevel, confidence: recall.confidence, correct: recall.final });
  setSpotHidden(recall.order[recall.k], false); renderSpot(recall.order[recall.k]);
  recall.k++;
  if (recall.k < recall.order.length) { gotoStop(); return; }
  recall.stage = actualLinks().length ? 'links' : 'done'; travel(PALACE_EYE, PALACE_LOOK, 1000); renderRecall(); if (recall.stage === 'done') finishWalk();
}
// redraw the threads between ideas from memory, then compare
const pairKey = (a, b) => [a, b].sort().join('|');
const actualLinks = () => state.placed.flatMap((p) => p.links.filter((l) => state.placed.some((q) => q.world === l.to)).map((l) => ({ from: p.world, to: l.to, verb: l.verb })));
export function drawLink(from, verb, to) { if (!recall || recall.stage !== 'links' || from === to || recall.drawn.some((d) => pairKey(d.from, d.to) === pairKey(from, to))) return; recall.drawn.push({ from, verb, to }); renderRecall(); }
export function linksDone() {
  if (!recall || recall.stage !== 'links') return;
  const real = new Set(actualLinks().map((l) => pairKey(l.from, l.to)));
  recall.linksCorrect = recall.drawn.filter((d) => real.has(pairKey(d.from, d.to))).length;
  track('links_redrawn', { made: recall.drawn.length, correct: recall.linksCorrect });
  linkGroup.visible = true; recall.stage = 'done'; renderRecall(); finishWalk();
}
function finishWalk() { window.dispatchEvent(new CustomEvent('walk-end', { detail: { results: recall.results, linksRedrawn: recall.linksCorrect || 0, links: actualLinks().length } })); }
export function endRecall() {
  if (recall) for (const p of state.placed) { const i = spotIndex(p.wing, p.spot); setSpotHidden(i, false); renderSpot(i); }
  recall = null; setMode('palace'); linkGroup.visible = true; renderLinks(); recallPlaques.visible = false; closePanels(); travel(PALACE_EYE, PALACE_LOOK, 1000); refreshUI();
  window.dispatchEvent(new CustomEvent('scene', { detail: 'palace' })); window.dispatchEvent(new Event('walk-closed'));
}
export function buildRecallPlaques() { recallPlaques.visible = false; } // the recall walk needs typing, so it has no headset version

/* ------------------------------------------------------------------ the recall panel */
export function renderRecall() {
  const panel = $('#recallPanel'); if (!recall) { panel.hidden = true; return; }
  panel.hidden = false; const n = recall.order.length, body = $('#recallBody'); body.innerHTML = '';
  $('#recallDots').innerHTML = recall.order.map((_, k) => `<i class="${k < recall.results.length ? (recall.results[k].correct ? 'yes' : 'no') : k === recall.k ? 'on' : ''}"></i>`).join('');
  const title = $('#recallTitle'), row = el('div', 'row');
  if (recall.stage === 'links') {
    const real = actualLinks(), named = state.placed.map((p) => [p.world, NODES[p.world].title]);
    title.textContent = 'Redraw the threads';
    body.append(el('p', null, `You linked ${real.length === 1 ? 'one pair' : real.length + ' pairs'} of ideas with a verb. Which ones? Draw them from memory.`));
    const sel = (opts, id, label) => { const s = el('select'); s.id = id; s.setAttribute('aria-label', label); opts.forEach(([v, t]) => { const o = el('option', null, t); o.value = v; s.append(o); }); return s; };
    const f = el('div', 'linkrow'); f.append(sel(named, 'rdFrom', 'From idea'), sel(VERBS.map((v) => [v, v]), 'rdVerb', 'Verb'), sel(named, 'rdTo', 'To idea')); body.append(f);
    f.querySelector('#rdTo').selectedIndex = Math.min(1, named.length - 1);
    const ul = el('ul', 'drawn'); recall.drawn.forEach((d) => ul.append(el('li', null, `${NODES[d.from].title} ${d.verb} ${NODES[d.to].title}`))); body.append(ul);
    row.append(btn('Draw this thread', 'quiet', () => drawLink($('#rdFrom').value, $('#rdVerb').value, $('#rdTo').value), 'btnDraw'), btn('Done', 'primary', linksDone, 'btnLinksDone'));
    body.append(row); return;
  }
  if (recall.stage === 'done') {
    const got = recall.results.filter((r) => r.correct).length, gold = state.placed.filter(isGold).length, L = actualLinks().length;
    title.textContent = 'Walk complete';
    body.append(el('p', 'big', `${got} of ${n}`), el('p', null, 'remembered from the spots alone.' + (L ? ` You redrew ${recall.linksCorrect || 0} of ${L} thread${L > 1 ? 's' : ''}.` : '') +
      (gold ? ` ${gold} idea${gold > 1 ? 's are' : ' is'} gold now.` : ' Walk again tomorrow and in a few days: an idea turns gold once you recall it on two later days.')));
    row.append(btn('Finish', 'primary', endRecall, 'btnEnd2')); body.append(row); setTimeout(() => { const b = $('#btnEnd2'); if (b) b.focus({ preventScroll: true }); }, 60); return;
  }
  const i = recall.order[recall.k], p = cur();
  title.textContent = `Stop ${recall.k + 1} of ${n}: ${spotName(i)}`;
  if (recall.stage === 'ask') {
    const lab = el('label', null, 'What did you keep here? Type it before anything is shown.'); lab.htmlFor = 'recallInput'; body.append(lab);
    const inp = el('input'); inp.type = 'text'; inp.id = 'recallInput'; inp.autocomplete = 'off'; inp.value = recall.answer; inp.setAttribute('aria-describedby', 'recallCues'); body.append(inp);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') answer(inp.value); });
    const cues = el('div', 'cues'); cues.id = 'recallCues'; cues.setAttribute('aria-live', 'polite');
    if (recall.cueLevel >= 1) cues.append(el('p', 'cap', '♪ The motif of the place where you found it plays.'));
    if (recall.cueLevel >= 2) cues.append(el('p', 'cap', 'Its silhouette shows above the cloth.'));
    if (recall.cueLevel >= 3) cues.append(el('p', 'cap', `You found it in ${PLACES[p.world].replace(/^A /, 'a ')}.`));
    body.append(cues);
    const c = btn(['Need a cue? Hear its motif', 'Another cue: its silhouette', 'Last cue: where you found it', 'No more cues'][recall.cueLevel], 'quiet', askCue, 'btnCue'); c.disabled = recall.cueLevel >= 3;
    row.append(c, btn('Pass', 'quiet', () => answer('', true), 'btnPass'), btn('Check', 'primary', () => answer($('#recallInput').value), 'btnCheck'));
    body.append(row); setTimeout(() => { const x = $('#recallInput'); if (x) x.focus({ preventScroll: true }); }, 60); return;
  }
  if (recall.stage === 'confidence') {
    body.append(el('p', null, `You wrote “${recall.answer}”. How sure are you, before you look?`));
    [['guessing', 'Guessing'], ['think', 'I think so'], ['sure', 'Sure']].forEach(([k, t]) => row.append(btn(t, 'quiet', () => rate(k), 'conf-' + k)));
    body.append(row); setTimeout(() => row.querySelector('button').focus({ preventScroll: true }), 60); return;
  }
  // reveal, with feedback the tester can overrule
  title.textContent = `${imgOf(p)} ${NODES[p.world].title}`;
  body.append(el('p', 'cue', `Your cue: “${p.cue}”`), el('p', null, WORLD[p.world].summary));
  const verdict = recall.passed ? 'You passed on this one.' : recall.final ? `You wrote “${recall.answer}”: that counts.` : `You wrote “${recall.answer}”: that doesn't look like a match.`;
  body.append(el('p', 'verdict ' + (recall.final ? 'yes' : 'no'), (recall.final ? '✓ ' : '✗ ') + verdict));
  if (!recall.passed) row.append(btn(recall.final ? 'Actually, I missed it' : 'Actually, I got it', 'quiet', overrule, 'btnOverrule'));
  row.append(btn(recall.k + 1 < n ? 'Next spot' : 'Finish the walk', 'primary', nextStop, 'btnNext'));
  body.append(row); setTimeout(() => { const b = $('#btnNext'); if (b) b.focus({ preventScroll: true }); }, 60);
}

/* ================================================================== HUD */
export const statusEl = $('#status');

// 다른 모듈에서 값을 바꿀 때 쓰는 setter
export function setRecall(v) { return (recall = v); }
