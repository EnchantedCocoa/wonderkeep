// 프레임 루프와 화면 크기 조정
import { reduceMotion } from './env.js';
import { isDue, state } from './store.js';
import { clamp } from './helpers.js';
import { camera, canvas, inVR, pitch, renderer, scene, yaw } from './renderer.js';
import { PN, W, doorways, holeGlow, holeHover, pGeo, pSpd, palace, palaceUpdates, rim, vortexMat, world } from './palace-scene.js';
import { fadeSpeed, fadeSphere, fadeTarget, mode, stepTween, tween } from './travel.js';
import { renderTrail } from './ui.js';
import { annotOn, positionAnnotations } from './annotate.js';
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
  vortexMat.uniforms.uTime.value = t * slow; vortexMat.uniforms.uBoost.value += ((holeHover ? 1 : 0) - vortexMat.uniforms.uBoost.value) * Math.min(1, dt * 6);
  rim.material.emissiveIntensity = 0.7 + vortexMat.uniforms.uBoost.value * 0.8; holeGlow.material.opacity = 0.42 + vortexMat.uniforms.uBoost.value * 0.25;
  if (palace.visible) {
    const pa = pGeo.attributes.position;
    for (let i = 0; i < PN; i++) { let y = pa.array[i * 3 + 1] + pSpd[i] * dt * slow; if (y > 2.4) y = -0.1; pa.array[i * 3 + 1] = y; }
    pa.needsUpdate = true;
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
  render(t, dt);
  if (annotOn) positionAnnotations();
}
