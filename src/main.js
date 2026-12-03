// 앱을 시작하고 테스트 훅 window.__palace를 노출하는 진입 모듈
import { loaderEl } from './env.js';
import * as content from './content.js';
import { DEMO, EMPTY, isDue, isGold, migrateV1, migrateV2, save, state } from './store.js';
import { loadFonts } from './helpers.js';
import { camera, renderer } from './renderer.js';
import { W, doorwayWorld, doorways, paintPalace } from './palace-scene.js';
import { back, busy, climb, enter, enterBurrow, enterPalace, goTunnel, home, jumpIn, mode, nearestUnseen, openFork, setBusy, setView, surface } from './travel.js';
import { closeMap, mapOpen, nodeState, openMap } from './map.js';
import { doorsFrom, seenFrom } from './card.js';
import { keep, openKeep, unkeep } from './keep.js';
import { answer, askCue, confirmTicks, endRecall, nextStop, rate, recall, startRecall, tick } from './recall.js';
import { closePanels, resetTo, toggleHints } from './ui.js';
import { askConsent, readPalaceCode, results, resumeTest, showPalaceCode, startTest, welcomeBack } from './test.js';
import { decode, encode } from './codes.js';
import { readLog } from './log.js';
import { setAnnotate } from './annotate.js';
import { setCardOpen } from './card.js';
import { detectVR } from './xr.js';
import { frame, resize } from './loop.js';
import { initPost, postStats, setLook, setQuality } from './post.js';
import { enableSound, renderControls, soundStats } from './sound.js';
import { ARRIVE, SKIP_INTRO, endHook, skipHook, startHook, threshold } from './hook.js';
import { choose, finishRoom, next as nextStage, room, showMe, startTry } from './room.js';
import { activate, discover, foundAll, spots } from './discover.js';
import { replayTutorial, skipTutorial, tutorialStep } from './coach.js';
import { setView as panoView } from './pano.js';
import { arrive as keepArrive, hallHint, kw, startWalk, tour } from './keepwalk.js';
import { load as journey, reset as resetJourney, touredAnywhere } from './journey.js';

const { JOURNEY, NODES } = content;
const screenOf = (v) => { camera.updateMatrixWorld(); const p = v.clone().project(camera); return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight }; };

/* ------------------------------------------------------------------ start */
(async function start() {
  await loadFonts();
  paintPalace();
  await initPost(); resize(); enterPalace();
  renderer.setAnimationLoop(frame);
  loaderEl.classList.add('gone'); setTimeout(() => loaderEl.remove(), 600);
  detectVR(); resumeTest(); renderControls();
  // the threshold comes first on every visit; the intro plays until it has been seen once
  // a question picked on the shelf reloads straight into its hall
  const switched = (() => { try { const s = sessionStorage.getItem(SKIP_INTRO); sessionStorage.removeItem(SKIP_INTRO); return !!s; } catch (e) { return false; } })();
  if (switched && !state.hookDone) { state.hookDone = true; save(); }
  // a door from another question: fall down this hall's hole into its place
  const arrive = (() => { try { const s = sessionStorage.getItem(ARRIVE); sessionStorage.removeItem(ARRIVE); return s; } catch (e) { return null; } })();
  const begin = () => threshold(() => { if (!state.hookDone) startHook(); else if (JOURNEY) keepArrive(false); else if (arrive && NODES[arrive]) enter(arrive, 'hole'); else welcomeBack(); });
  // climbing back up the well from a scene: no threshold again; the sound starts at the first click or key
  const from = new URLSearchParams(location.search).get('from');
  if (from) { const u = new URL(location.href); u.searchParams.delete('from'); history.replaceState(null, '', u.href); }
  // climbing out of a scene means the hall was already entered this way, even if this question's own save hasn't seen the intro
  if (JOURNEY && from) {
    if (!state.hookDone) { state.hookDone = true; save(); }
    if (!state.settings.muted) { const on = () => { enableSound(); removeEventListener('pointerdown', on); removeEventListener('keydown', on); }; addEventListener('pointerdown', on); addEventListener('keydown', on); }
    keepArrive(true);
  } else if (new URLSearchParams(location.search).has('test') && !state.test) askConsent(begin); else begin();
  addEventListener('hook-end', () => { if (JOURNEY) { if (touredAnywhere()) hallHint(); else tour(); } });
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); }); // back from a scene page: start the hall afresh
  window.__palace = {
    portalAt: (id) => { const P = W && W.portals.find((o) => o.id === id); return P ? screenOf(P.pick.position) : null; },
    doorAt: (i) => screenOf(doorwayWorld(i)), toScreen: (v) => screenOf(new THREE.Vector3(...v)), doorways: () => doorways.map((D) => ({ world: D.world, dark: D.dark, glimpse: D.glimpse })),
    visit: (id) => { if (!NODES[id] || busy) return; closePanels(); if (mode === 'recall') endRecall(); if (id === 'root') { enterPalace(); return; } state.current = id; state.path = ['root', id]; setBusy(true); enterBurrow().then(() => setBusy(false)); },
    room: () => room, choose, showMe, nextStage, finishRoom, startTry, activate, discover, foundAll, skipTutorial, replayTutorial, tutorialStep, panoView, openFork, fork: () => (W && W.fork ? { from: W.from, branches: W.portals.map((P) => P.id) } : null), spots: () => spots.map((s) => ({ id: s.id, kind: s.kind, shown: !s.el.hidden })),
    hints: toggleHints, enter, goTunnel, jumpIn, back, home, surface, nearestUnseen, openMap, closeMap, mapOpen: () => mapOpen, nodeState,
    doorsFrom: (id) => doorsFrom(id).map((t) => t.to), seenFrom: (id) => seenFrom(id).map((t) => t.to), content, card: setCardOpen, portals: () => (W ? W.portals.map((P) => P.id) : []),
    openKeep, keep, unkeep, climb,
    startRecall, askCue, answer, rate, tick, confirmTicks, nextStop, endRecall, recall: () => recall,
    startTest, results, showPalaceCode, readPalaceCode, encode, decode, migrateV1, migrateV2, readLog, welcomeBack, sound: soundStats, enableSound, post: postStats, setLook, setQuality, skipHook, startHook, endHook, due: () => state.kept.filter(isDue).map((k) => k.world), gold: () => state.kept.filter(isGold).map((k) => k.world),
    journey, resetJourney, keepArrive, startWalk, kw: () => kw,
    setAnnotate, resetTo, DEMO, EMPTY, state: () => state, mode: () => mode, idle: () => !busy, setView: (p, l) => setView(new THREE.Vector3(...p), new THREE.Vector3(...l)),
  };
  window.dispatchEvent(new Event('palace-ready'));
})();
