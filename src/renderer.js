// Three.js 렌더러, 장면, 카메라를 만드는 모듈
import { $ } from './env.js';

/* ------------------------------------------------------------------ renderer */
export const canvas = $('#scene');
export let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  throw Object.assign(new Error('WebGL unavailable'), { userMessage: 'This prototype needs WebGL, which this browser has turned off.' });
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.xr.enabled = true;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
export function texFrom(c, repeat) {
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = ANISO;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

export const scene = new THREE.Scene();
export const PALACE_BG = new THREE.Color(0x14152b), BURROW_BG = new THREE.Color(0x130d08);
scene.background = PALACE_BG.clone();
scene.fog = new THREE.Fog(0x1b1c38, 15, 34);

export const camera = new THREE.PerspectiveCamera(66, 1, 0.05, 120);
camera.rotation.order = 'YXZ';
export const rig = new THREE.Group(); rig.add(camera); scene.add(rig);
export let yaw = 0, pitch = 0, inVR = false;

// 다른 모듈에서 값을 바꿀 때 쓰는 setter
export function setYaw(v) { return (yaw = v); }
export function setPitch(v) { return (pitch = v); }
export function setInVR(v) { return (inVR = v); }
