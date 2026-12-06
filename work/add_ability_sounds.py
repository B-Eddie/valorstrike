"""Install the per-agent first-person cast sounds (work/ability_sounds_plan.json: pinned Dartsgame974/SpikeMedia blobs) as
original MP3 bytes: audio/ability-a18_<Agent>_<slot>.<sha12>.mp3, audio/manifest.json files + abilities, audio/levels.json
(loudness gain from the same audit maths as work/audio_asset_audit.cjs) and the two inline JSON tables in index.html
(GA_MANIFEST, GA_LEVELS). Does not touch the rest of index.html (install_valorant.py would overwrite hand edits).
   python3 work/add_ability_sounds.py        (needs ffmpeg/ffprobe, node for the audit)"""
import json,hashlib,subprocess,sys,tempfile,urllib.parse
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
plan=json.loads((ROOT/(sys.argv[1] if len(sys.argv)>1 else 'work/ability_sounds_plan.json')).read_text())  # optional plan arg, e.g. work/ability_impact_plan.json
man_p=ROOT/'audio/manifest.json';man=json.loads(man_p.read_text())
tmp=Path(tempfile.mkdtemp(prefix='vs-abil-'))
for j in plan:
    url='https://raw.githubusercontent.com/'+j['repository']+'/'+j['ref']+'/'+urllib.parse.quote(j['path'],safe='/')
    f=tmp/(j['blob_sha']+'.mp3')
    if not f.exists():subprocess.run(['curl','-fLsS','--retry','2','--max-time','60',url,'-o',str(f)],check=True)
    data=f.read_bytes();blob=hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
    assert len(data)==j['bytes'] and blob==j['blob_sha'],j['key']
    pr=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration:stream=codec_name','-of','json',str(f)]))
    assert pr['streams'][0]['codec_name']=='mp3' and 0<float(pr['format']['duration'])<30,j['key']
    subprocess.run(['ffmpeg','-nostdin','-v','error','-i',str(f),'-f','null','-'],check=True,capture_output=True)
    sha=hashlib.sha256(data).hexdigest();name='audio/'+j['key'].replace('/','-')+'.'+sha[:12]+'.mp3'
    old=man['files'].get(j['key'])
    if old and old['url']!=name and (ROOT/old['url']).exists():(ROOT/old['url']).unlink()
    (ROOT/name).write_bytes(data)
    man['files'][j['key']]=dict(url=name,sha256=sha,bytes=len(data),duration=float(pr['format']['duration']),source=url,sourceRepository=j['repository'],sourceCommit=j['ref'],sourcePath=j['path'],sourceBlobSha1=blob,conversion='none; original MP3 bytes')
    man['abilities'][j['key'].split('/')[1]]=j['key']
man_p.write_text(json.dumps(man,indent=1)+'\n')
# loudness / trim for every manifest file (the levels builder is deterministic from the audit)
au=tmp/'audit.json';subprocess.run(['node',str(ROOT/'work/audio_asset_audit.cjs'),str(au)],check=True,capture_output=True)
subprocess.run(['node',str(ROOT/'work/audio_levels_build.cjs'),str(au)],check=True)
lv=json.loads((ROOT/'audio/levels.json').read_text())
# voice-line packs (ka/, kb/) were never levelled by the page (gain 0): keep them out so their volume does not change
lv['files']={k:v for k,v in lv['files'].items() if not k.startswith(('ka/','kb/'))}
(ROOT/'audio/levels.json').write_text(json.dumps(lv,indent=1)+'\n')
# inline tables in index.html: GA_MANIFEST = full manifest JSON; GA_LEVELS = {key:[gain,trim]} as the page reads it
page_p=ROOT/'index.html';page=page_p.read_text()
def swap(page,var,obj):
    i=page.index('var '+var+'=')+len('var '+var+'=');dec=json.JSONDecoder();_,e=dec.raw_decode(page[i:])
    return page[:i]+json.dumps(obj,separators=(',',':'),ensure_ascii=True)+page[i+e:]
old=json.JSONDecoder().raw_decode(page[page.index('var GA_LEVELS=')+len('var GA_LEVELS='):])[0]
k0=next(iter(old));print('GA_LEVELS row shape',k0,old[k0])
new={k:[v['g'],v['o']] for k,v in lv['files'].items()}
for k in old:
    if k in new and old[k]!=new[k]:print('levels differ (kept new)',k,old[k],new[k])
page=swap(page,'GA_MANIFEST',man);page=swap(page,'GA_LEVELS',new);page_p.write_text(page)
print('installed',len(plan),'sounds;',len(man['files']),'manifest entries')
