import re, json, collections
import pandas as pd
from common import *
import norm as N
import match as M
import evidence as E

sel, im1, rp, ed = M.sel, M.im1, M.rp, M.ed
VARGA_ORDER = ['Shooka-dhanya varga', 'Shami-dhanya varga', 'Mamsa varga', 'Shaka varga', 'Harita varga', 'Phala varga', 'Madya varga', 'Jala varga',
               'Gorasa (Ksheera) varga', 'Ikshu varga', 'Kritanna varga', 'Aharopayogi varga']
BRIEF = {'Charaka Samhita, Sutrasthana 27 (Annapana Vidhi)': 'Ch.Su.27',
         'Sushruta Samhita, Sutrasthana 46 (Annapana Vidhi)': 'Su.Su.46',
         'Ashtanga Hridaya, Sutrasthana 6 (Annasvarupa Vijnaniya)': 'A.H.Su.6',
         'Ashtanga Sangraha, Sutrasthana (Annapana Vidhi)': 'A.S.Su (Annapana Vidhi)'}

# extra curated matches found after the first pass (species present in the source sheets)
M.NAME_MAP.update({'B507': 'phaseolus vulgaris', 'B501': 'vigna radiata'})


ORGAN = re.compile(r'brain|heart|kidney|liver|lung|spleen|tongue|tripe|testis|tube|gizzard', re.I)
PROC_MEAT = re.compile(r'bacon|\bham\b|salami|sausage|mince|omlet|omelet|\bsoup\b|dried fish|fermented fish', re.I)


def item_type(r):
    n = r['english'].lower(); v = r['varga']
    if re.search(r'unspecified|type not stated|other millet|mixed vegetables|unresolved|species not stated|mixed fruit|mixed herbs|spice blend|mixed curry|accompaniment|cooking aid|unmatched', n) and not re.search(r'ker sangri', n):
        return 'Unspecified placeholder (no single dravya)'
    if v.startswith('Mamsa'):
        if PROC_MEAT.search(n): return 'Processed or prepared animal food'
        if ORGAN.search(n): return 'Animal organ or offal'
        if r['code'].startswith('M'): return 'Egg'
        if r['code'][0] in 'SPQR': return 'Fish or shellfish'
        return 'Animal flesh (muscle meat)'
    if v.startswith('Gorasa'): return 'Dairy product'
    if v.startswith('Madya') or v.startswith('Jala'): return 'Drink'
    if v.startswith('Ikshu'): return 'Sweetener'
    if v.startswith('Kritanna'): return 'Prepared or processed food'
    if v.startswith('Aharopayogi'):
        return 'Condiment, spice, oil or additive'
    if re.search(r'flour|pasta|couscous|batter|sattu|pickle|brine|butter|tofu|breakfast cereal|porridge|sprout|wadi|sago|roasted|boiled|dried, raw|cracked|chunks|fermented|gherkins|sweet,|juice|canned|milk|dried mango|prunes|sultanas', n):
        return 'Processed or derived food'
    return 'Whole plant food'


def want_part(r):
    n = r['english'].lower()
    if re.search(r'leaves|leaf|greens', n): return 'leaf'
    if re.search(r'root|tuber|yam|carrot|beet|turnip|radish|onion|garlic|potato|colocasia|lotus|elephant|water chestnut|ginger|tapioca|sweet potato', n): return 'root|tuber|rhizome|corm|bulb'
    if re.search(r'flower|stem|shoot|stalk', n): return 'flower|stem|shoot|stalk'
    if r['varga'].startswith(('Shooka', 'Shami')): return 'grain|seed'
    if r['varga'].startswith('Phala') and re.search(r'seed|nut|kernel', n): return 'seed|nut|kernel'
    return 'fruit'


