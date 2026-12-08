"""Find classical verses that name each food, in four food chapters held in the user's own ayutexts database
(http://ayutexts.dharaonline.org) and, for English meaning, the Master Samhita database.
No property is read out of a verse automatically: a verse is attached as evidence and read by a person."""
import re, unicodedata
import pandas as pd
from common import fold

AYU = '/mnt/user-data/uploads/DataSets/samhita_related/ayutexts_extracted_data.xlsx'
MASTER = '/mnt/user-data/uploads/DataSets/samhita_related/english_menaing_samhitas/Master_Ayurvedic_Samhitas_English_Meaning_Database.csv'

CHAPTERS = [  # (label, book, chapter-name fragment, master-db book, master chapter number)
    ('Charaka Samhita, Sutrasthana 27 (Annapana Vidhi)', 'caraka samhitA', 'annapAnavidhyadhyAyaH', None, None),
    ('Sushruta Samhita, Sutrasthana 46 (Annapana Vidhi)', 'suCruta samhitA', 'annapAnavidhyadhyAyaH', 'Sushruta Samhita', 46),
    ('Ashtanga Hridaya, Sutrasthana 6 (Annasvarupa Vijnaniya)', 'aSTAGga hRdaya', 'annasvarUpavijJAnIyaH', 'Ashtanga Hridaya', 6),
    ('Ashtanga Sangraha, Sutrasthana (Annapana Vidhi)', 'aSTAGga saMgraha', 'annapAnavidhiH', None, None),
]

_HK = str.maketrans({'A': 'a', 'I': 'i', 'U': 'u', 'R': 'r', 'C': 's', 'S': 's', 'T': 't', 'D': 'd', 'N': 'n', 'G': 'n',
                     'J': 'n', 'M': 'm', 'H': '', 'L': 'l'})
STOP = {'dhanya', 'dhanyam', 'saka', 'shaka', 'phala', 'mula', 'mulam', 'patra', 'patram', 'pushpa', 'kanda', 'kandah',
        'bija', 'beeja', 'sama', 'mamsa', 'tail', 'taila', 'sarpi', 'kshira', 'jala', 'salila', 'rasa', 'kanda'}
ENDS = {'', 'm', 'n', 'sya', 'ena', 'ebhyo', 'ebhih', 'anam', 'ani', 'au', 'e', 'ayo', 'ayah', 'aya', 'ina', 'inam',
        'ini', 'ibhih', 'yah', 'ya', 'yam', 'o', 'ah', 'as', 'am', 'an', 'a', 'u', 'oh', 'nam', 'ni'}


def fold_hk(s):
    return str(s).translate(_HK).lower()


def stems_from(name):
    """IAST / plain-ASCII Sanskrit name -> folded stems (first word, plus the joined form)."""
    out = set()
    s = re.sub(r'\([^)]*\)', ' ', str(name or ''))
    for part in re.split(r'[,;/|]', s):
        w = [x for x in re.split(r'\s+', part.strip()) if x]
        if not w:
            continue
        f = [fold(x) for x in w]
        f = [re.sub(r'[^a-z]', '', x).replace('sh', 's').replace('ee', 'i').replace('oo', 'u').replace('aa', 'a') for x in f]
        f = [x for x in f if x]
        if not f:
            continue
        for cand in (f[0], ''.join(f)):
            c = re.sub(r'(ah|am|a|ih|ik|ika|aka)$', '', cand) if False else cand
            if cand.endswith('h'):
                cand = cand[:-1]
            if len(cand) >= 4 and cand not in STOP:
                out.add(cand)
    return out


def load_verses():
    d = pd.read_excel(AYU, sheet_name='Extracted Text')
    out = []
    for label, book, frag, mbook, mch in CHAPTERS:
        c = d[(d['Book Name'] == book) & (d['Chapter Name / Chapter Number'].astype(str).str.contains(frag, na=False))]
        for _, r in c.iterrows():
            lat = str(r['Original Text'] or '').split('\n')
            dev = str(r['Original Text (Devanagari)'] or '').split('\n')
            ok = len(lat) == len(dev)
            for i, ln in enumerate(lat):
                m = re.search(r'\|\|\s*(\d+)\s*\|\|\s*$', ln.strip())
                out.append(dict(text=label, verse=m.group(1) if m else '', latin=ln.strip(),
                                deva=dev[i].strip() if ok else '', row_verse=str(r['Verse / Sutra Number, if available']),
                                url=r['Page URL / Source URL'], aligned=ok))
    return pd.DataFrame(out)


def load_english():
    m = pd.read_csv(MASTER, low_memory=False)
    res = {}
    for label, book, frag, mbook, mch in CHAPTERS:
        if not mbook:
            continue
        x = m[(m.Book_Name == mbook) & (m.Chapter_Number.astype(str) == str(mch)) & (m.Section_Name.astype(str).str.contains('Sutra'))]
        if mbook == 'Ashtanga Hridaya':
            x = x[x.Chapter_Title.astype(str).str.contains('Annasvarupa', na=False)]
        rng = []
        for _, r in x.iterrows():
            s = str(r.Sloka_No)
            mm = re.match(r'^(\d+)(?:\s*-\s*(\d+))?$', s.strip())
            if mm:
                a = int(mm.group(1)); b = int(mm.group(2) or a)
                rng.append((a, b, str(r.English_Translation or ''), s))
        res[label] = rng
    return res


def english_for(rng, verse):
    try:
        v = int(verse)
    except Exception:
        return '', ''
    for a, b, t, s in rng:
        if a <= v <= b:
            return t, s
    return '', ''


def name_in_line(latin, stems):
    toks = re.split(r'[^A-Za-z]+', latin)
    hits = set()
    for t in toks:
        ft = fold_hk(t)
        for st in stems:
            if ft.startswith(st) and ft[len(st):] in ENDS:
                hits.add(st)
    return hits


def search(verses, stems):
    """-> list of (verse row, matched stems). Searches each line; a verse spans all lines with the same number."""
    out = []
    if not stems:
        return out
    for i, v in verses.iterrows():
        h = name_in_line(v['latin'], stems)
        if h:
            out.append((i, h))
    return out
