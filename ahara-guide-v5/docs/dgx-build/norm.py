"""Normalisers: turn free-text Ayurveda property strings from different sources into canonical term sets.
Every parser returns a tuple (set_of_terms, anomalies) so odd data is flagged and never silently dropped."""
import re
from common import fold

RASA = {'madhura': r'madhura|sweet|svadu', 'amla': r'amla|sour', 'lavana': r'lavana|salty|salt',
        'katu': r'katu|pungent', 'tikta': r'tikta|bitter', 'kashaya': r'kashaya|kasaya|tuvara|astringent'}
VIRYA = {'sheeta': r'sheeta|shita|sita|cold|cooling', 'ushna': r'ushna|usna|heating|hot',
         'anushna-asheeta': r'anushna|anusna|neither heating'}
VIPAKA = {'madhura': r'madhura|sweet', 'amla': r'amla|sour', 'katu': r'katu|pungent'}
GUNA = {'guru': r'guru|heavy', 'laghu': r'laghu|light', 'snigdha': r'snigdha|unctuous|oily',
        'ruksha': r'ruksha|ruksa|dry', 'tikshna': r'tikshna|tiksna|sharp', 'mridu': r'mridu|mrdu|soft',
        'sara': r'sara|spreading|mobile', 'picchila': r'picchila|slimy', 'vishada': r'vishada|visada|clear',
        'sthira': r'sthira|stable', 'manda': r'manda|slow', 'khara': r'khara|rough', 'kathina': r'kathina|hard',
        'slakshna': r'slakshna|slaksna|smooth', 'sukshma': r'sukshma|suksma|subtle', 'sthula': r'sthula|gross',
        'sandra': r'sandra|dense', 'drava': r'drava|liquid'}


def _clean(s):
    s = fold(s)
    s = re.sub(r'->\s*ref:[^)|]*', ' ', s)      # drop "-> ref: X" annotations
    s = re.sub(r'\(ref:[^)]*\)', ' ', s)
    return s


def refs_of(s):
    out = []
    for m in re.findall(r'ref:\s*([^)|]+)', str(s or '')):
        for p in m.split(','):
            p = p.strip()
            if p and p not in out:
                out.append(p)
    return out


def terms(s, vocab, skip=()):
    if s is None or str(s).strip() in ('', 'nan'):
        return set()
    t = _clean(s)
    got = set()
    for canon, rx in vocab.items():
        if canon in skip:
            continue
        if re.search(r'(?<![a-z])(?:%s)(?![a-z])' % rx, t):
            got.add(canon)
    return got


def rasa(s): return terms(s, RASA)
def virya(s): return terms(s, VIRYA)
def vipaka(s): return terms(s, VIPAKA)
def guna(s): return terms(s, GUNA)


def virya_anomaly(s):
    """virya field that carries a taste word (seen in the Pathya-Apathya text: 'Cold (Sheeta) and Pungent (Katu)')."""
    t = _clean(s)
    return bool(re.search(r'katu|pungent|madhura|sweet|amla|sour', t)) and bool(re.search(r'sheeta|shita|sita|cold|ushna|usna', t))


ARROW = {'down': 'decreases', 'up': 'increases', 'zero': 'no effect'}
DOSHAS = ('vata', 'pitta', 'kapha')
_DOWN = r'reduc|decreas|pacif|balanc|lower|alleviat|shamaka|hara|ghna|shamana|reducing'
_UP = r'increas|aggravat|provok|vardhaka|prakopa|raises|raising'


def dosha_from_im1(s):
    """'Vāta Decreasing Pitta Increasing Kapha Unaffected (ref: X)' -> {'vata':'down',...}"""
    out = {}
    t = fold(re.sub(r'\(ref:[^)]*\)', ' ', str(s or '')))
    for d, w in re.findall(r'(vata|pitta|kapha)\s+(decreasing|increasing|unaffected)', t):
        out[d] = {'decreasing': 'down', 'increasing': 'up', 'unaffected': 'zero'}[w]
    return out


def dosha_from_ed(s):
    """'VataKapha shamaka', 'TriDosha shamaka', 'Pitta shamaka'."""
    t = fold(s).replace(' ', '')
    out = {}
    if not t:
        return out
    if 'tridosha' in t:
        return {d: 'down' for d in DOSHAS}
    for d in DOSHAS:
        if d in t:
            out[d] = 'down' if 'shamaka' in t else ('up' if re.search(_UP, t) else '')
    return {k: v for k, v in out.items() if v}


