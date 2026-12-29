import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {ITEMS} from './registry/items.js';
const dir=import.meta.dirname;
const bundle=fs.readFileSync(path.join(dir,'Runebound-Hero-Sheet-Preview.html'),'utf8').split('<script type="module">')[1].split('</script>')[0];
const readConst=(name,next)=>JSON.parse(bundle.slice(bundle.indexOf('const '+name+'=')+('const '+name+'=').length,bundle.indexOf(';\nconst '+next)));
const sources=readConst('moduleSources','assetData'),assetData=readConst('assetData','registry'),registry=readConst('registry','assetURLs');
let count=0;const check=(condition,msg)=>{assert.ok(condition,msg);count++};
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'rb-hero-review-')),moduleURLs={};
try{
 for(const [key,raw] of Object.entries(sources)){
  const code=raw.replace(/from\s+['"]([^'"]+)['"]/g,(m,source)=>{
    const parts=source.includes('RB-ART-004-living-hero/')?['hero',...source.split('RB-ART-004-living-hero/')[1].split('/')]:[...key.split('/').slice(0,-1),...source.split('/')];
    const norm=[];for(const p of parts){if(p==='..')norm.pop();else if(p!=='.')norm.push(p)}
    const dep=moduleURLs[norm.join('/')];if(!dep)throw Error('Missing module '+norm.join('/'));return 'from '+JSON.stringify(dep)
  });
  const file=path.join(temp,key);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,code);moduleURLs[key]=pathToFileURL(file).href;
 }
 const {renderArmoredHero,CLIPS}=await import(moduleURLs['armor/runtime/armored-hero.mjs']);
 const {defaultLook,OPTIONS}=await import(moduleURLs['hero/reference/appearance.mjs']);
 const {ARMORY}=await import(moduleURLs['armor/runtime/armor-map.mjs']);
 const tiers=['bronze','iron','steel','mythril','runite','adamant','starfall'];
 const verifyFrame=(r,label)=>{const refs=[...r.svg.matchAll(/href="(hero\/[^"]+|armor\/[^"]+)"/g)].map(x=>x[1]);check(refs.every(f=>assetData[f]),'all actual asset URLs embedded '+label)};
 for(const tier of tiers){
  const equipment=Object.fromEntries(['helmet','chest','legs','boots'].map(slot=>[slot,tier+'_'+slot]));
  for(const clip of ['idle','attack','guard','hurt','defeat','recover']){
   for(const phase of [0,.35,.58,1]){
    const frame=renderArmoredHero({look:defaultLook(),classId:'warden',equipment,weapon:{id:tier+'_weapon'},clip,phase,heroAssetBase:'hero/',armorAssetBase:'armor/'});
    check(Object.keys(frame.equipmentResolved).length===4,'all four independent armor pieces '+tier);check(frame.weaponMode==='canonical-grip'||clip==='defeat','actual weapon art '+tier);verifyFrame(frame,tier+'/'+clip);
   }
  }
 }
 for(const opt of OPTIONS)for(let i=0;i<opt.list.length;i++){
  const f=renderArmoredHero({look:{...defaultLook(),[opt.key]:i},classId:'mage',weapon:{id:'iron_weapon'},equipment:{helmet:'steel_helmet',chest:'mythril_chest'},heroAssetBase:'hero/',armorAssetBase:'armor/'});
  check(f.look[opt.key]===i,'appearance option '+opt.key+i);verifyFrame(f,opt.key+i)
 }
 const missing=renderArmoredHero({equipment:{helmet:'rat_king_crown'},weapon:{id:'vulkan_hammer',icon:'HAMMER'},heroAssetBase:'hero/',armorAssetBase:'armor/'});
 check(missing.unmappedEquipment[0].id==='rat_king_crown','unmapped armor explicitly reported');check(missing.weaponMode==='exact-symbol-fallback','named weapon kept as icon, never substitute sword');
 const absent=renderArmoredHero({weapon:null,equipment:{},heroAssetBase:'hero/',armorAssetBase:'armor/'});
 check(absent.weaponMode==='none'&&Object.keys(absent.equipmentResolved).length===0,'no gear means no equipped art');
 const cap=renderArmoredHero({equipment:{helmet:'steel_helmet'},hideHelmet:true,heroAssetBase:'hero/',armorAssetBase:'armor/'});
 check(!cap.helmetVisible&&cap.equipmentResolved.helmet==='steel_helmet','helmet cosmetic toggle does not unequip');
 // Execute app logic in a minimal simulated DOM; no claims about layout/browser rendering.
 class Element{
  constructor(){this.dataset={};this.listeners={};this.children=[];this.attributes={};this.classList={toggle:()=>{}};this.innerHTML='';this.textContent='';this.value='';this.hidden=false;this.disabled=false}
  replaceChildren(...x){this.children=x;this.firstElementChild=x[0]||null}
  append(...x){this.children.push(...x)}
  setAttribute(k,v){this.attributes[k]=String(v)}
  getAttribute(k){return this.attributes[k]}
  addEventListener(k,f){this.listeners[k]=f}
  focus(){}
  showModal(){this.open=true}
  close(){this.open=false;this.listeners.close?.()}
 }
 const els=new Map();const document={getElementById:id=>{if(!els.has(id))els.set(id,new Element());return els.get(id)},createElement:()=>new Element(),querySelector:()=>null,importNode:x=>x,activeElement:{},hidden:false};
 const assetURLs=Object.fromEntries(Object.keys(assetData).map(k=>[k,'blob:mock/'+k]));
 const mockMedia={matches:false,addEventListener:()=>{}};
 class DOMParser{parseFromString(html){const x=new Element();x.innerHTML=html;return {documentElement:x}}}
 const app=fs.readFileSync(path.join(dir,'preview/app.mjs'),'utf8');
 const fn=new Function('moduleURLs','assetURLs','registry','document','DOMParser','matchMedia','requestAnimationFrame', 'return (async()=>{'+app+'\nreturn {getState:()=>state,selectSlot, setChosen:id=>{chosen=id;renderGear()}, sanitizeSave, gearTotals, draw, getChosen:()=>chosen};})()');
 const model=await fn(moduleURLs,assetURLs,registry,document,DOMParser,()=>mockMedia,()=>{});
 const el=id=>document.getElementById(id);
 check(model.getState().equipment.chest==='mythril_chest','demo defaults');
 check(!el('hero').firstElementChild.innerHTML.includes('href=""'),'no broken embedded SVG references');
 model.selectSlot('chest');model.setChosen('runite_chest');const before=model.getState().equipment.chest;
 check(before==='mythril_chest','selection does not equip');const defense=model.gearTotals().def;
 el('equip').onclick();check(model.getState().equipment.chest==='runite_chest','equip action updates only selected slot');check(model.getState().inventory.mythril_chest===1&&model.getState().inventory.runite_chest===0,'item conserved');check(model.gearTotals().def-defense===26,'comparison equals floor-enchanted item math');
 el('unequip').onclick();check(model.getState().equipment.chest===null&&model.getState().inventory.runite_chest===1,'unequip action returns item');
 model.selectSlot('weapon');model.setChosen('iron_weapon');el('equip').onclick();check(el('hero').dataset.weaponMode==='canonical-grip'&&model.getState().equipment.weapon==='iron_weapon','exact weapon equip');
 model.setChosen('vulkan_hammer');el('equip').onclick();check(el('mapping-status').textContent.includes('weapon'),'unmapped weapon flag');
 el('reset').onclick();check(model.getState().equipment.weapon==='runite_weapon','reset demo');
 const fixture={look:{name:'Cölt ⚔',hair:3,skin:6,beard:3,build:0},classId:'mage',era:2,ascensions:5,activeTitle:'Test Title',equipment:{helmet:'starfall_helmet',chest:'starfall_chest',legs:'runite_legs',boots:'iron_boots',weapon:'starfall_weapon',ring:'warden_ring',amulet:'ember_amulet'},inventory:{mythril_chest:1,iron_weapon:2,oak_log:99},enchants:{starfall_chest:3},charStats:{STR:42,VIT:21,AGI:18,CHA:12},skills:{attack:{xp:0}},secret:'discard'};
 const source=JSON.stringify(fixture);const save=model.sanitizeSave(Buffer.from(source).toString('base64'));check(save.look.name===fixture.look.name&&save.classId==='mage','Unicode export identity preserved');check(save.equipment.chest==='starfall_chest'&&save.enchants.starfall_chest===3,'actual gear/enchants imported');check(save.inventory.oak_log===undefined&&save.secret===undefined,'unrelated data discarded');check(save.charStats.CHA===12,'actual CHA attribute retained');check(JSON.stringify(fixture)===source,'source immutable');
 try{model.sanitizeSave('nope');throw Error('accepted invalid')}catch(e){check(e.message.includes('not a valid'),'invalid import rejected')}
 const bad=structuredClone(fixture);bad.equipment.chest='iron_weapon';bad.equipment.ring='__proto__';check(model.sanitizeSave(JSON.stringify(bad)).equipment.chest===null&&model.sanitizeSave(JSON.stringify(bad)).equipment.ring===null,'wrong slot and prototype key rejected');
 el('save-input').value=Buffer.from(source).toString('base64');el('load-import').onclick();check(el('hero-name').textContent===fixture.look.name,'UI import loads fixture');check(el('hero').dataset.resolved.includes('starfall_chest'),'imported actual armor resolved');
 const report={passed:count,assetFiles:Object.keys(assetData).length,equipmentRegistry:Object.keys(registry).length,armorMappings:28,bladeMappings:7,newJewelryIcons:3,checks:'actual bundled modules and application logic with simulated DOM; no browser layout test',browser:'blocked: chromium launcher present but executable is missing',known:'named/realm equipment uses fallback when no actual wearable map; new blade art exact-ID visual candidate'};
 fs.writeFileSync(path.join(dir,'VALIDATION.json'),JSON.stringify(report,null,2));console.log(report);
}finally{fs.rmSync(temp,{recursive:true,force:true})}
