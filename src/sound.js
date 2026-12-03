// Tone.js로 월드마다 다른 앰비언스와 모티프를 실시간 합성하는 사운드 엔진 (Enter 클릭 전에는 아무 소리도 내지 않는다)
import { $ } from './env.js';
import { NODES, SOUND } from './content.js';
import { save, state } from './store.js';
import { track } from './log.js';

const TONE_URL = 'https://cdn.jsdelivr.net/npm/tone@15.1.22/build/Tone.js';
// melody voices; the motif plays on the same synth, so the whole mix stays at 7 voices and one reverb
const VOICES = {
  bell: { oscillator: { type: 'sine' }, envelope: { attack: 0.005, decay: 1.4, sustain: 0, release: 1.4 } },
  blip: { oscillator: { type: 'sine' }, envelope: { attack: 0.004, decay: 0.22, sustain: 0, release: 0.2 } },
  piano: { oscillator: { type: 'triangle' }, envelope: { attack: 0.01, decay: 1.1, sustain: 0.05, release: 0.9 } },
  pluck: { oscillator: { type: 'square' }, envelope: { attack: 0.002, decay: 0.35, sustain: 0, release: 0.3 } },
  melt: { oscillator: { type: 'triangle' }, envelope: { attack: 0.08, decay: 0.9, sustain: 0.2, release: 1.2 } },
  lyre: { oscillator: { type: 'triangle' }, envelope: { attack: 0.003, decay: 0.8, sustain: 0, release: 0.8 } },
  horn: { oscillator: { type: 'sawtooth' }, envelope: { attack: 0.18, decay: 0.4, sustain: 0.4, release: 0.8 } },
  reed: { oscillator: { type: 'square' }, envelope: { attack: 0.12, decay: 0.3, sustain: 0.5, release: 0.6 } },
  pad: { oscillator: { type: 'sine' }, envelope: { attack: 0.6, decay: 1.5, sustain: 0.3, release: 2 } },
};
const LEVEL = { hook: 0, root: -4, palace: -4, recall: -9 }; // full, medium, low; worlds sit at -4
const DUCK_DB = -10;
// the background music: "Sirens in Darkness" by cynicmusic (CC0), looped under every place; see assets/CREDITS.md
const MUSIC_URL = new URL('../assets/music/sirens.mp3', import.meta.url).href;
const MUSIC_DB = { hook: -10, recall: -14 }; // everywhere else -8
export const MAX_VOICES = 8;

let T = null, ready = false, loading = null, failed = false;
let music, player, master, verb, amb, mel, melFilter, noise, nAmp, nFilter, nSweep, nBreath, drone, droneVol, poly, tick, crackle;
let scene = 'palace', pal = SOUND.palace, cardOpen = false, timers = [], lastMotif = 0;
const settings = () => (state.settings ||= { muted: false, volume: 0.8, captions: false });
const ducked = () => cardOpen && !!NODES[scene] && scene !== 'root';

