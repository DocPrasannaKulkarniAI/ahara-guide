"""Build assets/data/dgx.js from the all-vargas workbook build (/tmp/D.pkl). Only text that is in the workbook is carried over."""
import pandas as pd, json, re
D = pd.read_pickle('/tmp/D.pkl')
def s(v):
    return '' if v is None or (isinstance(v, float) and pd.isna(v)) else str(v).strip()
def terms(x):
    x = s(x)
    return x
PROPS = [('rasa', 'Rasa'), ('guna', 'Guna'), ('virya', 'Virya'), ('vipaka', 'Vipaka')]
out = {}
for _, r in D.iterrows():
    n = int(r['Independent sources with Ayurveda data (of 3)'])
    rec = {'t': s(r['Item type']), 'n': n, 'cf': s(r['Overall confidence'])}
    if s(r['Match level']): rec['ml'] = s(r['Match level'])
    if s(r['Match note']): rec['mn'] = s(r['Match note'])
    if s(r['How matched']) and s(r['How matched']) != 'no match': rec['hm'] = s(r['How matched'])
    src = {}
    if s(r['e-Dravya entry']): src['ed'] = s(r['e-Dravya entry'])
    if s(r['im1 row (id, plant part)']): src['im'] = s(r['im1 row (id, plant part)'])
    if s(r['RasaPanchaka row']): src['rp'] = s(r['RasaPanchaka row'])
    if src: rec['s'] = src
    if n:
        p = {}
        for k, L in PROPS:
            p[k] = [s(r[f'{L}: e-Dravya']), s(r[f'{L}: im1']), s(r[f'{L}: RasaPanchaka']), s(r[f'{L}: status']), s(r[f'{L}: suggested value']),
                    s(r[f'{L}: suggestion basis']), s(r[f'{L}: common to all sources']), s(r[f'{L}: Ahara Guide vs sources']), s(r[f'{L}: im1 reference'])]
        L = 'Dosha effect'
        p['dosha'] = [s(r[f'{L}: e-Dravya']), s(r[f'{L}: im1']), s(r[f'{L}: RasaPanchaka (read from karma text)']), s(r[f'{L}: status']), s(r[f'{L}: suggested value']),
                      s(r[f'{L}: suggestion basis']), s(r[f'{L}: common to sources']), s(r[f'{L}: Ahara Guide vs sources']), s(r[f'{L}: im1 reference'])]
        rec['p'] = p
        k = [s(r['Karma: e-Dravya']), s(r['Karma: im1'])[:300], s(r['Karma: RasaPanchaka']), s(r['Karma: im1 reference'])]
        if any(k): rec['k'] = k
    if s(r['Classical verse locators (name match, read the passage)']): rec['v'] = s(r['Classical verse locators (name match, read the passage)'])
    if s(r['Flags']): rec['fl'] = s(r['Flags'])
    out[s(r['Code'])] = rec
meta = {'ver': 'Food_Guide_Dravyaguna_All_Vargas_v1', 'date': '08/12/2026', 'n': len(out), 'withSource': sum(1 for v in out.values() if v['n'])}
js = 'window.DP_DGX=' + json.dumps({'meta': meta, 'f': out}, ensure_ascii=False, separators=(',', ':')) + ';\n'
js = re.sub('[–—]', '-', js)
open('/mnt/user-data/outputs/ahara-guide-v5/public/assets/data/dgx.js', 'w').write(js)
print(len(js), meta)
