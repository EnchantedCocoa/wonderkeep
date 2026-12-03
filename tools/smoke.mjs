// Smoke test: serve the repo, open the game headless, fail on page errors, visit every built world.
// Run: npm test   (page defaults to index.html, falling back to prototype/rabbit-hole-palace.html)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// the older tests play the dream question's old places (?classic); keepFlow plays the six scenes and the Keep
const page = process.env.PAGE || 'index.html?classic';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(0);
const base = `http://localhost:${server.address().port}/`;

const localThree = path.join(root, 'node_modules/three/build/three.min.js');
const localTone = path.join(root, 'node_modules/tone/build/Tone.js');
const content = JSON.parse(fs.readFileSync(path.join(root, 'content/questions.json'), 'utf8'));
const worlds = content.dreamWorlds.worlds.filter(w => w.status === 'built').map(w => w.id);

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })).newPage();
// Serve three r128 locally when installed, so the test also runs offline; drop web fonts.
if (fs.existsSync(localThree)) await p.route('**/three.js/r128/three.min.js', r => r.fulfill({ path: localThree, contentType: 'text/javascript' }));
if (fs.existsSync(localTone)) await p.route('**/npm/tone@15.1.22/build/Tone.js', r => r.fulfill({ path: localTone, contentType: 'text/javascript' }));
await p.route('**/npm/three@0.128.0/examples/js/**', r => r.fulfill({ path: path.join(root, 'node_modules/three/examples/js', new URL(r.request().url()).pathname.split('/examples/js/')[1]), contentType: 'text/javascript' }));
await p.route('**/fonts.googleapis.com/**', r => r.abort());
await p.addInitScript(() => { window.__wkNoTutorial = true; }); // the tutorial has its own test; elsewhere it would sit over what the tests click
await p.route('**/fonts.gstatic.com/**', r => r.abort());
const errors = [];
let audioFrozen = false; // set by the sound test when headless Chrome's audio clock stands still
p.on('pageerror', e => errors.push(e.message));
p.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_FAILED/.test(m.text())) errors.push(m.text()); });
// waits until a move between worlds has finished, ends any try, and opens the full card (its links, threads and Surface are tested through it)
// clicks a card button even when a painted place hides the card (its threads, links and Surface still work)
const tap = (p, sel) => p.$eval(sel, (b) => b.click());
const settle = async (p, ms = 250) => { await p.waitForTimeout(ms); await p.waitForFunction(() => window.__palace.idle(), null, { timeout: 15000 }); await p.evaluate(() => { window.__palace.finishRoom(); if (window.__palace.mode() === 'burrow') window.__palace.card(true); }); await p.waitForTimeout(150); };

// The four built rooms as painted scenes: finds by keyboard, and each room's try on paper (guess, do it, see your own result, then the reveal).
async function rooms(p) {
  const must = (ok, m) => { if (!ok) throw new Error('rooms: ' + m); };
  const R = () => p.evaluate(() => window.__palace.room());
  const arrive = (id) => p.waitForFunction((id) => window.__palace.idle() && window.__palace.room() && window.__palace.room().world === id, id, { timeout: 15000 });
  const count = (n, of) => p.waitForFunction(([n, of]) => document.querySelector('#sCount').textContent === `${n} of ${of}`, [n, of], { timeout: 12000 });
  const findKey = async (id) => { await p.focus(`#story .glint[data-find="${id}"]`); await p.keyboard.press('Enter'); };
  const openTry = async (id, choice) => { await findKey(id); await p.waitForSelector('#sTry .t-choices .mv', { timeout: 5000 }); await p.click(`#sTry .t-choices .mv >> nth=${choice}`); };
  const written = async () => { await p.waitForSelector('#sTry .mv.dig', { timeout: 30000 }); };
  await p.evaluate(() => window.__palace.resetTo(window.__palace.EMPTY)); await p.waitForTimeout(500);
  // REM: four finds; the clock, turned by its slider, then the reveal
  await p.evaluate(() => window.__palace.enter('rem', 'door')); await arrive('rem'); await p.waitForTimeout(200);
  let r = await R();
  must(r.stage === 'explore' && await p.isVisible('#story') && await p.isHidden('#actions') && await p.isHidden('#hots') && (await p.$$('#story .glint')).length === 4 && /0 of 4/.test(await p.textContent('#sCount')), 'REM is not a painted scene');
  await findKey('eyes'); await count(1, 4);
  await openTry('clock', 2);
  must(await p.isVisible('#tClockRange') && /11:00 p\.m\./.test(await p.textContent('.t-time')), 'the paper clock');
  await p.$eval('#tClockRange', (x) => { x.value = 300; x.dispatchEvent(new Event('input')); });
  must(/4:00 a\.m\./.test(await p.textContent('.t-time')), 'the clock does not turn: ' + await p.textContent('.t-time'));
  await p.$eval('#tClockRange', (x) => { x.value = 480; x.dispatchEvent(new Event('input')); }); await written();
  must(/Your guess was right/.test(await p.textContent('#tryQ')) && /Toward morning/.test(await p.textContent('#tryBody')), 'the REM reveal');
  await p.click('#sTry .mv.dig'); await count(2, 4);
  for (const id of ['trace', 'body']) { await findKey(id); await p.waitForTimeout(100); }
  await count(4, 4);
  must((await p.$$('#story .door.on')).length === 3, 'REM door words after the page is full');
  // replay: Show me runs the rat to the cheese, then the same cells replay faster in its sleep
  await p.evaluate(() => window.__palace.goTunnel('replay', 'object')); await arrive('replay'); await p.waitForTimeout(200);
  await openTry('maze', 1); await p.click('#sTry .t-show'); await written();
  must(/Your guess was right/.test(await p.textContent('#tryQ')) && /^Your run took \d+ seconds\. Asleep, the same cells fired in the same order in [\d.]+ seconds, about \d+ times faster\./.test(await p.textContent('#sTry .t-note')), 'replay note: ' + await p.textContent('#tryBody'));
  await p.click('#sTry .mv.dig'); await count(1, 5);
  // loci, by keyboard only: Enter leaves each of five things on the route, then the number keys name them
  await p.evaluate(() => window.__palace.goTunnel('loci', 'object')); await arrive('loci'); await p.waitForTimeout(200);
  await openTry('sandal', 2);
  for (let i = 0; i < 5; i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(120); }
  await p.waitForFunction(() => /What did you leave here/.test(document.querySelector('#sTry .t-time').textContent), null, { timeout: 8000 });
  for (const k of ['4', '1', '5', '2', '3']) { await p.keyboard.press(k); await p.waitForTimeout(120); }
  await written();
  must(/^You named 5 of 5 things at their places/.test(await p.textContent('#sTry .t-note')), 'loci note: ' + await p.textContent('#tryBody'));
  await p.click('#sTry .mv.dig'); await count(1, 4);
  // lucid, by keyboard: signal left-right-left-right, then answer eight minus six with two left-rights
  await p.evaluate(() => window.__palace.goTunnel('lucid', 'object')); await arrive('lucid'); await p.waitForTimeout(200);
  await openTry('eyes', 2);
  for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight']) { await p.keyboard.press(k); await p.waitForTimeout(150); }
  await p.waitForFunction(() => /eight minus six/.test(document.querySelector('#sTry .t-time').textContent), null, { timeout: 8000 });
  for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight']) { await p.keyboard.press(k); await p.waitForTimeout(150); }
  await p.click('#sTry [data-done]'); await written();
  must(/answered with 2 left-right swings, which is right/.test(await p.textContent('#sTry .t-note')), 'lucid note: ' + await p.textContent('#tryBody'));
  await p.click('#sTry .mv.dig'); await count(1, 5);
  // a place with a painting opens as a storybook scene: no page, no card, no buttons; glints, the Rabbit and the journal
  await p.evaluate(() => window.__palace.visit('paralysis')); await p.waitForFunction(() => window.__palace.idle(), null, { timeout: 15000 }); await p.waitForTimeout(300);
  r = await R();
  must(r.world === 'paralysis' && await p.isVisible('#story') && await p.isHidden('#page') && await p.isHidden('#actions') && (await p.$$('#story .glint')).length === 4 && await p.isVisible('#sBook'), 'paralysis is not a storybook scene');
  await p.evaluate(() => window.__palace.card(true));
  // film is the default look; each quality tier turns the right passes on and off
  const tiers = await p.evaluate(() => ['high', 'medium', 'low'].map((t) => { window.__palace.setQuality(t); return window.__palace.post(); }));
  must(tiers[0].look === 'film', 'the default look is ' + tiers[0].look);
  must(tiers[0].dof && tiers[0].bloom && !tiers[1].dof && tiers[1].bloom && !tiers[2].on && !tiers[2].bloom, 'quality tiers: ' + JSON.stringify(tiers));
  await p.evaluate(() => window.__palace.setQuality('high', false));
  console.log('rooms ok: REM, replay, loci and lucid as painted scenes, each try on paper; paralysis; quality tiers');
}

