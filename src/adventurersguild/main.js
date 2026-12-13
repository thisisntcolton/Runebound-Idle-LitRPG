import {combatHistory,combatView,explorationView,lessonReference,pendingRollView,showLesson} from './ui/tabletop.js';
import {guildLongRest,hitDiceLeft} from './core/resources.js';
import {gamebookShell,chapterHeader} from './ui/gamebook.js';
import {art,icon,portraits,portraitArt,coverArt,dieArt} from './ui/art.js';
import {storyIllustration,storyText,choiceView} from './ui/scene.js';
import {checkName,checkModifiers} from './core/checks.js';
import {campaigns,campaignOf} from './data/campaigns.js';
import {journalView,journalSummary} from './ui/journal.js';
import {rollScore,allocate,creationOptions,starterGear} from './core/origins.js';
import {races,racialBonus} from './core/races.js';
import {animateDice} from './ui/dice.js';
import {spells,spellList,slots,slotMax} from './core/spells.js';
import {sheet,hpOf,setHP,skills5,skillBonus,backgrounds,rules,equipmentProficient,shieldProficient} from './core/rules.js';import {battleAction} from './systems/adventure.js';
import {load,save,hero,KEY,BACKUP_KEY,TABLETOP_BACKUP_KEY,assistanceModes} from './core/state.js';import {classes,items,potionId} from './data/content.js';import {scenes} from './data/adventure.js';import {start,choose,available,settle,sceneBody,retreatScene,commitCheck,rollCommitted,contextualActions,interact,restInAdventure,usePotion} from './systems/adventure.js';
let inspected=null;let spellFocus=false;let s=load(),tab=s.run?'Adventure':'Guild',notice='',locked=false;let draft=s.tutorial?.draft||null;const app=document.querySelector('#app');const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const btn=(text,action,disabled=false)=>`<button data-action="${action}" ${disabled?'disabled':''}>${text}</button>`;const party=()=>s.party.map(id=>s.heroes.find(h=>h.id===id)).filter(Boolean);const bar=h=>{const u=s.run?.battle?.units.find(u=>!u.side&&u.id===h.id);return `<progress max="${sheet(h).max}" value="${u?.hp??hpOf(h)}"></progress><small>${u?.hp??hpOf(h)}/${sheet(h).max} HP</small>`;};function persist(){try{save(s);return true;}catch{notice='Save unavailable — progress is only in memory.';return false;}}
const standardScores = {Fighter:[15,13,14,8,12,10], Rogue:[8,15,14,13,12,10], Wizard:[8,14,13,15,12,10], Cleric:[13,10,14,8,15,12], Ranger:[10,15,14,8,13,12]};
const apprentice = () => s.assistance === 'Apprentice';
const signed = value => value < 0 ? String(value) : '+' + value;
function checkBonus(hero, choice) {
  const {ability, proficiency} = checkModifiers(hero, choice);
  return ability + proficiency;
}
function portraitPicker(hero) {
  return `<label class="portrait-picker">Portrait <select id="hero-portrait" ${hero.id ? 'data-portrait-id="'+hero.id+'"' : ''}><option value="">Guild emblem</option>${Object.entries(portraits).map(([key,label])=>`<option value="${key}" ${key===hero.portrait?'selected':''}>${label}</option>`).join('')}</select></label>`;
}
function questBoard() {
  const unavailable = !party().length || party().some(hero => !hero.hp);
  return Object.entries(campaigns).map(([id, campaign]) => {
    const completed = s.adventureHistory?.some(entry => (entry.contract || 'ashmere') === id && entry.win);
    const locked = s.tutorial?.stage === 'ready' && id !== 'ashmere';
    const status = completed ? 'Completed' : locked ? 'Locked' : unavailable ? 'Party unavailable' : 'Available';
    return `<article class="ag-contract">
      <div class="ag-book-cover"><img src="${art(coverArt[id])}" alt="" loading="lazy" decoding="async"></div>
      <div class="ag-book-entry"><small class="ag-book-status ${completed?'completed':''}">${status}</small><h2>${esc(campaign.title)}</h2>
      <p>${esc(campaign.description)}</p>${id==='missing_merchant'?'<p>Recommended levels 1–3</p>':''}${campaign.hours?`<p>${campaign.hours} in-game hours</p>`:''}
      ${completed ? '' : locked ? '<p>Complete Ashmere to unlock.</p>'
        : btn('Accept contract', 'start:'+esc(id), unavailable)}</div></article>`;
  }).join('') + (unavailable
    ? '<p class="notice">Bring at least one conscious adventurer. Rest at the guild or change your party before leaving.</p>' : '');
}
function checkResult(check) {
  if (!check) return '';
  const thresholds = check.thresholds || [];
  const result = !thresholds.length ? 'Outcome' : check.total < thresholds.at(-1) ? 'Setback' : check.total < thresholds[0] ? 'Mixed result' : 'Success';
  if (s.assistance === 'Veteran') return `<p>${esc(check.hero)} · ${esc(check.name)} · ${check.total} · ${result}</p>`;
  return `<div class="check-result ${result==='Setback'?'setback':''}">${icon(dieArt(20))}<h2>${result} · ${esc(check.name)} ${check.save ? 'save' : 'check'}</h2>
    <p>${esc(check.hero)} rolled ${check.dice.join(' / ')} on d20${check.dice.length > 1 ? ' · '+(check.edge || 'kept')+(check.edge?' · kept':'')+' '+check.roll : ''}.
    Ability ${signed(check.ability)} · Proficiency ${signed(check.proficiency)} · <strong>Total ${check.total}</strong></p>
    <p>${check.thresholds.length ? 'Route DC '+check.thresholds.join(' / ')+' · ' : ''}${esc(s.run.pendingNarration.destination)}</p></div>`;
}
const roles={Fighter:'Front-line defender',Cleric:'Healing and support',Rogue:'Stealth and precision',Ranger:'Tracking and ranged attacks',Wizard:'Arcane magic and investigation'};
function sheetView(h){const t=sheet(h),u=s.run?.battle?.units.find(u=>u.id===h.id);return `<p>AC ${t.ac} · HP ${u?.hp??hpOf(h)}/${t.max} · Hit dice ${hitDiceLeft(h)}/${h.level} · Initiative ${t.m[1]} · Proficiency +${t.p} · Hit die d${t.hd}</p><p>${esc(h.species||'Human')} · ${esc(h.background||'Soldier')} · ${t.weapon}: ${t.attack>=0?'+':''}${t.attack} to hit, ${t.dice?`1d${t.dice} ${t.damage>=0?'+':''}${t.damage}`:Math.max(0,t.damage)} damage</p><details><summary>Full skills and saving throws</summary>${Object.keys(skills5).map(k=>`<p>${k}: ${skillBonus(h,k)} ${t.trained.includes(k)?'• proficient':''}</p>`).join('')}${['STR','DEX','CON','INT','WIS','CHA'].map((k,i)=>`<p>${k} ${t.a[i]} (${t.m[i]}) · save ${t.m[i]+(t.saves.includes(i)?t.p:0)}</p>`).join('')}</details><h3>Racial traits</h3><p>${t.speed} ft · ${esc((races[h.species]||races.Human).traits)} (reference traits may not yet be automated)</p><h3 tabindex="-1" id="${h.id===inspected?'spellbook':'features-'+h.id}">Equipment and abilities</h3><p>${Object.values(h.gear).map(id=>esc(items[id]?.name||'Unknown item')).join(', ')||esc(h.startingEquipment||"Basic gear")}${h.shield?' · Shield':''}</p>${h.type==='Fighter'?'<p>Second Wind · Bonus action to recover 1d10 + fighter level HP. '+(h.level>=2?'Action Surge grants one extra action. ':'')+'A short or long rest restores these features.</p>':''}
${h.type==='Rogue'?'<p>Sneak Attack adds damage once per turn with a finesse or ranged weapon when you have advantage or an ally engages the target, and you do not have disadvantage. '+(h.level>=2?'Cunning Action: Dash or Disengage as a bonus action.':'Cunning Action unlocks at level 2.')+'</p>':''}
${h.type==='Wizard'?'<p>Arcane Recovery · Once per in-game day, a short rest can recover first-level spell slots.</p>':''}
${h.type==='Ranger'&&h.level<2?'<p>Spellcasting unlocks at level 2.</p>':''}${slotMax(h)||h.type==='Ranger'?'<h3>Spellcasting</h3>':''}<p>${h.knownSpells?.length?"Known spells: "+h.knownSpells.map(k=>spells[k].name).join(", "):""}</p>${slotMax(h)?`<p>Level 1 slots: ${u?.slots??slots(h)} / ${slotMax(h)}</p>`:''}${spellList(h).map(k=>`<p>${spells[k].name} · ${spells[k].level?"Level 1":"Cantrip"} · ${spells[k].bonus?"Bonus action":"Action"} · ${spells[k].reference?"Reference only":spells[k].exploration?"Exploration only":spells[k].range+" ft"}</p>`).join('')}`;}
function tutorialScreen(){const stage=s.tutorial?.stage;if(!stage||stage==='done'||stage==='ready')return false;let body='';if(stage==='create')body=`<section class="banner"><small>CHAPTER ZERO · HUMBLE BEGINNINGS</small><h1>Every legend begins somewhere.</h1><p>With a few coins and a dream, you arrive in Ashmere. Before you seek work, decide who you are.</p><label>Your name <input id="founder-name" maxlength="40" placeholder="Name your adventurer"></label><p>Choose a class to use its recommended standard array, or roll six scores and assign them yourself. Ancestry bonuses apply afterward.</p><p>${(s.tutorial.rolls||[]).map(r=>r.dice.join(' + ')+' → '+r.total).join(' · ')}</p>${btn('Roll ability score '+((s.tutorial.rolls||[]).length+1)+'/6','originroll',(s.tutorial.rolls||[]).length>=6)}<p></p><label>Race <select id="race">${['Human','High Elf','Hill Dwarf','Lightfoot Halfling',...(draft?.species&&!['Human','High Elf','Hill Dwarf','Lightfoot Halfling'].includes(draft.species)?[draft.species]:[])].map(k=>`<option>${k}</option>`).join("")}</select></label><p id="race-info"></p><div id="half-elf" hidden>${[0,1].map((_,i)=>`<label>Half-elf bonus ${i+1}<select id="elf-${i}">${["STR","DEX","CON","INT","WIS"].map((k,j)=>`<option value="${j}" ${j===i*2?"selected":""}>${k}</option>`).join("")}</select></label>`).join("")}</div><p></p><div class="attributes">${["STR","DEX","CON","INT","WIS","CHA"].map((k,i)=>`<label>${k}<select id="score-${i}" ${(s.tutorial.rolls||[]).length!==6?"disabled":""}><option value="">Unassigned</option>${(s.tutorial.rolls||[]).map((r,j)=>`<option value="${j}">${r.total} (roll ${j+1})</option>`).join("")}</select></label>`).join("")}</div><label>Background <select id="background">${Object.keys(backgrounds).map(k=>`<option>${k}</option>`).join("")}</select></label><div class="grid">${Object.keys(classes).map(t=>`<article><h2>${t}</h2><p>${roles[t]}</p><p>${classes[t].skills.join(' · ')}</p>${btn('Choose '+t,'founder:'+t,(s.tutorial.rolls||[]).length!==6)}</article>`).join('')}</div></section>`;else if(stage==='originoptions'){const h=s.heroes[0],o=creationOptions(h);body=`<section class="story"><h1>Starting equipment and spells</h1><p>${esc(h.name)} · ${h.type}</p>${portraitPicker({...h,id:null})}${o.cantrips.length?'<p>Recommended spells are preselected. This game uses a smaller spell list than tabletop 5e.</p>':''}<label>Equipment package <select id="starter">${o.gear.map((g,i)=>`<option value="${i}">${g.name}</option>`).join('')}</select></label>${o.cantrips.length?`<h3>Choose ${o.cantripCount} cantrips</h3>${o.cantrips.map(k=>`<label><input type="checkbox" name="cantrip" value="${k}" ${o.cantrips.includes(k)&&o.cantrips.indexOf(k)<o.cantripCount||o.levels.includes(k)&&o.levels.indexOf(k)<o.spellCount?'checked':''}> ${spells[k].name}${spells[k].reference?" (reference only)":""}</label><br>`).join('')}<h3>Choose ${o.spellCount} ${h.type==='Wizard'?'spellbook spells':'prepared spells'}</h3>${o.levels.map(k=>`<label><input type="checkbox" name="levelspell" value="${k}" ${o.cantrips.includes(k)&&o.cantrips.indexOf(k)<o.cantripCount||o.levels.includes(k)&&o.levels.indexOf(k)<o.spellCount?'checked':''}> ${spells[k].name}${spells[k].reference?" (reference only)":""}</label><br>`).join('')}`:''}${btn('Back','founderback')} ${btn('Review character','originconfirm')}</section>`;}else if(stage==='review')body=`<section class="story"><h1>Review your adventurer</h1><h2>${esc(s.heroes[0].name)} · ${esc(s.heroes[0].type)}</h2>${sheetView(s.heroes[0])}${btn('Back — change class','founderback')} ${btn('Confirm character','founderconfirm')}</section>`;else if(stage==='recruit')body=`<section class="story"><small>LESSON 1 · RECRUITMENT</small><h1>The tavern</h1><p>A storm approaches. The innkeeper warns you that the flood bell has gone silent. Two travelers offer to join your first contract without payment. A balanced party can handle more than one kind of challenge.</p><p>${s.heroes.length}/3 adventurers</p>${btn('Back — change founding character','founderback')}<div class="grid">${Object.keys(classes).filter(t=>!s.heroes.some(h=>h.type===t&&!h.dead)).map(t=>`<article><h3>${t}</h3><p>${roles[t]}</p>${btn('Invite '+t,'invite:'+t)}</article>`).join('')}</div></section>`;else if(stage==='gear')body=`<section class="story"><small>LESSON 2 · EQUIPMENT</small><h1>A gift from the innkeeper</h1><p>Equipment increases attack or defense. Review your starting gear before you leave.</p>${btn('Confirm starting gear','tutorialgear')}</section>`;else if(stage==='formation')body=`<section class="story"><small>LESSON 3 · FORMATION</small><h1>Prepare your companions</h1><p>Enemies engage the first conscious adventurer in formation. Initiative determines who acts first.</p>${party().map(h=>`<p>${esc(h.name)} · ${h.type} ${btn('Lead the party','lead:'+h.id)}</p>`).join('')}${btn('Confirm formation','tutorialready')}</section>`;app.innerHTML=`<main class="tutorial">${locked?'<p class="notice">Another tab changed this save. Reload before continuing.</p>':''}${body}</main>`;if(stage==='create'&&draft){document.querySelector('#founder-name').value=draft.name;(draft.indices||[]).forEach((n,i)=>document.querySelector(`#score-${i}`).value=n);document.querySelector('#background').value=draft.background;document.querySelector('#race').value=draft.species||'Human';(draft.elf||[0,2]).forEach((n,i)=>document.querySelector(`#elf-${i}`).value=n);}if(stage==='create'){const fields=Array.from({length:6},(_,i)=>document.querySelector(`#score-${i}`));const capture=()=>{draft={name:document.querySelector('#founder-name').value,background:document.querySelector('#background').value,species:document.querySelector('#race').value,elf:[0,1].map(i=>+document.querySelector(`#elf-${i}`).value),indices:fields.map(f=>f.value)};s.tutorial.draft=draft;persist();};const sync=()=>{const values=fields.map(f=>f.value);fields.forEach((f,i)=>Array.from(f.options).forEach(o=>{o.disabled=o.value!==''&&values.some((v,j)=>j!==i&&v===o.value);}));let valid=false;try{allocate(s.tutorial.rolls,values.map(v=>v===''?NaN:Number(v)));valid=true;}catch{}app.querySelectorAll('[data-action^="founder:"]').forEach(b=>b.disabled=((s.tutorial.rolls||[]).length>0 && !valid)||locked);};fields.forEach(f=>f.onchange=()=>{sync();capture();});app.querySelectorAll('#founder-name,#background,#elf-0,#elf-1').forEach(f=>f.oninput=capture);sync();const update=()=>{const name=document.querySelector('#race').value,r=races[name];document.querySelector('#half-elf').hidden=name!=='Half-Elf';document.querySelector('#race-info').textContent=`${r.speed} ft · ${r.bonus.map((n,i)=>n?['STR','DEX','CON','INT','WIS','CHA'][i]+' +'+n:'').filter(Boolean).join(', ')} · ${r.traits} (some traits reference only)`;};document.querySelector('#race').onchange=()=>{update();capture();};update();}return true;}
function adventureView(run) {
  if (!run) return `<section class="banner ag-hub-feature ag-library-heading"><div>
    <h1>Quest Board</h1><p>Choose a campaign for your adventurers.</p></div>
    <img src="${art('illustrated/hub/contract-board')}" alt="" width="173" height="163" decoding="async">
    </section><div class="ag-contracts">${questBoard()}</div>`;
  if (run.pendingCheck) return pendingRollView(run.pendingCheck,s.assistance,btn,esc);
  if (run.pendingNarration) return `<section class="story ag-paper ag-outcome"><h1>Outcome</h1>
    ${run.pendingNarration.action?`<p>${esc(run.pendingNarration.action)}</p>`:''}
    ${run.pendingNarration.check?.narration||run.pendingNarration.narration?`<p><em>${esc((run.pendingNarration.check?.narration||run.pendingNarration.narration).text)}</em></p>`:''}
    ${checkResult(run.pendingNarration.check)}
    ${run.log.length ? `<details><summary>Encounter log</summary><div class="log">${combatHistory(run.log,run.narration,esc)}</div></details>` : ''}
    ${storyText(run.scene,run.pendingNarration.text,esc)}
    ${btn('Continue','narration')}</section>`;
  if (run.battle) return combatView(run.battle,{mode:s.assistance,btn,escape:esc,icon,spells,hasPotion:s.inventory.includes(potionId)});
  const scene = scenes[run.scene];
  return `<article class="ag-scene ornament">
    ${storyIllustration(run.scene)}
    <div class="ag-paper ag-reading">
      <h1>${esc(scene.title)}</h1>${storyText(run.scene,sceneBody(run),esc,true)}
      ${run.log.length ? `<details><summary>Last encounter · ${run.log.length} entries</summary><div class="log">${combatHistory(run.log,run.narration,esc)}</div></details>` : ''}
      ${scene.ending ? `<h2>${run.settled?`Contract closed · ${run.reward} gold earned`:'Contract concluded'}</h2>
        ${run.receipt?`<p>${run.receipt.gold} gold · ${run.receipt.xp} XP per surviving adventurer</p>
        ${run.receipt.levels.map(entry=>`<p><strong>${esc(entry.name)} reached level ${entry.level}.</strong> Max HP ${entry.oldMax} → ${entry.max}. Proficiency +${entry.proficiency}.${entry.message?' '+esc(entry.message):''}</p>`).join('')}`:''}
        ${btn(run.settled?'Return to guild':'Claim outcome',run.settled?'return':'settle')}`
        : `<div class="ag-decisions">${available(run,s).map((choice,index)=>choiceView(choice,index,party(),{escape:esc,bonus:checkBonus,apprentice:apprentice()})).join('')}</div>
        ${explorationView(s,contextualActions(s),btn,esc)}<button class="ag-abandon" data-action="retreat">Abandon contract</button>`}
    </div></article>`;
}
function contextualTip(run) {
  if (!apprentice() || !run || scenes[run.scene].ending) return '';
  if (run.battle) return 'Move into range before attacking. You can move and take an action on the same turn.';
  const campaign = campaignOf(run);
  const chapter = campaign.chapters?.findIndex(entry=>entry.title===scenes[run.scene].chapter);
  return campaign.chapterAdvice?.[chapter] || 'For a check, choose an adventurer and roll. A low result can open a different route.';
}

