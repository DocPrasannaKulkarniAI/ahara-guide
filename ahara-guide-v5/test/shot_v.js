const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const pg = await b.newPage({ viewport: { width: 1000, height: 900 } });
  await pg.route('**/*', r => { const u = r.request().url(); if (u.startsWith('http://localhost')) return r.continue(); return r.abort(); });
  await pg.goto('http://localhost:8124/index.html'); await pg.waitForTimeout(400);
  await pg.selectOption('#f-state', 'Karnataka'); await pg.selectOption('#f-ritu', 'Grishma'); await pg.click('[data-pk="PV"]'); await pg.click('#f-lens [data-v="ayu"]');
  await pg.click('#go'); await pg.waitForSelector('#panel-week .card', { timeout: 20000 });
  await pg.click('.dtabs [data-tab="refs"]'); await pg.waitForTimeout(300);
  await pg.evaluate(() => { document.querySelectorAll('#panel-refs details').forEach(d => { if (/Ashtanga Hridaya/.test(d.textContent) && d.querySelector('blockquote')) d.open = true; }); const e = document.querySelector('#panel-refs blockquote'); e && e.scrollIntoView({ block: 'center' }); });
  await pg.waitForTimeout(300); await pg.locator('#panel-refs details[open] .rwhat').first().screenshot({ path: '/tmp/verse.png' });
  const fam = await pg.evaluate(() => { const e = document.querySelector('#panel-refs blockquote'); return e ? getComputedStyle(e).fontFamily + ' | w=' + e.getBoundingClientRect().width : 'none'; }); console.log(fam);
  await b.close();
})();
