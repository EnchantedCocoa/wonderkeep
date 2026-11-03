// Smoke test: serve the repo, open the game headless, fail on page errors, visit every built world.
// Run: npm test   (page defaults to index.html, falling back to prototype/rabbit-hole-palace.html)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const page = process.env.PAGE || (fs.existsSync(path.join(root, 'index.html')) ? 'index.html' : 'prototype/rabbit-hole-palace.html');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(0);
const base = `http://localhost:${server.address().port}/`;

const localThree = path.join(root, 'node_modules/three/build/three.min.js');
const content = JSON.parse(fs.readFileSync(path.join(root, 'content/questions.json'), 'utf8'));
const worlds = ['root', ...content.dreamWorlds.worlds.filter(w => w.status === 'built').map(w => w.id)];

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })).newPage();
// Serve three r128 locally when installed, so the test also runs offline; drop web fonts.
if (fs.existsSync(localThree)) await p.route('**/three.js/r128/three.min.js', r => r.fulfill({ path: localThree, contentType: 'text/javascript' }));
await p.route('**/fonts.googleapis.com/**', r => r.abort());
await p.route('**/fonts.gstatic.com/**', r => r.abort());
const errors = [];
p.on('pageerror', e => errors.push(e.message));
p.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_FAILED/.test(m.text())) errors.push(m.text()); });

let failed = false;
try {
  await p.goto(base + page, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForFunction(() => window.__palace, null, { timeout: 60000 });
  for (const id of worlds) {
    await p.evaluate(w => window.__palace.visit(w), id);
    await p.waitForTimeout(1200);
    console.log('visited', id, '->', await p.evaluate(() => window.__palace.state().current));
  }
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
} catch (e) { failed = true; console.error('FAIL:', e.message); }
if (errors.length) { failed = true; console.error('Page errors:\n' + errors.join('\n')); }
await browser.close(); server.close();
console.log(failed ? 'SMOKE TEST FAILED' : `SMOKE TEST PASSED (${worlds.length} worlds, ${page})`);
process.exit(failed ? 1 : 0);