// A painted place: glints by keyboard write lines into the journal, door words appear once their line is found,
// the journal keeps the page, lists every way on and opens the fork; Escape and J open and close it.
async function storyFlow(p) {
  const must = (ok, m) => { if (!ok) throw new Error('story: ' + m); };
  const arrive = (id) => p.waitForFunction((id) => window.__palace.idle() && window.__palace.room() && window.__palace.room().world === id, id, { timeout: 15000 });
  await p.evaluate(() => window.__palace.resetTo(window.__palace.EMPTY)); await p.waitForTimeout(500);
  await p.evaluate(() => window.__palace.enter('cats', 'door')); await arrive('cats'); await p.waitForTimeout(300);
  must(await p.isVisible('#panoCanvas'), 'the lab is not a 360 degree room');
  must(await p.isVisible('#story') && (await p.$$('#story .glint')).length === 3 && /0 of 3/.test(await p.textContent('#sCount')), 'arriving at cats');
  must(await p.$eval('#story .door[data-to="paralysis"]', (d) => getComputedStyle(d).visibility) === 'hidden', 'a door word shows before its line is found');
  await p.focus('#story .glint[data-find="cat"]'); await p.keyboard.press('Enter');
  await p.waitForFunction(() => /1 of 3/.test(document.querySelector('#sCount').textContent), null, { timeout: 8000 });
  must(await p.$eval('#story .door[data-to="paralysis"]', (d) => d.classList.contains('on')) && /stayed still/.test(await p.textContent('#sLive')), 'the cat line or its door words');
  for (const id of ['trace', 'dials']) { await p.focus(`#story .glint[data-find="${id}"]`); await p.keyboard.press('Enter'); await p.waitForTimeout(150); }
  await p.waitForFunction(() => /3 of 3/.test(document.querySelector('#sCount').textContent), null, { timeout: 12000 });
  await p.keyboard.press('j'); await p.waitForTimeout(200);
  must(await p.isVisible('#sSpread') && (await p.$$('#jLines li:not(.gap)')).length === 3 && (await p.$$('#jLines .w')).length === 2 && /dorsal pons damaged/.test(await p.textContent('#jIdea')) && /iflscience/.test(await p.textContent('#jSrc')), 'the journal when the page is full');
  must((await p.$$('#jWays button')).length === 2, 'every way on');
  await p.click('#jKeep'); await p.waitForTimeout(200);
  must((await p.evaluate(() => window.__palace.state().kept.map((k) => k.world))).join() === 'cats' && await p.isDisabled('#jKeep'), 'the seal does not keep the page');
  await p.keyboard.press('Escape'); await p.waitForTimeout(150); must(await p.isHidden('#sSpread'), 'Escape does not close the journal');
  // dig on from a painted place, and back into it
  await p.keyboard.press('d'); await p.waitForFunction(() => window.__palace.idle() && window.__palace.fork(), null, { timeout: 15000 });
  must(await p.isHidden('#story') && await p.isVisible('#burrow'), 'the fork from a painted place');
  await p.keyboard.press('Escape'); await arrive('cats'); await p.waitForTimeout(200);
  must(await p.isVisible('#story'), 'Back from the fork does not return to the painting');
  // a way on from the journal
  await p.keyboard.press('j'); await p.click('#jWays button[data-to="paralysis"]'); await arrive('paralysis');
  const s = await p.evaluate(() => window.__palace.state());
  must(s.path.join('>') === 'root>cats>paralysis' && (await p.$$('#story .glint')).length === 4 && /0 of 4/.test(await p.textContent('#sCount')), 'following a way: ' + s.path.join('>'));
  // the hall has no painting up
  await p.keyboard.press('h'); await p.waitForFunction(() => window.__palace.idle() && window.__palace.mode() === 'palace', null, { timeout: 15000 });
  must(await p.isHidden('#story'), 'the painting stays up in the hall');
  console.log('story ok: glints by keyboard, lines and door words, journal, seal, ways on, fork and back');
}

// The tutorial on a fresh palace: each step waits for its action, the ring sits on the thing to do, and it ends at the first fork.
async function tutorialFlow(p) {
  const must = (ok, m) => { if (!ok) throw new Error('tutorial: ' + m); };
  const at = (id) => p.waitForFunction((id) => window.__palace.tutorialStep() === id && !document.querySelector('#coach').hidden, id, { timeout: 15000 }).catch(async () => { throw new Error(`tutorial: never reached ${id}; at ${await p.evaluate(() => window.__palace.tutorialStep())}, note hidden: ${await p.isHidden('#coach')}`); });
  await p.evaluate(() => { window.__palace.resetTo(window.__palace.EMPTY); window.__wkNoTutorial = false; window.__palace.replayTutorial(); });
  await at('word'); await p.waitForSelector('#coachRing', { state: 'visible', timeout: 3000 }).catch(() => {});
  must(/Pick the word/.test(await p.textContent('#coachText')) && await p.isVisible('#coachRing') && /Step 1 of 8/.test(await p.textContent('#coachStep')), 'step 1: ' + JSON.stringify([await p.textContent('#coachText'), await p.isVisible('#coachRing'), await p.textContent('#coachStep')]));
  await p.click('#qText .door:nth-of-type(2)'); await at('place');
  await p.click('#qWorlds .thread[data-to="cats"]'); await at('lantern');
  await p.click('#coachNext'); await at('find');
  await p.focus('#story .glint[data-find="cat"]'); await p.keyboard.press('Enter'); await at('book');
  await p.keyboard.press('j'); await at('journal');
  await p.keyboard.press('Escape'); await at('on');
  await p.keyboard.press('d'); await at('fork'); await p.waitForFunction(() => window.__palace.idle(), null, { timeout: 15000 });
  await p.focus('.hot-branch'); await p.keyboard.press('Enter');
  await p.waitForFunction(() => window.__palace.state().coach === 'done', null, { timeout: 15000 });
  // jumping into the hole, ahead of the tutorial, picks it up again in the place
  await p.waitForFunction(() => window.__palace.idle(), null, { timeout: 15000 }); await p.evaluate(() => { window.__palace.home(); }); await p.waitForFunction(() => window.__palace.idle() && window.__palace.mode() === 'palace', null, { timeout: 15000 });
  await p.evaluate(() => window.__palace.replayTutorial()); await at('word');
  await p.evaluate(() => window.__palace.jumpIn()); await at('lantern');
  // Skip ends it at once, and it stays ended
  await p.click('#coachSkip'); must(await p.isHidden('#coach') && (await p.evaluate(() => window.__palace.state().coach)) === 'done', 'skip');
  await p.evaluate(() => { window.__wkNoTutorial = true; });
  console.log('tutorial ok: eight steps, each waiting for its action; skip');
}

// The fork between places: every tunnel from here with its question; a tunnel by click or keyboard, Back to the place,
// the burrow growing with each dive, and a passed-up branch on it that still leads somewhere.
async function forkFlow(p) {
  const must = (ok, m) => { if (!ok) throw new Error('fork: ' + m); };
  const F = () => p.evaluate(() => window.__palace.fork());
  const arrive = () => p.waitForFunction(() => window.__palace.idle() && window.__palace.room() && window.__palace.room().stage === 'explore', null, { timeout: 15000 });
  const forked = () => p.waitForFunction(() => window.__palace.idle() && window.__palace.fork(), null, { timeout: 15000 });
  await p.evaluate(() => window.__palace.resetTo(window.__palace.EMPTY)); await p.waitForTimeout(500);
  await p.evaluate(() => window.__palace.enter('rem', 'door')); await arrive();
  await p.keyboard.press('d'); await forked();
  let f = await F(); const th = await p.evaluate(() => window.__palace.content.threadsOf('rem').map((t) => t.to));
  must(f.from === 'rem' && f.branches.length === th.length && th.every((to) => f.branches.includes(to)), 'branches: ' + JSON.stringify(f));
  must((await p.$$('.hot-branch')).length === th.length && /Deeper/i.test(await p.textContent('.hot[data-spot="branch:paralysis"]')), 'tunnel labels');
  must(await p.isVisible('#burrow') && await p.isHidden('#page') && (await p.$$('#burrowSvg .bn.stub.ahead')).length === th.length, 'the burrow in the fork');
  must(/Back to REM sleep/.test(await p.textContent('#btnPrev')), 'no way back to the place');
  // Escape goes back into the place; D digs on again; a tunnel by keyboard
  await p.keyboard.press('Escape'); await arrive();
  must(!(await F()) && (await p.evaluate(() => window.__palace.state().current)) === 'rem', 'Escape in the fork');
  await p.keyboard.press('d'); await forked();
  await p.focus('.hot[data-spot="branch:cats"]'); await p.keyboard.press('Enter'); await arrive();
  let s = await p.evaluate(() => window.__palace.state());
  must(s.current === 'cats' && s.path.join('>') === 'root>rem>cats' && s.dug.cats === 'rem' && s.dug.rem === 'root', 'into cats: ' + JSON.stringify([s.path, s.dug]));
  // the next fork (cats is a painted place, so D digs on): the burrow shows rem above cats, and rem's other branches still lit
  await p.keyboard.press('d'); await forked();
  const stubs = await p.$$eval('#burrowSvg .bn.stub', (g) => g.map((x) => x.getAttribute('aria-label')));
  must(stubs.some((l) => /^Passed up: /.test(l)) && stubs.some((l) => /^A tunnel from here/.test(l)) && (await p.$$('#burrowSvg .bn.seen')).length === 1, 'burrow after a dive: ' + JSON.stringify(stubs));
  // a passed-up branch travels, with the path through the place it hangs from
  await p.click('#burrowSvg .bn.stub:not(.ahead) >> nth=0'); await arrive();
  s = await p.evaluate(() => window.__palace.state());
  must(s.path.length === 3 && s.path[1] === 'rem' && s.dug[s.current] === 'rem', 'a passed-up branch: ' + JSON.stringify([s.path, s.dug]));
  console.log('fork ok: tunnels with questions, Escape and D, keyboard, burrow with passed-up branches that travel');
}

