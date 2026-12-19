from pathlib import Path
import re
root=Path(__file__).resolve().parents[1];p=root/'index.html';s=p.read_text();_orig=s
# Hosting switch (2026-12-15): Cloudflare asset base. Strip it from static tags / CSS urls first so exact tag matches below still hold; add it back with ?v= at the end.
CF_BASE='https://valorstrike-assets.itsmybirthdayim7.workers.dev/'
s=s.replace('<script src="'+CF_BASE,'<script src="').replace('url('+CF_BASE+'lobby-bg.png','url(lobby-bg.png')
# Asset versions (work/asset_version_runtime.js): ?v=<hash> on static tags / CSS urls is added last; strip it first so every exact tag match below still holds.
s=re.sub(r'((?:<script src="|url\()(?!https?:|data:)[^"?)]+)\?v=[0-9a-f]+', r'\1', s)
# CDN scripts carry crossorigin="anonymous" (added last, below); strip it first so every exact tag match in this script still holds.
CDN=['https://unpkg.com/three@0.149.0/build/three.min.js','https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/loaders/GLTFLoader.js','https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/utils/SkeletonUtils.js','https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js']
for u in CDN:s=s.replace('<script src="'+u+'" crossorigin="anonymous"></script>','<script src="'+u+'"></script>')
# three.js is vendored (three r170 + its GLTFLoader / SkeletonUtils, built by work/three/build.cjs into vendor/three/ with the
# r149-compat patches in work/three/patches.cjs): an index.html that still names the r149 / r147 CDN copies gets the local files.
THREE_JS={CDN[0]:'vendor/three/three.min.js',CDN[1]:'vendor/three/GLTFLoader.js',CDN[2]:'vendor/three/SkeletonUtils.js'}
for u,v in THREE_JS.items():s=s.replace('<script src="'+u+'"></script>','<script src="'+v+'"></script>')
a='// ---- VALORANT ASSET INTEGRATION ----';b='// ---- END VALORANT ASSET INTEGRATION ----'
if a in s:s=s[:s.index(a)]+s[s.index(b)+len(b):]
block=(root/'work/valorant_runtime.js').read_text();
na='// ---- ORIGINAL VALORANT MAPS ----';nb='// ---- END ORIGINAL VALORANT MAPS ----'
if na in s:s=s[:s.index(na)]+s[s.index(nb)+len(nb):]
fa='// ---- VALORANT FEEL ----';fb='// ---- END VALORANT FEEL ----'
if fa in s:s=s[:s.index(fa)]+s[s.index(fb)+len(fb):]
# Path worker (work/path_worker_runtime.js) right after the native maps: its nmPath wrapper must be the innermost one (BOT VARIETY / ropes wrap it later); the worker blob carries vendor/bot-routes.cjs as a JSON string.
pwa='// ---- PATH WORKER ----';pwb='// ---- END PATH WORKER ----'
while pwa in s:s=s[:s.index(pwa)]+s[s.index(pwb)+len(pwb):]
block+='\n'+(root/'work/native_maps_runtime.js').read_text()+'\n'+(root/'work/path_worker_runtime.js').read_text().rstrip('\n').replace('/*XPW_ROUTES_SRC*/null',__import__('json').dumps((root/'vendor/bot-routes.cjs').read_text()),1)+'\n'+(root/'work/feel_runtime.js').read_text();ra='// Repair pass: bone-following damage volumes and joint-constrained corpse physics.';rb='// ---- END REPAIR PASS ----'
if ra in s:s=s[:s.index(ra)]+s[s.index(rb)+len(rb):]
block+='\n'+(root/'work/repair_runtime.js').read_text();sa='// ---- TRUSTED ONLINE SERVER ----';sb='// ---- END TRUSTED ONLINE SERVER ----'
if sa in s:s=s[:s.index(sa)]+s[s.index(sb)+len(sb):]
block+='\n'+(root/'work/server_runtime.js').read_text().rstrip('\n');ga='// ---- WEAPON GRIP ----';gb='// ---- END WEAPON GRIP ----'
if ga in s:s=s[:s.index(ga)]+s[s.index(gb)+len(gb):]
block+='\n'+(root/'work/grip_runtime.js').read_text().rstrip('\n')
# TP Rocklan reload (work/tp_reload_runtime.js): rigged-gun stand-in for authored weapon-part reload clips, right after the grip it reads G.rp from; also the online reload-clock row reader (mpCliSnap).
xa='// ---- TP ROCKLAN RELOAD ----';xb='// ---- END TP ROCKLAN RELOAD ----'
if xa in s:s=s[:s.index(xa)]+s[s.index(xb)+len(xb):]
block+='\n'+(root/'work/tp_reload_runtime.js').read_text().rstrip('\n');ta='// ---- FOOT PLANTING ----';tb='// ---- END FOOT PLANTING ----'
if ta in s:s=s[:s.index(ta)]+s[s.index(tb)+len(tb):]
block+='\n'+(root/'work/feet_runtime.js').read_text().rstrip('\n');ha='// ---- LOCALIZED HIT FEEDBACK ----';hb='// ---- END LOCALIZED HIT FEEDBACK ----'
if ha in s:s=s[:s.index(ha)]+s[s.index(hb)+len(hb):]
block+='\n'+(root/'work/hit_feedback_runtime.js').read_text().rstrip('\n');qa='// ---- ABILITY EQUIP ----';qb='// ---- END ABILITY EQUIP ----'
if qa in s:s=s[:s.index(qa)]+s[s.index(qb)+len(qb):]
# Sova bolt flight + Jett Cloudburst flight: the shared vendor/sova-bolt.cjs and vendor/cloudburst.cjs (UMD, set window.SovaBolt / window.Cloudburst; the server imports the same files) head the block.
# work/ability_equip_runtime.js already starts with the shared vendor files (sova-bolt.cjs, meddle-decay.cjs, cloudburst.cjs); do not inline them twice.
block+='\n'+(root/'work/ability_equip_runtime.js').read_text().rstrip('\n');va='// ---- BOT VARIETY ----';vb='// ---- END BOT VARIETY ----'
if va in s:s=s[:s.index(va)]+s[s.index(vb)+len(vb):]
# Bot variety: the shared vendor/bot-routes.cjs, vendor/bot-brain.cjs and vendor/spawn-barriers.cjs (UMD, set window.BotRoutes / window.BotBrain / window.SpawnBarriers) are inlined at the head of the block.
fa2='// ---- ABILITY FIRST PERSON ----';fb2='// ---- END ABILITY FIRST PERSON ----'
if fa2 in s:s=s[:s.index(fa2)]+s[s.index(fb2)+len(fb2):]
sa='// ---- SOVA FX ----';sb='// ---- END SOVA FX ----'
if sa in s:s=s[:s.index(sa)]+s[s.index(sb)+len(sb):]
oa='// ---- OMEN FX ----';ob='// ---- END OMEN FX ----'
if oa in s:s=s[:s.index(oa)]+s[s.index(ob)+len(ob):]
wa='// ---- FX WARM ----';wb='// ---- END FX WARM ----'
if wa in s:s=s[:s.index(wa)]+s[s.index(wb)+len(wb):]
block+='\n'+(root/'work/ability_fp_runtime.js').read_text().rstrip('\n')
block+='\n'+(root/'work/omen_fx_runtime.js').read_text().rstrip('\n')
block+='\n'+(root/'work/sova_fx_runtime.js').read_text().rstrip('\n')
block+='\n'+(root/'work/fx_warm_runtime.js').read_text().rstrip('\n')
block+='\n'+(root/'work/bot_variety_runtime.js').read_text().rstrip('\n').replace(va,va+'\n'+(root/'vendor/bot-routes.cjs').read_text().rstrip('\n')+'\n'+(root/'vendor/bot-brain.cjs').read_text().rstrip('\n')+'\n'+(root/'vendor/spawn-barriers.cjs').read_text().rstrip('\n'),1);ma='// ---- BOT AMMO ----';mb='// ---- END BOT AMMO ----'
# Path worker for BOT VARIETY's own route callers (work/path_worker_late_runtime.js): right after the bot variety block (it wraps xpaCorner / xhpRoute / xhpAngles / xhpWarm).
pla='// ---- PATH WORKER (BOT VARIETY CALLERS) ----';plb='// ---- END PATH WORKER (BOT VARIETY CALLERS) ----'
while pla in s:s=s[:s.index(pla)]+s[s.index(plb)+len(plb):]
block+='\n'+(root/'work/path_worker_late_runtime.js').read_text().rstrip('\n')
while ma in s:s=s[:s.index(ma)]+s[s.index(mb)+len(mb):]
block+='\n'+(root/'work/bot_ammo_runtime.js').read_text().rstrip('\n');da='// ---- DEBUG HOOKS ----';db='// ---- END DEBUG HOOKS ----'
if da in s:s=s[:s.index(da)]+s[s.index(db)+len(db):]
block+='\n'+(root/'work/debug_runtime.js').read_text().rstrip('\n');ka='// ---- WEAPON SKINS ----';kb='// ---- END WEAPON SKINS ----'
if ka in s:s=s[:s.index(ka)]+s[s.index(kb)+len(kb):]
block+='\n'+(root/'work/skins_runtime.js').read_text().rstrip('\n').replace('/*SKINS_JSON*/null',(root/'server/src/skins.json').read_text().strip());
aa='// ---- DOWNLOADED GAME AUDIO ----';ab='// ---- END DOWNLOADED GAME AUDIO ----'
if aa in s:s=s[:s.index(aa)]+s[s.index(ab)+len(ab):]
block+='\n'+(root/'work/audio_runtime.js').read_text().rstrip('\n').replace('/*GAME_AUDIO_JSON*/null',__import__('json').dumps(__import__('json').loads((root/'audio/manifest.json').read_text()),separators=(',',':')))
# Per-sound playback level / start trim (audio/levels.json, work/audio_levels_build.cjs): {key:[gain dB, trim s]}, every entry (as index.html carries it since aa0a81df).
_lv={k:[v['g'],v['o']] for k,v in __import__('json').loads((root/'audio/levels.json').read_text())['files'].items()}
block=block.replace('/*GAME_AUDIO_LEVELS*/null',__import__('json').dumps(_lv,separators=(',',':')),1)
za='// ---- SKIN FINISHERS ----';zb='// ---- END SKIN FINISHERS ----'
if za in s:s=s[:s.index(za)]+s[s.index(zb)+len(zb):]
block+='\n'+(root/'work/finishers_runtime.js').read_text().rstrip('\n')
# Spectate POV (first-person view of the followed teammate; work/spectate_runtime.js), last: it wraps xskGet / xvFPClear / bfxBot / mpCliRS / mpCliSnap / vmTick / xHud.
pa='// ---- SPECTATE POV ----';pb='// ---- END SPECTATE POV ----'
if pa in s:s=s[:s.index(pa)]+s[s.index(pb)+len(pb):]
block+='\n'+(root/'work/spectate_runtime.js').read_text().rstrip('\n')
# Enemy info (what the scoreboard / panels may show of the enemy team; work/enemy_info_runtime.js), outermost fBotBuy / sbCred / mpCliRS wrappers.
ea='// ---- ENEMY INFO ----';eb='// ---- END ENEMY INFO ----'
if ea in s:s=s[:s.index(ea)]+s[s.index(eb)+len(eb):]
block+='\n'+(root/'work/enemy_info_runtime.js').read_text().rstrip('\n')
# Game rules (Deathmatch health packs; work/game_rules_runtime.js), outermost dmScore / dmTick / dmGo / mpCliSnap wrappers.
ra2='// ---- GAME RULES ----';rb2='// ---- END GAME RULES ----'
if ra2 in s:s=s[:s.index(ra2)]+s[s.index(rb2)+len(rb2):]
block+='\n'+(root/'work/game_rules_runtime.js').read_text().rstrip('\n')
# Rocklan movement (work/rocklan_movement_runtime.js; Eddie's movement-only pass). Before the rope ascenders so the rope climb pose stays the last xUbPost wrapper
# (and later layers such as a spike kneel override it). Movement is an isolated overlay; the base mixed/weapon/ability animation data is never rebuilt.
ma='// ---- ROCKLAN MOVEMENT ----';mb='// ---- END ROCKLAN MOVEMENT ----'
if ma in s:s=s[:s.index(ma)]+s[s.index(mb)+len(mb):]
import hashlib,json
movement_assets={name:{'bytes':(root/'models/valorant/movement'/name).stat().st_size,'sha256':hashlib.sha256((root/'models/valorant/movement'/name).read_bytes()).hexdigest()} for name in ['movement.json','movement.bin']}
block+='\n'+(root/'work/rocklan_movement_runtime.js').read_text().rstrip('\n').replace('/*MOVEMENT_ASSETS*/null',json.dumps(movement_assets,separators=(',',':')))
# Rope ascenders (Split; work/rope_runtime.js), last: nmRopes for nmEnsure, rope bots (nmNext / nmPath / xStep), row [25] (mpCliSnap / mpEnts), and the climb pose as the last xUbPost wrapper.
oa='// ---- ROPE ASCENDERS ----';ob='// ---- END ROPE ASCENDERS ----'
if oa in s:s=s[:s.index(oa)]+s[s.index(ob)+len(ob):]
block+='\n'+(root/'work/rope_runtime.js').read_text().rstrip('\n')
# Character collision (work/collide_runtime.js), last: moveP's xcPlayer, the outermost tick / fiveTick / duelTick and xSmV wrappers (bots resolve after each sim step, steer around whoever is in the way).
ca='// ---- CHARACTER COLLISION ----';cb='// ---- END CHARACTER COLLISION ----'
if ca in s:s=s[:s.index(ca)]+s[s.index(cb)+len(cb):]
block+='\n'+(root/'work/collide_runtime.js').read_text().rstrip('\n')
# Spike plant / defuse poses (work/spike_anim_runtime.js), last: wraps xUbAnim / xUbPost (after the rope climb pose), vmTick, vfCamDip, xObsEye, mpCliSnap, mpEnts.
ka2='// ---- SPIKE PLANT DEFUSE ANIM ----';kb2='// ---- END SPIKE PLANT DEFUSE ANIM ----'
if ka2 in s:s=s[:s.index(ka2)]+s[s.index(kb2)+len(kb2):]
block+='\n'+(root/'work/spike_anim_runtime.js').read_text().rstrip('\n');
# Ability animations (work/ability_anim_runtime.js), last: typed third-person cast poses as the outermost xUbPost / xgTarget wrappers, the relay xEqTpGo,
# bot casts (xBUse, FEEL ult charge), and the first-person holes (online server-cast keys: jKey / netSend; Omen From the Shadows: xAfTick).
aa2='// ---- ABILITY ANIM ----';ab2='// ---- END ABILITY ANIM ----'
if aa2 in s:s=s[:s.index(aa2)]+s[s.index(ab2)+len(ab2):]
block+='\n'+(root/'work/ability_anim_runtime.js').read_text().rstrip('\n')
# Ability targeting (work/ability_target_runtime.js), last: the tactical map overlay (From the Shadows) as the outermost okKey wrapper.
ta2='// ---- ABILITY TARGETING ----';tb2='// ---- END ABILITY TARGETING ----'
if ta2 in s:s=s[:s.index(ta2)]+s[s.index(tb2)+len(tb2):]
block+='\n'+(root/'work/ability_target_runtime.js').read_text().rstrip('\n')
# Death parity (work/death_runtime.js), last: outermost kill / allyDie / xDie / fSpawn / xVis / xKLDie / xKLReset wrappers; corpse lifetime (xdpGone, read by repair_runtime),
# thrown floor guns, the first-person death camera (xDcCam, called by the frame) and the killer portrait / N toggle on the combat report.
da2='// ---- DEATH PARITY ----';db2='// ---- END DEATH PARITY ----'
if da2 in s:s=s[:s.index(da2)]+s[s.index(db2)+len(db2):]
# Agents 18 (work/agents18_runtime.js), last: the outermost jKey / jTick / jRound / jKill / hurt wrappers for the 18 added agents.
g18a='// ---- AGENTS 18 ----';g18b='// ---- END AGENTS 18 ----'
if g18a in s:s=s[:s.index(g18a)]+s[s.index(g18b)+len(g18b):]
block+='\n'+(root/'work/agents18_runtime.js').read_text().rstrip('\n')
block+='\n'+(root/'work/death_runtime.js').read_text().rstrip('\n')
# Kingdom Archives content (work/ka_content_runtime.js), outermost: wraps xHitKillSfx / kfeed / SFX.roundStart / agentSelect / goProf.
kca='// ---- KINGDOM ARCHIVES CONTENT ----';kcb='// ---- END KINGDOM ARCHIVES CONTENT ----'
if kca in s:s=s[:s.index(kca)]+s[s.index(kcb)+len(kcb):]
block+='\n'+(root/'work/ka_content_runtime.js').read_text().rstrip('\n')
# Kingdom Archives device models (work/ka_devices_runtime.js), after KA content: wraps the
# gkx*/dlx*/vyx* fx spawn functions so newer-agent creatures/devices use the real glb models.
kda='// ---- KINGDOM ARCHIVES DEVICE MODELS ----';kdb='// ---- END KINGDOM ARCHIVES DEVICE MODELS ----'
if kda in s:s=s[:s.index(kda)]+s[s.index(kdb)+len(kdb):]
block+='\n'+(root/'work/ka_devices_runtime.js').read_text().rstrip('\n')
# Interactive doors, last (as index.html carries them since 574c343b): vendor/doors.cjs (UMD, sets window.XDoors; shared with the server's
# spike.js) then work/doors_runtime.js (client half: map panels, tick, collision / shot / USE / snapshot hooks), in one marked block.
xda='// ---- INTERACTIVE DOORS ----';xdb='// ---- END INTERACTIVE DOORS ----'
while xda in s:s=s[:s.index(xda)]+s[s.index(xdb)+len(xdb):]
block+='\n'+xda+'\n'+(root/'vendor/doors.cjs').read_text()+'\n'+(root/'work/doors_runtime.js').read_text().rstrip('\n')+'\n\n'+xdb
# Ability Preview block: replace it in place when index.html already has one (the page keeps it after the B8-B12 look passes, not at
# the xReady mark); append it to the install block only when it is missing. Never add a second copy.
apa='// ---- ABILITY PREVIEW';apb='// ---- END ABILITY PREVIEW ----'
aprt=(root/'work/ability_preview_runtime.js').read_text().rstrip('\n')
if apa in s:
 _i=s.index(apa); _j=s.index(apb,_i)+len(apb); s=s[:_i]+aprt+s[_j:]
