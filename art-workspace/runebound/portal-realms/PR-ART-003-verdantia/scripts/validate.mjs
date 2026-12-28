import fs from 'node:fs';
import path from 'node:path';
import {execFileSync as exec} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'), M=JSON.parse(fs.readFileSync(path.join(root,'manifest.json')));
const at=f=>path.join(root,f), sh=(...args)=>exec('magick',args,{maxBuffer:64*1024*1024}), check=(ok,msg)=>{if(!ok)throw Error(msg)};
const expectActors=['mossback_hare','thornstag','canopy_serpent','briar_lynx','greenheart_colossus'].map(x=>'pr_verdantia_'+x);
const expectedNames=['Heartwood Spear','Briarblade','Canopy Longbow','Greenheart Staff','Thornwood Wand','Stagcrest Hood','Groveweave Vest','Mossback Leggings','Sinew Grips','Leafstep Boots','Seedstone Ring','Verdant Amulet','Ancient Timber','Verdant Resin','Mossback Pelt','Thorn Antler','Silk Sinew','Wild Berries','Heartseed','Verdant Leather','Moonroot Fiber','Grove Preserves','Tome of Thornlash','Tome of Barkskin Guard','Tome of Verdant Renewal','Greenheart Amber','Carved Grove Emblem','Greenbloom Infusion','Woodland Feast','Berryseed Bread'];
const expectedBridge=['Trailwalker Bow','Trail Jerkin',"Tanner's Hood",'Surveyor Gloves','Tome of Trail Focus',"Hunter's Jerky"];
check(Object.values(M.sprites).filter(s=>s.kind==='bridge_item_icon').map(s=>s.name).sort().join()===expectedBridge.sort().join(),'bridge item catalog');
check(Object.values(M.sprites).filter(s=>s.kind==='skill_asset').length===12,'skill assets');
check(M.backgrounds.filter(x=>['safe_hub','work_site','combat','boss_combat'].includes(x.kind)).length===6,'six scenes');
check(M.sources.length===23,'source masters');
check(Object.keys(M.actors).sort().join()===expectActors.sort().join(),'enemy IDs');
check(Object.values(M.sprites).filter(s=>s.kind==='item_icon').map(s=>s.name).sort().join()===expectedNames.sort().join(),'item catalog');
check(Object.keys(M.sprites).filter(s=>s.startsWith('pr_a')).sort().join()===['pr_a011','pr_a012','pr_a013','pr_a014','pr_a015'].join(),'achievement catalog');
const files=[...M.sources,...M.backgrounds,...M.atlases,...Object.values(M.skills),...Object.values(M.actors),...Object.values(M.actors).map(x=>x.portrait),...Object.values(M.sprites).map(s=>s.individual).filter(Boolean),...M.previews];
for(const f of files){
 const p=at(f.file);check(fs.existsSync(p),'missing '+f.file);check(fs.statSync(p).size===f.bytes,'bytes '+f.file);
 check(createHash('sha256').update(fs.readFileSync(p)).digest('hex')===f.sha256,'hash '+f.file);
 const d=sh('identify','-format','%w %h\n',p).toString().trim().split('\n')[0].split(' ').map(Number);check(d.join()===f.dimensions.join(),'dimension '+f.file+' '+d);
}
const cache={};function alpha(file){
 if(!cache[file]){
   const [w,h]=sh('identify','-format','%w %h',at(file)).toString().split(' ').map(Number),a=sh(at(file),'-alpha','extract','-depth','8','gray:-');check(a.length===w*h,'alpha length');cache[file]={w,h,a};
 }return cache[file];
}
let cellCount=0, actorFrames=0, differences=0;
function cell(file,rect,pivot){
 const {w,h,a}=alpha(file),[x,y,cw,ch]=rect;
 check(x>=0&&y>=0&&x+cw<=w&&y+ch<=h,'rect '+file);
 check(pivot[0]>=0&&pivot[0]<cw&&pivot[1]>=0&&pivot[1]<ch,'pivot '+file);
 let n=0,edge=0;const buf=Buffer.alloc(cw*ch);for(let yy=0;yy<ch;yy++)for(let xx=0;xx<cw;xx++){
   const v=a[(y+yy)*w+x+xx];buf[yy*cw+xx]=v;if(v>=24)n++;if((xx===0||xx===cw-1||yy===0||yy===ch-1)&&v>0)edge++;
 }
 check(n>10&&!edge,'empty/core edge '+file+' '+rect+' '+n+' '+edge);cellCount++;return createHash('sha256').update(buf).digest('hex');
}
for(const actor of Object.values(M.actors)){
 const seen=new Set();let same=0;actor.frames.forEach(f=>{const h=cell(actor.file,f.rect,actor.pivot);if(seen.has(h))same++;seen.add(h);actorFrames++;});
 check(!same,'exact repeated alpha frames '+actor.id);differences+=seen.size;
 for(const [key,c] of Object.entries(actor.clips)){
  check(c.durationMs.length===c.frames.length&&c.frames.every(f=>Number.isInteger(f)&&f>=0&&f<actor.frames.length)&&c.durationMs.every(t=>t>0),'clip '+actor.id+key);
  if(c.contactIndex!==undefined)check(c.contactIndex>=0&&c.contactIndex<c.frames.length,'contact range '+actor.id+key);
 }
}
let skillFrames=0;
for(const skill of Object.values(M.skills)){
 const seen=new Set();
 for(const f of skill.frames){seen.add(cell(skill.file,f.rect,skill.pivot));skillFrames++}
 check(seen.size===16,'worker unique shapes '+skill.id);
 for(const c of Object.values(skill.clips))check(c.frames.length===4&&c.durationMs.length===4&&c.durationMs.every(t=>t>0)&&c.frames.every(i=>Number.isInteger(i)&&i>=0&&i<16)&&c.contactIndex>=0&&c.contactIndex<4,'worker clip');
}
check(skillFrames===32,'skill frames');
for(const s of Object.values(M.sprites))if(s.atlas)cell(s.atlas,s.rect,s.pivot);else if(s.individual)cell(s.individual.file,[0,0,...s.individual.dimensions],s.pivot);
for(const v of Object.values(M.regionalFx))for(const f of v.frames)cell(v.atlas,f.rect,f.pivot);
check(cellCount===257,"all atlas cells");check(actorFrames===130,'actor frames');check(Object.values(M.sprites).filter(s=>s.kind==='prop').length===16,'prop count');
check(Object.values(M.sprites).filter(s=>s.kind==='outpost').length===3,'outposts');
check(Object.values(M.sprites).filter(s=>s.kind==='npc_body').length===3&&Object.values(M.sprites).filter(s=>s.kind==='npc_portrait').length===3,'NPC count');
check(Object.keys(M.regionalFx).length===4,'regional fx');
console.log(JSON.stringify({filesChecked:files.length,cellCount,actorFrames,distinctActorAlphaShapes:differences,creatures:expectActors.length,skillFrames,skillTools:12,bridgeIcons:expectedBridge.length,itemIcons:expectedNames.length,achievementEmblems:5,sourceMasters:M.sources.length,allHashesAndDimensionsValid:true,allCellsNonemptyAndTransparentBorder:true,clipIndicesAndContactValid:true},null,2));
