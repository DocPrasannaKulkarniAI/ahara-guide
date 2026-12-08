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
  const txt = async sel => (await pg.locator(sel).innerText().catch(() => ''));
  const HIN = /\b(ke|ka|ki|ko|se|mein|hai|hain|aur|tatha|liye|wale|wala|hue|karna|karne|chahiye|nahin|par)\b/i;
  const nav = t => (dev === 'desk' ? '.dtabs' : '.bnav') + ` [data-tab="${t}"]`;
  const goTab = async t => { await pg.click(nav(t)); await pg.waitForTimeout(250); };
  const prof = async () => { if (dev !== 'desk') await goTab('profile'); };
  const run = async () => { await prof(); await pg.click('#go'); await pg.waitForSelector('#panel-week .card', { timeout: 20000 }); await pg.waitForTimeout(500); };
  const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' | ' + x : '')); if (!c) process.exitCode = 1; };
  await prof();
  // ---- 1. dropdown defaults and behaviour
  ok('conditions face defaults to None', (await txt('#f-conds-btn')) === 'None');
  ok('ayurvedic face defaults to None', (await txt('#f-dis-btn')) === 'None');
  ok('lists closed at start', await pg.locator('#f-conds-pop').isHidden() && await pg.locator('#f-dis-pop').isHidden());
  await pg.click('#f-conds-btn'); ok('opens on click', await pg.locator('#f-conds-pop').isVisible() && (await pg.getAttribute('#f-conds-btn', 'aria-expanded')) === 'true');
  ok('None ticked by default', await pg.isChecked('#f-conds-pop [data-none]'));
  await pg.check('#f-conds-pop input[value="t2dm"]'); await pg.check('#f-conds-pop input[value="htn"]');
  ok('None unticks when something is chosen', !(await pg.isChecked('#f-conds-pop [data-none]')));
  ok('face shows count and names', /^2 selected: /.test(await txt('#f-conds-btn')), await txt('#f-conds-btn'));
  await pg.keyboard.press('Escape'); ok('Escape closes', await pg.locator('#f-conds-pop').isHidden());
  await pg.click('#f-conds-btn'); await pg.check('#f-conds-pop [data-none]');
  ok('None clears all', (await txt('#f-conds-btn')) === 'None' && !(await pg.isChecked('#f-conds-pop input[value="t2dm"]')));
  await pg.check('#f-conds-pop input[value="t2dm"]'); await pg.click('h3'); ok('outside click closes', await pg.locator('#f-conds-pop').isHidden());
  await ms(pg, 'f-dis', ['Jvara', 'Prameha']);
  ok('two Ayurvedic conditions', /^2 selected: /.test(await txt('#f-dis-btn')), await txt('#f-dis-btn'));
  const st = await pg.evaluate(() => JSON.parse(localStorage.getItem('ag_state')));
  ok('state saved as arrays', Array.isArray(st.ayuDiseases) && st.ayuDiseases.length === 2 && st.conds.join() === 't2dm', JSON.stringify([st.conds, st.ayuDiseases]));
  // ---- 2. both conditions flow through
  await pg.check('[data-aud="ayu"]').catch(() => {});
  await pg.selectOption('#f-diet', 'veg'); await run();
  const wk = await txt('#panel-week');
  ok('week card names both Ayurvedic conditions', /Jvara/.test(wk) && /Prameha/.test(wk));
  // ---- 3. filter: lens both + veg
  await goTab('book'); await pg.click('[data-rk="b:cond"]'); await pg.selectOption('#bk-h', { label: 'JVARA (FEVER)' }).catch(async () => { const o = await pg.$$eval('#bk-h option', a => a.map(x => x.textContent)); console.log('chapters', o.slice(0, 5)); });
  await pg.waitForTimeout(300);
  const info1 = await pg.evaluate(() => { const li = [...document.querySelectorAll('#bk-res ul.pass > li')].map(x => x.querySelector('p').textContent); return { n: li.length, hid: (document.querySelector('.hidnote') || {}).textContent || '', cats: li.map(t => BF.cats(t)), head: document.querySelector('#bk-res > p').textContent }; });
  const leak = info1.cats.filter(c => c.meat || c.egg || c.exc || c.alc || c.proc).length;
  ok('both + veg: no held-back material visible in Jvara chapter', leak === 0, info1.n + ' passages shown | ' + info1.head);
  ok('both + veg: hidden note present', /Not shown for your settings/.test(info1.hid), info1.hid.slice(0, 180));
  const t1 = await txt('#panel-book'); ok('no Hindi function words in Textbook tab (veg/both)', !HIN.test(t1), (t1.match(HIN) || [''])[0]);
  // ---- 4. filter: lens ayu + veg => procedures/exc/alc shown, meat hidden
  await prof(); await pg.click('#f-lens [data-v="ayu"]'); await run(); await goTab('book'); await pg.click('[data-rk="b:cond"]'); await pg.selectOption('#bk-h', { label: 'JVARA (FEVER)' }); await pg.waitForTimeout(300);
  const info2 = await pg.evaluate(() => { const li = [...document.querySelectorAll('#bk-res ul.pass > li')].map(x => x.querySelector('p').textContent); return { n: li.length, c: li.map(t => BF.cats(t)) }; });
  ok('ayu + veg: more passages than both + veg', info2.n > info1.n, info1.n + ' -> ' + info2.n);
  ok('ayu + veg: procedures visible', info2.c.some(c => c.proc));
  ok('ayu + veg: alcohol visible', info2.c.some(c => c.alc));
  ok('ayu + veg: meat still hidden', !info2.c.some(c => c.meat));
  // ---- 5. nonveg + both => meat visible, procedures hidden
  await prof(); await pg.click('#f-lens [data-v="both"]'); await pg.selectOption('#f-diet', 'nonveg'); await run(); await goTab('book'); await pg.click('[data-rk="b:cond"]'); await pg.selectOption('#bk-h', { label: 'JVARA (FEVER)' }); await pg.waitForTimeout(300);
  const info3 = await pg.evaluate(() => { const li = [...document.querySelectorAll('#bk-res ul.pass > li')].map(x => x.querySelector('p').textContent); return { n: li.length, c: li.map(t => BF.cats(t)) }; });
  ok('both + nonveg: meat visible, procedures hidden', info3.c.some(c => c.meat) && !info3.c.some(c => c.proc || c.alc || c.exc), 'shown ' + info3.n);
  // ---- 6. foods tab: Mamsa-varga hidden for veg, shown for nonveg; Madya-varga only in ayu
  await pg.click('[data-rk="b:foods"]'); await pg.waitForTimeout(200);
  const grpsNonveg = await pg.$$eval('#bk-g .chip', a => a.map(x => x.textContent));
  await prof(); await pg.selectOption('#f-diet', 'veg'); await run(); await goTab('book'); await pg.click('[data-rk="b:foods"]'); await pg.fill('#bk-q', 'matsya'); await pg.waitForTimeout(300);
  const mv = await txt('#bk-res'); ok('veg: fish records hidden in search', /^0 entr/.test(mv.trim()) || !/Rohu|Matsya \(/.test(mv), mv.slice(0, 90));
  await pg.fill('#bk-q', 'sura'); await pg.waitForTimeout(250); const sv = await txt('#bk-res'); ok('both: alcohol records hidden in search', !/Madya-varga/.test(sv), sv.slice(0, 80));
  await prof(); await pg.click('#f-lens [data-v="ayu"]'); await pg.selectOption('#f-diet', 'nonveg'); await run(); await goTab('book'); await pg.click('[data-rk="b:foods"]'); await pg.fill('#bk-q', 'sura'); await pg.waitForTimeout(250); const sa = await txt('#bk-res'); ok('ayu: alcohol records shown in search', /Madya-varga|Sura/.test(sa), sa.slice(0, 90));
  // ---- 7. verses: Devanagari shown only in the Ayurveda view
  const refsV = async () => { await goTab('refs'); await pg.waitForTimeout(250); return pg.evaluate(() => ({ n: document.querySelectorAll('#panel-refs blockquote[lang="sa"]').length, txt: [...document.querySelectorAll('#panel-refs blockquote[lang="sa"]')].map(x => x.textContent), cap: [...document.querySelectorAll('#panel-refs figcaption')].map(x => x.textContent), nov: document.querySelectorAll('#panel-refs .rwhat').length, hint: /shown when .Explain in terms of. is set to Ayurveda/.test(document.getElementById('panel-refs').textContent) })); };
  await prof(); await pg.click('#f-lens [data-v="ayu"]'); await run(); const vA = await refsV();
  ok('ayu: verses shown in References', vA.n >= 3, vA.n + ' verses; ' + vA.cap.join(' | ').slice(0, 160));
  ok('ayu: every verse is Devanagari and ends with a verse number', vA.txt.every(t => /[\u0900-\u097F]/.test(t) && /॥[०-९]+॥/.test(t)));
  ok('ayu: rasa locator corrected to 1/14-16', /1\/14-16/.test(await pg.evaluate(() => document.getElementById('panel-refs').textContent)));
  await prof(); await pg.click('#f-lens [data-v="both"]'); await run(); const vB = await refsV();
  ok('both: no verses in References, hint shown', vB.n === 0 && vB.hint, vB.n + ' verses');
  await prof(); await pg.click('#f-lens [data-v="nut"]'); await run(); const vN = await refsV();
  ok('nut: no verses in References', vN.n === 0, vN.n + ' verses');
  ok('page errors none', errs.length === 0, JSON.stringify(errs));
  await b.close();
})();