function inventoryView() {
  const inventory = s.inventory.map((id,index)=>{
    const item=items[id];
    if(!item) return '';
    if(id===potionId){
      const eligible=party().filter(hero=>!hero.dead&&hpOf(hero)>0&&hpOf(hero)<sheet(hero).max);
      const unavailable=!!s.run?.battle||!!s.run?.pendingCheck||!!s.run?.pendingNarration||!eligible.length;
      return `<article><small>Consumable</small><h3>${esc(item.name)}</h3><p>Restores 2d4 + 2 HP. In combat, use an action within 5 ft.</p>
        ${eligible.length?`<select id="equip-${index}" aria-label="Drink potion">${eligible.map(hero=>`<option value="${hero.id}">${esc(hero.name)}</option>`).join('')}</select>`:''}
        ${btn(s.run?.battle?'Use from combat actions':'Drink potion','potion:'+index,unavailable)}</article>`;
    }
    const eligible=s.heroes.filter(hero=>canEquip(hero,item));
    return `<article><small>${esc(item.rarity)}</small><h3>${esc(item.name)}</h3>
      <p>${item.slot==='weapon'?'Weapon':'Armor'}${item.id>=10&&item.id<20?' · +1 enchantment':''}</p>
      ${eligible.length?`<select id="equip-${index}" aria-label="Equip hero">${eligible.map(hero=>`<option value="${hero.id}">${esc(hero.name)}</option>`).join('')}</select>`:'<p>No proficient adventurer can equip this with their current gear.</p>'}
      ${btn('Equip','equip:'+index,!!s.run||!eligible.length)}</article>`;
  }).join('');
  return `<h1>Armory</h1><p>Equipment changes attack, damage or AC. A longbow requires both hands; armor and shield proficiency are required for new equipment.</p>
    <div class="grid">${inventory||'<p>No unequipped items.</p>'}</div><h2>Equipped</h2>
    ${s.heroes.map(hero=>`<div><p>${esc(hero.name)}: ${Object.values(hero.gear).map(id=>esc(items[id]?.name||'Unknown item')).join(', ')||'Basic gear'}${hero.shield?' · Shield':''}</p>
      ${Object.keys(hero.gear).map(slot=>btn('Unequip '+slot,`unequip:${hero.id}:${slot}`,!!s.run||hero.dead)).join(' ')}
      ${hero.shield||hero.shieldOwned?btn(hero.shield?'Stow shield':'Don shield','shield:'+hero.id,!!s.run||hero.dead||(!hero.shield&&(!shieldProficient(hero)||sheet(hero).weapon==='Longbow'))):''}
      </div>`).join('')}`;
}
function canEquip(hero,item) {
  return !hero.dead&&equipmentProficient(hero,item)&&!(hero.shield&&item.slot==='weapon'&&item.id%10===2&&item.id<20);
}