else:
 block+='\n'+aprt
# Ability models (work/ability_models_runtime.js): the 49 Kingdom Archives ability glb models on the cast / placed object / projectile fx.
ama='// ---- ABILITY MODELS ----';amb='// ---- END ABILITY MODELS ----'
if ama in s:s=s[:s.index(ama)]+s[s.index(amb)+len(amb):]
block+='\n'+ama+'\n'+(root/'work/ability_models_runtime.js').read_text().rstrip('\n')+'\n'+amb
# Made ability models (work/made_models_runtime.js + work/made_hooks_*.js): the made glb models under models/made on cast / placed fx.
mma='// ---- MADE MODELS ----';mmb='// ---- END MADE MODELS ----'
if mma in s:s=s[:s.index(mma)]+s[s.index(mmb)+len(mmb):]
_mad=[(root/'work/made_models_runtime.js').read_text().rstrip('\n')]
for _f in sorted((root/'work').glob('made_hooks_*.js')):
 _t=_f.read_text().strip()
 if _t:_mad.append('// '+_f.name+'\n(function () {\nvar MAD = (0, eval)("this").MAD;\nif (!MAD) return;\n'+_t+'\n})();')
block+='\n'+mma+'\n'+'\n'.join(_mad)+'\n'+mmb
mark='xReady = true; // every mode is initialised; lobby launches may now start them';s=s.replace(mark,block+'\n'+mark)
if '<script src="models/valorant/manifest.js"></script>' not in s:s=s.replace('<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>','<script src="models/valorant/manifest.js"></script>\n<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>')
# Find the actual three script tag, which may use an onerror handler.
if '<script src="models/valorant/manifest.js"></script>' not in s:s=s.replace('<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/loaders/GLTFLoader.js"></script>','<script src="models/valorant/manifest.js"></script>\n<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/loaders/GLTFLoader.js"></script>')
start=s.index('  F: { Classic:',s.index('var XGM ='));end=s.index('\nfunction xGmFiles',start)
weapons='Classic Shorty Frenzy Ghost Bandit Sheriff Stinger Spectre Bucky Judge Bulldog Guardian Warden Phantom Vandal Marshal Outlaw Operator Ares Odin Knife'.split()
s=s[:start]+'  F: { '+', '.join(w+': "valorant/'+('melee' if w=='Knife' else w.lower())+'"' for w in weapons)+' },\n  V: {} };'+s[end:]
s=s.replace('XGM.src[k] = g && g.scene; done();','XV.guns[k] = g; XGM.src[k] = g && xvStatic(g, XV.config[k.split("/").pop()]); done();')
s=s.replace('else rot.rotation.y = Math.PI / 2; // source guns point +X with +Y up; the knife blade points +Y','else rot.rotation.y = -Math.PI / 2; // native Valorant weapons point -X')
s=s.replace('if (w === "Knife") rot.rotation.set(-Math.PI / 2, 0, Math.PI / 2, "ZXY");','if (w === "Knife") rot.rotation.set(0, -Math.PI / 2, 0);')
s=s.replace('"models/decor/" + name + ".glb"','"models/valorant/environment/" + name + ".glb"')
s=re.sub(r'<p class="x-foot">.*?</p>','<p class="x-foot">Fan project. Not affiliated with or endorsed by Riot Games. VALORANT models, textures and native animations © Riot Games, sourced via Kingdom Archives. Original map scenes from the community Blender ports by Cracker646. Movement animations retargeted from Quaternius (CC0). See models/valorant/SOURCES.md.</p>',s,count=1)
if '<script src="vendor/three-mesh-bvh.umd.js"></script>' not in s:s=s.replace('<script src="models/valorant/manifest.js"></script>','<script src="models/valorant/manifest.js"></script>\n<script src="vendor/three-mesh-bvh.umd.js"></script>')
# Bot sight and fire origins must follow native map elevation.
for owner in ['a','b','o']:
 s=s.replace(owner+'.g.position.x, 1.5, '+owner+'.g.position.z',owner+'.g.position.x, '+owner+'.g.position.y + 1.5, '+owner+'.g.position.z')
