// palace와 라벨에 쓰는 공용 캔버스 텍스처
import { EMOJI_FONT, FONT_DISPLAY, FONT_UI } from './env.js';
import { makeCanvas, roundRect } from './helpers.js';
import { texFrom } from './renderer.js';

/* ------------------------------------------------------------------ shared textures */
export const glowTexture = (() => {
  const c = makeCanvas(128, 128), g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return texFrom(c);
})();
export function makeGlow(color, size, opacity) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.set(size, size, 1); return s;
}
export function labelTexture(text, o = {}) {
  const fontSize = o.fontSize || 60, weight = o.weight || 700, family = o.family || FONT_UI;
  const padX = o.padX || 34, padY = o.padY || 18;
  const probe = makeCanvas(8, 8).getContext('2d'); probe.font = `${weight} ${fontSize}px ${family}`;
  const tw = Math.min(o.maxW || 1200, Math.ceil(probe.measureText(text).width));
  const w = tw + padX * 2, h = Math.ceil(fontSize * 1.28) + padY * 2;
  const c = makeCanvas(w, h), g = c.getContext('2d');
  roundRect(g, 3, 3, w - 6, h - 6, (h - 6) / 2);
  g.fillStyle = o.bg || 'rgba(31,32,66,0.88)'; g.fill();
  if (o.stroke !== null) { g.lineWidth = 4; g.strokeStyle = o.stroke || 'rgba(242,184,75,0.9)'; g.stroke(); }
  g.font = `${weight} ${fontSize}px ${family}`; g.fillStyle = o.fg || '#f6efe0'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2 + fontSize * 0.05, o.maxW || 1200);
  return { tex: texFrom(c), aspect: w / h };
}
export function makeLabel(text, height, o) {
  const { tex, aspect } = labelTexture(text, o);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  s.scale.set(height * aspect, height, 1); s.renderOrder = 6; s.userData.base = s.scale.clone(); return s;
}
export const emojiCache = new Map();
function emojiTex(e) {
  if (emojiCache.has(e)) return emojiCache.get(e);
  const c = makeCanvas(256, 256), g = c.getContext('2d');
  g.font = `196px ${EMOJI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 128, 140);
  const t = texFrom(c); emojiCache.set(e, t); return t;
}
export function makeEmoji(e, size) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(e), transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.set(size, size, 1); s.renderOrder = 5; return s;
}
export const questionTex = (() => {
  const c = makeCanvas(256, 256), g = c.getContext('2d');
  g.font = `200px ${FONT_DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = 'rgba(242,184,75,.9)'; g.shadowBlur = 28; g.fillStyle = '#ffe2a0'; g.fillText('?', 128, 140);
  return texFrom(c);
})();
export const dotTexture = (() => {
  const c = makeCanvas(64, 64), g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return texFrom(c);
})();
export function archPath(g, x, y, w, h) { // arch whose box is (x,y,w,h), round top
  const r = w / 2; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + r); g.arc(x + r, y + r, r, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath();
}
