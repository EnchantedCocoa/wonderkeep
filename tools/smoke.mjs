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
const localTone = path.join(root, 'node_modules/tone/build/Tone.js');
const content = JSON.parse(fs.readFileSync(path.join(root, 'content/questions.json'), 'utf8'));
const worlds = ['root', ...content.dreamWorlds.worlds.filter(w => w.status === 'built').map(w => w.id)];

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })).newPage();
// Serve three r128 locally when installed, so the test also runs offline; drop web fonts.
if (fs.existsSync(localThree)) await p.route('**/three.js/r128/three.min.js', r => r.fulfill({ path: localThree, contentType: 'text/javascript' }));
if (fs.existsSync(localTone)) await p.route('**/npm/tone@15.1.22/build/Tone.js', r => r.fulfill({ path: localTone, contentType: 'text/javascript' }));
await p.route('**/npm/three@0.128.0/examples/js/**', r => r.fulfill({ path: path.join(root, 'node_modules/three/examples/js', new URL(r.request().url()).pathname.split('/examples/js/')[1]), contentType: 'text/javascript' }));
await p.route('**/fonts.googleapis.com/**', r => r.abort());
await p.route('**/fonts.gstatic.com/**', r => r.abort());
const errors = [];
// waits until a move between worlds has finished, then skips the room to its leave stage (threads and Keep)
const settle = async (p, ms = 250) => { await p.waitForTimeout(ms); await p.waitForFunction(() => window.__palace.idle(), null, { timeout: 15000 }); await p.evaluate(() => window.__palace.finishRoom()); await p.waitForTimeout(150); };

// Room stages: a hero room asks first, reveals, opens the card at read, and shows the way on only at leave.
async function rooms(p) {
  const must = (ok, m) => { if (!ok) throw new Error('rooms: ' + m); };
  const R = () => p.evaluate(() => window.__palace.room());
  await p.evaluate(() => window.__palace.visit('rem'));
  await p.waitForFunction(() => window.__palace.idle() && window.__palace.room() && window.__palace.room().stage === 'predict', null, { timeout: 15000 });
  must(await p.isHidden('#worldcard') && await p.isDisabled('#btnKeep') && await p.isVisible('#predictPanel'), 'the card or Keep comes before the prediction');
  must((await p.$$('#predictChoices .choice')).length === 3, 'rem does not offer three choices');
  await p.click('#predictChoices .choice:nth-child(3)');
  let r = await R(); must(r.stage === 'see' && r.correct === true, 'after the guess: ' + JSON.stringify(r));
  must(/Toward morning/.test(await p.textContent('#revealTitle')) && /longer than the one before/.test(await p.textContent('#revealText')), 'the reveal text is wrong');
  await p.click('#btnRead');
  r = await R(); must(r.stage === 'read' && await p.isVisible('#worldcard') && await p.isHidden('#wcThreads') && await p.isVisible('#btnContinue') && await p.isDisabled('#btnKeep'), 'read: ' + r.stage);
  await p.waitForFunction(() => window.__palace.sound().ducked, null, { timeout: 5000 }).catch(() => {});
  must((await p.evaluate(() => window.__palace.sound())).ducked, 'the sound does not duck at read');
  await p.click('#btnContinue');
  r = await R(); must(r.stage === 'leave' && await p.isVisible('#wcThreads') && !(await p.isDisabled('#btnKeep')), 'leave: ' + r.stage);
  // a glimpse opens its card at once
  await p.evaluate(() => window.__palace.visit('paralysis')); await p.waitForFunction(() => window.__palace.idle(), null, { timeout: 15000 });
  r = await R(); must(r.world === 'paralysis' && r.stage === 'leave' && await p.isVisible('#worldcard') && await p.isVisible('#wcThreads'), 'glimpse: ' + JSON.stringify(r));
  // hover text is an HTML tooltip at the pointer, not a label in the scene
  await p.evaluate(() => window.__palace.card(false)); await p.waitForTimeout(300);
  const at = await p.evaluate(() => window.__palace.portalAt('nightmare'));
  await p.mouse.move(at.x, at.y); await p.waitForTimeout(400);
  must(await p.isVisible('#tip') && /Leap|Sideways|Deeper/.test(await p.textContent('#tip')), 'no tooltip over a portal');
  await p.mouse.move(5, 360); await p.waitForTimeout(200);
  must(await p.isHidden('#tip'), 'the tooltip stays after the pointer leaves');
  await p.evaluate(() => window.__palace.card(true));
  console.log('rooms ok: predict, see, read, leave; glimpse; tooltip');
}
p.on('pageerror', e => errors.push(e.message));
p.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_FAILED/.test(m.text())) errors.push(m.text()); });