function loadTone() {
  if (window.Tone) return Promise.resolve(window.Tone);
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = TONE_URL; s.onload = () => (window.Tone ? res(window.Tone) : rej(new Error('Tone.js did not define Tone'))); s.onerror = () => rej(new Error('Tone.js did not load')); document.head.append(s); });
}
// called only from the Enter click (or the sound button), as browsers require
export function enableSound() {
  if (ready || failed) return Promise.resolve(ready);
  return (loading ||= (async () => {
    try { T = await loadTone(); await T.start(); build(); ready = true; applyLevels(); setScene(scene, true); }
    catch (e) { failed = true; console.warn('Sound is off:', e.message); settings().captions = true; }
    renderControls(); return ready;
  })());
}
function build() {
  master = new T.Volume(0).toDestination();
  verb = new T.Reverb({ decay: 4.5, wet: 0.35 }).connect(master);
  amb = new T.Volume(LEVEL.palace).connect(master);
  music = new T.Volume(-8).connect(master);
  player = new T.Player({ url: MUSIC_URL, loop: true, fadeIn: 4, onload: () => { try { player.start(); } catch (e) { /* the music is extra; the rest still plays */ } }, onerror: (e) => console.warn('Music did not load:', e && e.message) }).connect(music);
  mel = new T.Volume(-10).connect(verb);
  melFilter = new T.Filter(2800, 'lowpass').connect(mel);
  poly = new T.PolySynth(T.Synth, { maxPolyphony: 3, volume: -8 }).connect(melFilter);
  nFilter = new T.Filter(700, 'lowpass').connect(amb); nAmp = new T.Gain(1).connect(nFilter);
  noise = new T.Noise('pink').connect(nAmp); noise.volume.value = -30;
  nSweep = new T.LFO(0.07, 400, 1100).connect(nFilter.frequency);
  nBreath = new T.LFO(0.2, 0.25, 1).connect(nAmp.gain);
  droneVol = new T.Volume(-32).connect(amb); drone = new T.Oscillator('D2', 'sine').connect(droneVol);
  tick = new T.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.002, decay: 0.12, sustain: 0, release: 0.1 }, volume: -18 }).connect(verb);
  crackle = new T.NoiseSynth({ noise: { type: 'brown' }, envelope: { attack: 0.001, decay: 0.05, sustain: 0 }, volume: -26 }).connect(amb);
  noise.start(); nSweep.start(); // the drone stays silent now that the music carries the low end nBreath.start();
}
export const soundStats = () => ({ ready, failed, voices: ready ? 4 + 3 : 0, maxVoices: MAX_VOICES, reverbs: ready ? 1 : 0, scene, ducked: ducked(), melodyMuted: ready ? mel.mute : null, ambienceDb: ready ? amb.volume.value : null, musicDb: ready ? music.volume.value : null, musicLoaded: ready ? player.loaded : null });

/* ------------------------------------------------------------------ the mix for each moment */
let rampAt = 0, lastAt = 0;
const when = () => (rampAt = Math.max(T.now(), rampAt + 0.005)); // two level changes in the same instant (a card opened and shut at once) must not start at the same time, or Tone throws
function applyLevels(ramp = 0.8) {
  if (!ready) return;
  const s = settings(), base = LEVEL[scene] != null ? LEVEL[scene] : -4, at = when();
  master.mute = !!s.muted; master.volume.rampTo(T.gainToDb(Math.max(0.0001, s.volume)), 0.2, at);
  amb.volume.rampTo(base + (ducked() ? DUCK_DB : 0), ramp, at);
  music.volume.rampTo((MUSIC_DB[scene] ?? -8) + (cardOpen ? DUCK_DB : 0), ramp, at);
  mel.mute = ducked();
}
export function setScene(id, force) {
  if (id === scene && !force) return;
  scene = id; pal = SOUND[id] || SOUND.palace;
  caption(pal.caption);
  if (!ready) return;
  const n = pal.noise;
  timers.forEach(clearTimeout); timers = [];
  noise.type = n.color; nFilter.type = n.type; nFilter.Q.value = n.q;
  nSweep.min = n.sweep[0]; nSweep.max = n.sweep[1]; nSweep.frequency.value = n.sweep[2];
  nBreath.min = n.breath ? 0.15 : 1; nBreath.frequency.value = n.breath || 0.2;
  noise.volume.rampTo(n.db - 8, 1.5); // each place's air sits under the music
  drone.type = pal.droneWave; drone.frequency.rampTo(pal.drone, 1.2); droneVol.volume.rampTo(pal.droneDb, 1.5);
  poly.set(VOICES[pal.voice] || VOICES.bell); poly.set({ detune: 0 });
  applyLevels();
  if (NODES[id] || id === 'palace') swell();
  schedule();
}
// a short swell into the new place's motif, as you pass through a door
function swell() { amb.volume.rampTo(amb.volume.value + 3, 0.6, when()); setTimeout(() => applyLevels(1.6), 900); motif(scene, 0.25); }
export function motif(id, delay = 0) {
  if (!ready) return; const p = SOUND[id] || pal, now = T.now() + delay, step = id === 'replay' ? 0.32 : 0.45;
  p.motif.forEach((k, j) => poly.triggerAttackRelease(p.scale[k % p.scale.length], step * 1.6, now + j * step));
}
function schedule() {
  // on a busy machine timers fire late and bunch up; a beat that would start before the last one is skipped, not thrown
  const loop = (fn, sec, jitter = 0) => { const go = () => { try { fn(); } catch (e) { /* skip this beat */ } timers.push(setTimeout(go, (sec + Math.random() * jitter) * 1000)); }; timers.push(setTimeout(go, sec * 1000)); };
  if (scene === 'surreal') loop(() => poly.set({ detune: Math.sin(Date.now() / 4000) * 60 }), 0.25);
  const t = pal.tick; if (!t) return;
  const at = () => (lastAt = Math.max(T.now() + 0.02, lastAt + 0.02));
  const kinds = {
    chime: () => tick.triggerAttackRelease(T.Frequency(pal.scale[Math.floor(Math.random() * pal.scale.length)]).transpose(12), 0.3, at()),
    beep: () => tick.triggerAttackRelease(1046, 0.06, at(), 0.35),
    clock: () => tick.triggerAttackRelease(scene === 'hook' ? 1800 : 2400, 0.012, at(), 0.25),
    heart: () => { tick.triggerAttackRelease(55, 0.08, at(), 0.9); tick.triggerAttackRelease(50, 0.08, at() + 0.22, 0.7); },
    crackle: () => { if (Math.random() < 0.6) crackle.triggerAttackRelease(0.03, at(), 0.2 + Math.random() * 0.6); },
    drip: () => tick.triggerAttackRelease(1600 + Math.random() * 600, 0.05, at(), 0.3),
    replay: () => { if (!ducked()) motif('replay'); },
    cursor: () => {},
  };
  loop(kinds[t.kind] || (() => {}), t.every, t.kind === 'chime' || t.kind === 'drip' ? t.every : 0);
}
// in the lucid dream, bells follow the pointer, as a lucid dreamer steers a dream
window.addEventListener('pointermove', (e) => {
  if (!ready || scene !== 'lucid' || ducked() || performance.now() - lastMotif < 260) return; lastMotif = performance.now();
  const sc = pal.scale; tick.triggerAttackRelease(T.Frequency(sc[Math.floor((e.clientX / innerWidth) * sc.length) % sc.length]).transpose(12), 0.4, T.now() + 0.01, 0.3);
});
window.addEventListener('scene', (e) => setScene(e.detail));
window.addEventListener('card', (e) => { cardOpen = e.detail; applyLevels(0.6); });
window.addEventListener('motif', (e) => { motif(e.detail); caption(`♪ the motif of ${NODES[e.detail] ? NODES[e.detail].title : 'that place'}`); });

