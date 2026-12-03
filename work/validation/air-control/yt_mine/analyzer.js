const CFG={"t0":0,"t1":173,"mode":"coarse"};
const CELLS={W:[117,601],A:[91,633],S:[124,633],D:[156,633],SP:[202,699]};
const PATCHES=[[60,60,160,110],[480,40,180,110],[900,60,180,130],[60,280,170,130],[1010,270,170,140]];
const v=document.querySelector('video');v.pause();
const cv=document.createElement('canvas');cv.width=1280;cv.height=720;
const ctx=cv.getContext('2d',{willReadFrequently:true});
function seek(t){return new Promise(res=>{let done=false;const h=()=>{if(done)return;done=true;v.removeEventListener('seeked',h);res(true);};v.addEventListener('seeked',h);v.currentTime=Math.min(t,v.duration-0.05);setTimeout(()=>{if(!done){done=true;try{v.removeEventListener('seeked',h);}catch(e){}res(false);}},900);});}
function cellLuma(){const o={};for(const k in CELLS){const c=CELLS[k];const d=ctx.getImageData(c[0]-3,c[1]-3,7,7).data;let s=0;for(let i=0;i<d.length;i+=4)s+=(d[i]+d[i+1]+d[i+2])/3;o[k]=Math.round(s/49);}return o;}
function patchGray(p,ds){const d=ctx.getImageData(p[0],p[1],p[2],p[3]).data;const w=p[2],dw=Math.floor(w/ds),dh=Math.floor(p[3]/ds);const g=new Float32Array(dw*dh);
 for(let j=0;j<dh;j++)for(let i=0;i<dw;i++){let s=0;for(let aj=0;aj<ds;aj++)for(let ai=0;ai<ds;ai++){const q=((j*ds+aj)*w+i*ds+ai)*4;s+=d[q]+d[q+1]+d[q+2];}g[j*dw+i]=s/(3*ds*ds);}return {g:g,w:dw,h:dh};}
function sadAt(A,B,dx,dy){const w=A.w,h=A.h,m=6;let s=0,n=0;
 const i0=m+(dx<0?-dx:0),i1=w-m-(dx>0?dx:0);
 for(let j=m+(dy<0?-dy:0);j<h-m-(dy>0?dy:0);j++){const r=j*w,r2=(j+dy)*w+dx;
  for(let i=i0;i<i1;i++){const df=A.g[r+i]-B.g[r2+i];s+=df<0?-df:df;n++;}}
 return s/Math.max(1,n);}
function bestShift(A,B,maxdx,maxdy){
 let bx=0,by=0,bv=1e18;
 for(let dy=-maxdy;dy<=maxdy;dy++)for(let dx=-maxdx;dx<=maxdx;dx++){const m0=sadAt(A,B,dx,dy);if(m0<bv){bv=m0;bx=dx;by=dy;}}
 const l=sadAt(A,B,bx-1,by),r=sadAt(A,B,bx+1,by),u=sadAt(A,B,bx,by-1),dn=sadAt(A,B,bx,by+1);
 let sx=0,sy=0;const ddx=l-2*bv+r,ddy=u-2*bv+dn;
 if(Math.abs(ddx)>1e-6){sx=0.5*(l-r)/ddx;if(sx>1)sx=1;if(sx<-1)sx=-1;}
 if(Math.abs(ddy)>1e-6){sy=0.5*(u-dn)/ddy;if(sy>1)sy=1;if(sy<-1)sy=-1;}
 return [bx+sx,by+sy,Math.round(bv*10)/10];}
const out=[];
if(CFG.mode==="coarse"){
 let prev=null;
 const n=Math.floor((CFG.t1-CFG.t0)/0.5);
 for(let i=0;i<=n;i++){const t=CFG.t0+i*0.5;const ok=await seek(t);ctx.drawImage(v,0,0,1280,720);
  const ks=cellLuma();
  const P=patchGray([200,200,880,300],8);
  let mad=-1;if(prev){let s=0;for(let q=0;q<P.g.length;q++){const d=P.g[q]-prev.g[q];s+=d<0?-d:d;}mad=Math.round(s/P.g.length*10)/10;}
  out.push([Math.round(t*100)/100,ks,mad,ok?1:0,v.videoWidth]);prev=P;}
}else{
 let prevP=null;const step=1/120;
 const n=Math.round((CFG.t1-CFG.t0)/step);
 for(let i=0;i<=n;i++){const t=CFG.t0+i*step;const ok=await seek(t);ctx.drawImage(v,0,0,1280,720);
  const ks=cellLuma();
  const P=[];for(const p of PATCHES)P.push(patchGray(p,2));
  let mad=-1;const shifts=[];
  if(prevP){let s=0;for(let q=0;q<P[0].g.length;q++){const d=P[0].g[q]-prevP[0].g[q];s+=d<0?-d:d;}mad=Math.round(s/P[0].g.length*100)/100;
   if(mad>=0.4){for(let pi=0;pi<P.length;pi++){const c=bestShift(prevP[pi],P[pi],16,4);shifts.push([Math.round(c[0]*200)/100,Math.round(c[1]*200)/100,c[2]]);}}}
  out.push([Math.round(t*1000)/1000,ks,mad,ok?1:0,v.videoWidth,shifts]);prevP=P;}
}
return JSON.stringify(out);
