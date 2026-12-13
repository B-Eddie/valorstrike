// Geometry check for the default-model, third-person support-hand poses on per-round reloads.
// Triangle crossings can include a tiny touch. They are not a penetration-depth measurement.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three';
import {MeshBVH, ExtendedTriangle} from 'three-mesh-bvh';
import {build, parse, runtime} from './grip-view.mjs';
const root = new URL('../../', import.meta.url);
const read = rel => JSON.parse(fs.readFileSync(new URL(rel, root), 'utf8'));
const asset = rel => new URL('models/valorant/' + rel, root).pathname;
const donors = { Shorty: 'GN_Shorty', Bucky: 'tp-rocklan-reload-bucky', Sheriff: 'tp-rocklan-reload-sheriff', Marshal: 'tp-rocklan-reload-marshal', Outlaw: 'GN_Outlaw' };
const visible = (o, root) => { for (let n=o; n && n!==root.parent; n=n.parent) if (!n.visible) return false; return true; };
function handSurfaces(root, side) {
  const prefix=new RegExp(`^${side}_(Hand|Thumb|Index|Middle|Ring|Pinky)`);
  const skins = [];
  root.traverse(o => {
    if (!o.isSkinnedMesh) return;
    const {position:p, skinIndex:si, skinWeight:sw}=o.geometry.attributes, ix=o.geometry.index;
    const relevant=Uint8Array.from({length:p.count}, (_,i)=>{
      let weight=0;
      for (let j=0;j<4;j++) if (prefix.test(o.skeleton.bones[si.getComponent(i,j)]?.name)) weight+=sw.getComponent(i,j);
      return weight>.6;
    });
    const faces=[];
    for (let i=0;i<(ix?.count||p.count);i+=3) {
      const a=ix?ix.getX(i):i,b=ix?ix.getX(i+1):i+1,c=ix?ix.getX(i+2):i+2;
      if(relevant[a]||relevant[b]||relevant[c]) faces.push([a,b,c]);
    }
    if (faces.length) skins.push({o,faces});
  });
  assert(skins.length, side+' glove surfaces found');
  return skins;
}
function worldSurfaces(rig, inv, cache) {
  const meshes=[], mat=new T.Matrix4(), v=new T.Vector3();
  rig.traverse(o=>{
    if(!o.isMesh||!visible(o,rig))return;
    if(!cache.has(o)) { const g=o.geometry.clone();cache.set(o,{g,bvh:new MeshBVH(g)}); }
    const {g,bvh}=cache.get(o), p=g.attributes.position, box=new T.Box3();
    if(o.isSkinnedMesh)o.skeleton.update();
    mat.multiplyMatrices(inv,o.matrixWorld);
    for(let i=0;i<p.count;i++){o.getVertexPosition(i,v).applyMatrix4(mat);p.setXYZ(i,v.x,v.y,v.z);box.expandByPoint(v);}
    bvh.refit();meshes.push({box,bvh,name:o.name});
  });
  assert(meshes.length,'weapon surfaces found');
  return meshes;
}
function contact(skins, meshes, inv, anchor, scale) {
  const tri=new ExtendedTriangle(), box=new T.Box3(), v=new T.Vector3();let crossings=0, gap=Infinity;
  for (const {o,faces} of skins) {
    o.skeleton.update();const m=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld), points=[];
    const get=i=>points[i]??(points[i]=o.getVertexPosition(i,new T.Vector3()).applyMatrix4(m));
    for (const [a,b,c] of faces) {
      tri.a.copy(get(a));tri.b.copy(get(b));tri.c.copy(get(c));tri.needsUpdate=true;
      box.setFromPoints([tri.a,tri.b,tri.c]);
      if(meshes.some(({bvh,box:meshBox})=>meshBox.intersectsBox(box)&&bvh.shapecast({intersectsBounds:b=>b.intersectsBox(box),intersectsTriangle:t=>tri.intersectsTriangle(t)}))) crossings++;
      if (anchor) { tri.closestPointToPoint(anchor,v);gap=Math.min(gap,v.distanceTo(anchor)*scale); }
    }
  }
  return {crossings,gap};
}
const weapons=read('server/src/weapons.json').weapons;
// Probe points near the loading surfaces with the breech/receiver in its authored pose.
const loading={Shorty:[-.032,-.002,-.126], Bucky:[-.018,-.022,-.143], Sheriff:[-.104,-.024,-.075], Marshal:[-.025,.024,-.123], Outlaw:[-.027,.033,.012]};
// These are stable neutral-hold surface points, not palm centers or detached props.
const hold={Shorty:[-.028,-.072,.038], Bucky:[-.032,-.021,-.353], Sheriff:[-.05,-.04,-.005], Marshal:[.008,-.068,-.255], Outlaw:[0,-.055,-.251]};
for (const [weapon,donor] of Object.entries(donors)) {
  const slug=weapon.toLowerCase(), cfg=read('models/valorant/'+slug+'.json'), api=runtime({reload:true,config:{[slug]:cfg}});
  const src=await parse(asset(slug+'.glb')), anim=await parse(asset('animations/'+donor+'.glb'));
  const clip=anim.animations.find(c=>/reload/i.test(c.name));assert(clip,weapon+' authored reload loaded');
  api.XRWB.don[weapon]={src,reload:api.xrwPartClip(clip,weapon)};
  const r=await build('jett',slug,api,{nativeAgent:true,exactTemplate:true});r.Tg.name='xglb';
  const skins=handSurfaces(r.X.sc,'L'), trigger=['Shorty','Bucky'].includes(weapon)?handSurfaces(r.X.sc,'R'):null, cache=new WeakMap(), inv=new T.Matrix4(), S=r.Tg.userData.grip.s;
  const observe=(rig,point)=>{
    inv.copy(r.M.gun.matrixWorld).invert();
    const meshes=worldSurfaces(rig,inv,cache), support=contact(skins,meshes,inv,point&&new T.Vector3().fromArray(point),S);
    return {...support,trigger:trigger?contact(trigger,meshes,inv,null,S).crossings:0};
  };
  const steps=Math.round(weapons[weapon].reloadTimeSeconds*30);
  let peak=0, triggerPeak=0, frames=0, nearest=Infinity;
  const checkHold=()=>{const pose=observe(r.Tg,hold[weapon]);assert(pose.gap<.04,weapon+' support hand reaches its hold surface');triggerPeak=Math.max(triggerPeak,pose.trigger);assert(pose.crossings===0,weapon+' support glove clears the hold surface');};
  for (const move of ['idle','run','crouch']) for (const pitch of [0,-.5,.5]) {
    r.X.pit=pitch;r.play(move,'aim');r.step(35);
    checkHold();
    r.play(move,'reload');
    for(let f=1;f<=steps;f++){
      r.X.ut=(steps+1-f)/30;r.step(1);
      const state=api.XRWB.state.get(r.M);assert.equal(state?.mode,'reload',weapon+' plays authored rig');
      const phase=r.X.grip.rp, point=phase>=.34&&phase<=.53&&move==='idle'&&pitch===0?loading[weapon]:null;
      const pose=observe(state.rig,point);peak=Math.max(peak,pose.crossings);triggerPeak=Math.max(triggerPeak,pose.trigger);nearest=Math.min(nearest,pose.gap);frames++;
    }
    r.play(move,'aim');r.step(35);checkHold();assert.notEqual(api.XRWB.state.get(r.M)?.mode,'reload',weapon+' restores the held model');
  }
  assert(nearest<.029,weapon+' reaches the loading area: '+nearest.toFixed(4)+' m');
  const max={Shorty:39,Bucky:35,Sheriff:50,Marshal:25,Outlaw:39}[weapon];
  assert(peak<=max,weapon+' peak support glove crossings '+peak+' exceeds '+max);
  if (trigger) {
    const maxTrigger={Shorty:115,Bucky:140}[weapon];
    assert(triggerPeak<=maxTrigger,weapon+' peak trigger glove crossings '+triggerPeak+' exceeds '+maxTrigger);
  }
  console.log(weapon+': '+frames+' poses, peak '+peak+' support crossings'+(trigger?', '+triggerPeak+' trigger crossings':'')+', loading surface '+Math.round(nearest*1000)+' mm');
}

