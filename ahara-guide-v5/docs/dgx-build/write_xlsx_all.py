import pandas as pd, re
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

D = pd.read_pickle('/tmp/D.pkl'); EV = pd.read_pickle('/tmp/EV.pkl')
OUT = '/mnt/user-data/outputs/Food_Guide_Dravyaguna_All_Vargas_v1.xlsx'
F = 'Arial'
wb = Workbook()

# ---------------------------------------------------------------- Food_Data
ws = wb.active; ws.title = 'Food_Data'
cols = list(D.columns)
GROUPS = [('Identity', ['Code', 'Food (English)', 'Ahara varga', 'Varga assignment', 'IFCT food group', 'Item type'], 'D9E2F3'),
          ('Names and matching', ['Sanskrit name in Ahara Guide', 'Sanskrit names in source sheets', 'Botanical name (IFCT)', 'Accepted name (ENVIS)',
                                  'Species used for matching', 'How matched', 'Match level', 'Match note', 'e-Dravya entry', 'im1 row (id, plant part)', 'im1 other rows for species',
                                  'RasaPanchaka row'], 'E2EFDA'),
          ('Coverage and classical verses', ['Independent sources with Ayurveda data (of 3)', 'Classical verses naming this food (count)',
                                             'Classical verse locators (name match, read the passage)', 'Overall confidence'], 'FFF2CC')]
for lab, tint in (('Rasa', 'FCE4D6'), ('Guna', 'DDEBF7'), ('Virya', 'FFF2CC'), ('Vipaka', 'E2EFDA'), ('Dosha effect', 'EDEDED')):
    GROUPS.append((lab, [c for c in cols if c.startswith(lab + ':')], tint))
GROUPS.append(('Karma and use', [c for c in cols if c.startswith('Karma:') or c.startswith('im1:')], 'FFE699'))
GROUPS.append(('Ahara Guide basis and flags', ['Ahara Guide basis for its values', 'Flags'], 'D9D9D9'))
order = []; tint_of = {}; grp_of = {}
for g, cs, t in GROUPS:
    for c in cs:
        if c in cols and c not in order:
            order.append(c); tint_of[c] = t; grp_of[c] = g
assert set(order) == set(cols), set(cols) ^ set(order)
D = D[order]
thin = Side(style='thin', color='BFBFBF')
# row 1 group band, row 2 headers
c0 = 1
for g, cs, t in GROUPS:
    cs = [c for c in cs if c in order]
    if not cs: continue
    a = order.index(cs[0]) + 1; b = order.index(cs[-1]) + 1
    ws.cell(1, a, g)
    if b > a: ws.merge_cells(start_row=1, start_column=a, end_row=1, end_column=b)
    for k in range(a, b + 1):
        ws.cell(1, k).fill = PatternFill('solid', fgColor=t)
    ws.cell(1, a).font = Font(name=F, bold=True, size=11); ws.cell(1, a).alignment = Alignment(horizontal='left')
for j, c in enumerate(order, 1):
    h = ws.cell(2, j, c); h.font = Font(name=F, bold=True, size=10); h.fill = PatternFill('solid', fgColor=tint_of[c])
    h.alignment = Alignment(wrap_text=True, vertical='center'); h.border = Border(bottom=Side(style='medium'), left=thin, right=thin)
ws.row_dimensions[2].height = 54
FILL = {'CONFLICT': 'F4B6B6', 'Agree': 'C6E0B4', 'Partial': 'FFE699', 'Single': 'FFF2CC', 'No source': 'E7E6E6',
        'DIFFERS': 'F4B6B6', 'Source has': 'FFE699', 'Matches': 'C6E0B4', 'Within': 'DDEBF7'}
for i, row in enumerate(D.itertuples(index=False), 3):
    for j, v in enumerate(row, 1):
        c = ws.cell(i, j, None if (isinstance(v, float) and pd.isna(v)) or v == '' else v)
        c.font = Font(name=F, size=9)
        name = order[j - 1]
        if name.endswith(('status', 'vs sources', 'confidence')) and isinstance(v, str):
            for k, col in FILL.items():
                if v.startswith(k) or (k == 'High' and False):
                    c.fill = PatternFill('solid', fgColor=col); break
            if name == 'Overall confidence':
                c.fill = PatternFill('solid', fgColor={'High': 'C6E0B4', 'Medium': 'FFE699', 'Low': 'F8CBAD', 'None': 'E7E6E6'}.get(v, 'FFFFFF'))
