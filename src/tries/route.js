// loci 장소의 "해 보기": 다섯 가지 물건을 집 안 길을 따라 한 곳씩 두고, 다시 그 길을 걸으며 무엇을 두었는지 떠올린다 (2D)
const STOPS = [['the door', 70, 210], ['the pool', 190, 150], ['the column', 300, 210], ['the shrine', 410, 120], ['the couch', 520, 200]];
const THINGS = [['an apple', '🍎'], ['a key', '🗝️'], ['a blue cup', '🥛'], ['a feather', '🪶'], ['a coin', '🪙']];

export const intro = 'Walk the route and leave one thing at each spot (Enter, or tap the spot). Then walk it again from memory.';
export function mount(box, { done, reduceMotion }) {
  const order = [3, 0, 4, 1, 2].map((i) => THINGS[i]); // a fixed shuffle, so the things do not come in the button order
  box.innerHTML = `<div class="t-route">
    <svg viewBox="0 0 600 270" class="t-plan" aria-hidden="true">
      <rect x="6" y="6" width="588" height="258" rx="6" class="floor"/><rect x="150" y="110" width="90" height="70" rx="4" class="pool"/>
      <path d="M70 210 C120 160 150 150 190 150 S260 200 300 210 S380 130 410 120 S490 190 520 200" class="path"/>
      ${STOPS.map(([n, x, y], i) => `<g class="stop" data-i="${i}" transform="translate(${x},${y})"><circle r="20"/><text y="40" text-anchor="middle">${n}</text><text class="thing" y="8" text-anchor="middle"></text></g>`).join('')}
    </svg>
    <p class="t-time" aria-live="polite"></p>
    <div class="t-choices"></div></div>`;
  const plan = box.querySelector('.t-plan'), out = box.querySelector('.t-time'), choices = box.querySelector('.t-choices');
  const stopEl = (i) => plan.querySelector(`.stop[data-i="${i}"]`);
  let i = 0, phase = 'leave', right = 0, timers = [];
  const later = (f, ms) => timers.push(setTimeout(f, reduceMotion ? 30 : ms));
  function prompt() {
    plan.querySelectorAll('.stop').forEach((s) => s.classList.toggle('here', +s.dataset.i === i));
    if (phase === 'leave') { out.innerHTML = `Leave <b>${order[i][0]}</b> ${order[i][1]} at ${STOPS[i][0]}.`; choices.innerHTML = '<button type="button" class="mv dig">Leave it here</button>'; choices.querySelector('button').onclick = leave; choices.querySelector('button').focus({ preventScroll: true }); }
    else { out.innerHTML = `Back at <b>${STOPS[i][0]}</b>. What did you leave here?`; choices.innerHTML = THINGS.map(([n, e], k) => `<button type="button" class="mv" data-k="${k}" aria-keyshortcuts="${k + 1}">${k + 1}. ${e} ${n}</button>`).join(''); choices.querySelectorAll('button').forEach((b) => (b.onclick = () => name(+b.dataset.k))); choices.querySelector('button').focus({ preventScroll: true }); }
  }
  function leave() {
    stopEl(i).querySelector('.thing').textContent = order[i][1]; i++;
    if (i < STOPS.length) { prompt(); return; }
    // the things fade, and you walk the route again
    phase = 'gap'; choices.textContent = ''; out.textContent = 'Now the things are gone. Walk the route again in your mind.';
    later(() => { plan.querySelectorAll('.thing').forEach((t) => (t.textContent = '')); }, 1600);
    later(() => { phase = 'name'; i = 0; prompt(); }, 3200);
  }
  function name(k) {
    if (phase !== 'name') return;
    const ok = THINGS[k][0] === order[i][0]; if (ok) right++;
    const t = stopEl(i); t.classList.add(ok ? 'ok' : 'miss'); t.querySelector('.thing').textContent = order[i][1]; i++;
    if (i < STOPS.length) { prompt(); return; }
    phase = 'done'; choices.textContent = ''; out.textContent = `${right} of ${STOPS.length}.`;
    later(() => done({ note: `You named ${right} of ${STOPS.length} things at their places after one look, by walking the route in your mind.` }), 1400);
  }
  plan.addEventListener('click', (e) => { const s = e.target.closest('.stop'); if (s && phase === 'leave' && +s.dataset.i === i) leave(); });
  const onKey = (e) => { if (phase === 'name' && /^[1-5]$/.test(e.key)) { e.preventDefault(); name(+e.key - 1); } };
  addEventListener('keydown', onKey);
  prompt();
  return () => { timers.forEach(clearTimeout); removeEventListener('keydown', onKey); };
}
