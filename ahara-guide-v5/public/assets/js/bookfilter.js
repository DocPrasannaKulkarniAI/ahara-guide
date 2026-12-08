/* Ahara Guide v2.2: view filter for the textbook layer.
 *
 * Three kinds of material are held back depending on the person's settings:
 *   exc  animal urine, dung, blood or excreta used as food or remedy       -> shown only when "Explain in terms of" is Ayurveda
 *   alc  wine and other alcoholic preparations (madya, sura, asava, arishta) -> shown only when the lens is Ayurveda
 *   proc procedures that need a physician (emesis, purgation, enema, nasya,
 *        bloodletting, medicated smoking, sudation)                        -> shown only when the lens is Ayurveda
 *   meat meat, fish and birds                                              -> hidden for vegetarian and vegetarian-with-egg diets
 *   egg  eggs                                                              -> hidden for vegetarian diets
 *
 * The filter works on items, not only on whole passages. A sentence that lists several foods loses only the
 * flagged items; a sentence that is about a flagged item is dropped; a passage with nothing left is not shown.
 * Every removal is counted so that the app can say what it left out and why.
 *
 * Plain script, no dependencies. Works in the browser (window.BF) and in Node for testing (global.BF).
 */
(function (root) {
  'use strict';

  var RX = {
    exc: new RegExp(
      '(cow|goat|camel|sheep|horse|donkey|elephant|buffalo|animal|bull|ox|mare|ewe|she-goat|cattle)[\\u2019\']?s?\\b[^.;]{0,40}\\b(urine|dung|feces|faeces|blood|excreta|excrement)\\b' +
      '|\\b(urine|dung|feces|faeces|blood|excreta)\\s+(of|from)\\s+(the\\s+)?(cow|goat|camel|sheep|horse|donkey|elephant|buffalo|animal|bull|ox|mare|ewe|cattle)' +
      '|\\b(gomutra|gomootra|gomaya|go-mutra|cow-urine|dung pellets?|meganiyon|bheenganiyon|aja-mala|passed in (the|their) (feces|faeces)|gathered from the (feces|faeces)|from the (feces|faeces) of|bathe with their urine|live[sd]? (only )?with the goats)\\b' +
      '|goat[\\u2019\']?s? (dung|urine|blood)|sheep[\\u2019\']?s? blood', 'i'),
    alc: /\b(wine|wines|liquor|liquors|alcohol|alcoholic|madya|madira|sura|asava|asavas|arishta|arishtas|maireya|sidhu|toddy|arrack|beer|brandy|whisky|whiskey|tushodaka|sauviraka|madhvasava|fermented liquor)\b/i,
    proc: /\b(vamana|emesis|emetics?|vomiting therapy|virechana|virechan|purgation|purgative therapy|basti|vasti|enema|enemas|anuvasana|asthapana|niruha|nirooh|nasya|errhine|nasal (instillation|administration|drops|insufflation)|raktamokshana|raktamokshan|bloodletting|blood-letting|siravedha|venesection|dhoomapana|dhumrapana|dhooma|medicated smoking|smoking therapy|svedana|svedan|swedana|sudation)\b/i,
    meat: /\b(meat|meats|mutton|pork|beef|venison|flesh|mamsa|mansa|mamsarasa|mamsa-rasa|mams-ras|mamsaras|meat-soup|meat soup|carnivorous|fish|fishes|matsya|rohita|rohu|hilsa|shrimp|shrimps|prawn|prawns|crab|crabs|turtle|tortoise|bird|birds|fowl|fowls|chicken|hen|quail|quails|partridge|peacock|pigeon|swan|goose|duck|deer|antelope|blackbuck|rabbit|boar|snake|lava-pakshi|lava-pakshin|pakshi|pakshin|tittira|kapinjala|kukkuta|mayura|harina|ena|shashaka|vishkira|pratuda|prasaha|bhumishaya|guhashaya|parnamriga|kulechara|plava|koshthastha|jangala[- ]mamsa|anupa[- ]mamsa|dried fish|animal fat|animal fats|lard|tallow|marrow|gallinaceous|wild animals|aquatic animals|marshy animals|burrowing animals)\b/i,
    egg: /\b(egg|eggs|anda|omelette|omlet)\b/i
  };
  /* wording that looks like meat but is not */
  var NOT_MEAT = [
    /\b(muscle|mamsa)[- ]?(dhatu|tissue)s?\b/gi, /\bdhatus?\b[^.;,]{0,40}\bmamsa\b/gi, /\bmamsa\s+(dhatu|dhatus)\b/gi,
    /\bmamsa-?(vriddhi|kshaya|dhatvagni)\b/gi, /\bfish[- ]oil\b/gi, /\begg[- ]?plants?\b/gi, /\bflesh of (the )?(fruit|coconut)\b/gi, /\bfleshy\b/gi,
    /\bhen[- ]?bane\b/gi, /\bwild (rice|barley)\b/gi, /\bbird[- ]?cherry\b/gi, /\bswan[- ]?flower\b/gi, /\bdeer[- ]?(grass|tongue)\b/gi
  ];

  /* a flagged piece that carries a verb is a clause, not a list item: the whole sentence goes */
  var VERB = /\b(should|must|shall|is|are|was|were|be|being|given|eaten|used|use|beneficial|prescribed|administer(ed)?|consume[ds]?|drink|drunk|take|taken|serve[ds]?|cooked|prepared?|apply|applied|advised|recommended|suitable|wholesome|avoid(ed)?|prohibited|forbidden|pacif(y|ies|ied)|destroy(s|ed)?|relieve[sd]?|cure[sd]?|by this|which|that)\b/i;

  var DAIRY = '(milk|ghee|ghrita|curd|curds|butter|buttermilk|dahi|takra|dugdha|cheese|whey|dairy)', BEAST = '(cow|cows|goat|goats|sheep|buffalo|buffaloes|camel|camels|mare|mares|ewe|ewes|she-goat|elephant|elephants|horse|horses)';
  var DAIRY_OF = [new RegExp('\\b' + DAIRY + '\\s+(of|from)\\s+(the\\s+)?' + BEAST + '(\\s*(,|and|or)\\s*(the\\s+)?' + BEAST + ')*', 'gi'), new RegExp('\\b' + BEAST + '[\\u2019\']?s?\\s+' + DAIRY + '\\b', 'gi')];
  var BEAST_MEAT = /\b(goat|goats|sheep|lamb|lambs|ram)\b/i;
  function scrub(t) { NOT_MEAT.forEach(function (r) { t = t.replace(r, ' '); }); DAIRY_OF.forEach(function (r) { t = t.replace(r, ' '); }); return t; }

  /* which categories does this piece of text touch? */
  function cats(text) {
    var t = String(text || ''), s = scrub(t);
    return { exc: RX.exc.test(t), alc: RX.alc.test(t), proc: RX.proc.test(t), meat: RX.meat.test(s) || (BEAST_MEAT.test(s) && !RX.exc.test(t)), egg: RX.egg.test(s) };
  }

  /* settings -> categories that are held back */
  function hiddenFor(ctx) {
    ctx = ctx || {}; var ayu = ctx.lens === 'ayu', diet = ctx.diet || 'veg';
    return { exc: !ayu, alc: !ayu, proc: !ayu, meat: diet !== 'nonveg', egg: diet === 'veg' };
  }
  function ctxKey(ctx) { var h = hiddenFor(ctx); return (h.exc ? 'a' : 'A') + (h.meat ? 'm' : 'M') + (h.egg ? 'e' : 'E'); }
  function isHidden(c, h) { return (c.exc && h.exc) || (c.alc && h.alc) || (c.proc && h.proc) || (c.meat && h.meat) || (c.egg && h.egg); }
  function why(c, h) {
    var w = []; if (c.exc && h.exc) w.push('exc'); if (c.alc && h.alc) w.push('alc'); if (c.proc && h.proc) w.push('proc'); if (c.meat && h.meat) w.push('meat'); if (c.egg && h.egg) w.push('egg'); return w;
  }
  function whyObj(c, h) { var o = {}; why(c, h).forEach(function (k) { o[k] = 1; }); return o; }

  /* ---- splitting ---- */
  function sentences(t) { return t.replace(/([.!?])\s+(?=[A-Z\[(])/g, '$1\u0001').split('\u0001'); }
  function topLevelSegs(s) { /* split on , and ; outside brackets, keeping the delimiter with the segment */
    var out = [], cur = '', d = 0, i, ch;
    for (i = 0; i < s.length; i++) {
      ch = s.charAt(i); if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d = Math.max(0, d - 1);
      cur += ch; if (d === 0 && (ch === ',' || ch === ';')) { out.push(cur); cur = ''; }
    }
    if (cur) out.push(cur); return out;
  }

  /* Remove the held-back items from a block of text. Returns { t, n, why:{cat:count} }. */
  function redact(text, h) {
    var out = [], n = 0, wy = {};
    function note(c) { why(c, h).forEach(function (k) { wy[k] = (wy[k] || 0) + 1; }); }
    var prevDropped = false, DEP = /^\s*(By this|By doing so|By these|By its|Thus|Hence|This|These|It is thus)\b/;
    sentences(String(text || '')).forEach(function (sen) {
      var c = cats(sen);
      if (!isHidden(c, h)) {
        if (prevDropped && DEP.test(sen)) { n++; prevDropped = true; return; } /* a consequence of something that is not shown */
        prevDropped = false; out.push(sen); return;
      }
      prevDropped = false;
      var segs = topLevelSegs(sen);
      if (segs.length >= 3) {
        var cs = segs.map(cats), last = segs.length - 1;
        if (!isHidden(cs[last], h)) {
          var keep = [], dropped = 0;
          var clause = false;
          segs.forEach(function (sg, i) {
            if (i < last && isHidden(cs[i], h)) { if (VERB.test(sg)) clause = true; dropped++; note(cs[i]); } else keep.push(sg);
          });
          if (!clause && keep.length >= 2 && dropped < segs.length - 1) {
            n += dropped; prevDropped = false; out.push(keep.join('').replace(/,\s*(and|or)\s*,/g, ', $1').replace(/^\s*(and|or)\s+/i, '').replace(/\s{2,}/g, ' '));
            return;
          }
        }
      }
      n++; note(c); prevDropped = true; /* the whole sentence goes */
    });
    var t = out.join(' ').replace(/\s{2,}/g, ' ').replace(/\s+([.,;:])/g, '$1').replace(/^[\s,;:.]+/, '').trim();
    if (t) t = t.charAt(0).toUpperCase() + t.slice(1);
    return { t: t, n: n, why: wy };
  }

  /* ---- passages (the 783 disease-wise passages) ---- */
  var cache = {};
  function passage(d, idx, ctx) {
    var key = idx + '|' + ctxKey(ctx); if (cache[key]) return cache[key];
    var h = hiddenFor(ctx), res, full = d.t || '', head = '', body = full, m = /^\s*(\[[^\]]*\])\s*/.exec(full);
    if (m) { head = m[1]; body = full.slice(m[0].length); }
    var sc = cats(d.s || ''); /* the printed section heading */
    if (isHidden(sc, h)) { res = { show: false, t: '', n: 1, why: whyObj(sc, h), whole: true }; }
    else {
      var hc = head ? cats(head) : null;
      if (hc && isHidden(hc, h)) res = { show: false, t: '', n: 1, why: whyObj(hc, h), whole: true };
      else {
        var r = redact(body, h), left = r.t.replace(/\[[^\]]*\]/g, '').trim();
        res = { show: left.length >= 30, t: (head ? head + ' ' : '') + r.t, n: r.n, why: r.why, whole: left.length < 30 && r.n > 0 };
        if (r.n === 0) { res.show = true; res.t = full; res.whole = false; }
      }
    }
    if (res.show && Array.isArray(d.foods)) res.foods = d.foods.filter(function (f) { return !isHidden(cats(f), h); });
    cache[key] = res; return res;
  }

  /* ---- food-property records (varga groups), food-list rows and comparisons ---- */
  function groupCats(g) { g = String(g || ''); return { exc: false, alc: /^madya-varga/i.test(g), proc: false, meat: /^mamsa-varga/i.test(g), egg: false }; }
  function record(p, ctx, kind) { /* kind: 'prop' | 'gi' | 'disc' */
    var h = hiddenFor(ctx), c = groupCats(p.g), nm = cats((p.n || '').replace(/\[[^\]]*\]/g, ''));
    if (kind === 'disc') c = cats(p.n || '');
    else { c = { exc: c.exc || nm.exc, alc: c.alc || nm.alc, proc: false, meat: c.meat || nm.meat, egg: nm.egg || /^anda\b/i.test(p.n || '') }; }
    if (c.meat && /\banda\b|\begg/i.test(p.n || '') && !/\b(meat|flesh)\b/i.test(p.n || '')) c.meat = false;
    return { hide: isHidden(c, h), why: why(c, h) };
  }

  var LABEL = { exc: 'animal urine, dung or blood', alc: 'wine and other alcoholic preparations', proc: 'procedures that need a physician', meat: 'meat, fish and birds', egg: 'egg' };
  function summary(counts) { /* counts: { cat: n } -> plain sentence */
    var order = ['meat', 'egg', 'exc', 'alc', 'proc'], parts = [];
    order.forEach(function (k) { if (counts[k]) parts.push(LABEL[k] + ' (' + counts[k] + ')'); }); return parts.join(', ');
  }

  root.BF = { cats: cats, hiddenFor: hiddenFor, redact: redact, passage: passage, record: record, summary: summary, LABEL: LABEL, isHidden: isHidden, why: why, RX: RX };
})(typeof window !== 'undefined' ? window : global);