widths = {'Code': 9, 'Food (English)': 34, 'Ahara varga': 18, 'Varga assignment': 16, 'IFCT food group': 18, 'Item type': 20}
for j, c in enumerate(order, 1):
    w = widths.get(c)
    if w is None:
        if c.endswith(('status', 'vs sources', 'suggestion basis')): w = 22
        elif 'reference' in c or c.startswith('Karma') or c.startswith('im1:') or c in ('Flags', 'Ahara Guide basis for its values', 'Classical verse locators (name match, read the passage)'): w = 34
        elif c.startswith('Dosha'): w = 24
        else: w = 16
    ws.column_dimensions[get_column_letter(j)].width = w
ws.freeze_panes = 'C3'
ws.auto_filter.ref = 'A2:%s%d' % (get_column_letter(len(order)), len(D) + 2)

# ---------------------------------------------------------------- Classical_Passages
wp = wb.create_sheet('Classical_Passages')
ecols = list(EV.columns)
for j, c in enumerate(ecols, 1):
    h = wp.cell(1, j, c); h.font = Font(name=F, bold=True, size=10); h.fill = PatternFill('solid', fgColor='D9E2F3'); h.alignment = Alignment(wrap_text=True, vertical='center')
EV = EV.sort_values(['Code', 'Text', 'Verse'])
for i, row in enumerate(EV.itertuples(index=False), 2):
    for j, v in enumerate(row, 1):
        c = wp.cell(i, j, None if isinstance(v, float) and pd.isna(v) else v); c.font = Font(name=F, size=9)
        c.alignment = Alignment(wrap_text=True, vertical='top')
for j, c in enumerate(ecols, 1):
    wp.column_dimensions[get_column_letter(j)].width = {'Code': 9, 'Food': 26, 'Text': 30, 'Verse': 7, 'Name matched (folded stem)': 14, 'Name taken from': 26, 'Master database verse range': 12, 'Source page': 30}.get(c, 48)
wp.freeze_panes = 'C2'; wp.auto_filter.ref = 'A1:%s%d' % (get_column_letter(len(ecols)), len(EV) + 1)

# ---------------------------------------------------------------- README
wr = wb.create_sheet('README', 0)
n = len(D)
vc = D['Ahara varga'].value_counts()
def cnt(col, val): return int((D[col] == val).sum())
def cstart(col, val): return int(D[col].astype(str).str.startswith(val).sum())
anysrc = int((D['Independent sources with Ayurveda data (of 3)'] > 0).sum())
whole = D[D['Item type'] == 'Whole plant food']
NV = ['Shooka-dhanya varga', 'Shami-dhanya varga', 'Mamsa varga', 'Shaka varga', 'Harita varga', 'Phala varga', 'Madya varga', 'Jala varga', 'Gorasa (Ksheera) varga', 'Ikshu varga', 'Kritanna varga', 'Aharopayogi varga']
whole_none = whole[whole['Independent sources with Ayurveda data (of 3)'] == 0]
L = []  # (style, col A, col B)
def H(t): L.append(('h', t, ''))
def P(a, b=''): L.append(('p', a, b))
def T(a, b): L.append(('t', a, b))
L.append(('title', 'Food Guide: dravyaguna sheet for all 12 Ahara vargas (version 1)', ''))
P('Prepared on 08/12/2026 from the Ahara Guide v4 food database (Food Guide tab) and the source files listed below. All values are shown with their source beside them. No property value and no verse text was filled in from memory. A short hand-made list of botanical synonyms and food-name matches was used for matching only; it is listed in section 4 and every use is flagged.')
H('1. What this workbook is')
P('Purpose', 'A per-food reference sheet of rasa, guna, virya, vipaka, dosha effect and karma for every food in the Food Guide tab of the Ahara Guide (all 814 foods, all 12 classical vargas), drawn from several independent sources side by side, so that agreement and conflict can be seen at once. Each food stays in the varga the Ahara Guide gives it. The sheet is a documentary reference: animal foods are listed because the classical food chapters list them, and their presence is not a recommendation.')
P('Why this holds more than the earlier 101 records', 'The earlier Food Guide used only the e-Dravya sheet (286 dravyas) and matched it on the IFCT botanical name. Many IFCT names are outdated synonyms (Phaseolus mungo for Vigna mungo, Lycopersicon esculentum for Solanum lycopersicum), and animal, dairy, oil and prepared foods have no botanical name at all, so most foods found no record. This version matches plants on the ENVIS accepted name and on synonym lists, matches non-plant foods through a short curated list of named source rows (section 4), and adds two further property sources and four classical food chapters.')
P('Sheets', 'README (this sheet); Food_Data (one row per food, %d rows); Classical_Passages (verse text for every classical verse that names a food, %d rows).' % (n, len(EV)))
H('2. Scope: which foods')
P('Varga names used', 'The twelve vargas follow the food chapters of the Samhitas (Charaka Samhita Sutrasthana 27, Annapana Vidhi, and the parallel chapters named in section 3): Shooka-dhanya (cereals and millets with husk); Shami-dhanya, also called Shimbi-dhanya (pulses and pod grains); Mamsa (animal flesh, fish and eggs); Shaka (vegetables, roots, tubers, leafy greens, mushrooms); Harita (salad greens and fresh pungent roots); Phala (fruits, nuts and seeds); Madya (fermented and alcoholic drinks); Jala (waters); Gorasa or Ksheera (milk and milk products); Ikshu (sugarcane products, honey and sweeteners); Kritanna (cooked and prepared foods); Aharopayogi (accessories of food: oils, salts, spices, condiments, additives). Each food keeps the varga already assigned in the Ahara Guide; column "Varga assignment" says whether that came from a classical name or only from the IFCT food group (approximate).')
for k in NV:
    sub = D[D['Ahara varga'] == k]
    T('   ' + k, '%d foods | %d linked to at least one source | %d with two or more sources | %d named in a classical verse' % (len(sub), int((sub['Independent sources with Ayurveda data (of 3)'] > 0).sum()), int((sub['Independent sources with Ayurveda data (of 3)'] > 1).sum()), int((sub['Classical verses naming this food (count)'] > 0).sum())))
