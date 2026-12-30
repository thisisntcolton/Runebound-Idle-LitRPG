// Standalone art preview. No game or save APIs; all equipment changes are in memory.
const $=id=>document.getElementById(id), SLOTS=['helmet','chest','legs','boots','weapon','amulet','ring'];
const STATS={atk:'Attack',str:'Strength',def:'Defense',hp:'Health'};
const CAP=s=>s[0].toUpperCase()+s.slice(1), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ITEMS=await fetch('./items.json').then(r=>r.json()), ART=await fetch('../manifest.json').then(r=>r.json());
const asset=path=>'../'+path;
const base=Object.freeze({helmet:'bronze_helmet',chest:'iron_chest',legs:null,boots:'steel_boots',weapon:'bronze_weapon',amulet:null,ring:null});
const inventoryBase=Object.fromEntries(Object.keys(ITEMS).filter(id=>!Object.values(base).includes(id)).map(id=>[id,1]));
let equipment={...base},bag={...inventoryBase},active='chest',selected='steel_chest',hide=false,timer=null,token=0,frameCache=new Map(),animation=false;
let media=matchMedia('(prefers-reduced-motion:reduce)');
const item=id=>ITEMS[id]||null, val=id=>item(id)?.stats||{}, name=id=>item(id)?.name||'Empty';
const signed=n=>n>0?'+'+n:String(n), icon=(id,slot)=>`<img class="icon" alt="" src="${asset('icons/'+(id||({helmet:'bronze_helmet',chest:'iron_chest',legs:'bronze_legs',boots:'steel_boots',weapon:'bronze_weapon',amulet:'ember_amulet',ring:'bone_ring'}[slot]))+'.png')}">`;
function totals(){let out={atk:0,str:0,def:0,hp:0};for(let id of Object.values(equipment))for(let k of Object.keys(STATS))out[k]+=val(id)[k]||0;return out}
function kitMatch(kit,look){return SLOTS.every(s=>(look[s]??null)===(kit[s]??null));}
function visualKit(){return selected&&selected!==equipment[active]&&bag[selected]>0&&item(selected)?.slot===active?{...equipment,[active]:selected}:equipment}
function findVisual(kit){return ART.variants.find(v=>v.hideHelmet===hide&&kitMatch(kit,v.equipment))||null}
function notice(text){$('notice').textContent=text}
function refreshArt(){token++;clearTimeout(timer);animation=false;const img=$('figure');img.classList.remove('attacking');const kit=visualKit(),v=findVisual(kit),trying=kit!==equipment;
 img.hidden=!v;$('missing-art').hidden=!!v;$('shadow').hidden=!v;
 if(v){img.src=asset(v.file);img.alt=`Colt wearing ${SLOTS.map(s=>kit[s]?name(kit[s]):null).filter(Boolean).join(', ')}${hide?' (helmet hidden)':''}`;}
 else{img.removeAttribute('src');img.alt='';}
 $('art-status').textContent=v?(trying?'Trying on · '+name(selected):'Painted character'):'Awaiting matching art';
 $('helmet').disabled=!ART.variants.some(x=>x.hideHelmet!==hide&&kitMatch(kit,x.equipment));$('helmet').textContent=hide?'Show helmet':'Hide helmet';$('helmet').setAttribute('aria-pressed',String(hide));
 $('attack').disabled=!v?.attack||media.matches;
 $('attack').title=media.matches?'Reduced motion is enabled':v?.attack?'Preview the drawn attack':'Attack frames not available for this kit';
}
function render(){const slotHTML=slot=>{let id=equipment[slot],it=item(id);return `<button class="slot ${slot===active?'active':''} ${!id?'empty':''}" data-slot="${slot}" aria-label="${CAP(slot)}: ${esc(name(id))}" aria-pressed="${slot===active}"><span class="slot-name">${CAP(slot)}</span>${icon(id,slot)}<span class="itemname rarity-${it?.rarity||'common'}">${esc(name(id))}</span></button>`};$('left').innerHTML=SLOTS.slice(0,4).map(slotHTML).join('');$('right').innerHTML=SLOTS.slice(4).map(slotHTML).join('');const id=equipment[active],it=item(id);$('worn').innerHTML=`${icon(id,active)}<div><h2>${esc(name(id))}</h2><div class="subtitle">${CAP(active)}${it?' · '+CAP(it.rarity):''}</div>${it?'<span class="equipped">Currently equipped</span>':'<span class="muted">No equipped item</span>'}</div>`;
 $('item-stats').innerHTML=Object.entries(STATS).filter(([k])=>val(id)[k]).map(([k,label])=>`<div class="stat-row"><span>${label}</span><b>+${val(id)[k]}</b></div>`).join('')||'<p class="muted">No gear bonuses for this slot.</p>';
 $('bag-title').textContent='Inventory — '+CAP(active);const available=Object.keys(ITEMS).filter(x=>item(x)?.slot===active&&(bag[x]>0||x===id));if(!available.includes(selected))selected=id||null;$('bag-count').textContent=available.filter(x=>bag[x]>0).length+' available';$('bag').innerHTML=available.map(x=>{const v=val(x);return `<button data-item="${esc(x)}" aria-pressed="${x===selected}" class="${x===selected?'selected':''}">${icon(x,active)}<span><strong class="rarity-${item(x).rarity}">${esc(name(x))}</strong><small>${x===id?'Equipped':Object.keys(STATS).filter(k=>v[k]).map(k=>signed(v[k])+' '+k.toUpperCase()).join(' · ')}</small></span><span class="count">${x===id?'✓':'×'+bag[x]}</span></button>`}).join('')||'<p class="muted">No equipment for this slot in sample bags.</p>';
 $('comparison').innerHTML=selected&&selected!==id?`<h3>Comparison · ${esc(name(selected))}</h3>`+Object.entries(STATS).map(([k,label])=>{let d=(val(selected)[k]||0)-(val(id)[k]||0);return `<div class="stat-row"><span>${label}</span><b class="${d>0?'delta-up':d<0?'delta-down':''}">${signed(d)}</b></div>`}).join(''):'<h3>Equipment comparison</h3><p class="muted">Select an owned item to try it on and compare its bonuses before equipping.</p>';
 $('equip').disabled=!selected||selected===id||!bag[selected];$('unequip').disabled=!id;const sum=totals();$('totals').innerHTML=Object.entries(STATS).map(([k,label])=>`<div><span>Gear ${label}</span><strong>+${sum[k]}</strong></div>`).join('');refreshArt();}
