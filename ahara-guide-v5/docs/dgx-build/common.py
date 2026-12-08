import json,re,unicodedata,pandas as pd
def sp(s):
    m=re.findall(r'[a-z]+',str(s or '').lower()); return ' '.join(m[:2]) if len(m)>=2 else ''
def fold(s):
    s=unicodedata.normalize('NFKD',str(s or '')); s=''.join(c for c in s if not unicodedata.combining(c))
    return s.lower()
U='/mnt/user-data/uploads/DataSets/'
def load():
    rows=json.load(open('/home/claude/work/ds4/fg/fg_rows.json'))['rows']
    import os
    sel=rows if os.environ.get('ALL') else [r for r in rows if r['varga'].startswith(('Shooka','Shami','Shaka','Harita'))]
    im1=pd.read_pickle('/tmp/im1.pkl'); im1['k']=im1.scientific_name.map(sp)
    rp=pd.read_excel(U+'RasaPanchaka_nutrition_datasets.xlsx',sheet_name='ingredients'); rp['k']=rp['Scientific Name'].map(sp)
    ed=pd.read_excel('/mnt/user-data/uploads/diet_prakruti/e-Dravya_Data_17_5_22.xlsx',sheet_name='DG_Data_corrections'); ed['k']=ed.Latin.map(sp)
    return sel,im1,rp,ed
