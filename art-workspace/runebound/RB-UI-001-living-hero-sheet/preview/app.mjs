// UI-only prototype. No game API, cookies, fetch, localStorage or cloud writes.
const {renderArmoredHero,CLIPS} = await import(moduleURLs['armor/runtime/armored-hero.mjs']);
const {OPTIONS,defaultLook,normalizeLook} = await import(moduleURLs['hero/reference/appearance.mjs']);
const {ARMORY} = await import(moduleURLs['armor/runtime/armor-map.mjs']);
const ITEMS=registry;
const $=id=>document.getElementById(id);
const slots=['helmet','chest','legs','boots','weapon','ring','amulet'];
const statKeys=['atk','str','def','hp'];
const statNames={atk:'Attack',str:'Strength',def:'Defense',hp:'Hitpoints'};
const emptyIcons={helmet:'♜',chest:'♙',legs:'♙',boots:'♟',weapon:'⚔',ring:'◇',amulet:'◈'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const qty=n=>Math.max(0,Math.min(1e12,Math.floor(Number(n)||0)));
const own=(obj,id)=>Object.hasOwn(obj,id);
const item=id=>id&&own(ITEMS,id)?ITEMS[id]:null;
const title=s=>s.charAt(0).toUpperCase()+s.slice(1);
const classNames={rogue:'Rogue',ranger:'Ranger',mage:'Mage',priest:'Priest',artisan:'Artisan',warden:'Warden',beastmaster:'Beastmaster',wanderer:'Wanderer'};
const demo=()=>({
 look:{...defaultLook(),name:'Arden',hair:1,hairCol:2,beard:1,skin:3,build:2,eyes:1,brows:2,mouth:1,cloth:9},
 classId:'warden',era:2,ascensions:4,activeTitle:'',charStats:{STR:29,AGI:18,VIT:24,INT:10,LUK:8,CHA:6},
 equipment:{helmet:'runite_helmet',chest:'mythril_chest',legs:'steel_legs',boots:'mythril_boots',weapon:'runite_weapon',ring:'warden_ring',amulet:'ember_amulet'},
 enchants:{mythril_chest:2,runite_weapon:1,mythril_boots:1,runite_helmet:1},
 inventory:{runite_chest:1,steel_chest:1,adamant_chest:1,bronze_weapon:1,iron_weapon:1,starfall_weapon:1,vulkan_hammer:1,mythril_helmet:1,rat_king_crown:1,runite_legs:1,bronze_legs:1,runite_boots:1,molten_greaves:1,spider_silk_band:1,golem_core_ring:1,stormcaller_amulet:1,wolf_fang_charm:1}
});
let state=demo(), imported=false, active='chest', chosen='runite_chest', tab='gear', hideHelmet=false;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let playing=!reduce.matches, clip='idle', start=performance.now(), lastFrame=0, dirty=true;
const gearValue=id=>Object.fromEntries(statKeys.map(k=>[k,Math.floor((item(id)?.stats?.[k]||0)*(1+Math.min(5,qty(state.enchants[id]))*.1))]));
function gearTotals(){const sum={atk:0,str:0,def:0,hp:0}; for(const id of Object.values(state.equipment)){if(!id)continue;const v=gearValue(id);for(const k of statKeys)sum[k]+=v[k]}return sum}
function itemName(id){return item(id)?.name || (id ? String(id) : 'Empty')}
function iconURL(id){return assetURLs['icons/'+id+'.png']||null}
function ico(id,slot=''){const it=item(id),url=iconURL(id);return url?'<img class="ico" alt="" src="'+esc(url)+'">':'<span class="ico" aria-hidden="true">'+esc(it?.icon||(id?'◇':emptyIcons[slot]||'◇'))+'</span>'}
function rarity(id){return item(id)?.rarity||'common'}
function statsText(id){const v=gearValue(id);return statKeys.filter(k=>v[k]).map(k=>'+'+v[k]+' '+k.toUpperCase()).join(' · ')||'No stat bonuses'}
function enc(id){const n=Math.min(5,qty(state.enchants[id]));return n?' +'+n:''}
function slotsHTML(list){return list.map(slot=>{
 const id=state.equipment[slot];return '<button class="slot '+rarity(id)+(slot===active?' active':'')+(id?'':' empty')+'" data-slot="'+slot+'" '+(id?'data-rarity="'+rarity(id)+'"':'')+' aria-pressed="'+(slot===active)+'" aria-label="'+esc(title(slot)+': '+itemName(id)+enc(id))+'"><span class="slot-name">'+title(slot)+'</span>'+ico(id,slot)+'<span class="itemname rarity">'+esc(itemName(id))+'</span>'+(enc(id)?'<span class="enchant">'+enc(id)+'</span>':'')+'</button>'
 }).join('')}
function drawHeader(){
 $('hero-name').textContent=state.look.name||'Adventurer';
 const meta=[classNames[state.classId]||'Unclassed',state.era>=2?'Era II':'Era I',state.ascensions?'Ascension '+state.ascensions:'Mortal',state.activeTitle||null].filter(Boolean);
 $('hero-meta').replaceChildren(...meta.flatMap((s,i)=>i?[Object.assign(document.createElement('span'),{textContent:'·'}),Object.assign(document.createElement('b'),{textContent:s})]:[Object.assign(document.createElement('b'),{textContent:s})]));
 $('preview-mode').innerHTML=imported?'Your imported hero<br>Read-only source':'Sample character<br>Design preview';
}
function ownedHere(){return Object.keys(state.inventory).filter(id=>qty(state.inventory[id])>0&&item(id)?.type==='equipment'&&item(id).slot===active).sort((a,b)=>Object.values(gearValue(b)).reduce((x,y)=>x+y,0)-Object.values(gearValue(a)).reduce((x,y)=>x+y,0))}
function renderTotals(){const totals=gearTotals();$('gear-totals').innerHTML=statKeys.map(k=>'<div class="stat"><label>'+statNames[k]+'</label><strong data-total="'+k+'">+'+totals[k]+'</strong></div>').join('');$('gear-details').innerHTML=statKeys.map(k=>'<div class="attr"><span>'+statNames[k]+'</span><b>+'+totals[k]+'</b></div>').join('')}
function renderAttributes(){const attrs=Object.entries(state.charStats||{});$('attributes').innerHTML=attrs.length?attrs.map(([k,v])=>'<div class="attr"><span>'+esc(k)+'</span><b>'+qty(v)+'</b></div>').join(''):'<p class="muted">No attributes in this preview.</p>'}
function renderGear(){
 const current=state.equipment[active],list=ownedHere();
 if(!list.includes(chosen))chosen=list[0]||null;
 $('selected-slot').textContent=title(active);
 $('current-item').innerHTML=current?'<div class="item-card '+rarity(current)+'" data-rarity="'+rarity(current)+'">'+ico(current,active)+'<div><strong class="rarity">'+esc(itemName(current)+enc(current))+'</strong><div class="fine muted">'+esc(title(rarity(current)))+' · '+esc(title(active))+'</div><div class="fine gold">'+esc(statsText(current))+'</div></div></div>':'<div class="item-card">'+ico('',active)+'<div><strong>Empty slot</strong><div class="fine muted">Select owned gear to equip.</div></div></div>';
 $('bag-count').textContent=list.length+' available';
 $('bag-list').innerHTML=list.length?list.map(id=>'<button class="bag-item '+rarity(id)+(chosen===id?' selected':'')+'" data-id="'+esc(id)+'" data-rarity="'+rarity(id)+'" aria-pressed="'+(id===chosen)+'">'+ico(id,active)+'<div><strong class="rarity">'+esc(itemName(id)+enc(id))+'</strong><div class="fine muted">'+esc(statsText(id))+'</div></div><span class="fine muted">×'+qty(state.inventory[id])+'</span></button>').join(''):'<div class="fine muted" style="padding:12px">No equipment for this slot in your bags.</div>';
 const old=gearValue(current),next=gearValue(chosen);
 $('comparison').innerHTML=chosen?'<h3>Change if equipped</h3><div class="delta">'+statKeys.map(k=>{const d=next[k]-old[k];return '<div><span>'+statNames[k]+'</span><b class="'+(d>0?'up':d<0?'down':'muted')+'">'+(d>0?'+':'')+d+'</b></div>'}).join('')+'</div>':'<div class="fine muted">Choose owned equipment to see a comparison.</div>';
 $('equip').disabled=!chosen||chosen===current;$('unequip').disabled=!current;
}
function renderSlots(){const focus=document.activeElement?.dataset?.slot;$('left-slots').innerHTML=slotsHTML(slots.slice(0,4));$('right-slots').innerHTML=slotsHTML(slots.slice(4));$('slot-count').textContent=slots.filter(s=>state.equipment[s]).length+' / 7 equipped';if(focus)document.querySelector('[data-slot="'+focus+'"]')?.focus({preventScroll:true})}
function selectTab(id){tab=id;for(const k of ['gear','attributes','look']){const selected=k===id;$('tab-'+k).classList.toggle('on',selected);$('tab-'+k).setAttribute('aria-selected',String(selected));$('tab-'+k).tabIndex=selected?0:-1;$('panel-'+k).hidden=!selected}}
function renderLook(){
 $('look-controls').replaceChildren(...OPTIONS.map(o=>{const label=document.createElement('label');label.textContent=o.label;const input=document.createElement('select');input.dataset.look=o.key;input.setAttribute('aria-label',o.label);for(const [i,v] of o.list.entries()){const opt=document.createElement('option');opt.value=String(i);opt.textContent=o.kind==='color'?'Colour '+(i+1)+' · '+v:v.name;input.append(opt)}input.value=String(state.look[o.key]);label.append(input);return label}));
}
function refresh(){drawHeader();renderSlots();renderTotals();renderAttributes();renderGear();renderLook();dirty=true;draw(0,true)}
function setStatus(s){$('message').textContent=s}
function selectSlot(slot){if(!slots.includes(slot))return;active=slot;chosen=null;selectTab('gear');renderSlots();renderGear();setStatus('')}
for(const rail of ['left-slots','right-slots'])$(rail).addEventListener('click',e=>{const slot=e.target.closest('[data-slot]')?.dataset.slot;if(slot)selectSlot(slot)});
$('bag-list').addEventListener('click',e=>{const id=e.target.closest('[data-id]')?.dataset.id;if(ownedHere().includes(id)){chosen=id;renderGear();document.querySelector('[data-id="'+CSS.escape(id)+'"]')?.focus({preventScroll:true});setStatus('')}});
$('equip').onclick=()=>{if(!chosen||!ownedHere().includes(chosen)||state.equipment[active]===chosen)return;const old=state.equipment[active],next=chosen;state.inventory[next]--;if(old)state.inventory[old]=qty(state.inventory[old])+1;state.equipment[active]=next;chosen=null;refresh();setStatus(itemName(next)+' equipped in this preview.')};
$('unequip').onclick=()=>{const old=state.equipment[active];if(!old)return;state.equipment[active]=null;state.inventory[old]=qty(state.inventory[old])+1;chosen=old;refresh();setStatus(itemName(old)+' returned to preview bags.')};
for(const k of ['gear','attributes','look']){$('tab-'+k).onclick=()=>selectTab(k);$('tab-'+k).onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const ids=['gear','attributes','look'];const i=e.key==='Home'?0:e.key==='End'?2:(ids.indexOf(k)+(e.key==='ArrowLeft'?2:1))%3;selectTab(ids[i]);$('tab-'+ids[i]).focus()}};
$('look-controls').onchange=e=>{const el=e.target;if(!el.dataset.look)return;state.look[el.dataset.look]=Number(el.value);dirty=true;draw(0,true)};
$('helmet').onclick=()=>{hideHelmet=!hideHelmet;$('helmet').textContent=hideHelmet?'Show helmet':'Hide helmet';$('helmet').setAttribute('aria-pressed',String(hideHelmet));dirty=true;draw(0,true)};
function updatePlay(){$('play').textContent=playing?'Pause idle':'Play idle';$('play').setAttribute('aria-pressed',String(playing));$('attack').disabled=reduce.matches}
$('play').onclick=()=>{if(reduce.matches)return;playing=!playing;clip='idle';start=performance.now();updatePlay();dirty=true;draw(0,true)};
$('attack').onclick=()=>{if(reduce.matches)return;clip='attack';start=performance.now();dirty=true};
reduce.addEventListener('change',()=>{playing=!reduce.matches;clip='idle';start=performance.now();updatePlay();$('play').disabled=reduce.matches;dirty=true;draw(0,true)});
// Reuse the same SVG tree for idle & attack when structure is stable, avoiding image reloads.
function patchNode(a,b){if(!a||a.nodeType!==b.nodeType||a.nodeName!==b.nodeName)return false;if(a.nodeType===3){if(a.nodeValue!==b.nodeValue)a.nodeValue=b.nodeValue;return true}if(a.nodeType!==1)return true;
 for(const x of [...a.attributes])if(!b.hasAttribute(x.name))a.removeAttribute(x.name);
 for(const x of [...b.attributes])if(a.getAttribute(x.name)!==x.value)a.setAttribute(x.name,x.value);
 if(a.childNodes.length!==b.childNodes.length){a.replaceChildren(...[...b.childNodes].map(c=>document.importNode(c,true)));return true}
 for(let i=0;i<a.childNodes.length;i++)if(!patchNode(a.childNodes[i],b.childNodes[i]))a.replaceChild(document.importNode(b.childNodes[i],true),a.childNodes[i]);return true}
