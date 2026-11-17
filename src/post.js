// 후처리 파이프라인: 블룸과 마지막 "그림" 패스(비네트, 그레인, 잉크 윤곽선)를 붙이고 느리면 스스로 끈다
import { camera, inVR, renderer, scene } from './renderer.js';

const BASE = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/';
const FILES = ['shaders/CopyShader.js', 'shaders/LuminosityHighPassShader.js', 'postprocessing/EffectComposer.js', 'postprocessing/RenderPass.js', 'postprocessing/ShaderPass.js', 'postprocessing/UnrealBloomPass.js', 'shaders/BokehShader.js', 'postprocessing/BokehPass.js'];
// look: 'film' keeps realistic shading; 'paint' flattens colour a little and draws ink edges, like the intro frames
const q = new URLSearchParams(location.search).get('look');
export let look = q === 'film' || q === 'paint' || q === 'off' ? q : 'film'; // B chose film on Nov 17; ?look=paint keeps the other
let composer = null, bloom = null, paint = null, dof = null;

const PaintShader = {
  uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uPaint: { value: 1 }, uTime: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: [
    'uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uPaint; uniform float uTime; varying vec2 vUv;',
    'float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }',
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }',
    'vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }',
    'void main(){',
    '  vec2 px = 1.0 / uRes; vec3 c = texture2D(tDiffuse, vUv).rgb;',
    '  if (uPaint > 0.5) {',
    // a soft smear so surfaces read as brushed, then ink where brightness changes sharply
    '    vec3 s = c * 0.4; for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708 + 0.6; s += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * px * 1.6).rgb * 0.15; } c = s;',
    '    float tl = lum(texture2D(tDiffuse, vUv + px * vec2(-1.3, 1.3)).rgb), tr = lum(texture2D(tDiffuse, vUv + px * vec2(1.3, 1.3)).rgb);',
    '    float bl = lum(texture2D(tDiffuse, vUv + px * vec2(-1.3, -1.3)).rgb), br = lum(texture2D(tDiffuse, vUv + px * vec2(1.3, -1.3)).rgb);',
    '    float e = length(vec2(tr + br - tl - bl, tl + tr - bl - br)) / (0.08 + lum(c));',
    '    c = aces(c * 1.05); c = pow(c, vec3(1.0 / 2.2));',
    '    c = mix(c, floor(c * 14.0 + 0.5) / 14.0, 0.18);',
    '    c = mix(c, vec3(0.07, 0.06, 0.14), smoothstep(0.55, 1.5, e) * 0.8);',
    '    c = mix(c, c * vec3(0.93, 0.95, 1.08), 0.5);',
    '    c += (hash(floor(vUv * uRes / 2.0)) - 0.5) * 0.035;',
    '  } else { c = aces(c); c = pow(c, vec3(1.0 / 2.2)); c += (hash(vUv * uRes + uTime) - 0.5) * 0.03; }',
    '  float v = smoothstep(0.95, 0.35, length(vUv - 0.5)); c *= mix(0.55, 1.0, v);',
    '  gl_FragColor = vec4(c, 1.0);',
    '}',
  ].join('\n'),
};
const load = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = BASE + src; s.onload = res; s.onerror = () => rej(new Error(src)); document.head.append(s); });
export async function initPost() {
  setQuality(tier, pinned);
  if (look === 'off') return;
  try { for (const f of FILES) await load(f); } catch (e) { console.warn('Post-processing is off:', e.message); return; }
  const w = renderer.domElement.width, h = renderer.domElement.height;
  composer = new THREE.EffectComposer(renderer, new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, encoding: THREE.LinearEncoding }));
  composer.setPixelRatio(1); // sizePost passes device pixels already
  composer.addPass(new THREE.RenderPass(scene, camera));
  // depth of field: the room's middle sharp, the near bed rail and far walls a little soft (high tier only)
  dof = new THREE.BokehPass(scene, camera, { focus: 3, aperture: 0.0016, maxblur: 0.005, width: w, height: h });
  dof.needsSwap = true; // r128's pass writes to writeBuffer but does not swap, so later passes would miss the blur
  composer.addPass(dof);
  bloom = new THREE.UnrealBloomPass(new THREE.Vector2(w, h), 0.55, 0.7, 0.82); composer.addPass(bloom);
  paint = new THREE.ShaderPass(PaintShader); composer.addPass(paint);
  setLook(look); setQuality(tier, pinned);
}
export function setLook(l) { look = l; if (paint) paint.uniforms.uPaint.value = l === 'paint' ? 1 : 0; }
export function sizePost() {
  if (!composer) return; const w = renderer.domElement.width, h = renderer.domElement.height;
  composer.setSize(w, h); paint.uniforms.uRes.value.set(w, h);
}

// quality tiers. high: depth of field, bloom, sharp pixels. medium: no depth of field, pixels at most 1.5x.
// low: no post-processing, 1x pixels, shadows redrawn twice a second instead of every frame.
// A tier drops by itself when frames average over 33 ms for 2 s; it never climbs back, so it doesn't flicker.
// ?quality=high|medium|low pins a tier and turns the dropping off.
const TIERS = ['high', 'medium', 'low'];
const Q = TIERS.includes(new URLSearchParams(location.search).get('quality')) ? new URLSearchParams(location.search).get('quality') : null;
let tier = Q || 'high', pinned = !!Q, avg = 1 / 60, over = 0, shadowClock = 0;
export function setQuality(t, pin = true) {
  if (!TIERS.includes(t)) return; tier = t; pinned = pin; over = 0;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, t === 'high' ? 2 : t === 'medium' ? 1.5 : 1));
  const c = renderer.domElement; renderer.setSize(c.clientWidth || innerWidth, c.clientHeight || innerHeight, false);
  renderer.shadowMap.autoUpdate = t !== 'low'; renderer.shadowMap.needsUpdate = true;
  if (dof) dof.enabled = t === 'high';
  if (bloom) bloom.enabled = t !== 'low';
  sizePost();
}
function watchFrames(dt) {
  avg += (dt - avg) * 0.1;
  over = avg > 0.033 ? over + dt : 0;
  if (!pinned && over > 2 && tier !== 'low') setQuality(TIERS[TIERS.indexOf(tier) + 1], false);
  if (tier === 'low' && (shadowClock += dt) > 0.5) { shadowClock = 0; renderer.shadowMap.needsUpdate = true; }
}

// focus: how far the camera is from what the view is about (the room's look point)
export function render(t, dt, focus) {
  if (!inVR) watchFrames(dt);
  if (!composer || inVR || look === 'off' || tier === 'low') {
    if (renderer.toneMapping !== THREE.ACESFilmicToneMapping) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputEncoding = THREE.sRGBEncoding; }
    renderer.render(scene, camera); return;
  }
  if (renderer.toneMapping !== THREE.NoToneMapping) { renderer.toneMapping = THREE.NoToneMapping; renderer.outputEncoding = THREE.LinearEncoding; }
  if (dof.enabled && focus) dof.uniforms.focus.value += (focus - dof.uniforms.focus.value) * 0.1;
  paint.uniforms.uTime.value = t % 100; composer.render();
}
export const postStats = () => ({ on: !!composer && look !== 'off' && tier !== 'low', look, tier, pinned, bloom: !!(bloom && bloom.enabled), dof: !!(dof && dof.enabled) });
