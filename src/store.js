// palace 진행 상태(v2), v1 이전, localStorage 저장, 금빛·복습 판정을 관리하는 모듈
import { WORLD } from './content.js';

// The Keep has one wing per door word, four spots each, along one lantern route.
export const WINGS = [
  { word: 'Why', name: 'the study', spots: ['the lectern', 'the globe stand', 'the stack of books', 'the candle table'] },
  { word: 'we', name: 'the moonlit gallery', spots: ['the plinth', 'the mirror', 'the glass case', 'the bench'] },
  { word: 'dream', name: 'the garden court', spots: ['the birdbath', 'the urn', 'the sundial', 'the fountain'] },
];
export const PER_WING = 4, SPOT_COUNT = WINGS.length * PER_WING;
export const wingIndex = (word) => WINGS.findIndex((w) => w.word === word);
export const spotIndex = (wing, spot) => wingIndex(wing) * PER_WING + spot;
export const spotName = (i) => `${WINGS[Math.floor(i / PER_WING)].spots[i % PER_WING]} in ${WINGS[Math.floor(i / PER_WING)].name}`;
export const VERBS = ['causes', 'explains', 'happens during', 'is an example of', 'argues against'];
export const POSES = { on: 'On it', in: 'Inside it', hanging: 'Hanging from it' };
export const CUE_MAX = 12;

const KEY = 'wonderkeep:v2', V1 = 'rabbit-hole-palace:v1';
// tests move the clock with window.__wkClockOffset (milliseconds)
export const now = () => Date.now() + (window.__wkClockOffset || 0);
export const iso = () => new Date(now()).toISOString();
export const dayOf = (t) => new Date(t).toDateString();
export const clone = (o) => JSON.parse(JSON.stringify(o));
export const words = (s) => (s || '').trim().split(/\s+/).filter(Boolean);

export const propOf = (world, propId) => WORLD[world].props.find((p) => p.id === propId) || WORLD[world].props[0];
export const imgOf = (it) => propOf(it.world, it.prop).img;

export function fresh() {
  return { v: 2, createdAt: iso(), question: 'dream', trail: ['root'], path: ['root'], current: 'root', satchel: [], placed: [], tourDone: false, pulled: [], settings: { muted: false, volume: 0.8, captions: false }, test: null };
}
export const EMPTY = 'empty', DEMO = 'demo';
export function demo() {
  const at = iso(), it = (world, prop, cue, wing, spot, pose, links) => ({ world, prop, cue, wing, spot, pose, links, keptAt: at, walks: [] });
  return { ...fresh(), trail: ['root', 'rem', 'paralysis', 'nightmare', 'surreal'], path: ['root', 'rem', 'paralysis', 'nightmare', 'surreal'], current: 'surreal', tourDone: true,
    placed: [
      it('rem', 'watching-eye', 'eyes darting under closed lids', 'we', 0, 'on', []),
      it('paralysis', 'stone', 'a stone sitting on my chest', 'we', 2, 'in', [{ to: 'rem', verb: 'happens during' }]),
      it('nightmare', 'horse-head', 'a horse peeking through the curtain', 'dream', 1, 'hanging', [{ to: 'paralysis', verb: 'is an example of' }]),
    ],
    satchel: [{ world: 'surreal', prop: 'melting-clock', cue: 'clocks melting like cheese', keptAt: at }] };
}

function valid(s) {
  const w = (id) => !!WORLD[id], ok = (it) => it && w(it.world) && typeof it.cue === 'string';
  return !!s && s.v === 2 && Array.isArray(s.trail) && s.trail.every((id) => id === 'root' || w(id)) && (s.current === 'root' || w(s.current)) &&
    Array.isArray(s.satchel) && s.satchel.every(ok) && Array.isArray(s.placed) &&
    s.placed.every((p) => ok(p) && wingIndex(p.wing) >= 0 && p.spot >= 0 && p.spot < PER_WING && !!POSES[p.pose] && Array.isArray(p.links) && Array.isArray(p.walks));
}
// v1 -> v2, as docs/formats.md says. The v1 key is never touched.
export function migrate(v1) {
  const s = fresh(), at = iso(); let dropped = 0;
  const known = (x) => { if (x && WORLD[x.id]) return true; if (x) dropped++; return false; };
  const prop = (x) => (WORLD[x.id].props.find((p) => p.img === x.img) || WORLD[x.id].props[0]).id;
  s.trail = (v1.trail || ['root']).filter((id) => id === 'root' || WORLD[id]); if (!s.trail.length) s.trail = ['root'];
  s.current = WORLD[v1.current] ? v1.current : 'root';
  s.satchel = (v1.satchel || []).filter(known).map((x) => ({ world: x.id, prop: prop(x), cue: x.cue || '', keptAt: at }));
  for (const x of (v1.placed || []).filter(known)) {
    const wing = WORLD[x.id].word, spot = [0, 1, 2, 3].find((k) => !s.placed.some((p) => p.wing === wing && p.spot === k));
    if (spot == null) { s.satchel.push({ world: x.id, prop: prop(x), cue: x.cue || '', keptAt: at }); continue; }
    s.placed.push({ world: x.id, prop: prop(x), cue: x.cue || '', wing, spot, pose: 'on', links: [], keptAt: at, walks: [] });
  }
  if (dropped) console.warn(`v1 migration dropped ${dropped} item(s) whose world no longer exists`);
  return s;
}
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      let s = null; try { s = JSON.parse(raw); } catch (e) { /* bad JSON */ }
      if (valid(s)) return s;
      localStorage.setItem(KEY + ':bad', raw); return fresh();
    }
    const v1 = localStorage.getItem(V1);
    if (v1) { const s = migrate(JSON.parse(v1)); localStorage.setItem(KEY, JSON.stringify(s)); return s; }
  } catch (e) { /* storage unavailable or v1 unreadable: start fresh */ }
  return fresh();
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable: keep going in memory */ } }

export let state = withPath(load());
// path: the thread from the question down to the current world, for Back and the breadcrumb
export function withPath(s) { if (!Array.isArray(s.path) || s.path[s.path.length - 1] !== s.current) s.path = s.current === 'root' ? ['root'] : ['root', s.current]; return s; }
export let holdingId = state.satchel.length ? state.satchel[0].world : null;
export const isKept = (id) => state.satchel.some((s) => s.world === id) || state.placed.some((p) => p.world === id);
export const placedAt = (i) => state.placed.find((p) => spotIndex(p.wing, p.spot) === i) || null;
export const placedWorld = (id) => state.placed.find((p) => p.world === id) || null;
export const isValid = valid;

// gold: recalled correctly on two later days; due: not gold, kept before today and not walked today
export function isGold(p) { const kept = dayOf(p.keptAt); return new Set(p.walks.filter((w) => w.correct && dayOf(w.at) !== kept).map((w) => dayOf(w.at))).size >= 2; }
export function isDue(p) { const today = dayOf(now()); return !isGold(p) && dayOf(p.keptAt) !== today && !p.walks.some((w) => dayOf(w.at) === today); }

// 다른 모듈에서 값을 바꿀 때 쓰는 setter
export function setState(v) { return (state = withPath(v)); }
export function setHoldingId(v) { return (holdingId = v); }