T('   Total foods', str(n))
for it, cn in D['Item type'].value_counts().items():
    T('   Item type: ' + it, str(cn))
H('3. Sources used')
SRC = [
 ('S1 e-Dravya', 'e-Dravya_Data_17_5_22.xlsx, sheet DG_Data_corrections, 286 dravyas: guna, rasa, virya, vipaka, doshaghnata and up to 21 karmas. Folder diet_prakruti.'),
 ('S2 im1', 'RasaPanchaka_nutrition_datasets.xlsx, sheet im1 (one row per plant part, animal product, liquid or mineral): taste, guna, virya, vipaka, doshic effect, karma, pathya, with a reference named inside the cell (Bhavaprakasha, Raja Nighantu, Kaiyadeva Nighantu, Madanapala Nighantu, Dhanvantari Nighantu, Priya Nighantu, Siddhamantra, Dravyaguna Vijnana, Charaka Samhita and others). The cell reference is copied to the "im1 reference" columns. A value with no reference in its cell has none recorded in the file. Folder DataSets.'),
 ('S3 RasaPanchaka', 'RasaPanchaka_nutrition_datasets.xlsx, sheet ingredients (174 foods, including dairy products, dry fruits, spices and masalas): rasa, guna, virya, vipaka and karma text. Dosha effect is read from the karma text where it states one.'),
 ('S4 Ahara Guide now', 'The value held in the Ahara Guide v4 database. It is shown for comparison and is not counted as an independent source, because its values were themselves taken from the Pathya-Apathya book, RasaPanchaka and e-Dravya. Its own basis text is in the last columns.'),
 ('S5 Classical verses', 'ayutexts_extracted_data.xlsx (ayutexts.dharaonline.org): Charaka Samhita Sutrasthana 27, Sushruta Samhita Sutrasthana 46, Ashtanga Hridaya Sutrasthana 6 and Ashtanga Sangraha Annapana Vidhi, with Devanagari verse text. English meaning for Sushruta Su 46 and Ashtanga Hridaya Su 6 is added from Master_Ayurvedic_Samhitas_English_Meaning_Database where its verse numbers allow. Folder DataSets/samhita_related.'),
 ('S6 ENVIS', 'envis.frlht.org plant pages (FRLHT): accepted botanical name and synonyms. A test page (Oryza sativa) carries names, family, habit and distribution but no rasa or guna, so ENVIS is used for naming only.'),
]
for a, b in SRC: P(a, b)
P('Not reached', 'The Dravya Sheet.xlsx workbook in DataSets holds a template row for one dravya (Agaru) and no food data, so it contributed nothing. The Ayurvedic Pharmacopoeia of India, IFCT and online Nighantu texts were not read for this version.')
H('4. How a food is matched to a source')
P('Plants: order tried', '1) ENVIS accepted name; 2) IFCT botanical name; 3) a curated food-name match, used only where the IFCT row has no botanical name or its name is not in any source. A match counts if the species, or one of its listed synonyms, appears in the source row. The rung used is written in "How matched". Foods matched on the food name carry a flag and should be confirmed.')
P('Animal, dairy, oil, spice and drink foods', 'These have no botanical name, so each was linked by a written rule (rules.py in the build folder) that names the exact source row: an im1 ingredient id, or a RasaPanchaka ingredient name. Every such link carries a "Match level": Same food (the source row is for this food, for example Honey, Goat milk, Coconut oil); Species-level (the source describes the animal or plant in general, and cut, part or preparation is not distinguished, for example Goat leg and Goat chops both point to the im1 Mutton row); Class-level general row (no species-specific source exists, so the general row is shown, for example the im1 Fish (General) row for every finfish, and the im1 Cheese (General) row for every cheese type); Plant-level row used for a processed food (for example tea or coffee powder, which show the plant leaf or seed). Class-level values are a general classical statement about the class and must not be read as a property of the particular species.')
P('Deliberately left blank', 'Organs and offal (brain, heart, liver, kidney, lungs, spleen, tongue, tripe, testis, intestine, gizzard), processed or prepared meat and egg items (bacon, ham, salami, sausage, mince, omelette, egg white, egg yolk, soup, dried and fermented fish), and animals that have no row in the sources (rabbit, duck, turkey, emu, guinea fowl, calf, mithun, lamb, prawn, squid, clam, octopus, lobster, oyster, quail) get no source link, because the sources describe the animal flesh in general and linking them would be a guess. Their rows stay in the sheet, marked "No source row". Likewise sugars other than jaggery and sugarcane, margarine, vanaspati, olive, palm, groundnut, soyabean, cottonseed and rice bran oils, baking powder, gelatine, yeast, agar, sauces and most prepared foods have no source row.')
import match as _M
P('Hand-made matching lists', 'Botanical synonyms added by hand (old IFCT spelling = current name): ' + '; '.join('%s = %s' % (k.capitalize(), v) for k, v in _M.EXTRA_SYN.items()) + '. Food-name matches (species taken from the food name; flagged in the sheet): ' + '; '.join('%s = %s' % (k, v) for k, v in _M.NAME_MAP.items()) + '. These are matching aids only and should be checked against POWO or ENVIS by a botanist before any publication.')
P('Several source rows for one species', 'im1 has one row per plant part, so the row whose part fits the food is taken (grain or seed for dhanya, leaf for greens, root or tuber for roots, fruit otherwise); ties go to the row with more filled properties. The other im1 row ids stay listed. e-Dravya and RasaPanchaka rows are chosen by the closest name.')
P('e-Dravya part caution', 'An e-Dravya entry describes the dravya as used in the Samhitas, usually its officinal part (for example Rajika is mustard seed). It is applied to every food of the same species, so for leaves, shoots and other parts the values may belong to a different part. im1 rows are chosen by plant part and do not have this problem.')
P('Processed foods', 'For flour, pasta, tofu, pickles, juices, tea, coffee and similar, the value of the base dravya is shown and the row is flagged. It describes the base plant, not the preparation.')
H('5. Reading the comparison columns')
P('Terms', 'Each property is reduced to standard terms (madhura, amla, lavana, katu, tikta, kashaya; guru, laghu, snigdha, ruksha and the other gunas; sheeta, ushna; madhura, amla, katu for vipaka) so that "Sweet (madhura)" and "Madhura" compare equal. Tuvara is read as kashaya. Sheeta and ushna are not compared as gunas.')
P('Status', 'Agree (n sources): every source that states the property gives the same terms. Partial: the sources overlap but one lists more terms than another. CONFLICT: the sources share no term, or give opposite effects for the same dosha. Single source: only one source states it. No source: none does.')
P('Common to all sources', 'The terms every source states. This is the safest core.')
P('Suggested value and basis', 'The value given by the majority of independent sources (exact match) with the count shown. A single-source value is marked "verify". Where the sources disagree with no majority the cell is left blank and the basis reads "Unresolved". A suggestion is a statistical convenience, not a ruling: classical judgement stays with the reader.')
P('Ahara Guide vs sources', 'Matches a source; Within range of sources; DIFFERS from all sources; Source has value, Ahara Guide blank; No source; Blank in both.')
P('Overall confidence', 'High: two or more sources and at least three properties in full agreement and no conflict. Medium: two or more sources and at least one property in full agreement. Low: otherwise. None: no source row found.')
P('Classical verse locators', 'A verse is listed when a Sanskrit name of the food (the matched e-Dravya entry where there is one; otherwise the Sanskrit name held in the Ahara Guide, marked "name from Ahara Guide only" because that name has not been checked against the species. im1 names were tried and dropped because they produced false hits such as adjectives) occurs in it as a whole word, after removing diacritics. This is a name match only. The verse and the verse that follows are given in Classical_Passages so a reader can confirm the plant and the property. The classical texts usually state properties for a group of grains or vegetables in the verse after the names, so no property was read out of a verse by program. Short or shared names (for example masa, which also folds to the word for month) can produce a wrong hit, so check the passage before relying on it.')
H('6. Results in version 1')
T('Foods linked to at least one source with Ayurveda data', '%d of %d' % (anysrc, n))
for k in ('Independent sources with Ayurveda data (of 3)',):
    for v in (3, 2, 1, 0):
        T('   foods with %d of 3 sources' % v, str(int((D[k] == v).sum())))
