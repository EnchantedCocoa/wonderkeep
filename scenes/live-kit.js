// 다섯 질문의 실험 장면들이 함께 쓰는 작은 도구: $, 토끼 말풍선, 목표 줄, 시작 버튼, 끝 카드, 우물에서 떨어져 도착하는 빛
/* landing from the well: open from the same light the fall ended on (not with reduced motion, which skips the fall) */
try { if (sessionStorage.getItem('wk-fell')) { sessionStorage.removeItem('wk-fell'); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.classList.add('fell'); } } catch (e) {}
window.K = (() => {
  const $ = (s) => document.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let bubT;
  const say = (t, ms = 6500) => { const b = $('#bubble'); if (!b) return; b.textContent = t; b.classList.add('on'); clearTimeout(bubT); bubT = setTimeout(() => b.classList.remove('on'), ms); };
  const goal = (html) => { $('#goal').innerHTML = html; };
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? Math.min(ms, 150) : ms));
  // a choice of answers: [{ text, right, why }] in a box; resolves when the right one is picked
  function ask(box, q, opts) {
    return new Promise((res) => {
      box.innerHTML = `<p class="q">${q}</p><div class="opts"></div><p class="small fb" aria-live="polite"></p>`;
      const O = box.querySelector('.opts'), fb = box.querySelector('.fb'); let misses = 0;
      opts.slice().sort(() => Math.random() - 0.5).forEach((o) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = o.text;
        b.onclick = () => { if (o.right) { b.classList.add('right'); O.querySelectorAll('button').forEach((x) => { x.disabled = true; }); fb.textContent = o.why || 'Yes.'; setTimeout(() => res(misses), reduce ? 300 : 1400); } else { misses++; b.classList.add('wrong'); b.disabled = true; fb.textContent = o.why || 'Not quite. Try another.'; } };
        O.append(b);
      });
      setTimeout(() => { const f = O.querySelector('button'); if (f) f.focus(); }, 60);
    });
  }
  // the end card: a line about how it went, then the card (facts and keepsake are filled in from the content file)
  function end(line) { $('#endLine').textContent = line; $('#end').hidden = false; setTimeout(() => ($('#end .thread') || $('#climb')).focus(), 60); }
  function start(fn) { $('#start').onclick = () => { $('#intro').hidden = true; fn(); }; $('#restart').onclick = () => location.reload(); }
  return { $, reduce, say, goal, wait, ask, end, start };
})();
