const N='/Users/eddieb/.npm/_npx/39bd747c6932aaf5/node_modules/';
const {NodeIO}=require(N+'@gltf-transform/core');const {ALL_EXTENSIONS}=require(N+'@gltf-transform/extensions');const {textureCompress}=require(N+'@gltf-transform/functions');const sharp=require(N+'sharp');
const fs=require('fs'),path=require('path');
(async()=>{const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);const src='/Users/eddieb/Coding_Projects/valorstrike/models/valorant/agents',dst=src.replace('/agents','/agents-m');fs.mkdirSync(dst,{recursive:true});
const only=process.argv[2];let tot0=0,tot1=0;
for(const f of fs.readdirSync(src).filter(f=>f.endsWith('.glb')&&(!only||f===only))){const d=await io.read(path.join(src,f));await d.transform(textureCompress({encoder:sharp,targetFormat:'webp',resize:[512,512],quality:85}));await io.write(path.join(dst,f),d);const a=fs.statSync(path.join(src,f)).size,b=fs.statSync(path.join(dst,f)).size;tot0+=a;tot1+=b;console.log(f,(a/1048576).toFixed(1),'->',(b/1048576).toFixed(1));}
console.log('total',(tot0/1048576).toFixed(0),'->',(tot1/1048576).toFixed(0),'MB');})().catch(e=>{console.error(e);process.exit(1)});