/* ------------------------------------------------------------------ controls: mute (N), volume, captions */
let capTimer = 0;
export function caption(text) {
  const c = $('#caption'); if (!c || !text) return;
  c.textContent = `[${text}]`; c.hidden = !settings().captions; clearTimeout(capTimer); capTimer = setTimeout(() => { c.hidden = true; }, 6000);
}
export function toggleMute() {
  if (!ready && !failed) { settings().muted = false; enableSound(); save(); return; }
  settings().muted = !settings().muted; save(); track('mute', {}); applyLevels(); renderControls();
}
export function renderControls() {
  const s = settings(), b = $('#btnSound'), on = ready && !s.muted;
  b.textContent = failed ? 'Sound unavailable' : on ? 'Sound on' : 'Sound off'; b.setAttribute('aria-pressed', String(on)); b.disabled = failed;
  b.classList.toggle('off', !on);
  $('#vol').value = String(Math.round(s.volume * 100)); $('#vol').disabled = !ready;
  $('#btnCC').setAttribute('aria-pressed', String(!!s.captions));
}
$('#btnSound').addEventListener('click', toggleMute);
$('#vol').addEventListener('input', (e) => { settings().volume = +e.target.value / 100; applyLevels(0.1); });
$('#vol').addEventListener('change', save);
$('#btnCC').addEventListener('click', () => { const s = settings(); s.captions = !s.captions; save(); renderControls(); caption(pal.caption); });
window.addEventListener('keydown', (e) => { if ((e.key === 'n' || e.key === 'N') && !e.metaKey && !e.ctrlKey && !(e.target.closest && e.target.closest('input,textarea,select'))) toggleMute(); });
