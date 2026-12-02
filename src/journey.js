// 여섯 장면과 Keep이 함께 쓰는 여정 저장(localStorage 'wonderkeep:journey')과 content/journey.json 읽기. 다른 모듈을 import하지 않는다.
const KEY = 'wonderkeep:journey';
export const now = () => Date.now() + (window.__wkClockOffset || 0);
export const dayOf = (t) => new Date(t).toDateString();

export function fresh() { return { v: 1, done: {}, pending: [], placed: [], practiced: false, walks: [], why: false }; }
export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.v === 1 && s.done && Array.isArray(s.pending) && Array.isArray(s.placed) && Array.isArray(s.walks)) return s;
  } catch (e) { /* storage unavailable or bad JSON: start fresh */ }
  return fresh();
}
export function save(j) { try { localStorage.setItem(KEY, JSON.stringify(j)); } catch (e) { /* keep going in memory */ } }
export function reset() { const j = fresh(); save(j); return j; }

let data = null;
// content/journey.json, fetched once (from a scene page or from the game)
export async function loadData() {
  if (data) return data;
  const res = await fetch(new URL('../content/journey.json', import.meta.url));
  if (!res.ok) throw new Error(`content/journey.json: HTTP ${res.status}`);
  return (data = await res.json());
}

// a scene finished: it counts as done, and its keepsake waits to be placed in the Keep (once)
export function finish(id) {
  const j = load();
  if (!j.done[id]) j.done[id] = new Date(now()).toISOString();
  if (!j.placed.some((p) => p.scene === id) && !j.pending.includes(id)) j.pending.push(id);
  save(j); return j;
}
export const isPlaced = (j, id) => j.placed.some((p) => p.scene === id);
