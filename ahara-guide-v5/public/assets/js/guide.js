/* Ahara Guide | guidance layer on top of the planning engine (no UI code, testable in Node).
   Builds: weather advisory (last 15 days and next 7 days against the Ritu), Eat more / Limit / Avoid lists by Ahara varga,
   and the "why" text for each food in Ayurveda and nutrition terms. */
(function (root) {
  'use strict';
  var E = root.DP_ENGINE, F = root.DP_FOODS, DIS = root.DP_DISEASE, AK = root.DP_AKAL, V = root.DP_VARGA, C = root.DP_COND, NI = E.NI;
  var G = {};

  /* ---------- helpers ---------- */
  function nv(f, k) { var v = f.nut[NI[k]]; return v == null ? null : v; }
  function has(re, s) { return re.test(s); }
  G.COND = {}; C.conditions.forEach(function (c) { G.COND[c.id] = c; });

  /* ---------- food predicates (per 100 g, IFCT/INDB/USDA values already in the data) ---------- */
  var GRAINS_W = /ragi|finger millet|jowar|sorghum|bajra|pearl millet|oat|barley|brown rice|whole|foxtail|little millet|kodo|barnyard|proso|amaranth|quinoa|rice, parboiled|buckwheat|maize|corn, whole/i;
  var REFINED = /maida|refined|white bread|bread, white|cornflour|corn flour|semolina|rava|sooji|vermicelli|noodle|biscuit|rusk|pasta|rice flakes|poha|puffed rice|murmura|cake|pastry|bun\b/i;
  var UPF_G = { 'Bakery and Processed Cereal Products': 1, 'Other Processed Foods': 1, 'Sauces and Prepared Mixes': 1, 'Jams and Sweet Spreads': 1 };
  var UPF_N = /chips|namkeen|bhujia|fried|pakora|pakoda|biscuit|cookie|cake|pastry|candy|chocolate|ice cream|instant|packaged|cola|energy drink|soft drink|mayonnaise|ketchup|noodle/i;
  var PRED = {
    fibre: function (f) { var v = nv(f, 'fibre_g'); return v != null && v >= 4 && (nv(f, 'energy_kcal') || 0) < 450; },
    wholeGrain: function (f) { return f.g === 'Cereals and Millets' && has(GRAINS_W, f.n) && !has(REFINED, f.n); },
    refined: function (f) { return (f.g === 'Cereals and Millets' || f.g === 'Bakery and Processed Cereal Products') && has(REFINED, f.n); },
    sugary: function (f) { var s = nv(f, 'free_sugars_g'); return f.g === 'Sugars' || f.g === 'Jams and Sweet Spreads' || (s != null && s >= 10) || (f.g === 'Beverages' && has(/cola|squash|drink|juice|cocktail|chocolate|energy/i, f.n)); },
    hiNa: function (f) { var s = nv(f, 'sodium_mg'); return s != null && s >= 400 && f.g !== 'Condiments and Spices'; },
    potassium: function (f) { var s = nv(f, 'potassium_mg'); return s != null && s >= 300 && (nv(f, 'sodium_mg') || 0) < 200 && (f.g === 'Fruits' || f.g === 'Green Leafy Vegetables' || f.g === 'Other Vegetables' || f.g === 'Pulses (Grain Legumes)' || f.g === 'Roots and Tubers'); },
    upf: function (f) { return !!UPF_G[f.g] || has(UPF_N, f.n); },
    energyDense: function (f) { var k = nv(f, 'energy_kcal'); return k != null && k >= 450 && f.g !== 'Nuts and Oil Seeds' && f.g !== 'Edible Oils and Fats'; },
    satFat: function (f) { return (f.g === 'Edible Oils and Fats' && has(/ghee|butter|coconut|palm|vanaspati|lard|dalda|cream|tallow/i, f.n)) || (f.g === 'Animal Meat' && has(/goat|mutton|lamb|beef|pork|buffalo|sheep|calf/i, f.n)) || has(/cream|khoa|cheese|coconut, (dry|kernel)/i, f.n); },
    alcohol: function (f) { return has(/\bbeer\b|\bwine\b|whisky|whiskey|\brum\b|brandy|toddy|arrack|\bgin\b|vodka|liquor|alcohol/i, f.n); },
    organ: function (f) { return has(/liver|kidney|brain|heart|tripe|sweetbread|spleen|lung|gizzard/i, f.n) && (f.g === 'Animal Meat' || f.g === 'Poultry'); },
    purine: function (f) { return (f.g === 'Animal Meat' && has(/goat|mutton|lamb|beef|pork|buffalo|sheep|calf/i, f.n)) || f.g === 'Marine Shellfish' || f.g === 'Marine Mollusks' || has(/sardine|anchov|mackerel|herring|tuna|prawn|shrimp|crab|mussel/i, f.n); },
    lowfatDairy: function (f) { return f.g === 'Milk and Milk Products' && has(/skim|toned|low.?fat|buttermilk|curd|yoghurt|yogurt|dahi|milk, (cow|buffalo)/i, f.n) && !has(/cream|khoa|cheese|ghee|butter\b/i, f.n); },
    ironRich: function (f) { var v = nv(f, 'iron_mg'); return v != null && v >= 3 && f.g !== 'Condiments and Spices'; },
    vitC: function (f) { var v = nv(f, 'vitamin_c_mg'); return v != null && v >= 30 && f.g !== 'Condiments and Spices'; },
    teaCoffee: function (f) { return f.g === 'Beverages' && has(/\btea\b|coffee/i, f.n); },
    cruciferous: function (f) { return has(/cabbage|cauliflower|broccoli|knol|kohlrabi|turnip|radish|mustard|brussels|kale/i, f.n) && (f.g === 'Other Vegetables' || f.g === 'Green Leafy Vegetables' || f.g === 'Roots and Tubers'); },
    soy: function (f) { return has(/\bsoy|soya|tofu/i, f.n); },
    refluxTrigger: function (f) { return has(/coffee|chocolate|cocoa|cola|carbonated|chilli|chili|pickle|vinegar|tamarind|lemon|lime|orange|tomato|mint/i, f.n) && f.g !== 'Condiments and Spices' || has(/chilli|chili|pickle|vinegar|tamarind/i, f.n); },
    friedFat: function (f) { return has(/fried|deep|pakora|pakoda|bhujia|namkeen|chips/i, f.n) || (f.g === 'Edible Oils and Fats'); },
    highFodmap: function (f) { return has(/onion|garlic|cauliflower|mushroom|apple|mango|pear\b|watermelon|beans?\b|chickpea|bengal gram|rajma|lentil|dal\b|peas|wheat|cashew|pistachio|honey|custard|jackfruit|beetroot|sweet corn/i, f.n) || f.g === 'Pulses (Grain Legumes)' || f.g === 'Mushrooms'; },
    solubleFibre: function (f) { return has(/\boat|barley|psyllium|isabgol|flax|linseed|guava|banana|papaya/i, f.n); },
    unsatFat: function (f) { return (f.g === 'Nuts and Oil Seeds' && !has(/coconut|areca|betel|palm/i, f.n)) || (/Fish/.test(f.g) && has(/sardine|mackerel|herring|salmon|hilsa|anchov|tuna|seer/i, f.n)); },
    bran: function (f) { return has(/\bbran\b|wheat, whole|atta|dalia|broken wheat/i, f.n) && f.g === 'Cereals and Millets'; }
  };
  G.PRED = PRED;

  /* ---------- nutrient density (share of the daily need per 100 kcal, capped at 1 per nutrient) ---------- */
  var NDK = ['fibre_g', 'iron_mg', 'calcium_mg', 'folate_ug', 'vitamin_c_mg', 'vitamin_a_ug', 'magnesium_mg', 'zinc_mg', 'potassium_mg'];
  var NDREF = { fibre_g: 30, iron_mg: 19, calcium_mg: 1000, folate_ug: 300, vitamin_c_mg: 80, vitamin_a_ug: 1000, magnesium_mg: 440, zinc_mg: 17, potassium_mg: 3510 };
  function density(f) {
    var kc = nv(f, 'energy_kcal'); if (kc == null) return null;
    var per100k = 100 / Math.max(kc, 20), s = 0, n = 0;
    NDK.forEach(function (k) { var v = nv(f, k); if (v == null) return; s += Math.min(1, (v * per100k) / (NDREF[k] * 0.5)); n++; });
    return n >= 4 ? s / n : null;
  }
  G.density = density;
  var ROLE = { fibre_g: ['fibre', 'keeps digestion regular and glucose steadier'], iron_mg: ['iron', 'carries oxygen in the blood'], calcium_mg: ['calcium', 'builds bone and supports muscle'],
    folate_ug: ['folate', 'builds red blood cells'], vitamin_c_mg: ['vitamin C', 'helps iron absorption and tissue repair'], vitamin_a_ug: ['vitamin A', 'supports sight and skin'],
    magnesium_mg: ['magnesium', 'supports muscle and nerve function'], zinc_mg: ['zinc', 'supports immunity and healing'], potassium_mg: ['potassium', 'helps keep blood pressure in range'], protein_g: ['protein', 'repairs and builds tissue'] };
  var UNIT = { fibre_g: 'g', iron_mg: 'mg', calcium_mg: 'mg', folate_ug: 'µg', vitamin_c_mg: 'mg', vitamin_a_ug: 'µg', magnesium_mg: 'mg', zinc_mg: 'mg', potassium_mg: 'mg', protein_g: 'g' };
  function nutrientHighlights(f, req) {
    var out = [], rd = req && req.micro ? req.micro : {}, sex = req && req.sexRef;
    ['protein_g'].concat(NDK).forEach(function (k) {
      var v = nv(f, k); if (v == null) return;
      var ref = k === 'protein_g' ? (req ? req.protein_g : 55) : (rd[k] || NDREF[k]);
      if (k === 'fibre_g') ref = 30; if (k === 'potassium_mg') ref = 3510;
      var pct = v / ref * 100; if (pct >= 15) out.push({ k: k, v: v, pct: pct });
    });
    return out.sort(function (a, b) { return b.pct - a.pct; }).slice(0, 3);
  }

  /* ---------- Ritu regimen summaries and weather type ---------- */
  G.RITU = {
    Shishira: { type: ['cold', 'mild'], line: 'Strong digestion in the cold: unctuous, warm, nourishing food suits; Kapha starts to gather, so avoid excess cold and heavy sweets.' },
    Hemanta: { type: ['cold', 'mild'], line: 'Strong digestion in the cold: warm, unctuous, nourishing food suits; keep it freshly cooked.' },
    Vasanta: { type: ['mild', 'hot'], line: 'Accumulated Kapha melts: favour light, dry, bitter, pungent and astringent foods; avoid heavy, sweet, cold and sticky foods.' },
    Grishma: { type: ['hot', 'mild'], line: 'Heat and dryness deplete: favour sweet, cool, liquid and lightly unctuous food; avoid very pungent, salty, sour and fried food.' },
    Varsha: { type: ['rainy', 'mild'], line: 'Agni is weak and Vata is aggravated: favour light, warm, freshly cooked food with boiled water; avoid raw, cold and heavy food.' },
    Sharad: { type: ['hot', 'mild'], line: 'Accumulated Pitta flares in the clear heat after rain: favour bitter, sweet and astringent, light food; avoid sour, salty, pungent and oily food.' }
  };
  G.CAUTION = {
    rainy: { from: 'Varsha', ayu: ['Digestive fire dips and Vata rises in damp, rainy spells: take light, warm, freshly cooked meals and smaller portions.', 'Prefer old grains, moong, soups with ginger and cumin; boil drinking water; avoid raw salads, curd at night and heavy, fried food.'],
      nut: ['Eat freshly cooked, hot food and use safe, boiled or filtered drinking water, as food and water hygiene suffers in wet weather.', 'Wash vegetables and leafy greens well and cook them.'] },
    hot: { from: 'Grishma', ayu: ['A hot spell raises Pitta and drains fluids: take sweet, cool and liquid foods; avoid very spicy, sour, salty and fried foods.', 'Rice, milk, ghee in small amount, ripe sweet fruits, buttermilk in the day and cool (not iced) drinks suit.'],
      nut: ['Drink water through the day, since ICMR-NIN advises plenty of water; add water-rich fruit and vegetables.', 'Keep salty and fried snacks low in hot weather.'] },
    cold: { from: 'Hemanta', ayu: ['A cold spell raises Vata: take warm, unctuous, freshly cooked food; avoid cold drinks and raw foods.', 'Sesame, ghee in moderation, warm soups and cooked vegetables suit.'],
      nut: ['Hot meals and soups help meet fluid needs, which fall in cold weather.', 'Keep regular meals so energy needs are met.'] }
  };
  function wtype(w, rainDays, rainMm) {
    if (!w) return null;
    if (rainDays >= 3 || rainMm >= 30 || w.rh >= 85) return 'rainy';
    var e = E.weatherEffect(w); if (!e) return null;
    var heat = (w.tmax + w.tmin) / 2;
    if (heat >= 30 || (w.tmax >= 34)) return 'hot';
    if (heat <= 19 || (w.tmax <= 24 && w.tmin <= 15)) return 'cold';
    return 'mild';
  }
  var TYPE_WORD = { hot: 'hot', cold: 'cold', rainy: 'rainy and damp', mild: 'mild' };
  /* wx: { past: {tmax,tmin,rain,rdays,rh,days}, fc: {tmax,tmin,rain,rdays,rh,days,daily:[{date,tmax,tmin,rain}]} } */
  G.advisory = function (ritu, wx) {
    var R = G.RITU[ritu]; if (!R || !wx || !wx.fc) return null;
    var pt = wtype(wx.past, wx.past ? wx.past.rdays : 0, wx.past ? wx.past.rain : 0), ft = wtype(wx.fc, wx.fc.rdays, wx.fc.rain);
    var mismatchNow = R.type.indexOf(ft) < 0, mismatchPast = pt && R.type.indexOf(pt) < 0;
    var c = ft && G.CAUTION[ft], out = { ritu: ritu, pastType: pt, fcType: ft, line: R.line, mismatch: false, blend: ritu + ' regimen', cautions: null, headline: '' };
    if (mismatchNow && c) {
      out.mismatch = true; out.caution = c; out.blend = ritu + ' regimen with ' + c.from + ' cautions';
      out.headline = 'This is ' + ritu + ', but the coming week looks ' + TYPE_WORD[ft] + ' (' + Math.round(wx.fc.tmax) + '°C by day, ' + Math.round(wx.fc.rain) + ' mm rain over ' + wx.fc.rdays + ' day' + (wx.fc.rdays === 1 ? '' : 's') + '). Follow the ' + ritu + ' diet and add ' + c.from + ' cautions.';
    } else if (mismatchPast) {
      out.headline = 'The last 15 days were ' + TYPE_WORD[pt] + ', unusual for ' + ritu + ', but the coming week is back in step. Return gently to the ' + ritu + ' diet.';
    } else out.headline = 'The weather suits ' + ritu + '. The ' + ritu + ' diet applies as it stands.';
    return out;
  };
  /* single weather lean for the planner: half last 15 days, half coming week */
  G.weatherForPlan = function (wx) {
    if (!wx || !wx.past) return null;
    var a = E.weatherEffect(wx.past), b = wx.fc ? E.weatherEffect(wx.fc) : null;
    if (!a && !b) return null;
    if (!b) return { eff: a };
    if (!a) return { eff: b };
    var W = {}; ['V', 'P', 'K'].forEach(function (d) { W[d] = 0.5 * a.W[d] + 0.5 * b.W[d]; });
    var s = W.V + W.P + W.K; if (s > 0) ['V', 'P', 'K'].forEach(function (d) { W[d] /= s; });
    var lean = ['V', 'P', 'K'].filter(function (d) { return W[d] >= 0.3; }).map(function (d) { return { V: 'Vata', P: 'Pitta', K: 'Kapha' }[d]; });
    return { eff: { W: W, feel: b.feel, lean: lean, tmean: b.tmean, strength: Math.max(a.strength, b.strength) } };
  };

  /* ---------- conditions to planner inputs ---------- */
  G.activeConds = function (ids) { return (ids || []).map(function (i) { return G.COND[i]; }).filter(Boolean); };
  G.ayuKeys = function (conds) { var k = []; conds.forEach(function (c) { c.ayu.forEach(function (x) { if (k.indexOf(x) < 0) k.push(x); }); }); return k; };
  G.mergedDisease = function (keys) {
    if (!keys.length) return null;
    var f = {};
    keys.forEach(function (k) {
      var d = DIS.d[k]; if (!d) return;
      Object.keys(d.f).forEach(function (code) {
        var l = d.f[code][0]; if (l !== 'p' && l !== 'a') return;
        if (f[code] && f[code][0] === 'a') return;
        if (l === 'a' || !f[code]) f[code] = d.f[code];
      });
    });
    return { f: f, en: keys.join(' + ') };
  };
  G.extraLean = function (conds) {
    var W = { V: 0, P: 0, K: 0 }, n = 0; conds.forEach(function (c) { if (c.lean) { ['V', 'P', 'K'].forEach(function (d) { W[d] += c.lean[d] || 0; }); n++; } });
    return n ? W : null;
  };
  /* rule hits for a food */
  G.hits = function (f, conds) {
    var out = [];
    conds.forEach(function (c) { c.rules.forEach(function (r) { if (PRED[r.p] && PRED[r.p](f)) out.push({ k: r.k, c: c, r: r }); }); });
    return out;
  };
  /* dish filter for the planner (nutrition rules applied to ingredients by weight) */
  G.dishRule = function (conds) {
    if (!conds.length) return null;
    var cache = {};
    return function (d) {
      var avoid = 0, limit = 0, more = 0, tot = 0;
      d.i.forEach(function (x) {
        var f = F.f[x[0]]; if (!f || x[0] === 'K505') return; tot += x[1];
        var key = x[0]; if (!cache[key]) { var h = G.hits(f, conds), s = { a: 0, l: 0, m: 0 }; h.forEach(function (z) { if (z.k === 'avoid') s.a = 1; else if (z.k === 'limit') s.l = 1; else s.m = 1; }); cache[key] = s; }
        var s2 = cache[key]; if (s2.a) avoid += x[1]; if (s2.l) limit += x[1]; if (s2.m) more += x[1];
      });
      if (!tot) return null;
      return { skip: avoid / tot >= 0.03 || limit / tot >= 0.30, bonus: 0.25 * (more / tot) - 0.3 * (limit / tot) };
    };
  };

  /* Foods held back from view: alcohol outside the Ayurveda view; meat, fish and poultry unless the diet is non-vegetarian; egg unless the diet is egg or non-vegetarian.
     Returns '' (shown), 'alcohol', 'meat' or 'egg'. Shared by the guide and the Drug guide tab. */
  var NONVEG_G = { 'Animal Meat': 1, 'Poultry': 1, 'Marine Fish': 1, 'Marine Shellfish': 1, 'Marine Mollusks': 1, 'Fresh Water Fish and Shellfish': 1 };
  G.foodHidden = function (code, lens, diet) {
    var f = F.f[code]; if (!f) return 'unknown';
    if (lens !== 'ayu' && (code === 'K001' || code === 'UNR-MADYA' || /\b(toddy|alcoholic|madya|wine|liquor)\b/i.test(f.n))) return 'alcohol';
    if (NONVEG_G[f.g] && diet !== 'nonveg') return 'meat';
    if (f.g === 'Egg and Egg Products' && diet !== 'nonveg' && diet !== 'egg') return 'egg';
    return '';
  };

  /* ---------- the guide ---------- */
  var DOSHA = { V: 'Vata', P: 'Pitta', K: 'Kapha' };
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function plainList(s) { return s ? String(s).split(/\s*[;,|]\s*/).filter(Boolean) : []; }
  G.guide = function (o) {
    var lens = o.lens || 'both', conds = G.activeConds(o.conditions), keys = G.ayuKeys(conds), dis, ctx = o.ctx;
    (o.extraKeys || []).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); }); dis = G.mergedDisease(keys);
    var req = o.req, extra = G.extraLean(conds), items = [], vlist = V.list;
    var useAyu = lens === 'ayu' || lens === 'both', useNut = lens === 'nut' || lens === 'both';
    var W = ctx && ctx.W ? { V: ctx.W.V, P: ctx.W.P, K: ctx.W.K } : { V: 0, P: 0, K: 0 };
    if (extra && useAyu) { var es = extra.V + extra.P + extra.K; ['V', 'P', 'K'].forEach(function (d) { W[d] = 0.8 * W[d] + 0.2 * extra[d] / es; }); }
    var cx = { W: W, sama: ctx && ctx.sama };
    Object.keys(F.f).forEach(function (code) {
      var f = F.f[code], vm = V.of[code]; if (!vm) return;
      if (G.foodHidden(code, lens, o.diet || 'nonveg')) return;
      if (nv(f, 'energy_kcal') == null) return;
      if (f.g === 'Other Processed Foods' || f.g === 'Sauces and Prepared Mixes') { /* kept so the limit list can name them */ }
      var rated = !!f.d, it = { code: code, g: f.g, varga: vm[0], basis: vm[1], name: f.n, rated: rated, bucket: null, ayu: null, nut: null, notes: [] };
      /* Ayurveda reading */
      var ab = null;
      if (useAyu && rated) {
        var sc = E.foodScore(code, cx), dz = dis && dis.f[code], pa = dz ? dz[0] : null;
        it.ayu = { score: sc, d: f.d, rasa: plainList(f.rasa), gun: plainList(f.gun), vir: f.vir, vip: f.vip, disease: pa, cite: dz ? dz[3] : null, dname: pa ? keys.filter(function (k) { return DIS.d[k] && DIS.d[k].f[code] && DIS.d[k].f[code][0] === pa; })[0] : null };
        if (pa === 'a') ab = 'avoid'; else if (sc <= -0.3) ab = 'limit'; else if (pa === 'p' || sc >= 0.3) ab = 'more';
      }
      /* nutrition reading */
      var nb = null;
      if (useNut) {
        var h = G.hits(f, conds), dn = density(f), hi = h.filter(function (x) { return x.k === 'avoid'; }), li = h.filter(function (x) { return x.k === 'limit'; }), mo = h.filter(function (x) { return x.k === 'more'; });
        it.nut = { hits: h, density: dn, hl: nutrientHighlights(f, req) };
        if (hi.length) nb = 'avoid'; else if (li.length) nb = 'limit';
        else if (!conds.length && (PRED.upf(f) || PRED.sugary(f) && f.g !== 'Fruits') && !(f.g === 'Fruits')) nb = 'limit';
        else if (mo.length || (dn != null && dn >= 0.55 && !PRED.upf(f))) nb = 'more';
        if (!h.length && PRED.hiNa(f) && nb == null) nb = 'limit';
      }
      var b;
      if (lens === 'ayu') b = ab; else if (lens === 'nut') b = nb;
      else {
        if (ab === 'avoid' || nb === 'avoid') b = 'avoid';
        else if (ab === 'limit' || nb === 'limit') { b = 'limit'; if ((ab === 'more') || (nb === 'more')) it.notes.push('differs'); }
        else b = ab || nb;
        if ((ab === 'more' && nb === 'limit') || (ab === 'limit' && nb === 'more')) it.notes.push('differs');
        if ((ab === 'more' && nb === 'limit')) b = 'limit';
      }
      it.ab = ab; it.nb = nb; it.bucket = b;
      var s = 0; if (it.ayu) s += it.ayu.score * 1.2; if (it.nut) s += (it.nut.density || 0) * 0.8 + (it.nut.hits.filter(function (x) { return x.k === 'more'; }).length * 0.3);
      it.rank = s; items.push(it);
    });
    return { items: items, keys: keys, conds: conds, W: W, lens: lens };
  };

  /* ---------- why text ---------- */
  function ctxWords(W) {
    var arr = ['V', 'P', 'K'].map(function (d) { return [d, W[d]]; }).sort(function (a, b) { return b[1] - a[1]; });
    if (arr[0][1] < 0.05) return null;
    var top = arr.filter(function (x) { return x[1] >= Math.max(0.25, arr[0][1] * 0.7); }).map(function (x) { return DOSHA[x[0]]; });
    return top.join(' and ');
  }
  G.whyAyu = function (it, W, place) {
    var a = it.ayu; if (!a) return null;
    var bits = [];
    if (a.rasa.length) bits.push('Rasa ' + a.rasa.map(cap).join(', '));
    if (a.gun.length) bits.push('Guna ' + a.gun.join(', '));
    if (a.vir) bits.push('Virya ' + a.vir); if (a.vip) bits.push('Vipaka ' + a.vip);
    var dz = ['V', 'P', 'K'].map(function (d, i) { var v = a.d[i]; return Math.abs(v) < 0.3 ? '' : DOSHA[d] + (v < 0 ? ' pacified' : ' increased'); }).filter(Boolean).join(', ');
    var cw = ctxWords(W);
    var out = { props: bits.join('; '), dosha: dz || 'dosha-neutral', fit: '' };
    if (cw) out.fit = (a.score >= 0.3 ? 'Helps keep ' + cw + ' in check' : a.score <= -0.3 ? 'Adds to ' + cw + ', which your plan is trying to settle' : 'Neutral for ' + cw) + (place ? ' in ' + place : '') + '.';
    if (a.disease === 'a') out.fit = 'Listed as apathya in ' + a.dname + (a.cite ? ' (' + a.cite + ')' : '') + '. ' + out.fit;
    if (a.disease === 'p') out.fit = 'Listed as pathya in ' + a.dname + (a.cite ? ' (' + a.cite + ')' : '') + '. ' + out.fit;
    return out;
  };
  G.whyNut = function (it, req) {
    var f = F.f[it.code], n = it.nut; if (!n) return null;
    var kc = nv(f, 'energy_kcal'), pr = nv(f, 'protein_g'), fi = nv(f, 'fibre_g');
    var line = 'Per 100 g: ' + Math.round(kc) + ' kcal' + (pr != null ? ', ' + pr.toFixed(1) + ' g protein' : '') + (fi != null ? ', ' + fi.toFixed(1) + ' g fibre' : '') + '.';
    var hl = n.hl.map(function (h) { var r = ROLE[h.k]; return r[0] + ' ' + (h.v >= 10 ? Math.round(h.v) : h.v.toFixed(1)) + ' ' + UNIT[h.k] + ' (' + Math.round(h.pct) + '% of the daily need), which ' + r[1]; });
    var plain = n.hl.length ? 'Good source of ' + n.hl.map(function (h) { return ROLE[h.k][0]; }).join(', ') + ': ' + n.hl.map(function (h) { return ROLE[h.k][1]; }).join('; ') + '.' : '';
    var rules = n.hits.map(function (h) { return { k: h.k, t: h.r.why, r: h.r.r, r2: h.r.r2, cond: h.c.name }; });
    return { line: line, hl: hl, plain: plain, rules: rules };
  };
  G.NDREF = NDREF; G.NDK = NDK; G.UNIT = UNIT; G.ROLE = ROLE;
  G.RITU_LINE = function (ritu) { return G.RITU[ritu] ? G.RITU[ritu].line : ''; };
  root.DP_GUIDE = G;
})(typeof window !== 'undefined' ? window : globalThis);