T('Foods with at least one classical verse naming them', str(int((D['Classical verses naming this food (count)'] > 0).sum())))
for lab in ('Rasa', 'Guna', 'Virya', 'Vipaka', 'Dosha effect'):
    s = D[lab + ': status']
    T('%s: agree / partial / conflict / single / none' % lab,
      '%d / %d / %d / %d / %d' % (s.str.startswith('Agree').sum(), s.str.startswith('Partial').sum(), (s == 'CONFLICT').sum(), (s == 'Single source').sum(), (s == 'No source').sum()))
for lab in ('Rasa', 'Guna', 'Virya', 'Vipaka'):
    s = D[lab + ': Ahara Guide vs sources']
    T('%s in Ahara Guide: matches or within range / differs from all sources / blank but a source has it' % lab,
      '%d / %d / %d' % (s.isin(['Matches a source', 'Within range of sources']).sum(), s.str.startswith('DIFFERS').sum(), s.str.startswith('Source has').sum()))
H('7. Known limits and open items')
P('Foods with no source row', '%d of %d foods found no row in any source sheet (%d whole plant foods, the rest animal organs, processed or prepared foods, additives and placeholders). They are left blank, not inferred. Filter column "Independent sources with Ayurveda data" = 0 to list them. Whole plant foods with no source: %s.' % (int((D['Independent sources with Ayurveda data (of 3)'] == 0).sum()), n, len(whole_none), '; '.join(whole_none['Food (English)'].str.replace(r'\s*\(.*?\)\s*$', '', regex=True))))
P('Conflicts are real disagreements', 'Where e-Dravya, im1 and RasaPanchaka differ (for example the vipaka of chickpea, lentil and green gram, or the virya of cabbage and chickpea), the sheet shows each value and its reference. It does not choose between classical authorities. Each conflict should be settled against the Samhita or Nighantu named in the im1 reference column.')
P('Ahara Guide differences', 'Rows marked "DIFFERS from all sources" are values in the app that no source here supports (for example Rice, raw, milled shows rasa Tikta and Kashaya while e-Dravya and im1 give Madhura and Kashaya for Shali). They are listed for review. The app has not been changed.')
P('Dosha effect', 'im1 states Vata, Pitta and Kapha separately. e-Dravya states them as a group (for example "VataKapha shamaka"), which is read as a decrease of the named doshas and nothing more. RasaPanchaka dosha effect is read from karma text and is often incomplete, so most rows show "Partial".')
P('Botanical names', 'Species matches were made on the species epithet. Where a source records a different but related species (for example Bambusa vulgaris against Bambusa bambos, or Eleocharis dulcis against Trapa natans) no match was made.')
P('Mamsa varga caution', 'The im1 Fish (General) row, the Egg (General) row and the species meat rows are classical statements about a class of food. They do not distinguish Indian freshwater fish from sea fish, or one cut from another, and the im1 Cow meat row is used for beef. Classical grouping of animals by habitat (jangala, anupa and others) is not read from verses by program.')
P('Verse name matches for non-plant foods', 'For animal, dairy and prepared foods no e-Dravya entry exists, so the verse search uses the Sanskrit name held in the Ahara Guide, marked "name from Ahara Guide only". Many of those names are generic or were assigned by food group, so a hit may name a different animal or product. Read the passage before relying on it. No Mamsa, Madya, Jala or Kritanna food matched a verse by this method, so the Mamsa section of the classical chapters is not linked to rows here.')
H('8. Column dictionary (Food_Data)')
DICT = [('Code, Food (English)', 'Ahara Guide food code and name.'), ('Ahara varga, Varga assignment, IFCT food group', 'Varga in the Ahara Guide and whether it is by classical name or approximate.'),
        ('Item type', 'Whole plant food, Processed or derived food, animal flesh, fish or shellfish, egg, organ or offal, dairy product, drink, sweetener, condiment, spice, oil or additive, prepared food, or unspecified placeholder.'),
        ('Sanskrit name in Ahara Guide / in source sheets', 'The name held in the app, and the im1 names for the species.'),
        ('Botanical name (IFCT), Accepted name (ENVIS), Species used for matching, How matched, Match level, Match note', 'Naming trail. Match level and note say how close the source row is to this food (section 4).'),
        ('e-Dravya entry, im1 row, RasaPanchaka row', 'The exact source rows used, so any value can be traced.'),
        ('Independent sources with Ayurveda data (of 3)', 'e-Dravya, im1 and RasaPanchaka rows that state at least one property.'),
        ('Rasa, Guna, Virya, Vipaka: e-Dravya / im1 / RasaPanchaka / Ahara Guide now', 'The terms each source gives.'),
        ('... im1 reference', 'Nighantu or text named in the im1 cell for that value.'),
        ('... status, common, suggested value, suggestion basis, Ahara Guide vs sources', 'See section 5.'),
        ('Dosha effect columns', 'Same layout for the effect on Vata, Pitta and Kapha.'),
        ('Karma columns', 'Actions as written by each source (im1 text cut at 600 characters).'),
        ('im1: beneficial in, primary use', 'Pathya conditions and culinary or remedial use as recorded in im1.'),
        ('Ahara Guide basis for its values', 'Where the app took its own values from.'),
        ('Flags', 'Everything that needs a person to look: conflicts, app differences, name-only matches, processed forms.')]
