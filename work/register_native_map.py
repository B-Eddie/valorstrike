"""Register an already-built native map key in the client, server and tests' map lists (idempotent).
   python3 work/register_native_map.py <key> "<Name>" "<blurb>" "<css gradient>" "<orb A>,<orb B>" "<tdm spot x4, comma separated>"
Lists extended: every ['ascent',...,'breeze','sunset'...] literal (page, work/*.js, server worker), QMAPS, menu buttons, home select,
ORB_SPOTS / TDM spots, the random-map index. Run  python3 work/refresh_vsv.py  afterwards."""
import re,sys
key,name,blurb,grad,orbs,tdm=sys.argv[1:7]
def edit(path,fn):
    s=open(path).read();t=fn(s)
    if t!=s:open(path,'w').write(t)
def lists(s):
    # append key after 'sunset' (the last registered key) in every map-list literal that lacks it
    def rep(m):
        body=m.group(0)
        if f"{m.group(2)}{key}{m.group(2)}" in body:return body
        return body.replace(m.group(2)+'sunset'+m.group(2),m.group(2)+'sunset'+m.group(2)+','+m.group(2)+key+m.group(2),1)
    s=re.sub(r"""(\[[^\[\]]*?(['"])lotus\2,\s*\2breeze\2\s*,\s*\2sunset\2[^\[\]]*?\])""",rep,s)
    return s
def count_fix(s):
    # Math.floor(Math.random()*N)] right after a map list: N = list length
    def rep(m):
        n=len(re.findall(r"['\"][a-z]+['\"]",m.group(1)))
        return m.group(1)+str(n)+m.group(3)
    return re.sub(r"(\[(?:\s*['\"][a-z]+['\"]\s*,?)+\]\s*\[Math\.floor\(Math\.random\(\)\s*\*\s*)(\d+)(\)\])",rep,s)
for p in ['index.html','work/server_runtime.js','work/native_maps_runtime.js','server/src/worker.js']:
    edit(p,lambda s:count_fix(lists(s)))
def ui(s):
    if f'data-map="{key}"' not in s:
        s=s.replace('      <button class="x-qmap" data-map="sunset" aria-pressed="false">Sunset</button>',f'      <button class="x-qmap" data-map="sunset" aria-pressed="false">Sunset</button>\n      <button class="x-qmap" data-map="{key}" aria-pressed="false">{name}</button>')
        s=s.replace('.x-qmap[data-map=sunset]{background:linear-gradient(160deg,#f2a45a,#8a3a52)}',f'.x-qmap[data-map=sunset]{{background:linear-gradient(160deg,#f2a45a,#8a3a52)}}\n.x-qmap[data-map={key}]{{background:linear-gradient({grad})}}')
        s=s.replace('<option value="sunset">Sunset</option>',f'<option value="sunset">Sunset</option><option value="{key}">{name}</option>')
        s=s.replace('<button data-m="random" aria-pressed="false"><b>RANDOM</b>',f'<button data-m="{key}" aria-pressed="false"><b>{name.upper()}</b><small>{blurb}</small></button><button data-m="random" aria-pressed="false"><b>RANDOM</b>')
        s=s.replace('Lotus, Breeze, Sunset</small>',f'Lotus, Breeze, Sunset, {name}</small>') if f', {name}</small>' not in s else s
    s=re.sub(r'Any of the \d+ maps',lambda m:'Any of the %d maps'%(len(re.findall(r'data-m="(?!random)[a-z]+"',s[s.index('id="xMp"'):s.index('id="xMp"')+6000]))),s)
    return s
edit('index.html',ui)
o=[x.strip() for x in orbs.split(',')];t=[x.strip() for x in tdm.split(',')]
def add_entry(path,anchor_re,entry):
    def f(s):
        if re.search(r'\b'+key+r'\s*:\s*\[',s[s.find(anchor_re):s.find(anchor_re)+4000]) :return s
        m=re.search(anchor_re,s)
        return s[:m.end()]+entry+s[m.end():] if m else s
    edit(path,f)
edit('server/src/ultorbs.js',lambda s:s if re.search(r'\b'+key+r":\[",s) else s.replace("sunset:['A Main','B Main']","sunset:['A Main','B Main'],"+key+":"+str(o)))
edit('server/src/tdmorbs.js',lambda s:s if re.search(r'\b'+key+r":\[",s) else s.replace("sunset:['Mid Courtyard','Mid Top','A Main','B Main']","sunset:['Mid Courtyard','Mid Top','A Main','B Main'],"+key+":"+str(t)))
for p in ['work/game_rules_runtime.js','index.html']:
    edit(p,lambda s:s if re.search(r'\b'+key+r":\s*\['",s[s.find("sunset: ['Mid Courtyard'"):s.find("sunset: ['Mid Courtyard'")+400]) else s.replace("sunset: ['Mid Courtyard', 'Mid Top', 'A Main', 'B Main']","sunset: ['Mid Courtyard', 'Mid Top', 'A Main', 'B Main'], "+key+": "+str(t)))
print('registered',key)
