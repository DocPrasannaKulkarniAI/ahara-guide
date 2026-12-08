/* Diet Prakruti | planning engine (no UI code here, so it can be tested in Node).
   Sources and rules are listed in the Method tab and in README.md. */
(function (root) {
  'use strict';
  var F = root.DP_FOODS, D = root.DP_DISHES, DIS = root.DP_DISEASE, AK = root.DP_AKAL;
  var NI = {}; F.nuts.forEach(function (n, i) { NI[n] = i; });
  var E = {};

  /* ---------- prakriti ---------- */
  E.PRAKRITI = [
    { id: 'V', label: 'Vata', w: { V: 1, P: 0, K: 0 } },
    { id: 'P', label: 'Pitta', w: { V: 0, P: 1, K: 0 } },
    { id: 'K', label: 'Kapha', w: { V: 0, P: 0, K: 1 } },
    { id: 'VP', label: 'Vata pradhana, Pitta anubandha', w: { V: 0.65, P: 0.35, K: 0 } },
    { id: 'PV', label: 'Pitta pradhana, Vata anubandha', w: { V: 0.35, P: 0.65, K: 0 } },
    { id: 'VK', label: 'Vata pradhana, Kapha anubandha', w: { V: 0.65, P: 0, K: 0.35 } },
    { id: 'KV', label: 'Kapha pradhana, Vata anubandha', w: { V: 0.35, P: 0, K: 0.65 } },
    { id: 'PK', label: 'Pitta pradhana, Kapha anubandha', w: { V: 0, P: 0.65, K: 0.35 } },
    { id: 'KP', label: 'Kapha pradhana, Pitta anubandha', w: { V: 0, P: 0.35, K: 0.65 } },
    { id: 'S', label: 'Sama (balanced)', w: { V: 1 / 3, P: 1 / 3, K: 1 / 3 }, sama: true }
  ];
  E.prakriti = function (id) { return E.PRAKRITI.filter(function (p) { return p.id === id; })[0] || null; };

  /* ---------- requirement: ICMR-NIN 2020 (adults 18+) ---------- */
  var KCAL_PER_KG = { M: { sedentary: 32, moderate: 42, heavy: 53 }, F: { sedentary: 30, moderate: 39, heavy: 49 } };
  var RDA = {
    M: { calcium_mg: 1000, magnesium_mg: 440, iron_mg: 19, zinc_mg: 17, thiamine_b1_mg: 1.8, riboflavin_b2_mg: 2.5,
         niacin_b3_mg: 18, vitamin_b6_mg: 2.4, folate_ug: 300, vitamin_c_mg: 80, vitamin_a_ug: 1000 },
    F: { calcium_mg: 1000, magnesium_mg: 370, iron_mg: 29, zinc_mg: 13, thiamine_b1_mg: 1.7, riboflavin_b2_mg: 2.4,
         niacin_b3_mg: 14, vitamin_b6_mg: 1.9, folate_ug: 220, vitamin_c_mg: 65, vitamin_a_ug: 840 }
  };
  E.requirement = function (p) {
    var h = p.height / 100, bmi = p.weight / (h * h), wref = p.weight, note = '';
    if (bmi > 22.9) { wref = 22.9 * h * h; note = 'Energy and protein are set for a body weight of ' + wref.toFixed(1) + ' kg (BMI 22.9, upper limit of the normal range used for Asian Indians), not the present weight.'; }
    else if (bmi < 18.5) { note = 'BMI is below 18.5. Targets use the present weight; an underweight person may need more than this. Please consult a physician or dietitian.'; }
    var kcal = Math.round(KCAL_PER_KG[p.sex][p.activity] * wref / 10) * 10;
    var prot = Math.round(0.83 * wref);
    return {
      bmi: bmi, wref: wref, note: note, kcal: kcal, protein_g: prot,
      fat_max_g: Math.round(kcal * 0.30 / 9), visible_fat_max_g: Math.round(27 * kcal / 2000), sugar_max_g: 25,
      carb_g: Math.round((kcal - prot * 4 - kcal * 0.27) / 4),
      micro: RDA[p.sex]
    };
  };

  /* ---------- ritu and desha ---------- */
  E.rituOn = function (iso, scheme) {
    var b = AK.bounds[scheme || 'A'];
    var t = iso;
    if (t < b[0].start || t > b[b.length - 1].end) {           // outside the computed range: reuse the same day-of-year
      var md = t.slice(5);
      t = (md >= '10-01' ? '2026-' : '2027-') + md;
    }
    for (var i = 0; i < b.length; i++) if (t >= b[i].start && t <= b[i].end) return { ritu: b[i].rutu, start: b[i].start, end: b[i].end, approx: t !== iso };
    return null;
  };
  E.states = function () {
    var s = {}; AK.districts.forEach(function (d) { s[d[0]] = 1; }); return Object.keys(s).sort();
  };
  E.districts = function (st) { return AK.districts.filter(function (d) { return d[0] === st; }).map(function (d) { return d[1]; }); };
  E.desha = function (st, di) {
    var d = AK.districts.filter(function (x) { return x[0] === st && x[1] === di; })[0];
    if (!d || d[2] == null) return null;
    return { cls: d[2], name: AK.classes[d[2]], tend: d[3], cons: d[4], conf: d[5], how: d[6], rain: d[7],
             lat: d[8], lon: d[9], rh: d[10], vpd: d[11], et0: d[12], soil: d[13] };
  };
  E.place = function (st, di) {
    var d = AK.districts.filter(function (x) { return x[0] === st && x[1] === di; })[0];
    return d ? { lat: d[8], lon: d[9] } : null;
  };
  var TEND_W = { 'Vata-Pitta': { V: 0.5, P: 0.5, K: 0 }, 'Vata-Kapha': { V: 0.5, P: 0, K: 0.5 }, 'Kapha': { V: 0, P: 0, K: 1 },
                 'Tridosha': { V: 0, P: 0, K: 0 } };
  E.rituWeights = function (ritu) {
    var r = AK.ritu[ritu] || {}, w = { V: 0, P: 0, K: 0 }, nm = { Vata: 'V', Pitta: 'P', Kapha: 'K' };
    if (nm[r.prakopa]) w[nm[r.prakopa]] += 1;
    if (nm[r.sanchaya]) w[nm[r.sanchaya]] += 0.6;
    return w;
  };

  /* recent weather (last 15 days) -> dosha lean. Hot weather leans Pitta, cold and dry leans Vata, cool and damp leans Kapha.
     The thresholds are app rules, chosen to follow the seasonal logic of Charaka Samhita Sutrasthana 6 (Ritucharya). */
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  E.weatherEffect = function (w) {
    if (!w || w.tmax == null) return null;
    var tm = (w.tmax + w.tmin) / 2, heat = clamp((tm - 26) / 7, -1, 1), wet = clamp((w.rh - 60) / 20, -1, 1);
    var P = Math.max(0, heat);
    var V = Math.max(0, -heat) * 0.8 + Math.max(0, -wet) * (heat > 0.3 ? 0.5 : 0.7);
    var K = Math.max(0, wet) * (0.3 + 0.7 * Math.max(0, -heat));
    var m = Math.max(V, P, K), sum = V + P + K;
    var W = m < 0.2 ? { V: 0, P: 0, K: 0 } : { V: V / sum, P: P / sum, K: K / sum };
    var feel = (heat > 0.6 ? 'hot' : heat > 0.15 ? 'warm' : heat < -0.6 ? 'cold' : heat < -0.15 ? 'cool' : 'mild') + ' and ' + (wet > 0.4 ? 'humid' : wet < -0.4 ? 'dry' : 'moderately humid');
    var lean = m < 0.2 ? [] : ['V', 'P', 'K'].filter(function (d) { return W[d] >= 0.3; }).map(function (d) { return { V: 'Vata', P: 'Pitta', K: 'Kapha' }[d]; });
    return { W: W, feel: feel, lean: lean, tmean: tm, strength: m < 0.2 ? 0 : 1 };
  };

  /* context weights: which dosha the plan tries to keep in check.
     With Prakriti: Prakriti 50%, Ritu 20%, Desha 15%, recent weather 15%. Without: Ritu 40%, Desha 35%, weather 25%.
     If weather could not be fetched, the older weights apply (Prakriti 60/25/15, or Ritu 60 / Desha 40). */
  E.context = function (o) {
    var pk = o.prakriti ? E.prakriti(o.prakriti) : null;
    var rw = E.rituWeights(o.ritu), dw = TEND_W[(o.desha && o.desha.tend) || 'Tridosha'] || TEND_W.Tridosha;
    var we = o.weather && o.weather.eff && o.weather.eff.strength ? o.weather.eff : null;
    var W = { V: 0, P: 0, K: 0 }, parts;
    if (pk) parts = we ? [[pk.w, 0.5], [rw, 0.2], [dw, 0.15], [we.W, 0.15]] : [[pk.w, 0.6], [rw, 0.25], [dw, 0.15]];
    else parts = we ? [[rw, 0.4], [dw, 0.35], [we.W, 0.25]] : [[rw, 0.6], [dw, 0.4]];
    parts.forEach(function (p) { ['V', 'P', 'K'].forEach(function (d) { W[d] += p[0][d] * p[1]; }); });
    return { W: W, sama: pk && pk.sama, pk: pk, rw: rw, dw: dw, ww: we };
  };
  E.foodScore = function (code, ctx) {
    var f = F.f[code]; if (!f || !f.d) return null;
    var e = { V: f.d[0], P: f.d[1], K: f.d[2] }, s = 0;
    ['V', 'P', 'K'].forEach(function (d) { s -= ctx.W[d] * e[d]; });
    if (ctx.sama) s = 0.6 * s - 0.4 * ((Math.max(e.V, 0) + Math.max(e.P, 0) + Math.max(e.K, 0)) / 3);
    return s;
  };

  /* ---------- dishes ---------- */
  function nutOf(ing) {
    var t = new Array(F.nuts.length).fill(0);
    ing.forEach(function (x) {
      var f = F.f[x[0]]; if (!f) return;
      for (var i = 0; i < t.length; i++) { var v = f.nut[i]; if (v != null) t[i] += v * x[1] / 100; }
    });
    return t;
  }
  var ADDED_SUGAR = { I001: 1, I502: 1, I503: 1, I504: 1, I505: 1, I507: 1, 'UNR-PALM-SUGAR': 1 };
  var CACHE = {};
  E.dishNut = function (d) { return CACHE[d.id] || (CACHE[d.id] = nutOf(d.i)); };
  E.visibleFat = function (d) {
    return d.i.reduce(function (a, x) { var f = F.f[x[0]]; return a + (f && f.g === 'Edible Oils and Fats' ? x[1] : 0); }, 0);
  };
  E.sugar = function (d) {
    return d.i.reduce(function (a, x) { return a + (/^I50[0-9]$|^I502$/.test(x[0]) && x[0] !== 'I507' ? x[1] : 0); }, 0);
  };

  var CEREAL = { 'Cereals and Millets': 1, 'Bakery and Processed Cereal Products': 1 };
  E.cerealShare = function (d) {
    var tot = 0, c = 0;
    d.i.forEach(function (x) { var f = F.f[x[0]]; if (!f || f.nut[0] == null) return; var k = f.nut[0] * x[1] / 100; tot += k; if (CEREAL[f.g]) c += k; });
    return tot ? c / tot : 0;
  };
  E.dishScore = function (d, ctx, dis) {
    var tot = 0, known = 0, s = 0, contrib = [], pathya = 0, apathya = [];
    d.i.forEach(function (x) {
      if (x[0] === 'K505') return;
      tot += x[1];
      var fs = E.foodScore(x[0], ctx);
      if (fs != null) { known += x[1]; s += fs * x[1]; contrib.push([x[0], fs, x[1]]); }
      if (dis) {
        var e = dis.f[x[0]];
        if (e && e[0] === 'p') pathya += x[1];
        if (e && e[0] === 'a') apathya.push([x[0], x[1]]);
      }
    });
    if (!tot) return null;
    var suit = known ? s / known : 0, cov = known / tot;
    var apShare = apathya.reduce(function (a, x) { return a + x[1]; }, 0) / tot;
    return { suit: suit, cov: cov, pathya: pathya / tot, apathya: apathya, apShare: apShare, contrib: contrib, tot: tot };
  };

  /* ---------- planner ---------- */
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  var DIET_OK = { veg: { veg: 1 }, egg: { veg: 1, egg: 1 }, nonveg: { veg: 1, egg: 1, nonveg: 1 } };
  var SPLIT = { b: 0.25, l: 0.35, s: 0.10, d: 0.30 };
  E.SPLIT = SPLIT;

  E.pool = function (o, ctx) {
    var zone = AK.zoneOf[o.state] || '', dis = o.disObj || (o.disease ? DIS.d[o.disease] : null), out = [];
    D.forEach(function (d) {
      if (!DIET_OK[o.diet][d.diet]) return;
      var tier = d.st === o.state ? 0 : (d.st === zone ? 1 : (d.st === 'Zone: Pan-India' || d.st.indexOf('All-India') === 0 ? 2 : -1));
      if (tier < 0) return;
      if (d.sl[0] === 'dessert' || d.sl[0] === 'drink' || d.sl[0] === 'condiment') return;
      var sc = E.dishScore(d, ctx, dis); if (!sc) return;
      if (dis && sc.apShare >= 0.03) return;                      // contains an apathya food at 3% or more of the dish
      var n = E.dishNut(d); if (n[NI.energy_kcal] < 150) return;    // too little to scale sensibly
      var nr = o.dishRule ? o.dishRule(d) : null; if (nr && nr.skip) return;
      var val = sc.suit * (0.5 + 0.5 * sc.cov) + [0.4, 0.2, (d.st === 'Zone: Pan-India' ? 0.05 : 0)][tier] + (dis ? 0.4 * sc.pathya : 0) + (nr ? nr.bonus : 0);
      out.push({ d: d, sc: sc, tier: tier, val: val, cer: E.cerealShare(d), kcal100: n[NI.energy_kcal] / sc.tot * 100 });
    });
    return out;
  };

  function bySlot(pool, slot) {
    return pool.filter(function (x) {
      if (x.d.sl.indexOf(slot) < 0) return false;
      if ((slot === 'l' || slot === 'd') && x.cer < 0.35) return false;   // a main course must carry the staple cereal
      if (slot === 'side' && x.cer >= 0.5) return false;
      return true;
    }).sort(function (a, b) { return b.val - a.val; });
  }
  function pick(list, r, used, k) {
    var cand = list.filter(function (x) { return !used[x.d.id]; }).slice(0, k || 30);
    if (!cand.length) return null;
    var i = Math.floor(Math.pow(r(), 1.6) * cand.length);         // favour the better-ranked dishes
    return cand[i];
  }
  function portion(item, kcal) {
    var n = E.dishNut(item.d), f = kcal / n[NI.energy_kcal];
    var serv = item.d.sv ? f * item.d.sv : null;
    return { item: item, kcal: kcal, f: f, serv: serv };
  }
  function dayNut(meals) {
    var t = new Array(F.nuts.length).fill(0), vf = 0, sug = 0;
    meals.forEach(function (m) {
      m.parts.forEach(function (p) {
        var n = E.dishNut(p.item.d);
        for (var i = 0; i < t.length; i++) t[i] += n[i] * p.f;
        vf += E.visibleFat(p.item.d) * p.f; sug += E.sugar(p.item.d) * p.f;
      });
    });
    return { n: t, visibleFat: vf, sugar: sug };
  }
  function objective(day, req) {
    var n = day.tot.n, kc = n[NI.energy_kcal], pen = 0;
    var p = n[NI.protein_g] / req.protein_g; if (p < 1) pen += (1 - p) * 3;
    var fatE = n[NI.fat_g] * 9 / kc; if (fatE > 0.30) pen += (fatE - 0.30) * 6;
    if (day.tot.visibleFat > req.visible_fat_max_g) pen += (day.tot.visibleFat / req.visible_fat_max_g - 1);
    if (day.tot.sugar > req.sugar_max_g) pen += (day.tot.sugar / req.sugar_max_g - 1) * 0.5;
    var micro = 0, k = 0;
    Object.keys(req.micro).forEach(function (m) { if (NI[m] != null) { micro += Math.min(1, n[NI[m]] / req.micro[m]); k++; } });
    pen += (1 - micro / k) * 2.5;
    day.meals.forEach(function (m) { m.parts.forEach(function (pp) {
      if (pp.serv != null && (pp.serv < 0.5 || pp.serv > 3)) pen += 0.4;     // portion far from the published serving
      var g = pp.item.sc.tot * pp.f;                                          // raw weight of the portion (water excluded)
      if (g > 450) pen += (g - 450) / 150;
      if (g < 25) pen += 0.5;
    }); });
    var suit = 0, w = 0;
    day.meals.forEach(function (m) { m.parts.forEach(function (pp) { suit += pp.item.val * pp.kcal; w += pp.kcal; }); });
    return suit / w - pen;
  }

  E.plan = function (o) {
    var req = E.requirement(o), ctx = E.context(o);
    if (o.lens === 'nut') { ctx.W = { V: 0, P: 0, K: 0 }; ctx.sama = false; }                // Nutrition lens: dosha fit plays no part
    if (o.extraW && o.lens !== 'nut') { var es = o.extraW.V + o.extraW.P + o.extraW.K; ['V', 'P', 'K'].forEach(function (d) { ctx.W[d] = 0.8 * ctx.W[d] + 0.2 * o.extraW[d] / es; }); }
    var pool = E.pool(o, ctx);
    var L = { b: bySlot(pool, 'b'), l: bySlot(pool, 'l'), d: bySlot(pool, 'd').concat(bySlot(pool, 'l')), side: bySlot(pool, 'side'), s: bySlot(pool, 's') };
    L.d = L.d.filter(function (x, i, a) { return a.indexOf(x) === i; }).sort(function (a, b) { return b.val - a.val; });
    if (L.b.length < 5) L.b = L.b.concat(L.s.slice(0, 20));                 // light dishes stand in for breakfast if needed
    var r = rng(o.seed || 7), used = {}, days = [], nDays = o.days || 1;
    for (var di = 0; di < nDays; di++) {
      var best = null;
      for (var t = 0; t < 250; t++) {
        var u = Object.assign({}, used), meals = [], ok = true;
        var plan = [['b', [['b', 0.75], ['side', 0.25]]], ['l', [['l', 0.6], ['side', 0.4]]], ['s', [['s', 1]]], ['d', [['d', 0.6], ['side', 0.4]]]];
        for (var mi = 0; mi < plan.length && ok; mi++) {
          var slot = plan[mi][0], parts = [];
          plan[mi][1].forEach(function (pp) {
            var it = pick(L[pp[0]], r, u, 40);
            if (!it) { ok = false; return; }
            u[it.d.id] = 1;
            parts.push(portion(it, req.kcal * SPLIT[slot] * pp[1]));
          });
          meals.push({ slot: slot, parts: parts });
        }
        if (!ok) break;
        var day = { meals: meals }; day.tot = dayNut(meals); day.obj = objective(day, req);
        if (!best || day.obj > best.obj) best = day;
      }
      if (!best) break;
      best.meals.forEach(function (m) { m.parts.forEach(function (p) { used[p.item.d.id] = 1; }); });
      days.push(best);
    }
    return { req: req, ctx: ctx, poolSize: pool.length, sizes: { b: L.b.length, l: L.l.length, d: L.d.length, side: L.side.length, s: L.s.length }, days: days };
  };

  E.NI = NI;
  root.DP_ENGINE = E;
})(typeof window !== 'undefined' ? window : globalThis);