function choose(slot){if(!SLOTS.includes(slot))return;active=slot;selected=equipment[slot];$('gear-panel').hidden=false;$('look-panel').hidden=true;notice('');render();document.querySelector(`[data-slot="${slot}"]`)?.focus({preventScroll:true})}
for(let id of ['left','right'])$(id).addEventListener('click',e=>{const s=e.target.closest('[data-slot]')?.dataset.slot;if(s)choose(s)});
$('bag').onclick=e=>{const id=e.target.closest('[data-item]')?.dataset.item;if(id&&item(id)?.slot===active){selected=id;hide=false;notice('');render();document.querySelector(`[data-item="${CSS.escape(id)}"]`)?.focus({preventScroll:true})}};
$('equip').onclick=()=>{if(!bag[selected]||item(selected)?.slot!==active||selected===equipment[active])return;let old=equipment[active];bag[selected]--;if(old)bag[old]=(bag[old]||0)+1;equipment[active]=selected;notice(name(selected)+' equipped in the preview.');render()};
$('unequip').onclick=()=>{let old=equipment[active];if(!old)return;bag[old]=(bag[old]||0)+1;equipment[active]=null;selected=null;hide=false;notice(name(old)+' returned to preview inventory.');render()};
$('helmet').onclick=()=>{if(!ART.variants.some(v=>v.hideHelmet!==hide&&kitMatch(visualKit(),v.equipment)))return;hide=!hide;refreshArt()};
$('appearance').onclick=()=>{$('gear-panel').hidden=true;$('look-panel').hidden=false;$('heads').src=asset('source/face-studies.webp')};
$('base-preview').onclick=()=>{for(const slot of SLOTS){const old=equipment[slot];if(old)bag[old]=(bag[old]||0)+1;equipment[slot]=null}hide=false;selected=null;$('look-panel').hidden=true;$('gear-panel').hidden=false;notice('Base clothing preview. All sample items returned to bags.');render()};
$('close-look').onclick=()=>{$('look-panel').hidden=true;$('gear-panel').hidden=false};
function reset(){equipment={...base};bag={...inventoryBase};active='chest';selected=equipment.chest;hide=false;notice('Sample kit restored.');$('look-panel').hidden=true;$('gear-panel').hidden=false;render()}
$('reset').onclick=reset;$('restore-art').onclick=reset;
$('attack').onclick=async()=>{const v=findVisual(visualKit());if(!v?.attack||media.matches||animation)return;const n=++token;animation=true;const frames=v.attack.frames;const img=$('figure');img.classList.add('attacking');$('attack').disabled=true;
 try{await Promise.all(frames.map(f=>{if(!frameCache.has(f.file)){const p=new Image();p.src=asset(f.file);frameCache.set(f.file,p.decode().catch(()=>{frameCache.delete(f.file);throw Error('Missing attack image')}));}return frameCache.get(f.file)}));if(n!==token||media.matches)return;
 let i=0;const draw=()=>{if(n!==token||media.matches)return;const f=frames[i++];if(!f){refreshArt();return}img.src=asset(f.file);timer=setTimeout(draw,f.ms)};draw();}catch{if(n===token){notice('Attack artwork could not load.');refreshArt()}}
};
media.addEventListener('change',()=>refreshArt());selected=equipment.chest;render();
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('look-panel').hidden){$('look-panel').hidden=true;$('gear-panel').hidden=false;$('appearance').focus()}else if(selected!==equipment[active]){selected=equipment[active];hide=false;render();notice('Try-on cancelled.')}}});