// The trail as palace, by real clicks: keep three places in a sentence each, see them as doorways,
// walk them (typed recall, cue ladder, confidence, key-point ticks, connect question), then reload.
async function flow(p) {
  const must = (ok, m) => { if (!ok) throw new Error('keep: ' + m); };
  const S = () => p.evaluate(() => window.__palace.state());
  const R = () => p.evaluate(() => window.__palace.recall());
  const doors = () => p.evaluate(() => window.__palace.doorways());
  const wait = (ms) => p.waitForTimeout(ms);
  const SECRET = 'quokkaflute';
  await p.evaluate(() => window.__palace.resetTo(window.__palace.EMPTY)); await wait(800);
  let s = await S(); must(s.v === 3 && !s.kept.length && await p.isDisabled('#btnRecall'), 'reset is not an empty v3 palace');
  await p.click('#qText .door:nth-of-type(2)'); await p.click('#qWorlds .thread[data-to="rem"]'); await settle(p, 600);
  await p.keyboard.press('k'); await wait(300); // one tap, no form
  s = await S(); must(s.kept[0].world === 'rem' && s.kept[0].sentence === '' && await p.isHidden('#keepPanel') && /No line of your own yet/.test(await p.textContent('#keptList')), 'one-tap keep: ' + JSON.stringify(s.kept));
  // the way on is a door in the room; paralysis gets a line through the API (where the hall will write it later), nightmare by one tap
  await tap(p, '#wcThreads .thread[data-to="paralysis"]'); await settle(p, 600);
  await p.evaluate((SECRET) => window.__palace.keep(`a stone on my chest ${SECRET}`), SECRET); await wait(300);
  await p.evaluate(() => window.__palace.goTunnel('nightmare', 'object')); await settle(p, 600); await p.keyboard.press('k'); await wait(300);
  await p.keyboard.press('h'); await wait(3500);
  must((await doors()).map((d) => d.world).join() === 'rem,paralysis,nightmare', 'doorways: ' + JSON.stringify(await doors()));
  must((await p.$$('#keptList li')).length === 3 && !(await p.isDisabled('#btnRecall')), 'the Kept list or the recall button is wrong');
  console.log('keep ok: one-tap keeps, three doorways in order');
  // stop 1: only a number shows; confidence comes before the key points
  await p.click('#btnRecall'); await wait(1600);
  must(/^Doorway 1 of 3$/.test(await p.textContent('#recallTitle')) && !/REM/.test(await p.textContent('#recallPanel')), 'stop 1 shows more than its number');
  must((await doors()).every((d) => d.dark), 'the doorways are not dark during the walk');
  must(await p.isHidden('#kept'), 'the Kept list shows the answers during the walk');
  await p.fill('#recallInput', `eyes moving fast ${SECRET}`); await p.click('#btnCheck'); await wait(300);
  must(await p.isVisible('#conf-sure') && !(await p.$('#pt0')), 'confidence does not come before the key points');
  await p.click('#conf-sure'); await wait(400);
  must(/REM sleep/.test(await p.textContent('#recallTitle')) && (await p.$$('#recallPanel input[type=checkbox]')).length === 3 && !(await doors())[0].dark, 'the reveal of stop 1');
  await p.check('#pt0'); await p.check('#pt1'); await p.click('#btnTicks'); await wait(1600);
  // stop 2: the cue ladder to the top, a wrong answer, then the connect question
  for (let k = 0; k < 3; k++) { await p.click('#btnCue'); await wait(250); }
  const cues = await p.textContent('#recallCues');
  must((await R()).cueLevel === 3 && (await p.$$('#recallCues .cap')).length === 3 && await p.isDisabled('#btnCue') && (await doors())[1].glimpse && /a stone on my chest/.test(cues), 'cue ladder: ' + cues);
  await p.fill('#recallInput', 'banana'); await p.click('#btnCheck'); await wait(200); await p.click('#conf-guessing'); await wait(400);
  await p.click('#btnTicks'); await wait(300);
  must(await p.isVisible('#connectInput'), 'no connect question at stop 2');
  await p.fill('#connectInput', `they both happen in REM ${SECRET}`); await p.click('#btnNext'); await wait(1600);
  // stop 3: pass, then tick the one point anyway
  await p.click('#btnPass'); await wait(400); await p.check('#pt0'); await p.click('#btnTicks'); await wait(300); await p.click('#btnNext'); await wait(1400);
  const done = await p.textContent('#recallPanel');
  must(/3 of 5/.test(done) && /REM sleep: 2 of 3/.test(done) && /Sleep paralysis: 0 of 1/.test(done), 'walk summary: ' + done);
  await p.click('#btnEnd2'); await wait(1400);
  s = await S();
  const walks = Object.fromEntries(s.kept.map((k) => [k.world, k.walks.map((w) => `${w.cueLevel}${w.confidence[0]}${w.points.map((b) => (b ? 'Y' : 'N')).join('')}`).join()]));
  must(walks.rem === '0sYYN' && walks.paralysis === '3gN' && walks.nightmare === '0gY', 'walks: ' + JSON.stringify(walks));
  must(!(await doors()).some((d) => d.dark), 'the doorways stay dark after the walk');
  console.log('recall ok:', JSON.stringify(walks));
  await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__palace, null, { timeout: 60000 }); await wait(1200);
  must(await p.isVisible('#threshold'), 'a return visit does not open at the threshold'); await p.click('#btnEnterQuiet'); await wait(600);
  must(await p.isHidden('#btnSkipIntro') && await p.isHidden('#journal'), 'the intro replays on a return visit');
  s = await S(); must(s.kept.length === 3 && s.kept[0].walks[0].points.join() === 'true,true,false' && (await doors()).length === 3, 'the palace did not survive a reload');
  // nothing due today, all due tomorrow; gold only after every point on two later days
  const day = 864e5;
  const dg = await p.evaluate(async (day) => {
    const P = window.__palace, out = { today: P.due() };
    window.__wkClockOffset = day; out.tomorrow = P.due(); out.welcome = P.welcomeBack(); document.querySelector('#dialog').hidden = true;
    const [rem, par] = P.state().kept, at = (d) => new Date(Date.now() + d * day).toISOString();
    rem.walks.push({ at: at(1), cueLevel: 0, confidence: 'sure', points: [true, true, true] }); out.gold1 = P.gold();
    par.walks.push({ at: at(1), cueLevel: 0, confidence: 'sure', points: [false] }, { at: at(2), cueLevel: 0, confidence: 'sure', points: [false] });
    rem.walks.push({ at: at(2), cueLevel: 0, confidence: 'sure', points: [true, true, false] }); out.gold2 = P.gold();
    rem.walks.push({ at: at(3), cueLevel: 0, confidence: 'sure', points: [true, true, true] }); out.gold3 = P.gold();
    window.__wkClockOffset = 0; return out;
  }, day);
  must(!dg.today.length && dg.tomorrow.length === 3 && dg.welcome && !dg.gold1.length && !dg.gold2.length && dg.gold3.join() === 'rem', 'due and gold: ' + JSON.stringify(dg));
  // palace code: WK3 round trip; a damaged code changes nothing; an old WK2 code is migrated
  const pc = await p.evaluate(async () => {
    const P = window.__palace, s = P.state(), code = await P.encode('WK3', { ...s, settings: undefined, test: undefined });
    const back = await P.readPalaceCode(code), bad = code.slice(0, 20) + (code[20] === 'A' ? 'B' : 'A') + code.slice(21);
    let err = ''; try { await P.readPalaceCode(bad); } catch (e) { err = e.message; }
    const old = await P.encode('WK2', { v: 2, trail: ['root', 'rem'], current: 'rem', placed: [{ world: 'rem', cue: 'eyes', keptAt: '2026-11-01T10:00:00Z', walks: [] }], satchel: [] });
    const fromOld = await P.readPalaceCode(old);
    return { same: JSON.stringify(back.kept) === JSON.stringify(s.kept), err, old: fromOld.v + ':' + fromOld.kept.map((k) => k.world + '=' + k.sentence).join() };
  });
  must(pc.same && /missing or changed/.test(pc.err) && pc.old === '3:rem=eyes', 'palace code: ' + JSON.stringify(pc));
  // v2 saves migrate to v3, and v1 still migrates through v2
  const mg = await p.evaluate(() => {
    const P = window.__palace;
    const v2 = { v: 2, trail: ['root', 'rem', 'replay', 'loci', 'rem'], current: 'loci', hookDone: true, tourDone: true, settings: { muted: true, volume: 0.5, captions: false }, test: null,
      placed: [
        { world: 'replay', prop: 'x', cue: 'the rat runs it again', wing: 'Why', spot: 0, pose: 'on', links: [{ to: 'rem', verb: 'causes' }], keptAt: '2026-11-02T10:00:00Z', walks: [{ at: '2026-11-03T10:00:00Z', cueLevel: 1, confidence: 'think', correct: true }] },
        { world: 'rem', prop: 'y', cue: 'eyes dart', wing: 'we', spot: 0, pose: 'in', links: [], keptAt: '2026-11-03T10:00:00Z', walks: [{ at: '2026-11-04T10:00:00Z', cueLevel: 0, confidence: 'sure', correct: false }] },
      ],
      satchel: [{ world: 'loci', prop: 'z', cue: 'a route through rooms', keptAt: '2026-11-01T10:00:00Z' }] };
    const a = P.migrateV2(v2);
    const b = P.migrateV2(P.migrateV1({ v: 1, trail: ['root', 'rem', 'gone'], current: 'rem', placed: [{ id: 'rem', img: '👁️', cue: 'eyes' }, null, { id: 'gone', img: 'x', cue: '' }], satchel: [{ id: 'surreal', img: '🕰️', cue: 'clocks' }] }));
    return {
      order: a.kept.map((k) => k.world + '=' + k.sentence).join('|'), walks: a.kept.map((k) => k.walks.map((w) => w.points.join('')).join()).join('|'),
      seen: a.seen.join(), keys: Object.keys(a.kept[1]).sort().join(), v: a.v, muted: a.settings.muted, hookDone: a.hookDone,
      v1: b.v + ':' + b.kept.map((k) => k.world + '=' + k.sentence).join(),
    };
  });
  must(mg.v === 3 && mg.order === 'loci=a route through rooms|replay=the rat runs it again|rem=eyes dart' && mg.walks === '|truetruetrue|falsefalsefalse' &&
    mg.seen === 'rem,replay,loci' && mg.keys === 'keptAt,sentence,walks,world' && mg.muted && mg.hookDone && mg.v1 === '3:rem=eyes,surreal=clocks', 'migrate: ' + JSON.stringify(mg));
  // typed text stays out of the code's counts and the log
  const log = JSON.stringify(await p.evaluate(() => window.__palace.readLog()));
  must(!log.includes(SECRET), 'typed text leaked into the log');
  console.log('codes ok: WK3 round-trips, damaged code refused, WK2 code and v2 and v1 saves migrate');
}

