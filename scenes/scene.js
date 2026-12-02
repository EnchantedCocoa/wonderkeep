// 장면 페이지의 끝 카드를 여정에 잇는다: 끝나면 기념품을 챙기고, 갈래는 다음 장면으로, Climb back은 Keep으로. ?doors는 우물 바닥의 문들을 연다.
import { finish, load, loadData } from '../src/journey.js';

const $ = (s) => document.querySelector(s);
let here = '';
const go = (to) => location.assign(to === 'keep' ? `../index.html?from=${here}` : `${to}.html`);

export async function wire(id) {
  here = id; const data = await loadData(), me = data.scenes[id];
  css();
  const end = $('#end');
  // the end card shows: the scene is done and its keepsake waits for the Keep
  const ended = () => { finish(id); decorate(end, id, data); };
  if (end) {
    new MutationObserver(() => { if (!end.hidden) ended(); }).observe(end, { attributes: true, attributeFilter: ['hidden'] });
    if (!end.hidden) ended(); // it may already show if the scene ended before this module loaded
    end.addEventListener('click', (e) => { const b = e.target.closest('.thread[data-to]'); if (b) go(b.dataset.to); });
  }
  const climb = $('#climb'); if (climb) climb.onclick = () => go('keep');
  // the bottom of the well, on a second trip down: the doors from here, or play it again
  if (new URLSearchParams(location.search).has('doors') && load().done[id]) hub(id, me, data);
}

// threads you have finished get a tick; Climb back says how many keepsakes wait
function decorate(end, id, data) {
  const j = load();
  end.querySelectorAll('.thread[data-to]').forEach((b) => {
    let t = b.querySelector('.wk-done'); if (!t) { t = document.createElement('em'); t.className = 'wk-done'; b.append(t); }
    t.textContent = j.done[b.dataset.to] ? '✓ Done. Go again' : '';
  });
  const note = $('#climbNote'), n = j.pending.length;
  if (note) note.textContent = n ? `Climb back up the well to put ${n === 1 ? 'it' : n === 2 ? 'both keepsakes' : `all ${n} keepsakes`} in your Keep.` : 'It is already in your Keep.';
}

function hub(id, me, data) {
  const j = load(), box = document.createElement('div');
  box.className = 'wk-hub'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-labelledby', 'wkHubT');
  const left = data.order.filter((s) => !j.done[s]).length;
  box.innerHTML = `<div class="wk-card"><p class="wk-kick">The bottom of the well</p><h1 id="wkHubT">${me.title}</h1>
    <p>${left ? `You've been here before. Pick a tunnel you haven't tried, or run it again. ${left} of ${data.order.length} still to find.` : 'You have been down every tunnel. Run one again, or climb back and walk your Keep.'}</p>
    <div class="wk-doors"></div><div class="wk-row"><button class="wk-btn" id="wkAgain">Play it again</button><button class="wk-btn sec" id="wkUp">Climb back to the Keep</button></div></div>`;
  const doors = box.querySelector('.wk-doors');
  me.threads.forEach((t) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'wk-door' + (j.done[t.to] ? ' done' : '');
    b.innerHTML = `<b>${t.label}</b><span>${t.tease}</span><em>${j.done[t.to] ? '✓ Done. Go again' : data.scenes[t.to].title}</em>`;
    b.onclick = () => go(t.to); doors.append(b);
    // a tunnel already taken shows the tunnels beyond it too
    if (j.done[t.to]) data.scenes[t.to].threads.forEach((u) => {
      const c = document.createElement('button'); c.type = 'button'; c.className = 'wk-door deep' + (j.done[u.to] ? ' done' : '');
      c.innerHTML = `<b>${u.label}</b><span>${u.tease}</span><em>${j.done[u.to] ? '✓ Done. Go again' : `${data.scenes[u.to].title}, past ${data.scenes[t.to].title}`}</em>`;
      c.onclick = () => go(u.to); doors.append(c);
    });
  });
  document.body.append(box);
  box.querySelector('#wkAgain').onclick = () => box.remove();
  box.querySelector('#wkUp').onclick = () => go('keep');
  setTimeout(() => (doors.querySelector('.wk-door:not(.done)') || box.querySelector('#wkAgain')).focus(), 60);
}

function css() {
  const s = document.createElement('style');
  s.textContent = `.wk-done{display:block;font-style:normal;font-size:12px;color:#8fd6b4;margin-top:4px}
.wk-hub{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:rgba(10,8,22,.82);padding:16px;overflow:auto}
.wk-card{max-width:760px;width:100%;background:#16122b;border:1px solid #3f3866;border-radius:16px;padding:22px;color:#f4efe4;font-family:'Atkinson Hyperlegible',system-ui,sans-serif}
.wk-card h1{font-family:'IM Fell English',serif;font-weight:400;margin:2px 0 8px;font-size:34px}
.wk-kick{margin:0;color:#e8c47a;font-style:italic;font-family:'IM Fell English',serif}
.wk-doors{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:14px 0}
.wk-door{background:#221d3b;border:1px solid #3f3866;border-radius:12px;color:#f4efe4;padding:12px;text-align:left;font:inherit;cursor:pointer}
.wk-door:hover,.wk-door:focus-visible{border-color:#e8c47a;outline:none}
.wk-door b{display:block}.wk-door span{display:block;font-size:13px;opacity:.8;margin:2px 0 6px}.wk-door em{font-style:normal;font-size:12px;color:#e8c47a}
.wk-door.done em{color:#8fd6b4}.wk-door.deep{border-style:dashed}
.wk-row{display:flex;gap:10px;flex-wrap:wrap}
.wk-btn{border:0;background:#e8c47a;color:#1a1530;border-radius:10px;padding:11px 18px;font:inherit;font-weight:700;cursor:pointer}
.wk-btn.sec{background:transparent;border:1px solid rgba(244,239,228,.45);color:#f4efe4;font-weight:400}`;
  document.head.append(s);
}
