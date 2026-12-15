# Refresh ONLY the asset-version table (VSV) and the ?v= on static tags in index.html from the git index.
# (work/install_valorant.py regenerates much more and overwrites hand edits in index.html - do not run it on a hand-edited page.)
# Usage: git add -A && python3 work/refresh_vsv.py   (then re-add index.html)
import re,json,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1];p=root/'index.html';s=p.read_text()
ls=subprocess.run(['git','-C',str(root),'ls-files','-s','-z','--','models','audio','vendor','assets','lobby-bg.png','favicon.ico'],check=True,capture_output=True).stdout.decode().split('\0')
vt={};vf={}
for e in ls:
    if not e:continue
    m,tab=e.split('\t',1);h=m.split()[1][:10];vf[tab]=h;d=vt
    for x in tab.split('/')[:-1]:d=d.setdefault(x,{})
    d[tab.split('/')[-1]]=h
i=s.index('var VSV=');k=s.index('{',i);depth=0
for n in range(k,len(s)):
    c=s[n]
    if c=='{':depth+=1
    elif c=='}':
        depth-=1
        if depth==0:end=n+1;break
s=s[:k]+json.dumps(vt,separators=(',',':'),sort_keys=True)+s[end:]
CF='https://valorstrike-assets.itsmybirthdayim7.workers.dev/'
def av(m):
    f=m.group(2);return m.group(1)+CF+f+('?v='+vf[f] if f in vf else '')
s=re.sub(r'(<script src=")(?:https://valorstrike-assets\.itsmybirthdayim7\.workers\.dev/)?((?:models|vendor|audio|assets)/[^"?]+)(?:\?v=[0-9a-f]+)?(?=")',av,s)
s=re.sub(r'(url\()(?:https://valorstrike-assets\.itsmybirthdayim7\.workers\.dev/)?(lobby-bg\.png)(?:\?v=[0-9a-f]+)?(?=\))',av,s)
p.write_text(s)
print('VSV refreshed:',len(vf),'files')
