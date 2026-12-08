"""Curated, flagged matching for foods that have no botanical name: animal flesh, eggs, fish, dairy, oils, sweeteners,
drinks, spices and a few processed foods. Every rule names the exact source rows (im1 ingredient_id, RasaPanchaka
ingredient name) so it can be checked, and states the LEVEL of the match. No property is inferred: a rule only points
to rows that already exist in the source sheets. Organs, offal, processed meats and prepared eggs get no rule because
the sources describe the animal's flesh in general, not these cuts."""
import re

# level labels shown in the sheet
SP = 'Species-level (cut or part not distinguished in source)'
CL = 'Class-level general row (no species-specific source)'
EX = 'Same food (named in source)'
PL = 'Plant-level row used for a processed or derived food'

NOSRC_ORGAN = re.compile(r'brain|heart|kidney|liver|lung|spleen|tongue|tripe|testis|tube|gizzard|bacon|\bham\b|salami|sausage|mince|omlet|omelet|white|yolk|\bsoup\b|dried fish|fermented fish|eggs, cat|unresolved|species not stated\) \(no|calf|mithun|rabbit|emu|turkey|duck, meat|guinea|lamb', re.I)

# (varga prefix regex, english-name regex, spec) ; first hit wins. spec = dict(im=[ids], rp=[names], sp=species key, level=..., note=...)
RULES = [
    # ---------------- Mamsa
    ('Mamsa', r'^(goat|mutton)\b', dict(im=[2359], level=SP, note='im1 Mutton (Capra aegagrus hircus)')),
    ('Mamsa', r'^pork\b', dict(im=[3051], level=SP, note='im1 Pork (Sus scrofa domesticus)')),
    ('Mamsa', r'^beef\b', dict(im=[2306], level=SP, note='im1 row is cow flesh (Bos taurus indicus); beef taken as cattle flesh')),
    ('Mamsa', r'^hare\b', dict(im=[2998], level=SP, note='im1 Hare meat (Lepus nigricollis)')),
    ('Mamsa', r'^(chicken|country hen|poultry, chicken)\b', dict(im=[2413], level=SP, note='im1 Chicken meat (Gallus gallus domesticus)')),
    ('Mamsa', r'^pigeon\b', dict(im=[2944], level=SP, note='im1 Pigeon meat (Columba livia)')),
    ('Mamsa', r'^egg, (country hen|poultry), whole', dict(im=[3019], level=CL, note='im1 Egg (General); the chicken egg row in im1 holds no properties')),
    ('Mamsa', r'^egg, (duck|quial), whole', dict(im=[3019], level=CL, note='im1 Egg (General); no duck or quail egg row')),
    ('Mamsa', r'^rohu$', dict(im=[2991], level=EX, note='im1 Rohu (Labeo rohita)')),
    ('Mamsa', r'^unr-fish$|^fish \(species not stated\)', dict(im=[2417], level=EX, note='im1 Fish (General)')),
    # finfish (IFCT P and S series): only the general fish row exists
    ('Mamsa', r'^(?!.*(prawn|shrimp|squid|octopus|clam|lobster|crab|oyster|egg|dried|fermented)).*$', dict(im=[2417], level=CL, note='im1 Fish (General); applied to a specific fish', _codes=r'^[PS]\d')),
    # ---------------- Gorasa
    ('Gorasa', r'^milk, whole, cow', dict(im=[2303], rp=["Cow's Milk"], level=EX)),
    ('Gorasa', r'^milk, whole, buffalo', dict(im=[2351], rp=["Buffalo's Milk"], level=EX)),
    ('Gorasa', r'^goat milk', dict(im=[2358], rp=['Goat Milk'], level=EX)),
    ('Gorasa', r'^yogurt|^curd', dict(im=[2372], rp=['Curd (Dahi)'], level=EX, note='im1 Curd (General)')),
    ('Gorasa', r'^milk, buttermilk', dict(rp=['Buttermilk'], level=EX)),
    ('Gorasa', r'^butter, unsalted', dict(im=[2387], rp=['Butter'], level=EX, note='im1 Butter (General)')),
    ('Gorasa', r'^ghee', dict(im=[2304], rp=['Ghee'], level=EX, note='im1 Cow ghee')),
    ('Gorasa', r'^panner|^paneer', dict(rp=['Paneer'], level=EX)),
    ('Gorasa', r'^khoa', dict(rp=['Khoya (Mawa)'], level=EX)),
    ('Gorasa', r'^cream, fresh|^cream, fluid', dict(rp=['Cream (Malai)'], level=EX)),
    ('Gorasa', r'^milk, condensed', dict(rp=['Condensed milk'], level=EX)),
    ('Gorasa', r'^milk, (dry|skimmed, dried)', dict(rp=['Milk powder'], level=EX)),
    ('Gorasa', r'^cheese, (cheddar|feta|mozzarella|ricotta|cottage|cream|processed|provolone)', dict(im=[3020], rp=['Cheese'], level=CL, note='general cheese rows; cheese type not distinguished')),
    ('Gorasa', r'^whey', dict(im=[3011], level=EX, note='im1 Whey (mastu)')),
    # ---------------- Jala, Madya, Ikshu
    ('Jala', r'coconut water', dict(im=[1809], level=EX, note='im1 Coconut water')),
    ('Jala', r'^water, distilled', dict(im=[2325], level=CL, note='im1 Water (General)')),
    ('Madya', r'^kanji', dict(im=[2396], level=EX, note='im1 Sour gruel (kanjikamla)')),
    ('Madya', r'^madya|^spirits', dict(im=[2393], level=CL, note='im1 Alcohol (General)')),
    ('Ikshu', r'^honey$', dict(im=[2398], level=EX, note='im1 Honey (general)')),
    # ---------------- Aharopayogi: oils, salts, spices
    ('Aharopayogi', r'^(oil, coconut|coconut oil)', dict(im=[1808], level=EX)),
    ('Aharopayogi', r'^(oil, sesame|gingelly oil)', dict(im=[1976], level=EX)),
    ('Aharopayogi', r'^(oil, mustard|mustard oil)', dict(im=[2294], level=EX, note='im1 row is listed under Mustard greens (Brassica juncea), part: Oil')),
    ('Aharopayogi', r'^(oil, sunflower|sunflower oil)', dict(im=[2556], level=EX)),
    ('Aharopayogi', r'^safflower oil', dict(im=[2281], level=EX, note='im1 Safflower, part: Seed-Oil')),
    ('Aharopayogi', r'^corn oil', dict(im=[2280], level=EX, note='im1 Maize, part: Oil')),
    ('Aharopayogi', r'^ghee, butter', dict(im=[2304], rp=['Ghee'], level=EX, note='im1 Cow ghee')),
    ('Aharopayogi', r'^butter, salted', dict(im=[2387], rp=['Butter'], level=EX)),
    ('Aharopayogi', r'^salt$', dict(im=[2453], rp=['Salt'], level=EX, note='im1 Salt (General)')),
    ('Aharopayogi', r'himalayan black salt', dict(im=[2455], level=SP, note='im1 Sochal salt; Himalayan black salt taken as the same class')),
    ('Aharopayogi', r'ajwain', dict(rp=['Carom seeds (Ajwain)'], level=EX)),
    ('Aharopayogi', r'^chilli powder', dict(rp=['Red chilli powder'], level=EX)),
    ('Aharopayogi', r'^cinnamon', dict(rp=['Cinnamon (Dalchini)'], level=EX)),
    ('Aharopayogi', r'^fennel', dict(rp=['Fennel (Saunf)'], im=[1897], level=EX)),
    ('Aharopayogi', r'^garam masala', dict(rp=['Garam masala'], level=EX)),
    ('Aharopayogi', r'^garlic powder', dict(rp=['Garlic'], level=PL)),
    ('Aharopayogi', r'^pepper, white', dict(rp=['White pepper'], level=EX)),
    ('Aharopayogi', r'^saffron', dict(rp=['Saffron (Kesar)'], im=[1918], level=EX)),
    ('Aharopayogi', r'star anise', dict(im=[2989], level=EX)),
    ('Aharopayogi', r'^bay leaf', dict(rp=['Bay leaf (Tej patta)'], level=EX)),
    ('Aharopayogi', r'amhur|amchur|dry mango powder', dict(rp=['Dry mango powder (Amchur)'], level=EX)),
    ('Aharopayogi', r'nigella', dict(rp=['Nigella (Kalonji)'], level=EX)),
    ('Aharopayogi', r'^sesame seeds', dict(im=[1975], level=EX)),
    ('Aharopayogi', r'^spring onions', dict(rp=['Spring onion'], level=EX)),
    ('Aharopayogi', r'^mustard powder', dict(rp=['Mustard seeds'], level=PL)),
    ('Aharopayogi', r'^basil, dried', dict(sp='ocimum basilicum', level=PL)),
    # ---------------- Phala and others whose species exists in the sheets under another English name
    ('Phala', r'^amla$', dict(sp='phyllanthus emblica', level=EX)),
    ('Phala', r'^apple, small', dict(sp='malus domestica', level=EX)),
    ('Phala', r'^bananas, raw', dict(sp='musa paradisiaca', level=EX)),
    ('Phala', r'^citron', dict(sp='citrus medica', level=EX)),
    ('Phala', r'^kokum', dict(sp='garcinia indica', level=EX)),
    ('Phala', r'^lemons, flesh', dict(sp='citrus limon', level=EX)),
    ('Phala', r'^pear$', dict(sp='pyrus communis', level=EX)),
    ('Phala', r'^zizyphus', dict(sp='ziziphus jujuba', level=EX)),
    ('Phala', r'^dried mango', dict(sp='mangifera indica', level=PL)),
    ('Phala', r'^prunes', dict(rp=['Prunes (Dried plum)'], level=PL)),
    ('Phala', r'^sultanas', dict(rp=['Raisins (Kishmish)'], level=PL)),
    ('Phala', r'^chironji', dict(rp=['Chironji (Charoli seeds)'], im=[2201], level=EX, note='im1 Buchanania cochinchinensis (Cuddapah almond), which is the same species as B. lanzan in RasaPanchaka')),
    ('Phala', r'^hazelnuts', dict(rp=['Hazelnut'], level=EX)),
    ('Phala', r'^seeds, lotus', dict(sp='nelumbo nucifera', level=EX)),
    # ---------------- plant drinks and processed items with a clear single plant
    ('Kritanna', r'^coffee, powder', dict(im=[2943], level=PL)),
]


def find(varga, english, code):
    n = english.strip().lower()
    for vp, rx, spec in RULES:
        if not varga.startswith(vp):
            continue
        if '_codes' in spec and not re.search(spec['_codes'], code):
            continue
        if '_exact' in spec and not re.search(spec['_exact'], n):
            continue
        if re.search(rx, n):
            if varga.startswith('Mamsa') and NOSRC_ORGAN.search(n) and not spec.get('_codes') is None and False:
                return None
            return spec
    return None


def blocked(varga, english):
    """Mamsa foods that are organs, offal, processed or prepared items get no rule (the sources do not describe them)."""
    return varga.startswith('Mamsa') and bool(NOSRC_ORGAN.search(english.lower()))
