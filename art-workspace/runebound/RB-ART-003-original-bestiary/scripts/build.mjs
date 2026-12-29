import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {actor,stage,specials,gifs,roster,info,at,root} from './export.mjs';
const sharp=createRequire(import.meta.url)('sharp');
const partial=process.argv.includes('--partial');
const inputs=process.argv.slice(2).filter(x=>x!=='--partial'),pilot=inputs[0]||path.resolve(root,'../RB-ART-002-first-fights/runtime/battle/hero/default.png');
const M={packId:'RB-ART-003',title:'The Original Bestiary',version:'1.0.0',status:partial?'partial-export-for-owner-review':'exported-for-owner-review',mainReference:'7cd81fecc799218c5e8d68c1d1541f6a2deda41c',contract:'docs/runebound-last-flame/ART-REQUEST.md',previousPack:'../RB-ART-002-first-fights',actors:{},stages:{},specialPortraits:[],sources:[],previews:[],notes:[
 'Art only. No runtime registrations, events, game IDs, drops, balance, saves or gameplay are modified.',
 'Current zone registry IDs from src/data/monsters.js; world boss id from src/data/worldboss.js. Existing source portraits are preserved for goblin, ent, skeleton and spider.',
 'Native PNG frame grid: eight columns and four rows, 25 distinct drawn poses selected in row-major source order; common pivot per actor, attack contact index 3. Feet/ground or hover offset per frame. Unused atlas cells are transparent.',
 'Visual contact must be driven by actual game events; the gantry-arm motions of the Vigil never add a separate physical attack to its aura mechanic.',
 'Exported previously unmapped zone enemies have matching static portraits cropped from individually authored idle poses. The Vigil, when exported, adds a static portrait. Special encounter portraits are static only, keyed by context and exact existing name/selector, not new game IDs.',
 'Keep original existing hero customization and the RB-ART-002 appearance pilot constraints. Static pose for the Understudy is an artistic concept, not proof of a matching player build. Do not replace truthfully derived visuals.',
 'Mockups are art-only compositions, not browser screenshots. Use responsive scale and keep large bosses inside the usable stage; no visual timing or collision drives mechanics.'
]};
const frames={};
const prior=fs.existsSync(at('manifest.json'))?JSON.parse(fs.readFileSync(at('manifest.json'))):{};
for(const a of roster.actors){
 if(partial&&!fs.existsSync(at('source/'+a.id+'.png')))continue;
 const o=await actor(a);M.actors[a.id]=o.entry;frames[a.id]=o.frames;
 if(prior.actors?.[a.id]?.sha256!==o.entry.sha256||!fs.existsSync(at('preview/'+a.id+'-combat.gif')))await gifs(o.entry,o.frames);
 console.log('Built',a.id,o.entry.cell.join('x'),o.entry.actualIdleHeight);
}
for(const s of roster.stages){if(partial&&!fs.existsSync(at('source/stage-'+s.id+'.png')))continue;M.stages[s.id]=await stage(s);console.log('Built arena',s.id);}
M.specialPortraits=await specials();
const xml=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const label=(w,h,txt,sub='')=>Buffer.from(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#252521"/><text x="${w/2}" y="20" fill="#ead6aa" font-family="DejaVu Sans" text-anchor="middle" font-size="14" font-weight="600">${xml(txt)}</text>${sub?`<text x="${w/2}" y="37" fill="#b0a995" font-family="DejaVu Sans" text-anchor="middle" font-size="11">${xml(sub)}</text>`:''}</svg>`);
const artframe=async (f,N,scale=1)=>sharp(f.data,{raw:{width:N,height:N,channels:4}}).resize(Math.round(N*scale),Math.round(N*scale)).png().toBuffer();
async function montage(panels,cols,w,h,out){
 const rows=Math.ceil(panels.length/cols),comps=[];
 for(let i=0;i<panels.length;i++)comps.push({input:panels[i],left:(i%cols)*w,top:Math.floor(i/cols)*h});
 await sharp({create:{width:w*cols,height:rows*h,channels:4,background:'#282620'}}).composite(comps).jpeg({quality:93}).toFile(at(out));
}
const panels=[];
for(const id of Object.keys(M.actors)){
 const e=M.actors[id],N=e.cell[0],s=Math.min(.72,160/N),img=await artframe(frames[id][0],N,s),d=Math.round(N*s);
 const p=await sharp({create:{width:252,height:195,channels:4,background:'#302e29'}}).composite([{input:img,left:Math.round((252-d)/2),top:Math.round(147-d*e.pivot[1]/N)},{input:label(252,44,e.name,`${e.clips.idle.durations.length} idle · ${e.actualIdleHeight}px native`),left:0,top:151}]).png().toBuffer();
 panels.push(p);
}
await montage(panels,4,252,195,'preview/bestiary-contact.jpg');
let portraits=[];
for(const p of M.specialPortraits){
 const img=await sharp(at(p.file)).resize(150,150).png().toBuffer();
 portraits.push(await sharp({create:{width:202,height:200,channels:4,background:'#302e29'}}).composite([{input:img,left:26,top:0},{input:label(202,44,p.name,p.context),left:0,top:156}]).png().toBuffer());
}
await montage(portraits,4,202,200,'preview/special-portraits-contact.jpg');
const arenaPanels=[];for(const s of Object.values(M.stages)){let img=await sharp(at(s.file)).resize(600,200).png().toBuffer();arenaPanels.push(await sharp({create:{width:600,height:228,channels:4,background:'#282620'}}).composite([{input:img,left:0,top:0},{input:label(600,28,s.name),left:0,top:200}]).png().toBuffer())}
if(arenaPanels.length)await montage(arenaPanels,2,600,228,'preview/arena-contact.jpg');
if(fs.existsSync(pilot)){
 const hero=await sharp(pilot).extract({left:0,top:0,width:128,height:128}).png().toBuffer();
 for(const [scene,id] of [['caves','spider'],['peaks','golem'],['dragonspire','aurelion'],['repo_camp','repo_auditor'],['vigil','the_vigil']]){
  if(!M.stages[scene]||!M.actors[id])continue;
  const W=1080,H=360,ground=Math.round(H*.82),e=M.actors[id],N=e.cell[0],s=e.scale,D=Math.round(N*s),sprite=await artframe(frames[id][0],N,s);
  const l0=Math.round(W*.36-64),l1=Math.round(W*.66-e.pivot[0]*s),t1=Math.round(ground-e.pivot[1]*s);
  // Crop only transparent cell margins from tall sheets if required; actor content must fit.
  const comps=[{input:hero,left:l0,top:ground-116}];
  let top=t1,left=l1,buf=sprite;const x0=Math.max(0,-left),y0=Math.max(0,-top),w=Math.min(D-x0,W-Math.max(0,left)),h=Math.min(D-y0,H-Math.max(0,top));
  if(x0||y0||w!==D||h!==D){const q=await sharp(buf).ensureAlpha().raw().toBuffer({resolveWithObject:true});for(let y=0;y<D;y++)for(let x=0;x<D;x++)if((x<x0||x>=x0+w||y<y0||y>=y0+h)&&q.data[(y*D+x)*4+3])throw Error('mockup would crop actor '+id);buf=await sharp(buf).extract({left:x0,top:y0,width:w,height:h}).png().toBuffer();left=Math.max(0,left);top=Math.max(0,top)}
  comps.push({input:buf,left,top});
  await sharp(at(M.stages[scene].file)).resize(W,H).composite(comps).jpeg({quality:94}).toFile(at('preview/'+scene+'-showcase.jpg'));
 }
}
M.sources=await Promise.all([...Object.values(M.actors).map(a=>a.source),...Object.values(M.stages).map(s=>s.source),...new Set(M.specialPortraits.map(p=>p.source))].sort().map(info));
M.previews=await Promise.all(fs.readdirSync(at('preview')).sort().map(n=>info('preview/'+n)));
M.counts={zoneActors:Object.values(M.actors).filter(a=>!a.worldBoss).length,worldBosses:Object.values(M.actors).filter(a=>a.worldBoss).length,actorPoses:Object.values(M.actors).reduce((s,a)=>s+a.frames.length,0),newIdPortraits:Object.values(M.actors).filter(a=>a.portrait.kind==='new-derived-idle-pose').length,specialPortraits:M.specialPortraits.length,arenas:Object.keys(M.stages).length,sourceMasters:M.sources.length,previews:M.previews.length};
M.pending={actors:roster.actors.filter(a=>!M.actors[a.id]).map(a=>a.id),stages:roster.stages.filter(s=>!M.stages[s.id]).map(s=>s.id)};
fs.writeFileSync(at('manifest.json'),JSON.stringify(M,null,2)+'\n');
const actorMeta=({sheet,cell,size,pivot,scale,faces,clips})=>({sheet,cell,size,pivot,scale,faces,clips});
fs.writeFileSync(at('registry-candidate.json'),JSON.stringify({battleActors:Object.fromEntries(Object.entries(M.actors).map(([id,a])=>[id,actorMeta(a)])),battleStages:Object.fromEntries(Object.entries(M.stages).map(([id,s])=>[id,s.path])),monsterArt:Object.fromEntries(Object.entries(M.actors).filter(([,a])=>a.portrait.kind==='new-derived-idle-pose').map(([id,a])=>[id,a.portrait.path.replace('bestiary/','').replace('.png','')])),notes:'Merge these exact zone/world-boss keys with RB-ART-002 and existing art maps. Special portraits use separate context selectors; do not add generated encounter IDs to battleActors or create registry entries. Remain presentation only.'},null,2)+'\n');
fs.writeFileSync(at('special-portrait-map.json'),JSON.stringify({status:'art-only',sourceAnchors:{dungeon:'src/data/dungeons.js: dungeon ID plus boss.name',descent:'src/data/deep.js: DENIZENS and WARDENS flavour arrays, generated deep_ IDs depend on depth/index',unstable:'src/systems/unstable.js: MONSTERS[wave % MONSTERS.length]'},selectors:M.specialPortraits.map(({context,name,sourceFlavorKey,path})=>({context,name,sourceFlavorKey,path})),notes:'Use only exact encounter context plus exact flavor/name (or source list selector); static portraits only. Do not register these as canonical zone IDs. For Understudy, preserve class/build truth and fall back if needed.'},null,2)+'\n');
console.log(M.counts);