for name in ['p','q']:
 for h in ['1.5','1.6','1.7','1.75']:
  s=s.replace('.set('+name+'.x, '+h+', '+name+'.z)', '.set('+name+'.x, ('+name+'.y || 0) + '+h+', '+name+'.z)')
s=s.replace('const inSite = (p) => Object.keys(SITES).find((k) => Math.abs(p.x - SITES[k][0]) < 7 && Math.abs(p.z - SITES[k][1]) < 6);', 'const inSite = (p) => { const C=typeof nmActive === \"function\" && nmActive(); if(C && C.plants) return nmPlant(C,p.x,p.z); return Object.keys(SITES).find((k) => Math.abs(p.x - SITES[k][0]) < 7 && Math.abs(p.z - SITES[k][1]) < 6); };')
for name in ['p','q']:
 for h in ['1.5','1.6','1.7','1.75']:
  s=s.replace('.set('+name+'.x, '+name+'.y + '+h+', '+name+'.z)', '.set('+name+'.x, ('+name+'.y || 0) + '+h+', '+name+'.z)')
for src in ['vendor/barrier-mesh.cjs','models/valorant/weapon-calibration.js','vendor/valorant-feel.js','models/valorant/agents/manifest.js','vendor/hit-impact.js']:
 if '<script src="'+src+'"></script>' not in s:s=s.replace('<script src="models/valorant/manifest.js"></script>', '<script src="models/valorant/manifest.js"></script>\n<script src="'+src+'"></script>')