// Test mode: consent first, the timer, a scripted session with one prediction, ratings, and a results code with no typed text.
async function testMode(p) {
  const must = (ok, m) => { if (!ok) throw new Error('test mode: ' + m); };
  const wait = (ms) => p.waitForTimeout(ms);
  await p.evaluate(() => localStorage.clear());
  await p.goto(base + page + (page.includes('?') ? '&' : '?') + 'test', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__palace, null, { timeout: 60000 }); await wait(900);
  must(/Before you start/.test(await p.textContent('#dialogTitle')), 'consent is not first');
  await p.fill('#testerCode', 't99'); await p.click('#btnConsent'); await wait(300);
  must(await p.isVisible('#threshold'), 'the threshold does not follow consent'); await p.click('#btnEnterQuiet'); await wait(1000);
  must(await p.isHidden('#btnSkipIntro'), 'skip shows before 0:05'); await wait(4800);
  must(await p.isVisible('#btnSkipIntro'), 'skip is not there at 0:05'); await p.click('#btnSkipIntro'); await wait(800);
  must(await p.isVisible('#shelf'), 'skipping the intro does not open the shelf');
  must(/^Explore · (9|10):\d\d left/.test(await p.textContent('#timerText')), 'timer: ' + await p.textContent('#timerText'));
  const SECRET = 'zebracorn';
  await p.evaluate(async (SECRET) => {
    const P = window.__palace, w = async (ms) => { await new Promise((r) => setTimeout(r, ms)); while (!P.idle()) await new Promise((r) => setTimeout(r, 100)); };
    document.querySelector('#qText .door').click(); P.enter('replay', 'door'); await w(400);
    while (!P.room() || P.room().stage !== 'explore') await new Promise((r) => setTimeout(r, 100));
    P.startTry(); P.choose(0); P.finishRoom(); // the try is optional; this tester takes it and guesses wrong
    P.keep(`${SECRET} rat`); P.goTunnel('loci', 'object'); await w(400); P.finishRoom(); P.keep(`${SECRET} column here`);
    P.goTunnel('temples', 'object'); await w(400); P.back(); await w(400);
  }, SECRET);
  must(/2 of 4 ideas kept/.test(await p.textContent('#timerText')), 'timer count: ' + await p.textContent('#timerText'));
  await p.click('#timerGo'); await wait(3500);
  must(await p.isVisible('#recallPanel') && /^Recall walk/.test(await p.textContent('#timerText')), 'the timer does not start the recall walk');
  await p.fill('#recallInput', `${SECRET} answer`); await p.click('#btnCheck'); await wait(200); await p.click('#conf-think'); await wait(300);
  await p.check('#pt0'); await p.click('#btnTicks'); await wait(1500);
  await p.fill('#recallInput', `${SECRET} answer`); await p.click('#btnCheck'); await wait(200); await p.click('#conf-think'); await wait(300);
  await p.check('#pt0'); await p.check('#pt1'); await p.click('#btnTicks'); await wait(300);
  await p.fill('#connectInput', `${SECRET} link`); await p.click('#btnNext'); await wait(800);
  await p.click('#btnEnd2'); await wait(800);
  must(/ratings/.test(await p.textContent('#dialogTitle')), 'ratings do not follow the walk');
  for (const [q, v] of [[0, 4], [1, 3], [2, 2], [3, 5]]) await p.check(`#r${q}v${v}`);
  await p.click('#btnRatings'); await wait(800);
  const code = await p.inputValue('#resultsCode');
  must(code.startsWith('WR2-'), 'the results code is not WR2');
  const r = await p.evaluate((c) => window.__palace.decode(c, 'WR2'), code);
  const log = JSON.stringify(await p.evaluate(() => window.__palace.readLog()));
  must(r.v === 2 && r.hook.skipped === true && r.hook.firstChoiceSec >= 6, 'hook: ' + JSON.stringify(r.hook));
  must(r.code === 'T99' && r.session === 1 && r.explore.places === 3 && r.explore.backs === 1 && r.explore.words.includes('Why') && r.explore.threads.sideways === 1 && r.explore.threads.leap === 1 &&
    r.predict.asked === 1 && r.predict.correct === 0 && r.keep.kept === 2 && r.keep.words.join() === '2,3' &&
    r.recall.items === 2 && r.recall.points === 5 && r.recall.recalled === 3 && r.recall.cueLevels.join() === '0,0' && r.recall.confidence.join() === 'think,think' && r.ratings.join() === '4,3,2,5', 'results: ' + JSON.stringify(r));
  must(!code.includes(SECRET) && !JSON.stringify(r).includes(SECRET) && !log.includes(SECRET), 'typed text leaked into the code or log');
  const preds = (await p.evaluate(() => window.__palace.readLog())).filter((e) => e.e === 'predict');
  must(preds.length === 1 && preds[0].world === 'replay' && preds[0].choice === 0 && preds[0].correct === false, 'predict log: ' + JSON.stringify(preds));
  console.log('test mode ok:', JSON.stringify(r));
}