def pick_im(idxs, r, strict=False):
    if not idxs: return None
    wp = want_part(r)
    best = None
    for i in idxs:
        x = im1.loc[i]
        part = str(x.plant_part or '').lower()
        if not strict and re.search(r'ash|meat|curd|milk|bark|oil', part): continue
        sc = 10 if re.search(wp, part) else 0
        sc += sum(1 for c in ['taste_or_rasa', 'guna_or_properties', 'potency_or_virya', 'post_digestive_effect_or_vipaka', 'doshic_effect'] if pd.notna(x[c]))
        if 'culinary' in str(x.primary_use or '').lower(): sc += 1
        if best is None or sc > best[0]: best = (sc, i)
    return best[1] if best else idxs[0]


def pick_by_name(df, idxs, namecol, r, extra_names=()):
    if not idxs: return None
    toks = set(re.findall(r'[a-z]{4,}', fold(r['english']))) | {fold(x) for x in extra_names}
    best = None
    for i in idxs:
        nm = set(re.findall(r'[a-z]{4,}', fold(df.loc[i, namecol])))
        sc = len(nm & toks)
        if best is None or sc > best[0]: best = (sc, i)
    return best[1]


def join(x, sep=', '):
    return sep.join(str(v) for v in x if v is not None and str(v).strip() not in ('', 'nan'))


def sstr(v):
    return '' if v is None or (isinstance(v, float) and pd.isna(v)) else str(v).strip()


