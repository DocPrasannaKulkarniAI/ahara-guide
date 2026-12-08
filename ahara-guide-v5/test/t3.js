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
  await pg.check('[data-aud="ayu"]'); await pg.check('[data-aud="nut"]');
  await pg.click('#go'); await pg.waitForSelector('#panel-week .card', { timeout: 20000 }); await pg.waitForTimeout(400);
  const nav = t => (dev === 'desk' ? '.dtabs' : '.bnav') + ` [data-tab="${t}"]`;
  console.log('merge stats:', await pg.evaluate(() => JSON.stringify(window.DP_BOOKMERGE)));
  // ---- live condition change (item 4): add t2dm and Jvara after the guide exists
  if (dev !== 'desk') { await pg.click(nav('profile')); await pg.waitForTimeout(300); }
  await ms(pg, 'f-conds', ['t2dm']); await ms(pg, 'f-dis', ['Jvara']); await pg.waitForTimeout(1200);
  await pg.click(nav('recipes')); await pg.waitForTimeout(400);
  console.log('BANNER:', (await pg.textContent('#panel-recipes .cfit')).replace(/\s+/g, ' ').slice(0, 700));
  await pg.click('[data-rk="g:grain"]'); await pg.click('[data-rk="g:pulse"]'); await pg.waitForTimeout(500);
  console.log('recipes:', await pg.$$eval('#rc-results .dish.rc', l => l.length));
  const cards = await pg.$$eval('#rc-results .dish.rc', l => l.slice(0, 3).map(c => c.innerText.replace(/\s+/g, ' ').slice(0, 520)));
  cards.forEach(c => console.log('CARD:', c));
  const combo = await pg.$$eval('#rc-results .dish.rc', l => l.filter(c => /Suggested combination/.test(c.innerText)).slice(0, 2).map(c => ({ refs: c.querySelectorAll('a.rf').length, title: c.querySelector('strong').innerText })));
  console.log('COMBOS (title, refs):', JSON.stringify(combo));
  await pg.click('[data-rk="c:use"]'); await pg.waitForTimeout(500);
  console.log('conditions off ->', (await pg.textContent('#rc-results .card h3')), '| first card has condition lines:', await pg.$$eval('#rc-results .rcond', l => l.length));
  await pg.click('[data-rk="c:use"]'); await pg.waitForTimeout(300);
  console.log('conditions on  ->', await pg.$$eval('#rc-results .rcond', l => l.length), 'cards with condition lines');
  await pg.screenshot({ path: `rec3_${dev}.png`, fullPage: true });
  // ---- textbook tab
  await pg.click(nav('book')); await pg.waitForTimeout(400);
  console.log('BOOK head:', (await pg.textContent('#panel-book .card')).replace(/\s+/g, ' ').slice(0, 300));
  console.log('food entries shown:', await pg.$$eval('#bk-res .brec', l => l.length));
  await pg.fill('#bk-q', 'shringataka'); await pg.waitForTimeout(300);
  await pg.click('#bk-res .brec summary'); await pg.waitForTimeout(200);
  console.log('SEARCH:', (await pg.textContent('#bk-res')).replace(/\s+/g, ' ').slice(0, 520));
  await pg.click('[data-rk="b:cond"]'); await pg.waitForTimeout(300);
  console.log('selected chapter:', await pg.$eval('#bk-h', e => e.value));
  console.log('passages:', await pg.$$eval('#bk-res ul.pass > li', l => l.length), '| GI block:', await pg.$$eval('#bk-res h4', l => l.map(x => x.textContent.slice(0, 60))));
  await pg.screenshot({ path: `book_${dev}.png`, fullPage: false });
  // ---- week card
  await pg.click(nav('week')); await pg.waitForTimeout(300);
  console.log('week textbook card:', (await pg.$$eval('#panel-week .card h2', l => l.map(x => x.textContent))).filter(t => /textbook/i.test(t)));
  // ---- Jvara pathya now includes textbook entries?
  const n = await pg.evaluate(() => { const d = window.DP_DISEASE.d.Grahani.f; let c = 0; Object.values(d).forEach(e => { if (/Vignan/.test(e[3])) c++; }); return c; });
  console.log('Grahani entries carrying the book locator:', n);
  const all = await pg.evaluate(() => document.body.innerText); console.log('em dash in UI:', /—/.test(all), '| undefined/NaN:', /undefined|NaN/.test(all));
  console.log('ERRORS:', errs);
  await b.close();
})();
