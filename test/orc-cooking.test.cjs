const assert=require('node:assert/strict');
const ts=require('typescript');
const fs=require('node:fs');
const path=require('node:path');

const cache=new Map();
function load(file){
 const filename=path.resolve(file);
 if(cache.has(filename))return cache.get(filename);
 const exports={};
 cache.set(filename,exports);
 const source=fs.readFileSync(filename,'utf8');
 const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
 new Function('exports','require',outputText)(exports,id=>id.startsWith('.')?load(path.resolve(path.dirname(filename),id+'.ts')):require(id));
 return exports;
}

const {cookingRecipes,cookingCategories,cookingRarities,cookingFish}=load('src/orcvillage/data-cooking.ts');
const {crops}=load('src/orcvillage/systems/Farming.ts');
const {wildCreatures}=load('src/orcvillage/data-wilds.ts');
const {npcs}=load('src/orcvillage/systems/Npcs.ts');
const {restoreCulinary,learnedRecipe,nextBatch,prepareRecipe,purchaseRecipe,consumeMeal,activeFood,foodPower,culinaryCaps,ingredientAmount}=load('src/orcvillage/systems/Cooking.ts');
const {threshold,level}=load('src/orcvillage/systems/Progression.ts');
const byId=id=>cookingRecipes.find(recipe=>recipe.id===id);
const now=Date.now();
const facts={level:99,regions:[],quest:0,met:{},kills:{},caught:{}};
const pack=()=>({state:restoreCulinary(undefined,now),food:500,wood:500,water:60,gold:1500,
 fish:{},loot:{'wilds.item.boar-meat':20},health:81,stamina:55,hunger:40,thirst:50});
const cropsAndGame=stock=>{
 for(const crop of crops)stock.state.produce['crop:'+crop.id]=20;
 for(const key of ['rabbit','herbs','berries'])stock.state.produce[key]=20;
};

assert.equal(cookingRecipes.length,200);
assert.equal(new Set(cookingRecipes.map(recipe=>recipe.id)).size,200);
assert.equal(new Set(cookingRecipes.map(recipe=>recipe.name)).size,200);
assert.deepEqual(cookingRarities.map(rarity=>cookingRecipes.filter(recipe=>recipe.rarity===rarity).length),[70,50,40,25,10,5]);
for(const category of cookingCategories)assert.ok(cookingRecipes.some(recipe=>recipe.category===category));
const specialties=new Set(['food','wood','water','boar','rabbit','herbs','berries',...crops.map(crop=>'crop:'+crop.id)]);
for(const recipe of cookingRecipes){
 assert.ok(recipe.level>=1&&recipe.level<=99);
 assert.ok(recipe.ingredients.length>=1&&recipe.ingredients.length===new Set(recipe.ingredients.map(([id])=>id)).size);
 if(recipe.effect)assert.ok(recipe.effect.duration>=180000);
 const state=pack(), evidence={...facts,regions:[],met:{},kills:{},caught:{}};
 cropsAndGame(state);
 for(const [id,count] of recipe.ingredients){
  const species=cookingFish(id);
  assert.ok(specialties.has(id)||species,recipe.id+' unknown ingredient '+id);
  assert.ok(Number.isInteger(count)&&count>0);
  if(species){state.fish[species.id]=count;evidence.caught[species.id]=count;}
 }
 const source=recipe.discovery;
 switch(source.kind){
  case 'npc':assert.ok(npcs.some(npc=>npc.id===source.npc&&npc.name===source.name));evidence.met[source.npc]={};break;
  case 'region':assert.ok(source.region>=0&&source.region<=10);evidence.regions.push(source.region);break;
  case 'quest':assert.ok(source.step>0&&source.step<=10);evidence.quest=source.step;break;
  case 'loot':assert.ok(wildCreatures.some(creature=>creature.id===source.creature));evidence.kills[source.creature]=1;break;
  case 'merchant':{
   assert.equal(purchaseRecipe(recipe,state,'Wrong venue'),null);
   const bought=purchaseRecipe(recipe,state,source.venue);
   assert.ok(bought,recipe.id);
   assert.equal(bought.gold,state.gold-source.gold);
   assert.equal(purchaseRecipe(recipe,bought,source.venue),null);
   state.state=bought.state;
   break;
  }
 }
 assert.equal(learnedRecipe(recipe,state.state,evidence),source.kind!=='experiment',recipe.id);
 const cooked=prepareRecipe(recipe,state,evidence,true,false,source.kind==='experiment');
 assert.ok(cooked.ok,recipe.id+': '+cooked.reason);
 assert.equal(cooked.pack.state.meals[recipe.id],1);
 assert.equal(cooked.pack.state.prepared[recipe.id],1);
 assert.equal(state.state.meals[recipe.id],undefined);
}

