// 월드별 절차적 캔버스 텍스처
import { FONT_DISPLAY, FONT_UI } from './env.js';
import { makeCanvas, speckle } from './helpers.js';
import { texFrom } from './renderer.js';
import { canvasTex, noiseTex, rnd, shade, softBlob } from './world-kit.js';

/* ------------------------------------------------------------------ world textures */
export function planksTex(base, repeat, rows) {
  return canvasTex(512, 512, (c, w, h) => {
    const n = rows || 8, ph = h / n;
    for (let r = 0; r < n; r++) {
      let x = -rnd(0, 256);
      while (x < w) {
        const L = rnd(180, 340); c.fillStyle = shade(base, rnd(-0.14, 0.08)); c.fillRect(x, r * ph, L, ph);
        for (let k = 0; k < 6; k++) { c.strokeStyle = `rgba(0,0,0,${rnd(0.04, 0.1).toFixed(2)})`; c.lineWidth = 1; const yy = r * ph + rnd(2, ph - 2); c.beginPath(); c.moveTo(x, yy); c.bezierCurveTo(x + L * 0.3, yy + rnd(-3, 3), x + L * 0.6, yy + rnd(-3, 3), x + L, yy); c.stroke(); }
        c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, r * ph, 2, ph); x += L;
      }
      c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, r * ph, w, 2);
    }
    speckle(c, w, h, 3000, 'rgba(0,0,0,', 'rgba(255,255,255,', 0.05);
  }, repeat);
}
export function tilesTex(base, grout, n, repeat) {
  return canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = grout; c.fillRect(0, 0, w, h); const s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = shade(base, rnd(-0.06, 0.06)); c.fillRect(i * s + 2, j * s + 2, s - 4, s - 4); }
    speckle(c, w, h, 4000, 'rgba(0,0,0,', 'rgba(255,255,255,', 0.05);
  }, repeat);
}
export function clockFaceTex(hh, mm, o = {}) {
  return canvasTex(256, 256, (c, w) => {
    const R2 = w / 2;
    c.fillStyle = o.rim || '#b8892e'; c.beginPath(); c.arc(R2, R2, R2 - 2, 0, 7); c.fill();
    c.fillStyle = o.face || '#f3ead2'; c.beginPath(); c.arc(R2, R2, R2 - 16, 0, 7); c.fill();
    c.strokeStyle = '#2a2420'; c.fillStyle = '#2a2420'; c.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.lineWidth = i % 3 ? 3 : 6; c.beginPath(); c.moveTo(R2 + Math.sin(a) * (R2 - 26), R2 - Math.cos(a) * (R2 - 26)); c.lineTo(R2 + Math.sin(a) * (R2 - 42), R2 - Math.cos(a) * (R2 - 42)); c.stroke(); }
    if (o.numerals) { c.font = `30px ${FONT_DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; ['XII', 'III', 'VI', 'IX'].forEach((t, k) => { const a = (k * Math.PI) / 2; c.fillText(t, R2 + Math.sin(a) * (R2 - 64), R2 - Math.cos(a) * (R2 - 64)); }); }
    const hand = (a, len, wd) => { c.lineWidth = wd; c.beginPath(); c.moveTo(R2, R2); c.lineTo(R2 + Math.sin(a) * len, R2 - Math.cos(a) * len); c.stroke(); };
    hand((((hh % 12) + mm / 60) / 12) * Math.PI * 2, R2 * 0.45, 8); hand((mm / 60) * Math.PI * 2, R2 * 0.68, 5);
    c.beginPath(); c.arc(R2, R2, 7, 0, 7); c.fill();
  });
}
export function digitalTex(text) {
  return canvasTex(256, 112, (c, w, h) => {
    c.fillStyle = '#0a0606'; c.fillRect(0, 0, w, h);
    c.font = `700 78px ${FONT_UI}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = '#ff2a1a'; c.shadowBlur = 18; c.fillStyle = '#ff4433'; c.fillText(text, w / 2, h / 2 + 4);
  });
}
export function curtainTex(base) {
  return canvasTex(256, 256, (c, w, h) => { for (let x = 0; x < w; x++) { const f = 0.5 + 0.5 * Math.sin((x / w) * Math.PI * 10 + Math.sin(x / 37) * 0.8); c.fillStyle = shade(base, -0.5 + f * 0.6); c.fillRect(x, 0, 1, h); } });
}
export function nightmarePaintingTex() {
  return canvasTex(640, 480, (c, w, h) => {
    const bg = c.createRadialGradient(w * 0.42, h * 0.58, 10, w * 0.42, h * 0.58, w * 0.75); bg.addColorStop(0, '#7a4a2a'); bg.addColorStop(0.5, '#3a1d12'); bg.addColorStop(1, '#0e0605'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.fillStyle = '#6e1212'; c.beginPath(); c.moveTo(w * 0.66, 0); c.bezierCurveTo(w * 0.74, h * 0.25, w * 0.62, h * 0.45, w * 0.76, h * 0.7); c.lineTo(w, h * 0.74); c.lineTo(w, 0); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(20,0,0,.6)'; c.lineWidth = 6;
    for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(w * (0.72 + k * 0.06), 0); c.bezierCurveTo(w * (0.78 + k * 0.05), h * 0.3, w * (0.7 + k * 0.06), h * 0.45, w * (0.8 + k * 0.04), h * 0.7); c.stroke(); }
    c.fillStyle = '#4a1a14'; c.fillRect(w * 0.14, h * 0.66, w * 0.66, h * 0.12);
    c.fillStyle = '#d9c9b0'; c.fillRect(w * 0.14, h * 0.62, w * 0.66, h * 0.06);
    c.fillStyle = '#f2e6d4'; c.beginPath(); c.ellipse(w * 0.5, h * 0.585, w * 0.25, h * 0.055, -0.04, 0, 7); c.fill();
    c.beginPath(); c.ellipse(w * 0.22, h * 0.64, w * 0.045, h * 0.05, 0.3, 0, 7); c.fill();
    c.lineWidth = 16; c.lineCap = 'round'; c.strokeStyle = '#f2e6d4'; c.beginPath(); c.moveTo(w * 0.28, h * 0.6); c.quadraticCurveTo(w * 0.22, h * 0.72, w * 0.2, h * 0.86); c.stroke();
    c.fillStyle = '#6a4228'; c.beginPath(); c.ellipse(w * 0.19, h * 0.69, w * 0.035, h * 0.06, 0.2, 0, 7); c.fill();
    c.fillStyle = '#1a1210'; c.beginPath(); c.ellipse(w * 0.44, h * 0.47, w * 0.06, h * 0.085, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(w * 0.44, h * 0.36, w * 0.035, 0, 7); c.fill();
    c.beginPath(); c.moveTo(w * 0.415, h * 0.34); c.lineTo(w * 0.405, h * 0.29); c.lineTo(w * 0.43, h * 0.33); c.fill();
    c.beginPath(); c.moveTo(w * 0.465, h * 0.34); c.lineTo(w * 0.475, h * 0.29); c.lineTo(w * 0.45, h * 0.33); c.fill();
    c.fillStyle = '#0b0605'; c.beginPath(); c.moveTo(w * 0.04, h * 0.05); c.lineTo(w * 0.36, h * 0.05); c.bezierCurveTo(w * 0.34, h * 0.25, w * 0.3, h * 0.4, w * 0.04, h * 0.45); c.closePath(); c.fill();
    c.fillStyle = '#3a302a'; c.beginPath(); c.moveTo(w * 0.24, h * 0.12); c.quadraticCurveTo(w * 0.31, h * 0.1, w * 0.33, h * 0.2); c.quadraticCurveTo(w * 0.35, h * 0.3, w * 0.31, h * 0.33); c.quadraticCurveTo(w * 0.27, h * 0.31, w * 0.26, h * 0.24); c.closePath(); c.fill();
    c.fillStyle = '#efe6cf'; c.beginPath(); c.arc(w * 0.295, h * 0.17, 4.5, 0, 7); c.fill();
    const vg = c.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.7); vg.addColorStop(0, 'rgba(255,200,120,0)'); vg.addColorStop(1, 'rgba(20,8,0,.55)'); c.fillStyle = vg; c.fillRect(0, 0, w, h);
    speckle(c, w, h, 6000, 'rgba(0,0,0,', 'rgba(255,230,190,', 0.06);
  });
}
export function oilTex(kind) {
  return canvasTex(256, 200, (c, w, h) => {
    const pal = [['#2c3a2a', '#6b6a3f', '#c7a86a'], ['#1f2433', '#5a5f72', '#d6c49a'], ['#3a2418', '#7a4a2a', '#e0b070'], ['#202a2e', '#4d6366', '#b9b392']][kind % 4];
    if (kind % 3 === 2) {
      c.fillStyle = pal[0]; c.fillRect(0, 0, w, h); softBlob(c, w * 0.5, h * 0.4, 90, 'rgba(255,220,170,.18)');
      c.fillStyle = shade(pal[2], -0.15); c.beginPath(); c.ellipse(w / 2, h * 0.42, w * 0.12, h * 0.17, 0, 0, 7); c.fill();
      c.fillStyle = pal[1]; c.beginPath(); c.ellipse(w / 2, h * 0.98, w * 0.32, h * 0.35, 0, 0, 7); c.fill();
    } else {
      const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, pal[2]); sky.addColorStop(0.55, pal[1]); sky.addColorStop(1, pal[0]); c.fillStyle = sky; c.fillRect(0, 0, w, h);
      softBlob(c, w * rnd(0.2, 0.8), h * 0.3, 50, 'rgba(255,240,200,.45)');
      for (let k = 0; k < 4; k++) { c.fillStyle = shade(pal[0], rnd(-0.25, 0.15)); c.beginPath(); c.moveTo(0, h); let x = 0; c.lineTo(0, h * rnd(0.5, 0.75)); while (x < w) { x += rnd(20, 60); c.lineTo(x, h * rnd(0.52, 0.82)); } c.lineTo(w, h); c.fill(); }
    }
    const vg = c.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, w * 0.7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,5,0,.6)'); c.fillStyle = vg; c.fillRect(0, 0, w, h);
  });
}
export function meltPaintingTex() {
  return canvasTex(320, 400, (c, w, h) => {
    const g2 = c.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, '#7fa3c4'); g2.addColorStop(0.55, '#f0d6a0'); g2.addColorStop(0.58, '#8a6a40'); g2.addColorStop(1, '#5a4228'); c.fillStyle = g2; c.fillRect(0, 0, w, h);
    c.fillStyle = '#3c2a1a'; c.fillRect(w * 0.12, h * 0.66, w * 0.45, h * 0.12);
    c.fillStyle = '#d6b052'; c.beginPath(); c.moveTo(w * 0.24, h * 0.665); c.quadraticCurveTo(w * 0.48, h * 0.6, w * 0.57, h * 0.665); c.quadraticCurveTo(w * 0.68, h * 0.7, w * 0.63, h * 0.88); c.quadraticCurveTo(w * 0.58, h * 0.93, w * 0.55, h * 0.8); c.quadraticCurveTo(w * 0.5, h * 0.7, w * 0.24, h * 0.69); c.closePath(); c.fill();
    c.fillStyle = '#f3ead2'; c.beginPath(); c.moveTo(w * 0.28, h * 0.668); c.quadraticCurveTo(w * 0.47, h * 0.62, w * 0.55, h * 0.67); c.quadraticCurveTo(w * 0.63, h * 0.71, w * 0.6, h * 0.85); c.quadraticCurveTo(w * 0.58, h * 0.88, w * 0.555, h * 0.79); c.quadraticCurveTo(w * 0.5, h * 0.69, w * 0.28, h * 0.685); c.closePath(); c.fill();
    c.strokeStyle = '#2a2420'; c.lineWidth = 3; c.beginPath(); c.moveTo(w * 0.42, h * 0.665); c.lineTo(w * 0.5, h * 0.655); c.moveTo(w * 0.42, h * 0.665); c.quadraticCurveTo(w * 0.52, h * 0.69, w * 0.57, h * 0.76); c.stroke();
    c.strokeStyle = '#2a1c12'; c.lineWidth = 6; c.beginPath(); c.moveTo(w * 0.82, h * 0.67); c.quadraticCurveTo(w * 0.8, h * 0.45, w * 0.64, h * 0.38); c.stroke();
    c.fillStyle = '#6a8a3a'; c.beginPath(); c.arc(w * 0.75, h * 0.22, 22, 0, 7); c.fill();
  });
}
export function redFigureTex() {
  return canvasTex(512, 256, (c, w, h) => {
    const clay = '#c8703a'; c.fillStyle = '#17100c'; c.fillRect(0, 0, w, h);
    c.fillStyle = clay; c.fillRect(0, h * 0.3, w, h * 0.05); c.fillRect(0, h * 0.73, w, h * 0.04);
    const y0 = h * 0.4, y1 = h * 0.7;
    [0, 0.5].forEach((off) => {
      const X = w * off; c.fillStyle = clay;
      c.fillRect(X + w * 0.06, y1 - 14, w * 0.2, 4); c.fillRect(X + w * 0.07, y1 - 14, 3, 14); c.fillRect(X + w * 0.25, y1 - 14, 3, 14);
      c.beginPath(); c.ellipse(X + w * 0.15, y1 - 22, w * 0.07, 7, 0, 0, 7); c.fill(); c.beginPath(); c.arc(X + w * 0.075, y1 - 28, 7, 0, 7); c.fill();
      c.beginPath(); c.arc(X + w * 0.36, y0 + 8, 8, 0, 7); c.fill(); c.fillRect(X + w * 0.345, y0 + 16, 14, 46); c.fillRect(X + w * 0.405, y0 - 2, 3, 70);
      c.strokeStyle = clay; c.lineWidth = 3; c.beginPath(); for (let k = 0; k <= 20; k++) c.lineTo(X + w * 0.408 + Math.sin(k * 0.9) * 6, y0 + k * 3.3); c.stroke();
      c.fillRect(X + w * 0.45, y0 - 4, 10, 74);
    });
    c.strokeStyle = clay; c.lineWidth = 3;
    for (let x = 0; x < w; x += 24) { const y = h * 0.8; c.beginPath(); c.moveTo(x, y + 14); c.lineTo(x, y); c.lineTo(x + 16, y); c.lineTo(x + 16, y + 9); c.lineTo(x + 7, y + 9); c.stroke(); }
  });
}
// one night from 11 p.m.: [minutes after 11 p.m., stage that starts then]. REM first comes about 90 minutes in and each period runs longer (NICHD, checked in dream.json)
export const NIGHT = [[0, 'W'], [10, 'N1'], [18, 'N2'], [35, 'N3'], [75, 'N2'], [85, 'REM'], [95, 'N2'], [120, 'N3'], [155, 'N2'], [175, 'REM'], [195, 'N2'], [215, 'N3'], [235, 'N2'], [262, 'REM'], [290, 'N2'], [330, 'N1'], [335, 'N2'], [350, 'REM'], [388, 'N2'], [420, 'W'], [424, 'N2'], [432, 'REM'], [475, 'W'], [480, 'W']];
export function hypnogramTex() {
  return canvasTex(800, 500, (c, w, h) => {
    c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#24264a'; c.font = `40px ${FONT_DISPLAY}`; c.fillText('One night of sleep', 40, 58);
    c.font = `20px ${FONT_UI}`; c.fillStyle = '#4f4b6c'; c.fillText('REM (red) comes back about every 90 minutes and lasts longer toward morning', 40, 90);
    const rows = { W: 140, REM: 195, N1: 250, N2: 305, N3: 360 }, X = (m) => 110 + (m * 650) / 480;
    c.font = `700 18px ${FONT_UI}`; c.fillStyle = '#4f4b6c'; Object.entries(rows).forEach(([k, y]) => c.fillText(k, 40, y + 6));
    c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 1; Object.values(rows).forEach((y) => { c.beginPath(); c.moveTo(105, y); c.lineTo(765, y); c.stroke(); });
    const seq = NIGHT;
    c.strokeStyle = '#24264a'; c.lineWidth = 3; c.beginPath();
    seq.forEach(([m, s], i) => { const y = rows[s]; if (i === 0) c.moveTo(X(m), y); else { c.lineTo(X(m), rows[seq[i - 1][1]]); c.lineTo(X(m), y); } }); c.stroke();
    c.fillStyle = '#c0392b'; seq.forEach(([m, s], i) => { if (s === 'REM' && seq[i + 1]) c.fillRect(X(m), rows.REM - 7, X(seq[i + 1][0]) - X(m), 14); });
    c.fillStyle = '#4f4b6c'; c.font = `18px ${FONT_UI}`; c.textAlign = 'center';
    [['11 pm', 0], ['1 am', 120], ['3 am', 240], ['5 am', 360], ['7 am', 480]].forEach(([l, m]) => c.fillText(l, X(m), 410));
  });
}
export function monitorScreen() {
  const c = makeCanvas(512, 320), g2 = c.getContext('2d'), tex = texFrom(c);
  const cols = ['#9fe8ff', '#ffd27a', '#ffd27a', '#b8a6ff'];
  // the traces by stage: eye size, chin muscle, and how slow and tall the brain waves are
  const LOOK = { W: { eye: 8, chin: 6, slow: 0 }, N1: { eye: 3, chin: 3, slow: 0.2 }, N2: { eye: 1, chin: 2.5, slow: 0.45 }, N3: { eye: 0.5, chin: 2, slow: 1 }, REM: { eye: 18, chin: 1.2, slow: 0 } };
  const out = { tex, stage: 'REM', clock: '04:10' }; // the REM room's clock sets stage and clock
  const draw = (t) => {
    const L = LOOK[out.stage] || LOOK.REM;
    g2.fillStyle = '#061018'; g2.fillRect(0, 0, 512, 320);
    g2.strokeStyle = 'rgba(111,214,255,.08)'; g2.lineWidth = 1; for (let x = 80; x < 512; x += 40) { g2.beginPath(); g2.moveTo(x, 40); g2.lineTo(x, 300); g2.stroke(); }
    g2.font = `700 18px ${FONT_UI}`; g2.fillStyle = '#6fd6ff'; g2.fillText(`STAGE: ${out.stage === 'W' ? 'AWAKE' : out.stage}`, 16, 26);
    g2.font = `16px ${FONT_UI}`; g2.fillStyle = '#9fb3c4'; g2.fillText(out.clock, 450, 26);
    [['EEG', 82], ['EYE L', 142], ['EYE R', 202], ['CHIN', 266]].forEach(([lab, y], k) => {
      g2.fillStyle = '#7f93a6'; g2.font = `14px ${FONT_UI}`; g2.fillText(lab, 12, y + 5);
      g2.strokeStyle = cols[k]; g2.lineWidth = 2; g2.beginPath();
      for (let x = 80; x < 504; x += 2) {
        const tt = t * 1.4 + x / 120; let v;
        if (k === 0) v = (Math.sin(tt * 37) * 6 + Math.sin(tt * 23 + 1) * 5 + Math.sin(tt * 11) * 3) * (1 - L.slow * 0.7) + Math.sin(tt * 4) * 16 * L.slow;
        else if (k < 3) { const s = Math.tanh(Math.sin(tt * 2.1) * 6 + Math.sin(tt * 0.7) * 3) * L.eye; v = (k === 1 ? s : -s) + Math.sin(tt * 40) * 1.5; }
        else v = Math.sin(tt * 60) * L.chin;
        if (x === 80) g2.moveTo(x, y + v); else g2.lineTo(x, y + v);
      }
      g2.stroke();
    });
    tex.needsUpdate = true;
  };
  out.draw = draw; draw(0); return out;
}
export function nightWindowTex() {
  return canvasTex(256, 320, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0c1430'); gr.addColorStop(1, '#2c3c6a'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,240,${rnd(0.3, 0.9).toFixed(2)})`; c.fillRect(rnd(0, w), rnd(0, h * 0.7), 1.5, 1.5); }
    softBlob(c, 175, 85, 70, 'rgba(220,230,255,.45)'); c.fillStyle = '#f4f0dc'; c.beginPath(); c.arc(175, 85, 26, 0, 7); c.fill();
    c.fillStyle = '#05070f'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * 0.8); c.lineTo(50, h * 0.8); c.lineTo(70, h * 0.72); c.lineTo(90, h * 0.8); c.lineTo(150, h * 0.78); c.lineTo(150, h * 0.7); c.lineTo(175, h * 0.7); c.lineTo(175, h * 0.82); c.lineTo(w, h * 0.82); c.lineTo(w, h); c.fill();
  });
}
export function mosaicTex() {
  return canvasTex(1024, 1024, (c, w, h) => {
    const S = 6;
    for (let y = 0; y < h; y += S) for (let x = 0; x < w; x += S) { c.fillStyle = shade('#ece2cf', rnd(-0.06, 0.03)); c.fillRect(x, y, S - 1, S - 1); }
    c.strokeStyle = '#1b1715'; c.lineWidth = 10; c.lineCap = 'square';
    const key = (x, y, s) => { c.beginPath(); c.moveTo(x, y + s); c.lineTo(x, y); c.lineTo(x + s * 0.8, y); c.lineTo(x + s * 0.8, y + s * 0.6); c.lineTo(x + s * 0.3, y + s * 0.6); c.lineTo(x + s * 0.3, y + s * 0.3); c.stroke(); };
    for (let x = 40; x < w - 60; x += 64) { key(x, 36, 52); key(x, h - 92, 52); }
    c.save(); c.translate(w / 2, h / 2);
    c.fillStyle = '#1b1715'; c.beginPath(); c.arc(0, 0, 150, 0, 7); c.fill();
    c.fillStyle = '#ece2cf'; c.beginPath(); c.arc(0, 0, 134, 0, 7); c.fill();
    for (let k = 0; k < 16; k++) { c.rotate((Math.PI * 2) / 16); c.fillStyle = k % 2 ? '#9c2a1f' : '#1b1715'; c.beginPath(); c.moveTo(0, 0); c.lineTo(120, -18); c.lineTo(120, 18); c.closePath(); c.fill(); }
    c.restore();
  });
}
export function pompeianTex() {
  return canvasTex(1024, 512, (c, w, h) => {
    c.fillStyle = '#9c2a1f'; c.fillRect(0, 0, w, h);
    softBlob(c, w * 0.3, h * 0.4, 260, 'rgba(255,120,80,.12)'); softBlob(c, w * 0.75, h * 0.5, 260, 'rgba(80,10,0,.18)');
    c.fillStyle = '#efe6cf'; c.fillRect(0, 0, w, h * 0.12);
    c.strokeStyle = '#4a7a4a'; c.lineWidth = 6; c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, h * 0.06 + Math.sin(x / 40) * 10); c.stroke();
    c.fillStyle = '#1c1512'; c.fillRect(0, h * 0.76, w, h * 0.24);
    c.fillStyle = '#d8b04a'; c.fillRect(0, h * 0.755, w, 4); c.fillRect(0, h * 0.12, w, 4);
    [0, 0.5].forEach((o) => {
      c.fillStyle = '#1c1512'; c.fillRect(w * (o + 0.0), h * 0.12, w * 0.04, h * 0.64);
      c.strokeStyle = '#d8b04a'; c.lineWidth = 2; c.strokeRect(w * (o + 0.08), h * 0.2, w * 0.34, h * 0.48);
      c.fillStyle = '#efe6cf'; c.beginPath(); c.ellipse(w * (o + 0.25), h * 0.44, 22, 30, 0, 0, 7); c.fill();
      c.fillStyle = '#2a4a3a'; c.beginPath(); c.moveTo(w * (o + 0.25) - 26, h * 0.5); c.quadraticCurveTo(w * (o + 0.25), h * 0.36, w * (o + 0.25) + 26, h * 0.5); c.fill();
    });
    speckle(c, w, h, 9000, 'rgba(0,0,0,', 'rgba(255,220,200,', 0.06);
  }, [2, 1]);
}
export function waterTex() {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#3a7a9a'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(220,245,255,.35)'; c.lineWidth = 2;
    for (let i = 0; i < 26; i++) { const y = rnd(0, h); c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin(x / 18 + i) * 4); c.stroke(); }
  }, [2, 2]);
}
export function gardenTex() {
  return canvasTex(512, 512, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#cfe4f4'); gr.addColorStop(0.5, '#e8efe0'); gr.addColorStop(1, '#a8a088'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) softBlob(c, rnd(0, w), rnd(h * 0.45, h * 0.8), rnd(40, 80), 'rgba(60,110,50,.7)');
    c.fillStyle = '#f2ece0'; for (let x = 30; x < w; x += 110) c.fillRect(x, h * 0.18, 22, h * 0.6);
    c.fillStyle = '#c8b898'; c.fillRect(0, h * 0.15, w, 18);
  });
}
export function larariumTex() {
  return canvasTex(256, 360, (c, w, h) => {
    c.fillStyle = '#b8402a'; c.fillRect(0, 0, w, h); softBlob(c, w / 2, h * 0.7, 160, 'rgba(255,200,120,.35)');
    c.strokeStyle = '#2f5a2a'; c.lineWidth = 9; c.lineCap = 'round';
    [-1, 1].forEach((s) => { c.beginPath(); for (let k = 0; k <= 30; k++) { const y = h * 0.9 - k * 7; c.lineTo(w / 2 + s * (60 + Math.sin(k * 0.6) * 22), y); } c.stroke(); });
    c.fillStyle = '#efe6cf'; c.beginPath(); c.arc(w / 2, h * 0.3, 18, 0, 7); c.fill(); c.fillRect(w / 2 - 14, h * 0.34, 28, 60);
  });
}
export function damaskTex() {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#7a1a1c'; c.fillRect(0, 0, w, h);
    const motif = (x, y) => { c.fillStyle = 'rgba(40,0,6,.45)'; c.beginPath(); c.ellipse(x, y, 22, 36, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(170,50,50,.35)'; c.beginPath(); c.ellipse(x, y, 10, 18, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(40,0,6,.4)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 30, y + 40); c.quadraticCurveTo(x, y + 20, x + 30, y + 40); c.stroke(); };
    for (const [x, y] of [[64, 64], [192, 64], [0, 192], [128, 192], [256, 192]]) motif(x, y);
    speckle(c, w, h, 3000, 'rgba(0,0,0,', 'rgba(255,200,200,', 0.05);
  }, [7, 3]);
}
export function wallpaperTex() {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#1e2642'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(160,180,230,.06)'; c.lineWidth = 2;
    for (let k = -4; k <= 4; k++) { c.beginPath(); c.moveTo(k * 64, 0); c.lineTo(k * 64 + h, h); c.stroke(); c.beginPath(); c.moveTo(k * 64 + h, 0); c.lineTo(k * 64, h); c.stroke(); }
    c.fillStyle = 'rgba(180,200,240,.07)'; for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { c.beginPath(); c.arc(x + 32, y + 32, 5, 0, 7); c.fill(); }
  }, [6, 3]);
}
export function panelTex() {
  return canvasTex(512, 256, (c, w, h) => {
    c.fillStyle = '#b7c1bc'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = 3; for (let x = 0; x <= w; x += 128) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    c.fillStyle = 'rgba(0,0,0,.05)'; for (let y = 6; y < h; y += 12) for (let x = 6; x < w; x += 12) c.fillRect(x, y, 2, 2);
  }, [4, 1.5]);
}
export function pavingTex() {
  return canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#8a7c62'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) { let x = (y / 64) % 2 ? -40 : 0; while (x < w) { const L = rnd(70, 140); c.fillStyle = shade('#cdbf9e', rnd(-0.1, 0.05)); c.fillRect(x + 3, y + 3, L - 6, 58); x += L; } }
    speckle(c, w, h, 8000, 'rgba(60,40,20,', 'rgba(255,250,230,', 0.1);
  }, [3, 4]);
}
export const sandTex = () => noiseTex('#d4a468', { blobs: [['rgba(150,100,50,.22)', 18, 30, 90], ['rgba(255,230,180,.25)', 18, 30, 90]], extra: (c, w, h) => { c.strokeStyle = 'rgba(120,80,40,.16)'; c.lineWidth = 2; for (let y = 0; y < h; y += 14) { c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin((x / w) * Math.PI * 8 + y) * 3); c.stroke(); } }, speck: [9000, 'rgba(90,60,30,', 'rgba(255,240,210,', 0.12], repeat: [40, 40] });
export const forestFloorTex = () => noiseTex('#1f2618', { blobs: [['rgba(70,50,30,.5)', 26, 20, 60], ['rgba(30,60,30,.5)', 20, 20, 70]], extra: (c, w, h) => { for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${Math.round(rnd(90, 150))},${Math.round(rnd(50, 80))},30,${rnd(0.2, 0.5).toFixed(2)})`; c.beginPath(); c.ellipse(rnd(0, w), rnd(0, h), rnd(3, 7), rnd(1.5, 3), rnd(0, 3), 0, 7); c.fill(); } }, speck: [8000, 'rgba(0,0,0,', 'rgba(160,140,100,', 0.15], repeat: [30, 30] });
export const dirtTex = () => noiseTex('#5a4632', { blobs: [['rgba(30,20,10,.35)', 14, 20, 50], ['rgba(140,110,80,.3)', 14, 20, 50]], speck: [6000, 'rgba(0,0,0,', 'rgba(200,170,130,', 0.18], repeat: [1, 14] });
export const dryGrassTex = () => noiseTex('#7a6e48', { blobs: [['rgba(60,70,30,.4)', 20, 30, 80], ['rgba(170,140,90,.35)', 20, 30, 80]], speck: [9000, 'rgba(40,30,10,', 'rgba(220,200,150,', 0.15], repeat: [50, 50] });
export const shavingsTex = () => noiseTex('#cdb88e', { extra: (c, w, h) => { c.lineWidth = 2; for (let i = 0; i < 900; i++) { c.strokeStyle = `rgba(${Math.round(rnd(120, 200))},${Math.round(rnd(90, 150))},60,${rnd(0.3, 0.6).toFixed(2)})`; const x = rnd(0, w), y = rnd(0, h), r = rnd(3, 8); c.beginPath(); c.arc(x, y, r, rnd(0, 3), rnd(3, 6)); c.stroke(); } }, speck: [6000, 'rgba(60,40,20,', 'rgba(255,240,210,', 0.12], repeat: [24, 24] });
export const plyTex = () => noiseTex('#d8c09a', { extra: (c, w, h) => { c.lineWidth = 2; for (let y = 0; y < h; y += 6) { c.strokeStyle = `rgba(120,80,40,${rnd(0.04, 0.14).toFixed(2)})`; c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + Math.sin(x / 70 + y / 30) * 4); c.stroke(); } }, speck: [3000, 'rgba(60,40,20,', 'rgba(255,240,210,', 0.08] });