// The lite hook: threshold, the cutscene (skipped here), the journal, the shelf, the first choice.
async function hookFlow(p) {
  const must = (ok, m) => { if (!ok) throw new Error('hook: ' + m); };
  await p.evaluate(() => localStorage.clear());
  await p.goto(base + page, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__palace, null, { timeout: 60000 }); await p.waitForTimeout(800);
  must(await p.isVisible('#btnEnter') && await p.isVisible('#btnEnterQuiet'), 'no threshold');
  await p.click('#btnEnterQuiet'); await p.waitForTimeout(1500);
  must(await p.evaluate(() => [...document.querySelectorAll('#app .actions button')].length === 0), 'buttons show during the intro');
  await p.evaluate(() => window.__palace.skipHook()); await p.waitForTimeout(600);
  must(await p.isVisible('#shelf') && /keep\?/.test(await p.textContent('#journal')), 'the shelf and the journal line do not follow the cutscene');
  const n = await p.$$eval('#shelfList button', (b) => [b.length, b.filter((x) => x.disabled).length]);
  must(n[0] === 14 && n[1] === 0 && await p.$$eval('#shelfList button.current', (b) => b.length) === 1, 'shelf: ' + n);
  await p.click('#shelfList button.current'); await settle(p, 600);
  const s = await p.evaluate(() => ({ mode: window.__palace.mode(), cur: window.__palace.state().current, done: window.__palace.state().hookDone }));
  must(s.mode === 'palace' && s.cur === 'root' && s.done && await p.isVisible('#hallQuestion') && await p.isHidden('#shelf'), 'first choice: ' + JSON.stringify(s));
  console.log('hook ok: threshold, cutscene, journal, shelf, first choice');
  // Change question: a button in the Keep's bar, and More -> Change question from inside a world goes up to the Keep and opens the shelf
  must(await p.isVisible('#btnShelf'), 'no Change question button in the Keep');
  await p.click('#btnShelf'); await settle(p, 400); must(await p.isVisible('#shelf'), 'the Keep button does not open the shelf');
  await p.click('#shelfList button.current'); await settle(p, 400);
  await p.evaluate(() => window.__palace.visit('rem')); await p.waitForFunction(() => window.__palace.mode() === 'burrow' && window.__palace.idle(), null, { timeout: 20000 });
  await p.evaluate(() => document.querySelector('#mShelf').click()); // a room's opening hides the bar for a moment; the menu item itself is what is tested
  await p.waitForFunction(() => window.__palace.mode() === 'palace' && !document.querySelector('#shelf').hidden, null, { timeout: 20000 }).catch(() => {});
  must(await p.isVisible('#shelf'), 'More -> Change question from a world does not reach the shelf');
  await p.click('#shelfList button.current'); await settle(p, 400);
  console.log('change question ok: Keep button, and from a world through More');
}

// the rabbit hole in the floor: pointing at it says what it does, clicking it falls into the nearest unseen place
async function holeFlow(p) {
  const must = (ok, m) => { if (!ok) throw new Error('hole: ' + m); };
  await p.evaluate(() => { const P = window.__palace; P.resetTo(P.EMPTY); P.visit('root'); });
  await p.waitForFunction(() => window.__palace.mode() === 'palace' && window.__palace.idle(), null, { timeout: 20000 }); await p.waitForTimeout(1200);
  const want = await p.evaluate(() => window.__palace.nearestUnseen()), at = await p.evaluate(() => window.__palace.toScreen([0, 0.05, 0]));
  await p.mouse.move(at.x, at.y); await p.waitForTimeout(200);
  must(/rabbit hole/.test(await p.textContent('#tip')), 'no tooltip over the hole: ' + await p.textContent('#tip'));
  await p.mouse.click(at.x, at.y);
  await p.waitForFunction((w) => window.__palace.mode() === 'burrow' && window.__palace.state().current === w && window.__palace.idle(), want, { timeout: 20000 });
  await p.evaluate(() => window.__palace.visit('root')); await p.waitForFunction(() => window.__palace.mode() === 'palace' && window.__palace.idle(), null, { timeout: 20000 });
  console.log('hole ok: tooltip, click falls into', want);
}

// a door between questions: the card shows it, and taking it opens the other question's hall and falls into its place
async function acrossFlow(p) {
  const must = (ok, m) => { if (!ok) throw new Error('across: ' + m); };
  const bank = JSON.parse(fs.readFileSync(path.join(root, 'content/questions.json'), 'utf8')).questions;
  const from = bank.map((q) => q.id).find((id) => id !== 'dream' && fs.existsSync(path.join(root, 'content/questions', `${id}.json`)) && JSON.parse(fs.readFileSync(path.join(root, 'content/questions', `${id}.json`), 'utf8')).places.some((x) => x.across));
  if (!from) { console.log('across: no door between questions yet'); return; }
  const place = JSON.parse(fs.readFileSync(path.join(root, 'content/questions', `${from}.json`), 'utf8')).places.find((x) => x.across), a = place.across;
  await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await p.goto(base + page + (page.includes('?') ? '&' : '?') + 'q=' + from, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__palace, null, { timeout: 60000 });
  await p.click('#btnEnterQuiet'); await p.waitForTimeout(600); await p.evaluate(() => { window.__palace.skipHook(); window.__palace.endHook(true); }); await p.waitForTimeout(400);
  await p.evaluate((w) => window.__palace.visit(w), place.id); await p.waitForFunction((w) => window.__palace.mode() === 'burrow' && window.__palace.state().current === w && window.__palace.idle(), place.id, { timeout: 20000 });
  await p.evaluate(() => window.__palace.card(true)); await p.waitForTimeout(300);
  const btn = '#wcThreads .thread.across';
  must(await p.isVisible(btn), `${place.id}: no door to ${a.q} on the card`);
  must((await p.textContent(btn)).includes(a.tease), `${place.id}: the door does not show ${a.to}'s tease`);
  await Promise.all([p.waitForNavigation(), p.click(btn)]);
  await p.waitForFunction(() => window.__palace, null, { timeout: 60000 });
  await p.click('#btnEnterQuiet');
  await p.waitForFunction(([q, w]) => window.__palace.state().question === q && window.__palace.mode() === 'burrow' && window.__palace.state().current === w && window.__palace.idle(), [a.q, a.to], { timeout: 20000 });
  await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  console.log(`across ok: ${from}/${place.id} -> ${a.q}/${a.to}, fell in`);
}

// every other question: picking it on the shelf reloads into its hall with its door words lit, and one place under each word opens
async function questions(p) {
  const must = (ok, m) => { if (!ok) throw new Error('questions: ' + m); };
  const bank = JSON.parse(fs.readFileSync(path.join(root, 'content/questions.json'), 'utf8')).questions.filter((q) => q.id !== 'dream');
  const ready = bank.filter((q) => fs.existsSync(path.join(root, 'content/questions', `${q.id}.json`)));
  for (const [k, q] of ready.entries()) {
    if (k === 0) { // the first one through the shelf itself, after the intro
      await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
      await p.goto(base + page, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__palace, null, { timeout: 60000 });
      await p.click('#btnEnterQuiet'); await p.waitForTimeout(1200); await p.evaluate(() => window.__palace.skipHook()); await p.waitForTimeout(400);
      await Promise.all([p.waitForNavigation(), p.click(`#shelfList button:text-is("${q.text}")`)]);
    } else await p.goto(base + page + (page.includes('?') ? '&' : '?') + 'q=' + q.id, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__palace, null, { timeout: 60000 });
    await p.click('#btnEnterQuiet'); await p.waitForTimeout(600);
    if (k > 0) await p.evaluate(() => { window.__palace.skipHook(); window.__palace.endHook(true); });
    await p.waitForTimeout(400);
    const hall = await p.evaluate(() => ({ doors: [...document.querySelectorAll('#qText .door')].map((b) => b.textContent), hook: !!document.querySelector('#app.hooking'), q: window.__palace.state().question }));
    must(!hall.hook, `${q.id}: the intro played again after switching`);
    must(hall.q === q.id && JSON.stringify(hall.doors) === JSON.stringify(q.doors.map((d) => d.word)), `${q.id}: hall doors ${hall.doors}`);
    for (const d of q.doors) {
      const id = await p.evaluate((w) => (window.__palace.content.worldsUnder(w)[0] || {}).id, d.word);
      must(id, `${q.id}: nothing under ${d.word}`);
      await p.evaluate((w) => window.__palace.visit(w), id); await p.waitForFunction((w) => window.__palace.mode() === 'burrow' && window.__palace.state().current === w && window.__palace.idle(), id, { timeout: 20000 });
      await p.evaluate(() => window.__palace.visit('root')); await p.waitForFunction(() => window.__palace.mode() === 'palace' && window.__palace.idle(), null, { timeout: 20000 });
    }
  }
  await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  console.log(`questions ok: ${ready.length} of ${bank.length} open from the shelf or ?q=, each word's place opens`);
}

