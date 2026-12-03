// 질문별 실험 장면과 Keep이 함께 쓰는 여정 저장(localStorage 'wonderkeep:journey[:질문]')과 content/journey.json, content/journeys/<질문>.json 읽기. 다른 모듈을 import하지 않는다.
// the questions played as experiment scenes and the Keep; the dream question keeps its first key and file
export const JOURNEY_QS = ['dream', 'forget', 'sky', 'dinosaurs', 'pyramids', 'writing'];
let QJ = 'dream', data = null;
export const journeyQ = () => QJ;
export function setJourneyQ(q) { if (JOURNEY_QS.includes(q) && q !== QJ) { QJ = q; data = null; } }
const keyOf = (q) => (q === 'dream' ? 'wonderkeep:journey' : `wonderkeep:journey:${q}`);
export const now = () => Date.now() + (window.__wkClockOffset || 0);
export const dayOf = (t) => new Date(t).toDateString();

export function fresh() { return { v: 1, done: {}, pending: [], placed: [], practiced: false, walks: [], why: false }; }
export function load(q = QJ) {
  try {
    const s = JSON.parse(localStorage.getItem(keyOf(q)));
    if (s && s.v === 1 && s.done && Array.isArray(s.pending) && Array.isArray(s.placed) && Array.isArray(s.walks)) return s;
  } catch (e) { /* storage unavailable or bad JSON: start fresh */ }
  return fresh();
}
export function save(j) { try { localStorage.setItem(keyOf(QJ), JSON.stringify(j)); } catch (e) { /* keep going in memory */ } }
export function reset() { const j = fresh(); save(j); return j; }
// the method of loci practice and the first-visit guide are taught once, whichever question you start with
export const practicedAnywhere = () => JOURNEY_QS.some((q) => load(q).practiced);
export const touredAnywhere = () => JOURNEY_QS.some((q) => load(q).toured);

// content/journey.json (dream) or content/journeys/<q>.json, fetched once (from a scene page or from the game)
export async function loadData() {
  if (data) return data;
  const f = QJ === 'dream' ? 'journey.json' : `journeys/${QJ}.json`;
  const res = await fetch(new URL(`../content/${f}`, import.meta.url));
  if (!res.ok) throw new Error(`content/${f}: HTTP ${res.status}`);
  const d = await res.json();
  // the method of loci practice lives with the dream question; whichever question you start with borrows it
  if (!d.practice) { const r = await fetch(new URL('../content/journey.json', import.meta.url)); if (r.ok) d.practice = (await r.json()).practice; }
  return (data = d);
}

// a scene finished: it counts as done, and its keepsake waits to be placed in the Keep (once)
export function finish(id) {
  const j = load();
  if (!j.done[id]) j.done[id] = new Date(now()).toISOString();
  if (!j.placed.some((p) => p.scene === id) && !j.pending.includes(id)) j.pending.push(id);
  save(j); return j;
}
export const isPlaced = (j, id) => j.placed.some((p) => p.scene === id);
