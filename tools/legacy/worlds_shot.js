const { chromium } = require('/home/claude/.npm-global/lib/node_modules/playwright');
const path = require('path');
const ids = (process.argv[2] || 'root,rem,paralysis,nightmare,surreal,replay,loci,threat,lucid,temples').split(',');
const hint = process.argv[3] === 'hint';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files'] });
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })).newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text().slice(0, 300)); });
  await p.goto('file://' + path.resolve('test.html'), { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForFunction(() => window.__palace, null, { timeout: 60000 }); await p.waitForTimeout(1500);
  for (const id of ids) {
    const t0 = Date.now();
    await p.evaluate((id) => window.__palace.visit(id), id);
    if (hint) await p.evaluate(() => window.__palace.hints());
    await p.waitForTimeout(4600);
    await p.screenshot({ path: `w_${id}.png`, timeout: 90000 });
    console.log(id, 'ok', Date.now() - t0, 'ms');
  }
  console.log(errs.length ? errs.join('\n') : 'no page errors');
  await b.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