s=re.sub(r'\n{3,}(?=// ---- VALORANT ASSET INTEGRATION ----)', '\n\n', s)
# Preserve elevation when handing the visible rig and weapon to corpse animation.
s=s.replace('c.m.position.set(p.x, 0, p.z)', 'c.m.position.set(p.x, p.y, p.z)')
s=s.replace('gn.position.set(p.x + Math.sin(ry + 1.2) * 0.7, 0.05, p.z + Math.cos(ry + 1.2) * 0.7)', 'gn.position.set(p.x + Math.sin(ry + 1.2) * 0.7, p.y + 0.05, p.z + Math.cos(ry + 1.2) * 0.7)')
# Allocation-free Math.hypot (work/hypot_runtime.js): its own inline <script> right after the analytics stub, before three.js
# and every game script, so all ~450 call sites get it (V8's builtin allocates per call). Re-inserted on every run.
ha3='<script>/* perf2: allocation-free Math.hypot.'
if ha3 in s:i3=s.index(ha3);s=s[:i3]+s[s.index('</script>\n',i3)+len('</script>\n'):]
va3='<script>window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };</script>\n'
s=s.replace(va3,va3+'<script>'+(root/'work/hypot_runtime.js').read_text().rstrip('\n')+'</script>\n',1)
# Asset loader retry + concurrency cap (work/loader_retry_runtime.js): its own inline <script> right after GLTFLoader.js (it replaces
# three's ImageBitmapLoader / ImageLoader / FileLoader .load before any glTF load starts). Re-inserted on every run.
la3='<script>// ---- LOADER RETRY ----'
if la3 in s:i3=s.index(la3);s=s[:i3]+s[s.index('</script>\n',i3)+len('</script>\n'):]
ga3='<script src="vendor/three/GLTFLoader.js"></script>\n'
assert s.count(ga3)==1,'GLTFLoader script tag'
s=s.replace(ga3,ga3+'<script>'+(root/'work/loader_retry_runtime.js').read_text().rstrip('\n')+'</script>\n',1)
# Crash report (work/crash_report_runtime.js): its own inline <script> first after the analytics stub, so it records errors,
# WebGL context loss and the load stage from the very start (iOS user 2026-11-03: online match -> black screen / menu / "Script error").
# Asset versions (work/asset_version_runtime.js): its own inline <script> right after the analytics stub (the crash report,
# inserted next, goes in front of it), before any script, image or fetch asks for a file. VSV = git blob hash (10 hex) of
# every tracked file under models/ audio/ vendor/ (+ lobby-bg.png, favicon.ico), as a path tree. From the git index, so
# it works in CI's sparse checkout; the static tags and the CSS url() of those files get the same ?v= here.
import subprocess
av3='<script>// ---- ASSET VERSIONS ----'
if av3 in s:i3=s.index(av3);s=s[:i3]+s[s.index('</script>\n',i3)+len('</script>\n'):]
_ls=subprocess.run(['git','-C',str(root),'ls-files','-s','-z','--','models','audio','vendor','assets','lobby-bg.png','favicon.ico'],check=True,capture_output=True).stdout.decode('utf-8').split('\0')
_vt={};_vf={}
for _e in _ls:
 if not _e:continue
 _m,_tab=_e.split('\t',1);_h=_m.split()[1][:10];assert not _tab.endswith('/'),'sparse index entry '+_tab
 _vf[_tab]=_h;_d=_vt
 for _x in _tab.split('/')[:-1]:_d=_d.setdefault(_x,{})
 _d[_tab.split('/')[-1]]=_h
