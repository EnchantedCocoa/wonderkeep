// 장면 페이지의 끝 카드를 여정에 잇는다: 끝나면 기념품을 챙기고, 갈래는 다음 장면으로, Climb back은 Keep으로. ?doors는 우물 바닥의 문들을 연다.
import { JOURNEY_QS, finish, load, loadData, setJourneyQ } from '../src/journey.js';

const $ = (s) => document.querySelector(s);
let here = '', HQ = 'dream';
const go = (to) => location.assign(to === 'keep' ? `../index.html?q=${HQ}&from=${here}` : `${to}.html`);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// id: this scene; q: the question it belongs to (each question has its own journey, Keep spots and save)
export async function wire(id, q = 'dream') {
  here = id; HQ = q; setJourneyQ(q); const data = await loadData(), me = data.scenes[id];
  css(); facts(me);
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
  waysOut(id, me, data);
}

// Ways out, there from the very start: a button in the scene's top row (and on its opening card) that opens
// every tunnel from here, the other tunnels, and the climb back to the Keep. The scene keeps running underneath.
function waysOut(id, me, data) {
  const row = document.querySelector('.hud') || ($('#goal') && $('#goal').parentElement);
  const open = () => openWays(id, me, data);
  if (row) { const b = document.createElement('button'); b.type = 'button'; b.className = 'wk-ways panel'; b.id = 'wkWays'; b.innerHTML = '<span aria-hidden="true">⇡</span> Ways out'; b.onclick = open; row.append(b); }
  const start = $('#start');
  if (start) { const b = document.createElement('button'); b.type = 'button'; b.className = 'wk-ways-quiet'; b.textContent = 'Not now: other tunnels or the Keep'; b.onclick = open; start.after(b); }
}
let waysBox = null, waysBack = null;
// the end card's facts and keepsake, from the content file, so every claim on screen has its source there
function facts(me) {
  const ul = $('#facts[data-auto]');
  if (ul && me.facts) ul.innerHTML = me.facts.filter((f) => f.checked).map((f) => `<li>${esc(f.text)} <a href="${esc(f.source.url)}" target="_blank" rel="noopener">${esc(f.source.label)}</a></li>`).join('');
  const k = $('#keepLine'), ks = me.keepsake;
  if (k && ks) k.innerHTML = `<b>You keep ${esc(ks.object)}.</b><br><span class="small">In the Keep it goes on ${esc(ks.spot)}: ${esc(ks.meaning.charAt(0).toLowerCase() + ks.meaning.slice(1))}</span>`;
}
let bank = null; // the question shelf, for Ways out
const questions = async () => bank || (bank = fetch('../content/questions.json').then((r) => r.json()).then((b) => b.questions).catch(() => []));
function closeWays() { if (!waysBox) return; waysBox.remove(); waysBox = null; if (waysBack && waysBack.isConnected) waysBack.focus(); }
addEventListener('keydown', (e) => { if (!waysBox) return; e.stopPropagation(); if (e.key === 'Escape') closeWays(); }, true); // the scene's own keys wait while this is open
function openWays(id, me, data) {
  if (waysBox) return; waysBack = document.activeElement;
  const j = load(), here = new Set(me.threads.map((t) => t.to));
  const door = (to, line, sub) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'wk-door' + (j.done[to] ? ' done' : ''); b.innerHTML = `<b>${data.scenes[to].title}</b><span>${line}</span><em>${j.done[to] ? '✓ Done. Go again' : sub}</em>`; b.onclick = () => go(to); return b; };
  waysBox = document.createElement('div'); waysBox.className = 'wk-hub'; waysBox.setAttribute('role', 'dialog'); waysBox.setAttribute('aria-modal', 'true'); waysBox.setAttribute('aria-labelledby', 'wkWaysT');
  waysBox.innerHTML = `<div class="wk-card"><p class="wk-kick">Ways out</p><h1 id="wkWaysT">${me.title}</h1>
    <p>${j.done[id] ? 'Its keepsake is already yours.' : 'You can come back any time. Finish it to bring its keepsake up to the Keep.'}</p>
    <h2 class="wk-h">Tunnels from here</h2><div class="wk-doors" id="wkHere"></div>
    <h2 class="wk-h">Other tunnels</h2><div class="wk-doors" id="wkOther"></div>
    <h2 class="wk-h">Other questions</h2><div class="wk-doors" id="wkQs"></div>
    <div class="wk-row"><button class="wk-btn" id="wkKeep">Climb back to the Keep</button><button class="wk-btn sec" id="wkStay">Keep playing</button></div></div>`;
  me.threads.forEach((t) => waysBox.querySelector('#wkHere').append(door(t.to, `${t.label}: ${t.tease}`, 'Not tried yet')));
  const tease = {}; Object.values(data.scenes).forEach((sc) => sc.threads.forEach((t) => { if (!tease[t.to]) tease[t.to] = `${t.label}: ${t.tease}`; }));
  data.order.filter((s) => s !== id && !here.has(s)).forEach((s) => waysBox.querySelector('#wkOther').append(door(s, tease[s] || 'Where every trip down the well begins.', 'Not tried yet')));
  questions().then((qs) => { const box = waysBox && waysBox.querySelector('#wkQs'); if (!box) return;
    JOURNEY_QS.filter((x) => x !== HQ).forEach((x) => { const qq = qs.find((y) => y.id === x); if (!qq) return; const n = Object.keys(load(x).done).length;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'wk-door'; b.innerHTML = `<b>${esc(qq.text)}</b><em>${n ? `${n} experiment${n > 1 ? 's' : ''} done` : 'Its own well and Keep'}</em>`;
      b.onclick = () => { try { localStorage.setItem('wonderkeep:question', x); sessionStorage.setItem('wonderkeep:skipIntro', '1'); } catch (e) { /* ?q= still works */ } location.assign(`../index.html?q=${x}`); }; box.append(b); }); });
  waysBox.querySelector('#wkKeep').onclick = () => go('keep');
  waysBox.querySelector('#wkStay').onclick = closeWays;
  waysBox.addEventListener('click', (e) => { if (e.target === waysBox) closeWays(); });
  document.body.append(waysBox);
  setTimeout(() => waysBox && waysBox.querySelector('#wkKeep').focus(), 30);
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
.wk-btn.sec{background:transparent;border:1px solid rgba(244,239,228,.45);color:#f4efe4;font-weight:400}
.wk-h{font:700 13px/1.2 'Atkinson Hyperlegible',system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#cfc6e8;margin:14px 0 0}
.wk-ways{pointer-events:auto;cursor:pointer;font:inherit;font-size:14px;color:#f4efe4;padding:8px 14px;white-space:nowrap;border-radius:999px}
.wk-ways:hover,.wk-ways:focus-visible,.wk-ways-quiet:hover,.wk-ways-quiet:focus-visible{outline:2px solid #e8c47a;outline-offset:2px}
.wk-ways-quiet{display:block;margin:10px 0 0;background:none;border:0;padding:4px 0;color:#cfc6e8;font:inherit;font-size:14px;text-decoration:underline;cursor:pointer}`;
  document.head.append(s);
}
