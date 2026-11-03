// WebXR 진입과 컨트롤러 처리
import { $ } from './env.js';
import { camera, inVR, pitch, renderer, rig, yaw, setInVR, setPitch, setYaw } from './renderer.js';
import { buildVRPanel, mode, tween, setTween } from './travel.js';
import { buildRecallPlaques } from './recall.js';
import { refreshUI, renderActions, say, vrSupported, setVrSupported } from './ui.js';
import { activate, pickables, rayHit, raycaster } from './input.js';

/* ------------------------------------------------------------------ WebXR */
export const controllers = [];
export async function detectVR() {
  try { setVrSupported(!!(navigator.xr && (await navigator.xr.isSessionSupported('immersive-vr')))); } catch (e) { setVrSupported(false); }
  const m = $('#mVR'); m.disabled = !vrSupported; m.textContent = vrSupported ? 'Enter VR' : 'Enter VR (open this page in a headset browser)';
  renderActions();
}
export async function enterVR() {
  if (!vrSupported || inVR) return;
  try {
    const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
    renderer.xr.setReferenceSpaceType('local-floor'); await renderer.xr.setSession(session);
  } catch (e) { say('VR could not start here (' + (e && e.message ? e.message : 'unknown reason') + '). If this page is embedded, open it on its own in the headset browser.'); }
}
renderer.xr.addEventListener('sessionstart', () => {
  setInVR(true); setTween(null); const p = camera.position.clone();
  rig.position.set(p.x, 0, p.z); rig.rotation.set(0, yaw, 0); camera.position.set(0, 0, 0); camera.rotation.set(0, 0, 0);
  if (!controllers.length) {
    const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]);
    for (let i = 0; i < 2; i++) {
      const c = renderer.xr.getController(i); const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xf2b84b, transparent: true, opacity: 0.85 })); line.scale.z = 5; c.add(line);
      c.addEventListener('select', () => { const m = controllerHit(c); if (m) activate(m); }); rig.add(c); controllers.push(c);
    }
  }
  buildRecallPlaques(); buildVRPanel(); refreshUI(); say('In VR: point and pull the trigger (or pinch) to dig, keep, place and recall.');
});
renderer.xr.addEventListener('sessionend', () => {
  setInVR(false); const p = rig.position.clone(); setYaw(rig.rotation.y); setPitch(0);
  rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); camera.position.set(p.x, mode === 'burrow' ? 1.6 : 1.65, p.z);
  buildRecallPlaques(); buildVRPanel(); refreshUI();
});
const tmpM = new THREE.Matrix4();
export function controllerHit(c) { tmpM.identity().extractRotation(c.matrixWorld); raycaster.ray.origin.setFromMatrixPosition(c.matrixWorld); raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tmpM); return rayHit(pickables()); }
