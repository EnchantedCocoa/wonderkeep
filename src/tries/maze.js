// replay 장소의 "해 보기": 쥐를 미로의 치즈까지 데려간 뒤, 잠든 동안 같은 장소 세포들이 같은 순서로 더 빨리 켜지는 것을 본다 (2D)
const MAP = ['#########', '#S..#...#', '#.#.#.#.#', '#.#...#.#', '#.#####.#', '#......C#', '#########'];
const W = MAP[0].length, H = MAP.length, CELL = 40;

export const intro = 'Lead the rat to the cheese: arrow keys, or tap a square next to it. Each square has its own place cell.';
export function mount(box, { done, reduceMotion }) {
  let pos = null, cheese = null; const open = new Set();
  MAP.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '#') open.add(`${x},${y}`); if (c === 'S') pos = [x, y]; if (c === 'C') cheese = [x, y]; }));
  const walls = MAP.flatMap((row, y) => [...row].map((c, x) => (c === '#' ? `<rect x="${x * CELL}" y="${y * CELL}" width="${CELL}" height="${CELL}" class="wall"/>` : `<rect x="${x * CELL + 2}" y="${y * CELL + 2}" width="${CELL - 4}" height="${CELL - 4}" class="sq" data-x="${x}" data-y="${y}"/>`))).join('');
  box.innerHTML = `<div class="t-maze">
    <svg viewBox="0 0 ${W * CELL} ${H * CELL}" class="t-board" role="application" aria-label="The maze. Use the arrow keys to move the rat." tabindex="0">${walls}
      <g class="cells"></g><text class="cheese" x="${cheese[0] * CELL + CELL / 2}" y="${cheese[1] * CELL + CELL / 2 + 8}" text-anchor="middle">🧀</text>
      <g class="rat"><ellipse rx="13" ry="9"/><circle cx="11" cy="-3" r="2" class="eye"/><path d="M-13 0 C-22 2 -24 10 -18 14" class="tail"/></g></svg>
    <p class="t-time" aria-live="polite">Awake: the rat explores.</p>
    <div class="t-row"><button type="button" class="t-show">Show me</button></div></div>`;
  const board = box.querySelector('.t-board'), rat = box.querySelector('.rat'), cells = box.querySelector('.cells'), out = box.querySelector('.t-time');
  const path = [pos.join(',')]; let t0 = 0, over = false, timers = [], shown = false;
  const at = (x, y) => `translate(${x * CELL + CELL / 2},${y * CELL + CELL / 2})`;
  // the place cell for a square lights up when the rat is there
  function light(key, cls) { const [x, y] = key.split(',').map(Number); const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', x * CELL + CELL / 2); c.setAttribute('cy', y * CELL + CELL / 2); c.setAttribute('r', 15); c.setAttribute('class', cls); cells.append(c); return c; }
  function step(dx, dy) {
    if (over) return; const nx = pos[0] + dx, ny = pos[1] + dy; if (!open.has(`${nx},${ny}`)) return;
    if (!t0) t0 = performance.now();
    pos = [nx, ny]; rat.setAttribute('transform', at(nx, ny) + (dx < 0 ? ' scale(-1,1)' : ''));
    const key = `${nx},${ny}`; if (path[path.length - 1] !== key) path.push(key); light(key, 'fire');
    if (nx === cheese[0] && ny === cheese[1]) sleep();
  }
  // asleep: the same cells fire again, in the same order, many times faster
  function sleep() {
    over = true; const runSec = Math.max(1, Math.round((performance.now() - (t0 || performance.now())) / 1000)), gap = reduceMotion ? 20 : 110;
    box.querySelector('.t-maze').classList.add('asleep'); cells.textContent = ''; out.textContent = 'Asleep. Watch the place cells.';
    path.forEach((k, i) => timers.push(setTimeout(() => { light(k, 'replay'); out.textContent = `Asleep: cell ${i + 1} of ${path.length} fires.`; }, 900 + i * gap)));
    const replaySec = (path.length * gap) / 1000, fast = Math.max(2, Math.round(runSec / replaySec));
    timers.push(setTimeout(() => done({ shown, note: `Your run took ${runSec} seconds. Asleep, the same cells fired in the same order in ${replaySec.toFixed(1)} seconds, about ${fast} times faster.` }), 900 + path.length * gap + (reduceMotion ? 50 : 900)));
  }
  const keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const onKey = (e) => { const d = keys[e.key]; if (d) { e.preventDefault(); step(...d); } };
  addEventListener('keydown', onKey); // the arrows move the rat for as long as the try is open, wherever focus is
  board.addEventListener('click', (e) => { const s = e.target.closest('.sq'); if (!s) return; const x = +s.dataset.x, y = +s.dataset.y; if (Math.abs(x - pos[0]) + Math.abs(y - pos[1]) === 1) step(x - pos[0], y - pos[1]); });
  // Show me walks the shortest way
  box.querySelector('.t-show').addEventListener('click', () => {
    if (over || shown) return; shown = true;
    const prev = { [pos.join(',')]: null }, q = [pos.join(',')];
    while (q.length) { const k = q.shift(), [x, y] = k.split(',').map(Number); for (const [dx, dy] of Object.values(keys)) { const n = `${x + dx},${y + dy}`; if (open.has(n) && !(n in prev)) { prev[n] = k; q.push(n); } } }
    const route = []; for (let k = cheese.join(','); k; k = prev[k]) route.unshift(k);
    route.slice(1).forEach((k, i) => timers.push(setTimeout(() => { const [x, y] = k.split(',').map(Number); step(x - pos[0], y - pos[1]); }, (reduceMotion ? 30 : 380) * (i + 1))));
  });
  rat.setAttribute('transform', at(...pos)); light(path[0], 'fire');
  board.focus({ preventScroll: true });
  return () => { timers.forEach(clearTimeout); removeEventListener('keydown', onKey); };
}
