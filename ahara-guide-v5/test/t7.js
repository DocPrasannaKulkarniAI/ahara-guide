/* Review tool checks (Commons mocked). Needs a server for the project root on port 8130:  python3 -m http.server 8130 */
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ acceptDownloads: true }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  const meta = (t, a, l, x) => ({ title: 'File:' + t, index: 1, imageinfo: [{ width: 1400, mime: 'image/jpeg', thumburl: 'https://upload.wikimedia.org/m/' + encodeURIComponent(t), descriptionurl: 'https://commons.wikimedia.org/wiki/File:' + t.replace(/ /g, '_'), extmetadata: Object.assign({ Artist: { value: a }, LicenseShortName: { value: l }, LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0' } }, x || {}) }] });
  await pg.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('api.php')) return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ query: { pages: { 1: meta('Rice A.jpg', 'Ann', 'CC BY-SA 4.0'), 2: meta('Rice B.jpg', 'Bo', 'CC0'), 3: Object.assign(meta('Rice C.jpg', 'Cy', 'All rights reserved'), {}),
      /* scans and illustrations with a free licence: must not be offered */
      4: meta('Bodl Arch.Selden.A.1 roll113D frame28.jpg', 'Unknown author', 'CC BY 4.0'), 5: meta('Farm and garden annual (16200929368).jpg', 'Internet Archive Book Images', 'No restrictions'),
      6: meta('The wonderful new rose hoosier beauty (16201361360).jpg', 'Internet Archive Book Images', 'No restrictions'), 7: meta('New floral guide (16243294773).jpg', 'Internet Archive Book Images', 'CC BY 2.0'),
      8: meta('Rice D.jpg', 'Di', 'CC BY 4.0', { Categories: { value: 'Rice|Illustrations from books' } }) /* title is clean; the categories give it away */ } } }) });
    return r.fulfill({ status: 200, contentType: 'image/gif', body: Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64') });
  });
  await pg.goto('http://localhost:8130/tools/image-review.html'); await pg.waitForTimeout(600);
  const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' | ' + x : '')); if (!c) process.exitCode = 1; };
  ok('lists foods and starts at the first', /of 814|0 approved of 814/.test(await pg.innerText('#prog')) && (await pg.locator('#cur h2').count()) === 1, await pg.innerText('#prog'));
  await pg.waitForSelector('.cand'); const n = await pg.locator('.cand').count();
  ok('shows free-licence photographs only (All rights reserved, codex pages, catalogue scans and a book-illustration category are left out)', n === 2, n + ' candidates');
  await pg.locator('.cand').first().click(); await pg.waitForTimeout(300);
  ok('clicking a candidate approves it', /1 approved of 814/.test(await pg.innerText('#prog')) && /Approved:/.test(await pg.innerText('#cur')));
  await pg.click('#s-ok'); ok('stock form refuses incomplete details', /Enter an https image URL/.test(await pg.innerText('#msg')));
  await pg.click('#next'); await pg.waitForTimeout(300);
  await pg.fill('#s-u', 'https://images.pexels.com/photos/1/x.jpeg'); await pg.fill('#s-p', 'https://www.pexels.com/photo/x-1/'); await pg.fill('#s-a', 'Sam Roe'); await pg.fill('#s-l', 'Pexels License'); await pg.fill('#s-lu', 'https://www.pexels.com/license/');
  await pg.click('#s-ok'); await pg.waitForTimeout(300);
  ok('stock photograph saved for the second food', /2 approved of 814/.test(await pg.innerText('#prog')));
  ok('http (not https) stock URLs are refused', await (async () => { await pg.click('#next'); await pg.fill('#s-u', 'http://x.test/a.jpg'); await pg.fill('#s-p', 'https://p.test/'); await pg.fill('#s-a', 'A'); await pg.fill('#s-l', 'L'); await pg.click('#s-ok'); return /Enter an https/.test(await pg.innerText('#msg')); })());
  const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#dl')]);
  const txt = require('fs').readFileSync(await dl.path(), 'utf8');
  ok('download is images.js with both entries', /window\.DP_IMAGES = \{/.test(txt) && /"s":"commons"/.test(txt) && /"s":"pexels"/.test(txt) && /Sam Roe/.test(txt));
  ok('no em dash in the generated file', !/\u2014/.test(txt));
  // the app accepts the generated file
  const app = await ctx.newPage(); await app.route('**/images.js', r => r.fulfill({ contentType: 'text/javascript', body: txt }));
  await app.route('**/*', r => r.request().url().startsWith('http://localhost') ? r.fallback() : r.abort());
  await app.goto('http://localhost:8124/index.html'); await app.waitForTimeout(500);
  const keys = await app.evaluate(() => Object.keys(window.DP_IMAGES));
  ok('app loads the approved entries', keys.length === 2, keys.join(','));
  ok('page errors none', errs.length === 0, errs.join(' | '));
  await b.close();
})();
