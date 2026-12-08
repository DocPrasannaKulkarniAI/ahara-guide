/* v4 checks: ENVIS plant names merged (dagger rows) and the compare-outside-diet option. Usage: node test/t9.js desk|mob (server on 8124 serving public/) */
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const dev = process.argv[2] || 'desk';
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const pg = await b.newPage({ viewport: dev === 'desk' ? { width: 1280, height: 900 } : { width: 390, height: 800 } });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await pg.route('**/*', r => r.request().url().startsWith('http://localhost') ? r.continue() : r.abort());
  await pg.goto('http://localhost:8124/index.html'); await pg.waitForTimeout(500);
  const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' | ' + x : '')); if (!c) process.exitCode = 1; };
  const nav = t => (dev === 'desk' ? '.dtabs' : '.bnav') + ` [data-tab="${t}"]`;
  const out = async () => pg.locator('#dg-out').innerText();
  await pg.click(nav('drugs')); await pg.waitForTimeout(300);
  const d = await pg.evaluate(() => { const F = DP_FOODS.f; const e = Object.values(F).filter(x => x.ev); return { n: e.length, sk: Object.values(F).filter(x => x.ln && x.ln.Sanskrit).length, ln: Object.values(F).reduce((s, x) => s + Object.keys(x.ln || {}).length, 0), src: !!DP_FOODS.evsrc, emdash: JSON.stringify(DP_FOODS).includes('—') }; });
  ok('ENVIS names held for 275 foods', d.n === 275, String(d.n));
  ok('Sanskrit names unchanged at 186', d.sk === 186, String(d.sk));
  ok('no em dash in the data', !d.emdash);
  // 1. languages: rice shows Urdu, Kannada, Marathi
  await pg.click('#dg-langs-btn');
  for (const l of ['Urdu', 'Kannada', 'Marathi', 'Malayalam']) await pg.check(`#dg-langs-pop input[value="${l}"]`);
  await pg.click('#dg-langs-btn'); await pg.waitForTimeout(250);
  await pg.selectOption('#dg-a', 'A015'); await pg.waitForTimeout(300);
  let t = await out();
  ok('rice: Urdu row now shows Chawal with a dagger', /Name in Urdu\s+† Chawal/.test(t));
  ok('rice: Kannada keeps the table name Akki and adds ENVIS names under it', /Name in Kannada\s+Akki\s+\u2020 Batta/.test(t));
  ok('rice: Marathi keeps Tondool and adds ENVIS names under it', /Name in Marathi\s+Tondool\s+\u2020 [^\n]*Tandul/.test(t));
  ok('rice: existing Malayalam name kept and ENVIS names added below', /Name in Malayalam[^\n]*\n?[^\n]*Pachari/.test(t) && /† [^\n]*Nellu/.test(t));
  ok('footnote about plant names appears once', (t.match(/Names marked † are local names of the plant/g) || []).length === 1);
  ok('"and N more" hint for long lists', /and \d+ more on ENVIS/.test(t));
  // 2. compare rice, wheat, egg with a vegetarian diet
  const veg = await pg.evaluate(() => JSON.parse(localStorage.getItem('ag_state') || '{}').diet || 'veg');
  const egg = await pg.evaluate(() => Object.keys(DP_FOODS.f).find(k => DP_FOODS.f[k].g === 'Egg and Egg Products' && /hen/i.test(DP_FOODS.f[k].n)));
  ok('an egg food exists in the database', !!egg, egg);
  ok('diet is vegetarian by default', veg === 'veg', veg);
  let hasEgg = await pg.locator(`#dg-c option[value="${egg}"]`).count();
  ok('egg is not offered for a vegetarian diet until the box is ticked', hasEgg === 0);
  ok('the count note tells how to compare with egg', /tick "Also list foods outside my diet"/.test(await pg.locator('#dg-count').innerText()));
  await pg.check('#dg-all'); await pg.waitForTimeout(400);
  hasEgg = await pg.locator(`#dg-c option[value="${egg}"]`).count();
  ok('egg is offered after ticking the box', hasEgg === 1);
  await pg.selectOption('#dg-a', 'A015'); await pg.selectOption('#dg-b', 'A019'); await pg.selectOption('#dg-c', egg); await pg.waitForTimeout(400);
  t = await out();
  ok('three columns: rice, wheat, egg', (await pg.locator('#dg-out th.dg-h').count()) === 3);
  ok('all three foods appear in the table header', /Rice, raw, milled/.test(t) && /Wheat flour, atta/.test(t) && /[Ee]gg/.test(t));
  ok('the note no longer lists meat or egg as held back', !/meat, fish, poultry or egg that do not match/.test(await pg.locator('#dg-count').innerText()));
  // 3. unticking removes the egg again and clears it from the choice
  await pg.uncheck('#dg-all'); await pg.waitForTimeout(400);
  ok('unticking clears egg from the comparison', (await pg.locator('#dg-out th.dg-h').count()) === 2 && (await pg.locator('#dg-c').inputValue()) === '');
  ok('and says why', /held back for your current diet or view/.test(await pg.locator('#dg-c').evaluate(e => e.closest('.card').innerText)));
  // 4. alcohol stays out of the nutrition view even with the box ticked
  await pg.check('#dg-all'); await pg.waitForTimeout(300);
  await pg.evaluate(() => { const b = document.querySelector('#dg-lens [data-v="nut"]'); b && b.click(); }); await pg.waitForTimeout(400);
  const alc = await pg.evaluate(() => [...document.querySelectorAll('#dg-a option')].some(o => /\b(whisky|brandy|beer|wine|rum)\b/i.test(o.textContent)));
  ok('alcohol still held back outside the Ayurveda view', !alc);
  // 5. search finds a food by an ENVIS name
  await pg.evaluate(() => { const b = document.querySelector('#dg-lens [data-v="both"]'); b && b.click(); }); await pg.waitForTimeout(300);
  await pg.fill('#dg-q', 'navaranellu'); await pg.waitForTimeout(300);
  const opts = await pg.locator('#dg-a option').allInnerTexts();
  ok('typing an ENVIS name narrows the list to rice foods', opts.some(o => /Rice/.test(o)), opts.slice(0, 4).join(' / '));
  ok('no page errors', errs.length === 0, errs.join(' ; '));
  await b.close();
})();
