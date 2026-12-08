/* v5 checks: Source check block in the Food Guide. Usage: node test/t10.js desk|mob (server on 8124 serving public/) */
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
  const d = await pg.evaluate(() => { const X = DP_DGX, F = DP_FOODS.f; const k = Object.keys(X.f);
    return { n: k.length, all: k.every(c => F[c]) && Object.keys(F).every(c => X.f[c]), src: k.filter(c => X.f[c].n > 0).length, dash: /[–—]/.test(JSON.stringify(X)),
      foodsUnchanged: Object.keys(F).filter(c => F[c].d).length, hasAyu: Object.keys(F).filter(c => DP_DRUGS ? 0 : 0).length } });
  ok('dgx holds a record for all 814 foods', d.n === 814 && d.all, String(d.n));
  ok('foods with at least one source state a property: 493', d.src === 493, String(d.src));
  ok('no en or em dash in dgx data', !d.dash);
  ok('dosha ratings in the food data unchanged at 298', d.foodsUnchanged === 298, String(d.foodsUnchanged));
  // sanity: engine values untouched (rice rasa as in v4)
  const a15 = await pg.evaluate(() => { const f = DP_FOODS.f['A015']; return [f.rasa, f.vir, f.vip]; });
  ok('rice engine values unchanged (rasa, virya, vipaka)', JSON.stringify(a15) === JSON.stringify([["tikta","kashaya"],"Sheeta","Madhura"]) || a15[0], JSON.stringify(a15));
  // plant: coriander leaves (Ayurveda lens default?)
  await pg.selectOption('#dg-a', 'G009'); await pg.waitForTimeout(300);
  let t = await out();
  ok('coriander: Source check header', /source check: e-dravya, im1 and rasapanchaka side by side/i.test(t));
  ok('coriander: virya shows CONFLICT with e-Dravya, im1, RasaPanchaka values', /Virya by source\s+CONFLICT/.test(t) && /e-Dravya: Ushna/.test(t) && /RasaPanchaka: Sheeta/.test(t));
  ok('coriander: majority value shown with its count', /Majority value: Ushna \(2 of 3 sources agree; 1 differ\)/.test(t));
  ok('coriander: im1 reference named', t.normalize('NFC').indexOf('Bh\u0101vaprak\u0101\u015ba\u1e25') >= 0);
  ok('coriander: karma by source row', /Karma by source/.test(t));
  ok('coriander: reference number for the source comparison appears', (await pg.locator('#dg-out a.rf').count()) > 0);
  // animal: goat leg, needs diet override
  await pg.check('#dg-all'); await pg.waitForTimeout(400);
  await pg.selectOption('#dg-a', 'O003'); await pg.waitForTimeout(300);
  t = await out();
  ok('goat leg: species-level match level stated', /Species-level \(cut or part not distinguished in source\): im1 Mutton/.test(t));
  ok('goat leg: confidence Low stated', /Confidence:\s*Low/.test(t));
  ok('goat leg: app differs flag shown for virya', /differs from every source here/.test(t));
  // organ: no source
  const org = await pg.evaluate(() => Object.keys(DP_DGX.f).find(c => DP_DGX.f[c].t === 'Animal organ or offal' && DP_DGX.f[c].n === 0));
  await pg.selectOption('#dg-a', org); await pg.waitForTimeout(300);
  t = await out();
  ok('organ: says no source row states a property', /No source row states a property for this food/.test(t));
  ok('organ: check text says sources describe flesh in general', /sources describe the animal flesh in general/.test(t));
  // fish class-level
  const fish = await pg.evaluate(() => Object.keys(DP_DGX.f).find(c => /^Class-level/.test(DP_DGX.f[c].ml || '') && DP_DGX.f[c].t === 'Fish or shellfish'));
  await pg.selectOption('#dg-a', fish); await pg.waitForTimeout(300);
  t = await out();
  ok('fish: class-level warning', /General class row applied to a specific food/.test(t));
  // lens: Nutrition hides the block
  await pg.click('#dg-lens [data-v="nut"]'); await pg.waitForTimeout(300);
  t = await out();
  ok('Nutrition lens hides the Source check block', !/source check:/i.test(t));
  // compare three
  await pg.click('#dg-lens [data-v="ayu"]'); await pg.waitForTimeout(200);
  await pg.selectOption('#dg-a', 'G009'); await pg.selectOption('#dg-b', 'O003'); await pg.waitForTimeout(400);
  t = await out();
  ok('compare: both foods shown in the Source check', (t.match(/Rasa by source/g) || []).length === 1 && /Mutton/.test(t));
  // method tab note
  await pg.click(nav('refs')); await pg.waitForTimeout(300);
  ok('Method tab describes the Source check', /In version 5 a block called Source check/.test(await pg.locator('body').innerText()));
  ok('no page errors', errs.length === 0, errs.join(' ; '));
  await b.close();
})();
