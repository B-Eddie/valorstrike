// Valorant-style outgoing hit VFX (patch 1.07 model). Opaque-ish normal blending so the flash reads on bright walls; fades by shrinking.
// Sized to read on screen (a 5 cm puff was ~2 px at 15 m: "hit sparks aren't showing"), with a minimum angular size at range.
// Fixed pools: two instanced draw calls, no per-hit GPU/DOM allocation.
//  kind 0 SPARK  client-predicted contact: tiny, world-space, never attached, never a damage confirmation
//  kind 1 BODY   confirmed body/leg hit: starburst attached to the struck bone, moves with it (crouch, strafe)
//  kind 2 HEAD   confirmed headshot: distinct white star, deliberately SMALLER than BODY so the head stays trackable
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;else {let C;root.HitImpact=function(scene,count){C=C||factory(root.THREE);return new C(scene,count);};}})(typeof globalThis!=='undefined'?globalThis:this,function(T){
  'use strict';
  const SHARDS=8;
  // Sizes are metres at the hit; ang is the smallest angular size (radians) the core keeps at range, so a far hit still
  // reads on screen like Valorant's (body core ~0.75 deg, about 11 px at 1080p / 75 deg FOV); streaks and reach scale with it.
  //          life   core   coreStretch  shards reach  shardLen shardW  core rgb            shard rgb           rise   ang
  // Look (feel lane 2026-12-03): VALORANT draws no blood. A confirmed hit is a white-hot starburst: pale core, thin yellow-orange rays
  // from the centre (ref: VALORANT range frame 720p, r/VALORANT "what each visual indicator means": bright core ~10 px, rays ~23 px
  // tip to tip at ~15 m, core rgb ~(254,253,220), rays (253,214,157) into orange; pcgamer hit-reg frame: the head hit is a small
  // white star). Head stays smaller than body (patch 1.07). Short life (0.2 s body: shorter stopped reading on screen in play tests).
  //          life   core   coreStretch  rays  reach(unused) rayLen rayW   core rgb            ray rgb             rise   ang
  const KIND=[{life:.07,core:.04,cy:1,n:4,reach:0,len:.07,w:.012,cr:[1,.95,.8],sr:[1,.85,.5],gain:.85,rise:0,ang:.004},
              {life:.2,core:.13,cy:1,n:8,reach:0,len:.34,w:.05,cr:[1,.94,.66],sr:[1,.8,.36],gain:1,rise:0,ang:.015},
              {life:.16,core:.085,cy:1,n:7,reach:0,len:.22,w:.032,cr:[1,.99,.92],sr:[1,.92,.6],gain:1,rise:0,ang:.0105}];
  const PULL=.3; // drawn this far toward the eye along the eye ray (same screen spot): the struck model it is attached to never buries it
  return class HitImpact {
    constructor(scene,count=24){
      this.scene=scene;this.count=count;this.cursor=0;this.serial=0;this.emitted=[0,0,0];
      this.items=Array.from({length:count},()=>({age:1,life:.2,kind:0,anchor:null,local:new T.Vector3(),point:new T.Vector3(),head:false,predicted:false,seed:0}));
      this.obj=new T.Object3D();this.q=new T.Quaternion();this.spin=new T.Quaternion();this.axis=new T.Vector3(0,0,1);this.v=new T.Vector3();this.right=new T.Vector3();this.up=new T.Vector3();this.eye=new T.Vector3();this.col=new T.Color();this.inv=new T.Matrix4();this.zero=new T.Matrix4().makeScale(0,0,0);
      const make=(geometry,n,name)=>{const mat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.92,depthWrite:false,depthTest:true,blending:T.NormalBlending,toneMapped:false,side:T.DoubleSide,forceSinglePass:true});/* flat shards / core: one pass (three r149 drew transparent DoubleSide twice and re-resolved the program each pass, on every hit) */
        const m=new T.InstancedMesh(geometry,mat,n);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.raycast=()=>{};m.name=name;m.visible=false;
        for(let i=0;i<n;i++){m.setMatrixAt(i,this.zero);m.setColorAt(i,this.col.setRGB(0,0,0));}scene.add(m);return m;};
      const shard=new T.BufferGeometry();shard.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,-.5,0,.5,.5,0],3));
      this.shards=make(shard,count*SHARDS,'character-hit-impact-shards');
      // blood-drop core: 6-sided blob (two quads' worth of triangles) instead of a sharp diamond
      const c=[],R=.5;for(let k=0;k<6;k++){const a0=k/6*Math.PI*2,a1=(k+1)/6*Math.PI*2;c.push(0,0,0,Math.cos(a0)*R,Math.sin(a0)*R,0,Math.cos(a1)*R,Math.sin(a1)*R,0);}
      const core=new T.BufferGeometry();core.setAttribute('position',new T.Float32BufferAttribute(c,3));
      this.cores=make(core,count,'character-hit-impact');
    }
    // point: world-space hit point. anchor: the struck bone/part (ignored for predicted sparks: they stay where the bullet landed)
    emit(point,anchor,head=false,predicted=false){
      if(!point||![point.x,point.y,point.z].every(Number.isFinite))return false;
      const kind=predicted?0:head?2:1,K=KIND[kind],e=this.items[this.cursor++%this.count];
      e.age=0;e.kind=kind;e.life=K.life;e.head=kind===2;e.predicted=kind===0;e.seed=++this.serial;e.point.copy(point);e.anchor=kind===0?null:(anchor||null);this.emitted[kind]++;this.idle=false;
      if(e.anchor){e.anchor.updateWorldMatrix(true,false);this.inv.copy(e.anchor.matrixWorld).invert();e.local.copy(point).applyMatrix4(this.inv);}return true;
    }
    active(kind){let n=0;for(const e of this.items)if(e.age<e.life&&(kind===undefined||e.kind===kind))n++;return n;}
    tick(dt,camera){
      if(!camera||this.idle)return;dt=Number.isFinite(dt)?Math.max(0,Math.min(.1,dt)):0;
      camera.getWorldQuaternion(this.q);camera.getWorldPosition(this.eye);this.right.set(1,0,0).applyQuaternion(this.q);this.up.set(0,1,0).applyQuaternion(this.q);
      let active=0;
      for(let i=0;i<this.count;i++){
        const e=this.items[i];e.age+=dt;
        if(e.age>=e.life){e.anchor=null;this.cores.setMatrixAt(i,this.zero);for(let j=0;j<SHARDS;j++)this.shards.setMatrixAt(i*SHARDS+j,this.zero);continue;}
        active++;if(e.anchor){if(!e.anchor.parent&&e.anchor.type!=='Scene'){e.anchor=null;}else{e.anchor.updateWorldMatrix(true,false);e.point.copy(e.local).applyMatrix4(e.anchor.matrixWorld);}}
        const K=KIND[e.kind],t=e.age/e.life,shrink=t<.3?1:1-(t-.3)/.7,fade=(1-.35*t)*K.gain;
        this.v.subVectors(this.eye,e.point);const dist=this.v.length(),pull=Math.min(PULL,dist*.5),g=Math.max(1,K.ang*Math.max(0,dist-pull)/K.core),size=K.core*g*(1+t*.8)*shrink;
        this.v.multiplyScalar(dist>1e-6?pull/dist:0);
        this.obj.position.copy(e.point).add(this.v).addScaledVector(this.up,K.rise*g*t);this.obj.quaternion.copy(this.q);this.obj.scale.set(size,size*K.cy,1);this.obj.updateMatrix();this.cores.setMatrixAt(i,this.obj.matrix);
        this.col.setRGB(K.cr[0],K.cr[1],K.cr[2]).multiplyScalar(fade);this.cores.setColorAt(i,this.col);
        for(let j=0;j<SHARDS;j++){
          const index=i*SHARDS+j;if(j>=K.n){this.shards.setMatrixAt(index,this.zero);continue;}
          const angle=j/K.n*Math.PI*2+(e.seed*2.399963),rl=K.len*g*(.75+.45*t)*shrink*(j&1?.62:1),reach=rl*.5,x=Math.cos(angle),y=Math.sin(angle); /* ray: base at the centre, point outward; alternate rays shorter (star) */
          this.obj.position.copy(e.point).add(this.v).addScaledVector(this.right,x*reach).addScaledVector(this.up,y*reach+K.rise*g*t);
          this.spin.setFromAxisAngle(this.axis,angle+Math.PI); /* wedge apex (local -x) points outward */this.obj.quaternion.copy(this.q).multiply(this.spin);this.obj.scale.set(rl,K.w*g*shrink,1);this.obj.updateMatrix();this.shards.setMatrixAt(index,this.obj.matrix);
          this.col.setRGB(K.sr[0],K.sr[1],K.sr[2]).multiplyScalar(fade);this.shards.setColorAt(index,this.col);
        }
      }
      for(const m of [this.cores,this.shards]){if(!m.parent)this.scene.add(m);m.visible=active>0;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}
      this.idle=active===0;
    }
    clear(){for(const e of this.items){e.age=e.life;e.anchor=null;}this.cores.visible=this.shards.visible=false;}
    dispose(){this.clear();for(const m of [this.cores,this.shards]){m.removeFromParent();m.geometry.dispose();m.material.dispose();}}
  };
});