for a, b in DICT: P(a, b)
thinb = Side(style='thin', color='D9D9D9')
r = 1
for kind, a, b in L:
    if kind == 'title':
        c = wr.cell(r, 1, a); c.font = Font(name=F, bold=True, size=14); wr.merge_cells(start_row=r, start_column=1, end_row=r, end_column=2); r += 1
    elif kind == 'h':
        r += 1
        c = wr.cell(r, 1, a); c.font = Font(name=F, bold=True, size=11, color='FFFFFF'); wr.merge_cells(start_row=r, start_column=1, end_row=r, end_column=2)
        for k in (1, 2): wr.cell(r, k).fill = PatternFill('solid', fgColor='1F3864')
        r += 1
    else:
        x = wr.cell(r, 1, a); y = wr.cell(r, 2, b)
        x.font = Font(name=F, size=10, bold=(kind == 'p' and b != '')); y.font = Font(name=F, size=10)
        if kind == 'p' and b == '':
            wr.merge_cells(start_row=r, start_column=1, end_row=r, end_column=2)
        x.alignment = Alignment(wrap_text=True, vertical='top'); y.alignment = Alignment(wrap_text=True, vertical='top')
        for k in (1, 2): wr.cell(r, k).border = Border(bottom=thinb)
        txt = b if b else a
        width = 120 if b else 150
        lines = max(1, -(-len(txt) // width)) if b else max(1, -(-len(a) // 150))
        if b: lines = max(lines, -(-len(a) // 38))
        wr.row_dimensions[r].height = 13.5 * lines + 2
        r += 1
wr.column_dimensions['A'].width = 44; wr.column_dimensions['B'].width = 125
wr.sheet_view.showGridLines = False
for _ws in wb:
    for _row in _ws.iter_rows():
        for _c in _row:
            if isinstance(_c.value, str) and ('\u2014' in _c.value or '\u2013' in _c.value):
                _c.value = _c.value.replace(' \u2014 ', ', ').replace('\u2014', ', ').replace(' \u2013 ', ' - ').replace('\u2013', '-')
wb.save(OUT)
print('saved', OUT, n, len(EV))