// The Keep and the recall walk, by real clicks: keep with a cue, tour, place in the right wing, pose, link,
// a typed recall walk with the cue ladder, confidence, overrule and link redrawing, then reload.
async function flow(p) {
  const must = (ok, m) => { if (!ok) throw new Error('keep: ' + m); };
  const S = () => p.evaluate(() => window.__palace.state());
  const wait = (ms) => p.waitForTimeout(ms);
  const clickAt = async (at) => { await p.mouse.move(at.x, at.y); await wait(400); await p.mouse.down(); await p.mouse.up(); };
  const clickPortal = async (id) => {
    await p.evaluate(() => window.__palace.card(false)); // the card can cover an object
    await clickAt(await p.evaluate(w => window.__palace.portalAt(w), id)); await settle(p, 600);
  };
  const keepWith = async (cue, prop) => {
    await p.click('#btnKeep'); await wait(300);
    if (prop) await p.click(`#keepChoices .choice:nth-child(${prop})`);
    await p.fill('#keepCue', cue); await p.dispatchEvent('#keepCue', 'input'); await p.click('#keepConfirm'); await wait(400);
  };
  await p.evaluate(() => window.__palace.resetTo(window.__palace.EMPTY)); await wait(800);
  must((await S()).v === 2 && !(await S()).placed.length, 'reset is not an empty v2 palace');
  await p.click('#btnDig'); await wait(3500);
  await clickPortal('rem');
  await p.click('#btnKeep'); await wait(300);
  must(await p.isDisabled('#keepConfirm'), 'keeping is allowed without a cue');
  await p.click('#keepChoices .choice:nth-child(2)');
  await p.fill('#keepCue', 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen'); await p.dispatchEvent('#keepCue', 'input');
  must((await p.textContent('#keepCount')).startsWith('12 of 12'), 'the cue counter does not stop at 12');
  await p.click('#keepConfirm'); await wait(400);
  let s = await S(); must(s.satchel[0].world === 'rem' && s.satchel[0].prop === 'watching-eye' && s.satchel[0].cue.split(' ').length === 12, 'keep rem: ' + JSON.stringify(s.satchel));
  await p.click('#wcThreads .thread[data-to="paralysis"]'); await settle(p); await keepWith('a stone on my chest');
  await p.click('#wcThreads .thread[data-to="nightmare"]'); await settle(p); await keepWith('a horse at the curtain', 1);
  await p.click('#btnBack'); await wait(3500);
  must(!(await p.isHidden('#tourPanel')), 'the lantern tour does not start the first time');
  await wait(2500); await p.click('#tourSkip'); await wait(1200);
  must((await S()).tourDone, 'skipping the tour does not mark it done');
  // rem belongs to the "we" wing: a spot in the "Why" wing refuses it
  await clickAt(await p.evaluate(() => window.__palace.spotAt(2))); await wait(600);
  must(!(await S()).placed.length && /we wing/.test(await p.textContent('#status')), 'a wrong-wing spot took the idea');
  await p.click('#btnPlaceNext'); await wait(1200);
  await p.click('#poseRow button[data-pose="in"]'); await wait(900);
  must(await p.isHidden('#linkPanel'), 'the link step opens with nothing to link to');
  await p.click('#btnPlaceNext'); await wait(1200); await p.click('#poseRow button[data-pose="on"]'); await wait(500);
  await p.selectOption('#linkVerb', 'happens during'); await p.selectOption('#linkTo', 'rem'); await p.click('#linkMake'); await wait(1200);
  await clickAt(await p.evaluate(() => window.__palace.spotAt(9))); await wait(1200);
  await p.click('#poseRow button[data-pose="hanging"]'); await wait(500);
  await p.selectOption('#linkVerb', 'is an example of'); await p.selectOption('#linkTo', 'paralysis'); await p.click('#linkMake'); await wait(1200);
  s = await S();
  const at = Object.fromEntries(s.placed.map((x) => [x.world, `${x.wing}${x.spot}:${x.pose}:${x.links.map((l) => l.verb + '>' + l.to).join()}`]));
  must(at.rem === 'we0:in:' && at.paralysis === 'we1:on:happens during>rem' && at.nightmare === 'dream1:hanging:is an example of>paralysis', 'placed: ' + JSON.stringify(at));
  console.log('keep ok:', JSON.stringify(at));
  // recall walk: nothing is shown before an answer; confidence comes before the reveal
  await p.click('#btnRecall'); await wait(1600);
  must(!/REM/.test(await p.textContent('#recallPanel')), 'stop 1 shows its answer before recall');
  await p.fill('#recallInput', 'eyes moving fast'); await p.click('#btnCheck'); await wait(300);
  must(!/REM/.test(await p.textContent('#recallPanel')) && await p.isVisible('#conf-sure'), 'confidence does not come before the reveal');
  await p.click('#conf-sure'); await wait(500);
  must(/REM sleep/.test(await p.textContent('#recallTitle')) && /counts/.test(await p.textContent('#recallPanel')), 'lenient match missed "eyes moving fast"');
  await p.click('#btnNext'); await wait(1600);
  for (let k = 0; k < 3; k++) { await p.click('#btnCue'); await wait(250); }
  must((await p.$$('#recallCues .cap')).length === 3 && await p.isDisabled('#btnCue') && (await p.evaluate(() => window.__palace.recall().cueLevel)) === 3, 'cue ladder');
  await p.fill('#recallInput', 'banana'); await p.click('#btnCheck'); await wait(200); await p.click('#conf-guessing'); await wait(400);
  must(/doesn't look like/.test(await p.textContent('#recallPanel')), 'banana was scored right');
  await p.click('#btnOverrule'); await wait(200); await p.click('#btnNext'); await wait(1600);
  await p.click('#btnPass'); await wait(400); await p.click('#btnNext'); await wait(1400);
  await p.selectOption('#rdFrom', 'paralysis'); await p.selectOption('#rdTo', 'rem'); await p.click('#btnDraw'); await wait(200);
  await p.click('#btnLinksDone'); await wait(400);
  const done = await p.textContent('#recallPanel');
  must(/2 of 3/.test(done) && /redrew 1 of 2/.test(done), 'walk summary: ' + done);
  await p.click('#btnEnd2'); await wait(1400);
  s = await S();
  const walks = Object.fromEntries(s.placed.map((x) => [x.world, x.walks.map((w) => `${w.cueLevel}${w.confidence[0]}${w.correct ? 'Y' : 'N'}`).join()]));
  must(walks.rem === '0sY' && walks.paralysis === '3gY' && walks.nightmare === '0gN', 'walks: ' + JSON.stringify(walks));
  console.log('recall ok:', JSON.stringify(walks));
  await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__palace, null, { timeout: 60000 }); await wait(1200);
  must(await p.isVisible('#threshold'), 'a return visit does not open at the threshold'); await p.click('#btnEnterQuiet'); await wait(600);
  must(await p.isHidden('#btnSkipIntro') && await p.isHidden('#journal'), 'the intro replays on a return visit');
  s = await S(); must(s.placed.length === 3 && s.placed.find((x) => x.world === 'paralysis').links[0].to === 'rem', 'the Keep did not survive a reload');
  // due ideas a day later, and gold after correct recall on two later days
  const day = 864e5;
  const dg = await p.evaluate(async (day) => {
    const P = window.__palace, out = { today: P.due() };
    window.__wkClockOffset = day; out.tomorrow = P.due(); out.welcome = P.welcomeBack(); document.querySelector('#dialog').hidden = true;
    const rem = P.state().placed.find((x) => x.world === 'rem');
    rem.walks.push({ at: new Date(Date.now() + day).toISOString(), cueLevel: 0, confidence: 'sure', correct: true }); out.gold1 = P.gold();
    rem.walks.push({ at: new Date(Date.now() + 2 * day).toISOString(), cueLevel: 0, confidence: 'sure', correct: true }); out.gold2 = P.gold();
    window.__wkClockOffset = 0; return out;
  }, day);
  must(!dg.today.length && dg.tomorrow.length === 3 && dg.welcome && !dg.gold1.length && dg.gold2.join() === 'rem', 'due and gold: ' + JSON.stringify(dg));
  // palace code round trip; a damaged code changes nothing
  const pc = await p.evaluate(async () => {
    const P = window.__palace, s = P.state(), code = await P.encode('WK2', { placed: s.placed, satchel: s.satchel });
    const back = await P.decode(code, 'WK2'), bad = code.slice(0, 20) + (code[20] === 'A' ? 'B' : 'A') + code.slice(21);
    let err = ''; try { await P.decode(bad, 'WK2'); } catch (e) { err = e.message; }
    return { same: JSON.stringify(back.placed) === JSON.stringify(s.placed), err };
  });
  must(pc.same && /missing or changed/.test(pc.err), 'palace code: ' + JSON.stringify(pc));
  // v1 save migrates as docs/formats.md says
  const mg = await p.evaluate(() => window.__palace.migrate({ v: 1, trail: ['root', 'rem', 'gone'], current: 'rem', placed: [{ id: 'rem', img: '👁️', cue: 'eyes' }, null, { id: 'gone', img: 'x', cue: '' }, { id: 'paralysis', img: '?', cue: 'stone' }, null, null], satchel: [{ id: 'surreal', img: '🕰️', cue: 'clocks' }] }));
  must(mg.v === 2 && mg.trail.join() === 'root,rem' && mg.placed.map((x) => `${x.world}:${x.prop}:${x.wing}${x.spot}:${x.pose}`).join() === 'rem:watching-eye:we0:on,paralysis:stone:we1:on' && mg.satchel[0].prop === 'melting-clock', 'migrate: ' + JSON.stringify(mg));
  console.log('codes ok: palace code round-trips, damaged code refused, v1 migrates');
}

// Test mode: consent first, the timer, a scripted session, ratings, and a results code with no typed text.
async function testMode(p) {
  const must = (ok, m) => { if (!ok) throw new Error('test mode: ' + m); };
  const wait = (ms) => p.waitForTimeout(ms);
  await p.evaluate(() => localStorage.clear());
  await p.goto(base + page + '?test', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__palace, null, { timeout: 60000 }); await wait(900);
  must(/Before you start/.test(await p.textContent('#dialogTitle')), 'consent is not first');
  await p.fill('#testerCode', 't99'); await p.click('#btnConsent'); await wait(300);
  must(await p.isVisible('#threshold'), 'the threshold does not follow consent'); await p.click('#btnEnterQuiet'); await wait(1000);
  must(await p.isHidden('#btnSkipIntro'), 'skip shows before 0:05'); await wait(4800);
  must(await p.isVisible('#btnSkipIntro'), 'skip is not there at 0:05'); await p.click('#btnSkipIntro'); await wait(800);
  must(/^Explore · [78]:\d\d left/.test(await p.textContent('#timerText')), 'timer: ' + await p.textContent('#timerText'));
  const SECRET = 'zebracorn';
  await p.evaluate(async (SECRET) => {
    const P = window.__palace, w = async (ms) => { await new Promise((r) => setTimeout(r, ms)); while (!P.idle()) await new Promise((r) => setTimeout(r, 100)); };
    P.dig(); await w(400); document.querySelector('#qText .door').click(); P.goTunnel('replay', 'door'); await w(400);
    while (!P.room() || P.room().stage !== 'predict') await new Promise((r) => setTimeout(r, 100));
    P.choose(0); P.finishRoom();
    P.keep(1, `${SECRET} rat`); P.goTunnel('loci', 'object'); await w(400); P.keep(0, `${SECRET} column`);
    P.goTunnel('temples', 'object'); await w(400); P.back(); await w(400);
  }, SECRET);
  await p.click('#timerGo'); await wait(3500); await p.click('#tourSkip'); await wait(1000);
  for (let k = 0; k < 2; k++) { await p.click('#btnPlaceNext'); await wait(900); await p.click('#poseRow button[data-pose="on"]'); await wait(400); if (k) { await p.click('#linkMake'); await wait(900); } else await wait(600); }
  must(/^The Keep/.test(await p.textContent('#timerText')), 'phase is not the Keep');
  await p.click('#timerGo'); await wait(1600);
  for (let k = 0; k < 2; k++) { await p.fill('#recallInput', `${SECRET} answer`); await p.click('#btnCheck'); await wait(200); await p.click('#conf-think'); await wait(300); await p.click('#btnNext'); await wait(1500); }
  await p.click('#btnLinksDone'); await wait(300); await p.click('#btnEnd2'); await wait(800);
  must(/ratings/.test(await p.textContent('#dialogTitle')), 'ratings do not follow the walk');
  for (const [q, v] of [[0, 4], [1, 3], [2, 2], [3, 5]]) await p.check(`#r${q}v${v}`);
  await p.click('#btnRatings'); await wait(800);
  const code = await p.inputValue('#resultsCode');
  const r = await p.evaluate((c) => window.__palace.decode(c, 'WR1'), code);
  const log = JSON.stringify(await p.evaluate(() => window.__palace.readLog()));
  must(r.hook.skipped === true && r.hook.firstChoiceSec >= 6, 'hook: ' + JSON.stringify(r.hook));
  must(r.code === 'T99' && r.session === 1 && r.explore.worlds === 3 && r.explore.keeps === 2 && r.explore.backs === 1 && r.explore.words.includes('Why') && r.explore.threads.sideways === 1 && r.explore.threads.leap === 1 && r.keep.placeSec.length === 2 && r.keep.links === 1 && r.recall.items === 2 && r.recall.confidence.join() === 'think,think' && r.ratings.join() === '4,3,2,5', 'results: ' + JSON.stringify(r));
  must(!code.includes(SECRET) && !JSON.stringify(r).includes(SECRET) && !log.includes(SECRET), 'typed text leaked into the code or log');
  const preds = (await p.evaluate(() => window.__palace.readLog())).filter((e) => e.e === 'predict');
  must(preds.length === 1 && preds[0].world === 'replay' && preds[0].choice === 0 && preds[0].correct === false, 'predict log: ' + JSON.stringify(preds));
  console.log('test mode ok:', JSON.stringify(r));
}

// The lite hook: threshold, covered hall, the lantern lifting the first cloth, the journal, the shelf, the first choice.
async function hookFlow(p) {
  const must = (ok, m) => { if (!ok) throw new Error('hook: ' + m); };
  await p.evaluate(() => localStorage.clear());
  await p.goto(base + page, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__palace, null, { timeout: 60000 }); await p.waitForTimeout(800);
  must(await p.isVisible('#btnEnter') && await p.isVisible('#btnEnterQuiet'), 'no threshold');
  await p.click('#btnEnterQuiet'); await p.waitForTimeout(1500);
  must(await p.evaluate(() => [...document.querySelectorAll('#app .actions button')].length === 0), 'buttons show during the intro');
  await p.evaluate(() => window.__palace.liftFirst()); await p.waitForTimeout(5500);
  must(await p.isVisible('#shelf') && /keep\?/.test(await p.textContent('#journal')), 'the shelf and the journal line do not follow the cloth');
  const n = await p.$$eval('#shelfList button', (b) => [b.length, b.filter((x) => x.disabled).length]);
  must(n[0] === 14 && n[1] === 13, 'shelf: ' + n);
  await p.click('#shelfList button:not([disabled])'); await settle(p, 600);
  const s = await p.evaluate(() => ({ mode: window.__palace.mode(), cur: window.__palace.state().current, done: window.__palace.state().hookDone }));
  must(s.mode === 'burrow' && s.cur === 'root' && s.done, 'first choice: ' + JSON.stringify(s));
  console.log('hook ok: threshold, lantern, journal, shelf, first choice');
}

// Sound: silent until clicked, at most 8 voices and one reverb, ducked under an open card; and it survives Tone.js failing.
async function sound(p) {
  const must = (ok, m) => { if (!ok) throw new Error('sound: ' + m); };
  const st = () => p.evaluate(() => window.__palace.sound());
  must(!(await p.evaluate(() => !!window.Tone)) && !(await st()).ready, 'Tone.js loaded before any click');
  await p.click('#btnEnter'); await p.waitForFunction(() => window.__palace.sound().ready || window.__palace.sound().failed, null, { timeout: 20000 });
  await p.evaluate(() => window.__palace.skipHook());
  let s = await st(); must(s.ready && s.voices <= 8 && s.reverbs === 1, JSON.stringify(s));
  await p.evaluate(() => window.__palace.visit('rem')); await settle(p, 3200); await p.waitForFunction(() => Math.abs(window.__palace.sound().ambienceDb + 14) < 0.5, null, { timeout: 15000 }).catch(() => {});
  s = await st(); must(s.scene === 'rem' && s.ducked && s.melodyMuted && Math.abs(s.ambienceDb - -14) < 0.5, 'card open: ' + JSON.stringify(s));
  await p.keyboard.press('i'); await p.waitForTimeout(1500);
  s = await st(); must(!s.ducked && !s.melodyMuted && Math.abs(s.ambienceDb - -4) < 0.5, 'card closed: ' + JSON.stringify(s));
  await p.keyboard.press('m'); await p.waitForTimeout(200);
  must((await p.evaluate(() => window.__palace.state().settings.muted)) && (await p.textContent('#btnSound')) === 'Sound off', 'M does not mute');
  await p.keyboard.press('m'); await p.keyboard.press('i');
  console.log('sound ok:', JSON.stringify(s));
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
  await p.click('#qWorlds .thread[data-to="rem"]'); await settle(p);
  let c = await cur(); must(c.id === 'rem' && c.path === 'root>rem' && c.depth === 'Depth 1', JSON.stringify(c));
  await p.click('#wcText .link:has-text("still")'); await settle(p);
  await p.click('#wcThreads .thread[data-to="nightmare"]'); await settle(p);
  c = await cur(); must(c.path.split('>').length === 4 && c.depth === 'Depth 3', 'link: ' + JSON.stringify(c));
  await p.keyboard.press('Escape'); await settle(p);
  c = await cur(); must(c.id === 'paralysis' && c.path === 'root>rem>paralysis' && c.depth === 'Depth 2', 'Esc: ' + JSON.stringify(c));
  await p.click('#trailList button'); await settle(p);
  c = await cur(); must(c.id === 'root' && c.path === 'root', 'breadcrumb: ' + JSON.stringify(c));
  await p.evaluate(() => window.__palace.visit('lucid')); await p.waitForTimeout(900);
  await p.keyboard.press('h'); await settle(p);
  c = await cur(); must(c.id === 'root' && c.depth === 'At the question', 'H: ' + JSON.stringify(c));
  for (const id of live) {
    await p.evaluate((w) => window.__palace.visit(w), id); await settle(p);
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
  await sound(p);
  await rooms(p);
  await nav(p);
  await flow(p);
  await p.unroute('**/npm/tone@15.1.22/build/Tone.js'); await p.route('**/npm/tone@15.1.22/build/Tone.js', r => r.abort());
  await testMode(p);
  await p.click('#btnSound'); await p.waitForFunction(() => window.__palace.sound().failed, null, { timeout: 20000 });
  if ((await p.textContent('#btnSound')) !== 'Sound unavailable') throw new Error('sound: a failed Tone.js load is not shown');
  console.log('sound ok without Tone.js');
  await hookFlow(p);
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
} catch (e) { failed = true; console.error('FAIL:', e.message); }
if (errors.length) { failed = true; console.error('Page errors:\n' + errors.join('\n')); }
await browser.close(); server.close();
console.log(failed ? 'SMOKE TEST FAILED' : `SMOKE TEST PASSED (${worlds.length} worlds, ${page})`);
process.exit(failed ? 1 : 0);
