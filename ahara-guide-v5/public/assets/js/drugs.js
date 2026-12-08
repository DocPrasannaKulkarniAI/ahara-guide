/* Drug guide: data assembly for the "Drug guide" tab. No DOM here, so it can be tested in Node.
   Everything is read from the data already held by the app (foods.js, varga.js, disease.js, conditions.js, dishes.js).
   Nothing is invented: a field the database does not hold comes back as null and the tab says "not recorded". */
(function (root) {
  'use strict';
  var F = root.DP_FOODS, V = root.DP_VARGA, DIS = root.DP_DISEASE, C = root.DP_COND, DISH = root.DP_DISHES || [], G = root.DP_GUIDE;
  var D = {};

  /* nutrient table: key, label, unit, decimals, group */
  D.NUT = [
    ['energy_kcal', 'Energy', 'kcal', 0, 'Energy and macronutrients'], ['protein_g', 'Protein', 'g', 1, 'Energy and macronutrients'], ['fat_g', 'Fat', 'g', 1, 'Energy and macronutrients'],
    ['carbohydrate_g', 'Carbohydrate', 'g', 1, 'Energy and macronutrients'], ['fibre_g', 'Dietary fibre', 'g', 1, 'Energy and macronutrients'], ['free_sugars_g', 'Free sugars', 'g', 1, 'Energy and macronutrients'],
    ['calcium_mg', 'Calcium', 'mg', 0, 'Minerals'], ['iron_mg', 'Iron', 'mg', 1, 'Minerals'], ['zinc_mg', 'Zinc', 'mg', 1, 'Minerals'], ['magnesium_mg', 'Magnesium', 'mg', 0, 'Minerals'],
    ['sodium_mg', 'Sodium', 'mg', 0, 'Minerals'], ['potassium_mg', 'Potassium', 'mg', 0, 'Minerals'],
    ['folate_ug', 'Folate', 'µg', 0, 'Vitamins'], ['vitamin_c_mg', 'Vitamin C', 'mg', 1, 'Vitamins'], ['vitamin_a_ug', 'Vitamin A', 'µg', 0, 'Vitamins'], ['thiamine_b1_mg', 'Thiamine (B1)', 'mg', 2, 'Vitamins'],
    ['riboflavin_b2_mg', 'Riboflavin (B2)', 'mg', 2, 'Vitamins'], ['niacin_b3_mg', 'Niacin (B3)', 'mg', 1, 'Vitamins'], ['vitamin_b6_mg', 'Vitamin B6', 'mg', 2, 'Vitamins']
  ];
  var NI = {}; F.nuts.forEach(function (k, i) { NI[k] = i; });
  D.nv = function (code, k) { var f = F.f[code]; if (!f) return null; var v = f.nut[NI[k]]; return v == null ? null : v; };

  /* names */
  D.langs = F.langs.slice();
  D.names = function (code) {
    var f = F.f[code], n = f.n, bot = null, m = n.match(/\(([A-Z][a-z]+ [a-z][^()]*)\)\s*$/);
    if (m) bot = m[1];
    var common = bot ? n.slice(0, n.length - m[0].length).replace(/[\s,]+$/, '') : n;
    return { english: common, botanical: bot, full: n, regional: f.ln || {} };
  };
  /* how many of the shown foods carry a name in each language (for the language list) */
  D.langCount = function () { var c = {}; Object.keys(F.f).forEach(function (k) { var l = F.f[k].ln || {}; Object.keys(l).forEach(function (x) { c[x] = (c[x] || 0) + 1; }); }); return c; };

  /* Ayurveda block */
  D.ayu = function (code) {
    var f = F.f[code], vm = V.of[code], vg = vm ? V.list[vm[0]] : null;
    var split = function (s) { return s ? String(s).split(/\s*[;,|]\s*/).filter(Boolean) : []; };
    var d = f.d || null;
    return {
      varga: vg ? { name: vg[0], desc: vg[1], approx: vm[1] === 2 } : null,
      rasa: split(f.rasa), guna: split(f.gun), virya: f.vir || null, vipaka: f.vip || null,
      prabhava: null, /* the database holds no prabhava field */
      dosha: d ? { V: d[0], P: d[1], K: d[2] } : null,
      basis: f.ds || null, locator: f.dr || null, rated: !!d,
      inferred: f.ds === 'inferred from rasa'
    };
  };

  /* Dravyaguna reference record (e-Dravya sheet, with the DG chapter entry where there is one); null when the food has none */
  D.ed = function (code) { var f = F.f[code]; return f && f.ed ? f.ed : null; };

  /* Multi-source dravyaguna check (v5): e-Dravya, im1 and RasaPanchaka side by side, with status, suggested value and flags.
     Data in assets/data/dgx.js, built from Food_Guide_Dravyaguna_All_Vargas_v1.xlsx. It never changes the values the advice engine uses. */
  var X = window.DP_DGX || { meta: {}, f: {} };
  D.dgx = function (code) { return X.f[code] || null; };
  D.dgxMeta = X.meta;

  /* Classical pathya and apathya by condition: kind p (pathya), a (apathya), b (listed both ways). Counts in [kind, pathya mentions, apathya mentions, citation]. */
  /* A food counts as having Ayurveda details when it has any recorded rasa, guna, virya, vipaka, a dosha rating,
     or a place in the classical Pathya-Apathya lists. Every food has an Ahara varga, so that alone does not count. */
  var _A = {};
  D.hasAyu = function (code) {
    if (code in _A) return _A[code];
    var a = D.ayu(code), c = D.classical(code);
    var x = X.f[code];
    return (_A[code] = !!(a.rasa.length || a.guna.length || a.virya || a.vipaka || a.rated || c.p.length || c.a.length || c.b.length || (x && x.n > 0)));
  };
  D.classical = function (code) {
    var out = { p: [], a: [], b: [] };
    Object.keys(DIS.d).forEach(function (k) {
      var e = DIS.d[k].f[code]; if (!e || !out[e[0]]) return;
      out[e[0]].push({ key: k, en: DIS.d[k].en, cite: e[3] || '' });
    });
    ['p', 'a', 'b'].forEach(function (x) { out[x].sort(function (u, v) { return u.key < v.key ? -1 : 1; }); });
    return out;
  };

  /* Nutrition rules (conditions.js) that a food meets: helps (more), limit, avoid. */
  D.modern = function (code) {
    var f = F.f[code], out = { more: [], limit: [], avoid: [] };
    C.conditions.forEach(function (c) {
      G.hits(f, [c]).forEach(function (h) { if (out[h.k]) out[h.k].push({ cond: c.name, id: c.id, t: h.r.t, why: h.r.why, r: h.r.r, r2: h.r.r2 }); });
    });
    return out;
  };

  /* nutrient highlights: nutrients that give at least 15% of a generic adult day per 100 g (reference values are G.NDREF, the app's own) */
  D.highlights = function (code) {
    var out = [];
    ['protein_g'].concat(G.NDK).forEach(function (k) {
      var v = D.nv(code, k); if (v == null) return;
      var ref = k === 'protein_g' ? 55 : G.NDREF[k]; var pct = v / ref * 100; if (pct >= 15) out.push({ k: k, v: v, pct: pct, role: G.ROLE[k] });
    });
    return out.sort(function (a, b) { return b.pct - a.pct; });
  };

  /* energy shares by Atwater factors (4, 9, 4); returned only when protein, fat and carbohydrate are all present */
  D.split = function (code) {
    var p = D.nv(code, 'protein_g'), f = D.nv(code, 'fat_g'), c = D.nv(code, 'carbohydrate_g'); if (p == null || f == null || c == null) return null;
    var tp = p * 4, tf = f * 9, tc = c * 4, t = tp + tf + tc; if (t <= 0) return null;
    return { protein: tp / t * 100, fat: tf / t * 100, carb: tc / t * 100 };
  };

  /* where it is used: recipe catalogue (dishes.js). Zones and the all-India list are kept apart from named states. */
  var IDX = null;
  function build() {
    IDX = {};
    DISH.forEach(function (d) {
      var seen = {};
      d.i.forEach(function (x) { seen[x[0]] = 1; });
      Object.keys(seen).forEach(function (k) {
        var e = IDX[k] || (IDX[k] = { n: 0, st: {}, co: {}, diet: { veg: 0, egg: 0, nonveg: 0 } });
        e.n++; e.st[d.st] = (e.st[d.st] || 0) + 1; if (e.diet[d.diet] != null) e.diet[d.diet]++;
        Object.keys(seen).forEach(function (o) { if (o !== k) e.co[o] = (e.co[o] || 0) + 1; });
      });
    });
  }
  D.usage = function (code, lens, diet) {
    if (!IDX) build();
    var e = IDX[code]; if (!e) return { n: 0, states: [], zones: [], co: [] };
    var states = [], zones = [];
    Object.keys(e.st).forEach(function (k) { (/^(Zone:|All-India)/.test(k) ? zones : states).push({ name: k.replace(/^Zone:\s*/, ''), n: e.st[k] }); });
    states.sort(function (a, b) { return b.n - a.n || (a.name < b.name ? -1 : 1); }); zones.sort(function (a, b) { return b.n - a.n; });
    var co = Object.keys(e.co).filter(function (k) { return F.f[k] && !G.foodHidden(k, lens || 'both', diet || 'veg') && k !== 'K505'; }).sort(function (a, b) { return e.co[b] - e.co[a]; }).slice(0, 6).map(function (k) { return { code: k, name: D.names(k).english, n: e.co[k] }; });
    return { n: e.n, states: states, zones: zones, co: co, diet: e.diet };
  };

  /* list for the drop-downs, grouped by food group, hiding what the lens and diet hide */
  D.list = function (lens, diet) {
    var groups = {}, hidden = 0;
    Object.keys(F.f).forEach(function (k) {
      if (G.foodHidden(k, lens, diet)) { hidden++; return; }
      var f = F.f[k]; (groups[f.g] || (groups[f.g] = [])).push({ code: k, name: f.n });
    });
    var order = Object.keys(groups).sort();
    order.forEach(function (g) { groups[g].sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; }); });
    return { order: order, groups: groups, hidden: hidden, total: Object.keys(F.f).length };
  };

  root.DP_DRUGS = D;
})(typeof window !== 'undefined' ? window : globalThis);
