// Server recall of Cypher Spycam (20 s, aimed within 8 m) and Chamber Rendezvous (30 s, out of teleport range).
import assert from 'node:assert/strict';
import {recallDevice,tickRecall} from '../server/src/abilities.js';
const cam=(o)=>({id:7,kind:'spycam',owner:1,p:[0,1.6,-5],...o});
const mkS=(u,effs)=>({time:100,roundDelay:0,units:[u],effects:effs});
const cy=(o)=>({id:1,agent:'Cypher',alive:true,loading:false,x:0,y:0,z:0,look:0,pitch:0,ability:{c:0,q:0,e:0,rb:undefined},...o});
{const u=cy(),dart={id:8,kind:'dart',owner:1,body:7},s=mkS(u,[cam(),dart]);
 assert.equal(recallDevice(s,u,'e'),true);assert.equal(s.effects.length,0,'camera and its dart removed');
 s.time=119.9;tickRecall(s);assert.equal(u.ability.e,0,'refused inside 20 s');s.time=120.1;tickRecall(s);assert.equal(u.ability.e,1,'charge back after 20 s');}
{const u=cy({look:Math.PI/2}),s=mkS(u,[cam()]);assert.equal(recallDevice(s,u,'e'),false,'not aimed at it');assert.equal(s.effects.length,1);}
{const u=cy(),s=mkS(u,[cam({p:[0,1.6,-12]})]);assert.equal(recallDevice(s,u,'e'),false,'beyond 8 m');}
{const u=cy(),s=mkS(u,[cam({owner:2})]);assert.equal(recallDevice(s,u,'e'),false,'enemy/other owner cannot recall');assert.equal(s.effects.length,1);}
{const u=cy({alive:false}),s=mkS(u,[cam()]);assert.equal(recallDevice(s,u,'e'),false,'dead owner');}
{const u=cy({ability:{c:0,q:0,e:1}}),s=mkS(u,[cam()]);assert.equal(recallDevice(s,u,'e'),false,'held charge is not a recall');}
const ch=(o)=>({id:1,agent:'Chamber',alive:true,loading:false,x:0,y:0,z:0,ability:{c:0,q:0,e:0,anchor:[30,0,0]},...o});
const rd=(o)=>({id:3,kind:'rdvanchor',owner:1,p:[30,0,0],...o});
{const u=ch(),s=mkS(u,[rd()]);assert.equal(recallDevice(s,u,'e'),true);assert.equal(u.ability.anchor,null);assert.equal(s.effects.length,0);
 s.time=129.9;tickRecall(s);assert.equal(u.ability.e,0);s.time=130.1;tickRecall(s);assert.equal(u.ability.e,1,'Rendezvous charge back after 30 s');}
{const u=ch({alive:false}),s=mkS(u,[rd()]);assert.equal(recallDevice(s,u,'e'),false,'dead owner');}
{const u=ch(),s=mkS(u,[rd({owner:2})]);assert.equal(recallDevice(s,u,'e'),false,'enemy cannot recall');assert.equal(s.effects.length,1);}
{const u=ch({ability:{c:0,q:0,e:0,anchor:null}}),s=mkS(u,[]);assert.equal(recallDevice(s,u,'e'),false,'destroyed / none');}
{const u=ch({x:20}),s=mkS(u,[rd()]);assert.equal(recallDevice(s,u,'e'),false,'in teleport range: key teleports, not recall');assert.equal(s.effects.length,1);}
console.log('test_device_recall_spycam_rdv: ok');
