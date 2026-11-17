// The map: the question, a column per door word, the places under each, your trail through them; also a plain list for screen readers
import { $ } from './env.js';
import { DOORS, NODES, QUESTION, threadsOf, worldsUnder } from './content.js';
import { isSeen, state } from './store.js';
import { goTunnel, mode } from './travel.js';
import { hook } from './hook.js';
import { track } from './log.js';

const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
// short lines for labels under a node
function wrap(text, max) { const out = []; let line = ''; for (const w of text.split(' ')) { if (line && (line + ' ' + w).length > max) { out.push(line); line = w; } else line = line ? line + ' ' + w : w; } if (line) out.push(line); return out.slice(0, 3); }

export let mapOpen = false;
let opts = {};
// seen: been there; next: a door from where you stand; unseen: dark, name hidden
export function nodeState(id) {
  if (isSeen(id)) return 'seen';
  return threadsOf(state.current).some((t) => t.to === id) ? 'next' : 'unseen';
}
export function openMap(o = {}) {
  if (hook || mode === 'recall') return; // the map would give the recall walk's answers away
  opts = o; mapOpen = true; $('#map').hidden = false; renderMap(); track('map_open', {});
  setTimeout(() => { const f = $('#mapSvg .node.suggest') || $('#mapSvg .node.current') || $('#mapClose'); f.focus({ preventScroll: true }); }, 60);
}
export function closeMap() { if (!mapOpen) return; mapOpen = false; $('#map').hidden = true; }
export function toggleMap() { if (mapOpen) closeMap(); else openMap(); }

function pick(id) {
  const s = nodeState(id);
  if (s !== 'seen') { const w = DOORS.flatMap((d) => worldsUnder(d.word)).find((x) => x.id === id); $('#mapInfo').textContent = `Not yet seen: ${w.tease}`; return; }
  closeMap(); if (id !== state.current) goTunnel(id, 'map');
}
export function renderMap() {
  const svg = $('#mapSvg'); svg.textContent = '';
  // rows close up when a word has many places, so the tallest column still fits
  const rows = Math.max(...DOORS.map((d) => worldsUnder(d.word).length)), gap = Math.min(80, 360 / Math.max(1, rows - 1));
  const pos = { root: [450, 64] }, colX = DOORS.map((_, k) => 50 + k * (900 / DOORS.length)); // seven-days has four words; each node sits at the left of its column, its label beside it
  svg.append(svgEl('text', { x: 450, y: 46, 'text-anchor': 'middle', class: 'q' }, QUESTION));
  DOORS.forEach((d, k) => {
    svg.append(svgEl('text', { x: colX[k] - 14, y: 120, class: 'word' }, d.word));
    worldsUnder(d.word).forEach((w, j) => { pos[w.id] = [colX[k], 165 + j * gap]; });
  });
  // the trail, in the order you went
  const pts = state.trail.filter((id) => pos[id]).map((id) => pos[id].join(',')).join(' ');
  if (pts.includes(' ')) svg.append(svgEl('polyline', { points: pts, class: 'trail' }));
  const list = $('#mapList'); list.textContent = '';
  DOORS.forEach((d) => {
    const li = el('li', null, d.word), ul = el('ul'); li.append(ul); list.append(li);
    worldsUnder(d.word).forEach((w) => {
      const s = nodeState(w.id), [x, y] = pos[w.id], cur = w.id === state.current, label = s === 'seen' ? NODES[w.id].title : w.tease;
      const g = svgEl('g', { class: `node ${s}${cur ? ' current' : ''}${opts.suggest === w.id ? ' suggest' : ''}`, tabindex: '0', 'data-id': w.id, 'data-state': s });
      if (cur) g.append(svgEl('circle', { cx: x, cy: y, r: 21, class: 'ring' }));
      g.append(svgEl('circle', { cx: x, cy: y, r: 13 }));
      const lines = wrap(label, 30);
      lines.forEach((l, i) => g.append(svgEl('text', { x: x + 26, y: y + 5 + (i - (lines.length - 1) / 2) * 17, class: 'lab' }, l)));
      g.addEventListener('click', () => pick(w.id));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(w.id); } });
      svg.append(g);
      // the same, as a list a screen reader can walk
      const item = el('li'), b = el('button', null, `${label}${s === 'seen' ? ' (seen)' : s === 'next' ? ' (a door from here, not seen)' : ' (not seen)'}${cur ? ', you are here' : ''}`);
      b.type = 'button'; b.tabIndex = -1; b.addEventListener('click', () => pick(w.id)); item.append(b); ul.append(item);
    });
  });
  const left = DOORS.flatMap((d) => worldsUnder(d.word)).filter((w) => !isSeen(w.id)).length;
  $('#mapInfo').textContent = 'suggest' in opts && !opts.suggest ? 'You have seen every place under this question.'
    : opts.suggest ? `The nearest place still dark is lit. Find it under its word in the hall.` : `${left} place${left === 1 ? '' : 's'} still dark. Pick a seen place to go back to it.`;
}

$('#mapClose').addEventListener('click', closeMap);
