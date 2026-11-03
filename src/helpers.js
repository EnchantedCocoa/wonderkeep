// 캔버스 그리기와 수학 계산에 쓰는 공통 함수
/* ------------------------------------------------------------------ helpers */
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const rad = (d) => (d * Math.PI) / 180;
export const bearingPos = (b, r, y = 0) => new THREE.Vector3(Math.sin(rad(b)) * r, y, -Math.cos(rad(b)) * r);
export function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
export function wrapLines(g, text, maxW) {
  const words = text.split(' '); const lines = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line); return lines;
}
export function speckle(g, W, H, n, dark, light, maxA) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * maxA; g.fillStyle = (Math.random() < 0.5 ? dark : light) + a.toFixed(3) + ')';
    const s = 1 + Math.random() * 2.2; g.fillRect(Math.random() * W, Math.random() * H, s, s);
  }
}

export async function loadFonts() {
  if (!document.fonts || !document.fonts.load) return;
  const loads = [
    document.fonts.load('700 64px "Atkinson Hyperlegible"'), document.fonts.load('400 64px "Atkinson Hyperlegible"'),
    document.fonts.load('400 64px "IM Fell English"'), document.fonts.load('italic 400 64px "IM Fell English"'),
  ];
  await Promise.race([Promise.allSettled(loads), new Promise((r) => setTimeout(r, 2500))]);
}
