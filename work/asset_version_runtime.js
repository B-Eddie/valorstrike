// ---- ASSET VERSIONS ----
// Permanent caching (perf lane B, 2026-11-22). Every visit used to revalidate every static file (Vercel's default
// "max-age=0, must-revalidate": ~580 conditional requests per boot + match). vercel.json answers a request for a file
// under models/ audio/ vendor/ (and lobby-bg.png / favicon.ico) that carries ?v=<hash> with
// "public, max-age=31536000, immutable"; without ?v= the same file still revalidates as before, so a URL this script misses
// is only slower, never stale. VSV is { path: { segment: ... file: "<git blob sha, 10 hex>" } } of every tracked file under
// those roots, written into index.html by work/install_valorant.py from `git ls-files -s` (CI checks index.html is the regen
// output, so a changed asset always ships a new hash, and any new deploy that changes a file changes its URL).
// Heavy files live on the Cloudflare Worker VS_ASSET_BASE (2026-12-15); Vercel serves only the page and small scripts.
// vsAssetUrl(url) rewrites listed files to VS_ASSET_BASE + path + ?v=<hash> (keeping an existing ?v=). It is applied
// where the page asks for files: fetch (three's FileLoader / ImageBitmapLoader and every direct fetch), XMLHttpRequest,
// <img>.src (ImageLoader), <audio>/<video>/<source>/<script>.src and new Audio(src). The HTML itself (index.html, /) is
// not listed and stays on Vercel. Files that are in the repo/site but not on the assets worker yet are served from the
// page origin (Vercel) with their ?v=<hash>, never from VS_ASSET_BASE: list their repo-relative keys in VS_ORIGIN_ONLY
// (remove a key once deploy/cf-assets.cjs has uploaded the file to the worker).
var VSV=/*ASSET_VERSIONS*/null;
var VS_ASSET_BASE='https://valorstrike-assets.itsmybirthdayim7.workers.dev/';
if(typeof window!=='undefined')window.VS_ASSET_BASE=VS_ASSET_BASE;
var VS_ORIGIN_ONLY={"assets/fx/duelist/vs_ring.png":1,"assets/fx/duelist/vs_rune.png":1,"assets/fx/duelist/vs_spark.png":1};
(function(){
 if(!VSV||typeof location==='undefined')return;
 var base=null;
 var CF=String(VS_ASSET_BASE).replace(/\/+$/,'')+'/';
 var CF_URL=null;try{CF_URL=new URL(CF);}catch(e){}
 function baseDir(){if(base!==null)return base;try{var p=new URL(document.baseURI||location.href).pathname;base=p.slice(0,p.lastIndexOf('/')+1);}catch(e){base='/';}return base;}
 function look(path){var parts=path.split('/'),d=VSV;for(var i=0;i<parts.length;i++){if(!d||typeof d!=='object')return null;d=d[parts[i]];}return typeof d==='string'?d:null;}
 function heavy(key){return !/\/texstats\.json$/.test(key)&&/^(?:models\/|assets\/|audio\/|vendor\/|lobby-bg\.png$|favicon\.ico$)/.test(key);}/* texstats.json is tiny and ships with the page: a new map table is fetched from the page origin as soon as index.html deploys (heavy assets stay on Cloudflare) */
 function vsAssetUrl(u){
  try{
   if(typeof u!=='string'){if(u&&typeof URL!=='undefined'&&u instanceof URL)u=u.href;else return u;}
   if(!u||/^(data:|blob:|about:|javascript:)/i.test(u))return u;
   var x=new URL(u,document.baseURI||location.href),raw=null;
   if(CF_URL&&x.origin===CF_URL.origin){
    var cp=CF_URL.pathname;if(x.pathname.indexOf(cp)!==0)return u;raw=x.pathname.slice(cp.length);
   }else if(x.origin===location.origin){
    var b=baseDir(),p=x.pathname;if(p.indexOf(b)!==0)return u;raw=p.slice(b.length);
   }else return u;
   var key;try{key=decodeURIComponent(raw);}catch(e){return u;}
   if(window.__vsSmallTex){var MM=/^models\/valorant\/maps\/([a-z0-9_-]+)\/textures\/([^\/]+)$/i.exec(key);if(MM){var MK='models/valorant/maps/'+MM[1]+'/textures-m/'+MM[2];if(look(MK)){key=MK;raw=raw.replace('/textures/','/textures-m/');}}}/* phones / capped tiers: smaller pre-shrunk map textures */
   var originOnly=!!(typeof VS_ORIGIN_ONLY!=='undefined'&&VS_ORIGIN_ONLY[key]);
   if(!originOnly&&!heavy(key))return u;
   var h=look(key);if(!h)return u;
   var q=x.search||'',qs=q.slice(1),hasV=/(^|&)v=/.test(qs);
   var out=(originOnly?location.origin+baseDir():CF)+raw+(h&&!hasV?q+(q?'&':'?')+'v='+h:q)+(x.hash||'');
   return out;
  }catch(e){return u;}
 }
 window.vsAssetUrl=vsAssetUrl;
 window.vsAssetHas=function(p){try{return !!look(String(p).replace(/^\.?\//,''));}catch(e){return false;}};/* a file is in this build (e.g. the packed map geometry): nmSceneFile */
 try{if(typeof window.fetch==='function'){var F=window.fetch;window.fetch=function(input,init){try{if(typeof input==='string'||(typeof URL!=='undefined'&&input instanceof URL))input=vsAssetUrl(input);else if(input&&typeof Request!=='undefined'&&input instanceof Request&&input.method==='GET'){var n=vsAssetUrl(input.url);if(n!==input.url)input=new Request(n,input);}}catch(e){}return F.call(this,input,init);};}}catch(e){}
 try{var XO=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u){if(typeof u==='string')arguments[1]=vsAssetUrl(u);return XO.apply(this,arguments);};}catch(e){}
 function hook(C){try{var P=C&&C.prototype,d=P&&Object.getOwnPropertyDescriptor(P,'src');if(!d||!d.set||!d.configurable)return;Object.defineProperty(P,'src',{configurable:true,enumerable:d.enumerable,get:d.get,set:function(v){d.set.call(this,typeof v==='string'?vsAssetUrl(v):v);}});}catch(e){}}
 if(typeof HTMLImageElement!=='undefined')hook(HTMLImageElement);
 if(typeof HTMLMediaElement!=='undefined')hook(HTMLMediaElement);
 if(typeof HTMLSourceElement!=='undefined')hook(HTMLSourceElement);
 if(typeof HTMLScriptElement!=='undefined')hook(HTMLScriptElement);
 try{if(typeof window.Audio==='function'){var A=window.Audio,W=function Audio(src){return arguments.length?new A(typeof src==='string'?vsAssetUrl(src):src):new A();};W.prototype=A.prototype;window.Audio=W;}}catch(e){}
})();
// ---- END ASSET VERSIONS ----
