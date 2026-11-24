// Saved progress (v3), migration from v2 and v1, localStorage, and the due and gold rules.
import { IS_DREAM, QID, WORLD } from './content.js';

export const SENT_MAX = 25; // a kept idea is one sentence of at most this many words

// the dream question keeps the old key, so earlier saves still open; each other question has its own
export const keyFor = (qid) => (qid === 'dream' ? 'wonderkeep:v3' : `wonderkeep:v3:${qid}`);
const KEY = keyFor(QID), V2 = 'wonderkeep:v2', V1 = 'rabbit-hole-palace:v1';
// tests move the clock with window.__wkClockOffset (milliseconds)
export const now = () => Date.now() + (window.__wkClockOffset || 0);
export const iso = () => new Date(now()).toISOString();
export const dayOf = (t) => new Date(t).toDateString();
export const clone = (o) => JSON.parse(JSON.stringify(o));
export const words = (s) => (s || '').trim().split(/\s+/).filter(Boolean);
// the points a recall walk asks about: a hero room's key points, or a glimpse's one-line summary
export const pointsOf = (id) => (WORLD[id].keyPoints && WORLD[id].keyPoints.length ? WORLD[id].keyPoints.map((k) => k.text) : [WORLD[id].summary]);

export function fresh() {
  return { v: 3, createdAt: iso(), question: QID, trail: ['root'], path: ['root'], current: 'root', seen: [], kept: [], dug: {}, coach: 0, hookDone: false, pulled: [], settings: { muted: false, volume: 0.8, captions: false }, test: null };
}
export const EMPTY = 'empty', DEMO = 'demo';
export function demo() {
  const at = iso(), it = (world, sentence) => ({ world, sentence, keptAt: at, walks: [] });
  if (!IS_DREAM) { // the first three places, each kept with its own first key point
    const ids = Object.keys(WORLD).slice(0, 3);
    return { ...fresh(), hookDone: true, trail: ['root', ...ids], seen: ids, kept: ids.map((id) => it(id, words(WORLD[id].summary).slice(0, SENT_MAX).join(' '))) };
  }
  return { ...fresh(), hookDone: true, trail: ['root', 'rem', 'replay', 'loci'], seen: ['rem', 'replay', 'loci'],
    kept: [
      it('rem', 'my eyes race under closed lids while my body is switched off'),
      it('replay', 'a sleeping rat runs the maze again in its head, faster'),
      it('loci', 'leave things along a route through a place you know'),
    ] };
}

function valid(s) {
  const w = (id) => !!WORLD[id], walkOk = (x) => x && Array.isArray(x.points) && x.points.every((b) => typeof b === 'boolean');
  return !!s && s.v === 3 && Array.isArray(s.trail) && s.trail.every((id) => id === 'root' || w(id)) && (s.current === 'root' || w(s.current)) &&
    Array.isArray(s.seen) && Array.isArray(s.kept) && s.kept.every((k) => k && w(k.world) && typeof k.sentence === 'string' && Array.isArray(k.walks) && k.walks.every(walkOk));
}

// v1 -> v2, as it always did. The v1 key is never touched.
export function migrateV1(v1) {
  const s = { ...fresh(), v: 2, satchel: [], placed: [], tourDone: false }, at = iso(); let dropped = 0;
  delete s.seen; delete s.kept;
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
// v2 -> v3: placed and satchel become one kept list in the order they were kept; wings, spots, poses and links are dropped
export function migrateV2(s) {
  const out = fresh(), at = out.createdAt;
  const items = [...(s.placed || []), ...(s.satchel || [])].filter((x) => x && WORLD[x.world]);
  items.sort((a, b) => (Date.parse(a.keptAt) || 0) - (Date.parse(b.keptAt) || 0));
  out.kept = items.map((x) => ({
    world: x.world, sentence: x.cue || '', keptAt: x.keptAt || at,
    walks: (x.walks || []).map((w) => ({ at: w.at, cueLevel: w.cueLevel, confidence: w.confidence, points: pointsOf(x.world).map(() => !!w.correct) })),
  }));
  out.trail = (s.trail || ['root']).filter((id) => id === 'root' || WORLD[id]); if (!out.trail.length) out.trail = ['root'];
  out.seen = [...new Set(out.trail.filter((id) => id !== 'root'))];
  out.current = WORLD[s.current] ? s.current : 'root';
  if (Array.isArray(s.path)) out.path = s.path;
  out.hookDone = !!s.hookDone; out.pulled = s.pulled || [];
  if (s.settings) out.settings = s.settings;
  out.test = s.test || null;
  return withPath(out);
}
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      let s = null; try { s = JSON.parse(raw); } catch (e) { /* bad JSON */ }
      if (valid(s)) return s;
      localStorage.setItem(KEY + ':bad', raw); return fresh();
    }
    // older saves are migrated and copied; their keys are never deleted
    if (!IS_DREAM) return fresh(); // v2 and v1 saves were all the dream question
    const v2 = localStorage.getItem(V2), v1 = localStorage.getItem(V1);
    const s = v2 ? migrateV2(JSON.parse(v2)) : v1 ? migrateV2(migrateV1(JSON.parse(v1))) : null;
    if (s) { localStorage.setItem(KEY, JSON.stringify(s)); return s; }
  } catch (e) { /* storage unavailable or an old save unreadable: start fresh */ }
  return fresh();
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable: keep going in memory */ } }

// path: the thread from the question down to the current world, for Back and the breadcrumb
export function withPath(s) { if (!Array.isArray(s.path) || s.path[s.path.length - 1] !== s.current) s.path = s.current === 'root' ? ['root'] : ['root', s.current]; return s; }
export let state = withPath(load());
// a place counts as seen once you reach its read stage
export const isSeen = (id) => state.seen.includes(id);
export function markSeen(id) { if (id !== 'root' && WORLD[id] && !isSeen(id)) { state.seen.push(id); save(); } }
export const isKept = (id) => state.kept.some((k) => k.world === id);
export const keptOf = (id) => state.kept.find((k) => k.world === id) || null;
export const isValid = valid;

// gold: every key point recalled on two days after the day it was kept; due: not gold, kept before today and not walked today
const allPoints = (w) => w.points.length > 0 && w.points.every(Boolean);
export function isGold(k) { const kept = dayOf(k.keptAt); return new Set(k.walks.filter((w) => allPoints(w) && dayOf(w.at) !== kept).map((w) => dayOf(w.at))).size >= 2; }
export function isDue(k) { const today = dayOf(now()); return !isGold(k) && dayOf(k.keptAt) !== today && !k.walks.some((w) => dayOf(w.at) === today); }

export function setState(v) { return (state = withPath(v)); }
