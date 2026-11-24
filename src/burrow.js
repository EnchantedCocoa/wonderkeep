// 지금까지 판 굴: 질문에서 내려온 장소들과, 지나온 길에서 고르지 않은 갈래(아직 불이 켜진 채)를 뿌리처럼 그린다
import { $ } from './env.js';
import { NODES, QUESTION, TYPE, threadsOf } from './content.js';
import { isSeen, state } from './store.js';
import { W } from './palace-scene.js';
import { back, goTunnel, mode } from './travel.js';
import { TINT } from './fork.js';

const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; };
const wrap = (t, max) => { const out = []; let line = ''; for (const w of t.split(' ')) { if (line && (line + ' ' + w).length > max) { out.push(line); line = w; } else line = line ? line + ' ' + w : w; } if (line) out.push(line); return out.slice(0, 2); };
const COL = 62, ROW = 70, TOP = 26;

// the place each place was first dug from; anything older than the record hangs from the question
const parentOf = (id) => { const p = state.dug && state.dug[id]; return p && (p === 'root' || isSeen(p)) ? p : 'root'; };
// the thread from the question down to a place, as a path
function chainTo(id) { const out = [id]; while (out[0] !== 'root') out.unshift(parentOf(out[0])); return out; }

export function renderBurrow() {
  const box = $('#burrow'); if (!box) return;
  const on = mode === 'burrow' && W && W.fork; box.hidden = !on; if (!on) return;
  const here = state.current, chain = chainTo(here);
  // the tree: every place seen, under the place it was dug from
  const kids = { root: [] }; state.seen.forEach((id) => { kids[id] = kids[id] || []; });
  state.seen.forEach((id) => { const p = parentOf(id); (kids[p] = kids[p] || []).push({ id }); });
  // branches passed up along the way down to here stay lit; the ones from here are the tunnels ahead
  const stubbed = new Set();
  [...chain].reverse().filter((id) => id !== 'root').forEach((id) => {
    threadsOf(id).filter((t) => !isSeen(t.to) && !stubbed.has(t.to)).forEach((t) => { stubbed.add(t.to); kids[id].push({ id: t.to, stub: true, from: id, type: t.type, tease: t.tease, ahead: id === here }); });
  });
  // a simple tidy tree: leaves side by side, a parent over the middle of its children
  const pos = {}; let leaf = 0, deepest = 0;
  const place = (n, depth, key) => {
    const ch = n.stub ? [] : kids[n.id] || [];
    ch.forEach((c, k) => place(c, depth + 1, key + '/' + k));
    const x = ch.length ? (pos[key + '/0'].x + pos[key + '/' + (ch.length - 1)].x) / 2 : leaf++ * COL;
    pos[key] = { x, y: TOP + depth * ROW, n, ch: ch.map((_, k) => key + '/' + k) }; deepest = Math.max(deepest, depth);
  };
  place({ id: 'root' }, 0, 'r');
  const width = Math.max(1, leaf) * COL, svg = $('#burrowSvg'); svg.textContent = '';
  svg.setAttribute('viewBox', `${-COL / 2} 0 ${width} ${TOP + deepest * ROW + 52}`); svg.style.maxWidth = Math.max(width, COL * 3) + 'px';
  const info = $('#burrowInfo'), say = (t) => { info.textContent = t; };
  const onPath = (key) => !pos[key].n.stub && chain.includes(pos[key].n.id);
  // roots first, so nodes sit on top of them
  Object.entries(pos).forEach(([key, a]) => a.ch.forEach((ck) => {
    const b = pos[ck], my = (a.y + b.y) / 2;
    svg.append(svgEl('path', { d: `M${a.x},${a.y} C${a.x},${my} ${b.x},${my} ${b.x},${b.y}`, class: 'root' + (b.n.stub ? ' stub' : '') + (onPath(key) && onPath(ck) ? ' path' : '') }));
  }));
  Object.values(pos).forEach(({ x, y, n }) => {
    const g = svgEl('g', { class: 'bn' + (n.stub ? ' stub' + (n.ahead ? ' ahead' : '') : n.id === here ? ' here' : n.id === 'root' ? ' q' : ' seen'), transform: `translate(${x},${y})`, tabindex: n.id === 'root' ? -1 : 0, role: n.id === 'root' ? 'img' : 'button' });
    if (n.stub) {
      const ty = TYPE[n.type] || TYPE.leap, text = `${n.ahead ? 'A tunnel from here' : 'Passed up'}: ${ty.word.toLowerCase()}, ${n.tease}`;
      g.setAttribute('aria-label', text); g.append(svgEl('title', {}, text));
      const col = '#' + new THREE.Color(TINT[n.type] || TINT.leap).getHexString();
      g.append(svgEl('circle', { r: 11, class: 'halo', fill: col }), svgEl('circle', { r: 5, fill: col }));
      const go = () => { if (n.ahead) goTunnel(n.id, 'fork'); else goTunnel(n.id, 'burrow', [...chainTo(n.from), n.id]); };
      g.addEventListener('click', go); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      g.addEventListener('pointerenter', () => say(text)); g.addEventListener('focus', () => say(text));
    } else if (n.id === 'root') {
      g.setAttribute('aria-label', QUESTION); g.append(svgEl('circle', { r: 9 }));
      g.append(svgEl('text', { y: -14, 'text-anchor': 'middle' }, QUESTION));
    } else {
      const text = n.id === here ? `${NODES[n.id].title}: where you are` : `${NODES[n.id].title}: been there`;
      g.setAttribute('aria-label', text); g.append(svgEl('title', {}, text), svgEl('circle', { r: n.id === here ? 9 : 7 }));
      wrap(NODES[n.id].title, 13).forEach((l, k) => g.append(svgEl('text', { y: 22 + k * 13, 'text-anchor': 'middle' }, l)));
      const go = () => { if (n.id === here) back(); else goTunnel(n.id, 'burrow', chainTo(n.id)); };
      g.addEventListener('click', go); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      g.addEventListener('pointerenter', () => say(text)); g.addEventListener('focus', () => say(text));
    }
    svg.append(g);
  });
  say(`${chain.length - 1} deep. Lit ends are questions you have not followed yet.`);
}