def dosha_from_text(s):
    """Free text such as 'Reduces Kapha & Pitta', 'Kapha reducing; May increase Vata'."""
    out = {}
    t = fold(s)
    for seg in re.split(r'[;,]|\bbut\b', t):
        ds = re.findall(r'vata|pitta|kapha', seg)
        if not ds:
            continue
        if re.search(_UP, seg):
            dirn = 'up'
        elif re.search(_DOWN, seg):
            dirn = 'down'
        else:
            continue
        for d in ds:
            out.setdefault(d, dirn)
    return out


def dosha_from_app(v, p, k):
    m = {'pacified': 'down', 'increased': 'up', 'neutral': 'zero'}
    out = {}
    for d, w in zip(DOSHAS, (v, p, k)):
        w = str(w or '').strip().lower()
        if w in m:
            out[d] = m[w]
    return out


SYM = {'down': 'decreases', 'up': 'increases', 'zero': 'no effect'}


def dosha_str(d):
    if not d:
        return ''
    return '; '.join('%s %s' % (k.capitalize(), SYM[d[k]]) for k in DOSHAS if k in d)


def fmt(t):
    return ', '.join(sorted(t)) if t else ''


def compare(sets):
    """sets: dict source -> set of terms (only sources that state something).
    Returns (status, common, union, detail)."""
    have = {k: v for k, v in sets.items() if v}
    if not have:
        return 'No source', set(), set(), ''
    vals = list(have.values())
    union = set().union(*vals)
    common = set(vals[0]).intersection(*vals[1:]) if len(vals) > 1 else set(vals[0])
    if len(have) == 1:
        return 'Single source', set(vals[0]), union, ''
    if all(v == vals[0] for v in vals):
        return 'Agree (%d sources)' % len(have), common, union, ''
    if common and any(v == common for v in vals):
        return 'Partial (one is a subset)', common, union, ''
    if common:
        return 'Partial (overlap)', common, union, ''
    return 'CONFLICT', common, union, ''


def compare_dosha(dicts):
    have = {k: v for k, v in dicts.items() if v}
    if not have:
        return 'No source', {}
    if len(have) == 1:
        return 'Single source', next(iter(have.values()))
    # compare only the doshas both sources state
    conflict = False
    partial = False
    keys = set().union(*[set(v) for v in have.values()])
    consensus = {}
    for d in keys:
        vs = [v[d] for v in have.values() if d in v]
        if len(set(vs)) > 1:
            conflict = True
        elif len(vs) == len(have):
            consensus[d] = vs[0]
        else:
            partial = True
            consensus[d] = vs[0]
    if conflict:
        return 'CONFLICT', consensus
    if partial:
        return 'Partial (not all sources state every dosha)', consensus
    return 'Agree (%d sources)' % len(have), consensus


def suggest(sets):
    """Majority of independent sources, exact set equality. Returns (set, basis)."""
    have = [frozenset(v) for v in sets.values() if v]
    if not have:
        return set(), 'No source'
    if len(have) == 1:
        return set(have[0]), 'Single source: verify'
    from collections import Counter
    c = Counter(have).most_common()
    top, n = c[0]
    if n == len(have):
        return set(top), 'All %d sources agree' % n
    if n >= 2 and (len(c) == 1 or c[1][1] < n):
        return set(top), '%d of %d sources agree; %d differ' % (n, len(have), len(have) - n)
    return set(), 'Unresolved: sources disagree, check the Samhita/Nighantu'


def suggest_dosha(dicts):
    have = [v for v in dicts.values() if v]
    if not have:
        return {}, 'No source'
    if len(have) == 1:
        return dict(have[0]), 'Single source: verify'
    out = {}; unres = []
    for d in DOSHAS:
        vs = [v[d] for v in have if d in v]
        if not vs:
            continue
        from collections import Counter
        c = Counter(vs).most_common()
        if len(vs) == 1:
            out[d] = vs[0]
        elif c[0][1] >= 2 and (len(c) == 1 or c[1][1] < c[0][1]):
            out[d] = c[0][0]
        else:
            unres.append(d.capitalize())
    basis = 'Majority per dosha' + ('; unresolved: ' + ', '.join(unres) if unres else '')
    return out, basis
