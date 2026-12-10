import {cookingFish,cookingRecipes,cookingRarities,ingredientName,type FoodEffect,type Ingredient,type Recipe} from '../data-cooking';
import {crops} from './Farming';
import {frontierForage,frontierItem} from '../data-frontier';

export interface CulinaryState {
 learned:string[];
 prepared:Record<string,number>;
 meals:Record<string,number>;
 produce:Partial<Record<Ingredient,number>>;
 legacies:string[];
 readyAt:number;
 active?:{id:string;endsAt:number};
}
export interface KitchenFacts {
 level:number;
 regions:readonly number[];
 quest:number;
 met:Record<string,unknown>;
 kills:Record<string,number>;
 caught:Record<string,number>;
}
export interface KitchenPack {
 state:CulinaryState;
 food:number; wood:number; water:number; gold:number;
 fish:Record<string,number>; loot:Record<string,number>;
 health:number; stamina:number; hunger:number; thirst:number;
}
export const recipesById = new Map(cookingRecipes.map(recipe=>[recipe.id,recipe]));
const produce = new Set<Ingredient>(['rabbit','herbs','berries',...crops.map(crop=>`crop:${crop.id}` as const)]);
const numeric = (value:unknown, max=Number.MAX_SAFE_INTEGER) => typeof value==='number'&&Number.isSafeInteger(value)&&value>=0?Math.min(max,value):0;
const object = (value:unknown):Record<string,unknown> => value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
export function restoreCulinary(value:unknown, now=Date.now()):CulinaryState {
 const raw=object(value);
 const ids=(items:unknown,valid:(id:string)=>boolean)=>Array.isArray(items)?[...new Set<string>(items.filter((id):id is string=>typeof id==='string'&&valid(id)))]:[];
 const counts=(items:unknown,valid:(id:string)=>boolean)=>Object.fromEntries(Object.entries(object(items)).flatMap(([id,value])=>valid(id)&&numeric(value)?[[id,numeric(value)]]:[]));
 const active=object(raw.active);
 const recipe=typeof active.id==='string'?recipesById.get(active.id):undefined;
 const endsAt=numeric(active.endsAt);
 const state:CulinaryState={
  learned:ids(raw.learned,id=>recipesById.has(id)),
  prepared:counts(raw.prepared,id=>recipesById.has(id)),
  meals:counts(raw.meals,id=>recipesById.has(id)),
  produce:counts(raw.produce,id=>produce.has(id as Ingredient)),
  legacies:ids(raw.legacies,id=>!!recipesById.get(id)?.legacy),
  readyAt:numeric(raw.readyAt)>now?Math.min(numeric(raw.readyAt),now+3000):0,
 };
 if(recipe?.effect&&endsAt>now&&endsAt<=now+recipe.effect.duration)state.active={id:recipe.id,endsAt};
 return state;
}

export function learnedRecipe(recipe:Recipe,state:CulinaryState,facts:KitchenFacts) {
 if(state.learned.includes(recipe.id))return true;
 const source=recipe.discovery;
 switch(source.kind){
  case 'level':return facts.level>=recipe.level;
  case 'npc':return !!facts.met[String(source.npc)];
  case 'region':return facts.regions.includes(source.region);
  case 'quest':return facts.quest>=source.step;
  case 'loot':return (facts.kills[source.creature]??0)>0;
  case 'fish':return recipe.ingredients.some(([id])=>{const species=cookingFish(id);return species&&((facts.caught[species.id]??0)>0);});
  default:return false;
 }
}

export function ingredientAmount(pack:KitchenPack,id:Ingredient):number {
 const species=cookingFish(id);
 if(species)return numeric(pack.fish[species.id]);
 if(id==='boar')return numeric(pack.loot['wilds.item.boar-meat']);
 if(id==='food'||id==='wood'||id==='water')return numeric(pack[id]);
 const ordinary=numeric(pack.state.produce[id]);
 return id==='herbs'||id==='berries'?frontierForage[id].reduce((total,item)=>total+numeric(pack.loot[frontierItem(item)]),ordinary):ordinary;
}
function deduct(pack:KitchenPack,id:Ingredient,amount:number){
 const species=cookingFish(id);
 if(species)pack.fish[species.id]-=amount;
 else if(id==='boar')pack.loot['wilds.item.boar-meat']-=amount;
 else if(id==='food'||id==='wood'||id==='water')pack[id]-=amount;
 else if(id==='herbs'||id==='berries'){
  const ordinary=Math.min(numeric(pack.state.produce[id]),amount);
  pack.state.produce[id]=numeric(pack.state.produce[id])-ordinary;
  let remaining=amount-ordinary;
  for(const item of frontierForage[id]){
   const key=frontierItem(item),taken=Math.min(numeric(pack.loot[key]),remaining);
   if(taken)pack.loot[key]-=taken;
   remaining-=taken;
   if(!remaining)break;
  }
 }else pack.state.produce[id]=ingredientAmount(pack,id)-amount;
}

export function nextBatch(recipe:Recipe,state:CulinaryState,level:number){
 const batch=(state.prepared[recipe.id]??0)+1;
 const tier=cookingRarities.indexOf(recipe.rarity);
 const count=recipe.legacy?1:level>=80&&tier>=2&&batch%4===0?2:level>=20&&tier<2&&batch%5===0?2:1;
 const ingredients: [Ingredient,number][]=recipe.ingredients.map(([ingredient,amount])=>[
  ingredient,amount-(ingredient==='wood'&&level>=40&&amount>1?1:ingredient==='food'&&level>=60&&amount>1?1:0),
 ]);
 return {batch,count,ingredients};
}

