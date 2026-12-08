/* Ahara Guide | user interface */
(function () {
  'use strict';
  var E = window.DP_ENGINE, G = window.DP_GUIDE, F = window.DP_FOODS, DIS = window.DP_DISEASE, AK = window.DP_AKAL, C = window.DP_COND, V = window.DP_VARGA, NI = E.NI;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(x, d) { return x == null || isNaN(x) ? '-' : Number(x).toFixed(d == null ? 0 : d); }
  function todayISO() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function ddmmyyyy(iso) { return iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : ''; }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

  /* ---------- state (kept in this browser only) ---------- */
  var S = { state: 'Karnataka', district: '', date: todayISO(), rituOverride: '', prakriti: '', sex: 'F', age: 35, weight: 60, height: 160, activity: 'sedentary', diet: 'veg',
            conds: [], ayuDiseases: [], dg: { a: '', b: '', c: '', langs: [], where: false, img: false, all: false }, lens: 'both', aud: { pub: true, nut: false, ayu: false }, days: 1, seed: 1, langs: [], pregnant: false };
  try { var saved = JSON.parse(localStorage.getItem('ag_state') || 'null'); if (saved) { Object.assign(S, saved, { date: todayISO(), seed: 1 }); if (saved.ayuDisease && !(saved.ayuDiseases || []).length) S.ayuDiseases = [saved.ayuDisease]; delete S.ayuDisease; } } catch (e) {}
  if (!S.dg || typeof S.dg !== 'object') S.dg = { a: '', b: '', c: '', langs: [], where: false }; if (!Array.isArray(S.dg.langs)) S.dg.langs = []; delete S.dg.lang; S.dg.img = !!S.dg.img; S.dg.all = !!S.dg.all; if (!Array.isArray(S.ayuDiseases)) S.ayuDiseases = []; if (!Array.isArray(S.conds)) S.conds = [];
  function save() { try { localStorage.setItem('ag_state', JSON.stringify(S)); } catch (e) {} }
  var R = null, DAY = 0, BUCKET = 'more', WX = { key: '', status: 'idle', data: null };

  /* ---------- references, numbered in order of first appearance ---------- */
  var REFDEF = Object.assign({
    book: ['Ayurvedic Pathya-Apathya Vignan, English translation and critical reference edition. Krishna Das Academy, Varanasi. ISBN 81-218-0053-6. Entries were taken from the workbook of the book supplied by the author on 07/12/2026. The author\'s name is not recorded here because it could not be read reliably from the extracted front matter.', ''],
    ifct: ['Longvah T, Ananthan R, Bhaskarachary K, Venkaiah K. Indian Food Composition Tables 2017. ICMR-NIN, Hyderabad.', 'https://www.nin.res.in/ebooks/IFCT2017_16122024.pdf'],
    indb: ['Vijayakumar A, Dubasi HB, Awasthi A, Jaacks LM. Development of an Indian Food Composition Database. Curr Dev Nutr. 2024;8:103790.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11277795/'],
    rda: ['ICMR-NIN Expert Group. Nutrient Requirements for Indians: Recommended Dietary Allowances and Estimated Average Requirements, 2020. ICMR-NIN, Hyderabad.', 'https://www.nin.res.in/rdabook/brief_note.pdf'],
    plate: ['ICMR-NIN. My Plate for the Day (policy brief). Limits for total fat, visible fat and sugar.', 'https://www.nin.res.in/brief/Policy%20Brief%20My%20Plate%20J18%2024.pdf'],
    pav: ['Ayurvedic Pathya-Apathya Vignan (English translation). Dosha effects of foods and the pathya and apathya lists for each condition.', ''],
    aac: ['Ayurveda Aahara Compendium. Classical diet preparations, their ingredients and indications.', ''],
    rasa: ['Ashtanga Hridaya Sutrasthana 1/14-16. Effect of the six rasas on the doshas, used where no direct statement on a food was available.', ''],
    ritu: ['Charaka Samhita Sutrasthana 6 (Ritucharya). Accumulation and aggravation of the doshas through the six seasons; chapter-level reference.', ''],
    akal: [AK.src + '. District-wise Desha and its dosha tendency.', ''],
    wx: ['Open-Meteo weather API (open-meteo.com). Daily temperature, rainfall and hourly humidity for the last 15 days and the next 7 days at the district centre.', 'https://open-meteo.com/'],
    varga: ['Ahara varga scheme as listed in Ayurvedic Pathya-Apathya Vignan; placement of foods not named in the text is by food group and is marked approximate in the dataset.', ''],
    viru: ['Charaka Samhita Sutrasthana 26 (Atreyabhadrakapiya). Viruddha ahara, incompatible food combinations; chapter-level reference.', ''],
    gi: ['Harvard T.H. Chan School of Public Health. Carbohydrates and Blood Sugar (glycemic index and glycemic load). The Nutrition Source.', 'https://nutritionsource.hsph.harvard.edu/carbohydrates/carbohydrates-and-blood-sugar/'],
    ir: ['NIDDK, National Institutes of Health. Prediabetes and insulin resistance.', 'https://www.niddk.nih.gov/health-information/diabetes/overview/what-is-diabetes/prediabetes-insulin-resistance'],
    nafl: ['NIDDK, National Institutes of Health. Definition and facts for NAFLD and NASH (the page notes that NAFLD is also called MASLD).', 'https://www.niddk.nih.gov/health-information/liver-disease/nafld-nash/definition-facts'],
    fib: ['Harvard T.H. Chan School of Public Health. Fiber. The Nutrition Source.', 'https://nutritionsource.hsph.harvard.edu/what-should-you-eat/fiber/'],
    anae: ['WHO. Anaemia (fact sheet).', 'https://www.who.int/news-room/fact-sheets/detail/anaemia'],
    mlp: ['MedlinePlus, US National Library of Medicine. Cholesterol levels.', 'https://medlineplus.gov/lab-tests/cholesterol-levels/'],
    whod: ['WHO. Healthy diet (fact sheet): free sugars, salt and sodium, saturated and trans fat.', 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet'],
    uri: ['Uribarri J, Woodruff S, Goodman S, et al. Advanced glycation end products in foods and a practical guide to their reduction in the diet. J Am Diet Assoc. 2010;110(6):911-916.e12. doi:10.1016/j.jada.2010.03.018', 'https://pubmed.ncbi.nlm.nih.gov/20497781/'],
    prak: ['Charaka Samhita Vimanasthana 8/94-99 (Rogabhishagjitiya Vimana). Prakriti as a factor assessed in the patient, what shapes it (8/95) and its types by dominant dosha (8/96-99).', ''],
    agni: ['Charaka Samhita Chikitsasthana 15/3-4 (Grahani Chikitsa). Agni as the basis of health, strength and long life, and disturbed agni as the root of disease.', ''],
    dosh: ['Ashtanga Hridaya Sutrasthana 1/6-7 (Ayushkamiya). Vata, Pitta and Kapha as the three doshas that sustain the body in balance and harm it in imbalance.', ''],
    ama: ['Ashtanga Hridaya Sutrasthana 13/25-27 (Doshopakramaniya). Ama as the poorly formed first product of weak digestion and its link with the doshas.', ''],
    usda: ['U.S. Department of Agriculture. FoodData Central. Nutrient values for foods taken from this source.', 'https://fdc.nal.usda.gov/'],
    cofid: ["UK Government. McCance and Widdowson's Composition of Foods Integrated Dataset (CoFID). Nutrient values for foods taken from this source.", 'https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid'],
    pth: ['Charaka Samhita Sutrasthana 25/45. Definition of pathya and apathya.', ''],
    dravya: ['Ashtanga Hridaya Sutrasthana 9 (Dravyadi Vijnaniya). Substances, their qualities and actions; chapter-level reference, verse numbers not given.', ''],
    dgx: ['Dravyaguna source comparison, compiled 08/12/2026 from three workbooks: e-Dravya (DG_Data_corrections), RasaPanchaka im1 (plant parts and animal products, with the nighantu named inside each cell) and RasaPanchaka ingredients. Built by the app author; file Food_Guide_Dravyaguna_All_Vargas_v1.xlsx.', ''],
    claims: ['European Parliament and Council. Regulation (EC) No 1924/2006 on nutrition and health claims made on foods, Annex: nutrition claims and conditions applying to them.', 'https://www.legislation.gov.uk/eur/2006/1924/annex']
  }, C.refs);
  var NOTES = window.DP_REFNOTES || {}, RC = window.DP_RECIPES;
  var REF = { list: [], map: {} }, REFN = 0;
  function refReset() { REF = { list: [], map: {} }; REFN = 0; }
  function ref(key, text, url) { if (!REF.map[key]) { var d = REFDEF[key] || [text || key, url || '']; REF.list.push({ key: key, cite: d[0], url: d[1] }); REF.map[key] = REF.list.length; } return REF.map[key]; }
  function sup() {
    var n = Array.prototype.slice.call(arguments).filter(function (x) { return x; }).sort(function (a, b) { return a - b; });
    n = n.filter(function (x, i) { return n.indexOf(x) === i; });
    return n.length ? '<span class="rfs" role="note">[' + n.map(function (x) { return '<a class="rf" href="#ref-' + x + '" data-rn="' + x + '" title="Open reference ' + x + '" aria-label="Reference ' + x + '">' + x + '</a>'; }).join('<span class="rsep">, </span>') + ']</span>' : '';
  }
  function sk() { return sup.apply(null, Array.prototype.slice.call(arguments).filter(Boolean).map(function (k) { return ref(k); })); }
  var SRCMAP = { "Archana's Kitchen recipe": ["Recipe published by Archana's Kitchen (archanaskitchen.com); each ingredient converted to grams.", 'https://www.archanaskitchen.com/'],
                 'INDB 2024 standard recipe': ['Standard recipe from the Indian Nutrient Databank (INDB), 2024.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11277795/'],
                 'Regional catalogue v0.5': ['Regional dish catalogue compiled for this app from published state-wise food lists.', ''] };
  function srcRef(d) { var s = SRCMAP[d.src] || [d.src, '']; return ref('src:' + d.src, s[0], s[1]); }
  var KINDLBL = { classical: 'Classical text. A locator and a plain summary are shown.', modern: 'Guideline or paper. The statement that applies is paraphrased.', data: 'Data source' };

  /* what a reference says: static note plus the parts of this app that rest on it */
  function rulesCiting(key) {
    var out = [];
    C.conditions.forEach(function (c) {
      (c.rules || []).forEach(function (r) { if (r.r === key || r.r2 === key) out.push([c.name, r.t, r.why]); });
      (c.tips || []).forEach(function (t) { if (t.r === key) out.push([c.name, t.t, '']); });
    });
    return out;
  }
  var DCOUNT = null;
  function dishCount(src) { if (!DCOUNT) { DCOUNT = {}; window.DP_DISHES.forEach(function (d) { DCOUNT[d.src] = (DCOUNT[d.src] || 0) + 1; }); } return DCOUNT[src] || 0; }
  function table(head, rows) { return '<div class="tbl-wrap"><table><thead><tr>' + head.map(function (x) { return '<th>' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; }
  function pavHTML() {
    var keys = R && R.g ? R.g.keys : [];
    if (!keys.length) return '<p class="small muted">No Ayurvedic condition is selected, so no pathya or apathya list is applied to you now. Choose a condition in Profile to see the entries and their classical locators here.</p>';
    var out = '';
    keys.forEach(function (k) {
      var d = DIS.d[k]; if (!d) return; var by = {};
      Object.keys(d.f).forEach(function (code) {
        var e = d.f[code], loc = e[3] || 'locator not recorded'; by[loc] = by[loc] || { p: [], a: [], b: [] };
        (e[0] === 'p' ? by[loc].p : e[0] === 'a' ? by[loc].a : by[loc].b).push(shortName(code));
      });
      var rows = Object.keys(by).sort(function (x, y) { return (by[y].p.length + by[y].a.length) - (by[x].p.length + by[x].a.length); }).slice(0, 10).map(function (loc) {
        function cell(a) { return a.length ? esc(a.slice(0, 8).join(', ')) + (a.length > 8 ? ' and ' + (a.length - 8) + ' more' : '') : '-'; }
        return [esc(loc), cell(by[loc].p), cell(by[loc].a)];
      });
      out += '<p><strong>' + esc(k) + ' (' + esc(d.en) + ')</strong>: foods listed as wholesome (pathya) or unwholesome (apathya), with the classical locator held for each group of entries.</p>' + table(['Classical locator', 'Pathya', 'Apathya'], rows);
    });
    return out;
  }
  /* Verse text (Devanagari), shown only in the Ayurveda view. Each verse in verses.js was matched against two independent sources. */
  function verseHTML(key) {
    var V = (window.DP_VERSES || {})[key];
    if (S.lens !== 'ayu') return V ? '<p class="small muted">The verse text is shown when "Explain in terms of" is set to Ayurveda.</p>' : '';
    if (!V) return '<p class="small muted">No verse text is shown for this reference. It points to a chapter or to a passage that has not yet been checked against two independent sources.</p>';
    return '<div class="slokas"><p class="small"><strong>Verses</strong></p>' + V.verses.map(function (v) {
      return '<figure class="sloka"><figcaption>' + esc(v.loc) + '</figcaption><blockquote lang="sa">' + esc(v.dev) + '</blockquote><p class="small">In plain words: ' + esc(v.say) + '</p></figure>';
    }).join('') + '<p class="small muted">Text read on one site and matched with a second: ' + V.src.map(function (x) { return '<a href="' + esc(x[1]) + '" target="_blank" rel="noopener">' + esc(x[0]) + '</a>'; }).join('; ') + '. The plain-words line is this app\'s own rendering, not a published translation.</p></div>';
  }
  function whatHTML(key) {
    var h = '', kind = 'data', n = NOTES[key];
    if (key.indexOf('src:') === 0) { var sr = key.slice(4); h = '<p>' + dishCount(sr) + ' recipes in the catalogue come from this source. Ingredient weights are taken as published (or converted to grams) and nutrient values are computed from the food tables.</p>'; }
    else if (n) { kind = n.kind; h = '<p>' + esc(n.say) + '</p>'; }
    else if (C.refs[key]) { kind = key === 'swf' ? 'data' : 'modern'; h = '<p>' + (key === 'swf' ? 'Working notes compiled by the author. The rows on iron with vitamin C and on spacing high-fibre meals from medicines were used.' : 'The points from this source that the app applies are listed below.') + '</p>'; }
    var rc = rulesCiting(key);
    if (rc.length) h += '<p class="small"><strong>Where this app applies it</strong></p><ul>' + rc.map(function (x) { return '<li><strong>' + esc(x[0]) + ':</strong> ' + esc(x[1]) + (x[2] ? '. ' + esc(x[2]) : '') + '</li>'; }).join('') + '</ul>';
    if (n && n.kind === 'classical' && key !== 'pav' && key !== 'aac' && key !== 'book') h += verseHTML(key);
    if (key === 'pav') h += pavHTML();
    if (key === 'ritu') h += table(['Ritu', 'Sanchaya', 'Prakopa', 'Prashamana', 'Summary held in this app'], RITUS.map(function (r) { var x = AK.ritu[r] || {}, p = AK.pathya[r] || {}; return [esc(r), esc(x.sanchaya || '-'), esc(x.prakopa || '-'), esc(x.prashamana || '-'), esc(x.why || '') + (p.ahara ? ' Pathya: ' + esc(p.ahara) + '. Apathya: ' + esc(p.apathya || '') + '.' : '')]; }));
    if (key === 'akal') h += table(['Desha class', 'Term', 'Meaning', 'Threshold used'], AK.basis.map(function (b) { return [esc(b[0]), esc(b[1]) + '<br><em>' + esc(b[2]) + '</em>', esc(b[3]), esc(b[4])]; }));
    if (key === 'varga') h += table(['Varga', 'Foods'], V.list.map(function (v) { return [esc(v[0]), esc(v[1])]; }));
    if (key === 'wx' && R && R.o.wx) { var w = R.o.wx; h += '<p class="small">For ' + esc(R.o.district) + ': last 15 days (' + ddmmyyyy(w.past.from) + ' to ' + ddmmyyyy(w.past.to) + ') day ' + fmt(w.past.tmax, 0) + '&deg;C, night ' + fmt(w.past.tmin, 0) + '&deg;C, rain ' + fmt(w.past.rain, 0) + ' mm, humidity ' + fmt(w.past.rh, 0) + '%. Next 7 days (' + ddmmyyyy(w.fc.from) + ' to ' + ddmmyyyy(w.fc.to) + ') day ' + fmt(w.fc.tmax, 0) + '&deg;C, night ' + fmt(w.fc.tmin, 0) + '&deg;C, rain ' + fmt(w.fc.rain, 0) + ' mm, humidity ' + fmt(w.fc.rh, 0) + '%.</p>'; }
    return { kind: kind, html: h };
  }
  function refList() {
    return '<ol class="refs">' + REF.list.map(function (r, i) {
      var w = whatHTML(r.key), kl = w.kind === 'classical' ? 'Classical' : w.kind === 'modern' ? 'Modern' : 'Data';
      return '<li id="ref-' + (i + 1) + '"><details><summary><span class="rn" aria-hidden="true">' + (i + 1) + '</span><span class="rbody"><span class="rcite">' + esc(r.cite) + '</span> <span class="rk ' + w.kind + '">' + kl + '</span></span></summary><div class="rwhat"><p class="small muted">' + esc(KINDLBL[w.kind]) + '</p>' + w.html + (r.url ? '<p class="small">Source: <a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.url.replace(/^https?:\/\//, '').slice(0, 70)) + '</a></p>' : '') + '</div></details></li>';
    }).join('') + '</ol>';
  }
  function refreshRefs() { if (REF.list.length !== REFN) { REFN = REF.list.length; $('#panel-refs').innerHTML = refsPanel(true); } }
  var BACK = null;
  function gotoRef(n) {
    BACK = { tab: TAB, y: window.scrollY };
    showTab('refs');
    var li = document.getElementById('ref-' + n); if (!li) return;
    var det = li.querySelector('details'); if (det) det.open = true;
    li.classList.add('hit'); setTimeout(function () { li.classList.remove('hit'); }, 2600);
    setTimeout(function () { li.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 30);
    var rb = $('#rback'); rb.textContent = 'Back to ' + (TABNAME[BACK.tab] || 'where you were'); rb.hidden = false;
  }
  var TABNAME = { drugs: 'Food Guide', book: 'Textbook', week: 'This week', eat: 'What to eat', menu: 'Menu plan', recipes: 'Recipes', profile: 'Profile', refs: 'Method and references' };
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a.rf'); if (a) { e.preventDefault(); gotoRef(+a.dataset.rn); } });
  document.addEventListener('click', function (e) { if (e.target.id === 'rback' && BACK) { var b = BACK; showTab(b.tab); setTimeout(function () { window.scrollTo(0, b.y); }, 20); } });

  /* ---------- tabs and theme ---------- */
  var TAB = 'profile';
  function showTab(t) {
    TAB = t; document.body.dataset.tab = t;
    $$('.dtabs button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.tab === t ? 'true' : 'false'); });
    $$('.bnav button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.tab === t ? 'true' : 'false'); });
    var has = !!R;
    $$('.panel').forEach(function (p) { p.hidden = !(has && p.id === 'panel-' + t); });
    $('#empty').hidden = has && t !== 'profile';
    if (!has && (t === 'refs' || t === 'drugs')) { $$('.panel').forEach(function (p) { p.hidden = p.id !== 'panel-' + t; }); $('#empty').hidden = true; }
    if (t !== 'refs') { var rb = $('#rback'); if (rb) rb.hidden = true; }
    window.scrollTo(0, 0);
  }
  $$('.dtabs button, .bnav button').forEach(function (b) { b.addEventListener('click', function () { showTab(b.dataset.tab); }); });
  var THEMES = ['auto', 'light', 'dark'], th = 'auto';
  try { th = localStorage.getItem('ag_theme') || 'auto'; } catch (e) {}
  function applyTheme() { if (th === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', th); $('#themebtn .tl').textContent = cap(th); }
  $('#themebtn').addEventListener('click', function () { th = THEMES[(THEMES.indexOf(th) + 1) % 3]; try { localStorage.setItem('ag_theme', th); } catch (e) {} applyTheme(); });
  applyTheme();

  /* ---------- helpers ---------- */
  var RITUS = ['Shishira', 'Vasanta', 'Grishma', 'Varsha', 'Sharad', 'Hemanta'];
  var SLOT = { b: 'Breakfast', l: 'Lunch', s: 'Evening snack', d: 'Dinner' };
  var DIET = { veg: 'Vegetarian', egg: 'Vegetarian with egg', nonveg: 'Non-vegetarian' };
  var ACT = { sedentary: 'sedentary', moderate: 'moderate', heavy: 'heavy' };
  var DNAME = { V: 'Vata', P: 'Pitta', K: 'Kapha' };
  var PLAIND = { Vata: 'dryness and restlessness', Pitta: 'heat and acidity', Kapha: 'heaviness and congestion' };
  function currentRitu() { var r = E.rituOn(S.date, 'A'); return { auto: r, ritu: S.rituOverride || (r && r.ritu) }; }
  function deshaNow() { return E.desha(S.state, S.district); }
  function shortName(code) { var f = F.f[code]; if (!f) return code; var n = f.n.replace(/\s*\(.*$/, '').replace(/, (raw|fresh)$/i, ''); return n === n.toUpperCase() ? n.charAt(0) + n.slice(1).toLowerCase() : n; }
  function originLabel(d) { return d.st.indexOf('Zone: ') === 0 ? d.st.slice(6) : (d.st.indexOf('All-India') === 0 ? 'All-India' : d.st); }
  function doshaBadges(code) {
    var f = F.f[code]; if (!f || !f.d) return '<span class="muted small">not rated</span>';
    var out = ['V', 'P', 'K'].map(function (d, i) { var v = f.d[i]; if (Math.abs(v) < 0.3) return ''; return '<span class="dz ' + (v < 0 ? 'dn' : 'up') + '" title="' + (v < 0 ? 'pacifies ' : 'increases ') + DNAME[d] + '">' + d + (v < 0 ? '&darr;' : '&uarr;') + '</span>'; }).join('');
    return out || '<span class="muted small">neutral</span>';
  }
  function localNames(code) {
    var f = F.f[code]; if (!f || !S.langs.length) return '';
    var out = S.langs.map(function (l) { return f.ln && f.ln[l] ? l + ': ' + esc(f.ln[l]) : ''; }).filter(Boolean);
    return out.length ? '<div class="ln">' + out.join(' &middot; ') + '</div>' : '';
  }

  /* ---------- weather: last 15 days and next 7 days (Open-Meteo) ---------- */
  function wxUrl(p) {
    var key = (window.DP_CONFIG || {}).weatherKey;
    return (key ? 'https://customer-api.open-meteo.com' : 'https://api.open-meteo.com') + '/v1/forecast?latitude=' + p.lat + '&longitude=' + p.lon +
      '&past_days=15&forecast_days=7&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&hourly=relative_humidity_2m&timezone=auto' + (key ? '&apikey=' + encodeURIComponent(key) : '');
  }
  function mean(a) { var v = a.filter(function (x) { return x != null && !isNaN(x); }); return v.length ? v.reduce(function (s, x) { return s + x; }, 0) / v.length : null; }
  function summ(tx, tn, pr, rh, t0, t1) {
    var o = { from: t0, to: t1, days: tx.length, tmax: mean(tx), tmin: mean(tn), rain: pr.reduce(function (s, x) { return s + (x || 0); }, 0), rdays: pr.filter(function (x) { return x >= 1; }).length, rh: mean(rh) };
    if (o.tmax == null || o.tmin == null || o.rh == null) throw new Error('incomplete weather data');
    return o;
  }
  function parseWx(j) {
    var t = j.daily.time, n = t.length, np = Math.max(0, n - 7), tx = j.daily.temperature_2m_max, tn = j.daily.temperature_2m_min, pr = j.daily.precipitation_sum, rh = j.hourly.relative_humidity_2m;
    if (n < 10) throw new Error('short series');
    var past = summ(tx.slice(0, np), tn.slice(0, np), pr.slice(0, np), rh.slice(0, np * 24), t[0], t[np - 1]);
    var fc = summ(tx.slice(np), tn.slice(np), pr.slice(np), rh.slice(np * 24), t[np], t[n - 1]);
    var daily = t.map(function (d, i) { return { date: d, tmax: tx[i], tmin: tn[i], rain: pr[i] || 0, fc: i >= np }; });
    return { past: past, fc: fc, daily: daily };
  }
  function loadWeather() {
    var p = E.place(S.state, S.district);
    if (!p || p.lat == null) { WX = { key: '', status: 'fail', data: null }; return Promise.resolve(WX); }
    var key = p.lat + ',' + p.lon + ',' + todayISO();
    if (WX.key === key && WX.status === 'ok') return Promise.resolve(WX);
    var cached = null; try { cached = JSON.parse(sessionStorage.getItem('ag_wx_' + key) || 'null'); } catch (e) {}
    if (cached) { WX = { key: key, status: 'ok', data: cached }; return Promise.resolve(WX); }
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, 10000);
    return fetch(wxUrl(p), ctl ? { signal: ctl.signal } : {}).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) { clearTimeout(to); var d = parseWx(j); try { sessionStorage.setItem('ag_wx_' + key, JSON.stringify(d)); } catch (e) {} WX = { key: key, status: 'ok', data: d }; return WX; })
      .catch(function () { clearTimeout(to); WX = { key: key, status: 'fail', data: null }; return WX; });
  }

  /* ---------- profile (side panel) ---------- */
  /* Multi-select drop-down: a button that shows the choice, and an in-flow checklist with "None" as the default.
     Ticking None clears the rest; ticking anything else clears None. The list opens below the button (not floating), so it is never clipped. */
  function msel(id, label, opts, sel, extra) {
    var allOn = !!(extra && extra.all) && sel.length === opts.length && opts.length > 0;
    function txt() { return sel.length ? opts.filter(function (o) { return sel.indexOf(o[0]) >= 0; }).map(function (o) { return o[1]; }) : []; }
    var t = txt(), face = !t.length ? 'None' : allOn ? 'All ' + opts.length + (extra.noun || ' options') : t.length === 1 ? t[0] : t.length + ' selected: ' + t.join(', ');
    return '<div class="msel" id="' + id + '" data-sel="1"><span class="msel-lab" id="' + id + '-lab">' + esc(label) + '</span>' +
      '<button type="button" class="msel-btn" id="' + id + '-btn" aria-expanded="false" aria-controls="' + id + '-pop" aria-labelledby="' + id + '-lab ' + id + '-btn" title="' + esc(face) + '"><span class="msel-val">' + esc(face) + '</span><span class="msel-caret" aria-hidden="true"></span></button>' +
      '<div class="msel-pop" id="' + id + '-pop" role="group" aria-labelledby="' + id + '-lab" hidden>' +
      '<label class="msel-opt"><input type="checkbox" data-none="1"' + (sel.length ? '' : ' checked') + '> <span>None</span></label>' +
      (extra && extra.all ? '<label class="msel-opt"><input type="checkbox" data-all="1"' + (allOn ? ' checked' : '') + '> <span>All' + esc(extra.noun || '') + '</span></label>' : '') +
      opts.map(function (o) { return '<label class="msel-opt"><input type="checkbox" value="' + esc(o[0]) + '"' + (sel.indexOf(o[0]) >= 0 ? ' checked' : '') + '> <span>' + esc(o[1]) + '</span></label>'; }).join('') + '</div></div>';
  }
  function mselBind(id, getArr, setArr, onChange) {
    var root = $('#' + id), btn = $('#' + id + '-btn'), pop = $('#' + id + '-pop'), val = btn.querySelector('.msel-val');
    var allBox = pop.querySelector('[data-all]'), noun = (allBox && allBox.nextElementSibling.textContent.replace(/^All/, '')) || ' options';
    function face() { var a = getArr(), names = a.map(function (v) { var l = pop.querySelector('input[value="' + v.replace(/"/g, '\\"') + '"] + span'); return l ? l.textContent : v; }), f = !a.length ? 'None' : allBox && a.length === pop.querySelectorAll('input[value]').length ? 'All ' + a.length + noun : a.length === 1 ? names[0] : a.length + ' selected: ' + names.join(', '); val.textContent = f; btn.title = f; }
    function open(o) { pop.hidden = !o; btn.setAttribute('aria-expanded', o); root.classList.toggle('open', o); }
    btn.addEventListener('click', function () { open(pop.hidden); });
    root.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pop.hidden) { open(false); btn.focus(); } });
    root.addEventListener('focusout', function (e) { if (e.relatedTarget && !root.contains(e.relatedTarget)) open(false); });
    document.addEventListener('click', function away(e) { if (!root.isConnected) { document.removeEventListener('click', away); return; } if (!root.contains(e.target)) open(false); });
    pop.addEventListener('change', function (e) {
      var t = e.target, none = pop.querySelector('[data-none]'), boxes = pop.querySelectorAll('input[value]'), a;
      if (t === none) { a = []; boxes.forEach(function (b) { b.checked = false; }); none.checked = true; if (allBox) allBox.checked = false; }
      else if (allBox && t === allBox) { a = []; boxes.forEach(function (b) { b.checked = allBox.checked; if (b.checked) a.push(b.value); }); none.checked = !a.length; }
      else { a = []; boxes.forEach(function (b) { if (b.checked) a.push(b.value); }); none.checked = !a.length; if (allBox) allBox.checked = a.length === boxes.length; }
      setArr(a); face(); onChange();
    });
  }
  function sideHTML() {
    var states = E.states();
    var pk = '<button type="button" class="chip" data-pk="" aria-pressed="' + (!S.prakriti) + '">I do not know</button>' + E.PRAKRITI.map(function (p) { return '<button type="button" class="chip" data-pk="' + p.id + '" aria-pressed="' + (S.prakriti === p.id) + '" title="' + esc(p.label) + '">' + p.id + '</button>'; }).join('');
    var conds = msel('f-conds', 'Health conditions (optional)', C.conditions.map(function (c) { return [c.id, c.name]; }), S.conds);
    var dis = msel('f-dis', 'Or an Ayurvedic condition', Object.keys(DIS.d).sort().map(function (k) { return [k, k + ' (' + DIS.d[k].en + ')']; }), S.ayuDiseases);
    var langs = F.langs.map(function (l) { return '<button type="button" class="chip" data-lang="' + l + '" aria-pressed="' + (S.langs.indexOf(l) >= 0) + '">' + l + '</button>'; }).join('');
    function seg(id, opts, cur) { return '<div class="seg" id="' + id + '" role="group">' + opts.map(function (o) { return '<button type="button" data-v="' + o[0] + '" aria-pressed="' + (cur === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
    return '<div class="card">' +
      '<h3>Explain in terms of</h3>' + seg('f-lens', [['ayu', 'Ayurveda Pathya'], ['nut', 'Nutrition'], ['both', 'Both']], S.lens) +
      '<h3>I am reading as (tick one or more)</h3><div class="checks" id="f-aud"><label><input type="checkbox" data-aud="pub"' + (S.aud.pub ? ' checked' : '') + '> Public (plain words)</label><label><input type="checkbox" data-aud="nut"' + (S.aud.nut ? ' checked' : '') + '> Nutrition professional</label><label><input type="checkbox" data-aud="ayu"' + (S.aud.ayu ? ' checked' : '') + '> Ayurveda dietitian</label></div>' +
      '<h3>Place and date</h3>' +
      '<label class="f">State / UT<select id="f-state">' + states.map(function (s) { return '<option' + (s === S.state ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select></label>' +
      '<label class="f">District<select id="f-dist"></select></label>' +
      '<div class="g2"><label class="f">Date<input type="date" id="f-date" value="' + S.date + '"></label><label class="f">Ritu<select id="f-ritu"><option value="">From the calendar</option>' + RITUS.map(function (r) { return '<option' + (S.rituOverride === r ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select></label></div>' +
      '<div id="f-place" class="small"></div>' +
      '<h3>Prakriti</h3><div class="chips" id="f-pk">' + pk + '</div><p class="small muted" style="margin:6px 0 0">First letter is pradhana, second is anubandha (VP: Vata pradhana, Pitta anubandha).</p>' +
      '<h3>About you (adults)</h3><div class="g2"><label class="f">Sex<select id="f-sex"><option value="F"' + (S.sex === 'F' ? ' selected' : '') + '>Female</option><option value="M"' + (S.sex === 'M' ? ' selected' : '') + '>Male</option></select></label>' +
      '<label class="f">Age (years)<input type="number" id="f-age" min="18" max="100" value="' + S.age + '"></label><label class="f">Weight (kg)<input type="number" id="f-wt" min="25" max="250" step="0.5" value="' + S.weight + '"></label><label class="f">Height (cm)<input type="number" id="f-ht" min="120" max="220" value="' + S.height + '"></label></div>' +
      '<label class="f">Daily activity<select id="f-act"><option value="sedentary">Sedentary (desk work)</option><option value="moderate">Moderate (on the feet)</option><option value="heavy">Heavy (manual work, sport)</option></select></label>' +
      '<label class="f">Diet<select id="f-diet">' + Object.keys(DIET).map(function (k) { return '<option value="' + k + '"' + (S.diet === k ? ' selected' : '') + '>' + DIET[k] + '</option>'; }).join('') + '</select></label>' +
      '<label class="small" style="display:block"><input type="checkbox" id="f-preg"' + (S.pregnant ? ' checked' : '') + '> I am pregnant or breastfeeding</label>' +
      '<h3>Health conditions (optional)</h3>' + conds + '<div style="margin-top:8px"></div>' + dis +
      '<details style="margin-top:8px"><summary class="small" style="cursor:pointer">Food names in your language</summary><div class="chips" id="f-lang" style="margin-top:6px">' + langs + '</div></details>' +
      '</div><div class="sidego"><button class="btn" id="go" type="button">Get my guide</button><div id="f-msg"></div></div>';
  }
  function fillDistricts() {
    var ds = E.districts(S.state); if (ds.indexOf(S.district) < 0) S.district = ds[0] || '';
    $('#f-dist').innerHTML = ds.map(function (d) { return '<option' + (d === S.district ? ' selected' : '') + '>' + esc(d) + '</option>'; }).join('');
  }
  function placeInfo() {
    var de = deshaNow(), r = currentRitu();
    var s = de ? '<span class="badge desha">Desha: ' + esc(de.name) + '</span><span class="badge">' + esc(de.tend) + '</span>' : '<span class="badge warn">Desha not available</span>';
    if (r.ritu) s += '<span class="badge good">Ritu: ' + esc(r.ritu) + '</span>';
    $('#f-place').innerHTML = s;
  }
  function bindSide() {
    fillDistricts(); placeInfo(); $('#f-act').value = S.activity;
    $('#f-state').addEventListener('change', function (e) { S.state = e.target.value; fillDistricts(); placeInfo(); save(); });
    $('#f-dist').addEventListener('change', function (e) { S.district = e.target.value; placeInfo(); save(); });
    $('#f-date').addEventListener('change', function (e) { S.date = e.target.value || todayISO(); placeInfo(); });
    $('#f-ritu').addEventListener('change', function (e) { S.rituOverride = e.target.value; placeInfo(); save(); });
    $('#f-pk').addEventListener('click', function (e) { var b = e.target.closest('[data-pk]'); if (!b) return; S.prakriti = b.dataset.pk; $$('#f-pk .chip').forEach(function (c) { c.setAttribute('aria-pressed', c === b); }); save(); });
    $('#f-lang').addEventListener('click', function (e) { var b = e.target.closest('[data-lang]'); if (!b) return; var l = b.dataset.lang, i = S.langs.indexOf(l); if (i >= 0) S.langs.splice(i, 1); else S.langs.push(l); b.setAttribute('aria-pressed', i < 0); save(); if (R) renderAll(); });
    $('#f-lens').addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (!b) return; S.lens = b.dataset.v; $$('#f-lens button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); save(); if (R) recompute(true); else { dgMount(); refreshRefs(); } });
    $('#f-diet').addEventListener('change', function (e) { S.diet = e.target.value; save(); dgMount(); refreshRefs(); });
    $('#f-aud').addEventListener('change', function (e) {
      var a = e.target.dataset.aud; S.aud[a] = e.target.checked;
      if (!S.aud.pub && !S.aud.nut && !S.aud.ayu) { S.aud.pub = true; $('#f-aud [data-aud="pub"]').checked = true; }
      save(); applyGl(); if (R) renderAll();
    });
    mselBind('f-conds', function () { return S.conds; }, function (a) { S.conds = a; }, function () { save(); condChanged(); });
    mselBind('f-dis', function () { return S.ayuDiseases; }, function (a) { S.ayuDiseases = a; }, function () { save(); condChanged(); });
    $('#go').addEventListener('click', function () { S.seed = 1; run(); });
  }
  /* A change of condition re-fits the guide, the menu and the recipes at once (no need to press Get my guide again). */
  var CT = null;
  function condChanged() { if (!R) return; clearTimeout(CT); CT = setTimeout(function () { recompute(true); }, 250); }
  function readForm() {
    S.sex = $('#f-sex').value; S.age = +$('#f-age').value; S.weight = +$('#f-wt').value; S.height = +$('#f-ht').value;
    S.activity = $('#f-act').value; S.diet = $('#f-diet').value; S.pregnant = $('#f-preg').checked; save();
  }

  /* ---------- run ---------- */
  function validate() {
    if (!(S.age >= 18 && S.age <= 100)) return 'This version is for adults aged 18 to 100.';
    if (S.pregnant) return 'Needs in pregnancy and breastfeeding change month by month and are not covered here. Please follow your physician or dietitian.';
    if (!(S.weight >= 25 && S.weight <= 250 && S.height >= 120 && S.height <= 220)) return 'Please check the weight (25 to 250 kg) and height (120 to 220 cm).';
    return '';
  }
  function baseInputs() {
    var r = currentRitu(), wx = WX.status === 'ok' ? WX.data : null, pw = wx ? G.weatherForPlan(wx) : null;
    var o = { date: S.date, state: S.state, district: S.district, desha: deshaNow(), ritu: r.ritu, rituInfo: r.auto, prakriti: S.prakriti || null, diet: S.diet, sex: S.sex, age: S.age, weight: S.weight, height: S.height, activity: S.activity,
              weather: pw, wx: wx, wxStatus: WX.status, lens: S.lens, conditions: S.conds.slice() };
    return o;
  }
  function recompute(planToo) {
    var o = baseInputs(), req = E.requirement(o), ctx = E.context(o);
    var g = G.guide({ lens: S.lens, conditions: S.conds, ctx: ctx, req: req, diet: S.diet, extraKeys: S.ayuDiseases.slice() });
    var adv = o.wx ? G.advisory(o.ritu, o.wx) : null;
    var next = { o: o, req: req, ctx: ctx, g: g, adv: adv, plan: R && !planToo ? R.plan : null };
    if (planToo || !next.plan) {
      var conds = g.conds, po = Object.assign({}, o, { days: S.days, seed: S.seed * 7919 + S.days, disObj: S.lens === 'nut' ? null : G.mergedDisease(g.keys), dishRule: S.lens === 'ayu' ? null : G.dishRule(conds), extraW: S.lens === 'nut' ? null : G.extraLean(conds) });
      next.plan = E.plan(po);
    }
    R = next; DAY = 0; renderAll();
  }
  function run() {
    readForm();
    var msg = validate();
    if (msg) { $('#f-msg').innerHTML = '<div class="note stop">' + msg + '</div>'; return; }
    $('#f-msg').innerHTML = '';
    var go = $('#go'); go.disabled = true; go.textContent = 'Preparing your guide...';
    loadWeather().then(function () {
      setTimeout(function () {
        TAB = 'week'; recompute(true); go.disabled = false; go.textContent = 'Get my guide';
      }, 20);
    });
  }

  /* ---------- week panel ---------- */
  function wxChart(daily) {
    var W = 680, H = 190, L = 34, Rr = 10, T = 14, B = 34, n = daily.length, bw = (W - L - Rr) / n;
    var tmax = Math.max.apply(null, daily.map(function (d) { return d.tmax; })) + 2, tmin = Math.min.apply(null, daily.map(function (d) { return d.tmin; })) - 2, rmax = Math.max(10, Math.max.apply(null, daily.map(function (d) { return d.rain; })));
    function y(t) { return T + (H - T - B) * (1 - (t - tmin) / (tmax - tmin)); }
    var bars = daily.map(function (d, i) { var h = (H - T - B) * 0.45 * (d.rain / rmax); return '<rect x="' + (L + i * bw + 2) + '" y="' + (H - B - h) + '" width="' + (bw - 4) + '" height="' + h + '" fill="var(--sky)" opacity="' + (d.fc ? 0.85 : 0.45) + '"><title>' + ddmmyyyy(d.date) + ': ' + fmt(d.rain, 1) + ' mm</title></rect>'; }).join('');
    function line(k, col) { return '<polyline fill="none" stroke="' + col + '" stroke-width="2.2" points="' + daily.map(function (d, i) { return (L + i * bw + bw / 2) + ',' + y(d[k]); }).join(' ') + '"/>'; }
    var np = daily.filter(function (d) { return !d.fc; }).length, xs = L + np * bw;
    var ticks = [tmin + 2, (tmin + tmax) / 2, tmax - 2].map(function (t) { return '<text x="2" y="' + (y(t) + 4) + '">' + Math.round(t) + '&deg;</text><line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + y(t) + '" y2="' + y(t) + '" stroke="var(--rule)" stroke-dasharray="3 4"/>'; }).join('');
    var lbl = [0, np, n - 1].map(function (i) { return '<text x="' + (L + i * bw + bw / 2) + '" y="' + (H - 16) + '" text-anchor="middle">' + daily[i].date.slice(8, 10) + '/' + daily[i].date.slice(5, 7) + '</text>'; }).join('');
    return '<svg class="wxsvg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Daily temperature and rainfall, last 15 days and next 7 days">' + ticks + bars + line('tmax', 'var(--clay)') + line('tmin', 'var(--sky)') +
      '<line x1="' + xs + '" x2="' + xs + '" y1="' + T + '" y2="' + (H - B) + '" stroke="var(--ink-3)" stroke-dasharray="4 3"/><text x="' + (xs - 6) + '" y="' + (T + 10) + '" text-anchor="end">last 15 days</text><text x="' + (xs + 6) + '" y="' + (T + 10) + '">next 7 days</text>' + lbl + '</svg>' +
      '<div class="legend"><span><i style="background:var(--clay)"></i>Day high</span><span><i style="background:var(--sky)"></i>Night low</span><span><i style="background:var(--sky);opacity:.5"></i>Rain (mm)</span></div>';
  }
  function deshaWhy(de) {
    var rows = AK.basis.filter(function (b) { return b[0] === de.name; });
    return rows.length ? rows.slice(0, 2).map(function (b) { return String(b[3]).charAt(0).toLowerCase() + String(b[3]).slice(1) + ' (<em>' + esc(b[2]) + '</em>)'; }).join(' and ') : 'a blend of the features of its two neighbouring classes';
  }
  function audBlock(tag, html) { return '<div class="audtag">' + tag + '</div>' + html; }
  function weekPanel() {
    var o = R.o, req = R.req, ctx = R.ctx, adv = R.adv, de = o.desha, a = S.aud, rd = AK.ritu[o.ritu] || {}, wx = o.wx;
    var top = ['V', 'P', 'K'].filter(function (d) { return ctx.W[d] >= 0.15; }).sort(function (x, y) { return ctx.W[y] - ctx.W[x]; }).map(function (d) { return DNAME[d]; });
    var h = '';
    /* place and season */
    var p1 = '<strong>' + esc(o.district) + '</strong>, ' + esc(o.state) + ', is in the ' + (de ? '<strong>' + esc(de.name) + '</strong>' : 'unclassified') + ' desha' + sk('akal') + (de ? ': about ' + fmt(de.rain, 0) + ' mm of rain a year and average humidity near ' + fmt(de.rh, 0) + '%.' : '.') +
      ' On ' + ddmmyyyy(o.date) + ' the calendar is in <strong>' + esc(o.ritu) + '</strong>' + sk('ritu') + '.';
    var plainLine = a.pub || (!a.ayu && !a.nut) ? '<p>' + p1 + ' ' + esc(G.RITU_LINE(o.ritu)) + '</p>' : '';
    var ayuLine = a.ayu ? audBlock('For the Ayurveda dietitian', '<p>' + (de ? 'Desha ' + esc(de.name) + ' with ' + esc(de.tend) + ' tendency (' + deshaWhy(de) + '). ' : '') + esc(o.ritu) + ': sanchaya ' + esc(rd.sanchaya || '-') + ', prakopa ' + esc(rd.prakopa || '-') + ', prashamana ' + esc(rd.prashamana || '-') + '. ' + esc(rd.why || '') + sk('ritu') + (AK.pathya[o.ritu] ? ' Pathya: ' + esc(AK.pathya[o.ritu].ahara) + '. Apathya: ' + esc(AK.pathya[o.ritu].apathya) + '.' : '') + '</p>') : '';
    var nutLine = a.nut ? audBlock('For the nutrition professional', '<p>Energy ' + req.kcal + ' kcal and protein ' + req.protein_g + ' g a day for a ' + o.age + '-year-old ' + (o.sex === 'F' ? 'woman' : 'man') + ' of ' + fmt(o.weight, 0) + ' kg, BMI ' + fmt(req.bmi, 1) + ', ' + ACT[o.activity] + ' work (ICMR-NIN 2020' + sk('rda') + '); fat up to ' + req.fat_max_g + ' g, cooking fat up to ' + req.visible_fat_max_g + ' g, sugar up to 25 g' + sk('plate') + '. Salt under 5 g' + sk('dgi') + '.</p>' + (req.note ? '<p class="small muted">' + esc(req.note) + '</p>' : '')) : '';
    h += '<div class="card"><h2>' + esc(o.district) + ': your season and place</h2>' + plainLine + ayuLine + nutLine + '</div>';
    /* weather advisory */
    if (adv && wx) {
      var cs = adv.caution, lines = '';
      if (cs) {
        var showA = S.lens !== 'nut', showN = S.lens !== 'ayu';
        lines = '<div class="two">' + (showA ? '<div><h4>Ayurveda: ' + esc(cs.from) + ' cautions' + sk('ritu') + '</h4><ul>' + cs.ayu.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '') +
          (showN ? '<div><h4>Nutrition</h4><ul>' + cs.nut.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '') + '</div>';
      }
      var nums = '<p class="small muted">Last 15 days (' + ddmmyyyy(wx.past.from) + ' to ' + ddmmyyyy(wx.past.to) + '): day ' + fmt(wx.past.tmax, 0) + '&deg;C, night ' + fmt(wx.past.tmin, 0) + '&deg;C, ' + fmt(wx.past.rain, 0) + ' mm rain on ' + wx.past.rdays + ' days, humidity ' + fmt(wx.past.rh, 0) + '%. Next 7 days (' + ddmmyyyy(wx.fc.from) + ' to ' + ddmmyyyy(wx.fc.to) + '): day ' + fmt(wx.fc.tmax, 0) + '&deg;C, night ' + fmt(wx.fc.tmin, 0) + '&deg;C, ' + fmt(wx.fc.rain, 0) + ' mm rain on ' + wx.fc.rdays + ' days, humidity ' + fmt(wx.fc.rh, 0) + '%' + sk('wx') + '.</p>';
      var wl = ctx.W && R.o.weather && R.o.weather.eff ? R.o.weather.eff : null;
      var lean = wl && wl.lean.length ? 'Together the recent and coming weather lean ' + wl.lean.join(' and ') + (S.lens !== 'nut' ? ', which is part of how foods are scored for you.' : '. In the Nutrition view this does not change food scoring.') : 'The weather is mild overall and changes the food advice only a little.';
      h += '<div class="card adv ' + (adv.mismatch ? 'warn' : '') + '"><h2>This week</h2><div class="blend">' + esc(adv.blend) + '</div><p>' + esc(adv.headline) + '</p>' + lines + wxChart(wx.daily) + nums + '<p class="small">' + esc(lean) + '</p>' + (a.ayu ? audBlock('For the Ayurveda dietitian', '<p class="small">Mismatch is judged by comparing the weather type of the coming week (hot, cold, rainy or mild) with the types expected in ' + esc(o.ritu) + '. The caution set is borrowed from the Ritu whose weather has arrived; this is an app rule built on Ritucharya' + sk('ritu') + ', not a classical statement.</p>') : '') + '</div>';
    } else {
      h += '<div class="card adv"><h2>This week</h2><p>Live weather could not be fetched, so the advice below follows ' + esc(o.ritu) + ' and the Desha alone. Check your connection and press Get my guide again.</p></div>';
    }
    /* condition notes */
    if (R.g.conds.length || S.ayuDiseases.length) {
      var cc = R.g.conds.map(function (c) {
        var tips = (c.tips || []).map(function (t) { return '<li>' + esc(t.t) + sk(t.r) + '</li>'; }).join('');
        var link = a.ayu ? '<p class="small"><strong>Ayurvedic reading:</strong> ' + (c.ayu.length ? esc(c.ayu.join(', ')) + ' (' + esc(c.link === 'close' ? 'close match' : 'partial match, for physician review') + '). ' : 'no classical disease mapped. ') + esc(c.linkNote) + '</p>' : '';
        return '<div><h4>' + esc(c.name) + '</h4>' + (tips ? '<ul>' + tips + '</ul>' : '') + link + '</div>';
      }).join('');
      var ad = S.ayuDiseases.map(function (k) { return '<div><h4>' + esc(k) + ' (' + esc(DIS.d[k].en) + ')</h4><p class="small">Pathya and apathya foods of this condition' + sk('pav') + ' are applied in the lists and the menu.</p></div>'; }).join('');
      h += '<div class="card"><h2>Your conditions</h2>' + cc + ad + '<p class="small muted">General guidance only. Please follow your physician or dietitian for treatment, medicines and individual limits.</p></div>';
      h += bookForYou();
    }
    return h;
  }

  /* ---------- eat panel ---------- */
  var BUCKET_INFO = { more: ['Eat more of', 'good for you now'], limit: ['Limit', 'small portions, not every day'], avoid: ['Avoid', 'best left out'] };
  function plainFit(it, W) {
    var a = it.ayu; if (!a) return '';
    var arr = ['V', 'P', 'K'].map(function (d) { return [d, W[d]]; }).sort(function (x, y) { return y[1] - x[1]; }), cw = arr[0][1] >= 0.05 ? PLAIND[DNAME[arr[0][0]]] : null;
    var eng = (a.gun || []).map(function (g) { return g.replace(/\s*\(.*$/, '').toLowerCase(); }).filter(function (x, i, z) { return z.indexOf(x) === i; }).slice(0, 2);
    var vir = a.vir ? a.vir.replace(/\s*\(.*$/, '').toLowerCase() : '';
    var s = (vir ? cap(vir) + (eng.length ? ', ' + eng.join(', ') : '') + '. ' : '');
    if (cw) s += a.score >= 0.3 ? 'Helps settle ' + cw + '.' : a.score <= -0.3 ? 'May add to ' + cw + '.' : '';
    if (a.disease === 'a') s += ' Traditionally to be avoided in ' + (a.dname || 'this condition') + '.';
    if (a.disease === 'p') s += ' Traditionally wholesome in ' + (a.dname || 'this condition') + '.';
    return s;
  }
  function whyHTML(it) {
    var a = S.aud, parts = [], W = R.g.W, place = R.o.district;
    var ay = it.ayu ? G.whyAyu(it, W, place) : null, nu = it.nut ? G.whyNut(it, R.req) : null;
    if (a.pub) {
      var pl = [];
      if (nu && nu.plain) pl.push(nu.plain);
      if (nu) nu.rules.filter(function (x) { return x.k !== 'more' || true; }).slice(0, 2).forEach(function (x) { pl.push(x.t + sk(x.r, x.r2)); });
      if (it.ayu) pl.push(plainFit(it, W));
      parts.push('<p>' + (pl.filter(Boolean).join(' ') || 'A general, balanced food.') + '</p>');
    }
    if (a.nut && nu) {
      var rl = nu.rules.map(function (x) { return '<li><strong>' + esc(x.cond) + ':</strong> ' + esc(x.t) + sk(x.r, x.r2) + '</li>'; }).join('');
      parts.push(audBlock('Nutrition', '<p>' + esc(nu.line) + (nu.hl.length ? ' ' + esc(nu.hl.join('; ')) + '.' : '') + sk('ifct') + '</p>' + (rl ? '<ul>' + rl + '</ul>' : '')));
    }
    if (a.ayu && ay) parts.push(audBlock('Ayurveda', '<p>' + esc(ay.props) + '. Dosha effect: ' + esc(ay.dosha) + '.' + (ay.fit ? ' ' + esc(ay.fit) : '') + sk('pav') + '</p>'));
    else if (a.ayu && S.lens !== 'nut') parts.push(audBlock('Ayurveda', '<p class="muted">No Ayurvedic rating is available for this food yet.</p>'));
    if (it.notes.indexOf('differs') >= 0) parts.push('<p class="small"><span class="diff">Views differ:</span> Ayurveda and nutrition do not agree on this food, so it is placed on the cautious side.</p>');
    if (it.basis === 2 && S.lens !== 'nut' && a.ayu) parts.push('<p class="small muted">Varga placement is approximate (by food group)' + sk('varga') + '.</p>');
    return parts.join('');
  }
  function reasonLine(it) {
    var h = it.nut && it.nut.hits.filter(function (x) { return x.k === (it.bucket === 'more' ? 'more' : it.bucket); })[0];
    if (it.bucket !== 'more' && it.ayu && it.ayu.disease === 'a' && (it.ab === 'avoid')) return 'Apathya in ' + (it.ayu.dname || 'the chosen condition');
    if (h) return h.r.t;
    if (it.bucket === 'more' && it.ayu && it.ayu.disease === 'p') return 'Pathya in ' + (it.ayu.dname || 'the chosen condition');
    if (it.bucket === 'limit' && it.ab === 'limit') return 'Raises what your plan is trying to settle';
    if (it.bucket === 'more' && it.ab === 'more') return 'Suits your Ritu, Desha and Prakriti';
    if (it.bucket === 'more') return 'Nutrient-rich';
    if (it.bucket === 'limit') return 'High in salt, sugar or processing';
    return '';
  }
  function eatPanel() {
    var items = R.g.items, cnt = { more: 0, limit: 0, avoid: 0 };
    items.forEach(function (i) { if (i.bucket) cnt[i.bucket]++; });
    var h = '<div class="card"><h2>What to eat</h2><p class="lede">Foods grouped by Ahara varga' + sk('varga') + '. Open any food to see why. ' + (S.lens === 'ayu' ? 'Reasons are Ayurvedic.' : S.lens === 'nut' ? 'Reasons are nutritional.' : 'Reasons are both Ayurvedic and nutritional.') + '</p>' +
      '<div class="bucketbar noprint">' + ['more', 'limit', 'avoid'].map(function (b) { return '<button type="button" class="' + b + '" data-bucket="' + b + '" aria-pressed="' + (BUCKET === b) + '">' + BUCKET_INFO[b][0] + ' <small>' + cnt[b] + ' foods, ' + BUCKET_INFO[b][1] + '</small></button>'; }).join('') + '</div></div>';
    var buckets = (window.matchMedia && matchMedia('print').matches) ? ['more', 'limit', 'avoid'] : [BUCKET];
    buckets = BUCKET === 'all' ? ['more', 'limit', 'avoid'] : buckets;
    buckets.forEach(function (b) {
      h += '<h2 class="dayh">' + BUCKET_INFO[b][0] + '</h2>';
      V.list.forEach(function (v, vi) {
        var list = items.filter(function (i) { return i.varga === vi && i.bucket === b; }).sort(function (x, y) { return b === 'more' ? y.rank - x.rank : x.rank - y.rank; });
        if (!list.length) return;
        function row(it) { return '<details class="food"><summary><span class="nm">' + esc(shortName(it.code)) + (it.notes.indexOf('differs') >= 0 ? '<span class="diff">views differ</span>' : '') + '</span><span class="small muted">' + esc(reasonLine(it)) + '</span></summary><div class="why">' + localNames(it.code) + whyHTML(it) + '</div></details>'; }
        var first = list.slice(0, 8), rest = list.slice(8);
        h += '<div class="card varga"><h3>' + esc(v[0]) + ' <small>' + esc(v[1]) + '</small></h3>' + first.map(row).join('') + (rest.length ? '<details class="moreitems"><summary>Show ' + rest.length + ' more</summary>' + rest.map(row).join('') + '</details>' : '') + '</div>';
      });
    });
    return h;
  }

  /* ---------- menu panel ---------- */
  function targetsTable(req, day) {
    var n = day.tot.n, kc = n[NI.energy_kcal];
    function row(lbl, val, tgt, unit, kind) {
      var pct = tgt ? val / tgt * 100 : null, over = kind === 'max' ? val > tgt : false;
      return '<tr><td>' + lbl + '</td><td class="num">' + fmt(val, val < 10 ? 1 : 0) + ' ' + unit + '</td><td class="num">' + (tgt == null ? '-' : (kind === 'max' ? 'up to ' : '') + fmt(tgt, tgt < 10 ? 1 : 0) + ' ' + unit) + '</td><td>' +
        (pct == null ? '' : '<div class="bar' + (over ? ' over' : '') + '" title="' + fmt(pct) + '%"><span style="width:' + Math.min(100, pct) + '%"></span></div>') + '</td><td class="num small">' + (pct == null ? '' : fmt(pct) + '%') + '</td></tr>';
    }
    var M = req.micro, lab = { calcium_mg: ['Calcium', 'mg'], iron_mg: ['Iron', 'mg'], zinc_mg: ['Zinc', 'mg'], magnesium_mg: ['Magnesium', 'mg'], folate_ug: ['Folate', '&micro;g'], vitamin_c_mg: ['Vitamin C', 'mg'], vitamin_a_ug: ['Vitamin A', '&micro;g'],
      thiamine_b1_mg: ['Thiamine (B1)', 'mg'], riboflavin_b2_mg: ['Riboflavin (B2)', 'mg'], niacin_b3_mg: ['Niacin (B3)', 'mg'], vitamin_b6_mg: ['Vitamin B6', 'mg'] };
    return '<div class="tbl-wrap"><table><thead><tr><th>Nutrient</th><th class="num">This day</th><th class="num">Your target</th><th></th><th class="num">Met</th></tr></thead><tbody>' +
      row('Energy', kc, req.kcal, 'kcal') + row('Protein', n[NI.protein_g], req.protein_g, 'g') + row('Total fat', n[NI.fat_g], req.fat_max_g, 'g', 'max') + row('Cooking oil and ghee', day.tot.visibleFat, req.visible_fat_max_g, 'g', 'max') +
      row('Carbohydrate', n[NI.carbohydrate_g], null, 'g') + row('Dietary fibre', n[NI.fibre_g], null, 'g') + row('Sodium', n[NI.sodium_mg], 2000, 'mg', 'max') + row('Added sugar, jaggery, honey', day.tot.sugar, req.sugar_max_g, 'g', 'max') +
      Object.keys(lab).map(function (k) { return row(lab[k][0], n[NI[k]], M[k], lab[k][1]); }).join('') + '</tbody></table></div><p class="small muted">Targets: ICMR-NIN 2020' + sk('rda') + ', fat and sugar limits' + sk('plate') + ', sodium under 2 g' + sk('who') + '. Values are for raw ingredients' + sk('ifct', 'indb') + '; cooking losses are not deducted and sodium excludes table salt added at the table.</p>';
  }
  function dishHTML(p, dis) {
    var d = p.item.d, sc = p.item.sc, n = E.dishNut(d);
    var fit = S.lens === 'nut' ? ['', 'Chosen for nutrients'] : sc.suit >= 0.45 ? ['good', 'Good fit'] : sc.suit >= 0.15 ? ['', 'Fair fit'] : ['warn', 'Chosen for nutrients'];
    var portion = p.serv != null ? 'About <strong>' + fmt(p.serv, 1) + ' serving' + (p.serv >= 1.05 ? 's' : '') + '</strong> of the recipe (' + d.sv + ' servings)' : '<strong>' + fmt(p.f * 100) + '%</strong> of the recipe';
    var rows = d.i.map(function (x) {
      var g = x[1] * p.f; if (g < 0.5) return '';
      var mark = ''; if (dis && dis.f[x[0]]) { var e = dis.f[x[0]]; mark = e[0] === 'p' ? ' <span class="badge good">pathya</span>' : e[0] === 'a' ? ' <span class="badge warn">apathya</span>' : ''; }
      return '<tr><td>' + esc(shortName(x[0])) + mark + localNames(x[0]) + '</td><td class="num">' + fmt(g, g < 10 ? 1 : 0) + ' g</td><td>' + (S.lens === 'nut' ? '' : doshaBadges(x[0])) + '</td></tr>';
    }).join('');
    return '<div class="dish"><div class="dish-h"><strong>' + (d.u ? '<a href="' + esc(d.u) + '" target="_blank" rel="noopener">' + esc(d.n) + '</a>' : esc(d.n)) + sup(srcRef(d)) + '</strong><span><span class="badge desha">' + esc(originLabel(d)) + '</span><span class="badge ' + fit[0] + '">' + fit[1] + '</span></span></div>' +
      '<div class="portion">' + portion + ': ' + fmt(p.kcal) + ' kcal, ' + fmt(n[NI.protein_g] * p.f, 1) + ' g protein.</div><details><summary>Ingredients' + (S.lens === 'nut' ? '' : ' and dosha effect') + '</summary><div class="tbl-wrap"><table><thead><tr><th>Ingredient</th><th class="num">Raw weight</th><th>' + (S.lens === 'nut' ? '' : 'Dosha effect') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div></details></div>';
  }
  function menuPanel() {
    var P = R.plan, o = R.o, req = R.req;
    if (!P.days.length) return '<div class="card empty-card">Not enough dishes match these choices. Try another diet option or fewer conditions.</div>';
    var dis = S.lens === 'nut' ? null : G.mergedDisease(R.g.keys);
    var why = '<div class="card story"><div class="story-k">How this menu was chosen</div><h2>' + esc(o.district) + ': menu plan</h2><p>' +
      (S.lens === 'nut' ? 'This menu follows the <strong>Nutrition</strong> view: dishes are chosen to meet your ICMR-NIN targets' + sk('rda') + ' and the rules of your conditions; dosha fit is not used.' :
        S.lens === 'ayu' ? 'This menu follows the <strong>Ayurveda</strong> view: dishes are chosen for ' + esc(o.ritu) + ' ritu' + sk('ritu') + ', ' + (o.desha ? esc(o.desha.name) + ' desha' + sk('akal') : 'your place') + ', ' + (o.prakriti ? esc(E.prakriti(o.prakriti).label) + ' prakriti' : 'the season and place') + ' and the coming weather' + (R.adv && R.adv.mismatch ? ' (' + esc(R.adv.blend) + ')' : '') + sk('wx') + ', while every portion still meets your ICMR-NIN energy and protein targets' + sk('rda') + '.' :
          'This menu uses <strong>both</strong> views: dishes are chosen for ' + esc(o.ritu) + ', ' + (o.desha ? esc(o.desha.name) + ' desha' : 'your place') + (o.prakriti ? ', ' + esc(E.prakriti(o.prakriti).label) + ' prakriti' : '') + ' and the coming weather' + (R.adv && R.adv.mismatch ? ' (' + esc(R.adv.blend) + ')' : '') + sk('ritu', 'wx') + ', and meet your ICMR-NIN targets' + sk('rda') + ' and the rules of your conditions.') +
      ' Daily need: <strong>' + req.kcal + ' kcal and ' + req.protein_g + ' g protein</strong>. Breakfast 25%, lunch 35%, snack 10%, dinner 30% of energy.' + (R.g.conds.length ? ' Dishes with foods a condition rule says to avoid were left out.' : '') + '</p></div>';
    var bar = P.days.length > 1 ? '<div class="daybar noprint">' + P.days.map(function (d, i) { return '<button type="button" class="chip" data-day="' + i + '" aria-pressed="' + (i === DAY) + '">Day ' + (i + 1) + '</button>'; }).join('') + '</div>' : '';
    var acts = '<div class="actions noprint" style="margin:10px 0"><label class="f" style="display:inline-block;margin-right:10px">Plan for <select id="m-days"><option value="1"' + (S.days === 1 ? ' selected' : '') + '>One day</option><option value="7"' + (S.days === 7 ? ' selected' : '') + '>Seven days</option></select></label><button class="btn ghost" id="m-again" type="button">Show another menu</button> <button class="btn gold" id="m-print" type="button">Download PDF</button></div>';
    var day = P.days[DAY] || P.days[0];
    var meals = day.meals.map(function (m) { var kc = m.parts.reduce(function (a, p) { return a + p.kcal; }, 0); return '<div class="card meal"><h3><span>' + SLOT[m.slot] + '</span><span class="small muted">' + fmt(kc) + ' kcal</span></h3>' + m.parts.map(function (p) { return dishHTML(p, dis); }).join('') + '</div>'; }).join('');
    return why + acts + bar + meals + '<div class="card"><h3>Day ' + (DAY + 1) + ': nutrients against your targets</h3>' + targetsTable(req, day) + '</div>';
  }

  /* ---------- method and references ---------- */
  function refsPanel(withRefs) {
    var h = '<div class="card"><h2>Method</h2>' +
      '<h3>Weather and season</h3><p>The Ritu for the chosen date comes from the sidereal solar calendar; the district decides the Desha and its dosha tendency' + sk('akal') + '. Weather for the last 15 days and the next 7 days is read at the district centre' + sk('wx') + '. The coming week is labelled hot, cold, rainy or mild and compared with the weather expected in the present Ritu' + sk('ritu') + '. When they differ, the app names a blend such as "Grishma regimen with Varsha cautions" and adds the cautions of the Ritu whose weather has arrived. For scoring, the recent weather and the coming week each carry half of the weather lean. These thresholds and weights are rules of this app, not classical statements.</p>' +
      '<h3>Prakriti, Ritu, Desha and weather weights</h3><p>With Prakriti given: Prakriti 50%, Ritu 20%, Desha 15%, weather 15%. Without it: Ritu 40%, Desha 35%, weather 25%. If weather cannot be fetched: 60/25/15 and 60/40.</p>' +
      '<h3>Three views</h3><p><strong>Ayurveda Pathya</strong> scores foods by their dosha effect' + sk('pav', 'rasa') + ' against the weights above and applies pathya and apathya lists of the chosen condition. <strong>Nutrition</strong> ignores dosha fit and applies the nutrient rules of the chosen conditions and general ICMR-NIN guidance' + sk('dgi') + '. <strong>Both</strong> applies each and, where they disagree, places the food on the cautious side and says so.</p>' +
      '<h3>Eat more, limit, avoid</h3><p>Foods are grouped by Ahara varga' + sk('varga') + '. "Eat more" combines the Ayurvedic score with nutrient density (share of the daily need for fibre, iron, calcium, folate, vitamins C and A, magnesium, zinc and potassium per 100 kcal); "limit" and "avoid" come from the condition rules, from classical apathya lists, and from foods that are high in salt, sugar or processing. Only foods with an Ayurvedic rating can be judged in the Ayurveda view.</p>' +
      '<h3>Conditions and the Ayurvedic mapping</h3><table><thead><tr><th>Condition</th><th>Ayurvedic link</th><th>Match</th></tr></thead><tbody>' + C.conditions.map(function (c) { return '<tr><td>' + esc(c.name) + '</td><td>' + (c.ayu.length ? esc(c.ayu.join(', ')) : 'none mapped') + '</td><td class="small">' + esc(c.link === 'close' ? 'close' : c.link === 'partial' ? 'partial, for physician review' : 'none') + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<p class="small muted">Rules for each condition come from the guideline named beside it. Where a guideline says the evidence is low or that no single diet is best, the app says so. Conditions needing a specialist diet, such as chronic kidney disease, are left out on purpose.</p>' +
      '<h3>Daily requirement and menu</h3><p>ICMR-NIN 2020' + sk('rda') + ': energy by weight and activity, protein 0.83 g per kg, adult RDAs, BMI above 22.9 uses the weight at BMI 22.9; fat, cooking fat and sugar limits' + sk('plate') + '. Dishes come from state-wise recipes' + sk('indb') + ' with nutrient values from IFCT' + sk('ifct') + '.</p>' +
      '<h3>Recipes</h3><p>The Recipes tab ranks the catalogue of state-wise recipes' + sk('indb') + ' for the ingredient groups or foods you pick. A recipe matches a group when that group makes up at least 8% of its weight (or 30 g), and a chosen food when it is at least 5% of the weight (or 10 g). <strong>Desha</strong> prefers recipes from your state, then your region, then pan-India, and scores them against the dosha tendency of your district; <strong>Prakriti</strong> and <strong>Season</strong> score them against your constitution, and against the Ritu and the weather of the coming week. When several are chosen their dosha weights are averaged. Nutrition goals are judged per serving, against your own ICMR-NIN needs' + sk('rda') + ' and the claim thresholds' + sk('claims') + ': high protein means at least 20% of energy from protein; high fibre at least 3 g per 100 kcal; low sodium at most 120 mg per 100 g of raw ingredients; low sugar at most 5 g of free sugar per 100 g; high in a vitamin or mineral means at least 30% of your daily need in one serving, and a source means 15%. High energy means at least 20% of your daily energy in one serving; lower glycaemic load is an estimate from fibre, free sugar and refined flour, because the food tables hold no glycaemic index. Where a food has no value for a nutrient in the tables, the total is a minimum. A hard limit also applies for low sodium (500 mg per serving) and low sugar (10 g per serving). Simple combinations are built from the best foods of each chosen group with a complementary group (grain with pulse and greens, for example), at standard raw portions, and never pair milk with fruit, fish or meat' + sk('viru') + '.</p>' +
      '<h3>Food Guide</h3><p>The Food Guide tab lists the foods of the database and does not depend on place, season or Prakriti. Names, Ahara varga' + sk('varga') + ', rasa, guna, virya, vipaka and dosha effect' + sk('pav', 'rasa') + ' come from the food data. Nutrition is per 100 g from the table named in each row' + sk('ifct', 'indb') + '; percentages use the generic adult reference values listed under the daily requirement. Pathya and Apathya lists are the textbook lists for each condition' + sk('pav') + ', and the nutrition guidance rows are the rules already used for the conditions in this app. Prabhava is not held in the database and is shown as not recorded, because neither the e-Dravya sheet nor the DG chapters give it per food. For 101 foods a further block of rows shows the dravyaguna reference record (rasa, guna, virya, vipaka, dosha effect and listed karmas) taken from the e-Dravya sheet and, for Ela and Shali, the DG chapters; where the food data had a blank for rasa, guna, virya or vipaka, the reference value fills it and the block says so. Where the two disagree both are shown and the disagreement is flagged. A food is counted as used in a state only when a recipe from that state in this app uses it. The tab follows Explain in terms of and your diet: Ayurveda details appear in the Ayurveda and Both views, nutrition in the Nutrition and Both views, and alcohol only in the Ayurveda view. A food marked <strong>[A]</strong> has Ayurveda details in the database (a recorded rasa, guna, virya, vipaka, a dosha rating, or a place in the Pathya-Apathya lists); every food has an Ahara varga, so that alone is not marked. Regional names come from the Indian Food Composition Tables 2017 as digitised in the ifct2017 package; the one name added from other sources in version 2.5 is Malayalam Pachari, Ari for Rice, raw, milled (Sources sheet, dataset version 3.1). In version 2.6, 26 Sanskrit names were added from the e-Dravya sheet and the DG chapters (for example Shali for rice), and the Ela entry for cardamom was completed; they are listed with their source rows in the Sources sheet of dataset version 3.2. In version 4, local names of the plant in Hindi, Kannada, Malayalam, Marathi, Tamil, Telugu and Urdu were added from the ENVIS Centre on Medicinal Plants (FRLHT) for 275 foods. They appear with a dagger beside the names from the food composition tables, up to five per language, and every one is listed in the ENVIS_Names sheet of dataset version 4.0. The Food Guide can also list egg, meat and fish for any diet when you tick "Also list foods outside my diet", so that a food such as rice can be compared with wheat and egg. Photographs appear only when you tick "Want to see the image?". They are loaded from Wikimedia Commons, or from an approved stock site where one is set, and the author, licence and file page are shown under them. A photograph found by searching the food name is marked as an automatic match until a reviewer approves it. In version 5 a block called Source check was added under the Ayurveda details for every food: it shows rasa, guna, virya, vipaka, dosha effect and karma as given by the e-Dravya sheet, the im1 sheet (with the nighantu named in its cell) and the RasaPanchaka ingredients sheet, the status of their agreement (agree, partial, conflict, single source), the majority value, the checks to make, and the classical verses whose text names the food by Sanskrit name' + sk('dgx') + '. Animal, dairy, oil, spice and drink foods were linked by a short written list of source rows; the match level (same food, species-level, class-level, plant-level) is shown, and organs, offal and prepared items have no link. Verse hits are name matches and the verse text is not stored. These rows are for reading and comparison only: the advice engine, the Pathya lists and the menu still use the values in the food data, so no recommendation changed.</p><h3>What is held back from view</h3><p>Textbook passages that describe animal excreta, urine, dung or blood as food or remedy, alcoholic preparations, and procedures that need a physician (emesis, purgation, enema, nasya, bloodletting) are shown only when <strong>Ayurveda</strong> is chosen under "Explain in terms of". Passages that recommend meat or fish are hidden for a vegetarian diet, and egg passages are hidden unless you choose egg or non-vegetarian. When a whole passage is hidden, or items are cut from a passage, the Textbook tab says how many. Verse text is shown in References only in the Ayurveda view.</p><h3>Limits</h3><p>Dosha scores are a guide built from classical statements, not a clinical judgement. Varga placement for foods the text does not name is by food group and approximate. This version is for adults and does not cover pregnancy, breastfeeding or children. It is general guidance and not a substitute for a physician or dietitian.</p></div>';
    if (withRefs) h += glossCard();
    if (withRefs) h += '<div class="card refs-card"><h3>References</h3>' + refList() + '</div>';
    return h;
  }


  /* ---------- Food Guide tab: any food in the database, with no need for place, season or a result ---------- */
  var DG = window.DP_DRUGS, DGL = null, DGLANG = null;
  var DG_FRAG = /^(ka|ke|ki|ko|nu|ni|no)\s/i;
  var DOSHA_WORD = function (v) { return v == null ? '' : Math.abs(v) < 0.3 ? 'neutral' : v < 0 ? 'pacified' : 'increased'; };
  function dgOpts(sel, ph) {
    var h = '<option value="">' + esc(ph) + '</option>';
    DGL.order.forEach(function (g) { h += '<optgroup label="' + esc(g) + '">' + DGL.groups[g].map(function (x) { return '<option value="' + esc(x.code) + '"' + (x.code === sel ? ' selected' : '') + '>' + esc(x.name) + (DG.hasAyu(x.code) ? ' [A]' : '') + '</option>'; }).join('') + '</optgroup>'; });
    return h;
  }
  /* the diet used to list foods in the Food Guide: the ticked box lifts the egg, meat and fish filter so that any two foods can be compared */
  function dgDiet() { return S.dg.all ? 'nonveg' : S.diet; }
  function evMatch(code, ql) { var e = window.DP_FOODS.f[code].ev; return !!(e && e.L && Object.keys(e.L).some(function (l) { return e.L[l].some(function (n) { return n.toLowerCase().indexOf(ql) >= 0; }); })); }
  function dgFilter(q) {
    if (!q) return DGL;
    var ql = q.toLowerCase(), out = { order: [], groups: {}, hidden: DGL.hidden, total: DGL.total }, keep = {};
    [S.dg.a, S.dg.b, S.dg.c].forEach(function (c) { if (c) keep[c] = 1; });
    DGL.order.forEach(function (g) { var a = DGL.groups[g].filter(function (x) { return keep[x.code] || x.name.toLowerCase().indexOf(ql) >= 0 || evMatch(x.code, ql) || (window.DP_FOODS.f[x.code].ln && Object.keys(window.DP_FOODS.f[x.code].ln).some(function (l) { return String(window.DP_FOODS.f[x.code].ln[l]).toLowerCase().indexOf(ql) >= 0; })); }); if (a.length) { out.order.push(g); out.groups[g] = a; } });
    return out;
  }
  function dgSelects(q) {
    var keepL = DGL; DGL = dgFilter(q);
    var h = { a: dgOpts(S.dg.a, 'Choose a food'), b: dgOpts(S.dg.b, 'None (no comparison)'), c: dgOpts(S.dg.c, 'None') };
    DGL = keepL; return h;
  }
  function dgLensBar() {
    return '<div class="seg dg-lens" id="dg-lens" role="group" aria-label="Explain in terms of">' + [['ayu', 'Ayurveda Pathya'], ['nut', 'Nutrition'], ['both', 'Both']].map(function (x) { return '<button type="button" data-v="' + x[0] + '" aria-pressed="' + (S.lens === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
  }
  function drugsPanel() {
    DGL = DG.list(S.lens, dgDiet());
    ['a', 'b', 'c'].forEach(function (k) { var c = S.dg[k]; if (c && !window.DP_FOODS.f[c]) S.dg[k] = ''; });
    var hid = [], why = '';
    ['a', 'b', 'c'].forEach(function (k) { var c = S.dg[k]; if (c && window.DP_GUIDE.foodHidden(c, S.lens, dgDiet())) { hid.push(c); S.dg[k] = ''; } });
    if (hid.length) why = '<p class="small note-hold" role="status">' + hid.map(function (c) { return esc(DG.names(c).english); }).join(', ') + ' was removed from your choice because ' + (hid.length > 1 ? 'they are' : 'it is') + ' held back for your current diet or view.</p>';
    DGLANG = DG.langCount(); var sel = dgSelects('');
    S.dg.langs = S.dg.langs.filter(function (l) { return l !== 'Sanskrit' && DG.langs.indexOf(l) >= 0; });
    var langMs = msel('dg-langs', 'Names in (Sanskrit is always shown)', DG.langs.filter(function (l) { return l !== 'Sanskrit'; }).map(function (l) { return [l, l]; }), S.dg.langs, { all: true, noun: ' languages' });
    var any = !!(S.dg.a || S.dg.b || S.dg.c);
    var nA = 0; DGL.order.forEach(function (g) { DGL.groups[g].forEach(function (x) { if (DG.hasAyu(x.code)) nA++; }); });
    return '<div class="card dg-card"><h2>Food Guide</h2><p class="lede">Pick any food in the database to see its names, Ayurvedic properties, nutrition, and how it is used. This tab does not depend on your place, season or Prakriti, and works before you press Get my guide. Choose up to two more to compare side by side.</p>' +
      '<div class="dg-row"><span class="dg-lab" id="dg-lens-lab">Explain in terms of</span>' + dgLensBar() + '</div>' +
      '<div class="dg-grid">' +
      '<label class="dg-f dg-q"><span>Narrow the lists (type part of a name, in English or a regional language)</span><input type="search" id="dg-q" autocomplete="off" placeholder="for example: ghee, jowar, nei"></label>' +
      '<label class="dg-f c0"><span>Food</span><select id="dg-a">' + sel.a + '</select></label>' +
      '<label class="dg-f c1"><span>Compare with (optional)</span><select id="dg-b">' + sel.b + '</select></label>' +
      '<label class="dg-f c2"><span>And with (optional)</span><select id="dg-c">' + sel.c + '</select></label>' +
      '<div class="dg-f dg-lg">' + langMs + '</div>' +
      '<label class="dg-f dg-chk"><input type="checkbox" id="dg-where"' + (S.dg.where ? ' checked' : '') + '><span>Show where it is used (optional)</span></label>' +
      '<label class="dg-f dg-chk"><input type="checkbox" id="dg-all"' + (S.dg.all ? ' checked' : '') + '><span>Also list foods outside my diet (egg, meat, fish)</span></label>' +
      '<div class="dg-f dg-clr"><button type="button" class="btn ghost" id="dg-clear"' + (any ? '' : ' disabled') + '>Clear all selected foods</button></div>' +
      '</div>' +
      '<p class="small muted" id="dg-count">' + (DGL.total - DGL.hidden) + ' of ' + DGL.total + ' foods are listed. ' + (DGL.hidden ? DGL.hidden + ' are held back: ' + (S.dg.all ? 'alcohol outside the Ayurveda view.' : 'alcohol outside the Ayurveda view, and meat, fish, poultry or egg that do not match your diet (' + esc(DIET[S.diet] || S.diet) + '). To compare a food with egg, meat or fish, tick "Also list foods outside my diet".') : '') + '</p>' + '<p class="small muted dg-legend"><strong>[A]</strong> after a food means the database holds Ayurveda details for it (rasa, guna, virya, vipaka, dosha effect or a Pathya-Apathya listing): ' + nA + ' of the ' + (DGL.total - DGL.hidden) + ' listed foods. Foods without [A] show their Ahara varga only.</p>' + why + '</div>' +
      '<div id="dg-out">' + dgOut() + '</div>';
  }
  function dgNum(code, k, dec) { var v = DG.nv(code, k); return v == null ? null : v; }

  /* Photographs: shown only when the reader ticks "Want to see the image?". Each picture is loaded from its source (Wikimedia Commons or an approved stock site). */
  var DGTOK = 0, FI = window.DP_FOODIMG;
  function safeUrl(u) { return /^https:\/\//.test(u || '') ? u : ''; }
  function dgGallery() {
    var g = $('#dg-gal'); if (!g) return;
    if (!S.dg.img || !FI) { g.innerHTML = ''; return; }
    var codes = [S.dg.a, S.dg.b, S.dg.c].filter(Boolean), tok = ++DGTOK, res = [];
    g.innerHTML = '<div class="dg-figs">' + codes.map(function (c, i) {
      var nm = DG.names(c);
      return '<figure class="dg-fig c' + i + '" id="dg-fig-' + i + '"><figcaption class="dg-fn">' + esc(nm.english) + '</figcaption><div class="dg-ph muted small">Looking for a photograph...</div></figure>';
    }).join('') + '</div><div class="dg-cred small" id="dg-cred" hidden></div>';
    function credits() {
      var done = res.filter(Boolean); if (!done.length) return;
      var sites = {}; done.forEach(function (x) { if (x.r && x.r.site) sites[x.r.site] = x.r.siteUrl; });
      var lis = done.filter(function (x) { return x.r && x.r.img; }).map(function (x) {
        var r = x.r, pg = safeUrl(r.page), lu = safeUrl(r.licUrl);
        return '<li><strong>' + esc(x.nm.english) + '</strong>: ' + (r.author ? esc(r.author) : 'author as on the file page') + (r.lic ? ', ' + (lu ? '<a href="' + esc(lu) + '" target="_blank" rel="noopener noreferrer">' + esc(r.lic) + '</a>' : esc(r.lic)) : '') + ', ' + esc(r.site) + (pg ? ' (<a href="' + esc(pg) + '" target="_blank" rel="noopener noreferrer">file page</a>)' : '') + '</li>';
      }).join('');
      var host = Object.keys(sites).map(function (n) { var u = safeUrl(sites[n]); return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(u.replace(/^https:\/\//, '')) + '</a>' : esc(n); }).join(', ');
      var c = $('#dg-cred'); if (!c) return;
      c.hidden = !lis; c.innerHTML = lis ? '<div class="dg-cred-h">Photograph credits</div><ul>' + lis + '</ul><p>Visit the source: ' + host + '. Pictures are loaded from there when you tick this box; this app does not store them.</p>' : '';
    }
    codes.forEach(function (c, i) {
      var nm = DG.names(c);
      FI.resolve(c, nm.english, nm.botanical).then(function (r) {
        if (tok !== DGTOK) return;
        var f = $('#dg-fig-' + i); if (!f) return;
        res[i] = { r: r, nm: nm };
        var ph = f.querySelector('.dg-ph');
        if (!r) { ph.textContent = 'No free photograph was found for this food.'; return; }
        if (r.error) { ph.textContent = 'Could not reach the photograph source. Check the internet connection and tick the box again.'; return; }
        var im = new Image(); im.alt = 'Photograph of ' + nm.english + (nm.botanical ? ' (' + nm.botanical + ')' : ''); im.className = 'dg-im';
        im.onload = function () { ph.replaceWith(im); if (!r.reviewed) { var t = document.createElement('div'); t.className = 'dg-auto small muted'; t.textContent = 'Automatic match from the food name; not yet checked by a reviewer.'; f.appendChild(t); } credits(); };
        im.onerror = function () { ph.textContent = 'The photograph could not be loaded.'; res[i] = null; credits(); };
        im.src = r.img;
      });
    });
  }
  function dgMount() { $('#panel-drugs').innerHTML = drugsPanel(); mselBind('dg-langs', function () { return S.dg.langs; }, function (a) { S.dg.langs = a; }, function () { save(); dgRender(); }); dgGallery(); }
  function dgOut() {
    var codes = [S.dg.a, S.dg.b, S.dg.c].filter(function (c, i, a) { return c && a.indexOf(c) === i; });
    if (!codes.length) return '<div class="card"><p class="lede">Choose a food above. For example, pick <strong>Ghee</strong> and then add <strong>Milk, whole, Cow</strong> to see them side by side.</p></div>';
    var lens = S.lens, ayu = lens !== 'nut', nut = lens !== 'ayu', many = codes.length > 1, F = window.DP_FOODS.f, G = window.DP_GUIDE, N = codes.length, cols = {};
    var rows = [];
    function sec(t, note) { rows.push('<tr class="sec"><th colspan="' + (N + 1) + '" scope="colgroup">' + esc(t) + (note || '') + '</th></tr>'); }
    function row(label, fn, cls) { rows.push('<tr' + (cls ? ' class="' + cls + '"' : '') + '><th scope="row">' + label + '</th>' + codes.map(function (c, i) { return '<td class="c' + i + '">' + fn(c) + '</td>'; }).join('') + '</tr>'); }
    function nrow(label, key, dec, unit) {
      var vals = codes.map(function (c) { return DG.nv(c, key); }), mx = null;
      vals.forEach(function (v) { if (v != null && (mx == null || v > mx)) mx = v; });
      var ref = key === 'protein_g' ? 55 : G.NDREF[key], diff = many && vals.filter(function (v) { return v != null; }).length > 1 && vals.some(function (v) { return v != null && v !== mx; });
      rows.push('<tr><th scope="row">' + esc(label) + ' <span class="muted">(' + esc(unit) + ')</span></th>' + codes.map(function (c, i) {
        var v = vals[i]; if (v == null) return '<td class="muted c' + i + '">Not recorded</td>';
        var t = fmt(v, dec) + (ref ? ' <span class="muted small">(' + Math.round(v / ref * 100) + '%)</span>' : '');
        return '<td class="c' + i + (diff && v === mx ? ' dg-hi' : '') + '">' + (diff && v === mx ? '<strong>' + t + '</strong> <span class="dg-up" title="Highest of the foods compared" aria-label="highest">&#9650;</span>' : t) + '</td>';
      }).join('') + '</tr>');
    }
    var head = '<tr><th scope="col">Parameter</th>' + codes.map(function (c, i) { var nm = DG.names(c); return '<th scope="col" class="dg-h c' + i + '"><span class="dg-nm">' + esc(nm.english) + '</span>' + (nm.botanical ? '<span class="dg-bot">' + esc(nm.botanical) + '</span>' : '') + '</th>'; }).join('') + '</tr>';
    /* names */
    sec('Names');
    row('Name in English', function (c) { return esc(DG.names(c).english); });
    row('Botanical name', function (c) { var b = DG.names(c).botanical; return b ? '<em>' + esc(b) + '</em>' : '<span class="muted">Not recorded</span>'; });
    row('Food group', function (c) { return esc(F[c].g); });
    function reg(c, l) { var v = (F[c].ln || {})[l]; return v && !DG_FRAG.test(v) ? v : null; }
    row('Sanskrit name', function (c) { var v = reg(c, 'Sanskrit'); return v ? esc(v) : '<span class="muted">Not recorded</span>'; });
    var evUsed = false;
    function evh(c, l) {
      var e = F[c].ev, a = e && e.L && e.L[l]; if (!a || !a.length) return '';
      evUsed = true; var more = e.n && e.n[l] ? e.n[l] : 0;
      return '<span class="dg-ev" title="Local name of the plant from ENVIS (FRLHT); not checked against this food">&dagger; ' + esc(a.join(', ')) + (more > 0 ? ' <span class="muted">and ' + more + ' more on ENVIS</span>' : '') + '</span>';
    }
    S.dg.langs.forEach(function (l) { row('Name in ' + esc(l), function (c) { var v = reg(c, l), h = evh(c, l); return !v && !h ? '<span class="muted">Not recorded for this food</span>' : (v ? esc(v) : '') + (v && h ? '<br>' : '') + h; }); });
    if (evUsed) rows.push('<tr class="hint"><th scope="row">&dagger; Plant names</th><td colspan="' + N + '"><span class="small muted">Names marked &dagger; are local names of the plant from the ENVIS Centre on Medicinal Plants (FRLHT, envis.frlht.org). They name the plant, so for a flour, oil, seed or other prepared form the same word may refer to the plant or the grain. They have not been reviewed against each food, and at most five are shown per language.</span></td></tr>');
    if (!S.dg.langs.length) rows.push('<tr class="hint"><th scope="row">Other languages</th><td colspan="' + N + '"><span class="small muted">Choose languages under "Names in", for example Kannada, Marathi and Tamil, to add a row for each.</span></td></tr>');
    /* Ayurveda */
    if (ayu) {
      sec('Ayurveda details');
      row('Ahara varga' + sk('varga'), function (c) { var a = DG.ayu(c); return a.varga ? '<strong>' + esc(a.varga.name) + '</strong><br><span class="small muted">' + esc(a.varga.desc) + (a.varga.approx ? '. Placement is approximate, by food group.' : '') + '</span>' : '<span class="muted">Not recorded</span>'; });
      var lst = function (arr) { return arr.length ? esc(arr.map(function (x) { return x.replace(/^and\s+/i, '').replace(/[,;]+$/, ''); }).join('; ')) : '<span class="muted">Not recorded</span>'; };
      row('Rasa (taste)', function (c) { return lst(DG.ayu(c).rasa.map(function (x) { return x.charAt(0).toUpperCase() + x.slice(1); })); }, 'dg-pk');
      row('Guna (qualities)', function (c) { return lst(DG.ayu(c).guna); }, 'dg-pk');
      row('Virya (potency)', function (c) { var a = DG.ayu(c); return a.virya ? esc(a.virya) : '<span class="muted">Not recorded</span>'; }, 'dg-pk');
      row('Vipaka (after-digestion effect)', function (c) { var a = DG.ayu(c); return a.vipaka ? esc(a.vipaka) : '<span class="muted">Not recorded</span>'; }, 'dg-pk');
      row('Prabhava (special action)', function () { return '<span class="muted">Not recorded in the database</span>'; }, 'dg-pk');
      /* Dravyaguna reference rows: shown only when at least one chosen food has an e-Dravya record */
      if (codes.some(function (c) { return DG.ed(c); })) {
        var cap1 = function (x) { return x.charAt(0).toUpperCase() + x.slice(1); };
        var none = '<span class="muted">Not in the reference sheet</span>';
        row('Dravya in the reference sheet', function (c) {
          var e = DG.ed(c); if (!e) return none;
          return '<strong>' + esc(e.nm) + '</strong><br><span class="small"><em>' + esc(e.lat) + '</em></span>' + (e.dg && e.dg.fam ? '<br><span class="small muted">' + esc(e.dg.fam + ', part used: ' + e.dg.part) + '</span>' : '');
        }, 'dg-ed');
        row('Rasa, guna, virya, vipaka (reference sheet)', function (c) {
          var e = DG.ed(c); if (!e) return none;
          var a = DG.ayu(c), mine = a.rasa.map(function (x) { return x.toLowerCase().replace(/[^a-z]/g, ''); }).sort().join(), theirs = e.r.slice().sort().join();
          var diff = !(e.fill && e.fill.indexOf('rasa') > -1) && mine && mine !== theirs;
          return '<span class="small">Rasa: ' + esc(e.r.map(cap1).join(', ') || 'not given') + '. Guna: ' + esc(e.g.map(cap1).join(', ') || 'not given') + '. Virya: ' + esc(e.v ? cap1(e.v) : 'not given') + '. Vipaka: ' + esc(e.p ? cap1(e.p) : 'not given') + '.</span>' +
            (diff ? '<br><span class="small dg-flag">Check: the rasa above differs from the rows higher up. Both are shown; check the classical source before relying on either.</span>' : '') +
            (e.fill ? '<br><span class="small muted">Blank in the food data and filled from this sheet: ' + esc(e.fill.join(', ')) + '.</span>' : '');
        }, 'dg-ed');
        row('Dosha effect (reference sheet)', function (c) { var e = DG.ed(c); return e ? esc(e.ds) : none; }, 'dg-ed');
        row('Karma (actions) listed', function (c) {
          var e = DG.ed(c); if (!e) return none;
          var acts = e.a.map(function (x) { return cap1(x.replace(/_/g, ' ')); });
          return (acts.length ? '<span class="small">' + esc(acts.join(', ')) + '</span>' : '<span class="muted">None listed</span>') + (e.dg && e.dg.karma ? '<br><span class="small muted">DG chapters, primary karma: ' + esc(e.dg.karma) + '</span>' : '');
        }, 'dg-ed');
        row('Reference sheet source', function (c) {
          var e = DG.ed(c); if (!e) return none;
          return '<span class="small">e-Dravya sheet, entry No. ' + e.no + (e.dg && e.dg.ch ? '; DG chapters, ' + esc(e.dg.ch) : '') + '.' + (/^http/.test(e.u || '') ? ' <a href="' + esc(e.u) + '" target="_blank" rel="noopener">Plant details (ENVIS)</a>' : '') + '</span>';
        }, 'dg-ed');
      }
      /* v5: multi-source check */
      if (codes.some(function (c) { return DG.dgx(c); })) {
        var capT = function (x) { return String(x || '').split(/,\s*/).map(function (t) { return t ? t.charAt(0).toUpperCase() + t.slice(1) : t; }).join(', '); };
        var nx = '<span class="muted">Not checked against the source sheets</span>';
        var stc = function (st) { return /^CONFLICT/.test(st) ? 'dgx-bad' : /^Agree/.test(st) ? 'dgx-ok' : /^Partial/.test(st) ? 'dgx-mid' : 'dgx-lo'; };
        rows.push('<tr class="sec"><th colspan="' + (N + 1) + '" scope="colgroup">Source check: e-Dravya, im1 and RasaPanchaka side by side' + sk('dgx') + '</th></tr>');
        row('How it was matched', function (c) {
          var x = DG.dgx(c); if (!x) return nx;
          var s = x.s || {}, src = [s.ed ? 'e-Dravya: ' + esc(s.ed) : '', s.im ? 'im1 row ' + esc(s.im) : '', s.rp ? 'RasaPanchaka: ' + esc(s.rp) : ''].filter(Boolean);
          return '<span class="small"><strong>' + esc(x.t) + '</strong>. ' + (x.ml ? esc(x.ml) + (x.mn ? ': ' + esc(x.mn) : '') + '. ' : '') + (x.n ? x.n + ' of 3 sources state a property. Confidence: <strong>' + esc(x.cf) + '</strong>.' : 'No source row states a property for this food, so nothing is shown below.') + '</span>' + (src.length ? '<br><span class="small muted">' + src.join('; ') + '</span>' : '');
        }, 'dg-x');
        [['rasa', 'Rasa'], ['guna', 'Guna'], ['virya', 'Virya'], ['vipaka', 'Vipaka'], ['dosha', 'Dosha effect']].forEach(function (pp) {
          row(pp[1] + ' by source', function (c) {
            var x = DG.dgx(c); if (!x) return nx; if (!x.p) return '<span class="muted">No source states this</span>';
            var a = x.p[pp[0]]; if (a[3] === 'No source') return '<span class="muted">No source states this</span>';
            var f = pp[0] === 'dosha' ? function (t) { return esc(t); } : function (t) { return esc(capT(t)); };
            var lines = [a[0] ? 'e-Dravya: ' + f(a[0]) : '', a[1] ? 'im1: ' + f(a[1]) + (a[8] ? ' <span class="muted">(' + esc(a[8]) + ')</span>' : '') : '', a[2] ? 'RasaPanchaka: ' + f(a[2]) : ''].filter(Boolean);
            var out = '<span class="dgx-st ' + stc(a[3]) + '">' + esc(a[3]) + '</span><br><span class="small">' + lines.join('<br>') + '</span>';
            if (a[4]) out += '<br><span class="small"><strong>Majority value:</strong> ' + f(a[4]) + ' <span class="muted">(' + esc(a[5]) + ')</span></span>';
            else if (/^Unresolved/.test(a[5])) out += '<br><span class="small dg-flag">The sources disagree and no majority exists. Check the Samhita or nighantu before relying on any value.</span>';
            if (/^DIFFERS on/.test(a[7])) out += '<br><span class="small dg-flag">The rating held in this app differs from the sources on ' + esc(a[7].replace(/^DIFFERS on\s*/, '')) + '. Both are shown; the app rating has not been changed.</span>';
            else if (/^DIFFERS/.test(a[7])) out += '<br><span class="small dg-flag">The value held in this app differs from every source here. Both are shown; the app value has not been changed.</span>';
            else if (/^Source has value/.test(a[7])) out += '<br><span class="small muted">The app holds no value; a source does.</span>';
            return out;
          }, 'dg-x');
        });
        row('Karma by source', function (c) {
          var x = DG.dgx(c); if (!x) return nx; if (!x.k) return '<span class="muted">None listed</span>';
          var k = x.k, cap1 = function (t) { return t.replace(/_/g, ' '); };
          return '<span class="small">' + [k[0] ? 'e-Dravya: ' + esc(cap1(k[0])) : '', k[1] ? 'im1: ' + esc(k[1]) + (k[3] ? ' <span class="muted">(' + esc(k[3]) + ')</span>' : '') : '', k[2] ? 'RasaPanchaka: ' + esc(k[2]) : ''].filter(Boolean).join('<br>') + '</span>';
        }, 'dg-x');
        row('Classical verses that name this food', function (c) {
          var x = DG.dgx(c); if (!x || !x.v) return '<span class="muted">None found by name</span>';
          return '<span class="small">' + esc(x.v) + '</span><br><span class="small muted">A name match only. Open the passage in the source to confirm the plant and what it says; verse text is not stored for these.</span>';
        }, 'dg-x');
        row('Checks to make', function (c) {
          var x = DG.dgx(c); if (!x || !x.fl) return '<span class="muted">None</span>';
          return '<ul class="dgl">' + x.fl.split(/\s*\|\s*/).map(function (t) { return '<li class="small">' + esc(t) + '</li>'; }).join('') + '</ul>';
        }, 'dg-x');
        rows.push('<tr class="hint"><th scope="row">About this block</th><td colspan="' + N + '"><span class="small muted">Values come from three workbooks and are shown as each gives them. "Majority value" is the term set most sources agree on, a convenience and not a ruling. Class-level and species-level matches (for example fish, cheese or a cut of meat) are general statements about the class. The advice in the other tabs still uses the values in the food data; nothing here changes it.</span></td></tr>');
      }
      row('Effect on the doshas', function (c) {
        var a = DG.ayu(c); if (!a.dosha) return '<span class="muted">No dosha rating is recorded for this food. Only 298 of 814 foods carry one.</span>';
        return '<ul class="dgl">' + [['V', 'Vata'], ['P', 'Pitta'], ['K', 'Kapha']].map(function (d) { var w = DOSHA_WORD(a.dosha[d[0]]); return '<li><strong>' + d[1] + '</strong>: ' + w + (w === 'pacified' ? ' <span aria-hidden="true">&#9660;</span>' : w === 'increased' ? ' <span aria-hidden="true">&#9650;</span>' : '') + '</li>'; }).join('') + '</ul>';
      });
      row('Where this comes from', function (c) {
        var a = DG.ayu(c); if (!a.rated) return '<span class="muted">Not applicable</span>';
        return '<span class="small">' + (a.inferred ? 'Inferred from the rasa by the rule in Ashtanga Hridaya Sutrasthana 1/14-16' + sk('rasa') + '.' : 'Basis: ' + esc(a.basis || 'not stated') + (a.locator ? '. Locator: ' + esc(a.locator) : '') + sk('pav') + '.') + '</span>';
      });
    }
    /* Nutrition */
    if (nut) {
      sec('Nutrition per 100 g', ' <span class="small">(percentages are shares of a generic adult day, reference values in Method and references' + sk('rda') + ')</span>');
      var grp = null;
      DG.NUT.forEach(function (n) {
        if (n[4] !== grp) { grp = n[4]; if (n[4] !== 'Energy and macronutrients') rows.push('<tr class="sub"><th colspan="' + (N + 1) + '" scope="colgroup">' + esc(n[4]) + '</th></tr>'); }
        nrow(n[1], n[0], n[3], n[2]);
        if (n[0] === 'free_sugars_g') row('Energy from protein, fat and carbohydrate (computed)', function (c) { var sp = DG.split(c); return sp ? '<span class="small">' + Math.round(sp.protein) + '% protein, ' + Math.round(sp.fat) + '% fat, ' + Math.round(sp.carb) + '% carbohydrate</span>' : '<span class="muted">Not enough values</span>'; });
      });
      row('Main contributions', function (c) { var h = DG.highlights(c); return h.length ? '<ul class="dgl">' + h.slice(0, 4).map(function (x) { return '<li><strong>' + esc(x.role[0]) + '</strong> ' + Math.round(x.pct) + '%: <span class="muted">' + esc(x.role[1]) + '</span></li>'; }).join('') + '</ul>' : '<span class="muted">No single nutrient gives 15% or more of a generic day per 100 g.</span>'; });
      row('Nutrient source', function (c) { var u = F[c].u; if (!u) return '<span class="muted">Not recorded</span>'; var key = /nin\.res\.in/.test(u) ? 'ifct' : /usda/.test(u) ? 'usda' : /gov\.uk/.test(u) ? 'cofid' : /github/.test(u) ? 'indb' : ''; return '<a href="' + esc(u) + '" target="_blank" rel="noopener">Open the source</a>' + (key ? sk(key) : ''); });
    }
    /* Disease conditions */
    sec('In health conditions');
    function chips(arr, fnTxt) { return arr.map(function (x) { return fnTxt(x); }).join(''); }
    if (ayu) {
      row('Pathya in (classical lists)' + sk('pav'), function (c) { var o = DG.classical(c); return dgDis(o.p, 'p'); });
      row('Apathya in (classical lists)', function (c) { var o = DG.classical(c); return dgDis(o.a, 'a'); });
      row('Listed both ways', function (c) { var o = DG.classical(c); return dgDis(o.b, 'b'); });
    }
    if (nut) {
      row('Helps, by nutrition guidance', function (c) { return dgMod(DG.modern(c).more); });
      row('Limit, by nutrition guidance', function (c) { return dgMod(DG.modern(c).limit); });
      row('Avoid, by nutrition guidance', function (c) { return dgMod(DG.modern(c).avoid); });
    }
    /* Used in (optional) */
    if (S.dg.where) {
      sec('Where it is used', ' <span class="small">(counted from the ' + window.DP_DISHES.length + ' recipes in this app)</span>');
      row('Recipes using it', function (c) { var u = DG.usage(c, S.lens, S.diet); return u.n ? '<strong>' + u.n + '</strong> <span class="muted small">(' + u.diet.veg + ' vegetarian, ' + u.diet.egg + ' with egg, ' + u.diet.nonveg + ' non-vegetarian)</span>' : '<span class="muted">None in the catalogue</span>'; });
      row('States', function (c) { var u = DG.usage(c, S.lens, S.diet); if (!u.states.length) return '<span class="muted">No state-specific recipe</span>'; var top = u.states.slice(0, 8), more = u.states.slice(8); return '<ul class="dgl">' + top.map(function (x) { return '<li>' + esc(x.name) + ' <span class="muted">' + x.n + '</span></li>'; }).join('') + '</ul>' + (more.length ? '<details class="dg-more"><summary>' + more.length + ' more</summary><ul class="dgl">' + more.map(function (x) { return '<li>' + esc(x.name) + ' <span class="muted">' + x.n + '</span></li>'; }).join('') + '</ul></details>' : ''); });
      row('Region-wide lists', function (c) { var u = DG.usage(c, S.lens, S.diet); return u.zones.length ? '<ul class="dgl">' + u.zones.map(function (x) { return '<li>' + esc(x.name) + ' <span class="muted">' + x.n + '</span></li>'; }).join('') + '</ul>' : '<span class="muted">None</span>'; });
      row('Often cooked with', function (c) { var u = DG.usage(c, S.lens, S.diet); return u.co.length ? esc(u.co.map(function (x) { return x.name; }).join(', ')) : '<span class="muted">Not enough recipes</span>'; });
    }
    /* completeness */
    sec('How complete the record is');
    row('Recorded fields', function (c) { var nn = DG.NUT.filter(function (n) { return DG.nv(c, n[0]) != null; }).length, l = Object.keys(F[c].ln || {}).filter(function (x) { return reg(c, x); }).length; return '<span class="small">' + nn + ' of ' + DG.NUT.length + ' nutrients. ' + (F[c].d ? 'Dosha rating present. ' : 'No dosha rating. ') + l + ' language name' + (l === 1 ? '' : 's') + '.</span>'; });
    if (R) row('Textbook', function (c) { return '<button type="button" class="btn ghost small" data-dgbook="' + esc(c) + '">Search the Textbook tab for this food</button>'; });
    var cap = many ? '<p class="small muted">The highest value in each nutrient row is in bold with an arrow. A blank means the database does not hold the value, which is not the same as zero.</p>' : '';
    var tabNote = !ayu ? '<p class="small muted">Ayurveda details are hidden in the Nutrition view. Choose Ayurveda or Both above to see them.</p>' : !nut ? '<p class="small muted">Nutrition details are hidden in the Ayurveda view. Choose Nutrition or Both above to see them.</p>' : '';
    var imgBlock = '<div class="dg-img"><label class="dg-chk"><input type="checkbox" id="dg-img"' + (S.dg.img ? ' checked' : '') + '><span>Want to see the image' + (many ? 's' : '') + '?</span></label>' +
      '<div id="dg-gal" class="dg-gal" aria-live="polite"></div></div>';
    return '<div class="card dg-res"><h3>' + (many ? 'Side by side' : esc(DG.names(codes[0]).english)) + '</h3>' + tabNote + cap + '<div class="tbl-wrap dg-wrap" tabindex="0" role="region" aria-label="Food comparison table, scrolls sideways on a phone"><table class="dgt dg-n' + N + '"><thead>' + head + '</thead><tbody>' + rows.join('') + '</tbody></table></div>' + imgBlock + '</div>';
  }
  function dgDis(list, kind) {
    if (!list.length) return '<span class="muted">None in the lists</span>';
    var show = list.slice(0, 6), more = list.slice(6);
    function li(x) { return '<li title="' + esc(x.cite) + '">' + esc(x.key) + ' <span class="muted small">' + esc(x.en) + '</span></li>'; }
    return '<strong>' + list.length + '</strong><ul class="dgl">' + show.map(li).join('') + '</ul>' + '<details class="dg-more"><summary>' + (more.length ? more.length + ' more and the citations' : 'Citations') + '</summary><ul class="dgl dg-cites">' + list.map(function (x) { return '<li><strong>' + esc(x.key) + ':</strong> <span class="small">' + esc(x.cite) + '</span></li>'; }).join('') + '</ul></details>';
  }
  function dgMod(list) {
    if (!list.length) return '<span class="muted">None</span>';
    return '<ul class="dgl">' + list.map(function (x) { return '<li><strong>' + esc(x.cond) + ':</strong> ' + esc(x.t) + sk(x.r, x.r2) + '<br><span class="small muted">' + esc(x.why) + '</span></li>'; }).join('') + '</ul>';
  }
  function dgRender() { var o = $('#dg-out'); if (o) { o.innerHTML = dgOut(); refreshRefs(); dgGallery(); } var cb = $('#dg-clear'); if (cb) cb.disabled = !(S.dg.a || S.dg.b || S.dg.c); }
  function dgLensSet(v) {
    S.lens = v; $$('#f-lens button').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.v === v); }); save();
    if (R) recompute(true); else { dgMount(); refreshRefs(); }
  }
  (function dgBind() {
    var P = $('#panel-drugs');
    P.addEventListener('change', function (e) {
      var t = e.target, id = t.id;
      if (id === 'dg-a' || id === 'dg-b' || id === 'dg-c') { S.dg[id.slice(3)] = t.value; save(); dgRender(); }
      else if (id === 'dg-all') { S.dg.all = t.checked; save(); dgMount(); }
      else if (id === 'dg-where') { S.dg.where = t.checked; save(); dgRender(); }
      else if (id === 'dg-img') { S.dg.img = t.checked; save(); dgGallery(); }
    });
    P.addEventListener('input', function (e) {
      if (e.target.id !== 'dg-q') return;
      var h = dgSelects(e.target.value.trim());
      ['a', 'b', 'c'].forEach(function (k) { var el = $('#dg-' + k); if (el) el.innerHTML = h[k]; });
    });
    P.addEventListener('click', function (e) {
      var b = e.target.closest('#dg-lens button'); if (b) { dgLensSet(b.dataset.v); return; }
      if (e.target.closest('#dg-clear')) { S.dg.a = S.dg.b = S.dg.c = ''; save(); dgMount(); refreshRefs(); var a = $('#dg-a'); if (a) a.focus(); return; }
      var k = e.target.closest('[data-dgbook]'); if (k) { var ff = window.DP_FOODS.f[k.dataset.dgbook], nm = (ff.ln && ff.ln.Sanskrit && !DG_FRAG.test(ff.ln.Sanskrit)) ? ff.ln.Sanskrit : DG.names(k.dataset.dgbook).english.split(',')[0]; BS.mode = 'foods'; BS.q = nm; BS.more = 25; $('#panel-book').innerHTML = bookPanel(); refreshRefs(); showTab('book'); }
    });
  })();

  function renderAll() {
    refReset();
    $('#panel-week').innerHTML = weekPanel();
    $('#panel-eat').innerHTML = eatPanel();
    $('#panel-menu').innerHTML = menuPanel();
    $('#panel-recipes').innerHTML = recipesPanel();
    $('#panel-book').innerHTML = bookPanel();
    dgMount();
    $('#panel-refs').innerHTML = refsPanel(true); REFN = REF.list.length;
    bindDynamic();
    showTab(TAB);
  }
  function bindDynamic() {
    $$('[data-bucket]').forEach(function (b) { b.addEventListener('click', function () { BUCKET = b.dataset.bucket; $('#panel-eat').innerHTML = eatPanel(); refreshRefs(); bindDynamic(); }); });
    $$('[data-day]').forEach(function (b) { b.addEventListener('click', function () { DAY = +b.dataset.day; $('#panel-menu').innerHTML = menuPanel(); refreshRefs(); bindDynamic(); }); });
    var again = $('#m-again'); if (again) again.addEventListener('click', function () { S.seed += 1; recomputePlanOnly(); });
    var days = $('#m-days'); if (days) days.addEventListener('change', function () { S.days = +days.value; save(); recomputePlanOnly(); });
    var pr = $('#m-print'); if (pr) pr.addEventListener('click', function () { var old = document.title; document.title = 'Ahara Guide, ' + R.o.district + ', ' + ddmmyyyy(todayISO()); setTimeout(function () { window.print(); setTimeout(function () { document.title = old; }, 500); }, 100); });
  }
  function recomputePlanOnly() {
    var o = R.o, conds = R.g.conds;
    var po = Object.assign({}, o, { days: S.days, seed: S.seed * 7919 + S.days, disObj: S.lens === 'nut' ? null : G.mergedDisease(R.g.keys), dishRule: S.lens === 'ayu' ? null : G.dishRule(conds), extraW: S.lens === 'nut' ? null : G.extraLean(conds) });
    R.plan = E.plan(po); DAY = 0; renderAll(); showTab('menu');
  }
  window.addEventListener('beforeprint', function () { BUCKET_PRINT(true); refreshRefs(); $$('.panel').forEach(function (p) { p.dataset.h = p.hidden ? '1' : ''; p.hidden = !R; }); $$('.panel details').forEach(function (d) { d.dataset.was = d.open ? '1' : ''; d.open = true; }); });
  window.addEventListener('afterprint', function () { $$('.panel').forEach(function (p) { p.hidden = p.dataset.h === '1'; }); $$('.panel details').forEach(function (d) { d.open = d.dataset.was === '1'; }); BUCKET_PRINT(false); });
  function BUCKET_PRINT(on) { if (!R) return; var keep = BUCKET; if (on) { BUCKET = 'all'; $('#panel-eat').innerHTML = eatPanel(); } else { BUCKET = BUCKET === 'all' ? 'more' : BUCKET; $('#panel-eat').innerHTML = eatPanel(); bindDynamic(); } }

  /* ---------- recipes tab ---------- */
  var RS = { groups: [], foods: [], lenses: { desha: true, prakriti: false, season: false }, factors: [], micro: [], more: 12, q: '', useCond: true };
  var FL = { protein: ['High protein', 'Source of protein', 'Lower in protein'], energy: ['High energy', 'Moderate energy', 'Lower energy'], fibre: ['High fibre', 'Source of fibre', 'Lower in fibre'],
             lowgl: ['Lower glycaemic load (estimated)', 'Moderately low glycaemic load (estimated)', 'Not low in glycaemic load'], lowna: ['Low sodium', 'Moderate sodium', 'Moderate sodium'], lowsugar: ['Low sugar', 'Moderate sugar', 'Moderate sugar'] };
  var LV = { high: 0, source: 1, low: 2 };
  function ayuOn() { return S.lens !== 'nut'; }
  function effLenses() { var on = ayuOn(); return { desha: on && RS.lenses.desha, prakriti: on && RS.lenses.prakriti && !!(R && R.ctx.pk), season: on && RS.lenses.season }; }
  function chip(k, label, on, extra) { return '<button type="button" class="chip" data-rk="' + k + '" aria-pressed="' + (!!on) + '"' + (extra || '') + '>' + label + '</button>'; }
  function pickedHTML() { return RS.foods.map(function (c) { return chip('f:' + c, esc(RC.short(c)) + ' &times;', true, ' title="Remove"'); }).join(''); }
  var GL = { fibre: 'more fibre', lowgl: 'lower glycaemic load', lowsugar: 'low sugar', lowna: 'low sodium' };
  function condBanner() {
    var conds = R.g.conds, keys = R.g.keys, any = conds.length || S.ayuDiseases.length;
    if (!any) return '<div class="card cfit"><h3>Your health conditions</h3><p class="small">None selected. Choose a health condition or an Ayurvedic condition in Profile and the recipes will be fitted to it straight away.</p></div>';
    var on = RS.useCond, goals = RC.condGoals(S.lens === 'ayu' ? [] : conds);
    var names = conds.map(function (c) { return '<span class="badge">' + esc(c.name) + '</span>'; }).concat(S.ayuDiseases.map(function (k) { return '<span class="badge desha">' + esc(k) + ' (' + esc(DIS.d[k].en) + ')</span>'; })).join(' ');
    var gl = goals.why.map(function (w) {
      var parts = w.f.map(function (x) { return GL[x]; }).concat(w.m.map(function (m) { return 'more ' + RC.MICRO.filter(function (x) { return x.id === m; })[0].name.toLowerCase(); }));
      return esc(w.cond) + ': ' + esc(parts.join(', ')) + sup.apply(null, w.r.map(function (k) { return ref(k); }));
    }).join('; ');
    var how = S.lens === 'ayu' ? 'The Nutrition rules are off because the view is set to Ayurveda Pathya.' : S.lens === 'nut' ? 'The Ayurvedic pathya list is off because the view is set to Nutrition.' : '';
    return '<div class="card cfit"><h3>Fitted to your conditions</h3><div class="chips">' + chip('c:use', on ? 'Conditions applied' : 'Conditions not applied', on) + '</div><p class="small">' + names + '</p>' +
      (on ? '<p class="small">Recipes with foods that a condition rule says to avoid are left out, and recipes rich in the foods it favours rank higher.' + (S.ayuDiseases.length && S.lens !== 'nut' ? ' Pathya foods of ' + esc(S.ayuDiseases.join(' and ')) + sk('pav') + ' rank higher and apathya foods are left out.' : '') + (gl ? ' Nutrition goals taken from your conditions (ranking only): ' + gl + '.' : '') + ' ' + esc(how) + '</p>' : '<p class="small">Switched off for this list only. Press the chip again to apply them.</p>') + '</div>';
  }
  function recipesPanel() {
    var o = R.o, de = o.desha, pk = R.ctx.pk, avail = RC.groupsFor(o.diet), on = ayuOn();
    RS.groups = RS.groups.filter(function (g) { return avail.some(function (a) { return a.id === g; }); });
    var lens = chip('l:desha', 'Desha: ' + esc(de ? de.name : 'not available'), RS.lenses.desha && on, (!on || !de ? ' disabled' : '') + ' title="' + esc(de ? de.tend + ' tendency. Recipes from your state and region are preferred.' : '') + '"') +
      chip('l:prakriti', 'Prakriti: ' + (pk ? esc(pk.id) : 'not set'), RS.lenses.prakriti && on && !!pk, (!on || !pk ? ' disabled' : '') + ' title="' + (pk ? '' : 'Choose your Prakriti in Profile to use this.') + '"') +
      chip('l:season', 'Season: ' + esc(R.adv && R.adv.mismatch ? R.adv.blend : o.ritu), RS.lenses.season && on, (!on ? ' disabled' : '') + ' title="Ritu of the chosen date and the weather of the coming week"');
    var lensNote = !on ? '<p class="small muted">The Ayurveda lens is switched off in Profile (Nutrition view), so Desha, Prakriti and Season are not used. Switch to Ayurveda Pathya or Both to use them.</p>' : (!pk ? '<p class="small muted">Prakriti is not set. Choose it in Profile to fit recipes to your constitution.</p>' : '');
    var fac = RC.FACTORS.map(function (f) { return chip('fac:' + f.id, esc(f.name), RS.factors.indexOf(f.id) >= 0); }).join('');
    function mic(kind) { return RC.MICRO.filter(function (m) { return m.kind === kind; }).map(function (m) { return chip('m:' + m.id, esc(m.name), RS.micro.indexOf(m.id) >= 0); }).join(''); }
    return condBanner() + '<div class="card"><h2>Find recipes</h2><p class="lede">Choose ingredients, then how the recipes should suit you. Every choice is optional and the choices can be combined.</p>' +
      '<h3>1. Ingredients <small>pick one or more</small></h3><div class="chips" id="rc-groups">' + avail.map(function (g) { return chip('g:' + g.id, esc(g.name), RS.groups.indexOf(g.id) >= 0); }).join('') + '</div>' +
      '<div class="rc-search"><input id="rc-q" type="search" placeholder="Or search one food, for example ragi, moong, spinach" autocomplete="off" value="' + esc(RS.q) + '" aria-label="Search a food"><div class="chips" id="rc-sr"></div></div><div class="chips" id="rc-picked">' + pickedHTML() + '</div>' +
      '<h3>2. Fit to you <small>pick one or more</small></h3><div class="chips" id="rc-lens">' + lens + '</div>' + lensNote +
      '<h3>3. Nutrition goals <small>pick any</small></h3><div class="chips" id="rc-fac">' + fac + '</div>' +
      '<h4>Boost a mineral</h4><div class="chips" id="rc-min">' + mic('mineral') + '</div><h4>Boost a vitamin</h4><div class="chips" id="rc-vit">' + mic('vitamin') + '</div></div>' +
      '<div id="rc-results">' + recipeResults() + '</div>';
  }
  function checkLine(c) {
    var mi = RC.MICRO.filter(function (m) { return m.id === c.id; })[0], lab = mi ? [('High in ' + mi.name), ('Source of ' + mi.name), ('Low in ' + mi.name)] : FL[c.id];
    var rk = { protein: 'claims', fibre: 'claims', lowna: 'claims', lowsugar: 'claims', energy: 'rda' }[c.id] || (mi ? 'rda' : '');
    return '<li class="lv-' + c.level + (c.soft ? ' soft' : '') + '"><strong>' + esc(lab[LV[c.level]]) + '.</strong> ' + esc(c.text) + (rk ? sk(rk) : '') + (c.soft ? ' <em class="small muted">(goal from your condition)</em>' : '') + (c.id === 'lowgl' ? ' <em class="small muted">(this app\'s estimate)</em>' : '') + '</li>';
  }
  function fitText(res, used) {
    var o = R.o, bits = used.map(function (u) { return u === 'Desha' ? 'Desha ' + (o.desha ? o.desha.name : '') : u === 'Prakriti' ? 'Prakriti ' + (R.ctx.pk ? R.ctx.pk.id : '') : 'Season (' + (R.adv && R.adv.mismatch ? R.adv.blend : o.ritu) + ')'; });
    return bits.join(', ');
  }
  function ingTable(it, per) {
    var d = it.d, sv = d.sv || 1, rows = d.i.map(function (x) {
      var g = x[1] / (per ? sv : 1); if (g < 0.5) return '';
      return '<tr><td>' + esc(shortName(x[0])) + localNames(x[0]) + '</td><td class="num">' + fmt(g, g < 10 ? 1 : 0) + ' g</td><td>' + (ayuOn() ? doshaBadges(x[0]) : '') + '</td></tr>';
    }).join('');
    return '<div class="tbl-wrap"><table><thead><tr><th>Ingredient</th><th class="num">Raw weight per serving</th><th>' + (ayuOn() ? 'Dosha effect' : '') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function condLines(it) {
    var o = R.o, cf = RC.condFit(it.d, { conds: RS.useCond ? R.g.conds : [], keys: RS.useCond ? R.g.keys : [], lens: S.lens }), out = [];
    function nm(a) { return esc(a.slice(0, 4).join(', ')) + (a.length > 4 ? ' and ' + (a.length - 4) + ' more' : ''); }
    function merge(list) {
      var by = {}, order = [];
      list.forEach(function (x) { var b = by[x.cond]; if (!b) { b = by[x.cond] = { cond: x.cond, foods: [], t: [], r: [] }; order.push(x.cond); } x.foods.forEach(function (f) { if (b.foods.indexOf(f) < 0) b.foods.push(f); }); if (b.t.indexOf(x.t) < 0) b.t.push(x.t); x.r.forEach(function (k) { if (b.r.indexOf(k) < 0) b.r.push(k); }); });
      return order.map(function (k) { return by[k]; });
    }
    merge(cf.more).forEach(function (x) { out.push('<li><strong>Favoured for ' + esc(x.cond) + ':</strong> ' + nm(x.foods) + ' (' + esc(x.t.join('; ')) + ')' + sup.apply(null, x.r.map(function (k) { return ref(k); })) + '</li>'); });
    merge(cf.limit).forEach(function (x) { out.push('<li class="lim"><strong>Keep modest for ' + esc(x.cond) + ':</strong> ' + nm(x.foods) + ' (' + esc(x.t.join('; ')) + ')' + sup.apply(null, x.r.map(function (k) { return ref(k); })) + '</li>'); });
    if (cf.pathya.length) out.push('<li><strong>Pathya for ' + esc(cf.keys.join(' and ')) + ':</strong> ' + nm(cf.pathya) + sk('pav') + '</li>');
    if (cf.apathya.length) out.push('<li class="lim"><strong>Listed as apathya for ' + esc(cf.keys.join(' and ')) + ' (small amount only):</strong> ' + nm(cf.apathya) + sk('pav') + '</li>');
    return out.length ? '<ul class="rcond">' + out.join('') + '</ul>' : '';
  }
  function recipeCard(it, used) {
    var d = it.d, nu = it.nu, combo = it.kind === 'combo', sv = d.sv || 1;
    var fit = !used.length ? null : it.suit >= 0.45 ? ['good', 'Good fit'] : it.suit >= 0.15 ? ['', 'Fair fit'] : ['warn', 'Weak dosha fit'];
    var origin = combo ? '<span class="badge">Suggested combination</span>' : '<span class="badge desha">' + esc(originLabel(d)) + '</span>' + (it.tier === 0 && effLenses().desha ? '<span class="badge good">Your state</span>' : '');
    /* a reference is shown only where one exists: the source of a catalogue recipe, the rule behind a nutrition check, or the condition rule behind a condition line */
    var title = combo ? esc(d.n) : (d.u ? '<a href="' + esc(d.u) + '" target="_blank" rel="noopener">' + esc(d.n) + '</a>' : esc(d.n)) + sup(srcRef(d));
    var checks = nu.checks.length ? '<ul class="rcchecks">' + nu.checks.map(checkLine).join('') + '</ul>' : '';
    var matched = it.matched.length ? '<div class="rcm">Contains: ' + it.matched.map(function (m) { return '<span class="badge">' + esc(m) + '</span>'; }).join('') + '</div>' : '';
    var fitline = fit ? '<p class="small"><span class="badge ' + fit[0] + '">' + fit[1] + '</span> for ' + esc(fitText(it, used)) + (S.aud.ayu ? '. Dosha effects of the ingredients are shown below.' : '.') + '</p>' : '';
    var dairy = combo && it.matched.some(function (m) { return /milk/i.test(m); });
    var note = combo ? '<p class="small muted">A simple combination built from the foods, not a catalogue recipe. Quantities are raw weights for one serving. Cook it the way you usually prepare such a dish and add oil and spices within your limits.' + (dairy ? ' Milk is not paired with fruit, fish or meat' + sk('viru') + '.' : '') + '</p>' : '';
    return '<div class="dish rc"><div class="dish-h"><strong>' + title + '</strong><span>' + origin + '</span></div>' +
      '<div class="portion">' + (combo ? 'One serving' : 'One serving (this recipe makes ' + sv + ')') + ': <strong>' + fmt(nu.kcal) + ' kcal</strong>, ' + fmt(nu.protein, 1) + ' g protein, ' + fmt(nu.fibre, 1) + ' g fibre.</div>' + matched + condLines(it) + checks + fitline + note +
      '<details><summary>Ingredients' + (ayuOn() ? ' and dosha effect' : '') + '</summary>' + ingTable(it, true) + '</details></div>';
  }
  function recipeResults() {
    var o = R.o, lenses = effLenses(), conds = RS.useCond ? R.g.conds : [], keys = RS.useCond ? R.g.keys : [], want = RS.groups.length || RS.foods.length;
    var opt = { state: o.state, diet: o.diet, req: R.req, ctx: R.ctx, groups: RS.groups, foods: RS.foods, lenses: lenses, sel: { factors: RS.factors, micro: RS.micro }, conds: conds, keys: keys, lens: S.lens, extraW: G.extraLean(conds) };
    var res = RC.run(opt), combos = want ? RC.combos(opt, 4) : [], n = res.dishes.length;
    var gname = RS.groups.map(function (g) { return RC.GROUPS.filter(function (x) { return x.id === g; })[0].name.toLowerCase(); }).concat(RS.foods.map(function (c) { return RC.short(c).toLowerCase(); }));
    var goals = RS.factors.map(function (f) { return RC.FACTORS.filter(function (x) { return x.id === f; })[0].name.toLowerCase(); }).concat(RS.micro.map(function (m) { return 'rich in ' + RC.MICRO.filter(function (x) { return x.id === m; })[0].name.toLowerCase(); }));
    var h = '<div class="card"><h3>' + (n ? n + ' recipe' + (n === 1 ? '' : 's') + ' found' : 'No recipe matches') + '</h3><p class="small">' +
      (want ? 'With ' + esc(gname.join(', ')) + '. ' : 'No ingredient chosen yet, so these are the best recipes overall for your other choices. ') +
      (res.used.length ? 'Ranked for ' + esc(res.used.join(', ').replace(/, ([^,]*)$/, ' and $1')) + '. ' : 'No Ayurvedic fit is used. ') + (goals.length ? 'Goals: ' + esc(goals.join(', ')) + '. ' : '') +
      (conds.length || (RS.useCond && S.ayuDiseases.length) ? 'Fitted to your conditions (see above). ' : '') + '</p>' +
      (S.aud.ayu && res.used.length ? '<p class="small muted">Dosha lean used, from ' + esc(res.used.join(', ').replace(/, ([^,]*)$/, ' and $1')) + ': Vata ' + fmt(res.W.V * 100) + '%, Pitta ' + fmt(res.W.P * 100) + '%, Kapha ' + fmt(res.W.K * 100) + '%. These weights are rules of this app' + sk('ritu', 'akal') + '.</p>' : '') + '</div>';
    if (combos.length) h += '<h2 class="dayh">Simple combinations</h2>' + combos.map(function (c) { return recipeCard(c, res.used); }).join('');
    if (n) {
      h += '<h2 class="dayh">Recipes from the catalogue</h2>' + res.dishes.slice(0, RS.more).map(function (c) { return recipeCard(c, res.used); }).join('');
      if (n > RS.more) h += '<div class="noprint" style="text-align:center;margin:12px 0"><button type="button" class="btn ghost" data-rk="more">Show 12 more</button></div>';
    } else if (!combos.length) h += '<div class="card empty-card"><p>Nothing in the catalogue fits all of these choices. Try removing a nutrition goal, a lens or an ingredient. A low-sodium or low-sugar goal is the strictest.</p></div>';
    return h;
  }
  function refreshRecipes() { var el = $('#rc-results'); if (el) { el.innerHTML = recipeResults(); refreshRefs(); } }
  function recipeClick(e) {
    var b = e.target.closest('[data-rk]'); if (!b || b.disabled) return;
    var k = b.dataset.rk, p = k.split(':'), t = p[0], v = p[1];
    function tog(arr, x) { var i = arr.indexOf(x); if (i >= 0) arr.splice(i, 1); else arr.push(x); return i < 0; }
    if (t === 'g') { b.setAttribute('aria-pressed', tog(RS.groups, v)); RS.more = 12; }
    else if (t === 'fac') { b.setAttribute('aria-pressed', tog(RS.factors, v)); RS.more = 12; }
    else if (t === 'm') { b.setAttribute('aria-pressed', tog(RS.micro, v)); RS.more = 12; }
    else if (t === 'l') { RS.lenses[v] = !RS.lenses[v]; b.setAttribute('aria-pressed', RS.lenses[v]); RS.more = 12; }
    else if (t === 'sr') { if (RS.foods.indexOf(v) < 0) RS.foods.push(v); RS.q = ''; $('#rc-q').value = ''; $('#rc-sr').innerHTML = ''; $('#rc-picked').innerHTML = pickedHTML(); RS.more = 12; }
    else if (t === 'f') { tog(RS.foods, v); $('#rc-picked').innerHTML = pickedHTML(); RS.more = 12; }
    else if (k === 'c:use') { RS.useCond = !RS.useCond; RS.more = 12; $('#panel-recipes').querySelector('.cfit').outerHTML = condBanner(); }
    else if (k === 'more') { RS.more += 12; }
    else return;
    refreshRecipes();
  }
  function bindRecipes() {
    var pn = $('#panel-recipes');
    pn.addEventListener('click', recipeClick);
    pn.addEventListener('input', function (e) {
      if (e.target.id !== 'rc-q') return; RS.q = e.target.value;
      $('#rc-sr').innerHTML = RC.searchFoods(RS.q, R.o.diet).map(function (c) { return chip('sr:' + c, esc(RC.short(c)), false, ' title="' + esc(F.f[c].g) + '"'); }).join('') || (RS.q.length > 1 ? '<span class="small muted">No match in the ingredient groups.</span>' : '');
    });
  }

  /* ---------- textbook (Ayurvedic Pathya-Apathya Vignan) ---------- */
  var BK = window.DP_BOOK || { props: [], dis: [], gi: [], disc: [] };
  var BS = { mode: 'foods', q: '', grp: '', more: 25, h: '', manual: false };
  /* view filter (bookfilter.js): what the person's Explain-in-terms-of and Diet settings hold back */
  BK.dis.forEach(function (d, i) { d._i = i; });
  function bctx() { return { lens: S.lens, diet: S.diet }; }
  function bpass(d) { return BF.passage(d, d._i, bctx()); }
  function brec(p, kind) { return BF.record(p, bctx(), kind).hide; }
  var HID = { key: '', v: null };
  function bookHidden() { /* totals of what is not shown for the current settings */
    var k = JSON.stringify(bctx()); if (HID.key === k) return HID.v;
    var v = { pass: 0, part: 0, items: 0, pitems: 0, recs: 0, why: {} };
    function add(w) { Object.keys(w || {}).forEach(function (c) { v.why[c] = (v.why[c] || 0) + w[c]; }); }
    BK.dis.forEach(function (d) { var r = bpass(d); if (!r.show) { v.pass++; v.items += r.n; add(r.why); } else if (r.n) { v.part++; v.pitems += r.n; add(r.why); } });
    [['props', BK.props, 'prop'], ['gi', BK.gi, 'gi'], ['disc', BK.disc, 'disc']].forEach(function (a) { a[1].forEach(function (p) { var r = BF.record(p, bctx(), a[2]); if (r.hide) { v.recs++; r.why.forEach(function (c) { v.why[c] = (v.why[c] || 0) + 1; }); } }); });
    HID = { key: k, v: v }; return v;
  }
  function hiddenWhy() { /* one plain sentence on why material is held back, and how to see it */
    var a = [], h = BF.hiddenFor(bctx());
    if (h.meat) a.push(S.diet === 'egg' ? 'meat, fish and birds (your diet is vegetarian with egg)' : 'meat, fish, birds and egg (your diet is vegetarian)');
    if (h.exc) a.push('animal urine, dung and blood, wine and other alcoholic preparations, and procedures that need a physician (these are shown only when "Explain in terms of" is set to Ayurveda Pathya)');
    return a.join('; and ');
  }
  function hiddenNote() {
    var v = bookHidden(); if (!v.pass && !v.part && !v.recs) return '';
    return '<p class="small muted hidnote">Not shown for your settings: ' + v.pass + ' passage' + (v.pass === 1 ? '' : 's') + ', ' + v.pitems + ' item' + (v.pitems === 1 ? '' : 's') + ' left out of ' + v.part + ' other passage' + (v.part === 1 ? '' : 's') + (v.recs ? ' and ' + v.recs + ' food records or list rows' : '') + ': ' + esc(hiddenWhy()) + '. Change Diet in your details' + (BF.hiddenFor(bctx()).exc ? ' or choose Ayurveda Pathya under "Explain in terms of"' : '') + ' and run again to see them.</p>';
  }
  var BFIELDS = [['rasa', 'Rasa'], ['guna', 'Guna'], ['vir', 'Veerya'], ['vip', 'Vipaka'], ['pra', 'Prabhava'], ['karma', 'Karma (actions)'], ['dosha', 'Effect on the doshas'], ['use', 'Useful in'], ['con', 'Contraindicated in'], ['rem', 'Remarks']];
  var GIKEY = [['Malabsorption', 'Grahani'], ['Hemorrhoids', 'Arsha'], ['Ascites', 'Udara'], ['Diarrhea', 'Atisara'], ['Low Digestive', 'Agnimandya'], ['Helminth', 'Krimi'], ['Anorexia', 'Arochaka'], ['Vomiting', 'Chhardi'], ['Phantom', 'Gulma'], ['Upward', 'Udavarta'], ['Acid Peptic', 'Amlapitta'], ['Colic', 'Shoola']];
  function giKey(d) { for (var i = 0; i < GIKEY.length; i++) if (d.indexOf(GIKEY[i][0]) === 0) return GIKEY[i][1]; return ''; }
  function nl(t) { return esc(t).replace(/\n/g, '<br>'); }
  function cut(t, n) { t = String(t || ''); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + ' ...' : t; }
  function bref(r, p) { return (r || p) ? '<p class="small muted bref">Reference as printed in the book: ' + (r ? esc(r) : 'not recorded') + (p ? '. PDF page ' + esc(p) + '.' : '.') + '</p>' : ''; }
  function propRec(p, disc) {
    var hh = BF.hiddenFor(bctx()), rows = BFIELDS.map(function (f) { var v = p[f[0]]; if (v && (f[0] === 'karma' || f[0] === 'use' || f[0] === 'con' || f[0] === 'rem' || f[0] === 'dosha')) v = BF.redact(v, hh).t; return [f, v]; }).filter(function (x) { return x[1]; }).map(function (x) { return '<tr><th scope="row">' + x[0][1] + '</th><td>' + nl(x[1]) + '</td></tr>'; }).join('');
    return '<details class="brec"><summary><strong>' + esc(p.n) + '</strong> <span class="badge desha">' + esc(disc ? 'Comparison' : p.g) + '</span>' + (p.pra && !disc ? ' <span class="badge">Prabhava noted</span>' : '') + '</summary><div class="rwhat"><table class="bt"><tbody>' + rows + '</tbody></table>' + bref(p.ref, p.pdf) + '</div></details>';
  }
  function bookHeads() { var seen = {}, out = []; BK.dis.forEach(function (d) { var k = d.h; if (!seen[k]) { seen[k] = 1; out.push(k); } }); return out; }
  function passItem(d) {
    var r = bpass(d); if (!r.show) return '';
    var tag = d.f === 'p' ? '<span class="badge good">Recommended</span>' : d.f === 'a' ? '<span class="badge warn">To avoid</span>' : '<span class="badge">Note</span>';
    return '<li>' + tag + ' <strong>' + esc(d.s || 'Passage') + '</strong>' + (r.foods && r.foods.length ? ' <span class="small muted">(' + esc(r.foods.slice(0, 6).join(', ')) + ')</span>' : '') + '<p>' + esc(r.t) + '</p>' + (r.n ? '<p class="small muted">' + r.n + ' item' + (r.n === 1 ? '' : 's') + ' of this passage not shown for your settings.</p>' : '') + bref(d.r, d.p) + '</li>';
  }
  function giBlock(key) {
    var rows = BK.gi.filter(function (g) { return giKey(g.d) === key && !brec(g, 'gi'); }); if (!rows.length) return '';
    function side(f) { var by = {}; rows.filter(function (g) { return g.f === f; }).forEach(function (g) { var nm = g.n.replace(/\[[^\]]*\]/g, '').trim(), gr = g.g.replace(/\s*\(.*$/, ''); by[gr] = by[gr] || {}; by[gr][nm] = g.p; }); return Object.keys(by).map(function (gr) { return '<li><strong>' + esc(gr) + ':</strong> ' + esc(Object.keys(by[gr]).join(', ')) + '</li>'; }).join(''); }
    var pg = rows[0].p;
    return '<h4>Food lists for ' + esc(key) + ' (summary chapter of the book, PDF page ' + esc(pg) + ' onwards)</h4><div class="grid2"><div><h5>Wholesome (pathya)</h5><ul class="bl">' + side('p') + '</ul></div><div><h5>Unwholesome (apathya)</h5><ul class="bl">' + side('a') + '</ul></div></div>';
  }
  function bookResults() {
    if (BS.mode === 'foods') {
      var q = BS.q.trim().toLowerCase(), all = BK.props.filter(function (p) { return !brec(p, 'prop'); }).map(function (p) { return { p: p, d: false }; }).concat(BK.disc.filter(function (p) { return !brec(p, 'disc'); }).map(function (p) { return { p: p, d: true }; }));
      var hit = all.filter(function (x) { return (!BS.grp || (BS.grp === '__c' ? x.d : (!x.d && x.p.g === BS.grp))) && (!q || (x.p.n + ' ' + (x.p.use || '')).toLowerCase().indexOf(q) >= 0); });
      return '<p class="small">' + hit.length + ' entr' + (hit.length === 1 ? 'y' : 'ies') + '. A blank field means the book did not state it, not that the property is absent.</p>' + hit.slice(0, BS.more).map(function (x) { return propRec(x.p, x.d); }).join('') + (hit.length > BS.more ? '<div style="text-align:center;margin:12px 0"><button type="button" class="btn ghost" data-bk="more">Show 25 more</button></div>' : '');
    }
    var h = BS.h; if (!h) return '<p class="small muted">Choose a condition above.</p>';
    var items = BK.dis.filter(function (d) { return d.h === h && bpass(d).show; }), keys = [], nh = BK.dis.filter(function (d) { return d.h === h; }).length - items.length; items.forEach(function (d) { (d.k || []).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); }); });
    var by = {}; items.forEach(function (d) { by[d.s] = by[d.s] || []; by[d.s].push(d); });
    var out = '<p class="small">' + items.length + ' passages shown in this chapter of the book' + (nh ? ' (' + nh + ' not shown for your settings)' : '') + '.' + (keys.length ? ' Foods that matched an app food by name were added to the ' + esc(keys.join(' and ')) + ' pathya and apathya lists; the rest are kept here as text.' : '') + '</p><ul class="bl pass">' + items.map(passItem).join('') + '</ul>';
    keys.forEach(function (k) { out += giBlock(k); });
    return out;
  }
  function bookPanel() {
    var grps = BK.props.reduce(function (a, p) { if (a.indexOf(p.g) < 0) a.push(p.g); return a; }, []);
    var heads = bookHeads(); if (!BS.manual) { var m = BK.dis.filter(function (d) { return d.k && S.ayuDiseases.some(function (k) { return d.k.indexOf(k) >= 0; }); })[0]; BS.h = m ? m.h : ''; }
    var mode = chip('b:foods', 'Foods', BS.mode === 'foods') + chip('b:cond', 'Conditions', BS.mode === 'cond');
    var ctl = BS.mode === 'foods'
      ? '<div class="rc-search"><input id="bk-q" type="search" placeholder="Search a food, for example shringataka, ghrita, masha" autocomplete="off" value="' + esc(BS.q) + '" aria-label="Search the textbook"></div><div class="chips" id="bk-g">' + chip('g:', 'All', !BS.grp) + grps.map(function (g) { return chip('g:' + g, esc(g.replace(/-varga$/, '')), BS.grp === g); }).join('') + chip('g:__c', 'Comparisons of 30 foods', BS.grp === '__c') + '</div>'
      : '<label class="small" for="bk-h">Condition chapter</label><select id="bk-h" class="bk-sel"><option value="">Choose a condition</option>' + heads.map(function (h) { return '<option value="' + esc(h) + '"' + (h === BS.h ? ' selected' : '') + '>' + esc(h) + '</option>'; }).join('') + '</select>';
    return '<div class="card"><h2>Textbook library' + sk('book') + '</h2><p class="lede">The Ayurvedic Pathya-Apathya Vignan, as supplied in your workbook: ' + BK.props.length + ' food records with properties and classical references, ' + BK.dis.length + ' disease-wise passages across 37 chapters, ' + BK.gi.length + ' food-list rows for digestive diseases and 30 comparisons. Wording is the book\'s English translation; authorities appear in square brackets as printed.</p>' +
      '<div class="chips" id="bk-mode">' + mode + '</div>' + ctl + hiddenNote() + '</div><div class="card" id="bk-res">' + bookResults() + '</div>';
  }
  function bookForYou() {
    if (!BK.dis.length || S.lens === 'nut' || !R.g.keys.length) return '';
    var its = BK.dis.filter(function (d) { return d.k && d.k.some(function (k) { return R.g.keys.indexOf(k) >= 0; }) && bpass(d).show; }); if (!its.length) return '';
    var rec = its.filter(function (d) { return d.f === 'p'; }).slice(0, 8), av = its.filter(function (d) { return d.f === 'a'; }).slice(0, 6);
    function li(d) { return '<li><strong>' + esc(d.s || 'Passage') + '.</strong> ' + esc(cut(bpass(d).t, 380)) + bref(d.r, d.p) + '</li>'; }
    return '<div class="card"><h2>From the textbook for ' + esc(R.g.keys.join(' and ')) + sk('book') + '</h2><details open><summary>Passages of the book for your condition</summary>' +
      (rec.length ? '<h4>Recommended</h4><ul class="bl pass">' + rec.map(li).join('') + '</ul>' : '') + (av.length ? '<h4>To avoid</h4><ul class="bl pass">' + av.map(li).join('') + '</ul>' : '') +
      '<p class="small muted">Shown: ' + (rec.length + av.length) + ' of ' + its.length + ' passages for this condition. The full chapter is in the Textbook tab. Passages may apply to one type or stage of the condition, so read each as written.</p></details></div>';
  }
  function bindBook() {
    var pn = $('#panel-book');
    function res() { var r = $('#bk-res'); if (r) { r.innerHTML = bookResults(); refreshRefs(); } }
    pn.addEventListener('click', function (e) {
      var b = e.target.closest('[data-rk],[data-bk]'); if (!b) return; var k = b.dataset.rk || b.dataset.bk;
      if (k === 'more') { BS.more += 25; res(); return; }
      var p = k.split(':'), t = p[0], v = p.slice(1).join(':');
      if (t === 'b') { BS.mode = v; BS.more = 25; var q = BS.q, hh = BS.h; pn.innerHTML = bookPanel(); refreshRefs(); }
      else if (t === 'g') { BS.grp = v; BS.more = 25; $$('#bk-g .chip').forEach(function (c) { c.setAttribute('aria-pressed', c.dataset.rk === 'g:' + v); }); res(); }
    });
    pn.addEventListener('input', function (e) { if (e.target.id === 'bk-q') { BS.q = e.target.value; BS.more = 25; res(); } });
    pn.addEventListener('change', function (e) { if (e.target.id === 'bk-h') { BS.h = e.target.value; BS.manual = true; res(); } });
  }

  /* ---------- plain-word explainers (glossary) ----------
     The first use of each technical term on a tab is underlined; a tap opens a short plain explanation with its reference.
     Works on any rendered panel through a MutationObserver, so every re-render path is covered. Shown when "Public (plain words)" is ticked. */
  var GL = (window.DP_GLOSS || []).map(function (g) { g.rx = new RegExp(g.re, g.cs ? '' : 'i'); return g; }), GLN = 0, GLT = null, GLPEND = [];
  var GLSKIP = { A: 1, BUTTON: 1, SUMMARY: 1, H1: 1, H2: 1, H3: 1, H4: 1, SELECT: 1, OPTION: 1, INPUT: 1, TEXTAREA: 1, LABEL: 1, SCRIPT: 1, STYLE: 1, TH: 1, CODE: 1 };
  var GLCLS = ['gl', 'gl-note', 'rfs', 'badge', 'chip', 'noprint', 'rn', 'pass', 'brec'];
  function glOn() { return !!S.aud.pub; }
  function applyGl() { document.body.dataset.gl = glOn() ? 'on' : 'off'; $$('.gl').forEach(function (b) { b.tabIndex = glOn() ? 0 : -1; }); if (!glOn()) $$('.gl-note').forEach(function (n) { n.hidden = true; }); $$('.gl').forEach(function (b) { if (!glOn()) b.setAttribute('aria-expanded', 'false'); }); }
  function glNoteHTML(g, id) { return '<span class="gl-note" id="' + id + '" hidden><strong>' + esc(g.label) + ', in plain words.</strong> ' + esc(g.say) + ' ' + sk.apply(null, g.refs) + (g.kind === 'ayu' ? ' <span class="small muted">Classical idea.</span>' : '') + '</span>'; }
  function glWrap(n, m, g) {
    var t = n.nodeValue, a = m.index, b = a + m[0].length, par = n.parentNode, id = 'gn' + (++GLN);
    var before = document.createTextNode(t.slice(0, a)), after = document.createTextNode(t.slice(b));
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'gl'; btn.dataset.gl = g.k; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', id); btn.textContent = m[0]; if (!glOn()) btn.tabIndex = -1;
    par.insertBefore(before, n); par.insertBefore(btn, n); par.insertBefore(after, n); par.removeChild(n);
    var blk = btn.closest('p,li,td,dd,dt,figcaption,div') || par, h = document.createElement('div'); h.innerHTML = glNoteHTML(g, id); blk.appendChild(h.firstChild);
    return after;
  }
  function explain(panel) {
    if (!panel || !GL.length) return;
    var done = {}; $$('.gl', panel).forEach(function (b) { done[b.dataset.gl] = 1; });
    var pend = GL.filter(function (g) { return !done[g.k]; }); if (!pend.length) return;
    var w = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      if (!n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      for (var e = n.parentElement; e && e !== panel; e = e.parentElement) {
        if (GLSKIP[e.tagName]) return NodeFilter.FILTER_REJECT;
        for (var c = 0; c < GLCLS.length; c++) if (e.classList.contains(GLCLS[c])) return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT; } });
    var nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    for (var i = 0; i < nodes.length && pend.length; i++) {
      var n = nodes[i];
      for (var j = 0; j < pend.length; j++) {
        var m = pend[j].rx.exec(n.nodeValue); if (!m) continue;
        var after = glWrap(n, m, pend[j]); pend.splice(j, 1); nodes.splice(i + 1, 0, after); break;
      }
    }
  }
  var GLOBS = null;
  function glRun() {
    GLT = null; var ps = GLPEND; GLPEND = [];
    ps.forEach(function (p) { if (p.isConnected && p.id !== 'panel-refs' && p.id !== 'panel-book') explain(p); });
    if (GLOBS) GLOBS.takeRecords(); refreshRefs();
  }
  function glWatch() {
    if (!window.MutationObserver) return;
    GLOBS = new MutationObserver(function (recs) {
      recs.forEach(function (r) { var p = r.target.nodeType === 1 ? r.target.closest('.panel') : (r.target.parentElement && r.target.parentElement.closest('.panel')); if (p && GLPEND.indexOf(p) < 0) GLPEND.push(p); });
      if (GLPEND.length && !GLT) GLT = setTimeout(glRun, 40);
    });
    GLOBS.observe($('#main'), { childList: true, subtree: true });
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.gl'); if (!b || !glOn()) return;
      var n = document.getElementById(b.getAttribute('aria-controls')); if (!n) return;
      var open = n.hidden; n.hidden = !open; b.setAttribute('aria-expanded', String(open));
    });
  }
  function glossCard() {
    if (!GL.length) return '';
    function group(kind) { return '<dl class="gl-list">' + GL.filter(function (g) { return g.kind === kind; }).map(function (g) { return '<dt>' + esc(g.label) + '</dt><dd>' + esc(g.say) + ' ' + sk.apply(null, g.refs) + '</dd>'; }).join('') + '</dl>'; }
    return '<div class="card"><h3>Words explained</h3><p class="small">The terms that are underlined in the other tabs, in plain words. Tick "Public (plain words)" in your details to see them underlined. Each explanation carries its reference; classical ideas are summaries, and verse text is not held in the app.</p><h4>Nutrition and health</h4>' + group('body') + '<h4>Ayurveda</h4>' + group('ayu') + '</div>';
  }
  function glPrint(on) {
    var old = $('#print-gl'); if (old) old.remove(); if (!on || !glOn() || !R) return;
    var seen = {}; ['#panel-week', '#panel-eat', '#panel-menu'].forEach(function (id) { $$(id + ' .gl').forEach(function (b) { seen[b.dataset.gl] = 1; }); });
    var list = GL.filter(function (g) { return seen[g.k]; }); if (!list.length) return;
    var sec = document.createElement('section'); sec.id = 'print-gl'; sec.className = 'card';
    sec.innerHTML = '<h2>Words explained</h2><dl class="gl-list">' + list.map(function (g) { return '<dt>' + esc(g.label) + '</dt><dd>' + esc(g.say) + ' ' + sk.apply(null, g.refs) + '</dd>'; }).join('') + '</dl>';
    $('#main').insertBefore(sec, $('#panel-refs'));
  }
  window.addEventListener('beforeprint', function () { glPrint(true); refreshRefs(); });
  window.addEventListener('afterprint', function () { glPrint(false); });

  /* ---------- start ---------- */
  $('#side').innerHTML = sideHTML(); bindSide(); bindRecipes(); bindBook(); applyGl(); glWatch();
  $('#panel-refs').innerHTML = refsPanel(false); refReset();
  dgMount(); refreshRefs();
  showTab('profile');
})();