const starter=byId('emberside-bites'), experiment=byId('berry-skillet');
const stock=pack();
cropsAndGame(stock);
assert.equal(prepareRecipe(starter,stock,facts,false,false).ok,false);
assert.equal(prepareRecipe(starter,stock,facts,true,true).ok,false);
assert.equal(prepareRecipe(experiment,stock,{...facts,level:1},true,false,true).ok,false);
assert.equal(prepareRecipe(experiment,stock,facts,true,false,false).ok,false);
const discovered=prepareRecipe(experiment,stock,facts,true,false,true);
assert.ok(discovered.ok);
assert.equal(ingredientAmount(discovered.pack,'berries'),18);
assert.equal(ingredientAmount(stock,'berries'),20);
assert.ok(discovered.pack.state.learned.includes(experiment.id));
assert.equal(prepareRecipe(starter,{...stock,food:0},facts,true,false).ok,false);
stock.state.prepared[starter.id]=4;
assert.equal(nextBatch(starter,stock.state,19).count,1);
assert.equal(nextBatch(starter,stock.state,20).count,2);
const boar=byId('blackened-boar');
stock.state.prepared[boar.id]=3;
assert.equal(nextBatch(boar,stock.state,39).ingredients.find(([id])=>id==='wood')[1],3);
assert.equal(nextBatch(boar,stock.state,40).ingredients.find(([id])=>id==='wood')[1],2);
assert.equal(nextBatch(boar,stock.state,80).count,2);
assert.equal(nextBatch(byId('warden-larder'),stock.state,60).ingredients.find(([id])=>id==='food')[1],3);

const drink=byId('camp-tea'), deep=byId('root-stew'), permanent=byId('meal-beneath-river'), other=byId('old-man-supper');
stock.state.meals[drink.id]=1;
stock.state.meals[deep.id]=1;
stock.state.meals[permanent.id]=2;
stock.state.meals[other.id]=1;
const tea=consumeMeal(drink,stock,now,false);
assert.equal(tea.pack.thirst,70);
assert.equal(activeFood(tea.pack.state,now).id,drink.id);
assert.ok(foodPower(tea.pack.state,'movement',now)>0);
assert.equal(consumeMeal(deep,tea.pack,now+2999,false).ok,false);
assert.equal(consumeMeal(deep,tea.pack,now+3000,true).ok,false);
const stew=consumeMeal(deep,tea.pack,now+3000,false);
assert.equal(foodPower(stew.pack.state,'movement',now+3000),0);
assert.ok(culinaryCaps(stew.pack.state,now+3000).health>100);
assert.equal(activeFood(stew.pack.state,stew.pack.state.active.endsAt),undefined);
assert.equal(culinaryCaps(stew.pack.state,stew.pack.state.active.endsAt).health,100);
const first=consumeMeal(permanent,stew.pack,now+6000,false);
assert.ok(first.legacy);
const second=consumeMeal(permanent,first.pack,now+9000,false);
assert.equal(second.legacy,false);
assert.equal(culinaryCaps(second.pack.state,now+9000).health,101);
const third=consumeMeal(other,second.pack,now+12000,false);
assert.ok(third.legacy);
assert.deepEqual(culinaryCaps(third.pack.state,now+12000),{health:101,stamina:101});
assert.equal(third.pack.state.meals[permanent.id],undefined);
assert.equal(level(threshold(99)),99);

const corrupted=restoreCulinary({learned:[starter.id,'unknown',starter.id],meals:{[starter.id]:-1,unknown:50},legacies:[starter.id,permanent.id,permanent.id],
 active:{id:deep.id,endsAt:now+60000000}},now);
assert.deepEqual(corrupted.learned,[starter.id]);
assert.deepEqual(corrupted.legacies,[permanent.id]);
assert.deepEqual(corrupted.meals,{});
assert.equal(corrupted.active,undefined);
assert.deepEqual(restoreCulinary(JSON.parse(JSON.stringify(third.pack.state)),now+12000),third.pack.state);
let saved='';
global.localStorage={getItem:()=>saved,setItem:(_key,value)=>{saved=value;}};
const {SaveSystem}=load('src/orcvillage/systems/SaveSystem.ts');
saved=JSON.stringify({version:1,inventory:7,storage:9,wild:{health:82,region:4}});
assert.equal(SaveSystem.load().inventory.wood,7);
assert.equal(SaveSystem.load().wild.culinary,undefined);
saved=JSON.stringify({version:2,wild:{culinary:{...third.pack.state,readyAt:0,active:undefined},health:101,stamina:101}});
assert.equal(SaveSystem.load().wild.health,101);
assert.equal(SaveSystem.load().wild.stamina,101);
assert.equal(SaveSystem.load().wild.culinary.legacies.length,2);
console.log('200 recipes, all discovery paths, payment, ingredient checks, mastery, effects, one-time rewards and old saves passed');
