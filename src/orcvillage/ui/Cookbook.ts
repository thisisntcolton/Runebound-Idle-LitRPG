import {cookingCategories,cookingFish,cookingRarities,cookingRecipes,ingredientName,type Recipe} from '../data-cooking';
import {breadArt,itemArt,stewArt} from '../assets/ItemArt';
import {activeFood,effectText,ingredientAmount,learnedRecipe,mealReason,nextBatch,preparationReason,type KitchenFacts,type KitchenPack} from '../systems/Cooking';
import {regions} from '../systems/Wilderness';
import {illustration} from './DesktopHud';
import {setTooltip} from './DesktopTooltip';
import {fishIcon,itemIcon} from './ItemIcon';

export type CookbookPage='recipes'|'meals'|'merchant';
export interface CookbookContext {pack:KitchenPack;facts:KitchenFacts;station:boolean;blocked:boolean;venue?:string;}
interface CookbookActions {
 read:()=>CookbookContext;
 prepare:(recipe:Recipe,experiment:boolean)=>string;
 eat:(recipe:Recipe)=>string;
 buy:(recipe:Recipe)=>string;
}
function node<K extends keyof HTMLElementTagNameMap>(name:K,text?:string){
 const element=document.createElement(name);
 if(text)element.textContent=text;
 return element;
}
function discovery(recipe:Recipe){
 const source=recipe.discovery;
 switch(source.kind){
  case 'level':return 'Cooking level '+recipe.level;
  case 'experiment':return 'Experiment at the hearth with these ingredients';
  case 'npc':return 'Speak to '+source.name+' in Riverhaven';
  case 'merchant':return `${source.venue}, Riverhaven · ${source.gold} gold`;
  case 'region':return 'Discover '+regions[source.region];
  case 'quest':return `Finish ${source.step} main campaign objectives`;
  case 'loot':return 'Recover spoils from '+source.name;
  case 'fish':return 'Discover the required fish in the Angler’s Journal';
 }
}
function restorer(recipe:Recipe){
 return [recipe.health&&`+${recipe.health} health`, recipe.hunger&&`+${recipe.hunger} hunger`, recipe.stamina&&`+${recipe.stamina} stamina`, recipe.thirst&&`+${recipe.thirst} thirst`].filter(Boolean).join(' · ');
}