function render(){if(tutorialScreen())return;const r=s.run;let body='';
if(tab==='Journal')body=journalView(r,s.adventureHistory,scenes,esc);
if(tab==='Rules')body=`<section class="story"><h1>Rules reference</h1><label><input type="checkbox" data-fast-roll ${s.fastRoll?'checked':''}> Fast rolls · skip confirmation and animation</label><h2>Assistance</h2><p>Changes what you see, not the dice or difficulty.</p>${assistanceModes.map(mode=>btn(mode+(mode===s.assistance?' · selected':''),'assist:'+mode,mode===s.assistance)).join(' ')}<h2>Checks and saves</h2><p>Roll a d20, add the ability modifier and add proficiency if trained. Meet or beat the difficulty class (DC). Advantage takes the higher of two rolls; disadvantage takes the lower.</p><h2>Combat</h2><p>Roll initiative to determine turn order. An attack hits if its total meets Armor Class. A natural 1 misses and a natural 20 hits and doubles the damage dice, not the modifier.</p><h2>Game adaptations</h2><p>Encounters use one-dimensional distances, a limited spell list, and simplified enemy behavior. Some spells implement only damage or healing. Story checks can have several outcome thresholds. Contract wound binding is adventure-specific healing, not a tabletop short rest. Readied strikes use a reaction only after an enemy enters melee reach. Combat spell effects end at encounter close in this adaptation.</p>${lessonReference(s)}</section>`;if(tab==='Guild')body=`<section class="banner ag-hub-feature"><div><h1>Guildhall</h1>
<p>Gather your companions, rest, or browse the campaign library.</p>${btn(r?'Resume expedition':'View quest board','tab:Adventure')}</div>
<img src="${art('illustrated/hub/guildhall')}" alt="" width="337" height="163" decoding="async"></section>${btn('Buy Potion of Healing · 50 gold','buy-potion',!!r||s.gold<50)}<details><summary>Guild facilities</summary><div class="grid">${Object.entries(s.buildings).map(([n,l])=>`<article><h3>${n}</h3><p>Level ${l} · ${n==='Hall'?'Recruitment discount':n==='Temple'?'Recovery discount':'Crafting planned for a future release'}</p>${btn(`Upgrade · ${l*75} gold`,`building:${n}`,!!r||s.gold<l*75||l>=5||n==='Blacksmith')}</article>`).join('')}</div></details><p>Long rest: restore HP and spell slots, recover up to half your hit dice (minimum one), and reset short-rest features. The guild waits until eligible if necessary.</p>${btn('Take a long rest · '+Math.min(s.gold,Math.max(0,10-s.buildings.Temple*2))+' gold','rest',!!r)}`;
if(tab==='Heroes')body=`<h1>Adventurers</h1><div class="grid">${s.heroes.map(h=>`<article><small>${h.type} · Level ${h.level}</small><h2>${esc(h.name)}</h2>${bar(h)}<p>XP ${h.xp} ${h.dead?"· Deceased":""}</p>${sheetView(h)}<div class="attributes">${['STR','DEX','CON','INT','WIS','CHA'].map((n,i)=>`<span>${n} ${sheet(h).a[i]}</span>`).join('')}</div><p>${classes[h.type].skills.join(' · ')}</p>${btn('Open character sheet','inspect:'+h.id)} ${btn(s.party.includes(h.id)?'Remove from party':'Add to party',`party:${h.id}`,!!r||h.dead||(!s.party.includes(h.id)&&s.party.length>=5))}</article>`).join('')}</div><h2>Recruitment</h2><div class="grid">${Object.keys(classes).filter(t=>!s.heroes.some(h=>h.type===t&&!h.dead)).map(t=>`<article><h3>${t}</h3><p>${classes[t].skills.join(' · ')}</p>${btn(`Recruit · ${60-s.buildings.Hall*5} gold`,`recruit:${t}`,!!r||s.gold<60-s.buildings.Hall*5&&s.heroes.some(h=>!h.dead))}</article>`).join('')||'<p>All five classes recruited.</p>'}</div>`;
if(tab==='Party')body=`<h1>Party formation</h1><p>Formation sets who leads. Everyone starts together and moves independently once a fight begins.</p><div class="grid">${party().map((h,i)=>`<article data-action="inspect:${h.id}" tabindex="0" role="button"><small>${i<2?'FRONT':'BACK'} · Slot ${i+1}</small><h2><button data-action="inspect:${h.id}">${esc(h.name)}</button></h2><p>${h.type}</p>${bar(h)}${btn('View 5e sheet','inspect:'+h.id)}${btn('Move forward',`move:${i}`,!!r||i===0)}</article>`).join('')}</div>${btn('Manage roster','tab:Heroes')}`;
if(tab==='Inventory')body=inventoryView();
if(tab==='Adventure')body=adventureView(r);
if(tab==='Guild'&&!r)body+='<h2>Available contracts</h2><div class="ag-contracts">'+questBoard()+'</div>'+journalView(null,s.adventureHistory,scenes,esc);
if(inspected!==null){
  const h=s.heroes.find(hero=>hero.id===inspected);
  if(h)body=`<section class="story ag-sheet">${btn('Back','closeSheet')}
    <div class="ag-sheet-identity"><img class="ag-portrait" src="${art(portraitArt(h))}" alt="">
    <div><h1>${esc(h.name)}</h1><p>Level ${h.level} ${esc(h.type)} · ${esc(h.species||'Human')}</p>${portraitPicker(h)}</div></div>
    ${sheetView(h)}</section>`;
}
const showJournal=r&&tab==='Adventure'&&inspected===null;
app.innerHTML=gamebookShell({
  state:s, active:tab, party:party(), inspected:inspected!==null,
  chapter:r?chapterHeader(r,scenes[r.scene],esc):'',
  journal:showJournal?`<h2>Adventure Journal</h2>${journalSummary(r,scenes,esc,true)}${btn('Open journal','tab:Journal')}`:'',
  content:(notice?`<p role="status" class="notice">${esc(notice)}</p>`:'')+
    (locked?'<p class="notice">Another tab changed this save. Reload before continuing.</p>':'')+body,
  tip:showJournal?contextualTip(r):'', modes:assistanceModes, escape:esc,
});}
app.addEventListener('change', event=>{
  if(locked||rolling)return;
  const field=event.target;
  if(field.matches('[data-fast-roll]'))s.fastRoll=field.checked;
  else if(field.matches('[data-assistance]')&&assistanceModes.includes(field.value))s.assistance=field.value;
  else if(field.matches('[data-portrait-id]')){
    const hero=s.heroes.find(hero=>hero.id===Number(field.dataset.portraitId));
    if(!hero || field.value && !Object.hasOwn(portraits,field.value))return;
    hero.portrait=field.value;
  }else return;
  persist();
  const selector=field.matches('[data-fast-roll]')?'[data-fast-roll]':field.matches('[data-assistance]')?'[data-assistance]':'#hero-portrait';
  render();
  app.querySelector(selector)?.focus();
});

