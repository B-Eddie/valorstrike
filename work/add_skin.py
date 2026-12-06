"""Install ONE OR MORE Kingdom Archives weapon skins into the existing catalogue without re-running the full importer.
Usage: python3 work/add_skin.py Bandit:silkleaf-bandit [Weapon:slug ...]   (needs network + Pillow; same install() as import_valorant_skins.py)"""
import sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from import_valorant_skins import *
from enrich_valorant_skins import enrich
cat=json.loads((ROOT/'server/src/skins.json').read_text())
for spec in sys.argv[1:]:
 w,slug=spec.split(':');r=install((w,slug))
 if not r:continue
 cid,w,item=r;col=next((c for c in cat['collections'] if c['id']==cid),None)
 if col is None:
  col=dict(id=cid,name=NAMES[cid],tier='Premium' if cid in ['prime','blastx'] else 'Select',desc='Original VALORANT model and textures.',pal={},cc={},k=0,skins={});cat['collections'].append(col)
 col['skins'][w]=item;order=[x for _,ws in CATS for x in ws];col['skins']={k:col['skins'][k] for k in order if k in col['skins']}
enrich(cat);(ROOT/'server/src/skins.json').write_text(json.dumps(cat,indent=1,ensure_ascii=False)+'\n');print('DONE')
