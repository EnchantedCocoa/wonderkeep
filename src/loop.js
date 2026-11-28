// 프레임 루프와 화면 크기 조정
import { reduceMotion } from './env.js';
import { isDue, state } from './store.js';
import { clamp } from './helpers.js';
import { camera, canvas, inVR, pitch, renderer, scene, yaw } from './renderer.js';
import { W, doorways, palace, palaceUpdates, world } from './palace-scene.js';
import { fadeSpeed, fadeSphere, fadeTarget, mode, stepTween, tween } from './travel.js';
import { renderTrail } from './ui.js';
import { annotOn, positionAnnotations } from './annotate.js';
import { positionSpots } from './discover.js';
import { storyFrame, storyOn } from './story.js';
import { forkFrame } from './fork.js';
import { hallFrame, hallOn } from './hall.js';
import { setHover, walk } from './input.js';
import { render, sizePost } from './post.js';
import { controllerHit, controllers } from './xr.js';

/* ------------------------------------------------------------------ loop */
export function resize() {
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 0.9 ? 78 : 66; camera.updateProjectionMatrix();
  sizePost(); renderTrail(); if (annotOn) positionAnnotations();
}
window.addEventListener('resize', resize);
let last = performance.now();
export function frame(now) {
  const t = now / 1000, dt = clamp((now - last) / 1000, 0, 0.05); last = now;
  if (tween) stepTween(now);
  walk(dt);
  if (!inVR) camera.rotation.set(pitch, yaw, 0);
  const slow = reduceMotion ? 0.3 : 1;
  if (palace.visible) {
    // a doorway's frame: dim while dark, pulsing when its place is due for a walk (steady with reduced motion), bright on hover
    doorways.forEach((D, i) => {
      const k = state.kept[i], due = mode === 'palace' && k && isDue(k);
      D.frame.material.opacity = D.dark ? 0.12 : D.hover ? 1 : due ? (reduceMotion ? 1 : 0.45 + 0.5 * (0.5 + 0.5 * Math.sin(t * 4 + i))) : 0.7;
    });
    palaceUpdates.forEach((f) => f(t, dt));
  }
  if (world.visible && W) { const tt = t * slow, dd = dt * slow; W.updates.forEach((f) => f(tt, dd)); }
  const fm = fadeSphere.material; fm.opacity += clamp(fadeTarget - fm.opacity, -fadeSpeed * dt, fadeSpeed * dt);
  if (inVR) { let best = null; for (const c of controllers) { const m = controllerHit(c); if (m) best = m; } setHover(best); }
  if (storyOn()) storyFrame(now); else if (W && W.fork) forkFrame(); else if (hallOn()) hallFrame(); else render(t, dt, world.visible && W ? camera.position.distanceTo(W.look) : 8); // a painted place hides the 3D scene, so it is not drawn
  if (world.visible && W) positionSpots();
  if (annotOn) positionAnnotations();
}