// Spectre uses a separate trigger-side profile across hold and magazine reload.
// Count the entire trigger glove, not only the adjusted index joint.
{
  const slug='spectre', weapon='Spectre', cfg=read('models/valorant/spectre.json');
  const api=runtime({reload:true,config:{[slug]:cfg}});
  const src=await parse(asset('spectre.glb')), anim=await parse(asset('animations/GN_Spectre.glb'));
  const clip=anim.animations.find(c=>/reload/i.test(c.name));assert(clip,'Spectre authored reload loaded');
  api.XRWB.don[weapon]={src,reload:api.xrwPartClip(clip,weapon)};
  const steps=Math.round(weapons[weapon].reloadTimeSeconds*30);
  const limits={jett:[193,200],chamber:[206,225],sage:[168,172]};
  for (const [agent,[holdLimit,reloadLimit]] of Object.entries(limits)) {
    const r=await build(agent,slug,api,{nativeAgent:fs.existsSync(asset(`agents/${agent}.glb`)),exactTemplate:true});r.Tg.name='xglb';
    const trigger=handSurfaces(r.X.sc,'R'), cache=new WeakMap(), inv=new T.Matrix4(), S=r.Tg.userData.grip.s;
    const crossings=rig=>{
      inv.copy(r.M.gun.matrixWorld).invert();
      return contact(trigger,worldSurfaces(rig,inv,cache),inv,null,S).crossings;
    };
    let holdPeak=0, reloadPeak=0, frames=0;
    for (const move of ['idle','run','crouch']) for (const pitch of [0,-.5,.5]) {
      r.X.pit=pitch;r.play(move,'aim');r.step(35);
      holdPeak=Math.max(holdPeak,crossings(r.Tg));
      r.play(move,'reload');
      for(let f=1;f<=steps;f++){
        r.X.ut=(steps+1-f)/30;r.step(1);
        const state=api.XRWB.state.get(r.M);assert.equal(state?.mode,'reload','Spectre plays authored rig');
        reloadPeak=Math.max(reloadPeak,crossings(state.rig));frames++;
      }
    }
    assert(holdPeak<=holdLimit,`Spectre ${agent} hold crossings ${holdPeak} exceed ${holdLimit}`);
    assert(reloadPeak<=reloadLimit,`Spectre ${agent} reload crossings ${reloadPeak} exceed ${reloadLimit}`);
    console.log(`Spectre ${agent}: ${frames} reload poses, ${holdPeak}/${reloadPeak} peak hold/reload trigger crossings`);
  }
}