export function preparationReason(recipe:Recipe,pack:KitchenPack,facts:KitchenFacts,station:boolean,blocked:boolean,experiment=false){
 if(blocked)return 'Finish combat, fishing or resting before cooking.';
 if(!station)return 'Cook at Blackroot’s restored campfire or inside the Great Hall.';
 if(facts.level<recipe.level)return `Requires Cooking level ${recipe.level}.`;
 if(!learnedRecipe(recipe,pack.state,facts)&&!(experiment&&recipe.discovery.kind==='experiment'))return 'Discover this recipe first.';
 const missing=nextBatch(recipe,pack.state,facts.level).ingredients.filter(([id,amount])=>ingredientAmount(pack,id)<amount);
 return missing.length?'Need '+missing.map(([id,amount])=>`${amount-ingredientAmount(pack,id)} more ${ingredientName(id).toLowerCase()}`).join(', ')+'.':'';
}

function copy(pack:KitchenPack):KitchenPack {
 const state=pack.state;
 return {...pack,fish:{...pack.fish},loot:{...pack.loot},state:{...state,learned:[...state.learned],prepared:{...state.prepared},meals:{...state.meals},produce:{...state.produce},legacies:[...state.legacies]}};
}

export function prepareRecipe(recipe:Recipe,pack:KitchenPack,facts:KitchenFacts,station:boolean,blocked:boolean,experiment=false) {
 const reason=preparationReason(recipe,pack,facts,station,blocked,experiment);
 if(reason)return {ok:false,reason} as const;
 const result=copy(pack);
 const {batch,count,ingredients}=nextBatch(recipe,result.state,facts.level);
 if(!Number.isSafeInteger(batch)||!Number.isSafeInteger((result.state.meals[recipe.id]??0)+count))return {ok:false,reason:'This meal stack is full.'} as const;
 for(const [id,amount] of ingredients)deduct(result,id,amount);
 result.state.prepared[recipe.id]=batch;
 result.state.meals[recipe.id]=(result.state.meals[recipe.id]??0)+count;
 if(!result.state.learned.includes(recipe.id))result.state.learned.push(recipe.id);
 return {ok:true,pack:result,count,xp:recipe.xp} as const;
}

export function purchaseRecipe(recipe:Recipe,pack:KitchenPack,venue:string) {
 const source=recipe.discovery;
 if(source.kind!=='merchant'||source.venue!==venue||pack.state.learned.includes(recipe.id)||pack.gold<source.gold)return null;
 const result=copy(pack);
 result.gold-=source.gold;
 result.state.learned.push(recipe.id);
 return result;
}

export function activeFood(state:CulinaryState,now=Date.now()){
 return state.active&&state.active.endsAt>now?recipesById.get(state.active.id):undefined;
}
export function foodPower(state:CulinaryState,type:FoodEffect,now=Date.now()){
 const effect=activeFood(state,now)?.effect;
 return effect?.type===type?effect.power:0;
}
export function culinaryCaps(state:CulinaryState,now=Date.now()){
 let health=100+Math.round(foodPower(state,'maxHealth',now)),stamina=100+Math.round(foodPower(state,'maxStamina',now));
 for(const id of state.legacies){
  const bonus=recipesById.get(id)?.legacy;
  if(bonus==='health')health++;
  if(bonus==='stamina')stamina++;
 }
 return {health,stamina};
}
export const dishEffects:Record<FoodEffect,string>={staminaRegen:'Stamina regeneration per second',skillXp:'Skill XP',gatherYield:'Chance of one extra gathered unit',damage:'Combat damage',resistance:'Damage resistance',fishing:'Faster bites and longer reel window',movement:'Movement speed',maxHealth:'Maximum health',maxStamina:'Maximum stamina'};
export function effectText(recipe:Recipe){
 if(!recipe.effect)return '';
 const {type,power,duration}=recipe.effect;
 const value=type==='maxHealth'||type==='maxStamina'?Math.round(power):type==='staminaRegen'?power:Math.round(power*100)+'%';
 return `+${value} ${dishEffects[type]} for ${Math.round(duration/60000*10)/10} min`;
}

export function mealReason(recipe:Recipe,pack:KitchenPack,now:number,blocked:boolean){
 if(blocked)return 'Cannot eat while in combat, fishing or resting.';
 if(!pack.state.meals[recipe.id])return 'No servings carried.';
 if(pack.state.readyAt>now)return 'Wait a moment before eating another meal.';
 return '';
}
export function consumeMeal(recipe:Recipe,pack:KitchenPack,now:number,blocked:boolean){
 const reason=mealReason(recipe,pack,now,blocked);
 if(reason)return {ok:false,reason} as const;
 const result=copy(pack);
 result.state.meals[recipe.id]--;
 if(!result.state.meals[recipe.id])delete result.state.meals[recipe.id];
 const legacy=recipe.legacy&&!result.state.legacies.includes(recipe.id);
 if(legacy)result.state.legacies.push(recipe.id);
 result.state.readyAt=now+3000;
 if(recipe.effect)result.state.active={id:recipe.id,endsAt:now+recipe.effect.duration};
 const caps=culinaryCaps(result.state,now);
 result.health=Math.min(caps.health,result.health+recipe.health);
 result.stamina=Math.min(caps.stamina,result.stamina+recipe.stamina);
 result.hunger=Math.min(100,result.hunger+recipe.hunger);
 result.thirst=Math.min(100,result.thirst+recipe.thirst);
 return {ok:true,pack:result,legacy:!!legacy} as const;
}
