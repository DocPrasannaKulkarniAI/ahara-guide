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
  const tabs = ['week', 'eat', 'menu', 'recipes'];
  if (dev !== 'desk') { await pg.click(nav('profile')); await pg.waitForTimeout(300); }
  await ms(pg, 'f-conds', ['t2dm']); await ms(pg, 'f-conds', ['masld']); await ms(pg, 'f-dis', ['Jvara']); await pg.waitForTimeout(1200);
  const out = {};
  for (const t of tabs) {
    await pg.click(nav(t)); await pg.waitForTimeout(500);
    if (t === 'recipes') { await pg.click('[data-rk="g:grain"]'); await pg.click('[data-rk="g:pulse"]'); await pg.waitForTimeout(700); }
    await pg.waitForTimeout(300);
    const terms = await pg.$$eval('#panel-' + t + ' .gl', l => l.map(b => b.dataset.gl));
    out[t] = terms; console.log(t, terms.length, terms.join(','));
  }
  // open every note in the week tab, check visibility, overlap, contrast
  await pg.click(nav('week')); await pg.waitForTimeout(300);
  const btns = await pg.$$('#panel-week .gl');
  for (const b of btns) { await b.scrollIntoViewIfNeeded(); await b.click(); }
  await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    const notes = [...document.querySelectorAll('#panel-week .gl-note')].filter(n => !n.hidden);
    const bad = []; const ratio = (a, b) => { const L = c => { const [r, g, bl] = c.match(/\d+(\.\d+)?/g).map(Number).slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * bl; }; const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    const bgOf = e => { for (; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; } return 'rgb(255,255,255)'; };
    notes.forEach(n => { const cs = getComputedStyle(n); const rr = ratio(cs.color, bgOf(n)); if (rr < 4.5) bad.push([n.id, rr.toFixed(2)]); const refs = [...n.querySelectorAll('a.rf')]; refs.forEach(a => { const rr2 = ratio(getComputedStyle(a).color, bgOf(a)); if (rr2 < 4.5) bad.push(['ref', a.textContent, rr2.toFixed(2)]); }); const bx = [...n.querySelectorAll('a.rf')].map(a => a.getBoundingClientRect()); for (let i = 0; i < bx.length; i++) for (let j = i + 1; j < bx.length; j++) { const A = bx[i], B = bx[j]; if (A.left < B.right && B.left < A.right && A.top < B.bottom && B.top < A.bottom) bad.push(['overlap', n.id]); } });
    return { open: notes.length, bad, hscroll: document.documentElement.scrollWidth > innerWidth + 1, ndash: /—/.test(document.body.innerText) };
  });
  console.log('OPEN NOTES', JSON.stringify(r));
  await pg.screenshot({ path: `gl_${dev}.png`, fullPage: false });
  // sample note text
  console.log('SAMPLE:', (await pg.$$eval('#panel-week .gl-note', l => l.slice(0, 2).map(n => n.innerText.replace(/\s+/g, ' ').slice(0, 420)))).join(' || '));
  // click again closes
  await btns[0].click(); console.log('toggle closes:', await pg.evaluate(() => document.querySelector('#panel-week .gl').getAttribute('aria-expanded')));
  // method tab glossary and reference numbering
  await pg.click(nav('refs')); await pg.waitForTimeout(300);
  console.log('method glossary dt count:', await pg.$$eval('#panel-refs dl.gl-list dt', l => l.length), '| refs listed:', await pg.$$eval('#panel-refs ol.refs > li', l => l.length));
  // ref link from a note opens reference
  await pg.click(nav('week')); await pg.waitForTimeout(300);
  const first = await pg.$('#panel-week .gl'); await first.click();
  const rl = await pg.$('#panel-week .gl-note:not([hidden]) a.rf'); const rn = await rl.getAttribute('data-rn'); await rl.click(); await pg.waitForTimeout(400);
  console.log('ref click -> tab:', await pg.evaluate(() => document.body.dataset.tab), 'ref', rn, 'open:', await pg.evaluate(n => { const d = document.querySelector('#ref-' + n + ' details'); return d && d.open; }, rn));
  // audience off: only nutrition professional
  if (dev !== 'desk') { await pg.click(nav('profile')); await pg.waitForTimeout(300); }
  await pg.check('[data-aud="nut"]'); await pg.uncheck('[data-aud="pub"]'); await pg.waitForTimeout(800);
  await pg.click(nav('week')); await pg.waitForTimeout(400);
  console.log('pub off: body gl =', await pg.evaluate(() => document.body.dataset.gl), '| clickable:', await pg.$$eval('#panel-week .gl', l => l.length && getComputedStyle(l[0]).pointerEvents));
  // print section
  if (dev !== 'desk') { await pg.click(nav('profile')); await pg.waitForTimeout(300); }
  await pg.check('[data-aud="pub"]'); await pg.waitForTimeout(800);
  await pg.emulateMedia({ media: 'print' }); await pg.evaluate(() => window.dispatchEvent(new Event('beforeprint'))); await pg.waitForTimeout(300);
  console.log('PRINT words explained:', await pg.evaluate(() => { const s = document.querySelector('#print-gl'); return s ? [...s.querySelectorAll('dt')].length + ' terms, visible=' + (getComputedStyle(s).display !== 'none') + ', notes shown=' + [...document.querySelectorAll('.gl-note')].filter(n => getComputedStyle(n).display !== 'none').length : 'none'; }));
  await pg.pdf({ path: `gl_${dev}.pdf`, format: 'A4' }).catch(e => console.log('pdf err', e.message));
  await pg.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  console.log('ERRORS:', JSON.stringify(errs));
  await b.close();
})();
