"""Match each food in the target vargas to records in e-Dravya, im1 (ingredient list with nighantu references)
and RasaPanchaka. Matching ladder (the rung used is written into the sheet):
  1 ENVIS accepted name   2 IFCT botanical name   3 food-name match (curated list, shown as such)
Each rung is tried directly and through the synonym lists in the im1 'other_names' column."""
import re, json
from collections import defaultdict
from common import *
import rules as R

sel, im1, rp, ed = load()

# curated food-name matches for foods whose IFCT row carries no botanical name. Only species that exist in the
# source sheets are listed; the sheet flags every one of these as "food-name match".
NAME_MAP = {
    'A016': 'panicum sumatrense', 'A509': 'oryza sativa', 'A514': 'fagopyrum esculentum', 'A512': 'nigella sativa',
    'A503': 'zea mays', 'A505': 'oryza sativa', 'A504': 'cicer arietinum', 'B500': 'cicer arietinum',
    'B509': 'cicer arietinum', 'B511': 'cicer arietinum', 'B503': 'glycine max', 'B508': 'glycine max',
    'B506': 'glycine max', 'UNR-SOYA-CHUNKS': 'glycine max', 'UNR-ING-105': 'glycine max',
    'UNR-FOXTAIL-MILLET': 'setaria italica', 'UNR-KODO-MILLET': 'paspalum scrobiculatum',
    'UNR-BARNYARD-MILLET': 'echinochloa frumentacea', 'UNR-LENTIL': 'lens culinaris', 'UNR-ING-101': 'lens culinaris',
    'D503': 'zea mays', 'D502': 'solanum lycopersicum', 'F500': 'beta vulgaris', 'F501': 'brassica rapa',
    'D501': 'allium fistulosum', 'A508': 'avena sativa', 'A510': 'triticum aestivum', 'G554': 'zingiber officinale',
    'D504': 'olea europaea', 'G019': 'ferula foetida', 'D507': 'olea europaea', 'B505': 'arachis hypogaea', 'B504': 'arachis hypogaea',
}
# plant-name synonyms that neither ENVIS nor im1 lists, each independently checkable (POWO / ENVIS):
EXTRA_SYN = {'nelumbium nelumbo': 'nelumbo nucifera', 'lycopersicon esculentum': 'solanum lycopersicum',
             'panicum miliare': 'panicum sumatrense', 'dacus carota': 'daucus carota',
             'zinziber officinale': 'zingiber officinale', 'ipomoes batatas': 'ipomoea batatas',
             'dolicus biflorus': 'macrotyloma uniflorum', 'sorghum vulgare': 'sorghum bicolor',
             'pennisetum typhoideum': 'pennisetum glaucum', 'phaseolus mungo': 'vigna mungo',
             'phaseolus aureus': 'vigna radiata', 'lagenaria vulgaris': 'lagenaria siceraria',
             'cyamopsis tetragonobola': 'cyamopsis tetragonoloba', 'amaranthus gangeticus': 'amaranthus tricolor',
             'colocasia anti-quorum': 'colocasia esculenta', 'colocasia antiquorum': 'colocasia esculenta',
             'vigna catjang': 'vigna unguiculata', 'amorphophallus campanulatus': 'amorphophallus paeoniifolius',
             'amorphophallus companulatus': 'amorphophallus paeoniifolius', 'brassica rupa': 'brassica rapa', 'cajanus indicus': 'cajanus cajan', 'dolichos biflorus': 'macrotyloma uniflorum'}
_rev = defaultdict(set)
for _k, _t in EXTRA_SYN.items():
    _rev[_t].add(_k)


def keys_of(other):
    out = set()
    for part in str(other or '').split('|'):
        k = sp(part.strip())
        if k:
            out.add(k)
    return out


# index im1 by accepted key and by synonym
im_by = defaultdict(list); im_syn = defaultdict(set)
for i, x in im1.iterrows():
    k = x.k
    if k:
        im_by[k].append(i)
    for s in keys_of(x.other_names):
        im_by[s].append(i) if False else None
        im_syn[k].add(s) if k else None
