// 360도 그림 파노라마: 구 안쪽에 그림을 입히고, 끌어서 둘러보며, 그림 위 지점(가로·세로 비율)을 화면 좌표로 바꿔 준다
import { $, reduceMotion } from './env.js';

const canvas = $('#panoCanvas');
// a flat view of a sphere stretches toward its edges, so the view stays narrow enough to look undistorted:
// at most 108° across and 80° up and down (a 16:9 screen gets about 75° up and down)
const FOV = () => Math.min(80, (2 * Math.atan(Math.tan((108 * Math.PI) / 360) / (innerWidth / innerHeight)) * 180) / Math.PI);
let renderer = null, scene, cam, mesh, u = 0.5, pitch = 0, vu = 0, on = false, src = '';
export const panoOn = () => on;
// a point in the painting (u across, v down, both 0..1) as a direction from the middle of the sphere
const dirOf = (uu, vv) => { const ph = 2 * Math.PI * uu, th = Math.PI * vv; return new THREE.Vector3(Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)); };
function init() {
  if (renderer) return;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); renderer.setPixelRatio(Math.min(1.5, devicePixelRatio)); renderer.outputEncoding = THREE.sRGBEncoding;
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(75, 1, 0.1, 100);
  const geo = new THREE.SphereGeometry(10, 96, 64); geo.scale(-1, 1, 1);
  mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff })); scene.add(mesh);
  size(); addEventListener('resize', size);
}
function size() { if (!renderer) return; renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = FOV(); cam.updateProjectionMatrix(); }
export function openPano(url, u0 = 0.5) {
  init(); on = true; canvas.hidden = false; u = u0; pitch = -0.08; vu = 0; dive = null; size();
  if (url !== src) { src = url; const t = new THREE.TextureLoader().load(url); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; if (mesh.material.map) mesh.material.map.dispose(); mesh.material.map = t; mesh.material.needsUpdate = true; }
}
export function closePano() { on = false; canvas.hidden = true; if (cam) { cam.fov = FOV(); cam.updateProjectionMatrix(); } }
// walking into a point of the painting: turn toward it while the view narrows
let dive = null;
export function diveTo(uu, vv, narrow = true) { dive = { t0: performance.now(), u0: u, p0: pitch, u1: uu, p1: Math.max(-1.1, Math.min(1.1, (0.5 - vv) * Math.PI)), f0: cam.fov, f1: narrow ? 25 : cam.fov }; }
export const turnTo = (uu, vv) => diveTo(uu, vv, false);
// turning by drag (dx, dy in pixels); the view keeps a little momentum
const hfov = () => 2 * Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect);
export function drag(dx, dy) { const k = hfov() / (2 * Math.PI) / innerWidth; vu = -dx * k; u = (u - dx * k + 1) % 1; pitch = Math.max(-1.1, Math.min(1.1, pitch + (dy / innerHeight) * ((cam.fov * Math.PI) / 180))); }
export function setView(uu, p = 0) { u = (uu + 1) % 1; pitch = p; vu = 0; }
export function renderPano() {
  if (!on) return;
  if (dive) {
    const k = Math.min(1, (performance.now() - dive.t0) / (reduceMotion ? 1 : 800)), e = k * k * (3 - 2 * k);
    let du = dive.u1 - dive.u0; du -= Math.round(du); u = (dive.u0 + du * e + 1) % 1; pitch = dive.p0 + (dive.p1 - dive.p0) * e;
    cam.fov = dive.f0 + (dive.f1 - dive.f0) * e; cam.updateProjectionMatrix(); if (k >= 1) dive = null;
  } else if (!dragging) { u = (u + vu + 1) % 1; vu *= reduceMotion ? 0 : 0.9; }
  cam.lookAt(dirOf(u, 0.5 - pitch / Math.PI)); renderer.render(scene, cam);
}
// where a point of the painting lands on screen, or null when it is behind you or off screen
const tmp = new THREE.Vector3(), fwd = new THREE.Vector3();
export function project(uu, vv) {
  if (!on) return null;
  tmp.copy(dirOf(uu, vv)).multiplyScalar(5); cam.getWorldDirection(fwd);
  if (tmp.clone().normalize().dot(fwd) < 0.15) return null;
  tmp.project(cam);
  const x = ((tmp.x + 1) / 2) * innerWidth, y = ((1 - tmp.y) / 2) * innerHeight;
  return x < -80 || x > innerWidth + 80 || y < -80 || y > innerHeight + 80 ? null : { x, y };
}
// dragging the background turns the view; buttons, the journal and the tries keep their clicks
let dragging = false, lastX = 0, lastY = 0;
const blocked = (t) => t.closest('button, a, input, .s-spread, .s-try, .s-book, .hud > *:not(.hots), .coach');
addEventListener('pointerdown', (e) => { if (!on || blocked(e.target)) return; dragging = true; lastX = e.clientX; lastY = e.clientY; document.body.classList.add('pano-drag'); });
addEventListener('pointermove', (e) => { if (!dragging) return; drag(e.clientX - lastX, e.clientY - lastY); lastX = e.clientX; lastY = e.clientY; });
addEventListener('pointerup', () => { dragging = false; document.body.classList.remove('pano-drag'); });
