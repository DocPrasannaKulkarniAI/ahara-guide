/* Biomedical conditions, their dietary rules and the link to the Ayurvedic disease list.
   Every rule names the source it comes from (refs). Rules marked "app" are working assumptions of this app, not guideline statements.
   Predicates (p) are defined in guide.js. Kinds: more, limit, avoid. */
window.DP_COND = {
  refs: {
    dgi: ['ICMR-NIN. Dietary Guidelines for Indians, 2024 (17 guidelines). National Institute of Nutrition, Hyderabad.', 'https://www.nin.res.in/dietaryguidelines/pdfjs/locale/DGI24thJune2024fin.pdf'],
    who: ['WHO. Guideline: Sodium intake for adults and children. Geneva; 2012 (less than 2 g sodium, i.e. 5 g salt, per day).', 'https://www.who.int/publications-detail/9789241504836'],
    whok: ['WHO. New guidance on dietary salt and potassium, 31 January 2013 (at least 3.5 g potassium per day).', 'https://www.who.int/news-room/detail/31-01-2013-who-issues-new-guidance-on-dietary-salt-and-potassium'],
    mnt: ['Viswanathan V, Krishnan D, Kalra S, et al. Insights on medical nutrition therapy for type 2 diabetes mellitus: an Indian perspective. Adv Ther. 2019;36(3):520-547. doi:10.1007/s12325-019-0872-8', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6824451'],
    masld: ['Tacke F, Horn P, Wai-Sun Wong V, et al. EASL-EASD-EASO Clinical Practice Guidelines on the management of MASLD. J Hepatol / Diabetologia. 2024;67:2375-2392. doi:10.1007/s00125-024-06196-3', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11519095/'],
    gout: ['FitzGerald JD, Dalbeth N, Mikuls T, et al. 2020 American College of Rheumatology Guideline for the Management of Gout. Arthritis Care Res. 2020;72(6):744-760. doi:10.1002/acr.24180', 'https://pubmed.ncbi.nlm.nih.gov/32391934/'],
    gerd: ['Katz PO, Dunbar KB, Schnoll-Sussman FH, et al. ACG Clinical Guideline for the Diagnosis and Management of GERD. Am J Gastroenterol. 2022;117(1):27-56. doi:10.14309/ajg.0000000000001538', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8754510/'],
    ibs: ['Lacy BE, Pimentel M, Brenner DM, et al. ACG Clinical Guideline: Management of Irritable Bowel Syndrome. Am J Gastroenterol. 2021;116(1):17-44. doi:10.14309/ajg.0000000000001036', 'https://pubmed.ncbi.nlm.nih.gov/33315591/'],
    pcos: ['Teede HJ, Tay CT, Laven J, et al. Recommendations from the 2023 international evidence-based guideline for the assessment and management of PCOS. Eur J Endocrinol. 2023;189(2):G43-G64. doi:10.1093/ejendo/lvad096', 'https://pubmed.ncbi.nlm.nih.gov/37580861/'],
    lipid: ['Mach F, Baigent C, Catapano AL, et al. 2019 ESC/EAS Guidelines for the management of dyslipidaemias. Eur Heart J. 2020;41(1):111-188. Section 7.4 (lifestyle: dietary fat, carbohydrate and fibre). doi:10.1093/eurheartj/ehz455', 'https://www.escardio.org/guidelines/clinical-practice-guidelines/all-esc-practice-guidelines/dyslipidaemias-management/'],
    ida: ['Anaemia in India is multifactorial: iron, vitamin B12, folate and vitamin C (narrative review). PMC11174870.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11174870/'],
    thy: ['University of Wisconsin Department of Family Medicine. Hypothyroidism: clinician module (goitrogens, selenium, iodised salt).', 'https://www.fammed.wisc.edu/files/webfm-uploads/documents/outreach/im/module_thyroid_clinician.pdf'],
    hsph: ['Harvard T.H. Chan School of Public Health. Types of Fat. The Nutrition Source.', 'https://nutritionsource.hsph.harvard.edu/what-should-you-eat/fats-and-cholesterol/types-of-fat/'],
    meal: ['Reid KJ, Baron KG, Zee PC. Meal timing influences daily caloric intake in healthy adults. Nutr Res. 2014;34(11):930-935. doi:10.1016/j.nutres.2014.09.010', 'https://pubmed.ncbi.nlm.nih.gov/25439026/'],
    fructose: ['Basaranoglu M, Basaranoglu G, Sabuncu T, Senturk H. Fructose as a key player in the development of fatty liver disease. World J Gastroenterol. 2013;19(8):1166-1172. doi:10.3748/wjg.v19.i8.1166', 'https://pubmed.ncbi.nlm.nih.gov/23482247/'],
    ages: ['Vlassara H, Cai W, Crandall J, et al. Inflammatory mediators are induced by dietary glycotoxins, a major risk factor for diabetic angiopathy. Proc Natl Acad Sci USA. 2002;99(24):15596-15601. doi:10.1073/pnas.242407999', 'https://pubmed.ncbi.nlm.nih.gov/12429856/'],
    iron: ['Zijp IM, Korver O, Tijburg LB. Effect of tea and other dietary factors on iron absorption. Crit Rev Food Sci Nutr. 2000;40(5):371-398. doi:10.1080/10408690091189194', 'https://pubmed.ncbi.nlm.nih.gov/11029010/'],
    zinc: ['Lonnerdal B. Dietary factors influencing zinc absorption. J Nutr. 2000;130(5S Suppl):1378S-1383S. doi:10.1093/jn/130.5.1378S', 'https://pubmed.ncbi.nlm.nih.gov/10801947/'],
    swf: ['SystemWise Nutrition Principles, version 5 (the author\'s working notes). Checked on 07/12/2026: only the cautions that carry this label are kept from it without an outside source; everything else used from it was re-sourced and is cited separately.', '']
  },
  conditions: [
    { id: 't2dm', name: 'Type 2 diabetes', ayu: ['Prameha'], link: 'close', linkNote: 'Prameha is the classical group of urinary and metabolic disorders. The match is close but not exact.',
      rules: [
        { k: 'more', p: 'fibre', t: 'fibre-rich foods', why: 'Fibre slows glucose absorption. Indian guidance prefers whole grains, millets, whole pulses, vegetables and whole fruits.', r: 'mnt' },
        { k: 'more', p: 'wholeGrain', t: 'whole grains and millets', why: 'Replacing polished rice and refined flour with millets and whole grains is advised in Indian medical nutrition therapy for diabetes.', r: 'mnt' },
        { k: 'limit', p: 'refined', t: 'refined flour and polished cereal products', why: 'Maida-based foods raise glucose quickly. Indian consensus advises restricting them.', r: 'mnt' },
        { k: 'limit', p: 'sugary', t: 'sugar, sweets and sweetened drinks', why: 'ICMR-NIN advises keeping free sugars low; sugar substitutes are not a recommended long-term fix.', r: 'dgi' },
        { k: 'more', p: 'unsatFat', t: 'nuts, seeds and oily fish in place of saturated fat', why: 'Swapping saturated fat for unsaturated fat can help prevent insulin resistance, the step before diabetes.', r: 'hsph' }
      ], tips: [{ t: 'Prefer boiled, steamed or stewed food to fried or charred food. Frying, grilling and charring form compounds called AGEs (advanced glycation end-products). In a small trial of 24 people with diabetes, a diet with about five times fewer AGEs lowered markers of inflammation, the signs of low-grade inflammation in the blood. Choosing gentler cooking to cut AGEs is this app\'s suggestion.', r: 'ages' }] },
    { id: 'htn', name: 'High blood pressure', ayu: [], link: 'none', linkNote: 'No single classical disease is accepted here. The Ayurvedic side uses Prakriti, Ritu and Desha only, and Hridroga lists are not applied.',
      rules: [
        { k: 'limit', p: 'hiNa', t: 'salty and processed foods', why: 'WHO advises under 2 g sodium (5 g salt) a day for adults; ICMR-NIN gives the same 5 g limit.', r: 'who', r2: 'dgi' },
        { k: 'more', p: 'potassium', t: 'potassium-rich foods', why: 'WHO advises at least 3.5 g potassium a day. Fruits, vegetables, leafy greens and pulses supply it.', r: 'whok' }
      ], tips: [{ t: 'If you have kidney disease, or take ACE inhibitors, ARBs or potassium-sparing diuretics, ask your physician before raising potassium-rich foods. This is a safety caution kept from the author\'s notes; I could not find it on the WHO page.', r: 'swf' }] },
    { id: 'obesity', name: 'Overweight and obesity', ayu: ['Medoroga'], link: 'close', linkNote: 'Medoroga (Sthaulya) corresponds closely to obesity.',
      rules: [
        { k: 'limit', p: 'upf', t: 'high-fat, high-sugar, high-salt and ultra-processed foods', why: 'ICMR-NIN 2024 advises minimising such foods, which add energy with little nutrition.', r: 'dgi' },
        { k: 'limit', p: 'energyDense', t: 'very energy-dense foods', why: 'Energy-dense foods make the calorie target easy to overshoot. Portions in the plan are already set for the weight at BMI 22.9.', r: 'dgi' },
        { k: 'more', p: 'fibre', t: 'fibre-rich vegetables, pulses and whole grains', why: 'They fill the plate for fewer calories.', r: 'dgi' }
      ], tips: [{ t: 'Avoid eating close to bedtime. In 59 healthy adults, later meals and a shorter gap before sleep went with a higher daily calorie intake (an association; BMI itself did not differ).', r: 'meal' }] },
    { id: 'dyslip', name: 'High cholesterol or triglycerides', ayu: ['Medoroga'], link: 'partial', linkNote: 'Medoroga covers abnormal Meda (fat tissue), which overlaps with dyslipidaemia but is broader. Treat as a partial match.',
      rules: [
        { k: 'limit', p: 'satFat', t: 'ghee, butter, coconut, palm oil, red meat and cream', why: 'Reducing saturated fat and avoiding trans fat is the core dietary advice for dyslipidaemia.', r: 'lipid' },
        { k: 'more', p: 'fibre', t: 'soluble-fibre foods: oats, barley, pulses, fruit and vegetables', why: 'Dietary fibre is part of the lifestyle advice for lowering lipids.', r: 'lipid' },
        { k: 'limit', p: 'upf', t: 'fried and ultra-processed foods', why: 'These are the common source of trans fat and excess energy.', r: 'dgi' },
        { k: 'more', p: 'unsatFat', t: 'nuts, seeds and oily fish in place of saturated fat', why: 'Unsaturated fats improve blood cholesterol, and replacing saturated with polyunsaturated fat can lower heart disease risk.', r: 'hsph' }
      ] },
    { id: 'masld', name: 'Fatty liver (MASLD)', ayu: ['Medoroga', 'Agnimandya'], link: 'partial', linkNote: 'Proposed for physician review: fatty change in the liver is read through Medoroga with weak digestion (Agnimandya). It is not a classical equivalence.',
      rules: [
        { k: 'avoid', p: 'alcohol', t: 'alcohol', why: 'The 2024 European guideline discourages any alcohol in MASLD.', r: 'masld' },
        { k: 'limit', p: 'sugary', t: 'sugar, sweets and sweetened drinks', why: 'Weight loss and dietary change are first-line in MASLD; ICMR-NIN advises low free sugar.', r: 'masld', r2: 'dgi' },
        { k: 'limit', p: 'sugary', t: 'fructose-rich sweeteners and sweetened drinks', why: 'The liver handles fructose, and a high intake was linked to fatty liver and reduced insulin signalling in the liver (a review of animal and human work).', r: 'fructose' },
        { k: 'limit', p: 'upf', t: 'fried and ultra-processed foods', why: 'They add fat and energy without fibre.', r: 'dgi' },
        { k: 'more', p: 'fibre', t: 'vegetables, whole grains and pulses', why: 'They support weight loss, the main treatment goal in MASLD.', r: 'masld' }
      ] },
    { id: 'ida', name: 'Iron-deficiency anaemia', ayu: ['Pandu'], link: 'close', linkNote: 'Pandu is the classical pallor and anaemia group.',
      rules: [
        { k: 'more', p: 'ironRich', t: 'iron-rich foods', why: 'Leafy greens, pulses, millets, sesame, jaggery, eggs and meat supply iron. IFCT values are used.', r: 'ida' },
        { k: 'more', p: 'vitC', t: 'vitamin C foods eaten with the meal', why: 'Vitamin C improves absorption of plant iron.', r: 'ida', r2: 'iron' },
        { k: 'limit', p: 'teaCoffee', t: 'tea and coffee with meals', why: 'ICMR-NIN 2024 advises keeping tea and coffee an hour away from meals because tannins bind iron.', r: 'dgi', r2: 'iron' }
      ], tips: [{ t: 'Keep tea or coffee at least one hour before or after a meal.', r: 'dgi' }, { t: 'Eat iron-rich plant foods with vitamin C foods and, if you eat them, meat, fish or poultry: these raise iron absorption, while tea, coffee and calcium lower it.', r: 'iron' }, { t: 'Soaking, germinating or fermenting grains and pulses lowers phytate, which blocks mineral absorption. The evidence reviewed is for zinc.', r: 'zinc' }, { t: 'Vitamin B12 and folate also matter; if the cause is not clear, ask a physician to check them.', r: 'ida' }] },
    { id: 'hypothy', name: 'Underactive thyroid', ayu: [], link: 'none', linkNote: 'No direct classical disease is mapped. As a working assumption the Ayurvedic side leans towards reducing Kapha and supporting Agni, to be reviewed by a physician.', lean: { K: 0.6, V: 0.2 },
      rules: [
        { k: 'limit', p: 'cruciferous', t: 'large amounts of raw cabbage-family vegetables', why: 'Brassica vegetables contain goitrogens. Cooked, usual portions are not a concern.', r: 'thy' },
        { k: 'limit', p: 'soy', t: 'soy products around thyroid medicine', why: 'Soy can interfere with absorption of levothyroxine; keep a gap from the tablet.', r: 'thy' }
      ], tips: [{ t: 'Use iodised salt, within the 5 g a day limit.', r: 'dgi' }, { t: 'Take thyroid medicine on an empty stomach and keep iron, calcium and high-fibre meals away from it by a few hours, as your physician advises.', r: 'swf' }] },
    { id: 'pcos', name: 'PCOS (adult women)', ayu: [], link: 'none', linkNote: 'No direct classical disease is mapped. As a working assumption the Ayurvedic side leans towards reducing Kapha, to be reviewed by a physician.', lean: { K: 0.6, V: 0.2 },
      rules: [
        { k: 'limit', p: 'sugary', t: 'sugar, sweets and sweetened drinks', why: 'The 2023 international guideline makes lifestyle first-line and finds no single best diet, so general healthy-eating limits apply.', r: 'pcos', r2: 'dgi' },
        { k: 'limit', p: 'upf', t: 'ultra-processed foods', why: 'ICMR-NIN advises minimising them; they also make weight management harder.', r: 'dgi' },
        { k: 'more', p: 'fibre', t: 'whole grains, pulses and vegetables', why: 'Population-level healthy eating is the guideline basis; these keep glucose steadier.', r: 'pcos' }
      ] },
    { id: 'gout', name: 'Gout', ayu: ['Vatarakta'], link: 'close', linkNote: 'Vatarakta is the classical match for gout.',
      rules: [
        { k: 'avoid', p: 'organ', t: 'organ meats', why: 'The ACR guideline lists organ meats high in purine as foods to avoid.', r: 'gout' },
        { k: 'limit', p: 'purine', t: 'red meat and purine-rich seafood', why: 'The ACR guideline advises limiting purine intake and limiting servings of meat and high-purine seafood.', r: 'gout' },
        { k: 'avoid', p: 'alcohol', t: 'alcohol, especially beer', why: 'The ACR guideline conditionally recommends limiting alcohol.', r: 'gout' },
        { k: 'limit', p: 'sugary', t: 'sweetened drinks and fructose-sweetened foods', why: 'The ACR guideline conditionally recommends limiting high-fructose corn syrup and sweetened drinks.', r: 'gout' },
        { k: 'more', p: 'lowfatDairy', t: 'low-fat milk and curd', why: 'The ACR summary lists low-fat dairy among foods to encourage.', r: 'gout' }
      ] },
    { id: 'gerd', name: 'Acid reflux (GERD)', ayu: ['Amlapitta'], link: 'close', linkNote: 'Amlapitta (acid dyspepsia) is the closest classical match.',
      rules: [
        { k: 'limit', p: 'refluxTrigger', t: 'common reflux triggers: coffee, chocolate, fizzy drinks, very spicy, sour and fatty foods', why: 'The ACG guideline suggests avoiding trigger foods; evidence is low, so keep only those that trigger you.', r: 'gerd' },
        { k: 'limit', p: 'friedFat', t: 'fried and high-fat foods', why: 'Fatty meals are among the listed triggers.', r: 'gerd' }
      ], tips: [{ t: 'Finish dinner two to three hours before lying down; raise the head of the bed if night symptoms persist.', r: 'gerd' }, { t: 'If you are overweight, weight loss helps reflux.', r: 'gerd' }] },
    { id: 'ibs', name: 'Irritable bowel syndrome', ayu: ['Grahani'], link: 'close', linkNote: 'Grahani (malabsorption and bowel-pattern disorders) is the classical match.',
      rules: [
        { k: 'limit', p: 'highFodmap', t: 'high-FODMAP foods, as a short supervised trial', why: 'The ACG guideline recommends a limited trial of a low-FODMAP diet. It is not meant to be lifelong.', r: 'ibs' },
        { k: 'more', p: 'solubleFibre', t: 'soluble-fibre foods such as oats, barley and psyllium', why: 'The ACG guideline suggests soluble, not insoluble, fibre.', r: 'ibs' },
        { k: 'limit', p: 'bran', t: 'wheat bran and other coarse insoluble fibre', why: 'Insoluble fibre is not advised for IBS symptoms.', r: 'ibs' }
      ] },
    { id: 'constip', name: 'Constipation', ayu: ['Udavarta', 'Vid-shoola'], link: 'partial', linkNote: 'Udavarta (upward movement of Vata, with obstructed stool) and Vid-shoola (colic from retained stool) cover only part of it.',
      rules: [
        { k: 'more', p: 'fibre', t: 'fibre-rich foods', why: 'Whole grains, pulses, vegetables and fruit with enough water are the base advice in ICMR-NIN guidance.', r: 'dgi' },
        { k: 'limit', p: 'refined', t: 'refined flour products', why: 'They carry little fibre.', r: 'dgi' }
      ], tips: [{ t: 'Drink water through the day; ICMR-NIN advises plenty of fluids.', r: 'dgi' }] }
  ]
};
