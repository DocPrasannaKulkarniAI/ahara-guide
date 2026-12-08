// Contrast + overlap audit. Usage: node audit.js desk|mob light|dark
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
async function ms(pg, id, vals) { await pg.click('#' + id + '-btn'); for (const v of vals) await pg.check('#' + id + '-pop input[value="' + v + '"]'); await pg.click('#' + id + '-btn'); }
(async () => {
  const dev = process.argv[2] || 'desk', theme = process.argv[3] || 'light';
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const pg = await b.newPage({ viewport: dev === 'desk' ? { width: 1280, height: 900 } : { width: 390, height: 800 }, colorScheme: theme });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC', 'base64');
  await pg.route('**/*', r => { const u = r.request().url();
    if (u.startsWith('https://commons.wikimedia.org/w/api.php')) { const q = decodeURIComponent((u.match(/gsrsearch=([^&]*)/) || [])[1] || '').toLowerCase(); const w = ['ghee', 'milk', 'amaranth'].find(x => q.includes(x)); if (!w) return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' });
      return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ query: { pages: { 1: { title: 'File:' + w + ' photo.jpg', index: 1, imageinfo: [{ width: 1200, mime: 'image/jpeg', thumburl: 'https://upload.wikimedia.org/m/' + w + '.png', descriptionurl: 'https://commons.wikimedia.org/wiki/File:x.jpg', extmetadata: { Artist: { value: 'Jane Doe' }, LicenseShortName: { value: 'CC BY-SA 4.0' }, LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0' } } }] } } } }) }); }
    if (u.startsWith('https://upload.wikimedia.org/')) return r.fulfill({ contentType: 'image/png', body: PNG });

    if (u.includes('open-meteo.com')) {
      const days = [], tx = [], tn = [], pr = [], rh = [], t0 = new Date('2026-11-23');
      for (let i = 0; i < 22; i++) { const d = new Date(t0.getTime() + i * 86400000); days.push(d.toISOString().slice(0, 10)); const fc = i >= 15; tx.push(fc ? 28 : 34); tn.push(fc ? 23 : 25); pr.push(fc ? (i % 2 ? 18 : 9) : 0); }
      for (let i = 0; i < 22 * 24; i++) rh.push(i >= 15 * 24 ? 88 : 55);
      return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ daily: { time: days, temperature_2m_max: tx, temperature_2m_min: tn, precipitation_sum: pr }, hourly: { relative_humidity_2m: rh } }) });
    }
    if (u.startsWith('http://localhost')) return r.continue(); return r.abort(); });
  await pg.goto('http://localhost:8124/index.html'); await pg.waitForTimeout(500);
  if (theme === 'dark') await pg.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark')); else await pg.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  await pg.selectOption('#f-state', 'Karnataka'); await pg.selectOption('#f-ritu', 'Grishma'); await pg.click('[data-pk="PV"]');
  await ms(pg, 'f-conds', ['t2dm']); await pg.check('[data-aud="nut"]'); await pg.check('[data-aud="ayu"]'); await ms(pg, 'f-dis', ['Jvara']);
  await pg.click('#go'); await pg.waitForSelector('#panel-week .card', { timeout: 20000 }); await pg.waitForTimeout(400);
  const nav = t => (dev === 'desk' ? '.dtabs' : '.bnav') + ` [data-tab="${t}"]`;
  const tabs = process.env.TABS ? process.env.TABS.split(',') : ['profile', 'week', 'eat', 'menu', 'recipes', 'drugs', 'book', 'refs', 'method'];
  const fn = () => {
    function parse(c) { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map(x => parseFloat(x)); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
    function lum(c) { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); }
    function blend(top, bot) { const a = top.a; return { r: top.r * a + bot.r * (1 - a), g: top.g * a + bot.g * (1 - a), b: top.b * a + bot.b * (1 - a), a: 1 }; }
    function bgOf(el) { const stack = []; let e = el; while (e) { const cs = getComputedStyle(e); const c = parse(cs.backgroundColor); if (cs.backgroundImage !== 'none' && /gradient/.test(cs.backgroundImage)) { stack.push({ grad: true }); } if (c && c.a > 0) { stack.push(c); if (c.a >= 1) break; } e = e.parentElement; }
      let base = { r: 255, g: 255, b: 255, a: 1 }; for (let i = stack.length - 1; i >= 0; i--) { if (stack[i].grad) return null; base = blend(stack[i], base); } return base; }
    const out = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set(); let n;
    while ((n = walker.nextNode())) {
      const t = n.textContent.trim(); if (!t) continue; const el = n.parentElement; if (!el || seen.has(el)) continue;
      const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue;
      let hid = false, e = el; while (e) { if (e.hidden || getComputedStyle(e).display === 'none') { hid = true; break; } e = e.parentElement; } if (hid) continue;
      seen.add(el);
      const fg = parse(cs.color), bg = bgOf(el); if (!fg || !bg) continue; const f = fg.a < 1 ? blend(fg, bg) : fg;
      const L1 = lum(f), L2 = lum(bg), ratio = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
      const size = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700, large = size >= 24 || (size >= 18.66 && bold);
      if (ratio < (large ? 3 : 4.5)) out.push({ ratio: +ratio.toFixed(2), text: t.slice(0, 40), cls: el.className.toString().slice(0, 40), tag: el.tagName, fg: cs.color, bg: `rgb(${Math.round(bg.r)},${Math.round(bg.g)},${Math.round(bg.b)})` });
    }
    return out;
  };
  const overlapFn = () => {
    const els = [...document.querySelectorAll('.rfs')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && e.offsetParent !== null && e.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }); });
    const rects = els.map(e => ({ e, r: e.getBoundingClientRect() })); const bad = [];
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) { const a = rects[i].r, c = rects[j].r; if (a.left < c.right - 0.5 && c.left < a.right - 0.5 && a.top < c.bottom - 0.5 && c.top < a.bottom - 0.5) bad.push([rects[i].e.textContent, rects[j].e.textContent]); }
    // each ref number against the text that follows / precedes on the same line: compare with neighbouring text node rects
    const clash = [];
    els.forEach(e => { const r = e.getBoundingClientRect(); const nx = e.nextSibling, pv = e.previousSibling; [nx, pv].forEach(s => { if (!s || s.nodeType !== 3 || !s.textContent.trim()) return; const rg = document.createRange(); rg.selectNodeContents(s); [...rg.getClientRects()].forEach(q => { if (q.width && Math.abs(q.top - r.top) < 3 && q.left < r.right - 1 && r.left < q.right - 1 && q.right - q.left > 2 && !(q.right <= r.left + 1 || q.left >= r.right - 1)) clash.push(e.textContent + ' vs ' + s.textContent.slice(0, 20)); }); }); });
    // list marker vs summary
    const mk = [...document.querySelectorAll('ol.refs > li')].filter(l => l.offsetParent).map(li => { const n = li.querySelector('.rn'), c = li.querySelector('.rcite'); if (!n || !c) return 'no-badge'; const a = n.getBoundingClientRect(), d = c.getBoundingClientRect(); return a.right > d.left - 2 ? 'overlap ' + li.id : null; }).filter(Boolean);
    const hs = document.documentElement.scrollWidth > window.innerWidth + 1;
    return { refs: els.length, sup_overlaps: bad.slice(0, 5), text_clash: clash.slice(0, 5), refmarker: mk.slice(0, 5), hscroll: hs };
  };
  let total = 0;
  for (const t of tabs) {
    await pg.click(nav(t)).catch(() => {}); await pg.waitForTimeout(250);
    if (t === 'recipes') { await pg.click('[data-rk="g:grain"]').catch(() => {}); await pg.click('[data-rk="fac:protein"]').catch(() => {}); await pg.waitForTimeout(400); }
    if (t === 'drugs') { await pg.selectOption('#dg-a', 'T013').catch(() => {}); await pg.selectOption('#dg-b', 'L002').catch(() => {}); await pg.selectOption('#dg-c', 'A001').catch(() => {}); await pg.check('#dg-where').catch(() => {}); await pg.click('#dg-langs-btn').catch(() => {}); await pg.check('#dg-langs-pop [data-all]').catch(() => {}); await pg.click('#dg-langs-btn').catch(() => {}); await pg.check('#dg-img').catch(() => {}); await pg.waitForTimeout(1200); }
    if (t === 'refs') { await pg.$$eval('#panel-refs ol.refs details', l => l.slice(0, 6).forEach(d => d.open = true)); }
    if (t === 'eat') { await pg.$$eval('#panel-eat details', l => l.slice(0, 3).forEach(d => d.open = true)); }
    const low = await pg.evaluate(fn); const ov = await pg.evaluate(overlapFn); total += low.length;
    console.log(`[${dev}/${theme}] ${t}: low-contrast=${low.length} refs=${ov.refs} overlaps=${JSON.stringify(ov.sup_overlaps)} clash=${JSON.stringify(ov.text_clash)} marker=${JSON.stringify(ov.refmarker)} hscroll=${ov.hscroll}`);
    low.slice(0, 8).forEach(x => console.log('   ', JSON.stringify(x)));
    await pg.screenshot({ path: `aud_${dev}_${theme}_${t}.png`, fullPage: false });
  }
  console.log('TOTAL low contrast:', total, 'ERRORS:', errs);
  await b.close();
})();
