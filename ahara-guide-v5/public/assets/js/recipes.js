/* Ahara Guide | recipe finder logic (no DOM, testable in Node).
   Ranks catalogue recipes, and builds simple food combinations, for the ingredient groups, Ayurvedic lenses
   (Desha, Prakriti, Season) and nutrition factors the user picks. */
(function (root) {
  'use strict';
  var E = root.DP_ENGINE, F = root.DP_FOODS, D = root.DP_DISHES, AK = root.DP_AKAL, DIS = root.DP_DISEASE, G = root.DP_GUIDE, NI = E.NI;
  var X = {};

  /* ---------- ingredient groups ---------- */
  X.GROUPS = [
    { id: 'grain', name: 'Millets and grains', g: { 'Cereals and Millets': 1 }, portion: 60 },
    { id: 'pulse', name: 'Pulses and legumes', g: { 'Pulses (Grain Legumes)': 1 }, portion: 40 },
    { id: 'veg', name: 'Vegetables', g: { 'Other Vegetables': 1, 'Roots and Tubers': 1, 'Mushrooms': 1 }, portion: 100 },
    { id: 'leaf', name: 'Leafy greens', g: { 'Green Leafy Vegetables': 1 }, portion: 80 },
    { id: 'fruit', name: 'Fruits', g: { 'Fruits': 1 }, portion: 100 },
    { id: 'dairy', name: 'Milk and curd', g: { 'Milk and Milk Products': 1 }, portion: 150 },
    { id: 'nut', name: 'Nuts and seeds', g: { 'Nuts and Oil Seeds': 1 }, portion: 15 },
    { id: 'egg', name: 'Egg', g: { 'Egg and Egg Products': 1 }, portion: 100, need: 'egg' },
    { id: 'flesh', name: 'Fish, chicken and meat', g: { 'Poultry': 1, 'Animal Meat': 1, 'Marine Fish': 1, 'Fresh Water Fish and Shellfish': 1, 'Marine Shellfish': 1, 'Marine Mollusks': 1 }, portion: 80, need: 'nonveg' }
  ];
  var GBY = {}; X.GROUPS.forEach(function (g) { GBY[g.id] = g; });
  var GOF = {}; X.GROUPS.forEach(function (g) { Object.keys(g.g).forEach(function (k) { GOF[k] = g.id; }); });
  var DIET_OK = { veg: { veg: 1 }, egg: { veg: 1, egg: 1 }, nonveg: { veg: 1, egg: 1, nonveg: 1 } };
  X.groupsFor = function (diet) { return X.GROUPS.filter(function (g) { return !g.need || DIET_OK[diet][g.need === 'egg' ? 'egg' : 'nonveg']; }); };

  /* ---------- nutrition factors ---------- */
  X.FACTORS = [
    { id: 'protein', name: 'High protein' }, { id: 'energy', name: 'High energy' }, { id: 'fibre', name: 'High fibre' }, { id: 'lowgl', name: 'Lower glycaemic load' },
    { id: 'lowna', name: 'Low sodium' }, { id: 'lowsugar', name: 'Low sugar' }
  ];
  X.MICRO = [
    { id: 'iron_mg', name: 'Iron', kind: 'mineral', unit: 'mg' }, { id: 'calcium_mg', name: 'Calcium', kind: 'mineral', unit: 'mg' }, { id: 'zinc_mg', name: 'Zinc', kind: 'mineral', unit: 'mg' }, { id: 'magnesium_mg', name: 'Magnesium', kind: 'mineral', unit: 'mg' },
    { id: 'vitamin_a_ug', name: 'Vitamin A', kind: 'vitamin', unit: 'µg' }, { id: 'vitamin_c_mg', name: 'Vitamin C', kind: 'vitamin', unit: 'mg' }, { id: 'folate_ug', name: 'Folate', kind: 'vitamin', unit: 'µg' },
    { id: 'thiamine_b1_mg', name: 'Thiamine (B1)', kind: 'vitamin', unit: 'mg' }, { id: 'riboflavin_b2_mg', name: 'Riboflavin (B2)', kind: 'vitamin', unit: 'mg' },
    { id: 'niacin_b3_mg', name: 'Niacin (B3)', kind: 'vitamin', unit: 'mg' }, { id: 'vitamin_b6_mg', name: 'Vitamin B6', kind: 'vitamin', unit: 'mg' }
  ];
  var MBY = {}; X.MICRO.forEach(function (m) { MBY[m.id] = m; });

  /* Goals taken from the selected conditions. They come only from the condition rules the app already holds
     (each carries its own reference), so a goal is shown only when a rule asks for it. They rank recipes; they never exclude one. */
  var PGOAL = { fibre: { f: 'fibre' }, wholeGrain: { f: 'fibre' }, refined: { f: 'lowgl' }, sugary: { f: 'lowsugar' }, hiNa: { f: 'lowna' }, ironRich: { m: 'iron_mg' }, vitC: { m: 'vitamin_c_mg' } };
  X.condGoals = function (conds) {
    var out = { factors: [], micro: [], why: [] };
    (conds || []).forEach(function (c) {
      var mine = { f: [], m: [], r: [] };
      c.rules.forEach(function (r) {
        var g = PGOAL[r.p]; if (!g) return;
        if (r.k === 'more' && (g.f === 'fibre' || g.m)) { } else if (r.k === 'limit' && (g.f === 'lowsugar' || g.f === 'lowna' || g.f === 'lowgl')) { } else return;
        if (g.f && mine.f.indexOf(g.f) < 0) mine.f.push(g.f); if (g.m && mine.m.indexOf(g.m) < 0) mine.m.push(g.m);
        [r.r, r.r2].forEach(function (k) { if (k && mine.r.indexOf(k) < 0) mine.r.push(k); });
      });
      if (!mine.f.length && !mine.m.length) return;
      mine.f.forEach(function (x) { if (out.factors.indexOf(x) < 0) out.factors.push(x); });
      mine.m.forEach(function (x) { if (out.micro.indexOf(x) < 0) out.micro.push(x); });
      out.why.push({ cond: c.name, f: mine.f, m: mine.m, r: mine.r });
    });
    return out;
  };

  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function mean(a) { return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : 0; }
  function fix(x, d) { return Number(x).toFixed(d == null ? 0 : d); }

  X.short = function (code) {
    var f = F.f[code]; if (!f) return code;
    var n = f.n.replace(/\s*\(.*$/, '').replace(/, (raw|fresh)$/i, '').replace(/\s+/g, ' ').trim();
    n = n === n.toUpperCase() ? n.charAt(0) + n.slice(1).toLowerCase() : n;
    return n.charAt(0).toUpperCase() + n.slice(1);
  };
  function lowerName(code) { var f = F.f[code], s = f ? f.n.replace(/\s*\(.*$/, '').split(',')[0].trim() : code; s = s === s.toUpperCase() ? s.toLowerCase() : s; return s.charAt(0).toLowerCase() + s.slice(1); }

  /* ---------- weights from the chosen Ayurvedic lenses ---------- */
  function norm(w) { if (!w) return null; var s = w.V + w.P + w.K; return s > 0 ? { V: w.V / s, P: w.P / s, K: w.K / s } : null; }
  X.weights = function (ctx, lenses, extra) {
    var parts = [], used = [];
    if (lenses.desha) { var d = norm(ctx.dw); if (d) parts.push(d); used.push('Desha'); }
    if (lenses.prakriti && ctx.pk) { var p = norm(ctx.pk.w); if (p) parts.push(p); used.push('Prakriti'); }
    if (lenses.season) {
      var r = norm(ctx.rw), w = ctx.ww ? norm(ctx.ww.W) : null, s = r && w ? { V: 0.6 * r.V + 0.4 * w.V, P: 0.6 * r.P + 0.4 * w.P, K: 0.6 * r.K + 0.4 * w.K } : (r || w);
      if (s) parts.push(s); used.push('Season');
    }
    if (!used.length) return { W: { V: 0, P: 0, K: 0 }, used: [], sama: false };
    var W = { V: 0, P: 0, K: 0 };
    parts.forEach(function (x) { ['V', 'P', 'K'].forEach(function (k) { W[k] += x[k] / parts.length; }); });
    var ex = norm(extra); if (ex && parts.length) ['V', 'P', 'K'].forEach(function (k) { W[k] = 0.8 * W[k] + 0.2 * ex[k]; });
    return { W: W, used: used, sama: !!(lenses.prakriti && ctx.pk && ctx.pk.sama) };
  };

  /* ---------- scoring one dish or combination ---------- */
  var REFINED = G.PRED.refined;
  function refinedShare(d) {
    var tot = 0, r = 0; d.i.forEach(function (x) { if (x[0] === 'K505') return; tot += x[1]; var f = F.f[x[0]]; if (f && REFINED(f)) r += x[1]; });
    return tot ? r / tot : 0;
  }
  function weightOf(d) { return d.i.reduce(function (a, x) { return a + (x[0] === 'K505' ? 0 : x[1]); }, 0); }

  /* o: { req, sel: {factors:[], micro:[]} }.  Returns checks and a 0..1 nutrition score, or null when a hard limit fails. */
  function nutrition(d, o) {
    var n = E.dishNut(d), sv = d.sv || 1, tot = weightOf(d), per = function (k) { return (n[NI[k]] || 0) / sv; };
    var kc = per('energy_kcal'); if (kc < 60 || kc > 900) return null;   // too small to be a serving, or an implausible serving size in the source recipe
    var req = o.req, f = o.sel.factors, checks = [], scores = [], sf = (o.soft && o.soft.factors) || [], sm = (o.soft && o.soft.micro) || [];
    var allF = f.concat(sf.filter(function (x) { return f.indexOf(x) < 0; })), allM = o.sel.micro.concat(sm.filter(function (x) { return o.sel.micro.indexOf(x) < 0; }));
    function has(id) { return allF.indexOf(id) >= 0; }
    function soft(id) { return f.indexOf(id) < 0; }
    var prot = per('protein_g'), pShare = prot * 4 / kc, fib = per('fibre_g'), f100 = fib / kc * 100;
    var na = per('sodium_mg'), nas = (n[NI.sodium_mg] || 0) / (tot || 1) * 100, fs = per('free_sugars_g'), fsp = (n[NI.free_sugars_g] || 0) / (tot || 1) * 100;
    var m = { kcal: kc, protein: prot, fibre: fib, sodium: na, freeSugar: fs, perServing: n.map(function (x) { return x / sv; }) };
    if (f.indexOf('lowna') >= 0 && na > 500) return null;
    if (f.indexOf('lowsugar') >= 0 && fs > 10) return null;
    if (has('protein')) { var lv = pShare >= 0.20 ? 'high' : pShare >= 0.12 ? 'source' : 'low'; scores.push(clamp(pShare / 0.25, 0, 1)); checks.push({ id: 'protein', level: lv, text: 'Protein ' + fix(prot, 1) + ' g, ' + fix(pShare * 100) + '% of the energy' }); }
    if (has('energy')) { var sh = kc / req.kcal; scores.push(clamp(sh / 0.3, 0, 1)); checks.push({ id: 'energy', level: sh >= 0.20 ? 'high' : sh >= 0.12 ? 'source' : 'low', text: fix(kc) + ' kcal, ' + fix(sh * 100) + '% of your daily need' }); }
    if (has('fibre')) { scores.push(clamp(f100 / 3.5, 0, 1)); checks.push({ id: 'fibre', level: f100 >= 3 ? 'high' : f100 >= 1.5 ? 'source' : 'low', text: 'Fibre ' + fix(fib, 1) + ' g (' + fix(f100, 1) + ' g per 100 kcal)' }); }
    if (has('lowgl')) {
      var rs = refinedShare(d), sc = 0.6 * clamp(f100 / 3, 0, 1) + 0.4 * (1 - clamp(fs / 10, 0, 1)) - 0.5 * clamp(rs / 0.5, 0, 1);
      scores.push(clamp(sc, 0, 1));
      checks.push({ id: 'lowgl', level: f100 >= 1.5 && fs <= 5 && rs < 0.15 ? 'high' : f100 >= 1.5 && fs <= 8 ? 'source' : 'low', text: 'Fibre ' + fix(f100, 1) + ' g per 100 kcal, free sugar ' + fix(fs, 1) + ' g' + (rs >= 0.15 ? ', refined flour or rice flakes present' : '') });
    }
    if (has('lowna')) { scores.push(1 - clamp(na / 600, 0, 1)); checks.push({ id: 'lowna', level: nas <= 120 ? 'high' : 'source', text: 'Sodium ' + fix(na) + ' mg per serving (ingredients only)' }); }
    if (has('lowsugar')) { scores.push(1 - clamp(fs / 10, 0, 1)); checks.push({ id: 'lowsugar', level: fsp <= 5 ? 'high' : 'source', text: 'Free sugar ' + fix(fs, 1) + ' g per serving' }); }
    allM.forEach(function (k) {
      var need = req.micro[k], val = per(k), share = need ? val / need : 0, mi = MBY[k]; if (!mi) return;
      scores.push(clamp(share / 0.3, 0, 1));
      checks.push({ id: k, level: share >= 0.30 ? 'high' : share >= 0.15 ? 'source' : 'low', text: mi.name + ' ' + fix(val, val < 10 ? 1 : 0) + ' ' + mi.unit + ', ' + fix(share * 100) + '% of your daily need' });
    });
    checks.forEach(function (c) { c.soft = soft(c.id) && o.sel.micro.indexOf(c.id) < 0; });
    var wsum = 0, ssum = 0; scores.forEach(function (x, i) { var w = checks[i] && checks[i].soft ? 0.5 : 1; wsum += w; ssum += w * x; });
    m.checks = checks; m.nutScore = wsum ? ssum / wsum : 0;
    return m;
  }

  /* does the dish carry the chosen groups or foods? returns the list of matched labels, or null for none */
  function matchDish(d, groups, foods) {
    var tot = weightOf(d) || 1, hit = {}, fh = {};
    d.i.forEach(function (x) {
      if (x[0] === 'K505') return; var f = F.f[x[0]]; if (!f) return;
      var gid = GOF[f.g], share = x[1] / tot;
      if (gid && groups.indexOf(gid) >= 0 && (share >= 0.08 || x[1] >= 30)) hit[gid] = 1;
      if (foods.indexOf(x[0]) >= 0 && (share >= 0.05 || x[1] >= 10)) fh[x[0]] = 1;
    });
    var out = Object.keys(hit).map(function (g) { return GBY[g].name; }).concat(Object.keys(fh).map(function (c) { return X.short(c); }));
    return out;
  }

  /* o: { state, diet, req, ctx (from E.context), groups[], foods[], lenses{desha,prakriti,season}, sel{factors,micro}, conds[], keys[] (Ayurvedic disease keys), lens ('ayu'|'nut'|'both'), extraW } */
  X.run = function (o) {
    var wt = X.weights(o.ctx, o.lenses, o.lens === 'nut' ? null : o.extraW), ctx2 = { W: wt.W, sama: wt.sama };
    var dis = o.lens === 'nut' ? null : G.mergedDisease(o.keys), rule = o.lens === 'ayu' ? null : G.dishRule(o.conds);
    o = Object.assign({}, o, { soft: o.lens === 'ayu' ? null : X.condGoals(o.conds) });
    var zone = AK.zoneOf[o.state] || '', want = o.groups.length || o.foods.length, out = [];
    var anyDosha = wt.used.length > 0;
    D.forEach(function (d) {
      if (!DIET_OK[o.diet][d.diet]) return;
      if (d.sl.length === 1 && d.sl[0] === 'condiment') return;
      var tier = d.st === o.state ? 0 : (d.st === zone ? 1 : (d.st === 'Zone: Pan-India' || d.st.indexOf('All-India') === 0 ? 2 : -1));
      if (o.lenses.desha && tier < 0) return;
      var matched = want ? matchDish(d, o.groups, o.foods) : [];
      if (want && !matched.length) return;
      var sc = E.dishScore(d, ctx2, dis); if (!sc) return;
      if (dis && sc.apShare >= 0.03) return;
      var nr = rule ? rule(d) : null; if (nr && nr.skip) return;
      var nu = nutrition(d, o); if (!nu) return;
      var suit = anyDosha ? sc.suit * (0.5 + 0.5 * sc.cov) : 0;
      var score = suit + 1.5 * nu.nutScore + (o.lenses.desha ? [0.5, 0.25, 0.05][tier] : 0) + (dis ? 0.4 * sc.pathya : 0) + (nr ? nr.bonus : 0) + 0.15 * Math.max(0, matched.length - 1);
      out.push({ d: d, tier: tier, matched: matched, sc: sc, nu: nu, suit: suit, score: score, kind: 'dish' });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    var seenN = {}; out = out.filter(function (r) { var k = r.d.n.toLowerCase().replace(/[^a-z]/g, ''); if (seenN[k]) return false; seenN[k] = 1; return true; });
    return { dishes: out, used: wt.used, W: wt.W };
  };

  /* What the selected conditions say about the foods in one dish. Only entries that exist are returned. */
  X.condFit = function (d, o) {
    var conds = o.lens === 'ayu' ? [] : (o.conds || []), dis = o.lens === 'nut' ? null : G.mergedDisease(o.keys || []), tot = weightOf(d) || 1;
    var more = {}, limit = {}, pa = [], ap = [];
    function add(list, nm) { if (list.indexOf(nm) < 0) list.push(nm); }
    d.i.forEach(function (x) {
      if (x[0] === 'K505' || x[1] / tot < 0.03) return; var f = F.f[x[0]]; if (!f) return; var nm = X.short(x[0]);
      G.hits(f, conds).forEach(function (h) {
        var b = h.k === 'more' ? more : limit, key = h.c.id + '|' + h.r.t;
        b[key] = b[key] || { cond: h.c.name, t: h.r.t, r: [h.r.r, h.r.r2].filter(Boolean), foods: [] }; add(b[key].foods, nm);
      });
      if (dis && dis.f[x[0]]) add(dis.f[x[0]][0] === 'p' ? pa : ap, nm);
    });
    return { more: Object.keys(more).map(function (k) { return more[k]; }), limit: Object.keys(limit).map(function (k) { return limit[k]; }), pathya: pa, apathya: ap, keys: dis ? (o.keys || []) : [] };
  };

  /* ---------- simple combinations (not catalogue recipes) ---------- */
  var COMP = { grain: ['pulse', 'leaf', 'veg'], pulse: ['grain', 'leaf', 'veg'], veg: ['pulse', 'grain'], leaf: ['pulse', 'grain'], fruit: ['nut', 'grain'], dairy: ['grain', 'nut'], nut: ['fruit', 'grain', 'dairy'], egg: ['veg', 'grain', 'leaf'], flesh: ['veg', 'grain', 'leaf'] };
  var SKIP_NAME = /white|yolk|powder|dried|dry\b|flour|no composition|arecanut|betel|essence|canned|juice|extract|paste/i;
  function candidates(gid, diet) {
    var g = GBY[gid]; if (g.need && !DIET_OK[diet][g.need === 'egg' ? 'egg' : 'nonveg']) return [];
    var out = [];
    Object.keys(F.f).forEach(function (c) {
      var f = F.f[c]; if (!g.g[f.g] || f.nut[0] == null || f.nut[1] == null) return;
      if (SKIP_NAME.test(f.n)) return;
      if (gid === 'dairy' && /cream|khoa|cheese|ghee|butter\b|ice|condensed|whey/i.test(f.n)) return;
      if (gid === 'grain' && G.PRED.refined(f)) return;
      out.push(c);
    });
    return out;
  }
  X.combos = function (o, limit) {
    var gids = o.groups.slice();
    o.foods.forEach(function (c) { var f = F.f[c]; if (f && GOF[f.g] && gids.indexOf(GOF[f.g]) < 0) gids.push(GOF[f.g]); });
    if (!gids.length) return [];
    var wt = X.weights(o.ctx, o.lenses, o.lens === 'nut' ? null : o.extraW), ctx2 = { W: wt.W, sama: wt.sama };
    var dis = o.lens === 'nut' ? null : G.mergedDisease(o.keys), rule = o.lens === 'ayu' ? null : G.dishRule(o.conds), anyDosha = wt.used.length > 0;
    o = Object.assign({}, o, { soft: o.lens === 'ayu' ? null : X.condGoals(o.conds) });
    var cache = {};
    function top(gid, k, pinned) {
      var key = gid + '|' + (pinned ? pinned.join(',') : '');
      if (cache[key]) return cache[key];
      var cand = pinned && pinned.length ? pinned : candidates(gid, o.diet);
      var ranked = cand.map(function (c) {
        var fsc = anyDosha ? E.foodScore(c, ctx2) : null, den = G.density ? G.density(F.f[c]) : null;
        return [c, (fsc == null ? 0 : fsc) + (den == null ? 0 : den) * 0.8];
      }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, k).map(function (x) { return x[0]; });
      return (cache[key] = ranked);
    }
    var seen = {}, res = [];
    gids.forEach(function (A) {
      var pinnedA = o.foods.filter(function (c) { return GOF[F.f[c] && F.f[c].g] === A; });
      var comp = COMP[A].filter(function (b) { return GBY[b] && (!GBY[b].need || DIET_OK[o.diet][GBY[b].need === 'egg' ? 'egg' : 'nonveg']); });
      comp.sort(function (x, y) { return (gids.indexOf(y) >= 0 ? 1 : 0) - (gids.indexOf(x) >= 0 ? 1 : 0); });
      var plans = [];
      for (var i = 0; i < comp.length; i++) { plans.push([comp[i]]); for (var j = i + 1; j < comp.length; j++) plans.push([comp[i], comp[j]]); }
      plans.forEach(function (pl) {
        var lists = [top(A, 5, pinnedA)].concat(pl.map(function (b) { return top(b, 4, o.foods.filter(function (c) { return GOF[F.f[c] && F.f[c].g] === b; })); }));
        if (lists.some(function (l) { return !l.length; })) return;
        var idx = lists.map(function () { return 0; });
        (function rec(k, cur) {
          if (k === lists.length) {
            var codes = cur.slice(), key = codes.slice().sort().join('+'); if (seen[key]) return; seen[key] = 1;
            var groupsUsed = [A].concat(pl);
            var d = { id: 'combo:' + key, n: nameOf(codes), st: 'Suggestion', sl: ['l', 'd', 'b', 's'], diet: 'veg', sv: 1, src: 'combo', i: codes.map(function (c, ix) { return [c, GBY[groupsUsed[ix]].portion]; }), combo: groupsUsed };
            var sc = E.dishScore(d, ctx2, dis); if (!sc) return; if (dis && sc.apShare >= 0.03) return;
            var nr = rule ? rule(d) : null; if (nr && nr.skip) return;
            var nu = nutrition(d, Object.assign({}, o, { sel: o.sel })); if (!nu) return; if (nu.kcal < 120) return;
            var suit = anyDosha ? sc.suit * (0.5 + 0.5 * sc.cov) : 0;
            res.push({ d: d, tier: 2, matched: gids.filter(function (g) { return groupsUsed.indexOf(g) >= 0; }).map(function (g) { return GBY[g].name; }), sc: sc, nu: nu, suit: suit, score: suit + 1.5 * nu.nutScore + (dis ? 0.4 * sc.pathya : 0) + (nr ? nr.bonus : 0), kind: 'combo', A: codes[0] });
            return;
          }
          lists[k].forEach(function (c) { if (cur.indexOf(c) < 0) { cur.push(c); rec(k + 1, cur); cur.pop(); } });
        })(0, []);
      });
    });
    res.sort(function (a, b) { return b.score - a.score; });
    var per = {}, picks = [];
    var seenC = {};
    res.forEach(function (r) { if (picks.length >= (limit || 4)) return; var nk = r.d.n.toLowerCase(); if (seenC[nk]) return; seenC[nk] = 1; if ((per[r.A] || 0) >= 2) return; per[r.A] = (per[r.A] || 0) + 1; picks.push(r); });
    return picks;
  };
  function nameOf(codes) {
    var n = codes.map(lowerName); n[0] = n[0].charAt(0).toUpperCase() + n[0].slice(1);
    return n.length === 1 ? n[0] : n.length === 2 ? n[0] + ' with ' + n[1] : n[0] + ' with ' + n[1] + ' and ' + n[2];
  }

  /* ---------- search among foods of the chosen groups ---------- */
  X.searchFoods = function (q, diet) {
    q = String(q || '').trim().toLowerCase(); if (q.length < 2) return [];
    var out = [];
    Object.keys(F.f).forEach(function (c) {
      var f = F.f[c], gid = GOF[f.g]; if (!gid || f.nut[0] == null) return;
      var g = GBY[gid]; if (g.need && !DIET_OK[diet][g.need === 'egg' ? 'egg' : 'nonveg']) return;
      var names = [f.n].concat(Object.keys(f.ln || {}).map(function (k) { return f.ln[k]; }));
      if (names.some(function (s) { return String(s).toLowerCase().indexOf(q) >= 0; })) out.push(c);
    });
    return out.slice(0, 8);
  };

  root.DP_RECIPES = X;
})(typeof window !== 'undefined' ? window : globalThis);
