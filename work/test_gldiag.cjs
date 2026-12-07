// ?gldiag=1 / ?nmarr=0 diagnostics (vs-black, 7 Dec 2026: black walls and ground on the new maps in Jeff's MacBook Air
// Firefox, not reproduced by SwiftShader Chromium or Firefox softpipe). Runs the NM_GLDIAG block of native_maps_runtime.js
// on a WebGL2 stand-in: without a parameter it must change nothing (no hooks, NM_ARR untouched); ?nmarr=0 only turns the
// array path off; ?gldiag=1 records texture-array uploads and GL errors while the page's own getError checks (the array
// probe) still see every error. index.html must carry the same block (installer output).
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert');
const src=fs.readFileSync(path.join(__dirname,'native_maps_runtime.js'),'utf8'),a=src.indexOf('var NM_GLDIAG='),b=src.indexOf('ui();return D;})();',a);
assert(a>0&&b>a,'NM_GLDIAG block missing from native_maps_runtime.js');const block=src.slice(a,b+'ui();return D;})();'.length);
assert(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').includes(block),'index.html does not carry the NM_GLDIAG block (run work/install_valorant.py)');
function run(search){class G{constructor(){this.TEXTURE_2D_ARRAY=0x8c1a;this.COMPILE_STATUS=1;this.LINK_STATUS=2;this.q=[];}getError(){return this.q.shift()||0;}bindTexture(){}texStorage3D(){}texSubImage3D(){if(this.failSub)this.q.push(0x501);}generateMipmap(){}texImage2D(){}texSubImage2D(){}texImage3D(){}texStorage2D(){}compressedTexImage2D(){}compileShader(){}linkProgram(){}getShaderParameter(){return true;}getProgramParameter(){return true;}}
 const before={};for(const k of Object.getOwnPropertyNames(G.prototype))before[k]=G.prototype[k];
 const ctx={location:{search},WebGL2RenderingContext:G,NM_ARR:{on:true},document:{body:null},setTimeout:()=>0,setInterval:()=>0,navigator:{}};vm.createContext(ctx);vm.runInContext(block+';this.D=NM_GLDIAG;',ctx);
 const same=Object.keys(before).every(k=>G.prototype[k]===before[k]);return {D:ctx.D,on:ctx.NM_ARR.on,same,G};}
let r=run('');assert.equal(r.D,null);assert.equal(r.on,true);assert(r.same,'no parameter: WebGL prototype changed');
r=run('?map=sunset');assert.equal(r.D,null);assert(r.same);assert.equal(r.on,true);
r=run('?gldiag=10');assert.equal(r.D,null,'gldiag=10 is not gldiag=1');assert(r.same);
r=run('?nmarr=0');assert.equal(r.D,null);assert.equal(r.on,false,'?nmarr=0 turns the array path off');assert(r.same);
r=run('?x=1&gldiag=1');assert(r.D,'?gldiag=1 builds the overlay state');assert.equal(r.on,true);assert(!r.same,'?gldiag=1 hooks WebGL');
const g=new r.G();g.bindTexture(g.TEXTURE_2D_ARRAY,'T');g.texStorage3D(g.TEXTURE_2D_ARRAY,10,0x8c43,512,512,3);g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,0,0,512,512,1);g.failSub=true;g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,0,1,512,512,1);
assert.equal(g.getError(),0x501,'the page still sees the error the hook found');assert.equal(g.getError(),0);
assert.equal(r.D.arr.length,1);assert.equal(r.D.arr[0].up,1);assert.equal(r.D.arr[0].upErr,1);assert.equal(r.D.arr[0].layers,3);assert.equal(r.D.err['texSubImage3D 0x501'],1);
console.log('test_gldiag PASS');
