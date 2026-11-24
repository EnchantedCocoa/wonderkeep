// lucid 장소의 "해 보기": 꿈속에서 눈을 좌우로 움직여 실험실에 신호를 보내고, 8 빼기 6에 눈으로 답한다 (2D)
const N = 120; // samples on the trace

export const intro = 'You are dreaming, and you know it. Signal the lab with your eyes: left, right, left, right. Use the arrow keys or the buttons.';
export function mount(box, { done, reduceMotion }) {
  box.innerHTML = `<div class="t-signal">
    <svg viewBox="0 0 220 90" class="t-eyes" aria-hidden="true"><path d="M20 45 C50 15 90 15 105 45 C90 75 50 75 20 45 Z M115 45 C130 15 170 15 200 45 C170 75 130 75 115 45 Z" class="lid"/><circle class="iris l" cx="62" cy="45" r="13"/><circle class="iris r" cx="157" cy="45" r="13"/></svg>
    <div class="t-side"><p class="t-time" aria-live="polite">Signal: left, right, left, right.</p><canvas class="t-trace" width="480" height="90" aria-hidden="true"></canvas>
      <div class="t-choices"><button type="button" class="mv" data-d="L" aria-keyshortcuts="ArrowLeft">← Look left</button><button type="button" class="mv" data-d="R" aria-keyshortcuts="ArrowRight">Look right →</button><button type="button" class="mv dig" data-done hidden>That's my answer</button><button type="button" class="t-show">Show me</button></div></div></div>`;
  const irises = box.querySelectorAll('.iris'), out = box.querySelector('.t-time'), cv = box.querySelector('canvas'), g = cv.getContext('2d'), doneBtn = box.querySelector('[data-done]');
  const trace = Array(N).fill(0), marks = []; let gaze = 0, phase = 'signal', seq = [], pairs = 0, last = null, timers = [], shown = false, tick = 0;
  const later = (f, ms) => { const t = setTimeout(f, reduceMotion ? 30 : ms); timers.push(t); return t; };
  // the lab's laptop: the eye trace scrolls, with marks where the lab reads something
  function draw() {
    trace.shift(); trace.push(gaze); marks.forEach((m) => m.at--); while (marks.length && marks[0].at < 0) marks.shift();
    g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = 'rgba(30,40,60,.92)'; g.fillRect(0, 0, cv.width, cv.height);
    g.strokeStyle = '#7fd6ff'; g.lineWidth = 2; g.beginPath(); trace.forEach((v, i) => g.lineTo((i / (N - 1)) * cv.width, 45 - v * 28)); g.stroke();
    g.fillStyle = '#ffc46e'; g.font = '14px sans-serif'; marks.forEach((m) => g.fillText(m.text, (m.at / (N - 1)) * cv.width - 6, 16));
    irises.forEach((c) => c.setAttribute('transform', `translate(${gaze * 22},0)`));
  }
  tick = setInterval(draw, reduceMotion ? 120 : 50);
  function look(d) {
    if (phase === 'done') return;
    gaze = d === 'L' ? -1 : 1; later(() => { gaze = 0; }, 350);
    if (phase === 'signal') {
      seq.push(d); const want = ['L', 'R', 'L', 'R'], okSoFar = seq.every((x, i) => x === want[i]);
      if (!okSoFar) { seq = d === 'L' ? ['L'] : []; out.textContent = 'Start again: left, right, left, right.'; return; }
      out.textContent = `Signal: ${seq.map((x) => (x === 'L' ? 'left' : 'right')).join(', ')}${seq.length < 4 ? '…' : ''}`;
      if (seq.length === 4) { marks.push({ at: N - 1, text: 'signal' }); phase = 'wait'; later(ask, 1200); }
      return;
    }
    if (phase === 'answer') {
      if (d === 'R' && last === 'L') { pairs++; marks.push({ at: N - 1, text: String(pairs) }); }
      last = d; doneBtn.hidden = pairs === 0; out.textContent = `Answer with one left-right for each. So far: ${pairs}.`;
    }
  }
  // the lab answers back with a sum, as the 2021 teams did
  function ask() { phase = 'answer'; out.textContent = 'The lab saw your signal. They ask: eight minus six? Answer with one left-right for each.'; if (shown) [['L', 300], ['R', 700], ['L', 1100], ['R', 1500]].forEach(([d, ms]) => later(() => look(d), ms)), later(answer, 2400); }
  function answer() {
    if (phase !== 'answer' || !pairs) return;
    phase = 'done'; doneBtn.hidden = true; marks.push({ at: N - 1, text: `answer ${pairs}` });
    out.textContent = pairs === 2 ? 'The lab reads two. Right.' : `The lab reads ${pairs}.`;
    const how = `${pairs} left-right ${pairs === 1 ? 'swing' : 'swings'}`;
    later(() => done({ shown, note: `You signalled left, right, left, right, then answered with ${how}${pairs === 2 ? ', which is right' : ''}. In the 2021 study, a lucid dreamer asked eight minus six answered two the same way, from inside REM sleep.` }), 1600);
  }
  box.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => look(b.dataset.d)));
  doneBtn.addEventListener('click', answer);
  box.querySelector('.t-show').addEventListener('click', () => { if (shown || phase !== 'signal') return; shown = true; seq = []; ['L', 'R', 'L', 'R'].forEach((d, i) => later(() => look(d), 400 * (i + 1))); });
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); look(e.key === 'ArrowLeft' ? 'L' : 'R'); } else if (e.key === 'Enter' && phase === 'answer' && e.target === doneBtn) answer(); });
  setTimeout(() => box.querySelector('[data-d="L"]').focus({ preventScroll: true }), 50);
  return () => { timers.forEach(clearTimeout); clearInterval(tick); };
}