// Sound: silent until clicked, at most 8 voices and one reverb, ducked under an open card; and it survives Tone.js failing.
async function sound(p) {
  const must = (ok, m) => { if (!ok) throw new Error('sound: ' + m); };
  const st = () => p.evaluate(() => window.__palace.sound());
  must(!(await p.evaluate(() => !!window.Tone)) && !(await st()).ready, 'Tone.js loaded before any click');
  await p.click('#btnEnter'); await p.waitForFunction(() => window.__palace.sound().ready || window.__palace.sound().failed, null, { timeout: 20000 });
  await p.evaluate(() => window.__palace.endHook(true));
  let s = await st(); must(s.ready && s.voices <= 8 && s.reverbs === 1, JSON.stringify(s));
  // headless Chrome's audio clock sometimes stands still (a busy machine, no audio device); then levels never ramp, so only the logic is checked
  const ticking = await p.evaluate(async () => { const a = Tone.now(); await new Promise((r) => setTimeout(r, 400)); return Tone.now() > a; });
  if (!ticking) { audioFrozen = true; console.warn('sound: the audio clock is not running in this browser; level ramps are not checked'); }
  const near = (v, want) => !ticking || Math.abs(v - want) < 0.5;
  // a place opens with its card closed: the room plays in full; opening the card (I) ducks it
  await p.evaluate(() => window.__palace.visit('rem')); await settle(p, 3200); await p.evaluate(() => window.__palace.card(false)); await p.waitForFunction(() => Math.abs(window.__palace.sound().ambienceDb + 4) < 0.5, null, { timeout: 15000 }).catch(() => {});
  s = await st(); must(s.scene === 'rem' && !s.ducked && !s.melodyMuted && near(s.ambienceDb, -4) && near(s.musicDb, -8), 'card closed: ' + JSON.stringify(s));
  await p.keyboard.press('i'); await p.waitForFunction(() => Math.abs(window.__palace.sound().ambienceDb + 14) < 0.5, null, { timeout: 10000 }).catch(() => {}); // the audio clock lags on a busy machine
  s = await st(); must(s.ducked && s.melodyMuted && near(s.ambienceDb, -14) && near(s.musicDb, -18), 'card open: ' + JSON.stringify(s));
  await p.keyboard.press('i'); await p.waitForTimeout(200);
  await p.keyboard.press('n'); await p.waitForTimeout(200);
  must((await p.evaluate(() => window.__palace.state().settings.muted)) && (await p.textContent('#btnSound')) === 'Sound off', 'N does not mute');
  await p.keyboard.press('n');
  await p.waitForFunction(() => window.__palace.sound().musicLoaded, null, { timeout: 15000 }).catch(() => {});
  must((await st()).musicLoaded, 'the background music did not load');
  console.log('sound ok:', JSON.stringify(s));
}

// Navigation: word doors in the hall, typed threads on the card, Back (Esc), Home (H) and the breadcrumb.
async function nav(p) {
  const must = (ok, m) => { if (!ok) throw new Error('nav: ' + m); };
  const cur = () => p.evaluate(() => ({ id: window.__palace.state().current, path: window.__palace.state().path.join('>'), depth: document.querySelector('#depth').textContent, mode: window.__palace.mode() }));
  const live = await p.evaluate(() => Object.keys(window.__palace.content.WORLD));
  await p.evaluate(() => window.__palace.resetTo(window.__palace.EMPTY)); await p.waitForTimeout(900);
  must(await p.isVisible('#hallQuestion') && !(await p.$('#btnDig')), 'the question does not hang in the hall');
  const doors = await p.$$eval('#qText .door', (b) => b.map((x) => x.textContent));
  must(doors.join() === 'Why,we,dream', `doors are ${doors}`);
  await p.focus('#qText .door:nth-of-type(2)');
  must(/^we: /.test(await p.textContent('#qOpens')), 'focusing a door does not show its question');
  await p.hover('#qText .door:nth-of-type(1)');
  must(/^Why: /.test(await p.textContent('#qOpens')), 'hovering a door does not show its question');
  await p.click('#qText .door:nth-of-type(2)');
  const under = await p.$$eval('#qWorlds .thread', (b) => b.map((x) => x.dataset.to));
  must(under.join() === 'rem,paralysis,cats,babies,blind', `worlds under "we" are ${under}`);
  await p.click('#qWorlds .thread[data-to="rem"]'); await settle(p);
  let c = await cur(); must(c.id === 'rem' && c.path === 'root>rem' && c.depth === 'Depth 1', JSON.stringify(c));
  await tap(p, '#wcText .link:has-text("still")'); await settle(p);
  await tap(p, '#wcThreads .thread[data-to="nightmare"]'); await settle(p);
  c = await cur(); must(c.path.split('>').length === 4 && c.depth === 'Depth 3', 'link: ' + JSON.stringify(c));
  await p.keyboard.press('Escape'); await settle(p);
  c = await cur(); must(c.id === 'paralysis' && c.path === 'root>rem>paralysis' && c.depth === 'Depth 2', 'Esc: ' + JSON.stringify(c));
  await tap(p, '#trailList button'); await settle(p, 1200); // the breadcrumb is hidden in a painted place, but still works
  c = await cur(); must(c.id === 'root' && c.path === 'root' && c.mode === 'palace', 'breadcrumb: ' + JSON.stringify(c));
  await p.evaluate(() => window.__palace.visit('lucid')); await p.waitForTimeout(900);
  await p.keyboard.press('h'); await settle(p, 1200);
  c = await cur(); must(c.id === 'root' && c.depth === 'At the question' && c.mode === 'palace', 'H: ' + JSON.stringify(c));
  // Back from depth 1 is the hall too
  await p.evaluate(() => window.__palace.enter('rem', 'door')); await settle(p, 600);
  await p.keyboard.press('Escape'); await settle(p, 1200);
  c = await cur(); must(c.mode === 'palace' && c.id === 'root', 'Back at depth 1: ' + JSON.stringify(c));
  // every room: threads are typed, lead only to places not seen, and each glows; otherwise Surface
  for (const id of live) {
    await p.evaluate((w) => window.__palace.visit(w), id); await settle(p);
    const t = await p.$$eval('#wcThreads .thread:not(.across)', (b) => b.map((x) => [x.dataset.to, x.querySelector('.ty').textContent]));
    const seen = (await p.evaluate(() => window.__palace.state().seen)), glowing = await p.evaluate(() => window.__palace.portals());
    must(t.length <= 3 && t.every(([to, ty]) => live.includes(to) && !seen.includes(to) && /^\S+ (Deeper|Sideways|Leap)$/.test(ty)), `${id} threads ${JSON.stringify(t)}`);
    must(t.length || await p.$('#btnSurface'), `${id}: no door and no Surface`);
    must(!glowing.length, `${id}: objects still glow as doors: ${glowing}`);
  }
  console.log('nav ok: hall doors, threads, links, Back, Home, breadcrumb, depth;', live.length, 'worlds');
}

