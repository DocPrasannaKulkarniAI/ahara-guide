const { chromium } = require('/opt/npm-tools/node_modules/playwright');
async function ms(pg, id, vals) { await pg.click('#' + id + '-btn'); for (const v of vals) await pg.check('#' + id + '-pop input[value="' + v + '"]'); await pg.click('#' + id + '-btn'); }
(async () => {
  const mode = process.argv[2] || 'rain';   // rain | calm | fail
  const dev = process.argv[3] || 'desk';
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const pg = await b.newPage({ viewport: dev === 'desk' ? { width: 1280, height: 900 } : { width: 390, height: 800 } });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await pg.route('**/*', r => { const u = r.request().url();
    if (u.includes('open-meteo.com')) {
      if (mode === 'fail') return r.abort();
      const days = [], tx = [], tn = [], pr = [], rh = [], t0 = new Date('2026-11-20');
      for (let i = 0; i < 22; i++) { const d = new Date(t0.getTime() + i * 86400000); days.push(d.toISOString().slice(0, 10));
        const fc = i >= 15; tx.push(mode === 'rain' ? (fc ? 28 : 34) : 31); tn.push(mode === 'rain' ? (fc ? 23 : 25) : 22); pr.push(mode === 'rain' && fc ? (i % 2 ? 18 : 9) : (i % 5 ? 0 : 2)); }
      for (let i = 0; i < 22 * 24; i++) rh.push(mode === 'rain' && i >= 15 * 24 ? 88 : 55);
      return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ daily: { time: days, temperature_2m_max: tx, temperature_2m_min: tn, precipitation_sum: pr }, hourly: { relative_humidity_2m: rh } }) });
    }
    if (u.startsWith('http://localhost')) return r.continue(); return r.abort(); });
  await pg.goto('http://localhost:8123/index.html'); await pg.waitForTimeout(600);
  await pg.screenshot({ path: `home_${dev}.png` });
  await pg.selectOption('#f-state', 'Karnataka'); await pg.selectOption('#f-ritu', 'Grishma');
  await pg.click('[data-pk="PV"]');
  await ms(pg, 'f-conds', ['t2dm']); await ms(pg, 'f-conds', ['htn']);
  await pg.check('[data-aud="nut"]'); await pg.check('[data-aud="ayu"]');
  await pg.click('#go'); await pg.waitForSelector('#panel-week .card', { timeout: 20000 }); await pg.waitForTimeout(500);
  console.log('BLEND:', (await pg.textContent('#panel-week .adv')).replace(/\s+/g, ' ').slice(0, 330));
  await pg.screenshot({ path: `week_${mode}_${dev}.png`, fullPage: true });
  const nav = dev === 'desk' ? '.dtabs [data-tab="eat"]' : '.bnav [data-tab="eat"]';
  await pg.click(nav); await pg.waitForTimeout(200);
  await pg.click('#panel-eat details.food >> nth=0'); await pg.screenshot({ path: `eat_${dev}.png`, fullPage: false });
  console.log('eat counts:', (await pg.$$eval('.bucketbar button', l => l.map(x => x.textContent.replace(/\s+/g, ' ')))));
  await pg.click('[data-bucket="avoid"]'); console.log('avoid foods:', await pg.$$eval('#panel-eat details.food', l => l.length));
  for (const L of ['ayu', 'nut', 'both']) { await pg.click(dev === 'desk' ? '' : '.bnav [data-tab="profile"]').catch(() => {}); }
  await pg.click((dev === 'desk' ? '.dtabs' : '.bnav') + ' [data-tab="menu"]'); await pg.waitForTimeout(200);
  console.log('MENU:', (await pg.textContent('#panel-menu .story')).replace(/\s+/g, ' ').slice(0, 300));
  await pg.screenshot({ path: `menu_${dev}.png`, fullPage: true });
  // lens switch
  if (dev !== 'desk') await pg.click('.bnav [data-tab="profile"]');
  await pg.click('#f-lens [data-v="nut"]'); await pg.waitForTimeout(400);
  const t = await pg.textContent('#panel-menu .story'); console.log('NUT MENU:', t.replace(/\s+/g, ' ').slice(0, 160));
  const all = await pg.evaluate(() => document.body.innerText); console.log('em dash:', /—/.test(all), '| undefined/NaN:', /undefined|NaN/.test(all));
  await pg.emulateMedia({ media: 'print' }); await pg.pdf({ path: `g_${dev}.pdf`, format: 'A4', printBackground: true }); await pg.emulateMedia({ media: 'screen' });
  console.log('REFS:', await pg.$$eval('#panel-refs .refs li', l => l.length), 'ERRORS:', errs);
  await b.close();
})();
