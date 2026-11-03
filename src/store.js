// palace 진행 상태와 localStorage 저장을 관리하는 모듈
import { NODES } from './content.js';

export const LOCI_COUNT = 6;
export const DEMO = {
  v: 1,
  trail: ['root', 'rem', 'paralysis', 'nightmare', 'surreal'],
  current: 'surreal',
  placed: [
    { id: 'rem', img: '👁️', cue: 'eyes darting under closed lids' },
    { id: 'paralysis', img: '🪨', cue: 'a stone sitting on my chest' },
    { id: 'nightmare', img: '🐴', cue: 'a horse peeking through the curtain' },
    null, null, null,
  ],
  satchel: [{ id: 'surreal', img: '🕰️', cue: 'clocks melting like cheese' }],
};
export const EMPTY = { v: 1, trail: ['root'], current: 'root', placed: [null, null, null, null, null, null], satchel: [] };
const KEY = 'rabbit-hole-palace:v1';
export const clone = (o) => JSON.parse(JSON.stringify(o));

function validState(s) {
  return s && s.v === 1 && Array.isArray(s.trail) && s.trail.length && Array.isArray(s.placed) && s.placed.length === LOCI_COUNT &&
    Array.isArray(s.satchel) && NODES[s.current] && s.trail.every((id) => NODES[id]) &&
    s.placed.every((p) => p === null || (p && NODES[p.id])) && s.satchel.every((p) => p && NODES[p.id]);
}
function load() {
  try { const raw = localStorage.getItem(KEY); if (!raw) return null; const s = JSON.parse(raw); return validState(s) ? s : null; } catch (e) { return null; }
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable: keep going in memory */ } }

export let state = withPath(load() || clone(DEMO));
// path: the thread from the question down to the current world, for Back and the breadcrumb
export function withPath(s) { if (!Array.isArray(s.path) || s.path[s.path.length - 1] !== s.current) s.path = s.current === 'root' ? ['root'] : ['root', s.current]; return s; }
export let holdingId = state.satchel.length ? state.satchel[0].id : null;
export const isKept = (id) => state.satchel.some((s) => s.id === id) || state.placed.some((p) => p && p.id === id);

// 다른 모듈에서 값을 바꿀 때 쓰는 setter
export function setState(v) { return (state = withPath(v)); }
export function setHoldingId(v) { return (holdingId = v); }