// The journey: outward-only doors, the "You have been to" line, Surface, the map, and a full run that sees every place once.
async function journey(p) {
  const must = (ok, m) => { if (!ok) throw new Error('journey: ' + m); };
  const wait = (ms) => p.waitForTimeout(ms);
  const P = (fn, arg) => p.evaluate(fn, arg);
  await P(() => window.__palace.resetTo(window.__palace.EMPTY)); await wait(700);
  const all = await P(() => Object.keys(window.__palace.content.WORLD));
  // the hall: each door word lists every place under it, and together they list every place
  const listed = [];
  for (const k of [1, 2, 3]) { await p.click(`#qText .door:nth-of-type(${k})`); listed.push(...await p.$$eval('#qWorlds .thread', (b) => b.map((x) => x.dataset.to))); }
  must([...listed].sort().join() === [...all].sort().join(), 'hall lists ' + listed);
  // a scripted walk: at each leave, nothing leads to a seen place
  await p.click('#qText .door:nth-of-type(2)'); await p.click('#qWorlds .thread[data-to="rem"]'); await settle(p, 600);
  let lines = 0;
  for (const next of ['replay', 'loci', null]) {
    const st = await P(() => { const W = window.__palace, s = W.state(); return { cur: s.current, seen: s.seen, buttons: [...document.querySelectorAll('#wcThreads .thread')].map((b) => b.dataset.to), glowing: W.portals(), been: document.querySelector('#wcBeen').textContent, seenFrom: W.seenFrom(s.current).map((id) => W.content.NODES[id].title) }; });
    must(!st.buttons.some((to) => st.seen.includes(to)) && !st.glowing.some((to) => st.seen.includes(to)), `${st.cur} leads back: ${JSON.stringify(st)}`);
    must(st.seenFrom.every((t) => st.been.includes(t)) && (!st.seenFrom.length || /^You have been to: /.test(st.been)), `${st.cur} been line: ${st.been}`);
    if (st.seenFrom.length) lines++;
    if (next) { await P((n) => window.__palace.goTunnel(n, 'object'), next); await settle(p, 600); }
  }
  must(lines > 0, 'the walk never showed a "You have been to" line');
  // a room whose doors all lead to seen places offers Surface, which opens the map with a place lit
  await P(() => { const W = window.__palace, s = W.state(); W.content.threadsOf('temples').forEach((t) => { if (!s.seen.includes(t.to)) s.seen.push(t.to); }); });
  await P(() => window.__palace.visit('temples')); await settle(p, 600);
  must(await p.$('#btnSurface') && !(await p.$$('#wcThreads .thread')).length && !(await P(() => window.__palace.portals())).length, 'no Surface in a room with no doors left');
  await tap(p, '#btnSurface'); await p.waitForFunction(() => window.__palace.mapOpen() && document.querySelector('#mapSvg .node.suggest'), null, { timeout: 20000 }).catch(() => {}); // the climb is slower on a busy machine
  const sug = await p.$eval('#mapSvg .node.suggest', (n) => [n.dataset.id, n.dataset.state]).catch(() => null);
  must(await P(() => window.__palace.mapOpen()) && await P(() => window.__palace.mode()) === 'palace' && sug && sug[1] !== 'seen', 'Surface: ' + JSON.stringify(sug));
  // map states in the hall: seen places filled, every other place a door from here
  let seen = await P(() => window.__palace.state().seen), nodes = await p.$$eval('#mapSvg .node', (ns) => ns.map((n) => [n.dataset.id, n.dataset.state]));
  must(nodes.length === all.length && nodes.every(([id, s]) => (seen.includes(id) ? s === 'seen' : s === 'next')) && await p.$('#mapSvg .trail') && (await p.$$('#mapList button')).length === all.length, 'hall map: ' + JSON.stringify(nodes));
  // a seen place travels; then in a room, M opens the map with that room's doors as next and the rest dark
  await p.click('#mapSvg .node[data-id="rem"] circle >> nth=-1'); await settle(p, 600);
  let c = await P(() => [window.__palace.mode(), window.__palace.state().path.join('>'), window.__palace.mapOpen()]);
  must(c[0] === 'burrow' && c[1] === 'root>rem' && !c[2], 'map travel: ' + c);
  await p.keyboard.press('m'); await wait(300);
  nodes = await p.$$eval('#mapSvg .node', (ns) => ns.map((n) => [n.dataset.id, n.dataset.state, n.classList.contains('current')]));
  const fromRem = await P(() => window.__palace.content.threadsOf('rem').map((t) => t.to));
  seen = await P(() => window.__palace.state().seen);
  must(await P(() => window.__palace.mapOpen()) && nodes.every(([id, s, cur]) => (seen.includes(id) ? s === 'seen' : fromRem.includes(id) ? s === 'next' : s === 'unseen') && cur === (id === 'rem')), 'room map: ' + JSON.stringify(nodes));
  const dark = nodes.find(([, s]) => s !== 'seen');
  if (dark) { await p.click(`#mapSvg .node[data-id="${dark[0]}"] circle >> nth=-1`); await wait(200); must(/^Not yet seen: /.test(await p.textContent('#mapInfo')) && await P(() => window.__palace.mapOpen()), 'a dark node travelled'); }
  await p.keyboard.press('Escape'); await wait(300);
  c = await P(() => [window.__palace.mapOpen(), window.__palace.state().current]);
  must(!c[0] && c[1] === 'rem', 'Esc on the map: ' + c);
  await p.keyboard.press('m'); await wait(200); await p.keyboard.press('m'); await wait(200);
  must(!(await P(() => window.__palace.mapOpen())), 'M does not close the map');
  // a full run from a fresh palace, using only doors and Surface, sees every place exactly once
  await P(() => window.__palace.resetTo(window.__palace.EMPTY)); await wait(700);
  for (let step = 0; step < 40; step++) {
    const st = await P(() => ({ mode: window.__palace.mode(), seen: window.__palace.state().seen.length, next: window.__palace.nearestUnseen() }));
    if (st.mode === 'palace') {
      if (!st.next) break;
      const word = await P((id) => window.__palace.content.WORLD[id].word, st.next);
      await p.click(`#qText .door:has-text("${word}")`); await p.click(`#qWorlds .thread[data-to="${st.next}"]`); await settle(p, 600);
    } else if ((await p.$$('#wcThreads .thread')).length) { await tap(p, '#wcThreads .thread'); await settle(p, 600); }
    else { await tap(p, '#btnSurface'); await wait(3500); await p.keyboard.press('Escape'); await wait(300); }
  }
  const trail = (await P(() => window.__palace.state().trail)).filter((id) => id !== 'root');
  must(trail.length === all.length && new Set(trail).size === all.length, 'full run trail: ' + trail);
  console.log('journey ok: outward doors, been line, Surface, map states and travel, M and Esc; full run saw', trail.length, 'places once each');
}

// The dream question as six scenes and the Keep: every scene page loads, its end card keeps a thing and opens the next scene, a second trip
// lands at the bottom of the well; back in the Keep, the practice, placing and the recall walk play by keyboard.
async function keepFlow(p) {
  const must = (ok, m) => { if (!ok) throw new Error('keep: ' + m); };
  const J = () => p.evaluate(() => JSON.parse(localStorage.getItem('wonderkeep:journey') || 'null'));
  const data = JSON.parse(fs.readFileSync(path.join(root, 'content/journey.json'), 'utf8'));
  await p.goto(base + 'scenes/sleeplab.html');
  await p.evaluate(() => { localStorage.removeItem('wonderkeep:journey'); localStorage.setItem('wonderkeep:question', 'dream'); const at = new Date().toISOString(), s = JSON.parse(localStorage.getItem('wonderkeep:v3')) || { v: 3, createdAt: at, question: 'dream', trail: ['root'], path: ['root'], current: 'root', seen: [], kept: [], dug: {}, coach: 'done', hookDone: true, pulled: [], settings: { muted: true, volume: 0.8, captions: false }, test: null }; s.hookDone = true; s.current = 'root'; s.path = ['root']; localStorage.setItem('wonderkeep:v3', JSON.stringify(s)); });
  for (const id of data.order) { await p.goto(base + `scenes/${id}.html`); await p.waitForSelector('#start'); await p.waitForTimeout(300); }
  // the sleep lab's night ends: its strip waits for the Keep; a thread opens Jouvet's cats
  await p.goto(base + 'scenes/sleeplab.html'); await p.waitForTimeout(400);
  await p.evaluate(() => { document.querySelector('#intro').hidden = true; window.__lab.finish(); });
  await p.waitForFunction(() => /put it in your Keep/.test(document.querySelector('#climbNote').textContent), null, { timeout: 5000 });
  must(JSON.stringify((await J()).pending) === '["sleeplab"]', 'the strip is not waiting: ' + JSON.stringify(await J()));
  await p.click('.thread[data-to=cats]'); await p.waitForURL(/scenes\/cats\.html$/); await p.waitForSelector('#start'); await p.waitForTimeout(300);
  await p.evaluate(() => { document.querySelector('#intro').hidden = true; window.__cats.finish(); }); await p.waitForTimeout(400);
  must(await p.isVisible('#climb') && (await J()).pending.length === 2, 'cats end card');
  // a second trip down: the doors from the bottom of the well, Jouvet's cats ticked and its two tunnels shown
  await p.goto(base + 'scenes/sleeplab.html?doors'); await p.waitForSelector('.wk-hub');
  const doors = await p.$$eval('.wk-door', (es) => es.map((e) => e.textContent));
  must(doors.length === 5 && doors.some((t) => /flat chin line.*Done/.test(t)) && doors.some((t) => /pounce/.test(t)), 'bottom of the well: ' + doors);
  await p.click('#wkUp'); await p.waitForURL(/index\.html\?q=dream&from=sleeplab/);
  await p.waitForFunction(() => window.__palace && window.__palace.kw() && window.__palace.kw().step === 'intro', null, { timeout: 60000 });
  must(!/from=/.test(p.url()), 'the from= stays in the address');
  // the practice, all by keyboard: Enter on the focused button; pick the second choice, then the right thing on the way back
  const kw = () => p.evaluate(() => window.__palace.kw());
  const until = (f, arg) => p.waitForFunction(f, arg, { timeout: 15000 });
  await until(() => document.activeElement && document.activeElement.id === 'kwGo'); await p.keyboard.press('Enter');
  for (let i = 0; i < 3; i++) {
    await until((i) => window.__palace.kw().step === 'place' && window.__palace.kw().i === i && document.querySelectorAll('.kw-choice:not([disabled])').length === 2 && document.activeElement.classList.contains('kw-choice'), i);
    await p.keyboard.press('Enter'); await until(() => document.activeElement && document.activeElement.id === 'kwNext'); await p.keyboard.press('Enter');
  }
  for (let i = 0; i < 3; i++) {
    await until((i) => window.__palace.kw().step === 'recall' && window.__palace.kw().i === i && document.querySelectorAll('.kw-choice:not([disabled])').length === 3, i);
    await p.click(`.kw-choice >> nth=${i}`); await until(() => document.querySelector('#kwNext')); await p.click('#kwNext');
  }
  await until(() => window.__palace.kw().step === 'result'); must(/26 of 72 words to 62/.test(await p.textContent('#kw')), 'the loci study line');
  await p.click('#kwGo');
  for (const id of ['sleeplab', 'cats']) { await until((o) => document.querySelector('#kwSeen') && document.querySelector('#kwTitle').textContent.toLowerCase().startsWith(o), data.scenes[id].keepsake.object); must((await p.textContent('#kw')).includes(data.scenes[id].keepsake.meaning), 'placing ' + id); await p.click('#kwSeen'); }
  await until(() => document.querySelector('#kwWalkGo')); await p.click('#kwWalkGo');
  // the walk: a wrong thing first at the clock (it comes back at the end), then everything right
  let missed = false, steps = 0;
  while (steps++ < 12) {
    await until(() => { const x = window.__palace.kw(); return x.step === 'done' || (x.step === 'object' && document.querySelectorAll('.kw-choice:not([disabled])').length === 6); });
    const st = await kw(); if (st.step === 'done') break;
    const k = data.scenes[st.scene].keepsake, obj = k.object[0].toUpperCase() + k.object.slice(1);
    if (!missed) { missed = true; await p.click('.kw-choice:not(:text-is("' + obj + '")) >> nth=0'); await until(() => document.querySelector('#kwNext')); must(await p.isVisible('.kw-choice.wrong') && (await p.textContent('#kwFb')).includes(k.meaning), 'a miss shows the picture'); await p.click('#kwNext'); continue; }
    await p.click(`.kw-choice:text-is("${obj}")`);
    await until(() => window.__palace.kw().step === 'meaning' && document.querySelectorAll('.kw-choice').length === 3);
    await p.click(`.kw-choice:text-is("${k.meaning.replace(/"/g, '\\"')}")`); await p.waitForTimeout(1300);
  }
  const j = await J();
  must(j.placed.length === 2 && j.practiced && j.walks.length === 1 && j.walks[0].n === 2 && j.walks[0].first === 1 && !j.pending.length, 'saved walk: ' + JSON.stringify(j));
  await until(() => document.querySelector('#kwDone')); await p.click('#kwDone');
  await until(() => window.__palace.mode() === 'palace' && document.querySelector('#kwJump'));
  await p.evaluate(() => { window.__wkLeave = (u) => { window.__left = u; }; }); await p.click('#kwJump');
  await until(() => window.__left); must(await p.evaluate(() => window.__left) === 'scenes/sleeplab.html?doors', 'the well goes to the sleep lab\'s doors');
  console.log('keep ok: six scene pages, end cards and threads, bottom of the well, practice, placing, recall walk with a miss that comes back, the well');
}

