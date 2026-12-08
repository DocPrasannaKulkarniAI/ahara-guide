/* v2.5 checks: photographs on request, [A] marker, Malayalam name for Rice raw milled.
   Wikimedia Commons is replaced by a mock, because the test machine has no internet. Usage: node test/t6.js desk|mob */
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC', 'base64');
(async () => {
  const dev = process.argv[2] || 'desk';
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const pg = await b.newPage({ viewport: dev === 'desk' ? { width: 1280, height: 900 } : { width: 390, height: 800 } });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  let apiCalls = 0, imgCalls = 0, mode = 'ok';
  await pg.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.startsWith('https://commons.wikimedia.org/w/api.php')) {
      apiCalls++;
      if (mode === 'down') return r.fulfill({ status: 500, body: 'x' });
      const q = decodeURIComponent((u.match(/gsrsearch=([^&]*)/) || [])[1] || '').toLowerCase();
      if (mode === 'empty') return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ batchcomplete: '' }) });
      const word = ['rice', 'ghee', 'milk', 'amaranth'].find(w => q.includes(w));
      if (!word) return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ batchcomplete: '' }) });
      const T = word[0].toUpperCase() + word.slice(1);
      return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ query: { pages: { 11: { title: 'File:' + T + ' grains photo.jpg', index: 1, imageinfo: [{ width: 1400, mime: 'image/jpeg', thumburl: 'https://upload.wikimedia.org/mock/' + word + '.png', descriptionurl: 'https://commons.wikimedia.org/wiki/File:' + T + '_grains_photo.jpg', extmetadata: { Artist: { value: '<a href="//x">Jane <b>Doe</b></a>' }, LicenseShortName: { value: 'CC BY-SA 4.0' }, LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0' } } }] } } } }) });
    }
    if (u.startsWith('https://upload.wikimedia.org/') || u.startsWith('https://images.example-stock.test/')) { imgCalls++; return r.fulfill({ contentType: 'image/png', body: PNG }); }
    return r.abort();
  });
  await pg.goto('http://localhost:8124/index.html'); await pg.waitForTimeout(500);
  const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' | ' + x : '')); if (!c) process.exitCode = 1; };
  const nav = t => (dev === 'desk' ? '.dtabs' : '.bnav') + ` [data-tab="${t}"]`;
  const txt = async sel => (await pg.locator(sel).innerText().catch(() => ''));
  await pg.click(nav('drugs')); await pg.waitForTimeout(300);

  // [A] marker
  const opts = await pg.$$eval('#dg-a option', a => a.map(o => ({ v: o.value, t: o.textContent })));
  const rice = opts.find(o => o.v === 'A015');
  ok('[A] after a food that has Ayurveda details (Rice, raw, milled)', rice && / \[A\]$/.test(rice.t), rice && rice.t);
  const fromData = await pg.evaluate(() => Object.keys(DP_FOODS.f).filter(c => !DP_DRUGS.hasAyu(c)).slice(0, 400));
  const noA = opts.filter(o => o.v && fromData.includes(o.v));
  ok('no [A] on foods without Ayurveda details', noA.length > 20 && noA.every(o => !/\[A\]/.test(o.t)), noA.length + ' checked');
  const nA = (await pg.$$eval('#dg-a option', a => a.filter(o => / \[A\]$/.test(o.textContent)).length));
  ok('legend explains [A] and its count matches the list', new RegExp('\\[A\\] after a food means.*: ' + nA + ' of the ').test(await txt('.dg-legend')), 'count ' + nA);
  ok('[A] also shows in the compare selects', (await pg.$$eval('#dg-b option', a => a.some(o => / \[A\]$/.test(o.textContent)))));

  // Malayalam for rice
  await pg.selectOption('#dg-a', 'A015'); await pg.waitForTimeout(200);
  await pg.click('#dg-langs-btn'); await pg.check('#dg-langs-pop input[value="Malayalam"]'); await pg.click('#dg-langs-btn'); await pg.waitForTimeout(250);
  const t = await txt('#dg-out');
  ok('Rice, raw, milled now has a Malayalam name', /Name in Malayalam\s+Pachari, Ari/.test(t.replace(/\n+/g, ' ')) && !/Not recorded for this food/.test(t.split('Name in Malayalam')[1].slice(0, 40)), (t.match(/Name in Malayalam[^\n]*\n?[^\n]*/) || [''])[0].replace(/\s+/g, ' '));
  ok('other rice entries kept their names (parboiled: Puzhungal ari)', await pg.evaluate(() => DP_FOODS.f.A014.ln.Malayalam === 'Puzhungal ari' && DP_FOODS.f.A013.ln.Malayalam === 'Kuthari'));

  // images: off until asked
  ok('"Want to see the image?" is shown, unticked, for one food', (await txt('.dg-img label')).trim() === 'Want to see the image?' && !(await pg.isChecked('#dg-img')));
  ok('nothing was requested from Wikimedia before ticking', apiCalls === 0 && imgCalls === 0, apiCalls + ' api, ' + imgCalls + ' images');
  ok('no gallery before ticking', (await pg.locator('.dg-fig').count()) === 0);
  await pg.check('#dg-img'); await pg.waitForSelector('.dg-fig .dg-im', { timeout: 5000 }); await pg.waitForTimeout(200);
  ok('picture appears at the end, after the table', await pg.evaluate(() => { const t = document.querySelector('.dgt').getBoundingClientRect(), i = document.querySelector('.dg-img').getBoundingClientRect(); return i.top >= t.bottom - 1; }));
  ok('picture has a descriptive alt text', /Photograph of Rice/.test(await pg.getAttribute('.dg-im', 'alt')));
  const cr = await txt('#dg-cred');
  ok('small credits: author, licence, file page, site URL', /Jane Doe/.test(cr) && /CC BY-SA 4\.0/.test(cr) && /file page/.test(cr) && /commons\.wikimedia\.org/.test(cr), cr.replace(/\s+/g, ' ').slice(0, 220));
  ok('credit links open in a new tab and are https', await pg.$$eval('#dg-cred a', a => a.length >= 3 && a.every(x => x.target === '_blank' && x.rel.includes('noopener') && /^https:\/\//.test(x.href))));
  ok('automatic matches are labelled', /Automatic match from the food name/.test(await txt('.dg-fig')));
  ok('no markup from the author field leaks into the page', !(await pg.locator('#dg-cred b').count()));
  await pg.uncheck('#dg-img'); await pg.waitForTimeout(150);
  ok('unticking clears the gallery', (await pg.locator('.dg-fig').count()) === 0);
  await pg.check('#dg-img'); await pg.waitForTimeout(400);
  ok('ticking again uses the cache (no second lookup for the same food)', apiCalls <= 3, apiCalls + ' api calls');

  // three foods, one picture each, with the column colours
  await pg.selectOption('#dg-b', 'T013'); await pg.selectOption('#dg-c', 'L002'); await pg.waitForTimeout(800);
  ok('plural label for several foods', (await txt('.dg-img label')).trim() === 'Want to see the images?');
  ok('three figures keyed c0, c1, c2', await pg.evaluate(() => ['c0', 'c1', 'c2'].every(c => document.querySelector('.dg-fig.' + c))));
  ok('foods with no free photograph say so', /No free photograph was found/.test(await txt('#dg-gal')) || (await pg.locator('.dg-fig .dg-im').count()) === 3);

  // approved entry: used without any lookup and without the automatic-match label
  await pg.evaluate(() => { window.DP_IMAGES.A001 = { s: 'pexels', u: 'https://images.example-stock.test/a.png', p: 'https://www.pexels.com/photo/test-1/', a: 'Sam Roe', l: 'Pexels License', lu: 'https://www.pexels.com/license/' }; });
  const before = apiCalls;
  await pg.selectOption('#dg-a', 'A001'); await pg.waitForSelector('#dg-fig-0 .dg-im', { timeout: 5000 }); await pg.waitForTimeout(300);
  ok('approved stock entry shows without a Commons lookup for it', await pg.evaluate(() => document.querySelector('#dg-fig-0 img').src.startsWith('https://images.example-stock.test/')));
  ok('approved entry carries no automatic-match label', !/Automatic match/.test(await txt('#dg-fig-0')));
  ok('stock credit names photographer, licence and site URL', /Sam Roe/.test(await txt('#dg-cred')) && /Pexels/.test(await txt('#dg-cred')) && /pexels\.com/.test(await txt('#dg-cred')));

  // failure paths
  mode = 'down'; await pg.evaluate(() => { for (const k of ['W504']) delete window.DP_IMAGES[k]; });
  await pg.selectOption('#dg-b', ''); await pg.selectOption('#dg-c', ''); await pg.selectOption('#dg-a', 'B001'); await pg.waitForTimeout(800);
  ok('offline source gives a clear message, not a broken page', /Could not reach the photograph source/.test(await txt('#dg-gal')));
  mode = 'empty'; await pg.selectOption('#dg-a', 'C001'); await pg.waitForTimeout(800);
  ok('no match gives a plain message', /No free photograph was found/.test(await txt('#dg-gal')));

  // the choice is remembered, and the clear button leaves it alone
  await pg.click('#dg-clear'); await pg.waitForTimeout(200);
  await pg.selectOption('#dg-a', 'A015'); await pg.waitForTimeout(300);
  ok('Clear keeps the picture choice (box still ticked for the next food)', await pg.isChecked('#dg-img'));
  // scan and illustration filter (same rule as the review tool)
  const sc = await pg.evaluate(() => {
    const FI = window.DP_FOODIMG, base = { author: 'Jane Doe', credit: 'Own work', cats: 'Rice', date: '2019', desc: 'Rice', mime: 'image/jpeg', w: 1400, lic: 'CC BY 4.0' };
    const mk = (title, o) => Object.assign({}, base, { title: 'File:' + title }, o || {});
    const bad = [mk('Bodl Arch.Selden.A.1 roll113D frame28.jpg', { author: 'Unknown author', credit: 'Bodleian Libraries' }), mk('Farm and garden annual (16200929368).jpg'), mk('The wonderful new rose hoosier beauty (16201361360).jpg'), mk('New floral guide (16243294773).jpg'),
      mk('x.jpg', { cats: 'Internet Archive Book Images' }), mk('x.jpg', { desc: 'Identifier: farmgarden1920' }), mk('x.jpg', { date: '1895' }), mk('x.jpg', { author: 'Unknown author', credit: 'Wellcome Collection' })];
    const good = [mk('Rice grains on a plate.jpg'), mk('Cooked basmati rice in a bowl.jpg'), mk('Garden cress seeds.jpg', { author: 'Unknown author', credit: 'Own work' })];
    return { bad: bad.map(c => FI.acceptable(c)), good: good.map(c => FI.acceptable(c)) };
  });
  ok('scans, codex pages and catalogue pages are all refused', sc.bad.every(x => x === false), JSON.stringify(sc.bad));
  ok('ordinary food photographs are still accepted', sc.good.every(x => x === true), JSON.stringify(sc.good));
  ok('page errors none', errs.length === 0, errs.join(' | '));
  await b.close();
})();