app.addEventListener('keydown',e=>{if(e.target.matches('article[data-action]')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.click();}});
let rolling=false;
app.addEventListener('click',async e=>{if(rolling)return;const rolls=[];const rng=()=>Math.random();rng.secure=true;rng.record=(sides,value,label)=>rolls.push({sides,value,label});rng.describe=receipt=>{const die=rolls.at(-1);if(die)(die.narration??=[]).push(receipt);};const b=e.target.closest('[data-action]');if(!b||b.disabled)return;const [a,v,target]=b.dataset.action.split(':');if(a==='inspect'||a==='spells'){inspected=+v;spellFocus=a==='spells';render();document.querySelector(spellFocus?'#spellbook':'#gamebook-content')?.focus();return;}if(a==='closeSheet'){inspected=null;render();return;}if(a==='tab'){inspected=null;tab=v;render();document.querySelector('#gamebook-content')?.focus();return;}if(locked)return;notice='';if(a==='assist'&&assistanceModes.includes(v)){s.assistance=v;}else if(a==='narration'&&s.run?.pendingNarration){delete s.run.pendingNarration;}else if(a==='battle'){if(v==='withdraw'&&!confirm('Withdraw and end the contract?'))return;if(!battleAction(s,v,target,rng))notice='Action unavailable: check the target, range, and remaining resources.';else if(v==='disengage'||v==='cunning-disengage')notice=showLesson(s,'reaction');else if(v==='spell-shieldFaith')notice=showLesson(s,'concentration');else if(v==='wind'||v==='spell-word')notice=showLesson(s,'bonus');}else if(a==='originroll'&&s.tutorial?.stage==='create'){s.tutorial.rolls??=[];if(s.tutorial.rolls.length>=6)return;draft={name:document.querySelector('#founder-name').value,background:document.querySelector('#background').value,species:document.querySelector('#race').value,elf:[0,1].map(i=>+document.querySelector(`#elf-${i}`).value)};rng.label='Ability score '+(s.tutorial.rolls.length+1);s.tutorial.rolls.push(rollScore(rng));s.tutorial.draft=draft;}else if(a==='originconfirm'&&s.tutorial?.stage==='originoptions'){const h=s.heroes[0],o=creationOptions(h),c=[...document.querySelectorAll('[name=cantrip]:checked')].map(x=>x.value),l=[...document.querySelectorAll('[name=levelspell]:checked')].map(x=>x.value);if(c.length!==o.cantripCount||l.length!==o.spellCount){alert('Select exactly the required number of spells.');return;}h.portrait=document.querySelector('#hero-portrait')?.value||h.portrait;h.cantrips=c;h.knownSpells=l;h.preparedSpells=h.type==='Wizard'?l.slice(0,Math.max(1,sheet(h).m[3]+1)):l;starterGear(h,+document.querySelector('#starter').value);s.tutorial.stage='review';}else if(a==='founder'&&s.tutorial?.stage==='create'&&classes[v]){const h=hero(v,1);h.name=document.querySelector('#founder-name').value.trim().slice(0,40)||h.name;const indices=Array.from({length:6},(_,i)=>{const v=document.querySelector(`#score-${i}`).value;return v===''?NaN:Number(v);});let scores;try{scores=s.tutorial.rolls?.length?allocate(s.tutorial.rolls,indices):standardScores[v];}catch(e){alert(e.message);return;}h.rollIndices=indices;h.species=document.querySelector('#race').value;h.elf=[0,1].map(i=>+document.querySelector(`#elf-${i}`).value);let rb;try{rb=racialBonus(h.species,h.elf);}catch(e){alert(e.message);return;}h.baseScores=scores;h.scores=scores.map((n,i)=>n+rb[i]);h.background=document.querySelector("#background").value;h.trained=[...new Set([...rules[v].skills,...backgrounds[h.background],...(races[h.species].skills||[])])];s.heroes=[h];s.party=[1];s.gold=25;draft={name:h.name,indices,background:h.background,species:h.species,elf:h.elf};s.tutorial.draft=draft;s.tutorial.stage='originoptions';}else if(a==='founderconfirm'&&s.tutorial?.stage==='review'){s.tutorial.stage='recruit';}else if(a==='founderback'&&['originoptions','review','recruit'].includes(s.tutorial?.stage)){const h=s.heroes[0];draft={name:h.name,indices:h.rollIndices,background:h.background,species:h.species,elf:h.elf};s.heroes=[];s.party=[];s.gold=0;s.tutorial.draft=draft;s.tutorial.stage='create';}else if(a==='invite'&&s.tutorial?.stage==='recruit'&&classes[v]&&!s.heroes.some(h=>h.type===v&&!h.dead)){const h=hero(v,s.heroes.length+1);s.heroes.push(h);s.party.push(h.id);if(s.heroes.length===3)s.tutorial.stage='gear';}else if(a==='tutorialgear'&&s.tutorial?.stage==='gear'){const h=s.heroes[0];if(!h.startingEquipment)starterGear(h,0);s.tutorial.stage='formation';}else if(a==='lead'&&s.tutorial?.stage==='formation'&&s.party.includes(+v)){s.party=[+v,...s.party.filter(id=>id!==+v)];}else if(a==='tutorialready'&&s.tutorial?.stage==='formation'){s.tutorial.stage='ready';tab='Adventure';}else if(a==='start'){if(start(s,v||"ashmere"))tab='Adventure';}else if(a==='choice'){
  const option=s.run&&available(s.run,s)[+v];
  const id=+document.querySelector(`#check-${v}`)?.value;
  if(option&&checkName(option)){
    if(!commitCheck(s,+v,id,rng))notice='Choose an eligible conscious adventurer.';
    else if(s.fastRoll){if(persist())rollCommitted(s,rng);}
    else notice=showLesson(s,'check');
  }else if(!choose(s,+v,id,rng))notice='That choice is not available.';
}else if(a==='commitroll'){if(persist()&&!rollCommitted(s,rng))notice='There is no committed roll.';}
else if(a==='interact'){if(!interact(s,v,+document.querySelector(`#caster-${v}`)?.value,rng))notice='That interaction is not available.';}
else if(a==='shortrest'){
  const dice=Object.fromEntries(Array.from(app.querySelectorAll('[data-hit-dice]'),field=>[field.dataset.hitDice,+field.value]));
  if(restInAdventure(s,dice,rng))notice=showLesson(s,'rest');
  else notice='You cannot rest here now.';
}else if(a==='potion'){if(!usePotion(s,+document.querySelector(`#equip-${v}`)?.value,rng))notice='No eligible adventurer can use a potion now.';}else if(a==='settle'){settle(s);}else if(a==='return'&&s.run?.settled){s.run=null;tab='Guild';if(s.tutorial?.stage==='ready'){if(!s.heroes.some(h=>!h.dead)){s.tutorial.stage="done";}s.heroes.forEach(h=>{if(!h.dead){setHP(h,sheet(h).max);h.slots=slotMax(h);h.wind=false;}});tab='Adventure';}else if(s.tutorial?.stage==='done'){notice='Your guild is established. New contracts await on the quest board.';}}else if(a==='retreat'&&s.run&&!scenes[s.run.scene].ending){if(!confirm('Abandon this contract?'))return;s.run.scene=retreatScene(s.run);}else if(!s.run){if(a==='rest'&&guildLongRest(s)){s.gold-=Math.min(s.gold,Math.max(0,10-s.buildings.Temple*2));notice=[s.lastRestNarration?.text,showLesson(s,'rest')].filter(Boolean).join(' ');}if(a==='recruit'&&classes[v]&&!s.heroes.some(h=>h.type===v&&!h.dead)&&(s.gold>=60-s.buildings.Hall*5||!s.heroes.some(h=>!h.dead))){s.gold=Math.max(0,s.gold-(60-s.buildings.Hall*5));s.heroes.push(hero(v,Math.max(0,...s.heroes.map(h=>h.id))+1));}if(a==='party'){const id=+v;if(s.party.includes(id))s.party=s.party.filter(x=>x!==id);else if(s.party.length<5&&s.heroes.some(h=>h.id===id&&!h.dead))s.party.push(id);}if(a==='move'&&+v>0&&+v<s.party.length){[s.party[v-1],s.party[v]]=[s.party[v],s.party[v-1]];}if(a==='building'&&s.buildings[v]<5&&s.gold>=s.buildings[v]*75){s.gold-=s.buildings[v]*75;s.buildings[v]++;}if(a==='equip'){const h=s.heroes.find(h=>h.id===+document.querySelector(`#equip-${v}`)?.value),id=s.inventory[+v],it=items[id];if(h&&it&&it.slot!=='consumable'&&canEquip(h,it)){s.inventory.splice(+v,1);if(h.gear[it.slot]!=null)s.inventory.push(h.gear[it.slot]);h.gear[it.slot]=id;if(h.unequipped)delete h.unequipped[it.slot];}}
if(a==='buy-potion'&&s.gold>=50){s.gold-=50;s.inventory.push(potionId);}
if(a==='unequip'&&['weapon','armor'].includes(target)){
  const h=s.heroes.find(hero=>hero.id===+v&&!hero.dead);
  if(h?.gear[target]!=null){s.inventory.push(h.gear[target]);delete h.gear[target];h.unequipped??={};h.unequipped[target]=true;}
}
if(a==='shield'){
  const h=s.heroes.find(hero=>hero.id===+v&&!hero.dead);
  if(h?.shield){h.shield=false;h.shieldOwned=true;}
  else if(h?.shieldOwned&&shieldProficient(h)&&sheet(h).weapon!=='Longbow')h.shield=true;
}}const saved=persist();if(saved&&rolls.length&&!s.fastRoll){rolling=true;try{const groups=[];for(const roll of rolls){if(groups.at(-1)?.[0].label===roll.label)groups.at(-1).push(roll);else groups.push([roll]);}for(const group of groups)await animateDice(group);}finally{rolling=false;}}render();if(['choice','commitroll','interact','shortrest','narration','start','settle','return','retreat'].includes(a))document.querySelector('#gamebook-content')?.focus();});document.querySelector('#reset-game')?.addEventListener('click',()=>{if(rolling)return;if(locked){alert('Another tab changed this save. Reload first.');return;}if(!confirm('Reset Adventurer’s Guild? All guild progress, heroes, gold, equipment and adventure history will be permanently lost. Runebound and Lineage are unaffected.'))return;if(prompt('Type RESET to permanently erase your guild save.')!=='RESET')return;try{localStorage.removeItem(BACKUP_KEY);localStorage.removeItem(TABLETOP_BACKUP_KEY);localStorage.removeItem(KEY);}catch{alert('Could not erase the save. No reset performed.');return;}draft=null;inspected=null;s=load();tab='Guild';notice='';render();});window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null){locked=true;render();}});render();
