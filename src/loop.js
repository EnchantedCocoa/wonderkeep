// 프레임 루프와 화면 크기 조정
import { reduceMotion } from './env.js';
import { PER_WING, WINGS, holdingId, isDue, placedAt } from './store.js';
import { WORLD } from './content.js';
import { clamp } from './helpers.js';
import { camera, canvas, inVR, pitch, renderer, scene, yaw } from './renderer.js';
import { PN, W, holeGlow, holeHover, pGeo, pSpd, palace, palaceUpdates, rim, spots, vortexMat, world } from './palace-scene.js';
import { placing, tour } from './keep.js';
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
    const want = holdingId && mode === 'palace' && !tour && !placing ? WORLD[holdingId].word : null;
    spots.forEach((L, i) => {
      const bob = reduceMotion ? 0 : Math.sin(t * 1.3 + i * 1.7) * 0.04, p = placedAt(i);
      if (L.emoji) { const s0 = L.emoji.userData.size, s = s0 * (1 + (L.pop > 0 ? Math.sin(L.pop * Math.PI) * 0.45 : 0)); L.emoji.position.y = L.itemY + bob; L.emoji.scale.set(s, s, 1); L.aura.position.y = L.itemY + bob; }
      if (L.pop > 0) L.pop = Math.max(0, L.pop - dt * 1.8);
      // ideas due for a walk flicker
      if (L.aura && p) L.aura.material.opacity = mode === 'palace' && isDue(p) ? 0.35 + 0.35 * (0.5 + 0.5 * Math.sin(t * 5 + i)) : 0.55;
      // the open spots of the held idea's wing glow
      const target = !p && want && WINGS[Math.floor(i / PER_WING)].word === want;
      L.ring.material.opacity = target ? 0.45 + 0.35 * (0.5 + 0.5 * Math.sin(t * 3 + i)) + (L.hover ? 0.2 : 0) : L.hover && mode === 'palace' ? 0.25 : 0;
      if (L.lift > 0) { L.lift = Math.min(1, L.lift + dt * (reduceMotion ? 4 : 1.4)); L.cloth.position.y = L.top + L.lift * 1.4; L.cloth.material.opacity = 1 - L.lift; if (L.lift >= 1) { L.cloth.visible = false; L.holder.visible = true; L.lift = 0; } }
    });
    palaceUpdates.forEach((f) => f(t, dt));
  }
  if (world.visible && W) { const tt = t * slow, dd = dt * slow; W.updates.forEach((f) => f(tt, dd)); }
  const fm = fadeSphere.material; fm.opacity += clamp(fadeTarget - fm.opacity, -fadeSpeed * dt, fadeSpeed * dt);
  if (inVR) { let best = null; for (const c of controllers) { const m = controllerHit(c); if (m) best = m; } setHover(best); }
  render(t, dt);
  if (annotOn) positionAnnotations();
}