function draw(phase=0,force=false){
 const wid=state.equipment.weapon,w=item(wid);
 const weapon=wid?{id:wid,icon:w?.icon||'◇',iconUrl:iconURL(wid)||undefined}:null;
 const frame=renderArmoredHero({look:state.look,classId:state.classId,weapon,equipment:state.equipment,clip,phase,
  heroAssetBase:'hero/',armorAssetBase:'armor/',hideHelmet,allowProposedArmor:false,allowCandidateWeapons:false,reducedMotion:reduce.matches});
 const html=frame.svg.replace(/href="(hero\/[^"]+|armor\/[^"]+)"/g,(_,path)=>'href="'+esc(assetURLs[path]||'')+'"');
 const svg=new DOMParser().parseFromString(html,'image/svg+xml').documentElement;
 svg.setAttribute('viewBox','5 10 155 168');
 const root=$('hero'),existing=root.firstElementChild;if(force||!existing||!patchNode(existing,svg))root.replaceChildren(document.importNode(svg,true));
 const armorCount=Object.keys(frame.equipmentResolved).length;
 const mapped=[...frame.unmappedEquipment.map(x=>x.slot),...((wid&&frame.weaponMode!=='canonical-grip')?['weapon']:[])];
 $('mapping-status').textContent=mapped.length?'Icon fallback: '+mapped.join(', '):armorCount+' body armor layers · '+(wid?'equipped weapon':'unarmed');
 $('hero').dataset.weaponMode=frame.weaponMode;$('hero').dataset.resolved=JSON.stringify(frame.equipmentResolved);
 dirty=false;
}
function tick(now){if(document.hidden){requestAnimationFrame(tick);return}if(now-lastFrame>=66&&(playing||clip==='attack'||dirty)){let phase=(now-start)/CLIPS[clip].durationMs;if(clip==='attack'&&phase>=1){clip='idle';start=now;phase=0}else if(clip==='idle')phase=playing?phase%1:0;draw(Math.min(1,phase));lastFrame=now}requestAnimationFrame(tick)}
function sanitizeSave(input){let data;let raw=input.trim();if(!raw||raw.length>4_000_000)throw Error('Paste a valid Runebound export under 4 MB.');try{data=JSON.parse(raw)}catch{try{data=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(raw.replace(/\s/g,'')),x=>x.charCodeAt(0))))}catch{throw Error('This is not a valid Runebound save export.')}}if(!data||typeof data!=='object'||typeof data.equipment!=='object'||!data.equipment||typeof data.inventory!=='object'||!data.inventory||typeof data.skills!=='object'||!data.skills)throw Error('Save is missing the Runebound equipment, inventory or skills fields.');
 const safeLook=normalizeLook(data.look),look={...Object.fromEntries(OPTIONS.map(o=>[o.key,safeLook[o.key]])),name:typeof safeLook.name==='string'?safeLook.name.slice(0,80):null};
 const equipment=Object.fromEntries(slots.map(slot=>{const id=data.equipment[slot];return [slot,typeof id==='string'&&id.length<=100&&!['__proto__','constructor','prototype'].includes(id)&&(!item(id)||item(id).slot===slot)?id:null]}));
 const inv=Object.fromEntries(Object.entries(data.inventory).filter(([k,v])=>item(k)?.type==='equipment'&&qty(v)>0).map(([k,v])=>[k,qty(v)]));
 const enchants=Object.fromEntries(Object.entries(data.enchants||{}).filter(([k])=>item(k)).map(([k,v])=>[k,Math.min(5,qty(v))]));
 const stats=Object.fromEntries(['STR','AGI','VIT','INT','LUK','CHA'].filter(k=>Number.isFinite(Number(data.charStats?.[k]))).map(k=>[k,qty(data.charStats[k])]));
 return {look,classId:own(classNames,data.classId)?data.classId:null,era:qty(data.era)||1,ascensions:qty(data.ascensions),activeTitle:typeof data.activeTitle==='string'?data.activeTitle.slice(0,80):'',charStats:stats,equipment,inventory:inv,enchants};
}
$('import-button').onclick=()=>{$('save-input').value='';$('import-error').textContent='';$('import-dialog').showModal()};
$('cancel-import').onclick=()=>{$('save-input').value='';$('import-dialog').close()};
$('import-dialog').addEventListener('close',()=>{$('save-input').value=''});
$('load-import').onclick=()=>{try{const preview=sanitizeSave($('save-input').value);state=preview;imported=true;chosen=null;active='chest';hideHelmet=false;$('helmet').textContent='Hide helmet';$('helmet').setAttribute('aria-pressed','false');selectTab('gear');$('import-dialog').close();refresh();setStatus('Save preview loaded locally. Source save untouched.')}catch(e){$('import-error').textContent=e.message}};
$('reset').onclick=()=>{state=demo();imported=false;hideHelmet=false;active='chest';chosen='runite_chest';clip='idle';start=performance.now();$('helmet').textContent='Hide helmet';$('helmet').setAttribute('aria-pressed','false');selectTab('gear');refresh();setStatus('Sample character restored.')};
$('bg').src=assetURLs['backdrop'];updatePlay();$('play').disabled=reduce.matches;refresh();requestAnimationFrame(tick);
