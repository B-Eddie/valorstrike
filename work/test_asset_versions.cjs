// Asset versions (work/asset_version_runtime.js, perf lane B): permanent caching without ever serving a stale file.
//  1. index.html's VSV table = the git blob hash (10 hex) of every tracked file under models/ audio/ vendor/ assets/ (+ lobby-bg.png,
//     favicon.ico), so a changed file always gets a new ?v= (CI also checks index.html is the regen output).
//  2. static <script src> / url() of those files carry their ?v=.
//  3. vsAssetUrl: listed files rewrite to the Cloudflare asset base + ?v= (keeping an existing ?v=), everything else (CDN, data:, unknown files, HTML) is untouched.
//  4. vercel.json: immutable only for ?v= requests under the asset roots; HTML revalidates.
//  5. worker: /worlds/ answers ?v= immutable, meta.json without; build-world writes the content hashes into meta.json.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict'),{execFileSync}=require('child_process');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const a=html.indexOf('<script>// ---- ASSET VERSIONS ----'),b=html.indexOf('</script>',a);assert.ok(a>0&&b>a,'asset version script inlined');
const src=html.slice(a+'<script>'.length,b);
assert.ok(a<html.indexOf('<script src='),'asset versions run before the first external script');
const ls=execFileSync('git',['-C',root,'ls-files','-s','-z','--','models','audio','vendor','assets','lobby-bg.png','favicon.ico'],{maxBuffer:64*1024*1024}).toString('utf8').split('\0').filter(Boolean);
const want={};for(const e of ls){const [m,f]=e.split('\t');want[f]=m.split(' ')[1].slice(0,10);}
const ctx={location:{origin:'https://valorstrike.vercel.app',href:'https://valorstrike.vercel.app/'},document:{baseURI:'https://valorstrike.vercel.app/'},URL,window:{}};ctx.window=ctx;vm.createContext(ctx);vm.runInContext(src,ctx);
const V=ctx.VSV;const flat={};(function walk(d,p){for(const k in d){if(typeof d[k]==='string')flat[p+k]=d[k];else walk(d[k],p+k+'/');}})(V,'');
assert.equal(Object.keys(flat).length,Object.keys(want).length,'VSV lists every tracked asset');
let bad=0;for(const f in want)if(flat[f]!==want[f])bad++;assert.equal(bad,0,'VSV hashes = git blob hashes (index.html is stale: run python3 work/install_valorant.py)');
const CF='https://valorstrike-assets.itsmybirthdayim7.workers.dev/';
for(const m of html.matchAll(/<script src="(?:[a-z]+:\/\/[^/]+\/)?((?:models|vendor|audio)\/[^"?]+)(\?v=([0-9a-f]+))?"/g))assert.equal(m[3],want[m[1]],'static tag '+m[1]+' versioned');
assert.ok(html.includes('url('+CF+'lobby-bg.png?v='+want['lobby-bg.png']+')'),'lobby background versioned');
const U=ctx.window.vsAssetUrl,f0='models/valorant/maps/ascent/scene.gltf';assert.ok(want[f0]);
assert.equal(U(f0),CF+f0+'?v='+want[f0]);
assert.equal(U('https://valorstrike.vercel.app/'+f0),CF+f0+'?v='+want[f0]);
assert.equal(U(f0+'?x=1#h'),CF+f0+'?x=1&v='+want[f0]+'#h');
assert.equal(U(f0+'?v=abc'),CF+f0+'?v=abc','already versioned');
assert.equal(U(CF+f0+'?v=abc'),CF+f0+'?v=abc','already versioned on Cloudflare');
for(const u of ['index.html','/','https://unpkg.com/three@0.149.0/build/three.min.js','data:image/png;base64,AA','blob:https://valorstrike.vercel.app/x','models/nope.glb','https://other.example/'+f0,'https://valorstrike.vercel.app/vs-m/script.js'])assert.equal(U(u),u,'untouched '+u);
// VS_ORIGIN_ONLY is empty now that the assets worker has every tracked file; the new FX sprites go to VS_ASSET_BASE with ?v=.
assert.equal(Object.keys(ctx.VS_ORIGIN_ONLY||{}).length,0,'VS_ORIGIN_ONLY empty (all files uploaded to the assets worker)');
for(const f of ['assets/fx/duelist/vs_spark.png','assets/fx/duelist/vs_ring.png','assets/fx/duelist/vs_rune.png']){
 assert.ok(want[f],'sprite tracked '+f);
 assert.equal(U(f),CF+f+'?v='+want[f],'worker sprite '+f);
 assert.equal(U(CF+f),CF+f+'?v='+want[f],'worker sprite from worker URL '+f);
 assert.equal(U(CF+f+'?v=abc'),CF+f+'?v=abc','worker sprite keeps existing ?v= '+f);
}
const vc=JSON.parse(fs.readFileSync(path.join(root,'vercel.json'),'utf8')),H=vc.headers||[];
const imm=H.filter(h=>h.headers.some(x=>x.key==='Cache-Control'&&/immutable/.test(x.value)));
assert.ok(imm.length>=1&&imm.every(h=>(h.has||[]).some(c=>c.type==='query'&&c.key==='v')),'immutable only with ?v=');
assert.ok(imm.every(h=>!new RegExp('^'+h.source.replace(/\(\.\*\)/g,'.*')+'$').test('/')&&!/index/.test(h.source)),'HTML never immutable');
assert.ok(H.some(h=>h.source==='/'&&h.headers.some(x=>x.key==='Cache-Control'&&/must-revalidate/.test(x.value))),'HTML revalidates');
const wk=fs.readFileSync(path.join(root,'server/src/worker.js'),'utf8');assert.ok(/worlds\/[\s\S]{0,600}immutable/.test(wk),'worker: /worlds/?v= immutable');
assert.ok(/files\[/.test(fs.readFileSync(path.join(root,'server/build-world.cjs'),'utf8')),'build-world writes content hashes into meta.json');
console.log('Asset versions: '+Object.keys(flat).length+' files versioned by content, static tags + lobby background carry ?v=, vsAssetUrl leaves CDN / HTML / unknown untouched, vercel immutable only for ?v=, worker worlds ?v= immutable');