syn_to_acc = defaultdict(set)
for k, ss in im_syn.items():
    for s in ss:
        syn_to_acc[s].add(k)
rp_by = defaultdict(list)
for i, x in rp.iterrows():
    if x.k:
        rp_by[x.k].append(i)
ed_by = defaultdict(list)
for i, x in ed.iterrows():
    if x.k:
        ed_by[x.k].append(i)


def expand(k):
    """species key -> set of equivalent keys (itself, im1 accepted names it is a synonym of, synonyms of itself, curated)."""
    out = {k}
    out |= syn_to_acc.get(k, set())
    out |= im_syn.get(k, set())
    if k in EXTRA_SYN:
        t = EXTRA_SYN[k]
        out.add(t); out |= im_syn.get(t, set()); out |= _rev.get(t, set())
    if k in _rev:
        out |= _rev[k]
    return {x for x in out if x}


def lookup(k):
    """Per source: exact species key (plus hand-made synonym) first; im1 synonym lists are used only when a source has no exact row."""
    direct = {k}
    if k in EXTRA_SYN:
        direct.add(EXTRA_SYN[k])
    if k in _rev:
        direct |= _rev[k]
    wide = expand(k)
    def pick(by, allow_wide):
        a = sorted({i for kk in direct for i in by.get(kk, [])})
        if a or not allow_wide:
            return a, 'exact'
        b = sorted({i for kk in wide for i in by.get(kk, [])})
        return b, 'synonym'
    # im1 may fall back to its own synonym lists; e-Dravya and RasaPanchaka match on the species or a hand-made synonym only,
    # because the im1 synonym lists link some different species (for example cabbage and mustard)
    im, h1 = pick(im_by, True); rr, h2 = pick(rp_by, False); ee, h3 = pick(ed_by, False)
    return wide, im, rr, ee, (h1, h2, h3)


def match_all():
    res = {}
    for r in sel:
        c = r['code']
        ev = r.get('ev') or {}
        cands = []
        if ev.get('a'):
            cands.append((sp(ev['a']), 'ENVIS accepted name'))
        if sp(r['botanical']):
            cands.append((sp(r['botanical']), 'IFCT botanical name'))
        if c in NAME_MAP:
            cands.append((NAME_MAP[c], 'food-name match (curated)'))
        got = None
        for k, how in cands:
            ks, im, rr, ee, hows = lookup(k)
            if im or rr or ee:
                got = dict(key=k, how=how, keys=sorted(ks), im=im, rp=rr, ed=ee, via=hows)
                break
        if not got and not R.blocked(r['varga'], r['english']):
            spec = R.find(r['varga'], r['english'], c)
            if spec:
                ims = sorted({i for n in spec.get('im', []) for i in im1.index[im1.ingredient_id == n]})
                rrs = sorted({i for n in spec.get('rp', []) for i in rp.index[rp['Ingredient Name'] == n]})
                ees = []
                if spec.get('sp'):
                    ks, im2, rr2, ee2, _h = lookup(spec['sp']); ims = ims or im2; rrs = rrs or rr2; ees = ee2
                if ims or rrs or ees:
                    got = dict(key=spec.get('sp', ''), how='food-name match (curated)', keys=[], im=ims, rp=rrs, ed=ees, via=('rule', 'rule', 'rule'), rule=spec)
        if not got:
            got = dict(key=cands[0][0] if cands else '', how='no match', keys=[], im=[], rp=[], ed=[], via=('', '', ''))
        res[c] = got
    return res


if __name__ == '__main__':
    M = match_all()
    n = len(sel)
    print('foods', n, '| any source', sum(1 for m in M.values() if m['im'] or m['rp'] or m['ed']),
          '| im1', sum(1 for m in M.values() if m['im']), '| rp', sum(1 for m in M.values() if m['rp']),
          '| ed', sum(1 for m in M.values() if m['ed']))
    from collections import Counter
    print(Counter(m['how'] for m in M.values()))
    for r in sel:
        m = M[r['code']]
        if m['how'] == 'no match':
            print('NOMATCH', r['code'], r['english'], '|', r['botanical'], '|', (r.get('ev') or {}).get('a'))
