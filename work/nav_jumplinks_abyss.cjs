// Abyss jump links (run AFTER work/nav_patch_abyss.cjs; idempotent; re-run it after any refine_native_collision.js abyss regeneration):
//   node work/nav_jumplinks_abyss.cjs
// Writes navigation.json `jumpLinks:[[nodeA,nodeB],...]` (models/valorant/maps/abyss + server/public/worlds/abyss). Each pair spans a void gap the
// real motor CAN jump (3.75-4.5 m, see the JUMP STUDY in nav_patch_abyss.cjs): B Danger plank both ends, A Secret west and east end.
// The shared motor leash (motor.cjs leashGrid(...,links) / leashLink) accepts a 1.2 m half-width corridor along each segment, y from the lower
// end -0.3 to the higher end +1.6, so a HUMAN player's jump is not cut mid-air. Nav adjacency is NOT changed: bots never path over a link,
// the playable set / PVS / spawn-barrier data are unaffected.
const fs=require('fs'),path=require('path');const root=path.join(__dirname,'..');
const LINKS=[[89,90],[98,97],[7472,7876],[8520,8518]]; // B Danger near end, B Danger far end, A Secret west (from A Link), A Secret east
const dirs=[path.join(root,'models/valorant/maps/abyss'),path.join(root,'server/public/worlds/abyss')];
for(const d of dirs){const f=path.join(d,'navigation.json');if(!fs.existsSync(f))continue;const nav=JSON.parse(fs.readFileSync(f));
 for(const [a,b] of LINKS){const A=nav.nodes[a],B=nav.nodes[b];if(!A||!B)throw new Error('node missing '+a+','+b);const L=Math.hypot(A[0]-B[0],A[2]-B[2]);if(L<3||L>5)throw new Error('link '+a+'-'+b+' length '+L+' not a jump gap (nav regenerated? indices moved)');}
 nav.jumpLinks=LINKS;fs.writeFileSync(f,JSON.stringify(nav));console.log(f,'jumpLinks',LINKS.length);}
