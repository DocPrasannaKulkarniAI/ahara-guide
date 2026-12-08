/* Food photographs for the Food Guide.
   Source order for each food:
   1. window.DP_IMAGES[code]  - an approved entry (Wikimedia Commons file or a stock photograph), written by tools/image-review.html.
   2. A live lookup on Wikimedia Commons by the food's name and botanical name, kept only if the file carries a free licence and is not a scan of a book, catalogue, manuscript or print (see scanLike).
   Author, licence and the file page are read from Commons itself, so the credit is always the one on the file page.
   Nothing is stored or downloaded by this app; the browser loads each picture from its source when the reader asks to see it. */
(function () {
  'use strict';
  var API = 'https://commons.wikimedia.org/w/api.php';
  var FREE = /^(CC[ -]BY|CC0|Public domain|PD|Attribution|No restrictions)/i;
  var cache = {};

  function strip(h) { var d = document.createElement('div'); d.innerHTML = h || ''; return (d.textContent || '').replace(/\s+/g, ' ').trim(); }

  /* "Rice, raw, milled (Oryza sativa )" -> {base:'rice', rest:'raw milled', bot:'Oryza sativa'} */
  function parse(english, botanical) {
    var s = String(english || '').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
    var parts = s.split(/\s*,\s*/), base = (parts.shift() || '').toLowerCase();
    var rest = parts.join(' ').toLowerCase();
    /* "Milk, whole, Cow" and "Beans, broad" read better as the leading noun only; descriptors only narrow a search */
    return { base: base, rest: rest, bot: String(botanical || '').replace(/\s+/g, ' ').trim() };
  }

  function queries(p) {
    var q = [], neg = ' filetype:bitmap -logo -map -diagram -painting -drawing -illustration';
    if (p.bot) q.push('"' + p.bot + '" ' + p.base + neg);
    q.push(p.base + (p.rest ? ' ' + p.rest.split(' ')[0] : '') + neg);
    q.push(p.base + neg);
    return q.filter(function (x, i) { return q.indexOf(x) === i; });
  }

  function url(params) { return API + '?' + Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&'); }

  function fetchJson(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); }

  function shape(page) {
    var i = (page.imageinfo || [])[0]; if (!i) return null;
    var m = i.extmetadata || {}, v = function (k) { return m[k] ? strip(m[k].value) : ''; };
    return {
      title: page.title, index: page.index || 0, w: i.width || 0, mime: i.mime || '', thumb: i.thumburl || i.url, page: i.descriptionurl || ('https://commons.wikimedia.org/wiki/' + encodeURIComponent(page.title.replace(/ /g, '_'))),
      author: v('Artist'), lic: v('LicenseShortName'), licUrl: v('LicenseUrl'), nonfree: v('NonFree'), restr: v('Restrictions'), desc: v('ImageDescription'),
      cats: v('Categories'), credit: v('Credit'), date: v('DateTimeOriginal')
    };
  }

  /* Scans of books, catalogues, manuscripts and prints are not photographs of food, whatever the licence. A file is turned away when any one of these signs shows:
     the title looks like a page, plate, frame or catalogue (a Flickr number in brackets, "roll113D frame28", "Farm and garden annual");
     the Commons categories or credit name an archive, codex, illustration or book collection; the description carries the Internet Archive book template;
     the dating is before 1950; or the author is unknown and the file is not marked as the uploader's own work. scanLike() returns the reason, or '' if none applies. */
  var SCAN_TITLE = /\(\d{8,}\)|\b(?:roll|frame|folio|fol|plate|pl|tab|tafel|fig|page|pp?|vol)\.?\s*\d|\b(?:codex|codices|manuscript|bodl|selden|catalogue|catalog|almanac|annual|gazette|magazine|journal|bulletin|proceedings|herbal|florilegium|hortus|guide|nursery|woodcut|lithograph|chromolithograph|engraving|etching|scan|scanned|advertisement|trade card|postcard)\b/i;
  var SCAN_CAT = /internet archive|flickr commons|biodiversity heritage|codex|codices|manuscript|bodleian|illustration|engraving|lithograph|woodcut|etching|drawing|painting|prints\b|\bplates?\b|\bbooks?\b|catalog|nursery|periodical|journal|magazine|almanac|herbal|botanical art|scans?\b|stamps|postcards|posters|advertis|trade cards|labels\b|sculpture/i;
  var SCAN_CREDIT = /internet archive|biodiversity heritage|bodleian|library of congress|wellcome|rijksmuseum|metropolitan museum|smithsonian libraries|gallica|biblioth|british library|digital (?:library|collection)|from the book|scan of|scanned/i;
  var SCAN_DESC = /Identifier:|Text Appearing|Note About Images|Publication info|Contributing Library|Digitizing Sponsor|Book digitized|scanned from|from a book|bibliograph/i;
  function scanLike(c) {
    var t = String(c.title || '').replace(/^File:/, '');
    if (SCAN_TITLE.test(t)) return 'title looks like a page, plate or catalogue';
    if (SCAN_CAT.test(c.cats || '')) return 'category names a book, archive, codex or illustration collection';
    if (SCAN_CREDIT.test(c.credit || '')) return 'credit names a library or archive';
    if (SCAN_DESC.test(c.desc || '')) return 'description carries a scanned-book template';
    var y = /\b(1\d{3})\b/.exec(c.date || ''); if (y && +y[1] < 1950) return 'dated before 1950';
    if (/^unknown(?: author)?$/i.test((c.author || '').trim()) && !/own work|flickr/i.test(c.credit || '')) return 'unknown author and not own work';
    return '';
  }

  function acceptable(c) {
    return !!(c && /^image\/(jpeg|png|webp)$/.test(c.mime) && c.w >= 600 && !c.nonfree && !c.restr && FREE.test(c.lic) && !scanLike(c));
  }

  function search(q, limit) {
    return fetchJson(url({
      action: 'query', format: 'json', origin: '*', generator: 'search', gsrnamespace: 6, gsrlimit: limit || 8, gsrsearch: q,
      prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: 640, iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl|NonFree|Restrictions|ImageDescription|Categories|Credit|DateTimeOriginal'
    })).then(function (j) {
      var pages = (j.query && j.query.pages) ? Object.keys(j.query.pages).map(function (k) { return shape(j.query.pages[k]); }).filter(Boolean) : [];
      return pages.sort(function (a, b) { return a.index - b.index; });
    });
  }

  /* Keep a file only when its TITLE names the food (whole word) or the plant genus, and it is not a picture of a pest, disease or specimen.
     The description is not used for this test: a squirrel's description can mention a species called niger. */
  var BAD = /rotten|rotting|diseas|pest|insect|larva|caterpillar|moth|beetle|fungus|blight|rust\b|herbarium|stamp|coin|poster|logo|map\b|painting|drawing|illustration|engraving|sketch|statue|cartoon|squirrel/i;
  var PLAIN = /^(white|brown|red|green|black|yellow|orange|raw|dried|dry|fresh|cooked|uncooked|wild|sweet|hot|indian|organic|whole|ground|baby|small|large|big|mixed|boiled|roasted|fried|sliced|chopped|local|some|the|glass|bowl|plate|heap|pile|bunch|basket|cut|half|ripe|unripe|tender|young|raw)$/i;
  function esc(x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function wordRe(w) {
    var stem = w.replace(/(ies|es|s)$/, ''), plural = (stem.length >= 5 && !/i$/.test(stem)) ? '(?:s|es)?' : '';
    return new RegExp('\\b' + esc(plural ? stem : w) + plural + '\\b', 'i');
  }
  function relevant(list, p) {
    var w = (p.base.split(' ').filter(function (x) { return x.length > 2; })[0]) || p.base; if (!w) return list;
    var re = wordRe(w), genus = p.bot ? p.bot.split(' ')[0] : '', gre = genus.length > 3 ? new RegExp('\\b' + esc(genus) + '\\b', 'i') : null;
    /* A title that opens with another plant's Latin name (for example "Hyoscyamus niger" for a food whose botanical name is Guizotia abyssinica) is a different plant. */
    function otherPlant(t) { var m = /^File:([A-Z][a-z]{3,}) ([a-z]{3,})\b/.exec(t); return !!(m && genus && !PLAIN.test(m[1]) && !re.test(m[1]) && m[1].toLowerCase() !== genus.toLowerCase()); }
    return list.filter(function (c) { return !BAD.test(c.title) && !otherPlant(c.title) && (re.test(c.title) || (gre && gre.test(c.title))); });
  }

  function fromEntry(e) {
    if (e.s === 'commons' || !e.s) {
      return { site: 'Wikimedia Commons', siteUrl: 'https://commons.wikimedia.org', img: 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(e.f.replace(/^File:/, '').replace(/ /g, '_')) + '?width=640',
        page: e.p || ('https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(e.f.replace(/^File:/, '').replace(/ /g, '_'))), author: e.a || '', lic: e.l || '', licUrl: e.lu || '', reviewed: true };
    }
    var sites = { unsplash: ['Unsplash', 'https://unsplash.com'], pexels: ['Pexels', 'https://www.pexels.com'], pixabay: ['Pixabay', 'https://pixabay.com'] };
    var s = sites[e.s] || [e.s, e.p];
    return { site: s[0], siteUrl: s[1], img: e.u, page: e.p, author: e.a || '', lic: e.l || '', licUrl: e.lu || '', reviewed: true };
  }

  /* resolve(code, english, botanical) -> Promise of {img, page, author, lic, licUrl, site, siteUrl, reviewed} or null */
  function resolve(code, english, botanical) {
    if (cache[code]) return cache[code];
    var e = (window.DP_IMAGES || {})[code];
    if (e) return (cache[code] = Promise.resolve(fromEntry(e)));
    var cfg = window.DP_IMAGES_CFG || { auto: true };
    if (!cfg.auto) return (cache[code] = Promise.resolve(null));
    var p = parse(english, botanical), qs = queries(p);
    var p0 = Promise.resolve(null);
    qs.forEach(function (q) {
      p0 = p0.then(function (found) {
        if (found) return found;
        return search(q).then(function (list) { var ok = relevant(list.filter(acceptable), p); return ok.length ? ok[0] : null; });
      });
    });
    return (cache[code] = p0.then(function (c) {
      return c ? { site: 'Wikimedia Commons', siteUrl: 'https://commons.wikimedia.org', img: c.thumb, page: c.page, author: c.author, lic: c.lic, licUrl: c.licUrl, reviewed: false } : null;
    }).catch(function () { delete cache[code]; return { error: true }; }));
  }

  window.DP_FOODIMG = { resolve: resolve, parse: parse, queries: queries, search: search, acceptable: acceptable, scanLike: scanLike, relevant: relevant, shape: shape, FREE: FREE, API: API };
  if (!window.DP_IMAGES) window.DP_IMAGES = {};
})();
