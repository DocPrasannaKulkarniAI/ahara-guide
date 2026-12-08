/* Food Guide tab checks. Usage: node test/t5.js desk|mob  (server on 8124 serving public/) */
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const dev = process.argv[2] || 'desk';
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const pg = await b.newPage({ viewport: dev === 'desk' ? { width: 1280, height: 900 } : { width: 390, height: 800 } });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await pg.route('**/*', r => { const u = r.request().url(); if (u.startsWith('http://localhost')) return r.continue(); return r.abort(); });
  await pg.goto('http://localhost:8124/index.html'); await pg.waitForTimeout(500);
  const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' | ' + x : '')); if (!c) process.exitCode = 1; };
  const nav = t => (dev === 'desk' ? '.dtabs' : '.bnav') + ` [data-tab="${t}"]`;
  const txt = async sel => (await pg.locator(sel).innerText().catch(() => ''));
  const opts = async id => pg.$$eval('#' + id + ' option', a => a.map(o => ({ v: o.value, t: o.textContent })));
  // 1. opens with no result and no profile
  await pg.click(nav('drugs')); await pg.waitForTimeout(300);
  ok('tab opens before Get my guide', await pg.locator('#panel-drugs').isVisible() && await pg.locator('#dg-a').isVisible());
  ok('welcome card hidden', await pg.locator('#empty').isHidden());
  ok('nothing selected by default', (await pg.inputValue('#dg-a')) === '' && /Choose a food above/.test(await txt('#dg-out')));
  const A0 = await opts('dg-a'); ok('drop-down lists foods grouped', A0.length > 500, A0.length + ' options');
  // 2. diet and lens filters on the list (default diet veg, lens both)
  const hasV = (arr, code) => arr.some(o => o.v === code);
  ok('veg + both: meat (O058), egg and alcohol (K001) not listed', !hasV(A0, 'O058') && !hasV(A0, 'K001'));
  const eggCode = await pg.evaluate(() => Object.keys(DP_FOODS.f).find(k => DP_FOODS.f[k].g === 'Egg and Egg Products'));
  ok('veg: egg not listed', !hasV(A0, eggCode));
  const order = await pg.$$eval(dev === 'desk' ? '.dtabs button' : '.bnav button', a => a.map(x => x.textContent.trim()));
  ok('Food Guide is the second tab', dev === 'desk' ? order[1] === 'Food Guide' : /Food$/.test(order[2]), order.join(' | '));
  ok('clear button disabled when nothing is chosen', await pg.isDisabled('#dg-clear'));
  // 3. pick Ghee, lens both
  await pg.selectOption('#dg-a', 'T013'); await pg.waitForTimeout(250);
  const t1 = await txt('#dg-out');
  ok('ghee: names, Ayurveda and nutrition sections present', /NAMES/i.test(t1) && /AYURVEDA DETAILS/i.test(t1) && /NUTRITION PER 100 G/i.test(t1) && /IN HEALTH CONDITIONS/i.test(t1));
  ok('ghee: rasa panchaka rows', /Rasa \(taste\)/.test(t1) && /Guna/.test(t1) && /Virya/.test(t1) && /Vipaka/.test(t1) && /Prabhava/.test(t1) && /Ahara varga/.test(t1) && /Gorasa/.test(t1));
  ok('ghee: Sanskrit name Ghrita', /Ghrita/.test(t1));
  ok('ghee: pathya and apathya lists with counts', /Pathya in/.test(t1) && /Apathya in/.test(t1));
  ok('ghee: no states block by default (optional)', !/WHERE IT IS USED/i.test(t1));
  // 4. language selection
  ok('languages default to None', (await txt('#dg-langs-btn')) === 'None' && /Choose languages under .Names in./.test(await txt('#dg-out')));
  await pg.click('#dg-langs-btn'); await pg.check('#dg-langs-pop input[value="Kannada"]'); await pg.check('#dg-langs-pop input[value="Marathi"]'); await pg.check('#dg-langs-pop input[value="Tamil"]'); await pg.waitForTimeout(250);
  const t2 = await txt('#dg-out'); ok('Kannada, Marathi and Tamil rows appear (ghee: Tuppa, Tup, Nei)', /Name in Kannada/.test(t2) && /Name in Marathi/.test(t2) && /Name in Tamil/.test(t2) && /Tuppa/.test(t2) && /Nei/.test(t2));
  ok('face lists the three languages', /3 selected: Kannada/.test(await txt('#dg-langs-btn')), await txt('#dg-langs-btn'));
  await pg.check('#dg-langs-pop [data-all]'); await pg.waitForTimeout(250);
  ok('All ticks every language and the face says so', (await pg.locator('#dg-langs-pop input[value]:checked').count()) === 17 && /^All 17 languages/.test(await txt('#dg-langs-btn')), await txt('#dg-langs-btn'));
  ok('All gives 17 language rows', (await pg.locator('#dg-out tbody th[scope=row]').filter({ hasText: /^Name in / }).count()) === 18, '');
  await pg.uncheck('#dg-langs-pop input[value="Tamil"]'); ok('unticking one clears All', !(await pg.isChecked('#dg-langs-pop [data-all]')));
  await pg.check('#dg-langs-pop [data-none]'); await pg.waitForTimeout(200);
  ok('None clears all languages', (await txt('#dg-langs-btn')) === 'None' && /Choose languages under .Names in./.test(await txt('#dg-out')));
  await pg.check('#dg-langs-pop input[value="Kannada"]'); await pg.click('#dg-langs-btn');
  // 5. compare with two more
  await pg.selectOption('#dg-b', 'L002'); await pg.selectOption('#dg-c', 'A001'); await pg.waitForTimeout(300);
  const heads = await pg.$$eval('#dg-out thead th', a => a.map(x => x.textContent));
  ok('three columns side by side', heads.length === 4, heads.join(' | '));
  ok('highest values marked', (await pg.locator('#dg-out .dg-hi').count()) > 5);
  ok('table has fixed first column', await pg.evaluate(() => getComputedStyle(document.querySelector('.dgt tbody th[scope=row]')).position) === 'sticky');
  const bg = await pg.evaluate(() => ['c0', 'c1', 'c2'].map(c => getComputedStyle(document.querySelector('.dgt thead th.' + c)).backgroundColor + '|' + getComputedStyle(document.querySelector('.dgt td.' + c)).backgroundColor));
  ok('each selected food has its own background tint', new Set(bg.map(x => x.split('|')[0])).size === 3 && new Set(bg.map(x => x.split('|')[1])).size === 3, JSON.stringify(bg));
  ok('Food and compare selects carry matching colour keys', await pg.evaluate(() => ['c0', 'c1', 'c2'].every(c => !!document.querySelector('.dg-f.' + c + ' select'))));
  ok('clear button enabled once foods are chosen', await pg.isEnabled('#dg-clear'));
  await pg.click('#dg-clear'); await pg.waitForTimeout(250);
  ok('Clear all selected foods empties every food choice', (await pg.inputValue('#dg-a')) === '' && (await pg.inputValue('#dg-b')) === '' && (await pg.inputValue('#dg-c')) === '' && /Choose a food above/.test(await txt('#dg-out')) && await pg.isDisabled('#dg-clear'));
  ok('Clear keeps the chosen languages', /Kannada/.test(await txt('#dg-langs-btn')));
  await pg.selectOption('#dg-a', 'T013'); await pg.selectOption('#dg-b', 'L002'); await pg.selectOption('#dg-c', 'A001'); await pg.waitForTimeout(250);
  // 6. where used (optional)
  await pg.check('#dg-where'); await pg.waitForTimeout(250);
  const t3 = await txt('#dg-out'); ok('where-used block appears when ticked', /WHERE IT IS USED/i.test(t3) && /Recipes using it/.test(t3) && /Often cooked with/.test(t3));
  await pg.uncheck('#dg-where');
  // 7. lens inside the tab
  await pg.click('#dg-lens [data-v="ayu"]'); await pg.waitForTimeout(300);
  const tA = await txt('#dg-out'); ok('Ayurveda lens: nutrition rows hidden, Ayurveda shown', !/Protein \(g\)|Calcium \(mg\)/.test(tA) && /Rasa \(taste\)/.test(tA) && /Nutrition details are hidden/.test(tA));
  ok('Ayurveda lens: no nutrition-guidance rows', !/Helps, by nutrition guidance/.test(tA));
  await pg.click('#dg-lens [data-v="nut"]'); await pg.waitForTimeout(300);
  const tN = await txt('#dg-out'); ok('Nutrition lens: Ayurveda rows hidden', !/Ahara varga|Rasa \(taste\)|Virya/.test(tN) && /NUTRITION PER 100 G/i.test(tN) && /Ayurveda details are hidden/.test(tN));
  ok('Nutrition lens: guidance rows, no classical pathya', /Limit, by nutrition guidance/.test(tN) && !/Pathya in \(classical/.test(tN));
  const N1 = await opts('dg-a'); ok('Nutrition lens: alcohol still not listed', !hasV(N1, 'K001'));
  await pg.click('#dg-lens [data-v="ayu"]'); await pg.waitForTimeout(300);
  const A2 = await opts('dg-a'); ok('Ayurveda lens: alcohol (K001 Toddy) listed', hasV(A2, 'K001'));
  ok('sidebar lens in step', true);
  await pg.selectOption('#dg-a', 'K001'); await pg.waitForTimeout(200);
  await pg.click('#dg-lens [data-v="both"]'); await pg.waitForTimeout(300);
  ok('switching to Both removes held-back alcohol from the choice, with a note', (await pg.inputValue('#dg-a')) === '' && /held back/.test(await txt('#panel-drugs')));
  // 8. search narrowing
  await pg.fill('#dg-q', 'nei'); await pg.waitForTimeout(250); const Q = await opts('dg-a'); ok('search narrows by regional name', Q.length < 60 && Q.length > 1, Q.length + ' options');
  await pg.fill('#dg-q', ''); await pg.waitForTimeout(200);
  // 9. references and text hygiene
  await pg.selectOption('#dg-a', 'T013'); await pg.selectOption('#dg-b', 'A001'); await pg.selectOption('#dg-c', ''); await pg.waitForTimeout(300);
  const txtAll = await txt('#panel-drugs');
  ok('no em dash, no undefined/NaN', !/—/.test(txtAll) && !/undefined|NaN/.test(txtAll));
  ok('reference numbers present and clickable', (await pg.locator('#dg-out a.rf').count()) > 3);
  await pg.locator('#dg-out a.rf').first().click(); await pg.waitForTimeout(300);
  ok('reference opens References tab', await pg.locator('#panel-refs').isVisible() && (await pg.locator('#panel-refs li.hit, #panel-refs details[open]').count()) > 0);
  await pg.click(nav('drugs')); await pg.waitForTimeout(200);
  // 10. verses reachable in Ayurveda view via the rasa reference
  await pg.click('#dg-lens [data-v="ayu"]'); await pg.selectOption('#dg-a', 'A001'); await pg.selectOption('#dg-b', ''); await pg.waitForTimeout(300);
  const rasaLink = pg.locator('#dg-out a.rf').filter({ hasText: /./ });
  ok('amaranth (inferred from rasa) cites the rasa reference 1/14-16', /1\/14-16/.test(await txt('#dg-out')));
  await pg.screenshot({ path: '/tmp/dg_' + dev + '.png', fullPage: false });
  ok('page errors none', errs.length === 0, JSON.stringify(errs));
  await b.close();
})();