assert len(_vf)>1000,'asset version table too small'
s=s.replace(va3,va3+'<script>'+(root/'work/asset_version_runtime.js').read_text().rstrip('\n').replace('/*ASSET_VERSIONS*/null',json.dumps(_vt,separators=(',',':'),sort_keys=True),1)+'</script>\n',1)
def _av(m):
 f=m.group(2);return m.group(1)+CF_BASE+f+('?v='+_vf[f] if f in _vf else '')
s=re.sub(r'(<script src=")((?:models|vendor|audio|assets)/[^"?]+)(?=")',_av,s)
s=re.sub(r'(url\()(lobby-bg\.png)(?=\))',_av,s)
# Hosting switch (2026-12-15): Cloudflare base on direct URLs that skip vsAssetUrl (HANDOFF.md).
s=re.sub(r'<link rel="icon" href="(?:https://valorstrike-assets\.itsmybirthdayim7\.workers\.dev/|/)?favicon\.ico(?:\?v=[0-9a-f]+)?"', lambda m: '<link rel="icon" href="'+CF_BASE+'favicon.ico'+('?v='+_vf['favicon.ico'] if 'favicon.ico' in _vf else '')+'"', s, count=1)
s=s.replace('u="url(models/valorant/agents/portraits/"+k+".png)"','u="url(" + VS_ASSET_BASE + "models/valorant/agents/portraits/"+k+".png)"')
s=s.replace('? "models/valorant/agents/portraits/" + a + ".png" : "";','? (typeof VS_ASSET_BASE === "string" ? VS_ASSET_BASE : "") + "models/valorant/agents/portraits/" + a + ".png" : "";')
s=s.replace("'url(\"models/valorant/maps/'+map+'/loading.jpg\")'","'url(\"'+VS_ASSET_BASE+'models/valorant/maps/'+map+'/loading.jpg\")'")
s=s.replace("'url(\"models/valorant/maps/'+m+'/loading.jpg\")'","'url(\"'+VS_ASSET_BASE+'models/valorant/maps/'+m+'/loading.jpg\")'")
s=s.replace("'url(\"models/valorant/maps/' + map + '/loading.jpg\")'","'url(\"'+VS_ASSET_BASE+'models/valorant/maps/' + map + '/loading.jpg\")'")
if 'var pickImg' not in s:
 s=s.replace('if (!lb || !pickH || !pickH.img) return;','if (!lb || !pickH || !pickH.img) return;\n    var pickImg = /^https?:/.test(pickH.img) ? pickH.img : VS_ASSET_BASE + pickH.img;',1)
