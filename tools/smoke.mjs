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

// The whole loop by real clicks: dig, follow a portal, keep, climb, place, recall, then reload.
async function flow(p) {
  const log = async (label) => console.log(label, JSON.stringify(await p.evaluate(() => {
    const s = window.__palace.state();
    return { mode: window.__palace.mode(), current: s.current, trail: s.trail.join('>'), satchel: s.satchel.map(k => k.id), placed: s.placed.map(k => k && k.id) };
  })));
  const clickPortal = async (id) => {
    await p.evaluate(() => window.__palace.card(false)); // the card can cover an object
    const at = await p.evaluate(w => window.__palace.portalAt(w), id);
    await p.mouse.move(at.x, at.y); await p.waitForTimeout(500);
    await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(3500);
  };
  await p.evaluate(() => window.__palace.resetTo(window.__palace.EMPTY)); await p.waitForTimeout(800);
  await log('reset');
  await p.click('#btnDig'); await p.waitForTimeout(3500); await log('dig');
  await clickPortal('rem'); await log('portal rem');
  await p.click('#btnKeep'); await p.waitForTimeout(400);
  await p.click('#keepChoices .choice:nth-child(2)'); await p.fill('#keepCue', 'a spiral behind closed eyes');
  await p.click('#keepConfirm'); await p.waitForTimeout(500); await log('keep rem');
  await clickPortal('paralysis'); await log('portal paralysis');
  await p.click('#btnKeep'); await p.waitForTimeout(300); await p.click('#keepConfirm'); await p.waitForTimeout(400);
  await p.click('#btnBack'); await p.waitForTimeout(3000); await log('climb');
  await p.evaluate(() => { window.__palace.place(0); window.__palace.place(1); }); await p.waitForTimeout(800); await log('placed');
  await p.click('#btnRecall'); await p.waitForTimeout(2200); await log('recall start');
  await p.click('#btnReveal'); await p.waitForTimeout(500); await p.click('#btnYes'); await p.waitForTimeout(2200);
  console.log('recall text:', await p.evaluate(() => document.querySelector('#recallText').textContent));
  await p.evaluate(() => window.__palace.endRecall()); await p.waitForTimeout(1500); await log('recall end');
  await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__palace, null, { timeout: 60000 }); await p.waitForTimeout(1200);
  await log('reload');
  const s = await p.evaluate(() => window.__palace.state());
  if (s.placed[0]?.id !== 'rem' || s.placed[0].cue !== 'a spiral behind closed eyes' || s.placed[1]?.id !== 'paralysis') throw new Error('palace did not survive the keep, place and reload loop');
}

// Navigation: word doors on the island, typed threads on the card, Back (Esc), Home (H) and the breadcrumb.
async function nav(p) {
  const must = (ok, m) => { if (!ok) throw new Error('nav: ' + m); };
  const cur = () => p.evaluate(() => ({ id: window.__palace.state().current, path: window.__palace.state().path.join('>'), depth: document.querySelector('#depth').textContent }));
  const live = await p.evaluate(() => Object.keys(window.__palace.content.WORLD));
  await p.evaluate(() => window.__palace.visit('root')); await p.waitForTimeout(900);
  const doors = await p.$$eval('#qText .door', (b) => b.map((x) => x.textContent));
  must(doors.join() === 'Why,we,dream', `doors are ${doors}`);
  await p.focus('#qText .door:nth-of-type(2)');
  must(/^we: /.test(await p.textContent('#qOpens')), 'focusing a door does not show its question');
  await p.hover('#qText .door:nth-of-type(1)');
  must(/^Why: /.test(await p.textContent('#qOpens')), 'hovering a door does not show its question');
  await p.click('#qText .door:nth-of-type(2)');
  const under = await p.$$eval('#qWorlds .thread', (b) => b.map((x) => x.dataset.to));
  must(under.join() === 'rem,paralysis', `worlds under "we" are ${under}`);
  await p.click('#qWorlds .thread[data-to="rem"]'); await p.waitForTimeout(1500);
  let c = await cur(); must(c.id === 'rem' && c.path === 'root>rem' && c.depth === 'Depth 1', JSON.stringify(c));
  await p.click('#wcText .link:has-text("still")'); await p.waitForTimeout(1500);
  await p.click('#wcThreads .thread[data-to="nightmare"]'); await p.waitForTimeout(1500);
  c = await cur(); must(c.path.split('>').length === 4 && c.depth === 'Depth 3', 'link: ' + JSON.stringify(c));
  await p.keyboard.press('Escape'); await p.waitForTimeout(1500);
  c = await cur(); must(c.id === 'paralysis' && c.path === 'root>rem>paralysis' && c.depth === 'Depth 2', 'Esc: ' + JSON.stringify(c));
  await p.click('#trailList button'); await p.waitForTimeout(1500);
  c = await cur(); must(c.id === 'root' && c.path === 'root', 'breadcrumb: ' + JSON.stringify(c));
  await p.evaluate(() => window.__palace.visit('lucid')); await p.waitForTimeout(900);
  await p.keyboard.press('h'); await p.waitForTimeout(1500);
  c = await cur(); must(c.id === 'root' && c.depth === 'At the question', 'H: ' + JSON.stringify(c));
  for (const id of live) {
    await p.evaluate((w) => window.__palace.visit(w), id); await p.waitForTimeout(500);
    const t = await p.$$eval('#wcThreads .thread', (b) => b.map((x) => [x.dataset.to, x.querySelector('.ty').textContent]));
    must(t.length >= 2 && t.every(([to, ty]) => live.includes(to) && /^\S+ (Deeper|Sideways|Leap)$/.test(ty)), `${id} threads ${JSON.stringify(t)}`);
    const glowing = await p.evaluate(() => window.__palace.portals());
    must(t.every(([to]) => glowing.includes(to)), `${id}: a thread has no glowing object (${glowing})`);
  }
  console.log('nav ok: doors, threads, links, Back, Home, breadcrumb, depth;', live.length, 'worlds');
}

let failed = false;
try {
  await p.goto(base + page, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForFunction(() => window.__palace, null, { timeout: 60000 });
  for (const id of worlds) {
    await p.evaluate(w => window.__palace.visit(w), id);
    await p.waitForTimeout(1200);
    console.log('visited', id, '->', await p.evaluate(() => window.__palace.state().current));
    if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, id + '.png'), timeout: 90000 });
  }
  await nav(p);
  await flow(p);
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
} catch (e) { failed = true; console.error('FAIL:', e.message); }
if (errors.length) { failed = true; console.error('Page errors:\n' + errors.join('\n')); }
await browser.close(); server.close();
console.log(failed ? 'SMOKE TEST FAILED' : `SMOKE TEST PASSED (${worlds.length} worlds, ${page})`);
process.exit(failed ? 1 : 0);