export function cookbook(actions:CookbookActions,initial:CookbookPage){
 let page=initial, selected:string|undefined;
 const root=node('div');
 root.className='orc-cookbook';
 const stats=node('p');
 stats.className='orc-cookbook-stats';
 const milestone=node('p');
 milestone.className='orc-cookbook-milestone';
 const feedback=node('p');
 feedback.className='orc-cookbook-feedback';
 feedback.setAttribute('role','status');
 const tabs=node('nav');
 tabs.setAttribute('aria-label','Cookbook pages');
 const pageTabs=([['recipes','Recipes'],['meals','Packed meals'],...(initial==='merchant'?[['merchant','Recipe folios']]:[])] as [CookbookPage,string][]).map(([id,label])=>{
  const tab=node('button',label);
  tab.type='button';
  tab.onclick=()=>{page=id;selected=undefined;feedback.textContent='';render();};
  tabs.append(tab);
  return {id,tab};
 });
 const filters=node('div');
 filters.className='orc-cookbook-filters';
 const search=node('input');
 search.type='search';
 search.placeholder='Search cookbook';
 search.setAttribute('aria-label','Search cookbook');
 filters.append(search);
 const select=(label:string, values:readonly string[])=>{
  const wrapper=node('label',label+' ');
  const field=node('select');
  field.append(...values.map(name=>new Option(name)));
  wrapper.append(field);
  filters.append(wrapper);
  return field;
 };
 const category=select('Category',['All categories',...cookingCategories]);
 const rarity=select('Rarity',['All rarities',...cookingRarities]);
 const discovered=select('Collection',['All recipes','Discovered','Undiscovered']);
 const list=node('div');
 list.className='orc-cookbook-list';
 list.setAttribute('aria-label','Matching recipes');
 const details=node('section');
 details.className='orc-cookbook-details';
 details.setAttribute('aria-label','Selected recipe');
 root.append(stats,milestone,tabs,filters,feedback,list,details);

 function render(focusRecipe=false) {
  const context=actions.read();
  const {pack,facts,station,blocked,venue}=context, now=Date.now();
  const effect=activeFood(pack.state,now);
  const known=cookingRecipes.filter(recipe=>learnedRecipe(recipe,pack.state,facts)).length;
  const prepared=cookingRecipes.filter(recipe=>pack.state.prepared[recipe.id]).length;
  stats.textContent=`Cooking level ${facts.level} · ${known}/${cookingRecipes.length} discovered · ${prepared}/${cookingRecipes.length} cooked`+
   (effect?` · ${effect.name} active for ${Math.ceil((pack.state.active!.endsAt-now)/1000)}s`:'');
  milestone.textContent=facts.level>=99?'Grandmaster · Mythical recipes unlocked.':(['20 · Bonus staple servings','40 · Save firewood','60 · Save provisions','80 · Bonus advanced servings','99 · Mythical recipes'].find((_,i)=>facts.level<[20,40,60,80,99][i])??'');
  if(facts.level<99)milestone.textContent='Next milestone · '+milestone.textContent;
  for(const {id,tab} of pageTabs)tab.setAttribute('aria-pressed',String(id===page));
  discovered.parentElement!.hidden=page!=='recipes';
  const terms=search.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const visible=cookingRecipes.filter(recipe=>{
   const learned=learnedRecipe(recipe,pack.state,facts);
   if(page==='meals'&&!pack.state.meals[recipe.id])return false;
   if(page==='merchant'&&!(recipe.discovery.kind==='merchant'&&recipe.discovery.venue===venue))return false;
   if(page==='recipes'&&(discovered.value==='Discovered'&&!learned||discovered.value==='Undiscovered'&&learned))return false;
   const text=[recipe.name,recipe.category,recipe.rarity,...recipe.ingredients.map(([key])=>ingredientName(key))].join(' ').toLocaleLowerCase();
   return (!category.selectedIndex||category.value===recipe.category)&&(!rarity.selectedIndex||rarity.value===recipe.rarity)&&terms.every(term=>text.includes(term));
  });
  const current=visible.find(recipe=>recipe.id===selected)??visible[0];
  selected=current?.id;
  const buttons=visible.map(recipe=>{
   const button=node('button');
   button.type='button';
   button.dataset.recipe=recipe.id;
   button.dataset.rarity=recipe.rarity.toLowerCase();
   button.setAttribute('aria-pressed',String(recipe===current));
   const learned=learnedRecipe(recipe,pack.state,facts);
   const status=page==='meals'?`×${pack.state.meals[recipe.id]}`:learned?recipe.rarity:`${recipe.rarity} · Undiscovered`;
   button.append(node('strong',recipe.name),node('small',status));
   setTooltip(button,recipe.name,[restorer(recipe),effectText(recipe),learned?'':discovery(recipe)].filter(Boolean).join('\n'),recipe.rarity);
   button.onclick=()=>{
    selected=recipe.id;
    feedback.textContent='';
    for(const choice of buttons)choice.setAttribute('aria-pressed',String(choice===button));
    show(recipe,context,Date.now());
   };
   return button;
  });
  const scroll=list.scrollTop;
  list.replaceChildren(...buttons);
  list.scrollTop=scroll;
  if(focusRecipe)buttons.find(button=>button.dataset.recipe===selected)?.focus({preventScroll:true});
  if(current)show(current,context,now);
  else details.replaceChildren(node('p',page==='meals'?'No packed meals match these filters.':'No recipes match these filters.'));
 }

 function show(recipe:Recipe,context:CookbookContext,now:number){
  const {pack,facts,station,blocked}=context;
  const known=learnedRecipe(recipe,pack.state,facts);
  const preview=recipe.category==='Breads'?itemIcon(breadArt):recipe.category==='Stews'?itemIcon(stewArt):
   illustration(recipe.category==='Fish dishes'?'icon-fish.png':recipe.category==='Beverages'?'icon-drink.png':'menus/skill-cooking.png');
  preview.className='orc-cookbook-art';
  const title=node('h3',recipe.name);
  title.dataset.rarity=recipe.rarity.toLowerCase();
  details.replaceChildren(preview,title,node('p',`${recipe.category} · ${recipe.rarity} · Cooking ${recipe.level}`),node('p',restorer(recipe)));
  if(recipe.effect)details.append(node('p',effectText(recipe)+' · Replaces the active meal effect.'));
  if(recipe.legacy)details.append(node('p',`First serving permanently grants +1 maximum ${recipe.legacy}.`+(pack.state.legacies.includes(recipe.id)?' Already earned.':'')));
  if(!known)details.append(node('p','Discovery · '+discovery(recipe)));
  const batch=nextBatch(recipe,pack.state,facts.level);
  const ingredients=node('ul');
  ingredients.className='orc-cookbook-ingredients';
  for(const [key,amount] of batch.ingredients){
   const have=ingredientAmount(pack,key);
   const line=node('li',`${ingredientName(key)} · ${have}/${amount}`);
   const fish=cookingFish(key);
   const art=itemArt(key);
   const icon=fish?fishIcon(fish.frame,24):art?itemIcon(art):undefined;
   if(icon){icon.classList.add('orc-item-inline');line.prepend(icon);}
   line.classList.toggle('is-short',have<amount);
   ingredients.append(line);
  }
  if(page!=='meals')details.append(ingredients);
  const experiment=!known&&recipe.discovery.kind==='experiment';
  const source=recipe.discovery;
  const reason=page==='meals'?mealReason(recipe,pack,now,blocked):page==='merchant'&&source.kind==='merchant'?
   known?'Recipe already discovered.':pack.gold<source.gold?`Need ${source.gold-pack.gold} more gold.`:'':
   preparationReason(recipe,pack,facts,station,blocked,experiment);
  const label=page==='meals'?'Eat serving':page==='merchant'?'Buy recipe':experiment?'Experiment':`Cook ${batch.count} · ${recipe.xp} XP`;
  const button=node('button',label);
  button.type='button';
  button.disabled=!!reason;
  if(reason)details.append(node('p',reason));
  if(page==='recipes'&&pack.state.meals[recipe.id])details.append(node('p',`Packed servings ×${pack.state.meals[recipe.id]}`));
  button.onclick=()=>{
   const action=page==='meals'?actions.eat(recipe):page==='merchant'?actions.buy(recipe):actions.prepare(recipe,experiment);
   feedback.textContent=action;
   render(true);
  };
  details.append(button);
 }
 search.oninput=render.bind(null,false);
 category.onchange=rarity.onchange=discovered.onchange=render.bind(null,false);
 // The cooldown is checked again on consumption. Refresh the control when it becomes ready.
 const tick=window.setInterval(()=>{
  if(!root.isConnected){clearInterval(tick);return;}
  const recipe=selected?cookingRecipes.find(entry=>entry.id===selected):undefined;
  if(page==='meals'&&recipe&&details.querySelector('button')?.disabled){
   const context=actions.read();
   if(!mealReason(recipe,context.pack,Date.now(),context.blocked))show(recipe,context,Date.now());
  }
 },500);
 render();
 return root;
}
