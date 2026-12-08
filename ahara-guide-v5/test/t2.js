const { chromium } = require('/opt/npm-tools/node_modules/playwright');
async function ms(pg, id, vals) { await pg.click('#' + id + '-btn'); for (const v of vals) await pg.check('#' + id + '-pop input[value="' + v + '"]'); await pg.click('#' + id + '-btn'); }
(async () => {
  const dev = process.argv[2] || 'desk';
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const pg = await b.newPage({ viewport: dev === 'desk' ? { width: 1280, height: 900 } : { width: 390, height: 800 } });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await pg.route('**/*', r => { const u = r.request().url();
    if (u.includes('open-meteo.com')) {
      const days = [], tx = [], tn = [], pr = [], rh = [], t0 = new Date('2026-11-23');
      for (let i = 0; i < 22; i++) { const d = new Date(t0.getTime() + i * 86400000); days.push(d.toISOString().slice(0, 10)); const fc = i >= 15; tx.push(fc ? 28 : 34); tn.push(fc ? 23 : 25); pr.push(fc ? (i % 2 ? 18 : 9) : 0); }
      for (let i = 0; i < 22 * 24; i++) rh.push(i >= 15 * 24 ? 88 : 55);
      return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ daily: { time: days, temperature_2m_max: tx, temperature_2m_min: tn, precipitation_sum: pr }, hourly: { relative_humidity_2m: rh } }) });
    }
    if (u.startsWith('http://localhost')) return r.continue(); return r.abort(); });
  await pg.goto('http://localhost:8124/index.html'); await pg.waitForTimeout(500);
  await pg.selectOption('#f-state', 'Karnataka'); await pg.selectOption('#f-ritu', 'Grishma'); await pg.click('[data-pk="PV"]');
  await ms(pg, 'f-conds', ['t2dm']); await pg.check('[data-aud="nut"]'); await pg.check('[data-aud="ayu"]');
  await pg.click('#go'); await pg.waitForSelector('#panel-week .card', { timeout: 20000 }); await pg.waitForTimeout(400);
  const nav = t => (dev === 'desk' ? '.dtabs' : '.bnav') + ` [data-tab="${t}"]`;
  // reference click from the week panel
  const nrefs = await pg.$$eval('#panel-week a.rf', l => l.length); console.log('ref links in week:', nrefs);
  await pg.click('#panel-week a.rf >> nth=0'); await pg.waitForTimeout(700);
  console.log('after click: tab=', await pg.evaluate(() => document.body.dataset.tab), '| open details:', await pg.$$eval('#panel-refs ol.refs details[open]', l => l.length), '| back btn:', await pg.$eval('#rback', e => !e.hidden && e.textContent));
  console.log('REF TEXT:', (await pg.textContent('#panel-refs ol.refs li.hit')).replace(/\s+/g, ' ').slice(0, 700));
  await pg.screenshot({ path: `ref_${dev}.png` });
  await pg.click('#rback'); await pg.waitForTimeout(300); console.log('back to:', await pg.evaluate(() => document.body.dataset.tab));
  // eat panel reference to pav (Ayurveda) then ritu
  await pg.click(nav('eat')); await pg.click('#panel-eat details.food >> nth=0'); await pg.waitForTimeout(200);
  const rf = await pg.$$eval('#panel-eat a.rf', l => l.map(a => a.dataset.rn)); console.log('eat refs sample:', rf.slice(0, 8));
  // recipes tab
  await pg.click(nav('recipes')); await pg.waitForTimeout(400);
  console.log('RECIPE CHIPS:', await pg.$$eval('#rc-groups .chip', l => l.map(c => c.textContent)));
  await pg.click('[data-rk="g:grain"]'); await pg.click('[data-rk="g:pulse"]'); await pg.click('[data-rk="fac:protein"]'); await pg.click('[data-rk="fac:fibre"]'); await pg.click('[data-rk="m:iron_mg"]'); await pg.click('[data-rk="l:season"]'); await pg.click('[data-rk="l:prakriti"]');
  await pg.waitForTimeout(500);
  console.log('HEAD:', (await pg.textContent('#rc-results .card')).replace(/\s+/g, ' ').slice(0, 420));
  console.log('cards:', await pg.$$eval('#rc-results .dish.rc', l => l.length), '| combos:', await pg.$$eval('#rc-results .badge', l => l.filter(x => /Suggested combination/.test(x.textContent)).length));
  console.log('FIRST COMBO:', (await pg.textContent('#rc-results .dish.rc')).replace(/\s+/g, ' ').slice(0, 520));
  await pg.screenshot({ path: `rec_${dev}.png`, fullPage: true });
  // search a food
  await pg.fill('#rc-q', 'spinach'); await pg.waitForTimeout(200); console.log('search chips:', await pg.$$eval('#rc-sr .chip', l => l.map(c => c.textContent)));
  await pg.click('#rc-sr .chip >> nth=0'); await pg.waitForTimeout(400); console.log('picked:', await pg.$$eval('#rc-picked .chip', l => l.map(c => c.textContent)), 'results:', (await pg.textContent('#rc-results .card h3')));
  // ref click in recipes
  await pg.click('#rc-results a.rf >> nth=0'); await pg.waitForTimeout(500); console.log('recipe ref ->', await pg.evaluate(() => document.body.dataset.tab), (await pg.textContent('#panel-refs li.hit')).replace(/\s+/g, ' ').slice(0, 300));
  const all = await pg.evaluate(() => document.body.innerText); console.log('em dash:', /—/.test(all), '| undefined/NaN:', /undefined|NaN/.test(all));
  // lens nut: recipes lens disabled
  await pg.click(dev === 'desk' ? '#f-lens [data-v="nut"]' : 'x').catch(() => {}); await pg.waitForTimeout(500);
  console.log('nut lens chips disabled:', await pg.$$eval('#rc-lens .chip', l => l.map(c => c.disabled)));
  console.log('REFS total:', await pg.$$eval('#panel-refs ol.refs li', l => l.length), 'ERRORS:', errs);
  await b.close();
})();