def build():
    match = M.match_all()
    V = E.load_verses()
    ENG = E.load_english()
    rows = []
    ev_rows = []
    for r in sel:
        c = r['code']
        m = match[c]
        rec = collections.OrderedDict()
        itype = item_type(r)
        # --- source rows
        rule = m.get('rule')
        ii = pick_im(m['im'], r, strict=bool(rule and rule.get('im')))
        xi = im1.loc[ii] if ii is not None else None
        ri = pick_by_name(rp, m['rp'], 'Ingredient Name', r)
        xr = rp.loc[ri] if ri is not None else None
        sk_names = E.stems_from(sstr((r['ln'] or {}).get('Sanskrit')))
        ei = None
        if m['ed']:
            ei = pick_by_name(ed, m['ed'], 'Name', r, extra_names=sk_names)
        xe = ed.loc[ei] if ei is not None else None
        # --- Sanskrit names
        im_names = []
        for i in m['im']:
            s = sstr(im1.loc[i, 'sanskrit_name'])
            if s: im_names.append(s)
        # names for verse search: the matched e-Dravya entry when there is one (species-checked); else the Ahara Guide name,
        # marked as unverified because the app's Sanskrit name was not checked against the species (im1 names gave false hits)
        if xe is not None:
            stems = E.stems_from(sstr(xe.Name)); name_src = 'e-Dravya entry (species-matched)'
        else:
            stems = set(sk_names); name_src = 'Ahara Guide name only (not species-checked)'
        # --- property sets
        ed_r = ed_g = ed_v = ed_p = set(); ed_d = {}; ed_k = ''
        if xe is not None:
            ed_r = N.rasa(join([xe.Rasa_1, xe.Rasa_2, xe.Rasa_3]))
            ed_g = N.guna(join([xe.Guna_1, xe.Guna_2, xe.Guna_3]))
            ed_v = N.virya(sstr(xe.Veerya)); ed_p = N.vipaka(sstr(xe.Vipaka))
            ed_d = N.dosha_from_ed(sstr(xe.Doshagnata))
            ed_k = join([xe[f'Action_{k}'] for k in range(1, 22) if f'Action_{k}' in xe.index and sstr(xe[f'Action_{k}'])])
        im_r = im_g = im_v = im_p = set(); im_d = {}; im_k = ''; refs = {}
        if xi is not None:
            im_r = N.rasa(xi.taste_or_rasa); im_g = N.guna(xi.guna_or_properties); im_v = N.virya(xi.potency_or_virya)
            im_p = N.vipaka(xi.post_digestive_effect_or_vipaka); im_d = N.dosha_from_im1(xi.doshic_effect)
            im_k = sstr(xi.karma_or_actions)
            refs = {'rasa': N.refs_of(xi.taste_or_rasa), 'guna': N.refs_of(xi.guna_or_properties), 'virya': N.refs_of(xi.potency_or_virya),
                    'vipaka': N.refs_of(xi.post_digestive_effect_or_vipaka), 'dosha': N.refs_of(xi.doshic_effect), 'karma': N.refs_of(xi.karma_or_actions)}
        rp_r = rp_g = rp_v = rp_p = set(); rp_d = {}; rp_k = ''
        if xr is not None:
            rp_r = N.rasa(xr['Rasa (taste)']); rp_g = N.guna(xr['Guna (property)']); rp_v = N.virya(xr['Virya'])
            rp_p = N.vipaka(xr['Vipaka ']); rp_k = sstr(xr['Karma']); rp_d = N.dosha_from_text(rp_k)
        ap_r = N.rasa(r['rasa']); ap_g = N.guna(r['guna']); ap_v = N.virya(r['virya']); ap_p = N.vipaka(r['vipaka'])
        ap_d = N.dosha_from_app(r['V'], r['P'], r['K'])
        flags = []
        if N.virya_anomaly(r['virya']):
            flags.append('Ahara Guide virya field also holds a taste word (source text mixes virya and vipaka); read as written, check')
        # --- verses
        hits = E.search(V, stems) if not itype.startswith('Unspecified') else []
        seen = set(); loc = collections.OrderedDict()
        for i, h in hits:
            v = V.loc[i]
            if not v['verse']: continue
            key = (v['text'], v['verse'])
            if key in seen: continue
            seen.add(key)
            loc.setdefault(BRIEF[v['text']], []).append(int(v['verse']))
            ev_rows.append(dict(code=c, food=r['english'], text=v['text'], verse=int(v['verse']), matched='/'.join(sorted(h)), key=key, i=i, nsrc=name_src))
        locator = '; '.join('%s: %s' % (k, ', '.join(str(x) for x in sorted(set(vs)))) for k, vs in loc.items())
        if locator and name_src.startswith('Ahara'): locator += ' [name from Ahara Guide only]'
        # --- assemble
        rec['Code'] = c; rec['Food (English)'] = r['english']; rec['Ahara varga'] = r['varga']
        rec['Varga assignment'] = 'By food group (approximate)' if r['vargaApprox'].startswith('Yes') else 'By classical name'
        rec['IFCT food group'] = r['group']; rec['Item type'] = itype
        rec['Sanskrit name in Ahara Guide'] = sstr((r['ln'] or {}).get('Sanskrit'))
        rec['Sanskrit names in source sheets'] = '; '.join(dict.fromkeys(x.split('(')[0].strip() for x in im_names))[:300]
        rec['Botanical name (IFCT)'] = sstr(r['botanical'])
        rec['Accepted name (ENVIS)'] = sstr((r.get('ev') or {}).get('a'))
        rec['Species used for matching'] = m['key']
        rec['How matched'] = m['how']
        rec['Match level'] = (rule or {}).get('level', 'Same species' if m['key'] else '')
        rec['Match note'] = (rule or {}).get('note', '')
        rec['e-Dravya entry'] = sstr(xe.Name) + (' (+%d more entries)' % (len(m['ed']) - 1) if xe is not None and len(m['ed']) > 1 else '') if xe is not None else ''
        rec['im1 row (id, plant part)'] = ('%s, %s' % (xi.ingredient_id, sstr(xi.plant_part))) if xi is not None else ''
        rec['im1 other rows for species'] = join([im1.loc[i, 'ingredient_id'] for i in m['im'] if i != ii])[:200]
        rec['RasaPanchaka row'] = sstr(xr['Ingredient Name']) if xr is not None else ''
        nsrc = int(xe is not None) + int(xi is not None and any([im_r, im_g, im_v, im_p])) + int(xr is not None and any([rp_r, rp_g, rp_v, rp_p]))
        rec['Independent sources with Ayurveda data (of 3)'] = nsrc
        rec['Classical verses naming this food (count)'] = len(seen)
        rec['Classical verse locators (name match, read the passage)'] = locator
        stat = {}
        def block(label, ed_s, im_s, rp_s, ap_s, key, refkey=None):
            st, common, union, _ = N.compare({'ed': ed_s, 'im': im_s, 'rp': rp_s})
            rec[f'{label}: e-Dravya'] = N.fmt(ed_s); rec[f'{label}: im1'] = N.fmt(im_s)
            rec[f'{label}: im1 reference'] = '; '.join(refs.get(key, [])) if refs else ''
            rec[f'{label}: RasaPanchaka'] = N.fmt(rp_s); rec[f'{label}: Ahara Guide now'] = N.fmt(ap_s)
            rec[f'{label}: status'] = st
            rec[f'{label}: common to all sources'] = N.fmt(common if st.startswith(('Agree', 'Partial', 'Single')) else set())
            if not any([ed_s, im_s, rp_s]):
                app = 'No source' if ap_s else 'Blank in both'
            elif not ap_s:
                app = 'Source has value, Ahara Guide blank'
            elif ap_s in [s for s in (ed_s, im_s, rp_s) if s]:
                app = 'Matches a source'
            elif ap_s <= union:
                app = 'Within range of sources'
            else:
                app = 'DIFFERS from all sources'
            rec[f'{label}: Ahara Guide vs sources'] = app
            sg, sb = N.suggest({'ed': ed_s, 'im': im_s, 'rp': rp_s})
            rec[f'{label}: suggested value'] = N.fmt(sg); rec[f'{label}: suggestion basis'] = sb
            stat[label] = (st, app)
        block('Rasa', ed_r, im_r, rp_r, ap_r, 'rasa')
        block('Guna', ed_g, im_g, rp_g, ap_g, 'guna')
        block('Virya', ed_v, im_v, rp_v, ap_v, 'virya')
        block('Vipaka', ed_p, im_p, rp_p, ap_p, 'vipaka')
        st, cons = N.compare_dosha({'ed': ed_d, 'im': im_d, 'rp': rp_d})
        rec['Dosha effect: e-Dravya'] = N.dosha_str(ed_d); rec['Dosha effect: im1'] = N.dosha_str(im_d)
        rec['Dosha effect: im1 reference'] = '; '.join(refs.get('dosha', [])) if refs else ''
        rec['Dosha effect: RasaPanchaka (read from karma text)'] = N.dosha_str(rp_d)
        rec['Dosha effect: Ahara Guide now'] = N.dosha_str(ap_d)
        sgd, sbd = N.suggest_dosha({'ed': ed_d, 'im': im_d, 'rp': rp_d})
        rec['Dosha effect: suggested value'] = N.dosha_str(sgd); rec['Dosha effect: suggestion basis'] = sbd
        rec['Dosha effect: status'] = st
        rec['Dosha effect: common to sources'] = N.dosha_str(cons) if st.startswith(('Agree', 'Partial', 'Single')) else ''
        if any([ed_d, im_d, rp_d]) and ap_d:
            diff = [d for d in cons if d in ap_d and cons[d] != ap_d[d]]
            rec['Dosha effect: Ahara Guide vs sources'] = 'DIFFERS on ' + ', '.join(d.capitalize() for d in diff) if diff else 'Consistent'
        else:
            rec['Dosha effect: Ahara Guide vs sources'] = 'Not comparable'
        stat['Dosha effect'] = (st, rec['Dosha effect: Ahara Guide vs sources'])
        rec['Karma: e-Dravya'] = ed_k; rec['Karma: im1'] = im_k[:600]; rec['Karma: im1 reference'] = '; '.join(refs.get('karma', [])) if refs else ''
        rec['Karma: RasaPanchaka'] = rp_k
        rec['im1: beneficial in (pathya)'] = sstr(xi.beneficial_in_or_pathya)[:500] if xi is not None else ''
        rec['im1: primary use'] = sstr(xi.primary_use) if xi is not None else ''
        rec['Ahara Guide basis for its values'] = sstr(r['basis'])
        # flags
        conf = [k for k, (s, a) in stat.items() if s == 'CONFLICT']
        if conf: flags.append('Sources conflict on: ' + ', '.join(conf))
        dif = [k for k, (s, a) in stat.items() if a.startswith('DIFFERS')]
        if dif: flags.append('Ahara Guide differs from all sources on: ' + ', '.join(dif))
        miss = [k for k, (s, a) in stat.items() if a.startswith('Source has value')]
        if miss: flags.append('Ahara Guide blank but a source has: ' + ', '.join(miss))
        if m['how'].startswith('food-name') and not rule: flags.append('Species taken from the food name, not from the IFCT row; confirm')
        if m['how'] == 'IFCT botanical name' and rec['Accepted name (ENVIS)'] == '' and m['key']: flags.append('Matched on the IFCT name (no ENVIS accepted name held)')
        lvl = (rule or {}).get('level', '')
        if (itype.startswith(('Processed', 'Prepared')) or lvl.startswith('Plant-level')) and (m['key'] or rule): flags.append('Processed form: values describe the base dravya, not this preparation')
        if lvl.startswith('Class-level'): flags.append('General class row applied to a specific food; treat as a class-level value only')
        if lvl.startswith('Species-level'): flags.append('Species-level row; cut, part or preparation is not distinguished in the source')
        if itype in ('Animal organ or offal', 'Processed or prepared animal food') and nsrc == 0: flags.append('No source row: the sources describe the animal flesh in general, not this organ or product')
        if itype.startswith('Unspecified'): flags.append('Placeholder entry: no single dravya, so no property is assigned')
        if nsrc == 0 and not itype.startswith('Unspecified'): flags.append('No Ayurveda property source found in the three sheets')
        if len(m['ed']) > 1: flags.append('More than one e-Dravya entry for this species; closest by name used')
        rec['Flags'] = ' | '.join(flags)
        if nsrc == 0:
            rec['Overall confidence'] = 'None'
        else:
            agree = sum(1 for k, (s, a) in stat.items() if s.startswith('Agree'))
            confl = len(conf)
            rec['Overall confidence'] = ('High' if nsrc >= 2 and agree >= 3 and not confl else 'Medium' if nsrc >= 2 and agree >= 1 else 'Low')
        rows.append(rec)
    # evidence sheet
    ev = []
    byc = collections.defaultdict(list)
    for e in ev_rows: byc[e['code']].append(e)
    for e in ev_rows:
        v = V.loc[e['i']]
        # verse text = all lines of the same text with the same verse number, plus the next verse
        same = V[(V.text == v['text']) & (V.verse == str(v['verse']))]
        nxt = V[(V.text == v['text']) & (V.verse == str(int(v['verse']) + 1))]
        eng, rng = E.english_for(ENG.get(v['text'], []), v['verse'])
        ev.append(dict(Code=e['code'], Food=e['food'], Text=v['text'], Verse=int(v['verse']), **{'Name matched (folded stem)': e['matched']}, **{'Name taken from': e['nsrc']},
                       **{'Verse (Devanagari)': ' '.join(same['deva'])}, **{'Following verse (Devanagari)': ' '.join(nxt['deva'])},
                       **{'Verse (transliteration)': ' '.join(same['latin'])},
                       **{'English meaning (Master database)': eng}, **{'Master database verse range': rng}, **{'Source page': v['url']}))
    return pd.DataFrame(rows), pd.DataFrame(ev).drop_duplicates(subset=['Code', 'Text', 'Verse'])


if __name__ == '__main__':
    D, EV = build()
    D['_o'] = D['Ahara varga'].map({v: i for i, v in enumerate(VARGA_ORDER)})
    D = D.sort_values(['_o', 'Food (English)']).drop(columns='_o').reset_index(drop=True)
    D.to_pickle('/tmp/D.pkl'); EV.to_pickle('/tmp/EV.pkl')
    print(D.shape, EV.shape)
    for c in ['Rasa: status', 'Guna: status', 'Virya: status', 'Vipaka: status', 'Dosha effect: status', 'Overall confidence', 'Item type', 'How matched']:
        print(c, D[c].value_counts().to_dict())
    print(D['Independent sources with Ayurveda data (of 3)'].value_counts().to_dict())
    print('with verses', (D['Classical verses naming this food (count)'] > 0).sum())
    for c in ['Rasa: Ahara Guide vs sources', 'Virya: Ahara Guide vs sources']:
        print(c, D[c].value_counts().to_dict())