s=s.replace('"linear-gradient(180deg,rgba(15,25,35,.55),rgba(15,25,35,.85) 60%,#0f1923),url(" + pickH.img + ") center/cover no-repeat";','"linear-gradient(180deg,rgba(15,25,35,.55),rgba(15,25,35,.85) 60%,#0f1923),url(" + pickImg + ") center/cover no-repeat";')
s=s.replace('      v.poster = pickH.img;','      v.poster = pickImg;')
ca3='<script>// ---- CRASH REPORT ----'
if ca3 in s:i3=s.index(ca3);s=s[:i3]+s[s.index('</script>\n',i3)+len('</script>\n'):]
s=s.replace(va3,va3+'<script>'+(root/'work/crash_report_runtime.js').read_text().rstrip('\n')+'</script>\n',1)
# Cross-origin CDN scripts load with CORS (unpkg / jsDelivr answer Access-Control-Allow-Origin: *): an exception thrown inside
# three.js / GLTFLoader / SkeletonUtils reaches window.onerror with its real message and line instead of WebKit's muted "Script error."
for u in CDN:s=s.replace('<script src="'+u+'"></script>','<script src="'+u+'" crossorigin="anonymous"></script>')
# Guard invariant: native_maps_runtime.js is embedded verbatim above; both it and the generated page must keep
# the Show Map Region Names check inside the native xLoc wrapper (test_combat_hitch.cjs). Refuse to write otherwise.
_nm_guard="if(typeof xMapNamesOn==='function'&&!xMapNamesOn())return '';"
assert _nm_guard in (root/'work/native_maps_runtime.js').read_text(),'work/native_maps_runtime.js lost its xLoc map-names guard'
assert _nm_guard in block,'generated native maps block lost its xLoc map-names guard'
assert _nm_guard in s,'index.html lost its native xLoc map-names guard'
# No-drop guard: index.html side code that the runtime files do not carry must survive every install. Check a fixed list of
# index-only names (work/install_index_guard.json) plus every block marker and the line count; on any missing or duplicated
# piece, write the original index.html back and stop with an error so a wiped file cannot be committed.
_g=json.loads((root/'work/install_index_guard.json').read_text())
_bad=[]
for _n in _g['names']:
 _c0=_orig.count(_n)
 if _c0 and s.count(_n)<_c0:_bad.append('%s (%d of %d left)'%(_n,s.count(_n),_c0))
_mk=re.compile(r'^// ---- (?!END )[^\n]* ----$',re.M)
_m0=_mk.findall(_orig)
for _m in sorted(set(_m0)):
 if s.count(_m)<_m0.count(_m):_bad.append('block marker missing: '+_m)
 elif s.count(_m)>_m0.count(_m) and _m not in ('// ---- INTERACTIVE DOORS ----',):_bad.append('block marker duplicated: '+_m)
if s.count('\n')<_orig.count('\n')-2:_bad.append('line count shrank: %d -> %d'%(_orig.count('\n'),s.count('\n')))
if 'root.SovaBolt=factory' in s and s.count('root.SovaBolt=factory')!=1:_bad.append('SovaBolt inlined %d times'%s.count('root.SovaBolt=factory'))
if _bad:
 p.write_text(_orig)
 raise SystemExit('install_valorant: guard failed, index.html restored: '+'; '.join(_bad[:12]))
p.write_text(s)
