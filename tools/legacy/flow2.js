const { chromium } = require('/home/claude/.npm-global/lib/node_modules/playwright');
const path = require('path');
const ARGS = ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files'];
(async () => {
  let b = await chromium.launch({ args: ARGS });
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.goto('file://' + path.resolve('test.html'), { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForFunction(() => window.__palace, null, { timeout: 60000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => window.__palace.resetTo(window.__palace.EMPTY)); await p.waitForTimeout(500);
  // dig by clicking the Dig button
  await p.click('#btnDig'); await p.waitForTimeout(3500);
  const log = (k) => p.evaluate(() => ({ mode: window.__palace.mode(), cur: window.__palace.state().current, trail: window.__palace.state().trail.join('>'), satchel: window.__palace.state().satchel.map(s => s.id).join(','), status: document.querySelector('#status').textContent }));
  console.log('after dig', JSON.stringify(await log()));
  // hover the eye on the floating island, then click it with the real mouse
  let at = await p.evaluate(() => window.__palace.portalAt('rem'));
  await p.mouse.move(at.x, at.y); await p.waitForTimeout(600);
  console.log('hover status:', await p.evaluate(() => document.querySelector('#status').textContent));
  await p.screenshot({ path: 'f_hover_root.png', timeout: 90000 });
  await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(3500);
  console.log('after click eye', JSON.stringify(await log()));
  // keep REM sleep with the 2nd image and a cue
  await p.click('#btnKeep'); await p.waitForTimeout(400);
  await p.click('#keepChoices .choice:nth-child(2)'); await p.fill('#keepCue', 'a spiral behind closed eyes'); await p.click('#keepConfirm'); await p.waitForTimeout(500);
  console.log('after keep', JSON.stringify(await log()), await p.evaluate(() => document.querySelector('#wcFind').textContent));
  // follow the sleeper to Sleep paralysis
  at = await p.evaluate(() => window.__palace.portalAt('paralysis'));
  await p.mouse.move(at.x, at.y); await p.waitForTimeout(500); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(3500);
  console.log('after click sleeper', JSON.stringify(await log()));
  await p.click('#btnKeep'); await p.waitForTimeout(300); await p.click('#keepConfirm'); await p.waitForTimeout(400);
  // climb back, place both, recall walk
  await p.click('#btnBack'); await p.waitForTimeout(3000);
  console.log('after climb', JSON.stringify(await log()));
  await p.evaluate(() => { window.__palace.place(0); window.__palace.place(1); }); await p.waitForTimeout(800);
  await p.click('#btnRecall'); await p.waitForTimeout(2200); await p.click('#btnReveal'); await p.waitForTimeout(500); await p.click('#btnYes'); await p.waitForTimeout(2200); await p.click('#btnReveal'); await p.waitForTimeout(500); await p.click('#btnYes'); await p.waitForTimeout(800);
  console.log('recall result:', await p.evaluate(() => document.querySelector('#recallText').textContent));
  await p.click('text=Finish'); await p.waitForTimeout(1500);
  // memory of state across reload
  await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__palace, null, { timeout: 60000 }); await p.waitForTimeout(1200);
  console.log('after reload', JSON.stringify(await log()));
  console.log(errs.join('\n') || 'no page errors'); await b.close();
  // phone layout inside a world
  b = await chromium.launch({ args: ARGS });
  const m = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })).newPage();
  m.on('pageerror', e => console.log('mobile pageerror: ' + e.message));
  await m.goto('file://' + path.resolve('test.html'), { waitUntil: 'domcontentloaded', timeout: 60000 });
  await m.waitForFunction(() => window.__palace, null, { timeout: 60000 }); await m.waitForTimeout(1200);
  await m.evaluate(() => window.__palace.visit('loci')); await m.waitForTimeout(4500);
  await m.screenshot({ path: 'f_mobile_loci.png', timeout: 90000 });
  await b.close(); console.log('mobile done');
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
