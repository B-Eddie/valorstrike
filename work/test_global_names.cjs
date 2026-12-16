// Top-level function names in the generated index.html must be unique: the page is one classic script, so a second
// `function X` declaration silently replaces the first everywhere (hoisting), including inside the earlier block.
// Regression (hk-30, browser cam1 console "foot planting disabled for a frame ... reading 'scale' at xfPose"): skin finishers'
// xfPose(s, t) replaced foot planting's xfPose(M, dt, C), so foot planting threw on every agent every frame (caught and
// logged once) and never ran in the page; work/test_feet.cjs loads feet_runtime.js alone and could not see it. Finishers' pose
// is now xfnPose. Pinned below: the finisher pose is not called from the foot block and vice versa.
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
// No known duplicates: useMap's xFreeMap(o, keep) (shadowed by the Split / Lotus / Breeze xFreeMap(k, call) since 2eaf3b6) is
// xFreeLegacyMap since hk-31 (work/test_legacy_map_free.cjs).
const KNOWN=new Set();
const seen=new Map(),dup=[];
html.split('\n').forEach((l,i)=>{const m=/^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/.exec(l);if(!m)return;const n=m[1];if(seen.has(n)){if(!KNOWN.has(n))dup.push(`${n} (lines ${seen.get(n)+1} and ${i+1})`);}else seen.set(n,i);});
assert.deepEqual(dup,[],'duplicate top-level function declarations: '+dup.join(', '));
// A same-line saved reference to the function just declared (`var x = typeof X === "function" ? X : null; function X`)
// captures the new declaration itself (function declarations hoist), so the wrapper calls itself until the stack overflows.
const selfWrapper=/^\s*(?:var|let|const)\s+[A-Za-z_$][\w$]*\s*=\s*typeof\s+([A-Za-z_$][\w$]*)\s*===\s*["']function["']\s*\?\s*\1\s*:\s*null\s*;\s*function\s+\1\s*\(/;
const sameLine=[];
for(const [f,src] of [['index.html',html],['work/duelists_fx_runtime.js',fs.readFileSync(path.join(__dirname,'duelists_fx_runtime.js'),'utf8')]]) src.split('\n').forEach((l,i)=>{const m=selfWrapper.exec(l);if(m)sameLine.push(`${f}:${i+1} ${m[1]}`);});
assert.deepEqual(sameLine,[],'same-line saved-reference self-wrappers: '+sameLine.join(', '));
const feet=fs.readFileSync(path.join(__dirname,'feet_runtime.js'),'utf8'),fin=fs.readFileSync(path.join(__dirname,'finishers_runtime.js'),'utf8');
assert(/function xfPose\(M, dt, C\)/.test(feet)&&/xfPose\(M, M\.sx\.poseDt/.test(feet),'foot planting keeps its xfPose');
assert(/function xfnPose\(s,t\)/.test(fin)&&!/\bxfPose\b/.test(fin),'finishers use xfnPose only');
console.log('global names: '+seen.size+' top-level functions unique (no known duplicates); no same-line saved-reference self-wrappers; foot planting xfPose not shadowed');