// The five other questions: each scene page loads, finishes and fills its end card from its own journey file; then one of them
// (forget) climbs back to its own Keep, sets both things down on its furniture and walks them, with the decoys in the choices.
const HOOKS = { ebbinghaus: '__ebb', engram: '__engram', tyndall: '__tyndall', mars: '__mars', iridium: '__iridium', drill: '__drill', sledge: '__sledge', north: '__north', tokens: '__tokens', cartouche: '__cartouche' };
async function otherKeeps(p) {
  const must = (ok, m) => { if (!ok) throw new Error('other keeps: ' + m); };
  const until = (f, arg) => p.waitForFunction(f, arg, { timeout: 15000 });
  for (const q of ['forget', 'sky', 'dinosaurs', 'pyramids', 'writing']) {
    const data = JSON.parse(fs.readFileSync(path.join(root, `content/journeys/${q}.json`), 'utf8'));
    await p.goto(base + `scenes/${data.first}.html`); await p.evaluate((q) => localStorage.removeItem('wonderkeep:journey:' + q), q);
    for (const id of data.order) {
      await p.goto(base + `scenes/${id}.html`); await p.waitForSelector('#start'); await p.waitForTimeout(300);
      await p.evaluate((h) => { document.querySelector('#intro').hidden = true; window[h].finish(); }, HOOKS[id]);
      await until(() => document.querySelectorAll('#facts li').length && document.querySelector('#keepLine').textContent.length);
      const card = await p.evaluate(() => ({ facts: document.querySelectorAll('#facts li').length, keep: document.querySelector('#keepLine').textContent }));
      must(card.facts === data.scenes[id].facts.length && card.keep.includes(data.scenes[id].keepsake.object), `${id} end card: ` + JSON.stringify(card));
      if (id === data.order[0]) { await p.evaluate(() => document.querySelector('#wkWays').click()); await until(() => document.querySelectorAll('#wkQs a, #wkQs button').length >= 5); }
    }
    const j = await p.evaluate((q) => JSON.parse(localStorage.getItem('wonderkeep:journey:' + q) || 'null'), q);
    must(j && JSON.stringify(j.pending.slice().sort()) === JSON.stringify(data.order.slice().sort()), `${q} pending: ` + JSON.stringify(j));
  }
  // forget's Keep: placing both things, then the walk
  const data = JSON.parse(fs.readFileSync(path.join(root, 'content/journeys/forget.json'), 'utf8'));
  await p.goto(base + 'index.html?q=forget&from=engram');
  await p.waitForFunction(() => window.__palace && window.__palace.kw() && document.querySelector('#kwSeen'), null, { timeout: 60000 });
  for (const id of data.order) { await until((o) => document.querySelector('#kwSeen') && document.querySelector('#kwTitle').textContent.toLowerCase().startsWith(o), data.scenes[id].keepsake.object); await p.click('#kwSeen'); }
  await until(() => document.querySelector('#kwWalkGo')); await p.click('#kwWalkGo');
  for (let steps = 0; steps < 6; steps++) {
    await until(() => { const x = window.__palace.kw(); return x.step === 'done' || (x.step === 'object' && document.querySelectorAll('.kw-choice:not([disabled])').length >= 2); });
    const st = await p.evaluate(() => window.__palace.kw()); if (st.step === 'done') break;
    must(await p.$$eval('.kw-choice', (es) => es.length) === data.order.length + data.decoys.length, 'the walk offers the decoys too');
    const k = data.scenes[st.scene].keepsake, obj = k.object[0].toUpperCase() + k.object.slice(1);
    await p.click(`.kw-choice:text-is("${obj}")`);
    await until(() => window.__palace.kw().step === 'meaning' && document.querySelectorAll('.kw-choice').length === 3);
    await p.click(`.kw-choice:text-is("${k.meaning.replace(/"/g, '\\"')}")`); await p.waitForTimeout(1300);
  }
  await until(() => document.querySelector('#kwDone')); await p.click('#kwDone');
  await until(() => /how do we forget|forget/i.test(document.querySelector('#kw').textContent));
  const j = await p.evaluate(() => JSON.parse(localStorage.getItem('wonderkeep:journey:forget')));
  must(j.placed.length === 2 && j.walks.length === 1 && j.walks[0].first === 2 && j.why, 'forget saved walk: ' + JSON.stringify(j));
  const dream = await p.evaluate(() => JSON.parse(localStorage.getItem('wonderkeep:journey')));
  must(dream && dream.placed.length === 2, 'the dream Keep is untouched');
  console.log('other keeps ok: ten scene pages and end cards, forget\'s Keep placing and walk with decoys, the why ending, dream untouched');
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
  await sound(p);
  await rooms(p);
  await storyFlow(p);
  await tutorialFlow(p);
  await forkFlow(p);
  await nav(p);
  await journey(p);
  await flow(p);
  await p.unroute('**/npm/tone@15.1.22/build/Tone.js'); await p.route('**/npm/tone@15.1.22/build/Tone.js', r => r.abort());
  await testMode(p);
  await p.click('#btnSound'); await p.waitForFunction(() => window.__palace.sound().failed, null, { timeout: 20000 });
  if ((await p.textContent('#btnSound')) !== 'Sound unavailable') throw new Error('sound: a failed Tone.js load is not shown');
  console.log('sound ok without Tone.js');
  await hookFlow(p);
  await holeFlow(p);
  await questions(p);
  await acrossFlow(p);
  await keepFlow(p);
  await otherKeeps(p);
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
} catch (e) { failed = true; console.error('FAIL:', e.message); }
// with the audio clock stopped every Tone event lands on the same instant, and Tone refuses to schedule them; that says nothing about the game
if (audioFrozen) errors.splice(0, errors.length, ...errors.filter((m) => !/last scheduled time|strictly greater than previous start time/.test(m)));
if (errors.length) { failed = true; console.error('Page errors:\n' + errors.join('\n')); }
await browser.close(); server.close();
console.log(failed ? 'SMOKE TEST FAILED' : `SMOKE TEST PASSED (${worlds.length} worlds, ${page})`);
process.exit(failed ? 1 : 0);
