// Clove Ruse (wiki/video): the map cast throws no orb; the dome swells in place as a grounded half dome; the plain smoke mesh is hidden once the dome exists.
const fs=require('fs'),assert=require('assert/strict'),path=require('path');
for(const f of ['../index.html','agents18_runtime.js']){
  const s=fs.readFileSync(path.join(__dirname,f),'utf8');
  const a=s.indexOf('function a18Ruse('),b=s.indexOf('function a18TacLocal',a);assert(a>0&&b>a,f);
  const r=s.slice(a,b);
  assert(/a18Orb\(q, C\.ruse\.wind,[\s\S]*\}, true\)/.test(r),f+': Ruse orb must be hidden (no thrown bubble)');
  assert(r.includes('sm.visible = false'),f+': plain smoke mesh hidden under the dome');
}
for(const f of ['../index.html','clove_fx_runtime.js']){
  const s=fs.readFileSync(path.join(__dirname,f),'utf8');
  const a=s.indexOf('function cvxRuse(');const r=s.slice(a,a+700);
  assert(r.includes('(p.y || 0) + 0.05'),f+': dome sits on the ground');assert(!r.includes('+ 1.7'),f);
}
console.log('ok');