// These stock weapons use phase-specific support paths through their magazine reloads.
// Check both the full visible gun and the magazine surface on all authored frames.
const boxes = {
  Classic: {donor:'tp-rocklan-reload-classic', jett:[24,7,311,16],chamber:[72,17,333,42],sage:[24,7,254,26]},
  Bandit: {donor:'GN_Bandit', jett:[124,8,414,4],chamber:[207,20,414,12],sage:[193,8,329,4]},
  Frenzy: {donor:'tp-rocklan-reload-frenzy', jett:[16,6,124],chamber:[79,24,166],sage:[18,7,110]},
  Guardian: {donor:'GN_Guardian', jett:[100,12,270,87,198],chamber:[100,38,228,119,150],sage:[100,4,158,92,133]},
  Stinger: {donor:'tp-rocklan-reload-stinger', jett:[88,18],chamber:[82,35],sage:[84,20]},
  Spectre: {donor:'GN_Spectre', jett:[175,50],chamber:[142,43],sage:[150,35]},
};
for (const [weapon,{donor,...limits}] of Object.entries(boxes)) {
  const slug=weapon.toLowerCase(), api=runtime({reload:true,config:{[slug]:read(`models/valorant/${slug}.json`)}});
  const src=await parse(asset(slug+'.glb')), anim=await parse(asset(`animations/${donor}.glb`));
  const clip=anim.animations.find(c=>/reload/i.test(c.name)); assert(clip,weapon+' authored reload loaded');
  api.XRWB.don[weapon]={src,reload:api.xrwPartClip(clip,weapon)};
  const steps=Math.round(weapons[weapon].reloadTimeSeconds*30);
  for (const [agent,[totalLimit,magLimit,triggerLimit,holdLimit,triggerHoldLimit]] of Object.entries(limits)) {
    const r=await build(agent,slug,api,{nativeAgent:fs.existsSync(asset(`agents/${agent}.glb`)),exactTemplate:true});r.Tg.name='xglb';
    const support=handSurfaces(r.X.sc,'L'), trigger=triggerLimit&&handSurfaces(r.X.sc,'R'), inv=new T.Matrix4(), cache=new WeakMap();
    let peak=0, magPeak=0, triggerPeak=0, holdPeak=0, triggerHoldPeak=0, poses=0;
    for (const [move,pitch] of [['idle',0],['run',.5],['crouch',-.5]]) {
      r.X.pit=pitch;r.play(move,'aim');r.step(35);
      if (holdLimit || triggerHoldLimit) {
        inv.copy(r.M.gun.matrixWorld).invert();
        const meshes=worldSurfaces(r.M.gun,inv,cache);
        if (holdLimit) holdPeak=Math.max(holdPeak,contact(support,meshes,inv).crossings);
        if (triggerHoldLimit) triggerHoldPeak=Math.max(triggerHoldPeak,contact(trigger,meshes,inv).crossings);
      }
      r.play(move,'reload');
      let withdrawn=0;
      for(let f=1;f<=steps;f++) {
        r.X.ut=(steps+1-f)/30;r.step(1);
        const G=r.X.grip, state=api.XRWB.state.get(r.M); assert.equal(state?.mode,'reload',weapon+' plays authored rig');
        assert(state.mag,weapon+' native detachable magazine');
        const seat=state.mag.position.distanceTo(state.magSeat);withdrawn=Math.max(withdrawn,seat);
        if (G.rp<=.14 || G.rp>=.83) assert(seat<1e-6,weapon+' magazine stays seated outside carry');
        inv.copy(r.M.gun.matrixWorld).invert();
        const meshes=worldSurfaces(state.rig,inv,cache), mags=meshes.filter(({name})=>/magazine/i.test(name));
        assert(mags.length,weapon+' visible magazine mesh');
        peak=Math.max(peak,contact(support,meshes,inv).crossings);
        magPeak=Math.max(magPeak,contact(support,mags,inv).crossings);
        if (trigger) triggerPeak=Math.max(triggerPeak,contact(trigger,meshes,inv).crossings);
        poses++;
      }
      assert(withdrawn>.15,weapon+' magazine visibly withdraws');
      r.play(move,'aim');r.step(35);assert.notEqual(api.XRWB.state.get(r.M)?.mode,'reload',weapon+' shows held rig again');
    }
    if (triggerHoldLimit) assert(triggerHoldPeak<=triggerHoldLimit,`${weapon} ${agent} hold trigger crossings ${triggerHoldPeak} exceed ${triggerHoldLimit}`);
    if (holdLimit) assert(holdPeak<=holdLimit,`${weapon} ${agent} hold support crossings ${holdPeak} exceed ${holdLimit}`);
    assert(peak<=totalLimit,`${weapon} ${agent} support crossings ${peak} exceed ${totalLimit}`);
    assert(magPeak<=magLimit,`${weapon} ${agent} support-to-magazine crossings ${magPeak} exceed ${magLimit}`);
    if (trigger) assert(triggerPeak<=triggerLimit,`${weapon} ${agent} trigger crossings ${triggerPeak} exceed ${triggerLimit}`);
    console.log(`${weapon} ${agent}: ${poses} reload poses, ${peak}/${magPeak} peak support-to-gun/magazine crossings${trigger ? `, ${triggerPeak} trigger` : ''}${holdLimit ? `, ${holdPeak} hold support` : ''}${triggerHoldLimit ? `, ${triggerHoldPeak} hold trigger` : ''}`);
  }
}
