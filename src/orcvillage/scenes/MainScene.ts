import {villageProductionPlots,VILLAGE,hutPlot,farmPlot,villageArrival,migrateVillageGeometry,homeResourcePosition,villageCommons} from '../systems/VillageLayout';
import {encampmentShelter,modularVillageBuilding,type VillageRoof} from '../assets/ModularVillageBuilding';
import {buildingBlocked,buildingDoor,roofOccludes,PlacedBuilding} from '../systems/VillageBuildings';
import {villageBarrierBlocked,safeVillagePosition,nearbyGate,gateBlocked,GateId} from '../systems/VillageGeometry';
import {villageDefences,drawGates} from '../assets/VillageDefences';
import {hutEntry,hutBlocked,roomAction,roomStations} from '../systems/HutInterior';
import {drawHutInterior} from '../assets/HutInteriorArt';
import {preloadVillagePackArt,setVillagePackFiltering} from '../assets/VillagePackArt';
import {paintVillageTerrain,villageGround} from '../assets/VillageGround';
import {VillageLife} from '../assets/VillageLife';
import {addSurvivorSprite,addWorkstationProp,createSurvivorAnimations,playSurvivorPose,preloadSurvivorArt,survivorPortrait} from '../assets/SurvivorArt';
import {equipmentArt,itemArt} from '../assets/ItemArt';
import {villageFeatures} from '../systems/VillageDistricts';
import {AmbientAudio} from '../systems/AmbientAudio';
import {musicFor} from '../systems/AudioProfile';
import {zoneDecorations} from '../assets/ZoneEnvironment';
import {inEdgeOpening,pairedEdgeArrival} from '../systems/ZoneTransitions';
import {frontierBlocked,frontierClues,frontierContracts,frontierFinds,frontierForage,frontierGear,frontierItem,frontierLineClear,frontierNames,frontierNodes,frontierPerk,frontierRegion,frontierSurvivors,type FrontierNode} from '../data-frontier';
import {CreatureNavigation,creatureFootprint,meleeTerrainClear,nearestCreatureTile} from '../systems/CreatureNavigation';
import {frontierBosses,frontierBossSites,frontierCreatures,isFrontierCreature,type FrontierCreature} from '../data-frontier-creatures';
import {paintFrontier,skinFrontierNode} from '../assets/FrontierTerrain';
import {createFrontierEffects,frontierEnvironmentalSounds,preloadFrontierEnvironment} from '../assets/FrontierEnvironment';
import {beyondCreatureArt,beyondPortrait,createBeyondAnimations,preloadBeyondArt} from '../assets/BeyondArt';
import {beyondAmbience,beyondScore,playBeyondEffect,preloadBeyondAudio} from '../assets/BeyondAudio';
import {CreatureAnimation} from '../systems/CreatureAnimation';
import {advancedCreatureArt,createAdvancedCombatAnimations,frontierContactCues,preloadAdvancedCombatArt,spawnAdvancedCombatEffect,type AdvancedCombatEffect} from '../assets/AdvancedCombatArt';
import {rollFrontierLoot,wildLootName} from '../systems/WildLoot';
import {wildCreatures,wildPool,type WildCreature} from '../data-wilds';
import {ability,combatAbilities,earlyLegacyCombat,warGear,warGearById,weaponFamilies,type AbilityId,type GearSource,type WeaponFamily} from '../data-combat';
import {bossPhase,chooseBossPattern,creaturePattern,enemyProfile,rabbitKingCombat,rollVariant,variantCreature,type BossPattern} from '../data-combat-enemies';
import {abilityIssue,bestiaryMilestones,claimHuntingMilestone,encounterRecord,hasStatus,masteryCredit,masteryLevel,recordCombatKill,setCombatStatus,type Variant} from '../systems/CombatProgress';
import {combatLoadout,combatProgress,equippedWeaponFamily,rollWarGear,weaponAbilityRecovery} from '../systems/CombatLoadout';
import {armorMitigation,averageStrike,criticalChance,criticalMultiplier,hitChance,resolveStrike,targetsInArc,type CombatStats,type DamageType,type StrikeResult} from '../systems/CombatResolver';
import {bindHoldTrade} from '../ui/HoldTrade';
import {CombatHud,type CombatCommand,type DesktopCombatControl} from '../ui/CombatHud';
import {campaignNarratives,campaignOpening,campaignCompletion} from '../data-campaign-narrative';
import {chronicleLore,unlockedLore,narrativeDiscoveries} from '../data-chronicle';
import {riverhavenTopics} from '../data-riverhaven-dialogue';
import {sideQuestRegistry,restoreSideQuests,acceptSideQuest,recordSideQuestEvent} from '../systems/SideQuests';
import {authoredReactions,isAmbientReaction,takeAmbientReaction,queueReaction,restoreReactionState} from '../systems/NarrativeEvents';
import {commitSaveTransaction,TransactionEffect} from '../systems/NarrativeTransaction';
import {dialogues} from '../data-dialogue';
import {chooseDialogue,available,startDialogue,advanceDialogue,closeDialogue,restoreNarrative,DialogueDefinition,DialogueContext,DialogueSession,validateDialogue} from '../systems/Dialogue';
import {RIVERHAVEN,residents,villageBlocked,venues,fishPrices,tradeQuote} from '../systems/Riverhaven';
import {riverhavenArt} from '../assets/RiverhavenArt';
import {mastery,masteryRank,masteryText,extraUnit,saveMaterial} from '../systems/Mastery';
import {fishingTiming,fishingPhase} from '../systems/ActiveFishing';
import {createBobberArt} from '../assets/BobberArt';
import {npcs,npcCategories,freshNpcs,currentNpc,meetNpc,Npc} from "../systems/Npcs";
import {createFarmArt} from '../assets/FarmArt';
import {FarmRect,FARM_HEIGHT} from '../systems/FarmPlacement';
import {fish,rollFish,Fish} from '../systems/Fish';
import { paintTerrain } from '../assets/Terrain';
import {DRINK_MS,COMBAT_MS,waterCapacity,collectWater,canDrink} from '../systems/Survival';
import {crops, cropFor} from '../systems/Farming';
import {campaign} from '../systems/Campaign';
import {skills,Skill,threshold,level,gear,equip,armor,weapon,visitor,restoreProgression} from '../systems/Progression';
import {achievements,challenges,grandmasters,skillMilestones,rareDiscoveries,specialistGear,workOrders,type Discovery,type WorkOrder} from '../systems/SkillCatalog';
import {addSkillXP,criterionProgress,discoveryEquipment,fieldTrainingXP,masteryClaim,maxSkillXP,recordGathered,recordTraining,requirementsMet,restoreTribe,rollSkillDiscovery,skillBonusUnit,skillEffect,stageMasteryClaim,stageSpecialistRecipe,workOrderCost} from '../systems/TribeMastery';
import { isMobileLayout, uiArt, type DesktopDestination } from '../ui/DesktopHud';
import { desktopInventory, type InventoryItem } from '../ui/DesktopInventory';
import { desktopPreferences, type Shortcut } from '../ui/DesktopPreferences';
import type { DesktopNotice } from '../ui/DesktopFeedback';
import {fishIcon} from '../ui/ItemIcon';
import { desktopConfirm } from '../ui/DesktopWindows';
import { cookbook, type CookbookPage } from '../ui/Cookbook';
import { cookingRecipes, type FoodEffect, type Ingredient } from '../data-cooking';
import { activeFood, learnedRecipe, restoreCulinary, culinaryCaps, foodPower, prepareRecipe, consumeMeal, purchaseRecipe, type KitchenFacts, type KitchenPack } from '../systems/Cooking';
import {installGameInput} from '../systems/InputSystem';
import {HealthBar} from '../ui/HealthBar';
import {ResponsiveUIManager} from '../ui/ResponsiveUIManager';
import {freshWild,regions,exitRegion,wildNodes} from '../systems/Wilderness';
import {installIntro} from '../ui/Intro';
import {availableWorkplace,isWorkplace,localResident,migrateResidents,moveResident,residentAssignments,workplaceCapacity,workplaceIds,workplaces,workerTotals,type VillageWorkplaces,type Workplace} from '../systems/Residents';
import {ResidentSchedule} from '../systems/ResidentSchedule';
import {ResidentActors} from '../assets/ResidentActors';
import {productionInterval,villageProduction} from '../systems/VillageProduction';
import {factions,factionSettlements,settlementEquipment,settlementMaterials,type FactionId} from '../data-factions';
import {availableSpoils,cacheAvailable,canTrade,creatureFaction,damageSettlement,deliverFactionRequest,discoverSettlement,factionStanding,hostileAt,memberHealth,
 recordFactionEvent,recoverSettlement,restoreFactionWorld,retaliationEligible,settlementById,settlementCombat,settlementCreature,
 settlementInhabitants,settlementStatus,siteState,tradeQuoteFactor,type FactionWorld,type Settlement} from '../systems/FactionWorld';
import {factionSettlementArt} from '../assets/FactionSettlementArt';
import {renderFactionJournal} from '../ui/FactionJournal';
import {authoredRequests,contactDialogue,factionCommissions,factionNarrative,siteContent,specialistMaterial,specialistTrade} from '../systems/FactionContent';
import {StorySystem,freshStory,hallCosts,campfireCost,campfireObjective,hutCost,urgaCost,hutUpgrades} from '../systems/Story';
import {resources,nodes,toolCost,toolName,costText,damage,cooldown,hitsRequired,buildings,Building,spend,Resource,Stock,agricultureCosts,firstPickaxeCost,lumberUpgradeCost,yardCatalogueUpgradeCosts} from '../systems/Economy';
import Phaser from 'phaser';import {createArt,preloadArt} from '../assets/Art';import {Player} from '../entities/Player';import {Tree} from '../entities/Tree';import {Camp} from '../entities/Camp';import {Joystick} from '../ui/Joystick';import {UpgradeSystem} from '../systems/UpgradeSystem';import {SaveSystem} from '../systems/SaveSystem';
const desktopBuildingBenefits: Partial<Record<Building,string>> = {
 chest:'Unlocks carried inventory and village storage.',
 stockpile:'Provides another access point to village storage.',
 yard:'Supports the shared lumber workforce.',
 mill:'Extends the shared lumber workforce and production.',
 quarry:'Provides jobs that produce stone.',
 farm:'Provides jobs that produce food.',
 smith:'Provides iron worker jobs and unlocks smithing recipes.',
 fortress:'Raises a palisade around Blackroot.',
};
const desktopSideQuests:Record<string,[string,string]>={
 'quests.004':['Bread Across the River','Visit Riverbend and report back to Barnaby.'],
 'quests.006':['Iron and Introductions','Bring five carried wood to Garrick.'],
 'quests.009':["The Maker’s Mark",'Return to Garrick with the clan relic.'],
 'quests.010':['Forged in Friendship','Speak with Garrick about supplies.'],
 'quests.013':['Scales of Silver','Show the fishmonger your catch.'],
 'quests.020':['Where We Belong','Invite Grognar without requiring relocation.'],
 'quests.025':['Friends in Low Places','Agree to exchange verified news.'],
 'quests.045':['Flowers for the Fallen','Ask Grognar about a memorial and report back to Urga.'],
 'quests.047':['A Proper Orcish Feast','Share five carried food with Urga.'],
};

export class MainScene extends Phaser.Scene {
 private survivorActors=new Map<number,Phaser.GameObjects.Sprite>(); private frontierStride=0; private frontierSources=new Map<Tree,FrontierNode>(); private villageRoofs:VillageRoof[]=[];private villageDoorTargets:Phaser.GameObjects.Zone[]=[];private villageTerrain!:Phaser.GameObjects.Image;private villageLife!:VillageLife;private gateState:Partial<Record<GateId,boolean>>={};private gateArt?:Phaser.GameObjects.Graphics;private defences:Phaser.GameObjects.Graphics[]=[];private hutRoom?:{level:number;building?:Building;returnX:number;returnY:number;art:Phaser.GameObjects.Container;shield:Phaser.GameObjects.Zone};private villageDetails?:Phaser.GameObjects.Graphics;private ambience?:AmbientAudio;private transitioning=false;private transitionLock=false;private playerBar?:HealthBar; private enemyBar?:HealthBar;  private responsive!:ResponsiveUIManager; private regen=0;private lastCombat=-10000;private wild=freshWild();private held=false;private attackAt=0;private hitAt=0;private stealAt=0;private noticeUntil=0;private notice="";private extraHuts:Phaser.GameObjects.Sprite[]=[];private menuAnchor?:Phaser.GameObjects.Sprite;private wildObjects:Phaser.GameObjects.GameObject[]=[];private homeTrees:Tree[]=[];private enemy?:Phaser.GameObjects.Sprite;private wildCreature?:WildCreature;private enemyHP=0;private goblinStatus?:Phaser.GameObjects.Text;private titleText!:Phaser.GameObjects.Text;private survival=0;private deathOverlay?:HTMLElement;private deathTimer?:number;private story=new StorySystem(freshStory());private quest!:Phaser.GameObjects.Text;private fire!:Phaser.GameObjects.Sprite;private player!:Player;private camp!:Camp;private trees:Tree[]=[];private joystick!:Joystick;private keys!:Record<string,Phaser.Input.Keyboard.Key>;private hud!:Phaser.GameObjects.Text;private action!:Phaser.GameObjects.Text;private upgrade!:Phaser.GameObjects.Text;private hint!:Phaser.GameObjects.Text;private lastChop=-1000;private page=3;private selectedSlot="weapon";private farmAdded=false;private production=0;private structures:Phaser.GameObjects.Sprite[]=[];private menu?:Phaser.GameObjects.Container;private resting=false;private campRestTick=0;private restSeconds=0;private saveFailed=false;private resetting=false;
 private gameKeyboard!:ReturnType<typeof installGameInput>;
 constructor(){super('Main');}
 preload(){preloadArt(this);preloadBeyondArt(this);preloadBeyondAudio(this);preloadVillagePackArt(this);preloadAdvancedCombatArt(this);preloadFrontierEnvironment(this);preloadSurvivorArt(this);this.load.atlas("npc",import.meta.env.BASE_URL+"assets/orcvillage/npc/npc-atlas.png",import.meta.env.BASE_URL+"assets/orcvillage/npc/npc-atlas.json");this.load.atlas('fish',import.meta.env.BASE_URL+'assets/orcvillage/fish/fish-atlas.png',import.meta.env.BASE_URL+'assets/orcvillage/fish/fish-atlas.json');}
 create(){this.ambience=new AmbientAudio(this.sound,region=>beyondAmbience(this,region),region=>frontierEnvironmentalSounds(this,region),track=>beyondScore(this,track));const startAmbience=()=>this.ambience?.start();window.addEventListener('pointerdown',startAmbience);window.addEventListener('touchend',startAmbience,{capture:true,passive:true});window.addEventListener('keydown',startAmbience);const uiClick=(event:MouseEvent)=>{if(event.target instanceof Element&&event.target.closest('#orc-header button:not(:disabled),#orc-header summary,.orc-management button:not(:disabled),.orc-readable-hud button:not(:disabled),.orc-desktop-hud button:not(:disabled)'))playBeyondEffect(this,'ui-click');};document.addEventListener('click',uiClick,true);this.events.once('shutdown',()=>{window.removeEventListener('pointerdown',startAmbience);window.removeEventListener('touchend',startAmbience,true);window.removeEventListener('keydown',startAmbience);document.removeEventListener('click',uiClick,true);this.ambience?.destroy();});createArt(this);setVillagePackFiltering(this);createBeyondAnimations(this);createAdvancedCombatAnimations(this);createFrontierEffects(this);createSurvivorAnimations(this);createFarmArt(this);createBobberArt(this);this.responsive=new ResponsiveUIManager(this);this.events.on("orc-dialog-opening",this.cancelWorldAction,this);this.events.once("shutdown",()=>this.events.off("orc-dialog-opening",this.cancelWorldAction,this));this.villageTerrain=paintVillageTerrain(this);this.villageLife=new VillageLife(this);this.events.once('shutdown',()=>this.villageLife.destroy());this.camp=new Camp(this);this.trees=[[45,125],[310,130],[55,225],[305,235],[45,335],[310,340],[100,420],[250,430],[70,270],[290,285]].map(([x,y])=>new Tree(this,homeResourcePosition(x,y).x,homeResourcePosition(x,y).y));const save=SaveSystem.load();this.player=new Player(this,save?.x??180,save?.y??230);this.playerBar=new HealthBar(this);this.cameras.main.startFollow(this.player,true,1,.12);if(save){this.camp.storage=save.storage;this.player.axeLevel=save.axeLevel;this.player.inventory=save.inventory;this.player.pickaxeLevel=save.pickaxeLevel;this.camp.built=save.built;this.camp.workers=save.workers;}this.trees.push(...[[35,180],[325,185],[70,390]].map(([x,y])=>new Tree(this,homeResourcePosition(x,y).x,homeResourcePosition(x,y).y,'stone')),...[[325,405],[35,465]].map(([x,y])=>new Tree(this,homeResourcePosition(x,y).x,homeResourcePosition(x,y).y,'iron')),...[[120,110],[235,110],[180,455]].map(([x,y])=>new Tree(this,homeResourcePosition(x,y).x,homeResourcePosition(x,y).y,'food')));this.story=new StorySystem(save?.story??freshStory());if(save&&!save.story){this.story.data.fire=save.built.length>0;this.story.data.huts=save.built.includes('hut')?1:0;this.story.data.hall=save.built.includes('hall')?1:0;this.story.data.urga=save.built.includes('farm')||save.workers.food>0;const pop=this.story.population(save.workers);if(pop>this.story.capacity)this.story.data.huts+=Math.ceil((pop-this.story.capacity)/4);}this.production=this.story.data.elapsed;this.fire=this.add.sprite(360,410,'fire').setOrigin(.5,1).setDepth(410);this.titleText=this.responsive.register(this.add.text(0,0,'BLACKROOT VILLAGE',{fontSize:'16px',color:'#e8d5a5',fontStyle:'bold'}).setOrigin(.5,0).setDepth(901),{x:.5,y:.0125});this.quest=this.responsive.register(this.add.text(0,0,'',{fontSize:'10px',backgroundColor:'#283322',color:'#ffe2a1'}).setOrigin(.5).setDepth(901).setVisible(false),{x:.5,y:.119});this.hud=this.responsive.register(this.add.text(0,0,'',{fontFamily:'Arial, sans-serif',fontSize:'11px',align:'center',color:'#fff0c9'}).setOrigin(.5).setDepth(901),{x:.5,y:.067});this.joystick=new Joystick(this,this.responsive);this.action=this.responsive.register(this.add.text(0,0,'—',{fontFamily:'Arial, sans-serif',fontSize:'16px',color:'#fff0c9',backgroundColor:'#665032',padding:{x:15,y:24},align:'center',fixedWidth:116}).setOrigin(.5).setDepth(1000).setInteractive().on('pointerdown',()=>{this.startHeldAction();}),{x:.79,y:.89});this.input.on('pointerup',()=>this.held=false);this.input.on('gameout',()=>this.held=false);this.game.events.on('blur',()=>{this.cancelFishing();this.held=false;this.input.keyboard?.resetKeys();});this.upgrade=this.responsive.register(this.add.text(0,0,'CAMP MENU',{fontFamily:'Arial, sans-serif',fontSize:'13px',color:'#fff0c9',backgroundColor:'#665032',padding:{x:10,y:12}}).setOrigin(.5).setDepth(1000).setInteractive().on('pointerdown',()=>this.openMenu()),{x:.5,y:.94});this.hint=this.responsive.register(this.add.text(0,0,'',{fontFamily:'Arial, sans-serif',fontSize:'11px',color:'#d9dfc8'}).setOrigin(.5).setDepth(1000).setVisible(false),{x:.5,y:.85});this.keys=this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT',false) as Record<string,Phaser.Input.Keyboard.Key>;this.game.canvas.tabIndex=-1;const dismissWindow=()=>this.responsive.advanceDialog();window.addEventListener('orc-dismiss-window',dismissWindow);this.events.once('shutdown',()=>window.removeEventListener('orc-dismiss-window',dismissWindow));this.gameKeyboard=installGameInput({gameplayFocus:()=>this.game.canvas.focus({preventScroll:true}),blocked:()=>!!this.deathOverlay,menu:()=>!!this.menu,menuSurface:()=>this.responsive.activeDialog(),block:held=>this.setCombatBlock(held),resetMovement:()=>this.input.keyboard?.resetKeys(),act:()=>{this.startHeldAction();},release:completed=>this.releaseHeldAction(completed),close:()=>this.responsive.advanceDialog(),open:()=>isMobileLayout()?this.openMenu():this.openDesktopVillage(this.page),eat:()=>this.eat(),desktopShortcuts:desktopPreferences.shortcuts,navigate:shortcut=>this.openDesktopShortcut(shortcut)});this.events.once('shutdown',this.gameKeyboard.dispose);this.combatHud=new CombatHud(this.game.canvas,command=>this.combatCommand(command),held=>this.setCombatBlock(held));this.events.once('shutdown',()=>this.combatHud.destroy());this.responsive.isolateWorld();this.joystick.setVisible(this.responsive.touchControls());this.action.setVisible(false);this.action.disableInteractive();this.upgrade.disableInteractive();this.upgrade.setVisible(false);this.titleText.setVisible(false);this.hud.setVisible(false);this.responsive.installHud(()=>this.eat(),()=>this.drink(),()=>{this.startHeldAction();},completed=>this.releaseHeldAction(completed),()=>this.openMenu(),()=>this.openInventory(false,1),()=>this.openCampaign(),()=>{this.page=5;this.openMenu();},()=>{this.page=1;this.openMenu();},()=>this.openCharacter(),{
  inventory:()=>this.openDesktopShortcut('inventory'),
  character:()=>this.openDesktopShortcut('character'),
  skills:()=>this.openDesktopShortcut('skills'),
  crafting:()=>this.openDesktopVillage(4),
  construction:()=>this.openDesktopVillage(1),
  village:()=>this.openDesktopVillage(3),
  quests:()=>this.openDesktopShortcut('quests'),
  chronicle:()=>this.openDesktopVillage(7),
  eat:()=>this.eat(),drink:()=>this.drink(),rest:()=>this.campfireMenu()
 });const help=document.createElement('button');help.textContent='Help';help.onclick=()=>this.help();document.getElementById('orc-story')?.before(help);this.events.once('shutdown',()=>help.remove());this.time.addEvent({delay:2000,loop:true,callback:()=>this.save()});const persist=()=>this.save();window.addEventListener('pagehide',persist);this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>window.removeEventListener('pagehide',persist));this.homeTrees=this.trees.slice();this.wild=save?.wild??freshWild();this.wild.factions=restoreFactionWorld(this.wild.factions,!!(this.wild.relic||this.wild.goblinKingDefeated));if(save){const migrated=migrateVillageGeometry(this.wild,this.player.x,this.player.y);this.wild=migrated.wild;this.player.setPosition(migrated.x,migrated.y);}else{this.wild.villageLayoutVersion=1;this.player.setPosition(360,450);}this.wild.narrative=restoreNarrative(this.wild.narrative);this.installDevelopmentReaction();this.wild.narrativeEvents=restoreReactionState(this.wild.narrativeEvents);this.wild.sideQuests=restoreSideQuests(this.wild.sideQuests);this.wild.narrativeDiscoveries=Array.isArray(this.wild.narrativeDiscoveries)?[...new Set(this.wild.narrativeDiscoveries.filter((id):id is string=>typeof id==='string'&&/^(?:discoveries\.\d{3}|(?:ironwood\.(?:discovery|secret)|bog\.discovery)\.\d{2})$/.test(id)))]:[];this.wild.narrativeLore=Array.isArray(this.wild.narrativeLore)?[...new Set(this.wild.narrativeLore.filter((id):id is string=>typeof id==='string'&&/^lore\.\d{3}$/.test(id)))]:[];this.wild.narrativeDecisions=Array.isArray(this.wild.narrativeDecisions)?this.wild.narrativeDecisions.filter((x):x is string=>typeof x==='string'&&x.length<=200).slice(-200):[];this.wild.progression=restoreProgression(this.wild.progression);this.restoreResidents();this.wild.stamina??=100;this.wild.clock??=420;this.events.once("shutdown",()=>{this.deathOverlay?.remove();window.clearInterval(this.deathTimer);});this.wild.huts??=Array(this.story.data.huts).fill(1);this.refreshBuildings();for(const [oldKey,newKey] of [['4:285:505','4:250:490'],['4:435:505','4:470:505']]){if(this.wild.respawns[oldKey]!==undefined){this.wild.respawns[newKey]=Math.max(this.wild.respawns[newKey]??0,this.wild.respawns[oldKey]);delete this.wild.respawns[oldKey];}}this.homeTrees.forEach(t=>t.restoreUntil(this.wild.respawns[`4:${t.x}:${t.y}`]??0));const start=this.wild.region;this.narrativeInitialRegion=start;this.wild.region=4;if(start!==4)this.enterRegion(start);else {this.responsive.setWorldBounds(VILLAGE.width,VILLAGE.height);this.placeNarrativeDiscoveries();const pos=safeVillagePosition(this.player.x,this.player.y,(x,y)=>this.villageCollision(x,y));this.player.setPosition(pos.x,pos.y);this.cameras.main.centerOn(pos.x,pos.y);}installIntro(paused=>{if(paused){this.held=false;this.joystick.setVisible(false);this.input.keyboard?.resetKeys();this.joystick.vector.set(0,0);this.scene.pause();}else{this.input.keyboard?.resetKeys();this.scene.resume();}},()=>{if(!SaveSystem.reset())return false;this.resetting=true;return true;},()=>{this.story.data.introSeen=true;this.save();},()=>{if(!this.menu&&!this.deathOverlay)this.openCampaign();});}
 private atVillageFeature(point:{x:number;y:number},range:number){return Math.hypot(this.player.x-point.x,this.player.y-point.y)<range;}
 private nearCamp(){return !this.nearTree()&&this.wild.region===4&&Phaser.Math.Distance.Between(this.player.x,this.player.y,this.camp.stockSprite.x,this.camp.stockSprite.y)<53;}
 private resourceDistance(t:Tree){const y=t.kind==='food'?t.y-t.sprite.displayHeight*.4:t.y;return Phaser.Math.Distance.Between(t.x,y,this.player.x,this.player.y);}
 private nearTree(){return this.trees.filter(t=>t.active&&this.unlocked(t)&&this.resourceDistance(t)<43).sort((a,b)=>this.resourceDistance(a)-this.resourceDistance(b))[0];}
 private tool(t:Tree){return t.kind==='wood'?this.player.axeLevel:t.kind==='food'?1:this.player.pickaxeLevel;}
 private unlocked(t:Tree){const node=this.frontierSources.get(t);if(node){const skill=node.kind==='wood'?'Woodcutting':node.kind==='food'?'Cooking':'Mining';return this.tool(t)>0&&Math.max(level(this.prog.xp[skill]??0),node.kind==='food'?level(this.prog.xp.Foraging??0):1)>=node.level;}return (t.kind!=='food'||this.story.data.urga)&&this.tool(t)>0&&(t.kind!=='iron'||this.player.pickaxeLevel>=11);}
 private villageNpcs: {id:number;sprite:Phaser.GameObjects.Sprite}[]=[];private npcSprite?:Phaser.GameObjects.Sprite;private npcId=0;private npcRegion=-1;private npcCheck=0;
 private get npcState(){return this.wild.npcState??=freshNpcs();}
 private updateNpc(now:number){if(this.wild.region===RIVERHAVEN)return;if(now<this.npcCheck&&this.npcRegion===this.wild.region)return;this.npcCheck=now+1000;const r=this.wild.region;const n=currentNpc(this.npcState,r,now);if(n?.id===this.npcId&&r===this.npcRegion)return;this.npcSprite?.destroy();this.npcSprite=undefined;this.npcId=n?.id??0;this.npcRegion=r;if(!n)return;const x=r===4?villageCommons.visitor.x:145,y=r===4?villageCommons.visitor.y:235;this.npcSprite=this.add.sprite(x,y,'npc',n.frame).setOrigin(.5,1).setDisplaySize(28,28).setDepth(y);if(r===4)this.npcSprite.setInteractive().on('pointerdown',()=>this.talkNpc());this.save();}
 private nearNpc(){if(this.wild.region===RIVERHAVEN){const n=this.villageNpcs.filter(n=>Phaser.Math.Distance.Between(this.player.x,this.player.y,n.sprite.x,n.sprite.y)<30).sort((a,b)=>Phaser.Math.Distance.Between(this.player.x,this.player.y,a.sprite.x,a.sprite.y)-Phaser.Math.Distance.Between(this.player.x,this.player.y,b.sprite.x,b.sprite.y))[0];if(n)this.npcId=n.id;return !!n;}return this.npcSprite&&this.npcRegion===this.wild.region&&Phaser.Math.Distance.Between(this.player.x,this.player.y,this.npcSprite.x,this.npcSprite.y)<35;}
 private talkNpc(id?:number){if(!(id!==undefined?this.villageNpcs.some(v=>v.id===id&&Math.hypot(v.sprite.x-this.player.x,v.sprite.y-this.player.y)<42):this.nearNpc())||this.menu||this.inCombat()||this.deathOverlay||this.cast)return;const n=npcs.find(n=>n.id===(id??this.npcId));if(!n)return;const first=meetNpc(this.npcState,n.id,this.wild.region,Date.now());if(first)this.emitReaction(('milestone.meet-'+n.id) as `milestone.${string}`);this.save();const dialogue=chooseDialogue(dialogues.filter(d=>validateDialogue([d]).length===0),String(n.id),this.dialogueContext(n.id));if(dialogue&&validateDialogue([dialogue]).length===0){const session=startDialogue(dialogue,this.dialogueContext(n.id));if(session){this.showDialogue(n,session);return;}}this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const ui=this.responsive.openDialog(first?'A New Face Discovered!':n.name,()=>this.closeMenu(),'conversation');this.menu=ui.token;ui.npcArt(n.id);ui.note(n.name+' • '+n.rarity+' • Age '+n.age);ui.note(n.bio);ui.note(n.quote);ui.progress('Relationship',this.npcState.met[n.id].relationship,100);ui.progress('Faces discovered',Object.keys(this.npcState.met).length,100);if(n.id===1){const q=this.wild.sideQuests?.['quests.004'];if(!q)ui.row('Bread Across the River','Inspect the Riverbend road.','Accept',()=>{const next=restoreSideQuests(this.wild.sideQuests);if(!acceptSideQuest(next,sideQuestRegistry[0]))return;const snapshot=this.captureSave();snapshot.wild={...snapshot.wild,sideQuests:next};if(!this.commitNarrative(snapshot,'quest:quests.004:accept',[])){this.say('Saving unavailable. Please try again.');return;}this.wild.sideQuests=next;this.closeMenu();});else if(q.status==='complete')ui.row('Bread Across the River',"I'll send bread, not promises. Reward: 2 food.",'Claim',()=>{const next=restoreSideQuests(this.wild.sideQuests);if(next['quests.004']?.status!=='complete')return;next['quests.004'].status='claimed';const snapshot=this.captureSave();snapshot.wild={...snapshot.wild,sideQuests:next,narrativeLore:[...new Set([...(this.wild.narrativeLore??[]),'lore.001'])]};if(!this.commitNarrative(snapshot,'quest:quests.004:reward',[{kind:'resource',resource:'food',amount:2}])){this.say('Saving unavailable. Please try again.');return;}this.wild.sideQuests=next;this.wild.narrativeLore=snapshot.wild.narrativeLore;this.closeMenu();});else ui.note(q.status==='claimed'?'Bread Across the River: completed':'Bread Across the River: visit Riverbend.');}if(n.id===3){const q=this.wild.sideQuests?.['quests.006'];if(!q)ui.row('Iron and Introductions','Garrick needs spare wood.','Accept',()=>{const next=restoreSideQuests(this.wild.sideQuests);if(!acceptSideQuest(next,sideQuestRegistry[1]))return;const snapshot=this.captureSave();snapshot.wild={...snapshot.wild,sideQuests:next};if(!this.commitNarrative(snapshot,'quest:quests.006:accept',[])){this.say('Saving unavailable. Please try again.');return;}this.wild.sideQuests=next;this.closeMenu();});else if(q.status==='active')ui.row('Iron and Introductions','Deliver 5 carried wood. Reward: 3 gold.','Deliver',()=>{const next=restoreSideQuests(this.wild.sideQuests);if(next['quests.006']?.status!=='active'||this.player.inventory.wood<5)return;recordSideQuestEvent(next,sideQuestRegistry,'delivery.wood',5);next['quests.006'].status='claimed';const snapshot=this.captureSave();snapshot.wild={...snapshot.wild,sideQuests:next};if(!this.commitNarrative(snapshot,'quest:quests.006:reward',[{kind:'resource',resource:'wood',amount:-5},{kind:'currency',amount:3}])){this.say('Saving unavailable. Please try again.');return;}this.wild.sideQuests=next;this.closeMenu();},this.player.inventory.wood>=5);else ui.note('Iron and Introductions: completed');}if(n.id===3&&this.wild.relic){const q=this.wild.sideQuests?.['quests.009'];if(!q)ui.row("The Maker's Mark",'Garrick wants to inspect the recovered relic.','Discuss',()=>{const next=restoreSideQuests(this.wild.sideQuests);if(!acceptSideQuest(next,sideQuestRegistry[2]))return;const snapshot=this.captureSave();snapshot.wild={...snapshot.wild,sideQuests:next};if(!this.commitNarrative(snapshot,'quest:quests.009:accept',[])){this.say('Saving unavailable. Please try again.');return;}this.wild.sideQuests=next;this.closeMenu();});else if(q.status==='active')ui.row("The Maker's Mark",'Show the relic without surrendering it.','Show relic',()=>{if(!this.wild.relic)return;const next=restoreSideQuests(this.wild.sideQuests);if(next['quests.009']?.status!=='active')return;recordSideQuestEvent(next,sideQuestRegistry,'inspect.relic');next['quests.009'].status='claimed';const snapshot=this.captureSave();snapshot.wild={...snapshot.wild,sideQuests:next};if(!this.commitNarrative(snapshot,'quest:quests.009:complete',[])){this.say('Saving unavailable. Please try again.');return;}this.wild.sideQuests=next;this.emitReaction('milestone.relic-inspection');this.save();this.closeMenu();this.panel("The Maker's Mark",'Keep it safe. We have more to learn.',[]);});else ui.note("The Maker's Mark: completed");}if(n.id===3&&this.story.data.hall>0){const q=this.wild.sideQuests?.['quests.010'];if(!q)ui.row('Forged in Friendship','Discuss future supplies after restoring the hall.','Accept',()=>{const next=restoreSideQuests(this.wild.sideQuests),def=sideQuestRegistry.find(d=>d.id==='quests.010');if(!def||!acceptSideQuest(next,def))return;const snapshot=this.captureSave();snapshot.wild={...snapshot.wild,sideQuests:next};if(!this.commitNarrative(snapshot,'quest:quests.010:accept',[])){this.say('Saving unavailable. Please try again.');return;}this.wild.sideQuests=next;this.closeMenu();});else if(q.status==='active')ui.row('Forged in Friendship','Discuss future supplies with Garrick.','Discuss',()=>{if(this.story.data.hall<1)return;const next=restoreSideQuests(this.wild.sideQuests);if(next['quests.010']?.status!=='active')return;recordSideQuestEvent(next,sideQuestRegistry,'discuss.supplies');next['quests.010'].status='claimed';const snapshot=this.captureSave();snapshot.wild={...snapshot.wild,sideQuests:next};if(!this.commitNarrative(snapshot,'quest:quests.010:complete',[])){this.say('Saving unavailable. Please try again.');return;}this.wild.sideQuests=next;this.closeMenu();this.panel('Forged in Friendship','The hall stands again. Garrick and Gruk discuss the supplies Blackroot will need.',[]);});else ui.note('Forged in Friendship: completed');}if(n.id===68&&this.wild.sideQuests?.['quests.045']?.status==='active')ui.row('Flowers for the Fallen','Discuss a memorial with Grognar.','Discuss',()=>{const next=restoreSideQuests(this.wild.sideQuests);if(next['quests.045']?.status!=='active')return;recordSideQuestEvent(next,sideQuestRegistry,'discuss.memorial.grognar');const snapshot=this.captureSave();snapshot.wild={...snapshot.wild,sideQuests:next};if(!this.commitNarrative(snapshot,'quest:quests.045:discussion',[])){this.say('Saving unavailable. Please try again.');return;}this.wild.sideQuests=next;this.closeMenu();this.panel('Flowers for the Fallen','Plant something living for those you miss.',[]);});if(n.id===18){const id='quests.013',q=this.wild.sideQuests?.[id],count=()=>fish.filter(f=>f.rarity==='Common'&&(this.wild.fishBag?.[f.id]??0)>0).length;if(!q)ui.row('Scales of Silver','She wants to compare common river species.','Accept',()=>{const next=restoreSideQuests(this.wild.sideQuests),def=sideQuestRegistry.find(x=>x.id===id);if(!def||!acceptSideQuest(next,def))return;const snapshot=this.captureSave();snapshot.wild={...snapshot.wild,sideQuests:next};if(!this.commitNarrative(snapshot,'quest:'+id+':accept',[])){this.say('Saving unavailable. Please try again.');return;}this.wild.sideQuests=next;this.closeMenu();});else if(q.status==='active')ui.row('Scales of Silver','Bring two distinct ordinary catches.','Show fish',()=>{if(count()<2)return;const next=restoreSideQuests(this.wild.sideQuests);if(next[id]?.status!=='active')return;recordSideQuestEvent(next,sideQuestRegistry,'show.common.fish');next[id].status='claimed';const snapshot=this.captureSave();snapshot.wild={...snapshot.wild,sideQuests:next};if(!this.commitNarrative(snapshot,'quest:'+id+':complete',[])){this.say('Saving unavailable. Please try again.');return;}this.wild.sideQuests=next;this.closeMenu();this.panel('Scales of Silver','Different fish, different habits.',[]);},count()>=2);else ui.note('Scales of Silver: completed');}for(const item of [{id:'quests.020',npc:68,title:'Where We Belong',brief:'He is considering a visit.',objective:'Invite him without requiring relocation.',event:'invite.grognar',action:'Invite',ending:'A welcome is better than an obligation.'},{id:'quests.025',npc:8,title:'Friends in Low Places',brief:'She wants a reliable contact in Blackroot.',objective:'Agree to exchange verified news.',event:'agree.news',action:'Agree',ending:"I'll remember who keeps his word."}]){if(n.id!==item.npc)continue;const q=this.wild.sideQuests?.[item.id];if(!q)ui.row(item.title,item.brief,'Accept',()=>{const next=restoreSideQuests(this.wild.sideQuests),def=sideQuestRegistry.find(x=>x.id===item.id);if(!def||!acceptSideQuest(next,def))return;const snapshot=this.captureSave();snapshot.wild={...snapshot.wild,sideQuests:next};if(!this.commitNarrative(snapshot,'quest:'+item.id+':accept',[])){this.say('Saving unavailable. Please try again.');return;}this.wild.sideQuests=next;this.closeMenu();});else if(q.status==='active')ui.row(item.title,item.objective,item.action,()=>{const next=restoreSideQuests(this.wild.sideQuests);if(next[item.id]?.status!=='active')return;recordSideQuestEvent(next,sideQuestRegistry,item.event);if(next[item.id]?.status!=='complete')return;next[item.id].status='claimed';const snapshot=this.captureSave();snapshot.wild={...snapshot.wild,sideQuests:next};if(!this.commitNarrative(snapshot,'quest:'+item.id+':complete',[])){this.say('Saving unavailable. Please try again.');return;}this.wild.sideQuests=next;this.closeMenu();this.panel(item.title,item.ending,[]);});else ui.note(item.title+': completed');}if(riverhavenTopics.some(t=>t.definition.npc===String(n.id)&&startDialogue(t.definition,this.dialogueContext(n.id))))ui.row('Conversations','Talk about Riverhaven and Blackroot','Topics',()=>{this.closeMenu();this.riverhavenConversationTopics(n);});ui.row('Faces of the Realm','Character journal','Open',()=>{this.closeMenu();this.npcJournal();});ui.row('','','Close',()=>this.closeMenu());}
 private talkUrga(){if(this.wild.region!==4||this.menu||this.inCombat()||this.deathOverlay||this.cast)return;if(!this.story.data.urga){this.openUrgaRecruitment();return;}const dialogue=chooseDialogue(dialogues.filter(d=>validateDialogue([d]).length===0),'urga',this.dialogueContext(0));const session=dialogue&&validateDialogue([dialogue]).length===0?startDialogue(dialogue,this.dialogueContext(0)):null;if(session){this.showDialogue({id:0,name:'Urga',age:'',bio:'',quote:'',category:0,frame:'',rarity:'Common'},session);return;}const ui=this.responsive.openDialog('Urga',()=>this.closeMenu(),'conversation');this.menu=ui.token;ui.note('There is work to do, but it is good to have company.');const memorial=this.wild.sideQuests?.['quests.045'];if(!memorial)ui.row('Flowers for the Fallen','She wants a place for remembrance.','Accept',()=>{const next=restoreSideQuests(this.wild.sideQuests),def=sideQuestRegistry.find(x=>x.id==='quests.045');if(!def||!acceptSideQuest(next,def))return;const snapshot=this.captureSave();snapshot.wild={...snapshot.wild,sideQuests:next};if(!this.commitNarrative(snapshot,'quest:quests.045:accept',[])){this.say('Saving unavailable. Please try again.');return;}this.wild.sideQuests=next;this.closeMenu();});else if(memorial.status==='complete')ui.row('Flowers for the Fallen','Tell Urga about Grognar?s suggestion.','Report',()=>{const next=restoreSideQuests(this.wild.sideQuests);if(next['quests.045']?.status!=='complete')return;next['quests.045'].status='claimed';const snapshot=this.captureSave();snapshot.wild={...snapshot.wild,sideQuests:next};if(!this.commitNarrative(snapshot,'quest:quests.045:complete',[])){this.say('Saving unavailable. Please try again.');return;}this.wild.sideQuests=next;this.closeMenu();this.panel('Flowers for the Fallen','Something living. I like that.',[]);});const q=this.wild.sideQuests?.['quests.047'];if(!q)ui.row('A Proper Orcish Feast','Returning residents deserve a meal.','Accept',()=>{const next=restoreSideQuests(this.wild.sideQuests);if(!acceptSideQuest(next,sideQuestRegistry[3]))return;const snapshot=this.captureSave();snapshot.wild={...snapshot.wild,sideQuests:next};if(!this.commitNarrative(snapshot,'quest:quests.047:accept',[])){this.say('Saving unavailable. Please try again.');return;}this.wild.sideQuests=next;this.closeMenu();});else if(q.status==='active')ui.row('A Proper Orcish Feast','Share 5 carried food with the village.','Share food',()=>{const next=restoreSideQuests(this.wild.sideQuests);if(next['quests.047']?.status!=='active'||this.player.inventory.food<5)return;recordSideQuestEvent(next,sideQuestRegistry,'delivery.food',5);next['quests.047'].status='claimed';const snapshot=this.captureSave();snapshot.wild={...snapshot.wild,sideQuests:next};snapshot.storage={...snapshot.storage,food:snapshot.storage.food+5};if(!Number.isSafeInteger(snapshot.storage.food)||!this.commitNarrative(snapshot,'quest:quests.047:complete',[{kind:'resource',resource:'food',amount:-5}])){this.say('Saving unavailable. Please try again.');return;}this.camp.storage=snapshot.storage;this.wild.sideQuests=next;this.closeMenu();},this.player.inventory.food>=5);else ui.note('A Proper Orcish Feast: completed');}
 private riverhavenConversationTopics(n:Npc){if(this.menu||this.inCombat()||this.deathOverlay||this.cast||this.wild.region!==RIVERHAVEN||!this.villageNpcs.some(v=>v.id===n.id&&Math.hypot(v.sprite.x-this.player.x,v.sprite.y-this.player.y)<42))return;const ui=this.responsive.openDialog(n.name+' ? Conversations',()=>this.closeMenu());this.menu=ui.token;for(const topic of riverhavenTopics){if(topic.definition.npc!==String(n.id)||!startDialogue(topic.definition,this.dialogueContext(n.id)))continue;ui.row(topic.topic,'','Talk',()=>{if(this.menu!==ui.token||this.inCombat()||this.deathOverlay||this.cast||this.wild.region!==RIVERHAVEN||!this.villageNpcs.some(v=>v.id===n.id&&Math.hypot(v.sprite.x-this.player.x,v.sprite.y-this.player.y)<42))return;const session=startDialogue(topic.definition,this.dialogueContext(n.id));if(!session)return;this.closeMenu();this.showDialogue(n,session);});}ui.row('Close','','Close',()=>this.closeMenu());}
 private discoveryDistance(item:{x:number;y:number;region:number}){const x=item.x+(item.region===4?VILLAGE.offsetX:0),y=item.y+(item.region===4?VILLAGE.offsetY:0);return Math.hypot(x-this.player.x,y-this.player.y);}
 private nearNarrativeDiscovery(){return narrativeDiscoveries.filter(d=>d.region===this.wild.region&&!this.wild.narrativeDiscoveries?.includes(d.id)&&this.discoveryDistance(d)<32).sort((a,b)=>this.discoveryDistance(a)-this.discoveryDistance(b))[0];}
 private placeNarrativeDiscoveries(){for(const item of narrativeDiscoveries){if(item.region!==this.wild.region||this.wild.narrativeDiscoveries?.includes(item.id))continue;const x=item.x+(item.region===4?VILLAGE.offsetX:0),y=item.y+(item.region===4?VILLAGE.offsetY:0);const marker=this.add.text(x,y,'?',{fontSize:'16px',color:'#e7c67e',stroke:'#352b1e',strokeThickness:3}).setOrigin(.5).setDepth(y).setInteractive();marker.on('pointerdown',(_p:unknown,_x:unknown,_y:unknown,e:Phaser.Types.Input.EventData)=>{e.stopPropagation();if(this.nearNarrativeDiscovery()?.id===item.id)this.inspectNarrativeDiscovery();});this.wildObjects.push(marker);}}
 private inspectNarrativeDiscovery(){if(this.menu||this.inCombat()||this.cast||this.deathOverlay)return;const item=this.nearNarrativeDiscovery();if(!item)return;const old=this.wild.narrativeDiscoveries??[],next=[...old,item.id];if(item.id==='ironwood.secret.04'&&(this.wild.clock??420)>=300&&(this.wild.clock??420)<1380){this.say('Return after dark.');return;}if(item.id.startsWith('ironwood.secret.')){const snapshot=this.captureSave();snapshot.wild={...snapshot.wild,narrativeDiscoveries:next};const effects=item.id==='ironwood.secret.01'?[{kind:'resource' as const,resource:'food' as const,amount:2}]:item.id==='ironwood.secret.05'?[{kind:'resource' as const,resource:'wood' as const,amount:3}]:item.id==='ironwood.secret.04'?[{kind:'resource' as const,resource:'food' as const,amount:2}]:[];if(!this.commitNarrative(snapshot,'discovery:'+item.id,effects)){this.say('Saving unavailable. Please try again.');return;}this.wild.narrativeDiscoveries=next;}else{this.wild.narrativeDiscoveries=next;if(!this.save()){this.wild.narrativeDiscoveries=old;this.say('Saving unavailable. Please try again.');return;}}this.wildObjects.filter(o=>o instanceof Phaser.GameObjects.Text&&o.x===item.x&&o.y===item.y&&o.text==='?').forEach(o=>o.destroy());this.panel(item.title,item.text,[]);}
 private dialogueContext(id:number):DialogueContext{return {state:this.wild.narrative!,relationship:this.npcState.met[id]?.relationship??0,story:{fire:this.story.data.fire,urga:this.story.data.urga,hall:this.story.data.hall,huts:this.story.data.huts},quest:this.wild.quest??0,world:{scout:Number(!!this.wild.scout),relic:Number(!!this.wild.relic),rabbitVictory:this.wild.bossKills??0,riverhaven:Number(this.wild.discovered.includes(RIVERHAVEN)),garden:this.wild.farmPlots?.length??0,population:this.villagePopulation(),goblins:this.wild.goblins??0,campaignComplete:Number((this.wild.quest??0)>=10&&new Set(this.wild.campaignDone??[]).size>=11)},resources:this.player.inventory};}
 private showDialogue(n:Npc,session:DialogueSession){const node=session.definition.nodes.find(x=>x.id===session.node);if(!node||session.closed)return;this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const revision=session.revision;const ui=this.responsive.openDialog(node.speaker==='gruk'?'Gruk':n.name,()=>{closeDialogue(session);this.closeMenu();},'conversation');this.menu=ui.token;if(node.speaker==='npc'&&n.id>0)ui.npcArt(n.id);else if(node.speaker==='gruk'&&!isMobileLayout())ui.speakerArt();ui.note(node.text);for(const r of available(node,this.dialogueContext(n.id))){ui.row('', '',!r.next&&r.text==='Continue'?'Finish':r.text,()=>{if(this.inCombat()||this.deathOverlay||this.cast||this.menu!==ui.token||(n.id===0?(this.wild.region!==4||!this.story.data.urga):!(this.wild.region===RIVERHAVEN?this.villageNpcs.some(v=>v.id===n.id&&Math.hypot(v.sprite.x-this.player.x,v.sprite.y-this.player.y)<42):this.npcId===n.id&&this.nearNpc())))return;const previous=JSON.stringify(this.wild.narrative);const previousNode=session.node;const previousRevision=session.revision;const previousClosed=session.closed;const result=advanceDialogue(session,revision,r.id,this.dialogueContext(n.id));if(!result)return;let saved:boolean;if(!result.next&&session.definition.once){const changed=this.wild.narrative;this.wild.narrative=restoreNarrative(JSON.parse(previous));const snapshot=this.captureSave();snapshot.wild={...snapshot.wild,narrative:changed,narrativeDecisions:[...(this.wild.narrativeDecisions??[]),session.definition.id+':'+r.id].slice(-200)};saved=this.commitNarrative(snapshot,'dialogue:'+session.definition.id,r.transactionEffects??[]);if(saved)this.wild.narrativeDecisions=snapshot.wild.narrativeDecisions;}else saved=this.save();if(!saved){this.wild.narrative=restoreNarrative(JSON.parse(previous));session.node=previousNode;session.revision=previousRevision;session.closed=previousClosed;this.say('Saving unavailable. Please try again.');return;}this.closeMenu();if(!result.next)this.emitReaction('narrative-progress');if(result.action==='merchant'){const venue=({1:'Bakery',3:'Forge',18:'Fishmonger',8:'Tavern'} as Record<number,string>)[n.id];if(venue)this.openVenue(venue,true);else this.say('No shop is available here.');return;}if(result.next)this.showDialogue(n,session);});}}
 private get factionWorld(){return this.wild.factions??=restoreFactionWorld(undefined,!!(this.wild.relic||this.wild.goblinKingDefeated));}
 private factionTarget?:{site:Settlement;member:string};
 private factionChallenge?:string;
 private factionSpawnAt=0;
 private factionLookouts=new Map<string,Phaser.GameObjects.Sprite>();
 private factionVisit?:Settlement;
 private factionNarrated=new Set<string>();
 private nearSettlement(distance:number){
  if(this.hutRoom)return;
  let nearest: Settlement|undefined;
  for(const site of factionSettlements){
   const range=Math.hypot(this.player.x-site.x,this.player.y-site.y);
   if(site.region!==this.wild.region||range>=distance||!frontierLineClear(site.region,this.player.x,this.player.y,site.x,site.y))continue;
   distance=range;nearest=site;
  }
  return nearest;
 }
 private factionHostile(site:Settlement){return hostileAt(this.factionWorld,site,Date.now())||this.factionChallenge===site.id;}
 private settlementAction(){
  const distance=this.wild.region===RIVERHAVEN?14:30;
  const immediate=this.nearSettlement(distance);
  if(immediate)return immediate;
  const boundary=this.nearSettlement(60);
  return boundary&&this.factionHostile(boundary)&&!this.nearSettlement(46)?boundary:undefined;
 }
 private commitFaction(state:FactionWorld,inventory=this.player.inventory,gold=this.wild.gold??0,loot=this.wild.wildsLoot,progression=this.prog,materials=this.wild.materials){
  const snapshot=this.captureSave();snapshot.inventory=inventory;
  snapshot.wild={...this.wild,factions:state,gold,wildsLoot:loot,progression,materials};
  if(progression!==this.prog)snapshot.workers=workerTotals(progression.recruits,this.workplaceSettings());
  if(!SaveSystem.save(snapshot)){this.say('Saving unavailable. Please try again.');return false;}
  this.wild.factions=state;this.wild.gold=gold;this.wild.wildsLoot=loot;this.wild.progression=progression;
  this.player.inventory=inventory;this.camp.workers=snapshot.workers;this.wild.materials=materials;
  return true;
 }
 private factionText(event:string,id:FactionId,site?:Settlement,extra:Record<string,string|number>={}){
  return factionNarrative(event,id,site?.id,{...extra,siteName:site?.name??'',commanderName:site?.commander?.name??''})[0]?.text;
 }
 private narrateFaction(event:string,site:Settlement){
  const key=event+':'+site.id,text=this.factionText(event,site.faction,site);
  if(!text||this.factionNarrated.has(key))return;
  this.factionNarrated.add(key);this.say(text);
 }
 private factionNews(events:ReturnType<typeof recordFactionEvent>,title?:string,authored:readonly (string|undefined)[]=[]){
  const world=this.factionWorld;
  const visible=events.filter(event=>world.reputation[event.faction].known);
  const detail=visible.filter(event=>event.amount).map(event=>`${factions[event.faction].name} ${event.amount>0?'+':''}${event.amount} (${factionStanding(world.reputation[event.faction].score).name})`);
  for(const entry of visible){
   const standing=factionStanding(world.reputation[entry.faction].score).name;
   if(entry.before!==undefined&&factionStanding(entry.before).name!==standing){
    const line=this.factionText('faction_standing_changed',entry.faction,undefined,{newStanding:standing});if(line)detail.push(line);
   }
   for(const threshold of [25,40,60,85])if((entry.pressureBefore??100)<threshold&&(entry.pressureAfter??0)>=threshold){
    const line=this.factionText('retaliation_threshold_crossed',entry.faction,undefined,{threshold});if(line)detail.push(line);
   }
  }
  detail.push(...authored.filter((line):line is string=>!!line));
  if(!title&&!detail.length)return;
  if(detail.length)this.emitReaction('milestone.faction-standing');
  if(visible.some(event=>retaliationEligible(world.reputation[event.faction],Date.now()))){
   detail.push('Blackroot is at risk of retaliation.');this.emitReaction('milestone.faction-warning');
  }
  this.say([title,...detail].filter(Boolean).join(' · '),{title:title??'Faction standing changed',detail:detail.join('\n'),icon:'icon-tribe.png'});
 }
 private openFactions(id?:FactionId,site?:Settlement){
  if(this.menu||this.deathOverlay||this.inCombat()||this.cast)return;
  const ui=this.responsive.openDialog(site?.name??(id?factions[id].name:'Factions'),()=>this.closeMenu(),'chronicle');this.menu=ui.token;
  renderFactionJournal(ui,this.factionWorld,Date.now(),this.wild.day??1,region=>frontierRegion(region)?frontierNames[region]:regions[region],(key,selected)=>{
   this.closeMenu();this.openFactions(key,selected);
  },id,site);
 }
 private openSettlement(site: Settlement){
  if(this.menu||this.inCombat()||this.deathOverlay||this.cast||this.nearSettlement(62)!==site)return;
  const world=this.factionWorld,now=Date.now(),state=siteState(world,site);
  const day=this.wild.day??1,content=siteContent(site.id);
  const ui=this.responsive.openDialog(site.name,()=>this.closeMenu(),'conversation');this.menu=ui.token;
  const rep=world.reputation[site.faction].score;
  const supplies=(3+site.tier*3),key='delivery:'+site.id;
  const status=settlementStatus(world,site,now,day);
  ui.note(`${factions[site.faction].name} · ${factionStanding(rep).name} · ${status}`);
  const authorized=this.nearSettlement(46)===site&&!this.factionHostile(site),friendly=authorized&&rep>=10;
  const rationed=(world.deliveryDay?.[site.faction]??0)>=day;
  if(authorized){
   ui.note(`${content.definition.description} ${site.lore}`);
   const line=this.factionText('settlement_services_viewed',site.faction,site);if(line)ui.note(line);
  }
  const active=()=>this.menu===ui.token&&this.nearSettlement(62)===site&&!this.inCombat()&&!this.deathOverlay;
  const refresh=()=>{this.closeMenu();this.openSettlement(site);};
  ui.row(friendly?'Deliver supplies':'Offer tribute',`${supplies} carried ${site.resource} · Once per settlement`,world.receipts[key]?'Delivered':'Deliver',()=>{
   if(!active()||this.player.inventory[site.resource]<supplies||(this.factionWorld.deliveryDay?.[site.faction]??0)>=day)return;
   const next=restoreFactionWorld(this.factionWorld);
   const events=recordFactionEvent(next,site.faction,'delivery',Date.now(),site.id,key);
   if(!events.length)return;
   (next.deliveryDay??={})[site.faction]=day;
   const inventory={...this.player.inventory,[site.resource]:this.player.inventory[site.resource]-supplies};
   if(this.commitFaction(next,inventory,(this.wild.gold??0)+(friendly?2*supplies:0))){this.factionNews(events,'Supplies received');refresh();}
  },!world.receipts[key]&&!rationed&&this.player.inventory[site.resource]>=supplies);
  ui.row('Faction requests','One paid delivery per faction each game day','View requests',()=>{
   if(active()){this.closeMenu();this.openFactionRequests(site);}
  });
  const dialogue=contactDialogue(site.faction,[...(authorized?['greeting','local_lore','farewell']:[]),
   ...(friendly?['trade_offer']:[]),...(!rationed?['request_offer']:[]),
   ...(rep<=-40?['hostile_warning']:rep<=-10?['unfriendly_warning']:[]),
   ...(status==='Recovering'?['settlement_recovering']:status==='Restored'?['settlement_restored']:[])],rep);
  if(dialogue.length)ui.row('Contact','Local accounts and warnings','Speak',()=>{
   if(!active())return;
   this.closeMenu();this.panel('Faction contact',dialogue.map(line=>line.speakerRoleHint+' — '+line.text).join('\n\n'),[['Back',()=>this.openSettlement(site)]]);
  });
  if(friendly&&site.id!=='riverhaven'){
   const resale={wood:1,stone:2,food:3,iron:5}[site.resource]*2;
   const price=Math.max(resale+1,Math.round((site.tier+4)*tradeQuoteFactor(rep,true)));
   const stock=site.tier*3-state.marketSold;
   ui.row('Quartermaster',`${stock} lots left · 2 ${site.resource} for ${price} gold`,'Buy lot',()=>{
    if(!active()||this.factionHostile(site)||this.factionWorld.reputation[site.faction].score<10||(this.wild.gold??0)<price)return;
    const next=restoreFactionWorld(this.factionWorld),state=siteState(next,site);
    if(state.marketSold>=site.tier*3)return;
    state.marketSold++;
    const events=recordFactionEvent(next,site.faction,'trade',Date.now(),site.id,'trade:'+site.faction);
    const inventory={...this.player.inventory,[site.resource]:this.player.inventory[site.resource]+2};
    if(this.commitFaction(next,inventory,(this.wild.gold??0)-price)){
     this.emitReaction('milestone.purchase');playBeyondEffect(this,'coin');this.factionNews(events,'Quartermaster purchase');refresh();
    }
   },stock>0&&(this.wild.gold??0)>=price);
  }
  if(state.victories||rep>=40){
   const available=cacheAvailable(world,site,now);
   const equipment=settlementEquipment[site.id],gear=warGearById.get(equipment);
   ui.row('Settlement cache',available?`Supplies, coin and ${site.cache}${gear?', '+gear.name:''}`:'One claim per location',state.cacheClaimed?'Claimed':'Claim',()=>{
    if(!active()||!cacheAvailable(this.factionWorld,site,Date.now()))return;
    const next=restoreFactionWorld(this.factionWorld);siteState(next,site).cacheClaimed=true;
    const inventory={...this.player.inventory,[site.resource]:this.player.inventory[site.resource]+site.tier*6};
    const cache='faction.cache.'+site.id,loot={...this.wild.wildsLoot,[cache]:1};
    const material=settlementMaterials[site.id];
    if(material){const id=frontierItem(material);loot[id]=(loot[id]??0)+site.tier;}
    const progression=gear&&!this.prog.owned.includes(gear.id)?{...this.prog,owned:[...this.prog.owned,gear.id]}:this.prog;
    if(this.commitFaction(next,inventory,(this.wild.gold??0)+site.tier*8,loot,progression)){this.factionNews([],'Recovered '+site.cache);refresh();}
   },available);
  }
  if(availableSpoils(world,site,day))ui.row('Garrison supplies','Available from this confirmed victory','Recover supplies',()=>{
   if(!active()||!availableSpoils(this.factionWorld,site,day))return;
   const next=restoreFactionWorld(this.factionWorld),record=siteState(next,site);
   record.spoilsVictory=record.victories;record.spoilsDay=day;
   const inventory={...this.player.inventory},materials={...this.wild.materials};
   for(const drop of content.loot.guaranteed)if('resourceHint' in drop&&resources.includes(drop.resourceHint as Resource))inventory[drop.resourceHint as Resource]+=drop.quantityHint;
   for(const drop of content.loot.optional)if(Math.random()<drop.chance)materials.pelt=(materials.pelt??0)+drop.quantityHint;
   if(this.commitFaction(next,inventory,this.wild.gold??0,this.wild.wildsLoot,this.prog,materials)){this.factionNews([],'Garrison supplies recovered');refresh();}
  });
  const specialist=specialistTrade(site.faction);
  if(authorized&&rep>=specialist.minReputation){
   const sold=state.specialistSold,cost=Math.max(12,Math.round(15*tradeQuoteFactor(rep,true))),material=frontierItem(specialistMaterial[site.faction]);
   ui.row(specialist.name,`${3-sold} lots · 3 ${wildLootName(material)} for ${cost} gold`,'Buy materials',()=>{
    if(!active()||this.factionHostile(site)||this.factionWorld.reputation[site.faction].score<specialist.minReputation||
     siteState(this.factionWorld,site).specialistSold>=3||(this.wild.gold??0)<cost)return;
    const next=restoreFactionWorld(this.factionWorld);siteState(next,site).specialistSold++;
    const loot={...this.wild.wildsLoot,[material]:(this.wild.wildsLoot?.[material]??0)+3};
    if(this.commitFaction(next,this.player.inventory,(this.wild.gold??0)-cost,loot)){this.factionNews([],'Specialist supplies purchased');refresh();}
   },sold<3&&(this.wild.gold??0)>=cost,itemArt(material));
  }
  if(site.id==='oath-wood'&&rep>=40&&friendly){
   const receipt='recruit:'+site.id,eligible=this.story.data.urga&&this.villagePopulation()<this.story.capacity;
   ui.row('Ironfang craftworker','Requires Urga, housing and 25 carried food',world.receipts[receipt]?'Recruited':'Recruit',()=>{
    if(!active()||this.factionWorld.receipts[receipt]||!this.story.data.urga||this.villagePopulation()>=this.story.capacity||this.player.inventory.food<25)return;
    const next=restoreFactionWorld(this.factionWorld);next.receipts[receipt]=true;
    const recruit={...localResident(this.prog.recruits,'wood','local',this.wild.day),name:'Hedra Ironweft',trait:'Ironfang craftworker'};
    const progression={...this.prog,recruits:[...this.prog.recruits,recruit],xp:{...this.prog.xp},tribe:restoreTribe(this.prog.tribe)};
    const before=addSkillXP(progression,'Stewardship',140);
    if(this.commitFaction(next,{...this.player.inventory,food:this.player.inventory.food-25},this.wild.gold??0,this.wild.wildsLoot,progression)){
     this.skillAdvance('Stewardship',before);this.emitReaction('recruit');this.factionNews([],'Hedra Ironweft joined Blackroot');refresh();
    }
   },!world.receipts[receipt]&&eligible&&this.player.inventory.food>=25);
  }
  if(site.id!=='riverhaven'&&!this.factionHostile(site)&&settlementInhabitants(site).some(member=>memberHealth(world,site,member.id)>0)){
   ui.row('Challenge the garrison','The garrison will defend itself. A landed attack affects faction standing.','Challenge',()=>{
    if(active()){this.factionChallenge=site.id;this.closeMenu();}
   });
  }
  ui.row(factions[site.faction].name,'View known relationships and settlement history','Faction journal',()=>{this.closeMenu();this.openFactions(site.faction);});
 }
 private openFactionRequests(site:Settlement){
  if(this.menu||this.inCombat()||this.deathOverlay||this.nearSettlement(62)!==site)return;
  const ui=this.responsive.openDialog('Faction requests',()=>this.closeMenu(),'conversation');this.menu=ui.token;
  const day=this.wild.day??1,world=this.factionWorld,score=world.reputation[site.faction].score;
  const authorized=this.nearSettlement(46)===site&&!this.factionHostile(site),spent=(world.deliveryDay?.[site.faction]??0)>=day;
  if(spent)ui.note('Today’s delivery is recorded for this faction. Another request can be completed on the next game day.');
  for(const request of authoredRequests(site.faction)){
   const key=request.resourceHint as Resource;
   const allowed=score>=request.minReputation&&(request.minReputation===-100||authorized)&&!spent&&this.player.inventory[key]>=request.quantityHint;
   ui.row(request.minReputation===-100?'Boundary restitution':request.purpose,
    `${request.quantityHint} carried ${key} · +${request.reputationDeltaHint} standing · ${request.minReputation===-100?'No entry required':`Standing ${request.minReputation} and authorized access`}`,
    'Deliver request',()=>{
     if(this.menu!==ui.token||this.inCombat()||this.nearSettlement(62)!==site)return;
     const next=restoreFactionWorld(this.factionWorld);
     const result=deliverFactionRequest(next,site,request,this.player.inventory,this.wild.day??1,Date.now(),this.nearSettlement(46)===site&&!this.factionHostile(site));
     if(!result||!this.commitFaction(next,result.inventory))return;
     const lines=contactDialogue(site.faction,['delivery_confirmed'],next.reputation[site.faction].score);
     this.factionNews(result.events,'Delivery recorded',[this.factionText('settlement_request_completed',site.faction,site),lines[day%lines.length]?.text]);
     this.closeMenu();this.openFactionRequests(site);
    },allowed,itemArt(key));
  }
  ui.row(site.name,'Return to the settlement contact','Back',()=>{this.closeMenu();this.openSettlement(site);});
 }
 private updateFactionTerritory(){
  if(this.deathOverlay||this.menu||this.transitioning)return;
  const inner=this.nearSettlement(46),boundary=this.nearSettlement(60);
  const site=inner??(boundary&&this.factionHostile(boundary)?boundary:this.nearSettlement(49));
  const now=Date.now(),world=this.factionWorld,day=this.wild.day??1;
  if(inner!==this.factionVisit){
   if(this.factionVisit)this.narrateFaction('settlement_departed',this.factionVisit);
   this.factionVisit=inner;
   if(inner&&world.sites[inner.id]?.knownAt){
    const key='settlement_entered:'+inner.id;
    this.narrateFaction(this.factionNarrated.has(key)?'settlement_returned':'settlement_entered',inner);
   }
  }
  if(!site)return;
  const previous=settlementStatus(world,site,now,day);
  const discovered=discoverSettlement(world,site,now),recovered=recoverSettlement(world,site,now,day);
  if(discovered||recovered){
   this.save();
   if(discovered){this.emitReaction('milestone.faction-discovery');this.factionNews([],`Discovered ${site.name}`,[this.factionText('settlement_discovered',site.faction,site)]);}
   if(recovered){
    this.emitReaction('milestone.faction-recovery');
    this.factionNews([],`${site.name} received reinforcements`,[this.factionText(settlementStatus(world,site,now,day)==='Restored'?'settlement_restored':'settlement_recovering',site.faction,site)]);
   }
  }
  if(previous==='Recovering'&&!recovered)this.narrateFaction('settlement_recovering',site);
  if(site.id==='crown-clearing'&&this.kingPending()&&this.enemy?.active&&inner===site){
   const state=siteState(world,site);
   if(!state.commanderKnown){state.commanderKnown=true;this.save();this.narrateFaction('commander_discovered',site);}
  }
  if(site.id==='crown-clearing'&&!this.wild.goblinKingDefeated&&!this.wild.relic)return;
  for(const member of settlementInhabitants(site)){
   const key=site.id+':'+member.id;
   const visible=memberHealth(world,site,member.id)>0&&!(this.factionTarget?.site===site&&this.factionTarget.member===member.id);
   let actor=this.factionLookouts.get(key);
   if(visible&&!actor){
    const point=nearestCreatureTile({x:site.x+(member.index%2?25:-22),y:site.y+14+Math.floor(member.index/2)*13},
     creatureFootprint(site.region,5,false,(x,y)=>this.trees.some(tree=>tree.active&&Math.hypot(tree.x-x,tree.y-y)<13)),28);
    if(!point)continue;
    actor=this.add.sprite(point.x,point.y,this.factionTexture(site),0).setOrigin(.5,1).setDepth(point.y).setTint(factions[site.faction].color);
    if(member.commander||site.faction==='ogres')actor.setScale(site.faction==='ogres'?1.5:1.2);
    this.factionLookouts.set(key,actor);this.wildObjects.push(actor);
   }
   actor?.setVisible(visible);
  }
 }
 private factionTexture(site:Settlement){return site.faction==='goblins'||site.faction==='ogres'?'goblin-anim':'bandit-anim';}
 private stageFactionEnemy(){
  const active=this.factionTarget;
  const site=active&&Math.hypot(this.player.x-active.site.x,this.player.y-active.site.y)<95?active.site:this.nearSettlement(46);
  if(active&&(site!==active.site||!this.enemy?.active)){
   this.enemy?.destroy();this.enemy=undefined;this.wildCreature=undefined;this.factionTarget=undefined;
   this.hitAt=0;this.cancelBossStrike();
  }
  if(!site){this.factionChallenge=undefined;return false;}
  if(this.factionTarget)return true;
  if(this.kingPending()||site.id==='riverhaven'||this.rabbitKingActive()||!this.factionHostile(site))return false;
  if(this.wildCreature&&(isFrontierCreature(this.wildCreature)&&this.wildCreature.boss||this.wildCreature.id==='wilds.creature.fenrir-the-white-fang'))return false;
  const world=this.factionWorld;
  // The original camp becomes staffed after the existing campaign commander is known or defeated.
  if(site.id==='crown-clearing'&&!this.wild.goblinKingDefeated&&!this.wild.relic)return false;
  const member=settlementInhabitants(site).find(slot=>!(site.id==='crown-clearing'&&slot.commander)&&memberHealth(world,site,slot.id)>0);
  if(!member||this.enemy&&this.inCombat())return false;
  if(this.time.now<this.factionSpawnAt)return true;
  if(this.enemy){this.enemy.destroy();this.enemy=undefined;this.wildCreature=undefined;this.clearReinforcements();}
  this.activeVariant='normal';this.targetCleared=false;this.hitAt=0;this.attackAt=0;this.strikeFamily=undefined;
  const creature=settlementCreature(site,member.id),lookout=this.factionLookouts.get(site.id+':'+member.id);
  const x=lookout?.x??site.x+16,y=lookout?.y??site.y+16;
  const actor=this.add.sprite(x,y,this.factionTexture(site),0).setOrigin(.5,1).setDepth(y).setTint(factions[site.faction].color);
  if(member.commander||site.faction==='ogres')actor.setScale(site.faction==='ogres'?1.5:1.2);
  if(!this.placeCreature(actor,creature.id,member.commander))return false;
  lookout?.setVisible(false);
  actor.once(Phaser.GameObjects.Events.DESTROY,()=>{this.wildObjects=this.wildObjects.filter(object=>object!==actor);});
  this.factionTarget={site,member:member.id};this.wildCreature=creature;this.enemy=actor;
  this.enemyHP=memberHealth(world,site,member.id);this.enableTargetSelection(actor);this.wildObjects.push(actor);
  this.enemyBar?.destroy();this.enemyBar=new HealthBar(this);
  if(member.commander){
   const state=siteState(world,site);const first=!state.commanderKnown;
   state.commanderKnown=true;if(first)this.save();
   this.emitReaction('milestone.faction-commander');this.factionNews([],`${creature.name} · ${site.commander!.title}`,
    [first?this.factionText('commander_discovered',site.faction,site):undefined]);
  }
  return true;
 }
 private currentEnemyProfile(creature:WildCreature){
  const target=this.factionTarget;
  return target?settlementCombat(target.site,target.member).profile:enemyProfile(creature.id);
 }
 private creatureWillEngage(creature:WildCreature){
  if(this.factionTarget)return this.factionHostile(this.factionTarget.site);
  const faction=creatureFaction(creature.id);
  return !faction||this.factionWorld.reputation[faction].score<10||this.enemyHP<creature.hp;
 }
 private hitFactionEnemy(outcome:StrikeResult){
  const target=this.factionTarget,actor=this.enemy,creature=this.wildCreature;
  if(!target||!actor||!creature||outcome.damage<=0)return;
  const world=restoreFactionWorld(this.factionWorld),next=Math.max(0,this.enemyHP-outcome.damage);
  const result=damageSettlement(world,target.site,target.member,next,Date.now(),false,this.wild.day??1);
  if(!result)return;
  const loot={...this.wild.wildsLoot};
  for(const award of result.awards)loot[award]=(loot[award]??0)+1;
  const progression=next?this.prog:{...this.prog,xp:{...this.prog.xp},tribe:restoreTribe(this.prog.tribe),combat:structuredClone(combatProgress(this.prog))};
  const commander=target.member==='commander';
  let before=0;
  if(!next){
   const combat=combatProgress(progression);
   if(this.strikeFamily)masteryCredit(combat,this.strikeFamily,this.combatSheet().stats.level??1,this.enemyRank(),true);
   recordCombatKill(combat,creature.id,'normal',result.awards,commander);
   before=addSkillXP(progression,'Combat',creature.tier*(commander?65:21));
  }
  if(!this.commitFaction(world,this.player.inventory,(this.wild.gold??0)+(next?0:creature.tier),loot,progression))return;
  this.enemyHP=next;this.playBeyondHit();this.player.impact(actor.x,actor.y,0xe3a46b);
  const alert=result.incidents.some(event=>event.event==='attack')?this.factionText('settlement_alerted',target.site.faction,target.site):undefined;
  if(next){this.creaturePose(actor).hit();this.factionNews(result.incidents,undefined,[alert]);return;}
  this.retireCreature(actor);this.enemy=undefined;this.wildCreature=undefined;this.factionTarget=undefined;
  this.factionSpawnAt=this.time.now+1600;this.skillAdvance('Combat',before);
  this.strikeFamily=undefined;this.hitAt=0;this.cancelBossStrike();
  if(commander)this.emitReaction('milestone.faction-commander-defeat');
  if(result.victory)this.emitReaction('milestone.faction-victory');
  const event=result.victory?'settlement_defeated':'settlement_weakened';
  this.factionNews(result.incidents,result.victory?`${target.site.name} defeated`:`${creature.name} defeated`,[
   alert,this.factionText(event,target.site.faction,target.site),
   commander?this.factionText('commander_defeated',target.site.faction,target.site):undefined,
   result.awards.length?this.factionText('commander_unique_reward_claimed',target.site.faction,target.site):undefined,
  ]);this.save();
 }
 private nearVenue(){return venues.filter(v=>Math.hypot(v.x-this.player.x,v.y-this.player.y)<38).sort((a,b)=>Math.hypot(a.x-this.player.x,a.y-this.player.y)-Math.hypot(b.x-this.player.x,b.y-this.player.y))[0];}
 private riverVisitors(){const slot=Math.floor(Date.now()/1800000);const pool=npcs.filter(n=>!residents.some(r=>r.id===n.id));return [0,1,2].map((i)=>({id:pool[(slot+i*31)%pool.length].id,x:[70,215,145][i],y:[285,255,440][i]}));}
 private openVenue(name:string,fromNpc=false){if(this.wild.region!==RIVERHAVEN||this.menu||this.inCombat()||this.deathOverlay||this.cast)return;const v=venues.find(v=>v.name===name);if(!v||(!fromNpc&&Math.hypot(v.x-this.player.x,v.y-this.player.y)>48)){this.say('Move closer.');return;}if(name==='Village Gate'){this.enterRegion(5);this.player.setPosition(335,260);this.save();return;}if(name==='Docks'){if(!this.wild.fishingPole){this.say('Craft a fishing pole first.');return;}this.fish(false);return;}if(name!=='Notice Board'&&!canTrade(this.factionWorld.reputation.humans.score)){this.say('Riverhaven merchants refuse to trade at your standing.');return;}this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const ui=this.responsive.openDialog(name,()=>this.closeMenu(),name==='Notice Board'?undefined:'merchant');this.menu=ui.token;if(name==='Notice Board'){ui.note('Riverhaven trade and settlement news.');const site=settlementById.get('riverhaven')!;ui.row('Riverhaven',factionStanding(this.factionWorld.reputation.humans.score).name,'Faction journal',()=>{this.closeMenu();this.openFactions(site.faction);});return;}if(cookingRecipes.some(recipe=>recipe.discovery.kind==='merchant'&&recipe.discovery.venue===name))ui.row('Recipe folios','Permanently learn recipes with carried gold','Browse',()=>{this.closeMenu();this.openCookbook('merchant',name);});if(name==='Tavern'){ui.note('Rumor: traders remember smoke rising above Blackroot.');ui.row('Faces of the Realm','Meet the villagers','Journal',()=>{this.closeMenu();this.npcJournal();});} this.renderTrades(ui,name);
 }
 private renderTrades(ui:ReturnType<ResponsiveUIManager['openDialog']>,name:string){
  type Bag='inventory'|'fishBag'|'wildsLoot';
  const entries:Array<{bag:Bag;key:string;label:string;price:number;buy:boolean;art?:string|HTMLElement;rarity?:string}>=[];
  const add=(bag:Bag,key:string,label:string,price:number,buy:boolean,art?:string|HTMLElement,rarity?:string)=>
   entries.push({bag,key,label,price,buy,art,rarity});
  for(const [id,count] of Object.entries(this.wild.wildsLoot??{}))
   if(count>0&&!id.endsWith('pendant')&&!id.endsWith('brooch'))add('wildsLoot',id,wildLootName(id),2,false,itemArt(id));
  if(name==='Fishmonger'){
   for(const f of fish)if((this.wild.fishBag?.[f.id]??0)>0)add('fishBag',f.id,f.name,fishPrices[f.rarity],false,fishIcon(f.frame,26),f.rarity);
  }else{
   const goods:Resource[]=name==='Forge'?['iron','stone']:name==='Bakery'||name==='Tavern'?['food']:['wood','stone','iron','food'];
   const prices:Record<Resource,number>={wood:1,stone:2,iron:5,food:3};
   for(const key of goods){add('inventory',key,key,prices[key],false,itemArt(key));add('inventory',key,key,prices[key]*2,true,itemArt(key));}
  }
  const goldLabel=document.createElement('p');goldLabel.setAttribute('role','status');ui.add(goldLabel);
  const refreshers:Array<()=>void>=[];
  const account=()=>{
   const day=Math.floor(Date.now()/86400000),saved=this.wild.tradeLedger?.[name];
   return saved?.day===day?saved:{day,funds:12000,stock:100};
  };
  const refresh=()=>{
   goldLabel.textContent='Gold: '+(this.wild.gold??0)+' • Merchant funds: '+account().funds;
   for(const update of refreshers)update();
  };
  const active=()=>this.menu===ui.token&&this.wild.region===RIVERHAVEN&&!this.deathOverlay&&!this.inCombat()&&!this.cast;
  for(const entry of entries){
   const {bag,key,label,buy,art,rarity}=entry;
   const price=Math.max(1,Math.round(entry.price*tradeQuoteFactor(this.factionWorld.reputation.humans.score,buy)));
   const action=buy?'Buy':'Sell',bagNow=():Record<string,number>=>bag==='inventory'?this.player.inventory:this.wild[bag]??{};
   const quantity=document.createElement('select');quantity.setAttribute('aria-label',action+' quantity for '+label);
   for(const amount of [1,5,10,'Max'])quantity.add(new Option(String(amount),String(amount)));
   const maximum=()=>tradeQuote(bagNow()[key]??0,this.wild.gold??0,account(),price,Number.MAX_SAFE_INTEGER,buy);
   const quoted=()=>quantity.value==='Max'?maximum():maximum()>=Number(quantity.value)?Number(quantity.value):0;
   const card=ui.row(label,'',action+' 1',()=>{},true,art,rarity);
   const detail=card.querySelector('p')!,button=card.querySelector('button')!;
   card.insertBefore(quantity,button);card.classList.add('orc-trade-row');
   const update=()=>{
    const n=quoted(),requested=quantity.value==='Max'?n:Number(quantity.value);
    button.disabled=!n;button.textContent=action+' '+quantity.value;
    button.setAttribute('aria-label',button.textContent+' · '+label);
    detail.textContent=(buy?account().stock+' in stock':(bagNow()[key]??0)+' carried')+' • '+price+'g each • '+
     (n?(buy?'Total ':'Receive ')+n*price+'g':'Available now: '+maximum()+' / '+requested);
   };
   refreshers.push(update);
   quantity.addEventListener('change',update);
   const execute=()=>{
    if(!active())return false;
    const n=quoted();if(!n)return false;
    const current=account(),nextBag={...bagNow(),[key]:(bagNow()[key]??0)+(buy?n:-n)};
    const delta=n*price*(buy?-1:1),snapshot=this.captureSave();
    const next={...snapshot.wild,gold:(this.wild.gold??0)+delta,
     tradeLedger:{...this.wild.tradeLedger,[name]:{...current,funds:current.funds-delta,stock:current.stock-(buy?n:0)}}};
    const faction=restoreFactionWorld(this.factionWorld);
    const event=!buy&&bag!=='wildsLoot'?recordFactionEvent(faction,'humans','trade',Date.now(),'riverhaven','trade:humans'):[];
    next.factions=faction;
    if(bag==='inventory')snapshot.inventory=nextBag as Stock;
    else next[bag]=nextBag;
    snapshot.wild=next;
    if(!SaveSystem.save(snapshot)){this.say('Saving unavailable. Please try again.');return false;}
    this.player.inventory=snapshot.inventory;this.wild.gold=next.gold;this.wild.tradeLedger=next.tradeLedger;this.wild.factions=faction;
    if(bag!=='inventory')this.wild[bag]=nextBag;
    this.emitReaction(buy?'milestone.purchase':'milestone.sale');playBeyondEffect(this,'coin');
    this.responsive.notify({title:(buy?'Bought ':'Sold ')+n+' × '+label,detail:(buy?'−':'+')+n*price+' gold',icon:'icon-coin.png',itemArt:itemArt(key)});
    if(event.length)this.factionNews(event);
    refresh();return true;
   };
   ui.token.once('destroy',bindHoldTrade(button,execute,active));
  }
  refresh();
 }
 private npcJournal(){if(this.menu||this.deathOverlay||this.inCombat())return;this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const ui=this.responsive.openDialog('Faces of the Realm',()=>this.closeMenu());this.menu=ui.token;ui.progress('Faces discovered',Object.keys(this.npcState.met).length,100);for(const n of npcs){const m=this.npcState.met[n.id];if(!m){ui.note('??? • '+npcCategories[n.category]+' • '+n.rarity);continue;}ui.npcArt(n.id);ui.note(n.name+' • '+n.rarity+' • Age '+n.age+' • '+regions[m.region]);ui.note(n.bio+' '+n.quote);ui.progress('Relationship',m.relationship,100);}}
 private fishingAt=0; private cast?:{x:number;y:number;bite:number;end:number; sprite:Phaser.GameObjects.Image;line:Phaser.GameObjects.Graphics;label:Phaser.GameObjects.Text};
 private cancelFishing(message?:string){const c=this.cast;if(!c)return;this.cast=undefined;this.fishingAt=0;c.sprite.destroy();c.line.destroy();c.label.destroy();if(message)this.say(message);}
 private fishingValid(){const c=this.cast;return !!c&&(this.wild.region===3||this.wild.region===5||this.wild.region===RIVERHAVEN||this.wild.region===1||this.wild.region===10)&&!this.menu&&!this.deathOverlay&&!this.wild.pendingDeath&&!this.inCombat()&&Math.hypot(this.player.x-c.x,this.player.y-c.y)<2&&!document.hidden;}
 private updateFishing(){const c=this.cast;if(!c)return;if(!this.fishingValid()){this.cancelFishing('Fishing cancelled.');return;}const now=Date.now(),phase=fishingPhase(now,c.bite,c.end);if(phase==='missed'){this.missedFish('The fish got away!');return;}c.sprite.setTexture(`bobber-${phase}-${Math.floor(now/150)%4}`);c.label.setText(phase==='hooked'?'HOOKED! TAP!':phase==='nibble'?'Nibble…':'Waiting…');}
 private missedFish(message:string){const c=this.cast;if(!c)return;const x=c.sprite.x,y=c.sprite.y;this.cancelFishing(message);playBeyondEffect(this,'fishing-splash');const splash=this.add.image(x,y,'bobber-splash-0').setDepth(850);for(let i=1;i<4;i++)this.time.delayedCall(i*100,()=>{if(splash.active)splash.setTexture(`bobber-splash-${i}`);});this.time.delayedCall(400,()=>splash.destroy());const label=this.add.text(x,y-28,message,{fontSize:'11px',color:'#ffe6a0',backgroundColor:'#25352d'}).setOrigin(.5).setDepth(851);this.time.delayedCall(1800,()=>label.destroy());}
 private reelFish(){const c=this.cast;if(!c)return;if(!this.fishingValid()){this.cancelFishing('Fishing cancelled.');return;}const phase=fishingPhase(Date.now(),c.bite,c.end);if(phase!=='hooked'){this.missedFish(phase==='missed'?'The fish got away!':'Too soon! The fish escaped.');return;}const x=c.sprite.x,y=c.sprite.y;this.cancelFishing();this.player.swing(x,y,'fish',450);playBeyondEffect(this,'fishing-splash');const splash=this.add.image(x,y,'bobber-splash-0').setDepth(850);for(let i=1;i<4;i++)this.time.delayedCall(i*100,()=>{if(splash.active)splash.setTexture(`bobber-splash-${i}`);});this.time.delayedCall(400,()=>splash.destroy());this.lastChop=this.time.now;const fishingLevel=level(this.prog.xp.Fishing??0);let f=rollFish(fishingLevel);if(Math.random()<frontierPerk(this.prog.equipped,'Fishing')){const other=rollFish(fishingLevel);if(other.weight<f.weight)f=other;}const bag=this.wild.fishBag??={};const caught=this.wild.fishCaught??={};const first=!caught[f.id];const kept=1+skillBonusUnit(this.prog,'Fishing','catch');bag[f.id]=(bag[f.id]??0)+kept;caught[f.id]=(caught[f.id]??0)+kept;this.emitReaction('milestone.first-fish');if(f.rarity==='Rare'&&this.npcState.met['18'])this.emitReaction('milestone.rare-fish');if(f.rarity==='Legendary')this.emitReaction('milestone.legendary-fish');if(f.rarity==='Mythic')this.emitReaction('milestone.mythic-fish');this.xp('Fishing',f.xp);this.skillDiscovery({skill:'Fishing',activity:'catch',region:this.wild.region,source:String(f.id)});if(first)this.fishDiscovery(f);else this.say('+'+kept+' '+f.name);this.save();}
  private contextAction(){if(this.resting)return "STOP REST";if(!this.hutRoom&&this.wild.region===4&&this.camp.built.includes('fortress')&&nearbyGate(this.player.x,this.player.y))return 'GATE';if(this.hutRoom){const action=roomAction(this.player.x,this.player.y,this.hutRoom.building);return action==='LEAVE HUT'&&this.hutRoom.building?'LEAVE BUILDING':action;}const door=this.nearVillageDoor();const nearestTree=this.wild.region===4?this.nearTree():undefined;if(door&&(!nearestTree||this.resourceDistance(nearestTree)>Math.hypot(this.player.x-door.door.x,this.player.y-door.door.y)))return 'ENTER BUILDING';if(this.wild.region===4&&!this.inCombat()){if(this.story.data.fire&&this.atVillageFeature(villageCommons.urga,20))return 'TALK TO URGA';if(this.story.data.hall&&this.atVillageFeature(villageFeatures.notice,17))return 'NOTICE BOARD';if(this.wild.well&&this.atVillageFeature(villageFeatures.well,27))return 'VILLAGE WELL';}if(!this.inCombat()&&!this.enemyInRange()&&this.settlementAction())return 'SETTLEMENT';if(this.wild.region===RIVERHAVEN){if(this.nearNpc())return "TALK";return this.nearVenue()?.name.toUpperCase()??"—";}if(this.wild.region===3&&this.wild.boss&&this.wild.grenade&&this.enemyInRange())return "HOLY GRENADE";if(this.canChallengeRabbit())return 'CHALLENGE RABBIT KING';const wild=this.wildLabel();if(this.nearNpc()&&!this.inCombat()&&wild!=='ATTACK'&&wild!=='HUNT')return 'TALK';if(!this.inCombat()&&this.frontierAction())return this.frontierAction();if(!this.inCombat()&&this.nearNarrativeDiscovery())return 'INSPECT';if(wild==='FISH'||wild.startsWith('NET'))return wild;const building=this.nearProduction();const resource=this.nearTree();if(wild==='ATTACK'||wild==='HUNT')return wild;if(!this.inCombat()&&this.nearNarrativeDiscovery())return 'INSPECT';if(resource&&(!building||this.resourceDistance(resource)<=Phaser.Math.Distance.Between(this.player.x,this.player.y,building.h.x,building.h.y)))return resource.crop?'HARVEST':nodes[resource.kind].action;if(!this.inCombat()&&building)return this.buildingLabel(building.b);if(!this.inCombat()&&this.nearFarm()!==undefined)return 'MANAGE FARM';if(!this.inCombat()&&this.wild.region===4&&Phaser.Math.Distance.Between(this.player.x,this.player.y,360,410)<30)return 'CAMPFIRE';const tree=this.nearTree();return wild==='ATTACK'||wild==='HUNT'?wild:tree?(tree.crop?'HARVEST':nodes[tree.kind].action):wild|| (this.nearCamp()?(this.hasChest()?'STORAGE':'DEPOSIT'):this.nearHut()?'ENTER HUT':'—');}
 private mastery(sk:Skill){const known=mastery(level(this.prog.xp[sk]??0)), perk=frontierPerk(this.prog.equipped,sk);return {...known,gather:known.gather+perk+(['Woodcutting','Mining'].includes(sk)?skillEffect(this.prog,sk,'yield'):0),
  speed:known.speed+(sk==='Hunting'?perk:0)+skillEffect(this.prog,sk,'speed'),craft:known.craft+skillEffect(this.prog,sk,'craft'),build:known.build+skillEffect(this.prog,sk,'build')};}
 private gatherDelay(t:Tree){return cooldown(this.tool(t),t.hp)/(1+(t.kind==='wood'?this.mastery('Woodcutting').speed:t.kind==='food'?0:this.mastery('Mining').speed));}
 private get prog(){return this.wild.progression??=restoreProgression();}
 private xp(skill:Skill,n:number){
  if(n<=0)return;
  const before=addSkillXP(this.prog,skill,n,skill==='Cooking'?0:this.mealPower('skillXp'));
  recordTraining(this.prog,skill);
  this.skillAdvance(skill,before);
 }
 private masteryNotices:Discovery[]=[];
 private skillDiscovery(context:Parameters<typeof rollSkillDiscovery>[1]){
  const discovery=rollSkillDiscovery(this.prog,context);
  if(!discovery)return;
  this.gainFrontier(discovery.itemId.replace(/^wilds\.item\./,''),discovery.quantity);
  this.masteryNotices.push(discovery);
 }
 private commitSkillProgress(progression:typeof this.prog, storage=this.camp.storage, loot=this.wild.wildsLoot){
  const snapshot=this.captureSave();
  snapshot.storage=storage;
  snapshot.wild={...this.wild,progression,wildsLoot:loot};
  if(this.resetting||!SaveSystem.save(snapshot)){this.saveFailed=true;this.say('Saving unavailable. Please try again.');return false;}
  this.saveFailed=false;
  this.camp.storage=storage;
  this.wild.progression=progression;
  this.wild.wildsLoot=loot;
  return true;
 }
 private claimMastery(id:string){
  const staged=stageMasteryClaim(this.prog,id,this.wild.discovered.length);
  if(!staged)return false;
  const {progression,reward}=staged;
  const loot={...this.wild.wildsLoot};
  if(reward.kind==='material')loot[reward.itemId]=Math.min(Number.MAX_SAFE_INTEGER,(loot[reward.itemId]??0)+reward.quantity);
  if(!this.commitSkillProgress(progression,this.camp.storage,loot))return false;
  this.emitReaction(`milestone.${id}`);
  this.say('Claimed: '+(reward.kind==='title'?reward.title:gear.find(item=>item.id===reward.itemId)?.name??wildLootName(reward.itemId)));
  return true;
 }
 private completeWorkOrder(order:WorkOrder,batch:number){
  if(this.wild.region!==4||!this.hasChest()||level(this.prog.xp[order.skill]??0)<(order.level??1)||
    order.facility&&!this.camp.built.includes(order.facility))return false;
  const storage={...this.camp.storage};
  const cost=workOrderCost(this.prog,order,batch);
  if(!spend(storage,cost))return false;
  const progression={...this.prog,xp:{...this.prog.xp},tribe:restoreTribe(this.prog.tribe)};
  const before=addSkillXP(progression,order.skill,order.xp*batch);
  recordTraining(progression,order.skill,batch);
  if(!this.commitSkillProgress(progression,storage))return false;
  this.skillAdvance(order.skill,before);
  this.responsive.notify({title:'Work order completed',detail:this.workOrderOwner(order),icon:'icon-tribe.png'});
  return true;
 }
 private workOrderOwner(order:WorkOrder){
  if(order.skill==='Stewardship'&&this.story.data.urga)return 'Gruk and Urga';
  const site=order.skill==='Smithing'||order.skill==='Leatherworking'?'smith':undefined;
  const worker=site&&residentAssignments(this.prog.recruits,this.workplaceSettings()).get(site)
   ?.find(resident=>this.residentSchedule.view(resident.id)?.activity==='Working');
  return worker?'Gruk and '+worker.name:'Gruk';
 }
 private skillAdvance(skill:Skill,before:number){const p=this.prog;if(level(p.xp[skill]??0)>before){this.emitReaction('skill-level');playBeyondEffect(this,'level-up');const current=level(p.xp[skill]!);const continuous=before<5&&this.repeatLevel(skill);for(const row of skillMilestones)if(row.skill===skill&&before<row.level&&current>=row.level)this.emitReaction(`milestone.${skill.toLowerCase()}-${row.level}`);this.say(continuous?skill+' level 5 • Continuous gathering unlocked.':skill+' level '+current+'!',{title:`${skill} · Level ${current}`,detail:continuous?'Continuous gathering unlocked. Hold the Interact or touch action button.':masteryRank(current)+' · '+masteryText(skill,current),icon:skill==='Stewardship'?'icon-tribe.png':`menus/skill-${skill.toLowerCase()}.png`});}}
 private discover(id:string){if(!this.prog.discoveries.includes(id)){this.prog.discoveries.push(id);playBeyondEffect(this,'discovery');this.say(`Discovered: ${id}`,{title:'Discovery recorded',detail:id,icon:'icon-story.png'});}}
 private regionDisplayName(){const region=this.wild.region;return frontierRegion(region)?frontierNames[region]:regions[region];}
 private playFrontierStep(distance:number){
  const region=this.wild.region;
  if(!frontierRegion(region)||distance===0)return;
  this.frontierStride+=distance;
  if(this.frontierStride<25)return;
  this.frontierStride%=25;
  playBeyondEffect(this,region===6?'footstep-stone':'footstep-grass');
 }
 private playBeyondHit(){
  const sword=/sword|blade/.test(this.prog.equipped.weapon??'');
  if(sword)playBeyondEffect(this,'sword-swing');
  this.time.delayedCall(180,()=>{
   if(sword)playBeyondEffect(this,'sword-hit');
   playBeyondEffect(this,'creature-hurt');
  });
 }
 private nearMeadowPond(){return this.wild.region===3&&Math.hypot(this.player.x-192,this.player.y-348)<31;}
 private gainFrontier(id:string,count:number){
  const key=frontierItem(id),bag=this.wild.wildsLoot??={};
  bag[key]=Math.min(Number.MAX_SAFE_INTEGER,(bag[key]??0)+count);
 }
 private frontierCrafting(ui:ReturnType<ResponsiveUIManager['openDialog']>,refresh:()=>void){
  ui.section('crafting',()=>{
   for(const item of frontierGear){
    const recipe=item.recipe;
    if(!recipe)continue;
    const id=frontierItem(item.id),required=item.level??1,owned=this.prog.owned.includes(id);
    const skillReady=()=>level(this.prog.xp[item.skill]??0)>=required;
    const supplies=()=>recipe.every(([part,n])=>(this.wild.wildsLoot?.[frontierItem(part)]??0)>=n);
    const requirements=recipe.map(([part,n])=>n+' '+wildLootName(frontierItem(part))).join(' • ');
    ui.row(item.name,item.rarity+' • '+item.use+'\n'+item.skill+' '+required+' • '+requirements,owned?'Owned':'Craft',()=>{
     if(this.prog.owned.includes(id)||!skillReady()||!supplies())return;
     const loot={...this.wild.wildsLoot};
     for(const [part,n] of recipe)loot[frontierItem(part)]-=n;
     const progression={...this.prog,owned:[...this.prog.owned,id]};
     const snapshot=this.captureSave();snapshot.wild={...this.wild,wildsLoot:loot,progression};
     if(!SaveSystem.save(snapshot)){this.say('Saving unavailable. Please try again.');return;}
     this.wild.wildsLoot=loot;this.wild.progression=progression;
     playBeyondEffect(this,'craft');this.xp(item.skill,25);this.emitReaction('milestone.skill-crafted');this.save();refresh();
    },!owned&&skillReady()&&supplies(),equipmentArt(id),item.rarity);
   }
  },'Frontier equipment');
 }
 private renderFrontierContracts(ui:ReturnType<ResponsiveUIManager['openDialog']>,refresh:()=>void){
  ui.section('quest-list',()=>{
   for(const contract of frontierContracts){
    const progress=this.wild.sideQuests?.[contract.id];
    const reward=wildLootName(frontierItem(contract.reward));
    const status=progress?.status;
    ui.row(contract.name,contract.text+' • Reward: '+reward,status==='claimed'?'Complete':status==='complete'?'Claim':status==='active'?(progress?.counts.task??0)+' / '+contract.target:'Accept',()=>{
     const sideQuests={...this.wild.sideQuests};
     const old=sideQuests[contract.id],loot={...this.wild.wildsLoot};
     if(!old){
      const definition=sideQuestRegistry.find(entry=>entry.id===contract.id);
      if(!definition||!acceptSideQuest(sideQuests,definition))return;
     }else if(old.status==='complete'){
      sideQuests[contract.id]={...old,status:'claimed'};
      const key=frontierItem(contract.reward);loot[key]=(loot[key]??0)+1;
     }else return;
     const snapshot=this.captureSave();snapshot.wild={...this.wild,sideQuests,wildsLoot:loot};
     if(!SaveSystem.save(snapshot)){this.say('Saving unavailable. Please try again.');return;}
     this.wild.sideQuests=sideQuests;this.wild.wildsLoot=loot;refresh();
    },!status||status==='complete',itemArt(frontierItem(contract.reward)));
   }
  },'Frontier contracts');
 }
 private populateFrontier(region:number){
  for(const node of frontierNodes.filter(entry=>entry.region===region)){
   const tree=new Tree(this,node.x,node.y,node.kind,false,true,node.respawn);
   tree.sprite.setTexture(node.texture).setTint(node.tint);
   if(node.kind==='food')tree.sprite.setScale(node.texture==='barrel'?.48:.74);
   const {displayWidth,displayHeight,originX,originY}=tree.sprite;
   if(skinFrontierNode(this,tree.sprite,node)){
    const sprite=tree.sprite,width=displayWidth/sprite.scaleX,height=displayHeight/sprite.scaleY;
    const area=new Phaser.Geom.Rectangle(sprite.displayOriginX-width*originX,sprite.displayOriginY-height*originY,width,height);
    sprite.setInteractive(area,Phaser.Geom.Rectangle.Contains);
   }else tree.sprite.setInteractive();
   tree.restoreUntil(this.wild.respawns[region+':'+node.x+':'+node.y]??0);
   this.frontierSources.set(tree,node);this.trees.push(tree);
   tree.sprite.on('pointerdown',(_p:unknown,_x:unknown,_y:unknown,event:Phaser.Types.Input.EventData)=>{
    event.stopPropagation();
    if(this.resourceDistance(tree)>43){this.say('Move closer to '+node.name+'.');return;}
    if(!this.unlocked(tree)){this.say(node.name+' requires '+(node.kind==='food'?'Cooking or Foraging':node.kind==='wood'?'Woodcutting':'Mining and a pickaxe')+' '+node.level+'.');return;}
    if(this.nearTree()===tree)this.act();
   });
  }
  const marker=(x:number,y:number,texture:string,challenge=false)=>{
   const sprite=this.add.image(x,y,texture).setOrigin(.5,1).setScale(.32).setDepth(y).setInteractive();
   sprite.on('pointerdown',(_p:unknown,_x:unknown,_y:unknown,event:Phaser.Types.Input.EventData)=>{
    event.stopPropagation();
    if(Math.hypot(x-this.player.x,y-this.player.y)>26){this.say('Move closer to investigate.');return;}
    if(challenge)this.challengeFrontier();else this.exploreFrontier();
   });
   this.wildObjects.push(sprite);
  };
  for(const item of frontierFinds.filter(entry=>entry.region===region))marker(item.x,item.y,item.reward?'chest':'stone');
  const workstations:readonly [number,string,number,number][]=[
   [3,'alchemy-table',39,164],[5,'mine-setup',315,150],[5,'fish-rack',103,428],
  ];
  for(const [site,art,x,y] of workstations)if(site===region){
   const prop=addWorkstationProp(this,art,x,y);
   if(prop)this.wildObjects.push(prop);
  }
  for(const survivor of frontierSurvivors.filter(entry=>entry.region===region&&!this.prog.recruits.some(r=>r.id===entry.id))){
   const frames={wood:'npc-003',food:'npc-002',stone:'npc-009',iron:'npc-008'};
   const art=addSurvivorSprite(this,survivor.id,survivor.x,survivor.y);
   const sprite=art??this.add.sprite(survivor.x,survivor.y,'npc',frames[survivor.job]).setOrigin(.5,1).setDisplaySize(28,28).setDepth(survivor.y);
   if(art){
    const size=28/art.scale;
    art.setInteractive(new Phaser.Geom.Rectangle(art.displayOriginX-size/2,art.displayOriginY-size,size,size),Phaser.Geom.Rectangle.Contains);
   }else sprite.setInteractive();
   this.survivorActors.set(survivor.id,sprite);
   sprite.on('pointerdown',(_p:unknown,_x:unknown,_y:unknown,event:Phaser.Types.Input.EventData)=>{
    event.stopPropagation();
    if(Math.hypot(survivor.x-this.player.x,survivor.y-this.player.y)<26)this.exploreFrontier();
    else this.say('Move closer to speak.');
   });
   this.wildObjects.push(sprite);
  }
  for(const site of frontierBossSites.filter(entry=>entry.boss.region===region))marker(site.x,site.y,'ruins',true);
 }
 private closeFrontierPoint<T extends {x:number;y:number;region:number}>(entries:readonly T[]){
  return entries.find(entry=>entry.region===this.wild.region&&Math.hypot(entry.x-this.player.x,entry.y-this.player.y)<26);
 }
 private frontierAction(){
  if(!frontierRegion(this.wild.region))return '';
  const survivor=this.closeFrontierPoint(frontierSurvivors.filter(item=>!this.prog.recruits.some(r=>r.id===item.id)));
  if(survivor)return 'EXPLORE';
  const site=frontierBossSites.find(entry=>entry.boss.region===this.wild.region&&Math.hypot(entry.x-this.player.x,entry.y-this.player.y)<24);
  if(site)return 'CHALLENGE';
  return this.closeFrontierPoint(frontierFinds.filter(item=>!this.prog.discoveries.includes(item.name)))?'EXPLORE':'';
 }
 private exploreFrontier(){
  if(this.menu||this.inCombat()||this.cast)return;
  const survivor=this.closeFrontierPoint(frontierSurvivors.filter(item=>!this.prog.recruits.some(r=>r.id===item.id)));
  if(survivor){this.offerFrontierRecruit(survivor);return;}
  const item=this.closeFrontierPoint(frontierFinds);
  if(!item)return;
  if(this.prog.discoveries.includes(item.name)){this.panel(item.name,item.description,[]);return;}
  const clue=frontierClues[item.name];
  if(clue&&!this.prog.discoveries.includes(clue.requires)){this.panel(item.name,clue.hint,[]);return;}
  const loot={...this.wild.wildsLoot};
  if(item.reward){const key=frontierItem(item.reward);loot[key]=(loot[key]??0)+1;}
  const progression={...this.prog,discoveries:[...this.prog.discoveries,item.name]};
  const snapshot=this.captureSave();snapshot.wild={...this.wild,wildsLoot:loot,progression};
  if(!SaveSystem.save(snapshot)){this.say('Saving unavailable. Please try again.');return;}
  this.wild.progression=progression;this.wild.wildsLoot=loot;playBeyondEffect(this,'discovery');
  this.panel(item.name,item.description+(item.reward?'\nRecovered '+wildLootName(frontierItem(item.reward))+'.':''),[]);
 }
 private offerFrontierRecruit(survivor:typeof frontierSurvivors[number]){
  const actor=this.survivorActors.get(survivor.id);
  if(actor)playSurvivorPose(actor,survivor.id,'interact_proxy');
  if(!this.prog.discoveries.includes(survivor.name)){this.discover(survivor.name);this.save();}
  const part=frontierItem(survivor.request);
  const hasJob=()=>survivor.job==='wood'?(this.camp.built.includes('yard')||this.camp.built.includes('mill')):this.camp.built.includes(survivor.job==='food'?'farm':survivor.job==='stone'?'quarry':'smith');
  const ready=()=>this.story.data.urga&&hasJob()&&this.villagePopulation()<this.story.capacity&&(this.wild.wildsLoot?.[part]??0)>=survivor.need;
  const body=survivor.intro+'\nBring '+survivor.need+' '+wildLootName(part)+'. Requires Urga, spare housing and a '+survivor.job+' job in Blackroot.';
  this.panel(survivor.name,body,ready()?[['Invite to Blackroot',()=>{
   if(!ready()||this.prog.recruits.some(item=>item.id===survivor.id))return;
   const loot={...this.wild.wildsLoot,[part]:(this.wild.wildsLoot?.[part]??0)-survivor.need};
   const workplace=availableWorkplace(this.prog.recruits,survivor.job,this.workplaceSettings());
   const recruit={id:survivor.id,name:survivor.name,job:survivor.job,trait:survivor.trait,rarity:'Uncommon',relationship:5,workplace,origin:'frontier' as const,joinedDay:this.wild.day};
   const progression={...this.prog,recruits:[...this.prog.recruits,recruit]};
   const workers=workerTotals(progression.recruits,this.workplaceSettings());
   const snapshot=this.captureSave();snapshot.workers=workers;snapshot.wild={...this.wild,wildsLoot:loot,progression};
   if(!SaveSystem.save(snapshot)){this.say('Saving unavailable. Please try again.');return;}
   this.camp.workers=workers;this.wild.wildsLoot=loot;this.wild.progression=progression;
   this.xp('Stewardship',180);this.save();
   actor?.disableInteractive().setVisible(false);
   playBeyondEffect(this,'recruit');
   this.say(survivor.name+' joined Blackroot.');
  }]]:[],survivorPortrait(this,survivor.id));
 }
 private relocateFrontier(region:number){
  const {x,y}=this.player;
  for(let step=4;step<=112;step+=4){
   for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]){
    const nx=Phaser.Math.Clamp(x+dx*step,20,340),ny=Phaser.Math.Clamp(y+dy*step,105,485);
    if(!frontierBlocked(region,nx,ny)){this.player.setPosition(nx,ny);return;}
   }
  }
 }
 private regionalCreatures(region:number){
  const authored=frontierCreatures.filter(entry=>entry.region===region);
  return [...authored,...wildPool(region).filter(entry=>!authored.some(other=>other.id===entry.id))];
 }
 private spawnFrontierCreature(c:FrontierCreature){
  this.bossTurn=0;this.enemySlowUntil=0;this.strikeFamily=undefined;this.targetCleared=false;if(c.boss)this.activeVariant='normal';
  encounterRecord(combatProgress(this.prog),c.id,this.activeVariant);
  const advanced=advancedCreatureArt(this,c.id);
  const motion=beyondCreatureArt(this,c.id.split('.').pop()!);const animated=this.textures.exists(c.texture+'-anim');
  const texture=animated?c.texture+'-anim':this.textures.exists(c.texture)?c.texture:'goblin-anim';
  this.wildCreature=c;this.enemyHP=Math.min(c.hp,this.wild.enemyHealth?.[this.wildHealthKey(c)]??c.hp);
  this.enemy=this.add.sprite(c.x,c.y,advanced?.texture??motion?.texture??texture,0).setOrigin(.5,1).setDepth(c.y);
  if(advanced){
   this.enemy.setOrigin(.5,advanced.originY).setScale(advanced.scale);
  }else if(motion){
   this.enemy.setOrigin(...motion.origin).setScale(motion.scale);
  }else this.enemy.setTint(c.tint).setScale(c.boss?1.55:c.behavior==='flee'?.93:1);
  this.applyVariantPose(this.enemy);
  if(!this.placeCreature(this.enemy,c.id,c.boss)){this.enemy=undefined;this.wildCreature=undefined;return;}
  this.enableTargetSelection(this.enemy);
  this.wildObjects.push(this.enemy);this.enemyBar?.destroy();this.enemyBar=new HealthBar(this);
  this.attackAt=0;this.hitAt=0;
 }
 private challengeFrontier(){
  const site=frontierBossSites.find(item=>item.boss.region===this.wild.region&&Math.hypot(item.x-this.player.x,item.y-this.player.y)<26);
  if(!site||this.menu||this.inCombat()||this.cast)return;
  const boss=site.boss;
  if(this.wildCreature?.id===boss.id)return;
  if((this.wild.respawns[boss.id]??0)>Date.now()){this.say('The lair is quiet. Return later.');return;}
  this.panel(boss.name,'Optional encounter. Watch the windup and step out of reach.',[['Challenge',()=>{
   const e=this.enemy;if(e){this.wildObjects=this.wildObjects.filter(object=>object!==e);e.destroy();}
   this.spawnFrontierCreature(boss);this.say(boss.name+' approaches.');
  }]]);
 }
 private retireCreature(sprite:Phaser.GameObjects.Sprite){
  this.wildObjects=this.wildObjects.filter(object=>object!==sprite);
  this.trackCombatArt(sprite);
  this.creaturePose(sprite).die();
 }
 private trackCombatArt(sprite:Phaser.GameObjects.Sprite){
  this.wildObjects.push(sprite);
  sprite.once(Phaser.GameObjects.Events.DESTROY,()=>{
   this.wildObjects=this.wildObjects.filter(object=>object!==sprite);
  });
 }
 private swingReady=0;
 private combatFacing={x:0,y:1};
 private combatBlocking=false;
 private targetCleared=false;
 private enemySlowUntil=0;
 private strikeFamily:WeaponFamily|undefined;
 private creatureAnimations=new WeakMap<Phaser.GameObjects.Sprite,CreatureAnimation>();
 private creaturePose(actor:Phaser.GameObjects.Sprite){return this.creatureAnimations.get(actor)!;}
 private creatureRoutes=new WeakMap<Phaser.GameObjects.Sprite,CreatureNavigation>();
 private placeCreature(actor:Phaser.GameObjects.Sprite,id:string,large=false){
  const radius=(large?8:5)+(this.activeVariant==='normal'?0:1);
  const blocked=creatureFootprint(this.wild.region,radius,id.endsWith('.giant-hornet'),(x,y)=>
   this.trees.some(t=>t.active&&t.kind!=='food'&&Math.hypot(x-t.x,y-t.y)<(t.kind==='wood'?8:11)+radius));
  const home=nearestCreatureTile(actor,blocked)??nearestCreatureTile(actor,blocked,400);
  if(!home){actor.destroy();return false;}
  this.creatureRoutes.set(actor,new CreatureNavigation(home,blocked));
  actor.setPosition(home.x,home.y).setDepth(home.y);
  this.creatureAnimations.set(actor,new CreatureAnimation(actor,id));
  return true;
 }
 private recoverCreature(actor:Phaser.GameObjects.Sprite,route:CreatureNavigation){
  const point=route.recover(actor);
  if(!point)return false;
  actor.setPosition(point.x,point.y).setDepth(point.y);
  this.creaturePose(actor).relocate();
  if(actor===this.enemy){this.hitAt=0;this.cancelBossStrike();}
  return true;
 }
 private creatureContact(actor:Phaser.GameObjects.Sprite,ranged=false){
  return ranged?frontierLineClear(this.wild.region,actor.x,actor.y,this.player.x,this.player.y):
   meleeTerrainClear(this.wild.region,actor,this.player);
 }
 private nextPoison=0;
 private nextGuard=0;
 private combatHud!:CombatHud;
 private bossTurn=0;
 private bossStrike?:{actor:Phaser.GameObjects.Sprite;pattern:BossPattern;point:{x:number;y:number};facing:{x:number;y:number};mark:Phaser.GameObjects.Graphics};
 private activeVariant:Variant='normal';
 private reinforcements:Array<{actor:Phaser.GameObjects.Sprite;health:number;maxHealth:number;name:string;contact:number;ready:number;mark?:Phaser.GameObjects.Graphics}>=[];
 private reinforced=false;
 private chosenSupport?:Phaser.GameObjects.Sprite;

 private applyVariantPose(sprite:Phaser.GameObjects.Sprite){
  const styles={large:[1.13,0xdcd199],alpha:[1.17,0xe8ac80],named:[1.09,0xdfb6fb],legendary:[1.20,0xffd580]} as const;
  if(this.activeVariant==='normal')return;
  const [scale,tint]=styles[this.activeVariant];
  sprite.setScale(sprite.scaleX*scale,sprite.scaleY*scale).setTint(tint);
 }
 private enableTargetSelection(sprite:Phaser.GameObjects.Sprite){
  sprite.setInteractive().on('pointerdown',()=>{if(!this.menu){this.targetCleared=false;this.chosenSupport=undefined;}});
 }
 private selectedCombatTarget(){return this.chosenSupport?.active?this.chosenSupport:this.enemy;}
 private canChallengeRabbit(){
  return this.wild.region===3&&!!this.wild.bossKills&&!this.wild.boss&&!this.inCombat()&&
   Date.now()>=(this.wild.respawns['enemy:3']??0)&&Math.hypot(this.player.x-180,this.player.y-300)<26;
 }
 private challengeRabbit(){
  if(!this.canChallengeRabbit()||this.menu||this.cast)return;
  this.panel('Rabbit King','The clearing is quiet. Challenge the Rabbit King again?', [['Challenge',()=>{
   if(!this.canChallengeRabbit())return;
   this.enemy?.destroy();this.wildCreature=undefined;this.enemy=undefined;
   this.wild.boss=true;this.wild.respawns['enemy:3']=0;
   if(this.wild.enemyHealth)delete this.wild.enemyHealth.boss;
   this.spawnEnemy();this.save();
  }]]);
 }
 private clearReinforcements(){
  for(const {actor,mark} of this.reinforcements){actor.destroy();mark?.destroy();}
  this.reinforcements=[];this.reinforced=false;this.chosenSupport=undefined;
 }
 private bossReinforcements(boss:Phaser.GameObjects.Sprite,id:string){
  if(this.reinforced||!['wilds.creature.broodmother','wilds.creature.forgotten-sentinel'].includes(id)||bossPhase(this.enemyHP,this.combatEnemyMax())===0)return;
  this.reinforced=true;
  const spiders=id.endsWith('broodmother'),name=spiders?'Broodling':'Watch remnant';
  const assets=beyondCreatureArt(this,spiders?'cave-spider':'restless-skeleton');
  for(const offset of [-31,31]){
   const location=[{x:boss.x+offset,y:boss.y+27},{x:boss.x+offset/2,y:boss.y-23}].find(point=>!frontierBlocked(this.wild.region,point.x,point.y));
   if(!location)continue;
   const actor=this.add.sprite(location.x,location.y,assets?.texture??'goblin-anim',0).setOrigin(.5,1).setDepth(location.y).setScale((assets?.scale??1)*.74);
   if(assets)actor.setOrigin(...assets.origin);else actor.setTint(spiders?0x95728b:0xc4bc94);
   if(!this.placeCreature(actor,''))continue;
   actor.setInteractive().on('pointerdown',()=>{if(!this.menu){this.targetCleared=false;this.chosenSupport=actor;}});
   const maxHealth=spiders?16:23;
   this.reinforcements.push({actor,health:maxHealth,maxHealth,name,contact:0,ready:this.time.now+950});
  }
 }
 private updateReinforcements(delta:number){
  for(const support of this.reinforcements){
   const actor=support.actor,p=this.player,now=this.time.now,dx=p.x-actor.x,dy=p.y-actor.y,distance=Math.hypot(dx,dy);
   const route=this.creatureRoutes.get(actor)!;
   if(this.recoverCreature(actor,route)){
    support.contact=0;support.mark?.destroy();support.mark=undefined;continue;
   }
   const clear=this.creatureContact(actor);
   if(support.contact){
    if(now<support.contact)continue;
    support.contact=0;support.mark?.destroy();support.mark=undefined;
    this.creaturePose(actor).contact();
    if(distance<=24&&clear){
     this.markCombat();this.incomingCombat(3,9);
     if(this.wild.health<=0){this.die(support.name);return;}
    }
    continue;
   }
   const engaged=distance<95&&route.canPursue(actor,now);
   if(engaged&&distance<21&&clear&&now>=support.ready){
    support.contact=now+550;support.ready=now+1850;
    support.mark=this.add.graphics().setDepth(actor.y-1).lineStyle(1.5,0xeba069,.8).strokeCircle(actor.x,actor.y,24);
    this.creaturePose(actor).attack(p,support.contact-now);continue;
   }
   const returning=!engaged&&Math.hypot(actor.x-route.home.x,actor.y-route.home.y)>3;
   if(engaged&&(distance>18||!clear)||returning){
    const point=route.move(actor,returning?route.home:p,Math.min(delta,50)*(returning?.024:.044),now,returning);
    if(point&&(point.x!==actor.x||point.y!==actor.y)){
     this.creaturePose(actor).move(point,delta,'walk');
    }else this.creaturePose(actor).idle();
   }else this.creaturePose(actor).idle();
  }
 }

 private cancelBossStrike(){this.bossStrike?.mark.destroy();this.bossStrike=undefined;}
 private telegraphBoss(actor:Phaser.GameObjects.Sprite,id:string){
  const pattern=chooseBossPattern(id,this.enemyHP,this.combatEnemyMax(),this.bossTurn++);
  if(!pattern)return false;
  this.telegraphStrike(actor,pattern);
  this.say(pattern.name+' — step clear.');
  return true;
 }
 private telegraphStrike(actor:Phaser.GameObjects.Sprite,pattern:BossPattern){
  this.cancelBossStrike();
  const player=this.player,point=pattern.shape==='circle'?{x:player.x,y:player.y}:{x:actor.x,y:actor.y};
  const facing={x:player.x-actor.x,y:player.y-actor.y};
  const mark=this.add.graphics().setDepth(actor.y-1).fillStyle(0xdf5c38,.23).lineStyle(2,0xf7a75f,.88);
  if(pattern.shape==='circle')mark.fillCircle(point.x,point.y,pattern.range).strokeCircle(point.x,point.y,pattern.range);
  else{
   const angle=Math.atan2(facing.y,facing.x),arc=pattern.angle*Math.PI/360;
   mark.beginPath().moveTo(point.x,point.y).arc(point.x,point.y,pattern.range,angle-arc,angle+arc).closePath().fillPath().strokePath();
  }
  this.bossStrike={actor,pattern,point,facing,mark};
  this.hitAt=this.time.now+pattern.windup;
  this.attackAt=this.hitAt+pattern.recovery;
 }
 private bossContact(actor:Phaser.GameObjects.Sprite,damage:number,rank:number){
  const strike=this.bossStrike;
  if(!strike||strike.actor!==actor)return undefined;
  this.cancelBossStrike();
  const {pattern,point,facing}=strike;
  const profile=this.wildCreature?this.currentEnemyProfile(this.wildCreature):undefined;
  const landed=targetsInArc(point,facing,[this.player],pattern.range,pattern.angle,1).length>0&&
   this.creatureContact(actor,profile?.behavior==='ranged');
  if(landed){
   this.markCombat();
   const heavy=pattern.windup>=600&&pattern.power>=1;
   const result=this.incomingCombat(damage*pattern.power,rank,profile,pattern.type??'physical',heavy?220:0,false);
   if(result.outcome==='hit'&&pattern.status)setCombatStatus(combatProgress(this.prog),pattern.status,Date.now(),4500);
  }
  if(pattern.shape==='circle')this.showCombatEffect('dust',point.x,point.y);
  return landed;
 }

 private noteCombatKill(id:string,tier:number,boss:boolean,drops:string[]){
  const state=combatProgress(this.prog),kit=this.combatSheet();
  if(this.strikeFamily)masteryCredit(state,this.strikeFamily,kit.stats.level??1,Math.max(1,tier*8-7),true);
  this.strikeFamily=undefined;
  const special=id.split('.').pop() as GearSource;
  const source=boss?special:this.activeVariant==='named'||this.activeVariant==='legendary'||this.activeVariant==='alpha'?'rare':'wild';
  const earned=rollWarGear(source,tier,this.activeVariant)??(source==='rare'?rollWarGear('wild',tier,this.activeVariant):undefined);
  if(earned){
   if(!this.prog.owned.includes(earned.id))this.prog.owned.push(earned.id);
   else this.wild.gold=(this.wild.gold??0)+5;
   drops.push(earned.id);
   this.responsive.notify({title:'Spoils recovered',detail:earned.name,rarity:earned.rarity,itemArt:equipmentArt(earned.id)});
  }
  if(this.activeVariant!=='normal')this.wild.gold=(this.wild.gold??0)+(this.activeVariant==='legendary'?14:this.activeVariant==='named'?8:3);
  recordCombatKill(state,id,this.activeVariant,drops,boss);
  delete state.variants[this.wild.region];
  this.cancelBossStrike();
  this.clearReinforcements();
 }

 private combatSheet(progression=this.prog){return combatLoadout(progression,this.player.axeLevel,Date.now(),this.mastery('Combat').speed+this.mealPower('damage'),this.mealPower('resistance'),this.combatBlocking);}
 private setCombatBlock(held:boolean){
  this.combatBlocking=held&&!!this.prog.equipped.offhand&&!!this.enemy?.active&&!this.menu&&!this.deathOverlay;
 }
 private combatCommand(command:CombatCommand){
  if(this.menu||this.deathOverlay||this.transitioning)return;
  if(command==='target'){
   const near=this.reinforcements.filter(entry=>Math.hypot(entry.actor.x-this.player.x,entry.actor.y-this.player.y)<=125);
   const index=near.findIndex(entry=>entry.actor===this.chosenSupport);
   this.chosenSupport=this.targetCleared?undefined:near[index+1]?.actor;
   this.targetCleared=false;
   if(this.enemy?.active)this.say((near.find(entry=>entry.actor===this.chosenSupport)?.name??this.wildCreature?.name??(this.wild.boss?'Rabbit King':'Target'))+' selected.');
  }else if(command==='clearTarget'){
   this.targetCleared=true;this.held=false;
  }else if(command==='attack')this.enterCombatAbility('basic');
  else if(command==='dodge')this.enterCombatAbility('dodge');
  else if(command!=='block')this.enterCombatAbility(combatProgress(this.prog).loadout[Number(command.slice(-1))-1]);
 }
 private updateCombatHud(now:number){
  const enemy=this.enemy,state=combatProgress(this.prog);
  if(!enemy?.active||Math.hypot(this.player.x-enemy.x,this.player.y-enemy.y)>145||this.menu||this.deathOverlay||this.hutRoom||this.transitioning||
   document.documentElement.dataset.orcEditing==='true'||document.querySelector('.orc-settings[open],dialog[open]')){this.combatHud.hide();return;}
  const mobile=isMobileLayout();
  if(!mobile&&(this.cast||this.resting||(!this.enemyInRange(true)&&!(this.combatOpponent===enemy&&this.inCombat())))){
   this.combatHud.hide();return;
  }
  if(this.combatBlocking&&now>=this.nextGuard){this.nextGuard=now+500;if(!this.exert(.8))this.combatBlocking=false;}
  const skill=level(this.prog.xp.Combat??0),shield=!!this.prog.equipped.offhand;
  const control=(id:AbilityId)=>({label:ability(id).name,available:!abilityIssue(state,id,skill,shield,now,this.wild.stamina??100),cooldown:Math.max(0,Math.ceil(((state.cooldowns[id]??0)-now)/1000))});
  const status=(['guard','rage','warCry','slow','venom','evade'] as const).filter(id=>hasStatus(state,id,now)).map(id=>({guard:'Stance',rage:'Rage',warCry:'Battle Cry',slow:'Slowed',venom:'Poisoned',evade:'Dodging'})[id]).join(' / ');
  const extra=this.reinforcements.find(entry=>entry.actor===this.chosenSupport);
  const target=this.targetCleared?'Target cleared':extra?`${extra.name} · ${extra.health} HP`:`${this.wildCreature?.name??(this.wild.boss?'Rabbit King':this.kingPending()?'Goblin King':this.wild.region===3?'Rabbit':'Enemy')} Lv ${this.enemyRank()} · ${this.enemyHP}/${this.combatEnemyMax()} HP`;
  if(!mobile){this.updateDesktopCombatBar(now,target,status,extra);return;}
  this.combatHud.update(target,status,{ability1:control(state.loadout[0]),ability2:control(state.loadout[1]),ability3:control(state.loadout[2]),dodge:control('dodge'),
   block:{label:'Block',available:shield},target:{label:'Target',available:true},clearTarget:{label:'Clear target',available:!this.targetCleared}},this.combatBlocking);
 }
 private updateDesktopCombatBar(now:number,target:string,status:string,support?:{health:number;maxHealth:number}){
  const state=combatProgress(this.prog),kit=this.combatSheet(),shield=!!this.prog.equipped.offhand;
  const stamina=this.wild.stamina??100,tireless=(this.wild.tirelessUntil??0)>now?.8:1;
  const swing=Math.max(0,this.swingReady-this.time.now),inRange=this.enemyInRange();
  const targetActor=this.selectedCombatTarget();
  const nearby=inRange||this.inCombat();
  const strikeIssue=(id:AbilityId)=>{
   if(!inRange)return this.targetCleared?'Select a target':'Out of range';
   if(id==='bash'&&targetActor&&Math.hypot(targetActor.x-this.player.x,targetActor.y-this.player.y)>50)return 'Move closer';
   if(id==='execute'&&(support?support.health>support.maxHealth*.25:this.enemyHP>this.combatEnemyMax()*.25))return 'Target above 25% HP';
   if(kit.family==='bow'&&id!=='bash'&&state.arrows<1)return 'Needs arrows';
  };
  const abilityControl=(id:AbilityId,command:'ability1'|'ability2'|'ability3'|'dodge'):DesktopCombatControl=>{
   const entry=ability(id),recovery=Math.max(0,(state.cooldowns[id]??0)-now),strikes=entry.coefficient>0;
   const issue=abilityIssue(state,id,kit.stats.level??1,shield,now,stamina);
   return {id:id==='heavy'?'heavy':command,ability:id,label:entry.name,command,shortcut:command,stamina:this.staminaLabel(entry.stamina*tireless),
    issue:issue==='Ability is recovering.'?undefined:issue??(strikes?strikeIssue(id):nearby?undefined:'Out of range'),
    remaining:Math.max(recovery,strikes?swing:0),duration:recovery>=swing?weaponAbilityRecovery(this.prog,kit.family,id):kit.interval};
  };
  const slots=['ability1','ability2','ability3'] as const;
  const equipped=slots.map((slot,index)=>abilityControl(state.loadout[index],slot));
  const cost=this.basicCombatStamina(kit.stamina)*tireless;
  this.combatHud.updateDesktop(target,[status,this.targetCleared?null:this.enemyDifficulty(kit,support)].filter(Boolean).join(" · "),[
   {id:'attack',label:'Attack',command:'attack',shortcut:'interact',stamina:this.staminaLabel(cost),
    issue:strikeIssue('basic')??(stamina<cost?'Not enough stamina':undefined),remaining:swing,duration:kit.interval},
   equipped.find(control=>control.id==='heavy')??{id:'heavy',ability:'heavy',label:ability('heavy').name,stamina:this.staminaLabel(ability('heavy').stamina*tireless),issue:'Not equipped'},
   {id:'block',label:'Block',command:'block',shortcut:'block',stamina:this.staminaLabel(.8*tireless)+'/0.5s',
    issue:!shield?'Equip a shield':stamina<.8*tireless?'Not enough stamina':undefined},
   abilityControl('dodge','dodge'),
   ...equipped.filter(control=>control.id!=='heavy'),
   {id:'target',label:'Target',command:'target',shortcut:'target'},
   {id:'clearTarget',label:'Clear',command:'clearTarget',shortcut:'clearTarget',issue:this.targetCleared?'No target':undefined},
  ],this.combatBlocking,this.combatTelegraphScreenBounds());
 }
 private combatTelegraphScreenBounds(){
  if(!this.bossStrike)return undefined;
  const {point,pattern}=this.bossStrike,camera=this.cameras.main,canvas=this.game.canvas.getBoundingClientRect();
  const origin=camera.getWorldPoint(0,0);
  const scaleX=canvas.width/this.scale.width,scaleY=canvas.height/this.scale.height;
  return {x:canvas.left+(point.x-origin.x)*camera.zoomX*scaleX,y:canvas.top+(point.y-origin.y)*camera.zoomY*scaleY,
   radius:pattern.range*Math.max(camera.zoomX*scaleX,camera.zoomY*scaleY)};
 }
 private staminaLabel(cost:number){return Number(cost.toFixed(1))+' STA';}
 private basicCombatStamina(stamina:number){const skill=this.wild.region===3&&!this.wild.boss?'Hunting':'Combat';return stamina*(1-this.mastery(skill).gather-skillEffect(this.prog,skill,'combat-stamina'));}
 private combatEnemyStats(profile=this.wildCreature?this.currentEnemyProfile(this.wildCreature):undefined):CombatStats{
  return {...profile?.stats,level:this.enemyRank(),armor:(profile?.stats?.armor??0)+(this.wildCreature?.defense??
   (this.kingPending()||this.rabbitKingActive()?0:this.earlyLegacyEnemy().armor))};
 }
 private enemyDifficulty(kit:ReturnType<MainScene['combatSheet']>,support?:{health:number}){
  if(this.wild.region===3&&!this.wildCreature&&!this.rabbitKingActive())return 'Low risk';
  const defense=support?{level:9}:this.combatEnemyStats(),creature=this.wildCreature,profile=creature?enemyProfile(creature.id):undefined;
  const health=Math.max(1,support?.health??this.enemyHP),damage=support?3:creature?.damage??(this.rabbitKingActive()?rabbitKingCombat.damage:this.kingPending()?18:this.earlyLegacyEnemy().damage);
  const interval=support?1850:creature?.attackMs??(this.rabbitKingActive()?1500:this.kingPending()?1100:this.earlyLegacyEnemy().attackMs);
  const timeToDefeat=Math.max(0,health/Math.max(.1,averageStrike(kit.stats,defense,kit.damage,kit.type))-1)*kit.interval;
  const pressure=(timeToDefeat/Math.max(600,interval)+1)*averageStrike(defense,kit.stats,damage,support?undefined:profile?.attack)/Math.max(1,this.wild.health);
  return pressure>=.85?'High risk':pressure>=.35?'Moderate risk':'Low risk';
 }
 private combatAttackDetails(kit:ReturnType<MainScene['combatSheet']>){
  const stats=kit.stats,pct=(value:number)=>Math.round(value*1000)/10+'%';
  const damage=(kit.damage*(1+Math.min(1,stats.power??0))).toFixed(1);
  return kit.damage+' base damage • '+damage+' effective before target defenses • '+(kit.interval/1000).toFixed(2)+' s per swing'+
   (kit.interval===kit.baseInterval?'':' ('+(kit.baseInterval/1000).toFixed(2)+' s base)')+
   ' • '+pct(hitChance(stats,{level:stats.level}))+' accuracy against equal level • '+pct(criticalChance(stats))+' critical ×'+criticalMultiplier(stats).toFixed(2);
 }
 private renderCombatStats(ui:ReturnType<ResponsiveUIManager['openDialog']>){
  const kit=this.combatSheet(),stats=kit.stats,state=combatProgress(this.prog),accuracy=hitChance(stats,{level:stats.level}),crit=criticalChance(stats);
  const dps=kit.damage*(1+Math.min(1,stats.power??0))*accuracy*(1+crit*(criticalMultiplier(stats)-1))/(kit.interval/1000);
  const pct=(x:number)=>Math.round(x*100)+'%';
  ui.note(kit.family+' mastery '+masteryLevel(state.mastery[kit.family])+' • '+kit.range+' range');
  ui.note(this.combatAttackDetails(kit));
  const skill=this.mastery('Combat').speed,meal=this.mealPower('damage');
  const pctBonus=(value:number)=>Math.round(value*1000)/10+'%';
  ui.note('Attack power • Combat '+pctBonus(skill)+' • Food '+pctBonus(meal)+' • Equipment and active abilities '+pctBonus(Math.max(0,(stats.power??0)-skill-meal)));
  ui.note('Accuracy rating '+(stats.accuracy??0).toFixed(1)+' • Haste '+pctBonus(stats.haste??0)+' • Equipped armor '+Math.round(stats.armor??0));
  if(!this.prog.equipped.weapon)ui.note('Gathering axe • improvised attack capped at 6 base damage. Equip a dedicated weapon for combat progression.');
  ui.note(`Accuracy ${pct(accuracy)} • Critical ${pct(crit)} ×${criticalMultiplier(stats).toFixed(2)} • Armor ${Math.round(stats.armor??0)} (${pct(armorMitigation(stats.armor))} mitigation)`);
  ui.note(`Resistance ${(['physical','fire','venom','arcane'] as const).map(type=>type+' '+pct(stats.resistance?.[type]??0)).join(' · ')}`);
  ui.note(`Estimated ${dps.toFixed(1)} DPS against an equal-level unarmored target. Accuracy and armor mitigation depend on the enemy.`);
 }
 private openCombatLoadout(){
  if(this.menu||this.deathOverlay)return;
  const ui=this.responsive.openDialog('Combat loadout',()=>this.closeMenu(),'character');this.menu=ui.token;
  const state=combatProgress(this.prog),rank=level(this.prog.xp.Combat??0);
  this.renderCombatStats(ui);
  const refresh=()=>{this.save();this.closeMenu();this.openCombatLoadout();};
  ui.note(`Arrows ${state.arrows} carried. Basic Attack and Dodge have reserved controls.`);
  ui.row('Fletch arrows','2 carried wood • 12 arrows','Fletch',()=>{
   if(this.player.inventory.wood<2||state.arrows>9987||this.inCombat())return;
   this.player.inventory.wood-=2;state.arrows+=12;refresh();
  },this.player.inventory.wood>=2&&state.arrows<=9987&&!this.inCombat());
  for(const [index,id] of state.loadout.entries()){
   const label=document.createElement('label'),select=document.createElement('select');
   label.textContent=`Ability slot ${index+1} `;
   for(const [key,entry] of Object.entries(combatAbilities)){
    if(key==='basic'||key==='dodge')continue;
    const option=new Option(entry.name+' · Combat '+entry.level,key);
    option.disabled=(rank<entry.level||state.loadout.includes(key as AbilityId))&&id!==key;
    select.add(option);
   }
   select.value=id;
   select.onchange=()=>{const chosen=select.value as AbilityId;if(rank>=ability(chosen).level&&!state.loadout.includes(chosen)){state.loadout[index]=chosen;refresh();}};
   label.append(select);ui.add(label);
  }
  ui.section('chronicle',()=>{
   for(const id of Object.keys(combatAbilities) as AbilityId[]){
    const entry=ability(id);
    ui.note(`${entry.name} • Lv ${entry.level} • ${entry.stamina} stamina • ${entry.cooldown/1000}s recovery${entry.coefficient>0?' • '+Math.round(entry.coefficient*100)+'% weapon damage':''}${entry.duration?' • '+entry.duration/1000+'s effect':''}${entry.shield?' • Requires shield':''}`);
   }
   for(const family of Object.keys(weaponFamilies) as (keyof typeof weaponFamilies)[])ui.note(`${family[0].toUpperCase()+family.slice(1)} mastery ${masteryLevel(state.mastery[family])} • Signature ${ability(weaponFamilies[family].mastery).name}`);
  },'Mastery and abilities');
 }
 private openFactionCommissions(){
  if(this.menu||this.inCombat()||this.deathOverlay||this.wild.region!==4)return;
  const ui=this.responsive.openDialog('Faction commissions',()=>this.closeMenu(),'crafting');this.menu=ui.token;
  const commissions=factionCommissions.filter(row=>this.factionWorld.reputation[row.faction].known);
  const refresh=()=>{this.closeMenu();this.openFactionCommissions();};
  ui.row('Village equipment','Return to the Gear panel','Back',()=>{this.closeMenu();this.openDesktopVillage(6);});
  if(!commissions.length)ui.note('Discover a faction in the world to see its commissions.');
  if(commissions.length)ui.section('crafting',()=>{
   for(const recipe of commissions){
    const {gear,station}=recipe,score=this.factionWorld.reputation[recipe.faction].score;
    const key='commission:'+recipe.id.slice(7);
    const owned=this.prog.owned.includes(gear.id);
    const known=!!this.factionWorld.receipts[key];
    if(!known&&score>=recipe.minimum)this.factionWorld.receipts[key]=true;
    const stage=()=>{
     if(this.prog.owned.includes(gear.id)||this.factionWorld.reputation[recipe.faction].score<recipe.minimum||
      !this.camp.built.includes(station)||level(this.prog.xp[gear.skill]??0)<gear.level)return;
     const storage={...this.camp.storage},materials={...this.wild.materials},loot={...this.wild.wildsLoot};
     for(const {key,quantity} of recipe.costs){
      if(key==='fiber'){
       const id=frontierItem(key);if((loot[id]??0)<quantity)return;loot[id]-=quantity;
      }else if(key==='pelt'||key==='leather'){
       if((materials[key]??0)<quantity)return;materials[key]-=quantity;
      }else if(!spend(storage,{[key]:quantity}))return;
     }
     return {storage,materials,loot};
    };
    ui.row(gear.name,`${factions[recipe.faction].name} ${recipe.minimum} · ${gear.skill} ${gear.level} · ${station==='smith'?'Smithy':'Hut workbench'} · `+
     recipe.costs.map(cost=>`${cost.quantity} ${cost.key==='pelt'?'rabbit pelt':cost.key}`).join(' + ')+(known&&score<recipe.minimum?' · Plan recorded':''),
    owned?'Owned':'Craft commission',()=>{
     if(this.menu!==ui.token)return;
     const staged=stage();if(!staged)return;
     const progression={...this.prog,owned:[...this.prog.owned,gear.id],xp:{...this.prog.xp},tribe:restoreTribe(this.prog.tribe)};
     const before=addSkillXP(progression,gear.skill,30);recordTraining(progression,gear.skill);
     const snapshot=this.captureSave();snapshot.storage=staged.storage;
     snapshot.wild={...this.wild,progression,materials:staged.materials,wildsLoot:staged.loot};
     if(!SaveSystem.save(snapshot)){this.say('Saving unavailable.');return;}
     this.camp.storage=staged.storage;this.wild.materials=staged.materials;this.wild.wildsLoot=staged.loot;this.wild.progression=progression;
     this.skillAdvance(gear.skill,before);this.emitReaction('milestone.skill-crafted');playBeyondEffect(this,'craft');refresh();
    },!!stage(),equipmentArt(gear.id),gear.rarity);
   }
  });
 }
 private renderWarCrafting(ui:ReturnType<ResponsiveUIManager['openDialog']>,refresh:()=>void){
  ui.section('crafting',()=>{
   for(const item of warGear.filter(item=>item.source==='craft')){
    const ready=()=>!this.prog.owned.includes(item.id)&&level(this.prog.xp[item.skill]??0)>=item.level&&
     (!item.iron||this.camp.built.includes('smith'))&&(this.wild.materials?.leather??0)>=item.leather&&
     this.camp.storage.wood>=item.wood&&this.camp.storage.iron>=item.iron;
    ui.row(item.name,`${item.use} • ${item.skill} ${item.level} • ${item.wood} wood, ${item.iron} iron, ${item.leather} leather${item.iron?' • Requires smith':''}`,
     this.prog.owned.includes(item.id)?'Owned':'Craft',()=>{
     if(!ready())return;
     const snapshot=this.captureSave(),stock={...snapshot.storage},materials={...this.wild.materials},progress={...this.prog,owned:[...this.prog.owned,item.id]};
     if(!spend(stock,{wood:item.wood,iron:item.iron}))return;
     materials.leather=(materials.leather??0)-item.leather;
     if(!SaveSystem.save({...snapshot,storage:stock,wild:{...this.wild,materials,progression:progress}})){this.say('Saving unavailable.');return;}
     this.camp.storage=stock;this.wild.materials=materials;this.wild.progression=progress;
     this.xp(item.skill,30);this.emitReaction('milestone.skill-crafted');this.save();playBeyondEffect(this,'craft');refresh();
    },ready(),equipmentArt(item.id),item.rarity);
   }
  },'Art of War equipment');
 }
 private renderWarBestiary(ui:ReturnType<ResponsiveUIManager['openDialog']>,refresh:()=>void){
  const state=combatProgress(this.prog),roster=new Map([...wildCreatures,...frontierCreatures,...frontierBosses].map(creature=>[creature.id,creature.name]));
  roster.set('wilds.creature.rabbit-king','Rabbit King');roster.set('wilds.creature.rabbit','Rabbit');roster.set('wilds.creature.fenrir-the-white-fang','Fenrir the White Fang');
  ui.section('chronicle',()=>{
   for(const [id,name] of roster){
    const record=state.bestiary[id],kills=Math.max(record?.kills??0,this.wild.wildsKills?.[id]??0,id.endsWith('.rabbit')?this.wild.rabbits??0:id.endsWith('.rabbit-king')?this.wild.bossKills??0:0);
    if(!record&&!kills)continue;
    const portrait=beyondPortrait(this,id.split('.').pop()!);
    ui.note(`${name}: ${kills} defeated${record?.bestVariant&&record.bestVariant!=='normal'?' • '+record.bestVariant+' encountered':''}${record?.won?' • '+record.won+' boss victories':''}`,portrait);
    if(kills>=1){
     const profile=enemyProfile(id),pattern=creaturePattern(id),boss=id.split('.').pop()!;
     const first=chooseBossPattern(boss,100,100,0),later=kills>=10?chooseBossPattern(boss,70,100,1):undefined;
     const tactics=[first?.name??pattern?.name??profile.behavior,later?.name,profile.attack&&profile.attack+' damage',profile.stats?.armor&&'Armor penetration helps'].filter(Boolean);
     ui.note(name+' tactics • '+tactics.join(' · '));
    }
    if(kills>=10&&record?.loot.length)ui.note(`${name} spoils • ${record.loot.map(item=>warGearById.get(item)?.name??wildLootName(item)).join(', ')}`);
    const milestone=bestiaryMilestones.find(n=>n<=kills&&!record?.claimed.includes(n));
    if(milestone)ui.row(name+' hunting milestone',`${milestone} defeats`,'Claim',()=>{
     const entry=encounterRecord(state,id,'normal');entry.kills=Math.max(entry.kills,kills);
     const gold=claimHuntingMilestone(state,id,milestone);if(!gold)return;
     this.wild.gold=(this.wild.gold??0)+gold;
     if(!this.save()){this.wild.gold-=gold;entry.claimed.pop();this.say('Saving unavailable.');return;}refresh();
    });
   }
  },isMobileLayout()?undefined:'Bestiary');
 }
 private combatText(x:number,y:number,result:StrikeResult){
  const text=result.outcome==='miss'?'Miss':result.outcome==='dodge'?'Dodge':`${result.outcome==='block'?'Block ':result.critical?'Critical ':result.resisted>0?'Resist ':''}−${result.damage}`;
  const label=this.add.text(x,y-34,text,{fontSize:result.critical?'16px':'12px',color:result.critical?'#ffe07b':result.damage?'#ffb18a':'#d8e1d0'}).setOrigin(.5).setDepth(850);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)this.time.delayedCall(600,()=>label.destroy());
  else this.tweens.add({targets:label,y:label.y-18,alpha:0,duration:630,onComplete:()=>label.destroy()});
 }
 private incomingCombat(damage:number,rank:number,profile?:ReturnType<typeof enemyProfile>,type:DamageType=profile?.attack??'physical',stagger=0,applyHindrance=true){
  const state=combatProgress(this.prog),now=Date.now();
  const outcome=resolveStrike({level:rank,accuracy:profile?.stats?.accuracy},this.combatSheet().stats,{damage,type,stagger,evading:hasStatus(state,'evade',now)});
  this.wild.health=Math.max(0,this.wild.health-outcome.damage);
  if(outcome.stagger)this.swingReady=Math.max(this.swingReady,this.time.now+outcome.stagger);
  if(applyHindrance&&outcome.outcome==='hit'&&profile?.hindrance)setCombatStatus(state,profile.hindrance,now,4200);
  this.combatText(this.player.x,this.player.y,outcome);
  return outcome;
 }
 private enemyRank(){return this.wildCreature?Math.min(99,Math.max(1,this.wildCreature.tier*8-7)):this.rabbitKingActive()?rabbitKingCombat.level:this.kingPending()?16:1;}
 private enterCombatAbility(id:AbilityId){
  if(this.menu||this.deathOverlay||this.transitioning||this.hutRoom||this.cast||this.resting)return;
  if(id==='basic'){if(this.enemyInRange())this.beginCombatStrike('basic');return;}
  const state=combatProgress(this.prog),now=Date.now(),entry=ability(id),loadout=this.combatSheet();
  const issue=abilityIssue(state,id,loadout.stats.level??1,!!this.prog.equipped.offhand,now,this.wild.stamina??100);
  if(issue){this.say(issue);return;}
  if(entry.coefficient>0){
   const target=this.selectedCombatTarget();
   if(!target||!this.enemyInRange()){this.say('Requires a target within weapon range.');return;}
   const support=this.reinforcements.find(entry=>entry.actor===target);
   if(id==='execute'&&(support?support.health>support.maxHealth*.25:this.enemyHP>this.combatEnemyMax()*.25)){this.say('Execute requires a target at or below 25% health.');return;}
   this.beginCombatStrike(id);
   return;
  }
  if(!this.enemy?.active||(!this.inCombat()&&!this.enemyInRange())){this.say('Requires a nearby enemy.');return;}
  if(!this.exert(entry.stamina))return;
  state.cooldowns[id]=now+entry.cooldown;
  if(id==='dodge'){
   setCombatStatus(state,'evade',now,entry.duration??0);
   for(let step=0;step<8;step++){
    const x=this.player.x+this.combatFacing.x*4,y=this.player.y+this.combatFacing.y*4;
    if(x<22||x>338||y<108||y>484||frontierBlocked(this.wild.region,x,y)||this.trees.some(t=>t.active&&t.kind!=='food'&&Math.hypot(x-t.x,y-t.y)<11))break;
    this.player.setPosition(x,y).setDepth(y);
   }
  }else if(id==='wind'){
   const cap=this.foodCaps().stamina;this.wild.stamina=Math.min(cap,(this.wild.stamina??cap)+cap*.25);
  }else if(id==='stance'||id==='cry'||id==='rage'){
   setCombatStatus(state,id==='stance'?'guard':id==='cry'?'warCry':'rage',now,entry.duration??0);
  }
  this.say(entry.name);this.save();
 }
 private earlyLegacyEnemy(){return this.wild.region===3?earlyLegacyCombat.rabbit:this.wild.region===2?earlyLegacyCombat.goblin:earlyLegacyCombat.bandit;}
 private rabbitKingActive(){return this.wild.region===3&&!!this.wild.boss;}
 private combatEnemyMax(){return this.wildCreature?.hp??(this.rabbitKingActive()?rabbitKingCombat.health:this.kingPending()?300:this.earlyLegacyEnemy().health);}
 private beginCombatStrike(id:AbilityId){
  const enemy=this.selectedCombatTarget(),now=Date.now(),loadout=this.combatSheet(),entry=ability(id),state=combatProgress(this.prog);
  if(!enemy||!this.enemyInRange()||this.time.now<this.swingReady)return;
  if(id==='bash'&&(Math.hypot(enemy.x-this.player.x,enemy.y-this.player.y)>50||!this.creatureContact(enemy))){this.say('Move closer to use Shield Bash.');return;}
  const needsArrow=loadout.family==='bow'&&id!=='bash';
  if(needsArrow&&state.arrows<1){if(!this.held||this.time.now>=this.swingReady+750)this.say('Craft arrows in the combat loadout.');this.swingReady=this.time.now+900;return;}
  const stamina=id==='basic'?this.basicCombatStamina(loadout.stamina):entry.stamina;
  if(!this.exert(stamina)){this.swingReady=this.time.now+650;return;}
  this.swingReady=this.time.now+loadout.interval;
  if(id!=='basic')state.cooldowns[id]=now+weaponAbilityRecovery(this.prog,loadout.family,id);
  const delta={x:enemy.x-this.player.x,y:enemy.y-this.player.y},length=Math.hypot(delta.x,delta.y);
  if(length)this.combatFacing={x:delta.x/length,y:delta.y/length};
  this.player.swing(enemy.x,enemy.y,needsArrow?'fish':loadout.family==='warhammer'?'club':'axe',Math.min(750,loadout.interval));
  this.markCombat();
  if(needsArrow){state.arrows--;this.launchCombatArrow(enemy,loadout,id);this.save();}
  else{
   const count=entry.targets??1;
   const candidates=count>1?targetsInArc(this.player,this.combatFacing,[enemy,...[this.enemy,...this.reinforcements.map(entry=>entry.actor)].filter((actor):actor is Phaser.GameObjects.Sprite=>!!actor&&actor!==enemy)],
     loadout.range,id==='cleave'?Math.max(loadout.arc,108):loadout.arc,count):[enemy];
   for(const actor of candidates)if(this.creatureContact(actor))this.resolveCombatStrike(actor,loadout,id);
  }
 }
 private launchCombatArrow(enemy:Phaser.GameObjects.Sprite,loadout:ReturnType<MainScene['combatSheet']>,id:AbilityId){
  const region=this.wild.region,origin={x:this.player.x,y:this.player.y},facing=this.combatFacing;
  const arrow=this.add.rectangle(origin.x,origin.y-15,12,2,0xf4d598).setDepth(854).setRotation(Math.atan2(facing.y,facing.x));
  const start=this.time.now;
  const timer=this.time.addEvent({delay:16,loop:true,callback:()=>{
   const distance=(this.time.now-start)*.40;
   const x=origin.x+facing.x*distance,y=origin.y+facing.y*distance;
   const blocked=this.wild.region!==region||!enemy.active||this.deathOverlay||distance>loadout.range+10||frontierBlocked(region,x,y);
   const contact=!blocked&&Math.hypot(x-enemy.x,y-enemy.y)<=13&&frontierLineClear(region,origin.x,origin.y,x,y);
   if(blocked||contact){timer.remove();arrow.destroy();if(contact)this.resolveCombatStrike(enemy,loadout,id);return;}
   arrow.setPosition(x,y-15);
  }});
 }
 private resolveCombatStrike(enemy:Phaser.GameObjects.Sprite,loadout:ReturnType<MainScene['combatSheet']>,id:AbilityId){
  if(!enemy.active)return;
  const support=this.reinforcements.find(entry=>entry.actor===enemy);
  if(support){
   const entry=ability(id),result=resolveStrike(loadout.stats,{level:9},{damage:loadout.damage,coefficient:entry.coefficient,stagger:entry.stagger,type:loadout.type});
   this.combatText(enemy.x,enemy.y,result);support.health-=result.damage;
   if(result.healing)this.wild.health=Math.min(this.foodCaps().health,this.wild.health+result.healing);
   if(result.stagger&&support.contact){support.contact=0;support.mark?.destroy();support.mark=undefined;this.creaturePose(enemy).cancelAttack();}
   if(result.damage&&support.health>0)this.creaturePose(enemy).hit();
   if(support.health<=0){support.mark?.destroy();this.retireCreature(enemy);this.reinforcements=this.reinforcements.filter(entry=>entry!==support);if(this.chosenSupport===enemy)this.chosenSupport=undefined;}
   this.save();return;
  }
  if(this.enemy!==enemy)return;
  const entry=ability(id),profile=this.wildCreature?this.currentEnemyProfile(this.wildCreature):undefined;
  const stats=this.combatEnemyStats(profile);
  const result=resolveStrike(loadout.stats,stats,{damage:loadout.damage,coefficient:entry.coefficient,stagger:entry.stagger,type:loadout.type});
  this.combatText(enemy.x,enemy.y,result);
  if(!result.damage){this.save();return;}
  this.strikeFamily=loadout.family;
  if(result.healing)this.wild.health=Math.min(this.foodCaps().health,this.wild.health+result.healing);
  if(id==='hamstring')this.enemySlowUntil=this.time.now+(entry.duration??0);
  const boss=!!(this.wildCreature&&isFrontierCreature(this.wildCreature)&&this.wildCreature.boss)||this.rabbitKingActive();
  if(result.stagger){
   this.attackAt=Math.max(this.attackAt,this.time.now+result.stagger);
   if(id==='bash'&&!boss&&this.hitAt){this.hitAt=0;this.cancelBossStrike();this.creaturePose(enemy).cancelAttack();}
  }
  if(this.wildCreature)this.strikeWildCreature(result);
  else this.strikeLegacyCreature(result);
 }
 private showCombatEffect(effect:AdvancedCombatEffect,x:number,y:number,flip=false){
  const sprite=spawnAdvancedCombatEffect(this,effect,x,y,flip);
  if(sprite)this.trackCombatArt(sprite);
 }
 private moveFrontierCreature(e:Phaser.GameObjects.Sprite,c:FrontierCreature,delta:number){
  const route=this.creatureRoutes.get(e)!;
  if(this.recoverCreature(e,route))return;
  const p=this.player,now=this.time.now,dx=p.x-e.x,dy=p.y-e.y,distance=Math.hypot(dx,dy);
  const profile=enemyProfile(c.id),flee=c.behavior==='flee',home=Math.hypot(route.home.x-e.x,route.home.y-e.y);
  const clear=this.creatureContact(e,profile.behavior==='ranged');
  const reach=c.boss?c.reach:Math.max(c.reach,profile.reach);
  const pose=this.creaturePose(e);
  if(this.hitAt&&now>=this.hitAt){
   this.hitAt=0;
   const special=this.bossContact(e,c.damage,this.enemyRank());
   const landed=special??(distance<=reach+5&&clear);
   if(landed&&special===undefined){
    this.markCombat();
    this.incomingCombat(c.damage,this.enemyRank(),profile);
   }
   pose.contact();
   const cue=frontierContactCues[c.id];
   if(cue?.sound)playBeyondEffect(this,cue.sound);
   if(cue?.ground)this.showCombatEffect(cue.ground,e.x,e.y);
   if(landed&&cue?.hit)this.showCombatEffect(cue.hit,p.x,p.y,dx<0);
   if(landed&&this.wild.health<=0){this.die(c.name);return;}
  }
  if(this.hitAt)return;
  if(c.boss)this.bossReinforcements(e,c.id);
  const engaged=this.creatureWillEngage(c)&&route.canPursue(e,now)&&distance<c.detect&&(c.behavior!=='ambush'||distance<c.detect*.66||this.enemyHP<c.hp)&&home<profile.leash;
  if(!flee&&(profile.behavior!=='passive'||this.enemyHP<c.hp)&&engaged&&clear&&distance<=reach&&now>=this.attackAt){
   if(!c.boss||!this.telegraphBoss(e,c.id)){
    const pattern=creaturePattern(c.id);
    if(pattern)this.telegraphStrike(e,pattern);
    else this.hitAt=now+Math.max(c.windup,profile.windup);
    this.attackAt=Math.max(this.attackAt,now+c.attackMs,this.hitAt+profile.recovery);
   }
   this.markCombat();
   pose.attack(p,this.hitAt-now,!!this.bossStrike);
   return;
  }
  const retreat=profile.behavior==='ranged'&&engaged&&distance<reach*.40;
  const toward=engaged&&(flee||retreat||distance>reach*.8||!clear)&&(profile.behavior!=='passive'||this.enemyHP<c.hp);
  const returning=!engaged&&home>3;
  if(!toward&&!returning){pose.idle();return;}
  const speed=Math.min(delta,50)/1000*c.speed*(returning?.55:1)*(this.enemySlowUntil>now?.64:1);
  const point=toward&&(flee||retreat)?route.evade(e,p,speed):route.move(e,returning?route.home:p,speed,now,returning);
  if(!point||(point.x===e.x&&point.y===e.y)){pose.idle();return;}
  pose.move(point,delta,returning?'walk':flee?'flee':'run');
 }
 private cancelWorldAction(){
  this.held=false;this.heldGather=undefined;this.heldFish=undefined;
  this.gatherEpoch++;
  this.finishCampRest();this.cancelFishing();
 }
 private gatherEpoch=0;
 private heldGather?:Tree;
 private heldFish?:{region:number;x:number;y:number;readyAt:number;started:boolean;fromDocks:boolean};
 private releaseHeldAction(completed=false){
  const spot=this.heldFish;
  this.held=false;this.heldGather=undefined;this.heldFish=undefined;
  if(completed&&spot&&!spot.started&&!this.cast&&!this.menu&&!this.inCombat()&&!this.deathOverlay&&!this.transitioning&&
   spot.region===this.wild.region&&Math.hypot(this.player.x-spot.x,this.player.y-spot.y)<2){
   if(spot.fromDocks)this.openVenue('Docks');else this.riverMenu();
  }
 }
 private repeatLevel(skill:Skill){return ['Woodcutting','Mining','Fishing'].includes(skill)&&level(this.prog.xp[skill]??0)>=5;}
 private startHeldAction(){
  if(this.held)return;
  this.held=true;this.heldGather=undefined;this.heldFish=undefined;if(this.cast&&!this.repeatLevel("Fishing")){this.reelFish();return;}
  if(!this.menu&&!this.inCombat()&&!this.resting&&!this.transitioning){
   const action=this.contextAction(),tree=this.nearTree();
   if(tree&&(action==='CHOP'||action==='MINE')&&this.unlocked(tree)&&this.repeatLevel(tree.kind==='wood'?'Woodcutting':'Mining'))this.heldGather=tree;
   if((action==='FISH'||action.startsWith('NET')||action==='DOCKS')&&this.repeatLevel('Fishing')&&this.wild.fishingPole){
    this.heldFish={region:this.wild.region,x:this.player.x,y:this.player.y,readyAt:this.time.now+350,started:!!this.cast,fromDocks:action==='DOCKS'};
    return;
   }
  }
  this.act();
 }
 private tickHeldGathering(){
  if(!this.held||this.menu||this.deathOverlay||this.inCombat()||this.transitioning||this.resting||
    document.hidden||document.querySelector('dialog[open],.orc-settings[open]')){this.heldGather=undefined;this.heldFish=undefined;return;}
  const tree=this.heldGather;
  if(tree){
   if(!tree.active||this.nearTree()!==tree||!this.unlocked(tree)||this.contextAction()!==nodes[tree.kind].action||
     (this.wild.stamina??100)<this.gatherStamina(tree)){this.heldGather=undefined;return;}
   if(!this.player.gatheringBusy&&this.time.now-this.lastChop>=this.gatherDelay(tree))this.act();
  }
  const spot=this.heldFish;
  if(spot){
   if(spot.region!==this.wild.region||Math.hypot(spot.x-this.player.x,spot.y-this.player.y)>=2||!this.wild.fishingPole){
    this.heldFish=undefined;return;
   }
   if(this.cast&&fishingPhase(Date.now(),this.cast.bite,this.cast.end)==='hooked')this.reelFish();
   else if(!this.cast&&this.time.now>=spot.readyAt&&!this.player.gatheringBusy&&this.time.now-this.lastChop>=1000){
    if((this.wild.stamina??100)<2){this.heldFish=undefined;return;}
    spot.started=true;
    this.fish(false);
    if(!this.cast)this.heldFish=undefined;
   }
  }
 }
 private gatherStamina(t:Tree){return (t.kind==='wood'?1:t.kind==='stone'?1.5:t.kind==='iron'?2:.5)*(this.prog.equipped.hands==='gloves'?.95:1);}
 private act(){if(this.transitioning||this.deathOverlay)return;if(this.cast&&!this.enemyInRange())return;if(this.resting){this.finishCampRest();return;}if(this.menu||this.player.gatheringBusy&&!this.enemyInRange())return;const action=this.contextAction();if(action==='SETTLEMENT'){const site=this.settlementAction();if(site)this.openSettlement(site);return;}if(action==='ENTER BUILDING'){this.enterVillageDoor();return;}if(action==='GATE'){this.toggleVillageGate();return;}if(this.hutRoom){if(action==='LEAVE HUT'||action==='LEAVE BUILDING')this.leaveHut();else if(action==='REST')this.hutRestMenu();else if(action==='WORK STATION'&&this.hutRoom.building)this.manageBuilding(this.hutRoom.building);else if(action==='COOKBOOK')this.openCookbook();else if(action==='STORAGE')this.openInventory(true,2,true);return;}if(action==='TALK TO URGA'){this.talkUrga();return;}if(action==='NOTICE BOARD'){this.openCampaign();return;}if(action==='VILLAGE WELL'){this.agriculture();return;}if(action==='INSPECT'){this.inspectNarrativeDiscovery();return;}if(action==='EXPLORE'){this.exploreFrontier();return;}if(action==='CHALLENGE'){this.challengeFrontier();return;}if(action==='CHALLENGE FENRIR'){this.challengeFenrir();return;}if(action==='CHALLENGE RABBIT KING'){this.challengeRabbit();return;}if(action==='ENTER BOG'){this.transitioning=true;this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const cam=this.cameras.main;cam.once('camerafadeoutcomplete',()=>{this.enterRegion(10);this.player.setPosition(25,260);this.transitionLock=true;this.save();cam.once('camerafadeincomplete',()=>{this.transitioning=false;this.input.keyboard?.resetKeys();});cam.fadeIn(180,0,0,0);});cam.fadeOut(180,0,0,0);return;}if(this.wild.region===RIVERHAVEN){if(action==='TALK')this.talkNpc();else {const v=this.nearVenue();if(v)this.openVenue(v.name);}return;}const building=this.nearProduction();if(building&&action===this.buildingLabel(building.b)){this.manageBuilding(building.b);return;}if(action==='CAMPFIRE'){this.campfireMenu();return;}if(action==='MANAGE FARM'){this.agriculture(this.nearFarm());return;}if(action==='TALK'){this.talkNpc();return;}if(action==='HOLY GRENADE'){this.throwHoly();return;}if(action==='STORAGE'){this.openInventory(true,2);return;}if(action==='DEPOSIT'){const items=resources.filter(r=>this.player.inventory[r]>0).map(r=>`+${this.player.inventory[r]} ${r}`);this.wild.deposited=(this.wild.deposited??0)+this.player.inventory.wood;this.camp.deposit(this.player);this.say(items.length?`Deposited: ${items.join(" • ")}`:"Nothing to deposit.");this.save();return;}if(action==='FISH'||action.startsWith('NET')){this.riverMenu();return;}if(['ATTACK','HUNT','LEARN','OPEN CHEST','WATER','SIP'].includes(action)&&this.wildAction(action))return;const h=action==='ENTER HUT'?this.nearHut():undefined;if(h){this.openHut(h.i,h.h);return;}const t=this.nearTree();if(!t||!this.unlocked(t)||this.time.now-this.lastChop<this.gatherDelay(t))return;if(!this.exert(this.gatherStamina(t)))return;this.lastChop=this.time.now;const duration=this.gatherDelay(t);const gatherEpoch=this.gatherEpoch;const strikeDamage=t.kind==='food'?1:damage(this.tool(t),t.hp);const region=this.wild.region;this.player.swing(t.x,t.y,t.kind==='wood'?'axe':t.kind==='food'?(t.crop?'harvest':'gather'):'pickaxe',duration);this.time.delayedCall(duration*.5,()=>{if(gatherEpoch!==this.gatherEpoch||this.inCombat()||this.deathOverlay||this.wild.pendingDeath||this.wild.region!==region||!this.trees.includes(t)||!t.active||this.resourceDistance(t)>=43||this.menu)return;this.player.impact(t.x,t.y,t.kind==='wood'?0xb48a50:t.kind==='food'?0x83b34e:t.kind==='iron'?0xd9d6bb:0xa3a39a,0);const effect=t.kind==='wood'?'chop':t.kind==='stone'||t.kind==='iron'?'mine':undefined;if(!effect||!playBeyondEffect(this,effect))this.player.gatherSound(t.kind);let reward=t.chop(strikeDamage);if(reward&&t.kind==='food'&&!t.crop)reward+=skillBonusUnit(this.prog,'Foraging','yield');if(reward&&t.kind!=='food')reward+=extraUnit(this.mastery(t.kind==='wood'?'Woodcutting':'Mining').gather);if(reward&&this.mealPower('gatherYield')&&extraUnit(this.mealPower('gatherYield')))reward++;this.player.inventory[t.kind]+=reward;if(reward){recordGathered(this.prog,t.kind,reward);const source=this.frontierSources.get(t);if(source){this.gainFrontier(source.id,1);recordSideQuestEvent(this.wild.sideQuests!,sideQuestRegistry,'frontier.'+source.id);if(source.rare&&Math.random()<.035)this.gainFrontier(source.rare,1);}this.deferredReaction=undefined;if(t.kind==='wood')this.emitReaction('first-tree');if(t.kind==='food'){this.emitReaction('gather-food');if(!source){this.harvestIngredient(t.crop?'crop:potato':'berries');this.harvestIngredient('herbs');}else if(source.ingredient&&!(frontierForage[source.ingredient] as readonly string[]).includes(source.id))this.harvestIngredient(source.ingredient);}if(t.kind==='wood'||t.kind==='stone'||t.kind==='iron')queueReaction(this.wild.narrativeEvents!,t.kind==='wood'?'gather-wood':t.kind==='stone'?'gather-stone':'gather-iron',Date.now());if(t.kind==='food'&&!t.crop){this.xp('Foraging',source?24+fieldTrainingXP(this.prog,'Foraging','frontier',source.level):16);this.skillDiscovery({skill:'Foraging',activity:'forage',region,source:source?.id??'food'});}else if(t.crop){this.xp('Farming',12);this.skillDiscovery({skill:'Farming',activity:'harvest',region,source:'potato'});}if(t.kind==='wood'){this.xp('Woodcutting',10+fieldTrainingXP(this.prog,'Woodcutting','timber',this.player.axeLevel));this.skillDiscovery({skill:'Woodcutting',activity:'harvest',region,source:'wood',toolLevel:this.player.axeLevel});if(Math.random()<1/250)this.discover('Ancient Oak Seed');}else if(t.kind!=='food'){this.xp('Mining',t.kind==='iron'?30+fieldTrainingXP(this.prog,'Mining','iron',this.player.pickaxeLevel):15);this.skillDiscovery({skill:'Mining',activity:'harvest',region,source:t.kind,toolLevel:this.player.pickaxeLevel});if(Math.random()<1/500)this.discover('Forgotten Miner Journal');}if(t.kind==='wood')this.wild.trees=(this.wild.trees??0)+1;this.wild.respawns[`${this.wild.region}:${t.x}:${t.y}`]=Date.now()+t.respawn;this.story.data.harvests[t.kind]+=reward;if(source)this.say('Gathered '+source.name,{title:source.name,detail:'+1 field material',icon:'icon-bag.png',itemArt:itemArt(frontierItem(source.id))??itemArt(t.kind)});const text=this.add.text(t.x,t.y-40,`+${reward} ${t.kind}`,{fontSize:'13px',color:'#fff1a5'}).setOrigin(.5).setDepth(850);this.tweens.add({targets:text,y:t.y-70,alpha:0,duration:800,onComplete:()=>text.destroy()});this.save();}});}
 private refreshBuildings(){this.villageRoofs.forEach(r=>r.image.destroy());this.villageRoofs=[];this.villageDoorTargets.forEach(r=>r.destroy());this.villageDoorTargets=[];this.drawVillageGates();this.defences.forEach(o=>o.destroy());this.defences=villageDefences(this,this.camp.built.includes('fortress'));this.defences.forEach(o=>o.setVisible(this.wild.region===4));this.villageDetails?.destroy();this.villageDetails=villageGround(this,this.story.data.fire,this.story.data.huts,this.story.data.hall,this.camp.built.includes('fortress'),this.camp.built);this.villageDetails.setVisible(this.wild.region===4);this.farmLayoutDirty=true;this.wild.huts??=[];while(this.wild.huts.length<this.story.data.huts)this.wild.huts.push(1);this.story.data.hutLevels=this.wild.huts.slice();this.camp.hutSprite.setTexture(this.story.data.huts?this.hutTexture(0):this.story.data.fire?encampmentShelter(this):'ruins').setOrigin(.5,1);this.camp.hutSprite.setInteractive().off('pointerdown').on('pointerdown',()=>this.openHut(0,this.camp.hutSprite));this.extraHuts.forEach(h=>h.destroy());this.extraHuts=this.wild.huts.slice(1,13).map((_,i)=>{const site=hutPlot(i+1);const h=this.add.sprite(site.x,site.y,this.hutTexture(i+1)).setOrigin(.5,1).setDepth(site.y);h.setInteractive().on('pointerdown',()=>this.openHut(i+1,h));return h;});this.fire.setTexture(this.story.data.fire?'fire':'stump');this.structures.forEach(t=>t.destroy());this.structures=this.camp.built.filter(b=>b!=='hut'&&b!=='chest').map((b,i)=>{const {x,y}=villageProductionPlots[b as Exclude<Building,'hut'|'chest'>];return this.add.sprite(x,y,b==='yard'?'mill':b==='barracks'?'hut3':b==='fortress'?'hut5':b).setOrigin(.5,1).setDepth(y).setInteractive().on('pointerdown',()=>{const h=this.structures[i];if(this.wild.region===4&&Phaser.Math.Distance.Between(this.player.x,this.player.y,h.x,h.y)<85){this.manageBuilding(b);}});});if(this.story.data.huts>0)this.villageRoofs.push(modularVillageBuilding(this,this.camp.hutSprite,'hut',this.wild.huts?.[0]??1));this.extraHuts.forEach((h,i)=>this.villageRoofs.push(modularVillageBuilding(this,h,'hut',this.wild.huts?.[i+1]??1)));const buildingIds=this.camp.built.filter(b=>b!=='hut'&&b!=='chest');this.structures.forEach((h,i)=>this.villageRoofs.push(modularVillageBuilding(this,h,buildingIds[i])));this.villageRoofs.forEach(r=>r.image.setVisible(this.wild.region===4));this.installDoorTargets();this.camp.stockSprite.setTexture(this.hasChest()?'chest':'stockpile').setInteractive().off('pointerdown').on('pointerdown',()=>{if(this.nearCamp()&&this.hasChest())this.openInventory(true,2);});this.fire.setInteractive().off('pointerdown').on('pointerdown',()=>{if(this.wild.region===4&&Phaser.Math.Distance.Between(this.player.x,this.player.y,360,410)<55)this.campfireMenu();});if(this.camp.built.includes('farm')&&!this.farmAdded){this.farmAdded=true;this.trees.push(new Tree(this,325,605,'food',true),new Tree(this,395,605,'food',true));if(this.homeTrees.length)this.homeTrees=this.trees.slice();}if(this.player&&this.homeTrees.length&&this.wild.region===4&&!this.hutRoom){const pos=safeVillagePosition(this.player.x,this.player.y,(x,y)=>this.villageCollision(x,y));this.player.setPosition(pos.x,pos.y);}}
 private constructionFilter='all';
 private renderConstruction(ui:ReturnType<ResponsiveUIManager['openDialog']>,refresh:()=>void){
  const filters=document.createElement('select');filters.className='orc-building-filter';filters.setAttribute('aria-label','Construction status');
  for(const label of ['All','Available','Locked','Constructed','Upgradeable'])filters.add(new Option(label,label.toLowerCase()));
  filters.value=this.constructionFilter;ui.add(filters);
  const cards:HTMLElement[]=[];
  const d=this.story.data,w=this.wild,stock=this.camp.storage;
  const hasMaterials=(cost:Partial<Stock>)=>resources.every(key=>stock[key]>=(cost[key]??0));
  const entry=(label:string,purpose:string,built:boolean,cost:Partial<Stock>,requirements:string[],action:()=>void,options:{levels?:string;upgrade?:boolean;art?:string;manage?:boolean}={})=>{
   const affordable=hasMaterials(cost),ready=!requirements.length&&affordable,upgrade=!!options.upgrade;
   const state=built?(upgrade?'Upgradeable':'Constructed'):ready?'Available':'Locked';
   const materials=resources.filter(key=>cost[key]).map(key=>stock[key]+' / '+cost[key]+' '+key).join(' · ');
   const needs=(!built||upgrade)?[...requirements,...(!affordable?['Need more stored materials']:[])]:[];
   const description=[state,purpose,options.levels,materials?'Stored / required: '+materials:undefined,'No skill minimum',...needs].filter(Boolean).join(' • ');
   const enabled=options.manage||((!built||upgrade)&&ready);
   const node=ui.row(label,description,options.manage?'Manage':upgrade?'Upgrade':built?'Built':ready?'Build':'Locked',()=>{
    if(this.menu!==ui.token)return;
    action();if(!options.manage)refresh();
   },enabled,options.art);
   node.dataset.buildingStatus=built?'constructed'+(upgrade?' upgradeable':''):state.toLowerCase();cards.push(node);
  };
  const build=(b:Building)=>{
   if(b==='hall'){if(!this.story.hall(stock))return;}
   else if(b==='hut'){if(d.huts>=13||!this.story.hut(stock))return;}
   else if(this.camp.built.includes(b)||!spend(stock,buildings[b]))return;
   if(!this.camp.built.includes(b))this.camp.built.push(b);
   if(b!=='hut'&&b!=='hall'&&b!=='chest'&&extraUnit(this.mastery('Construction').build))stock.wood++;
   this.xp('Construction',100);this.refreshBuildings();this.responsive.notify({title:'Construction complete',detail:this.buildingLabel(b),icon:'icon-build.png'});
  };
  const names:Record<Building,string>={chest:'Wooden Chest',hut:'Hut',stockpile:'Stockpile',yard:'Lumber Yard',mill:'Lumber Mill',quarry:'Quarry',farm:'Farm',tower:'Watchtower',barracks:'Barracks',smith:'Smithy',hall:'Great Hall',fortress:'Fortress'};
  const otherPurposes:Partial<Record<Building,string>>={hut:'Houses returning villagers.',hall:'Expands housing and unlocks later buildings.',tower:'A watch post overlooking Blackroot.',barracks:'A gathering place for the village guard.'};
  for(const b of Object.keys(buildings) as Building[]){
   const art=b==='hut'?uiArt('icon-build.png'):undefined;
   const built=b==='hut'?d.huts>0:b==='hall'?d.hall>0:b==='chest'?this.hasChest():this.camp.built.includes(b);
   const tier=b==='hall'?d.hall:b==='yard'?w.yardLevel??1:b==='mill'?w.millLevel??1:0;
   const upgrade=built&&(b==='hall'?tier<5:b==='yard'||b==='mill'?tier<10:false);
   const yardPrice=b==='yard'?yardCatalogueUpgradeCosts[tier-1]:undefined;
   const cost=b==='hut'?hutCost(d.huts):b==='hall'?hallCosts[tier]??{}:upgrade?yardPrice??lumberUpgradeCost(tier):buildings[b];
   const requirements=b==='hall'?d.urga?[]:['Recruit Urga']:b==='hut'?d.fire?[]:['Restore the campfire']:
    !built&&!d.hall&&!['chest','yard','quarry','tower'].includes(b)?['Restore the Great Hall']:[];
   const purpose=desktopBuildingBenefits[b]??otherPurposes[b]??'Supports village development.';
   const yardWorkshop=upgrade&&b==='yard'&&!yardPrice;
   if(!built||b!=='hut')entry(names[b],purpose,built,cost,requirements,()=>{
    if(yardWorkshop){this.closeMenu();this.lumber('yard');return;}
    if(upgrade&&b!=='hall'){
     if(!spend(stock,cost))return;
     if(b==='yard')w.yardLevel=tier+1;else w.millLevel=tier+1;
     this.xp('Construction',100);return;
    }
    build(b);
   },{upgrade,manage:yardWorkshop,art,levels:upgrade||tier?('Level '+tier+' / '+(b==='hall'?5:10)):undefined});
   if(b==='hut'&&built){
    const nearby=this.nearHut(),rank=w.huts?.[nearby?.i??0]??1;
    entry(names[b],purpose,true,hutUpgrades[rank-1]??{},requirements,()=>{if(!nearby){this.say('Approach a hut to manage its upgrade.');return;}this.closeMenu();this.openHut(nearby.i,nearby.h);},
     {upgrade:w.huts?.some(rank=>rank<5),manage:true,art,levels:'Levels 1–5 • '+d.huts+' / 13 plots built • Upgrade at each hut.'});
    if(d.huts<13)entry('Additional hut',purpose,false,buildings.hut,requirements,()=>build('hut'),{art});
   }
  }
  if(!d.fire)entry('Campfire','Rest and regain health and stamina.',false,campfireCost,[],()=>{this.restoreCampfire();});
  else entry('Campfire','Rest and regain health and stamina.',true,{},[],()=>{this.closeMenu();this.campfireMenu();},{manage:true});
  const agriculture=()=>{this.closeMenu();this.agriculture();};
  const extras=[
   ['Small farm plot','Four planting spaces.',!!w.farmPlots?.length,agricultureCosts.plot,[],(w.farmPlots?.length??0)<40],
   ['Village well','Stores water for Gruk and the farm.',!!w.well,agricultureCosts.well,[],false],
   ['Irrigation','Uses well water when planting crops.',!!w.irrigation,agricultureCosts.irrigation,w.well?[]:['Build the well'],false],
   ['Granary','Sends harvested food directly into storage.',!!w.granary,agricultureCosts.granary,[],false],
  ] as const;
  for(const [label,purpose,built,cost,needs,upgrade] of extras)
   entry(label,purpose,built,cost,[...needs],agriculture,{manage:true,upgrade:built&&upgrade});
  const update=()=>{this.constructionFilter=filters.value;if(isMobileLayout())for(const card of cards)
   card.hidden=filters.value!=='all'&&!card.dataset.buildingStatus?.split(' ').includes(filters.value);};
  filters.addEventListener('change',update);update();
 }
 private openMenu(){if(this.deathOverlay||this.menu||this.wild.region!==4)return;this.finishCampRest();this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const destinations:DesktopDestination[]=['village','construction','village','village','crafting','skills','crafting','chronicle'];const title=['Tools','Buildings','Workers','Village','Crafting','Skills','Equipment','Chronicle'][this.page];const ui=this.responsive.openDialog(isMobileLayout()&&this.page===3?'Story':title,()=>{this.menuAnchor=undefined;this.closeMenu();},destinations[this.page],this.page===7);this.menu=ui.token;const refresh=()=>{this.save();this.closeMenu();this.openMenu();};const affordable=(cost:Partial<Record<Resource,number>>)=>resources.every(r=>this.camp.storage[r]>=(cost[r]??0));const costs=(cost:Partial<Record<Resource,number>>)=>this.desktopCost(cost);const row=(name:string,detail:string,label:string,fn:()=>void,enabled=true,art?:string)=>ui.row(name,detail,label,()=>{fn();refresh();},enabled,art);ui.note(resources.map(r=>`${r}: ${this.camp.storage[r]}`).join(' • '));ui.tabs(['Tools','Build','Workers','Story','Craft','Skills','Gear','Log'],this.page,i=>{this.page=i;refresh();});this.progressionMenu(ui,refresh);
 if(this.page===4){ui.section('cookbook-link',()=>ui.row('Blackroot Cookbook','Prepare meals, discover recipes and browse ingredients','Open cookbook',()=>{this.closeMenu();this.openCookbook();}));const cost={iron:75,wood:100};const unlocked=this.player.pickaxeLevel>=11;ui.note('Craft equipment using deposited materials.');for(const [i,name,skill,lv,cost] of [[1,'Leather waterskin','Leatherworking',1,5],[2,'Reinforced waterskin','Leatherworking',10,10],[3,'Iron canteen','Smithing',15,20],[4,'Blackroot canteen','Smithing',35,40]] as const){const owned=this.wild.waterTier??0;const ready=owned===i-1&&level(this.prog.xp[skill]??0)>=lv&&(i<=2?(this.wild.materials?.leather??0)>=cost:this.camp.storage.iron>=cost);row(name,`${skill} Lv ${lv} • ${cost} ${i<=2?'leather':'iron'}${!isMobileLayout()?` · Available ${i<=2?this.wild.materials?.leather??0:this.camp.storage.iron} · ${skill} level ${level(this.prog.xp[skill]??0)}${owned<i-1?' · Requires the previous vessel':''}`:''}`,owned>=i?'Owned':'Craft',()=>{if(!ready)return;if(i<=2)this.wild.materials!.leather-=cost;else this.camp.storage.iron-=cost;this.wild.waterTier=i;this.save();},ready);}row('Fishing Pole',costs({wood:75})+' • Riverbend fishing',this.wild.fishingPole?'Owned':'Craft',()=>{if(!this.wild.fishingPole&&spend(this.camp.storage,{wood:75})){this.wild.fishingPole=true;this.responsive.notify({title:'Fishing pole crafted',icon:'icon-fish.png',itemArt:itemArt('fishing-pole')});}},!this.wild.fishingPole&&affordable({wood:75}),itemArt('fishing-pole'));row('Fishing Net',isMobileLayout()?'250 wood + 10 leather • Fishing level 10':costs({wood:250})+` • 10 leather (${this.wild.materials?.leather??0} carried) • Fishing level 10 • Requires a fishing pole`,this.wild.fishingNet?'Owned':'Upgrade',()=>{if(this.wild.fishingPole&&!this.wild.fishingNet&&level(this.prog.xp.Fishing??0)>=10&&(this.wild.materials?.leather??0)>=10&&spend(this.camp.storage,{wood:250})){this.wild.materials!.leather-=10;this.wild.fishingNet=true;}},!!this.wild.fishingPole&&!this.wild.fishingNet&&level(this.prog.xp.Fishing??0)>=10&&(this.wild.materials?.leather??0)>=10&&affordable({wood:250}));const m=this.wild.materials??={};ui.note(`Rabbit pelts: ${m.pelt??0} • Leather: ${m.leather??0}`);row('Leather','4 rabbit pelts + 2 carried water'+(isMobileLayout()?'':` · Available ${m.pelt??0} pelts and ${this.wild.water} water`),'Process',()=>{if((m.pelt??0)>=4&&this.wild.water>=2){m.pelt-=saveMaterial(4,this.mastery('Leatherworking').craft);this.wild.water-=2;m.leather=(m.leather??0)+1;this.xp('Leatherworking',10);}},(m.pelt??0)>=4&&this.wild.water>=2,itemArt('leather'));row('Iron Bucket',this.wild.bucket?'Owned • Collect water at Riverbend':unlocked?costs(cost)+' • Collect 5 water per use':'Requires pickaxe level 11',this.wild.bucket?'Owned':'Craft',()=>{if(!this.wild.bucket&&unlocked&&spend(this.camp.storage,cost)){this.wild.bucket=true;this.say('Iron bucket crafted!');}},!this.wild.bucket&&unlocked&&affordable(cost));}
 if(this.page===0){if(this.wild.tireless)ui.row('Tireless Swing','Recover 3 stamina/sec • 5 minute buff','Rest',()=>{this.closeMenu();this.startCampRest(true);});(['axeLevel','pickaxeLevel'] as const).forEach((tool,i)=>{const l=this.player[tool],cost=l===0?firstPickaxeCost:toolCost(l);row(i?'Pickaxe':'Axe',`${l?toolName(l)+' (Lv '+l+') • '+(i?`${hitsRequired(l,nodes.stone.hp)} hits/stone, ${hitsRequired(l,nodes.iron.hp)} hits/iron`:`${hitsRequired(l,nodes.wood.hp)} hits/tree`)+(l<70?` → ${i?hitsRequired(l+1,nodes.stone.hp)+' hits/stone':hitsRequired(l+1,nodes.wood.hp)+' hits/tree'} next level`:''):'Locked'} • ${cost?resources.filter(r=>cost[r]).map(r=>`${r}: ${this.camp.storage[r]}/${cost[r]}`).join(' • '):'Maximum level'}`,l?'Upgrade':'Buy',()=>{UpgradeSystem.buy(this.player,this.camp,tool);},!!cost&&affordable(cost));if(cost)resources.filter(r=>cost[r]).forEach(r=>ui.progress(`${i?'Pickaxe':'Axe'} — ${r}`,this.camp.storage[r],cost[r]!));});row('Tireless Swing','Axe level 10 • 5000 wood + 1000 stone',this.wild.tireless?'Unlocked':'Unlock',()=>{if(spend(this.camp.storage,{wood:5000,stone:1000}))this.wild.tireless=true;},!this.wild.tireless&&this.player.axeLevel>=10&&affordable({wood:5000,stone:1000}));}
 if(this.page===1)this.renderConstruction(ui,refresh); if(this.page===2)this.renderResidents(ui,refresh);
 if(this.page===3){if(this.story.data.urga)ui.row('Urga','Speak with your first companion','Talk',()=>{this.closeMenu();this.talkUrga();});if((this.wild.rabbitDeaths??0)>=5&&!this.wild.grenade&&!this.wild.grenadeUsed&&!this.wild.bossKills)ui.row('King Smarthur','A wandering paladin has arrived.','Talk',()=>{this.closeMenu();this.smarthur();});const d=this.story.data;ui.row('Campfire rest','Regain health and stamina until you stop','Rest',()=>{this.closeMenu();this.startCampRest();},d.fire);ui.note(`Population ${this.villagePopulation()} / ${this.story.capacity}`);ui.row('Campfire',this.fireObjective(),d.fire?'Restored':'Restore',()=>{if(this.restoreCampfire())refresh();},!d.fire&&affordable(campfireCost));row(`Housing (${d.huts} huts)`,costText(hutCost(d.huts)),'Build hut',()=>{if(this.story.hut(this.camp.storage)){this.emitReaction('building-built');this.xp('Construction',100);if(!this.camp.built.includes('hut'))this.camp.built.push('hut');}this.refreshBuildings();},d.fire&&d.huts<13&&affordable(hutCost(d.huts)));ui.row('Welcome Urga',this.urgaObjective(),d.urga?'Returned':'Find Urga',()=>{this.closeMenu();this.openUrgaRecruitment();},!d.urga);row('Great Hall',d.hall===5?'Maximum level':costText(hallCosts[d.hall]),'Upgrade',()=>{if(this.story.hall(this.camp.storage)){if(!this.camp.built.includes('hall'))this.camp.built.push('hall');this.responsive.notify({title:'Great Hall upgraded',detail:'Level '+d.hall,icon:'icon-build.png'});}this.refreshBuildings();},d.hall<5&&affordable(hallCosts[d.hall]));ui.note(d.entries[d.entries.length-1]??'Blackroot burned. Gruk has returned.');ui.row('Campaign','New story milestones and rewards','Open',()=>{this.closeMenu();this.openCampaign();});ui.row('Main quest','','View quest',()=>{this.closeMenu();this.openQuest();});}}


 private get kitchen() {
  return this.wild.culinary??=restoreCulinary(undefined);
 }
 private mealPower(type:FoodEffect) {
  return this.wild.culinary?foodPower(this.wild.culinary,type):0;
 }
 private foodCaps() {
  return this.wild.culinary?culinaryCaps(this.wild.culinary):{health:100,stamina:100};
 }
 private kitchenStock():KitchenPack {
  return {
   state:this.kitchen,food:this.player.inventory.food,wood:this.camp.storage.wood,water:this.wild.water,gold:this.wild.gold??0,
   fish:this.wild.fishBag??{},loot:this.wild.wildsLoot??{},health:this.wild.health,stamina:this.wild.stamina??100,
   hunger:this.wild.hunger,thirst:this.wild.thirst,
  };
 }
 private cookingFacts():KitchenFacts {
  return {level:level(this.prog.xp.Cooking??0),regions:this.wild.discovered,quest:this.wild.quest??0,
   met:this.npcState.met,kills:this.wild.wildsKills??{},caught:this.wild.fishCaught??{}};
 }
 private harvestIngredient(ingredient:Ingredient,amount=1) {
  const produce=this.kitchen.produce;
  produce[ingredient]=Math.min(Number.MAX_SAFE_INTEGER,(produce[ingredient]??0)+amount);
 }
 private saveKitchen(pack:KitchenPack,xp=0) {
  const baseline=this.prog,previous=level(baseline.xp.Cooking??0);
  const progression=xp?{...baseline,xp:{...baseline.xp},tribe:restoreTribe(baseline.tribe)}:baseline;
  if(xp){addSkillXP(progression,'Cooking',xp);recordTraining(progression,'Cooking');}
  const snapshot=this.captureSave();
  snapshot.inventory={...snapshot.inventory,food:pack.food};
  snapshot.storage={...snapshot.storage,wood:pack.wood};
  snapshot.wild={...snapshot.wild,culinary:pack.state,progression,fishBag:pack.fish,wildsLoot:pack.loot,gold:pack.gold,
   water:pack.water,health:pack.health,stamina:pack.stamina,hunger:pack.hunger,thirst:pack.thirst};
  if(this.resetting||!SaveSystem.save(snapshot)){this.saveFailed=true;return false;}
  this.saveFailed=false;
  this.camp.storage=snapshot.storage;
  this.player.inventory=snapshot.inventory;
  Object.assign(this.wild,snapshot.wild);
  this.skillAdvance('Cooking',previous);
  return true;
 }
 private openCookbook(page:CookbookPage='recipes',venue?:string) {
  if(this.menu||this.deathOverlay||this.transitioning)return;
  if(this.cast||this.resting){this.say('Finish fishing or resting before opening the cookbook.');return;}
  this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();
  const ui=this.responsive.openDialog(venue?venue+' Recipe Folios':'Blackroot Cookbook',()=>{
   this.closeMenu();
   if(venue)this.openVenue(venue,true);
  },'cookbook');
  this.menu=ui.token;
  const read=()=>({
   pack:this.kitchenStock(),facts:this.cookingFacts(),venue,
   station:this.wild.region===4&&(this.hutRoom?.building==='hall'?roomAction(this.player.x,this.player.y,'hall')==='COOKBOOK':!this.hutRoom&&this.story.data.fire&&this.atVillageFeature(villageCommons.fire,55)),
   blocked:this.menu!==ui.token||this.inCombat()||!!this.deathOverlay||!!this.cast||!!this.resting,
  });
  const failure='Saving unavailable. No ingredients, servings or gold spent.';
  ui.add(cookbook({
   read,
   prepare:(recipe,experiment)=>{
    const {pack,facts,station,blocked}=read(), result=prepareRecipe(recipe,pack,facts,station,blocked,experiment);
    if(!result.ok)return result.reason;
    if(!this.saveKitchen(result.pack,result.xp))return failure;
    this.emitReaction('milestone.skill-cooked');
    this.say('Prepared '+recipe.name,{title:experiment?'Recipe discovered':'Meal prepared',detail:result.count+' × '+recipe.name,icon:'menus/skill-cooking.png',rarity:recipe.rarity});
    return 'Packed '+result.count+' × '+recipe.name+'.';
   },
   eat:recipe=>{
    const {pack,blocked}=read(), result=consumeMeal(recipe,pack,Date.now(),blocked);
    if(!result.ok)return result.reason;
    if(!this.saveKitchen(result.pack))return failure;
    if(recipe.effect)playBeyondEffect(this,'buff');
    if(result.legacy)this.responsive.notify({title:'Culinary legacy earned',detail:'+1 maximum '+recipe.legacy,rarity:recipe.rarity,icon:'menus/skill-cooking.png'});
    return 'Ate '+recipe.name+'.'+(result.legacy?' Permanent bonus earned.':'');
   },
   buy:recipe=>{
    const {pack,blocked}=read();
    if(!venue||blocked||this.wild.region!==RIVERHAVEN)return 'Recipe folios are sold at the merchant.';
    const result=purchaseRecipe(recipe,pack,venue);
    if(!result)return 'This recipe cannot be bought right now.';
    if(!this.saveKitchen(result))return failure;
    this.responsive.notify({title:'Recipe discovered',detail:recipe.name,icon:'icon-story.png',rarity:recipe.rarity});
    return 'Added '+recipe.name+' to the cookbook.';
   },
  },page));
 }

 private openDesktopShortcut(shortcut:Shortcut) {
  if(this.menu||this.deathOverlay)return;
  this.finishCampRest();if(this.cast){this.cancelFishing();}
  switch(shortcut){
   case 'inventory':
    if(this.hasChest())this.openInventory(false,1);else this.say('Build the wooden chest to unlock inventory.');
    break;
   case 'character':this.openCharacter();break;
   case 'skills':this.openCharacter(2);break;
   case 'quests':this.openDesktopQuests();break;
   case 'crafting':this.openDesktopVillage(4);break;
   case 'construction':this.openDesktopVillage(1);break;
   case 'chronicle':this.openDesktopVillage(7);break;
   case 'ability1':case 'ability2':case 'ability3':case 'dodge':case 'target':case 'clearTarget':this.combatCommand(shortcut);break;
  }
 }
 private openDesktopVillage(page:number) {
  if(this.menu||this.deathOverlay)return;
  if(this.wild.region!==4){this.say('Village management is available in Blackroot.');return;}
  this.finishCampRest();this.cancelFishing();
  this.page=page;
  this.openMenu();
 }
 private openDesktopQuests(tab=0) {
  if(this.menu||this.deathOverlay||this.resting||this.cast)return;
  this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();
  const ui=this.responsive.openDialog('Quest journal',()=>this.closeMenu(),'quests',true);
  this.menu=ui.token;
  ui.tabs(['Campaign','Side quests','Story archive'],tab,i=>{this.closeMenu();this.openDesktopQuests(i);});
  if(tab===0)ui.row('Factions','Discovered settlements and standings','Open factions',()=>{this.closeMenu();this.openFactions();});
  if(tab===2){
   for(const entry of this.story.data.entries)ui.note(entry);
   if(!this.story.data.entries.length)ui.note('The story has only just begun.');
   return;
  }
  if(tab===1){
   this.renderFrontierContracts(ui,()=>{this.closeMenu();this.openDesktopQuests(1);});
   const active=sideQuestRegistry.filter(quest=>this.wild.sideQuests?.[quest.id]&&!quest.id.startsWith('frontier.'));
   if(!active.length)ui.note('No side quests recorded.');
   for(const quest of active){
    const state=this.wild.sideQuests![quest.id];
    ui.section('quest-entry',()=>{
     ui.note(state.status==='claimed'?'Completed':state.status==='complete'?'Ready to report':desktopSideQuests[quest.id][1]);
     for(const objective of quest.objectives)ui.progress('Progress',state.counts[objective.id]??0,objective.target);
    },desktopSideQuests[quest.id][0]);
   }
   return;
  }
  const q=this.wild.quest??0,info=this.questInfo();
  ui.section('quest-list',()=>{
   info.names.forEach((name,i)=>ui.section('quest-entry',()=>{
    ui.note(i<q?'Completed':i===q?info.goals[i]:'Locked');
    if(i===q){
     const opening=campaignOpening(campaignNarratives[i],this.campaignNarrativeContext());
     if(opening)ui.note(opening);
    }
   },name));
  },'The Ashes of Blackroot');
  ui.row('Campaign milestones','View progress, rewards and available claims','Open',()=>{this.closeMenu();this.openCampaign();});
 }
 private desktopCost(cost:Partial<Record<Resource,number>>) {
  const description=costText(cost);
  if(isMobileLayout())return description;
  const available=resources.filter(resource=>cost[resource]).map(resource=>this.camp.storage[resource]+' '+resource);
  return description+(available.length?' · Stored '+available.join(', '):'');
 }
 private equipmentDetails(item:typeof gear[number]) {
  const bonuses:Record<string,string>={battleaxe:'Two-handed',shield:'20% block chance',sword:'5% critical chance',gloves:'5% less gathering stamina'};
  const description='Armor '+item.armor+(bonuses[item.id]?' • '+bonuses[item.id]:'')+('use' in item?' • '+item.use:'');
  if(item.slot!=='weapon'&&isMobileLayout())return description;
  const equipped=this.prog.equipped[item.slot]===item.id;
  if(item.slot==='weapon'){
   const equippedCopy={...this.prog,equipped:{...this.prog.equipped}};equip(equippedCopy,item.id);if(equipped)equippedCopy.equipped.weapon=item.id;const preview=this.combatSheet(equippedCopy);
   const current=this.combatSheet().damage;
   return this.combatAttackDetails(preview)+' • '+description+' • '+(equipped?'Equipped':'Current base damage '+current);
  }
  const current=gear.find(g=>g.id===this.prog.equipped[item.slot]);
  return description+' • '+(equipped?'Equipped':current?'Current slot armor '+current.armor:'Empty slot');
 }
 private renderEquipmentSlots(ui:ReturnType<ResponsiveUIManager['openDialog']>, slots:string[][], refresh:()=>void, inventory=false) {
  const desktop=!isMobileLayout();
  ui.section('equipment',()=>{
   if(desktop||!inventory)ui.characterPortrait();
   ui.slots(slots.map(([id,label])=>{
    const item=gear.find(g=>g.id===this.prog.equipped[id]);
    return {id,label,item:item?.name??'Empty',description:item?this.equipmentDetails(item):'No item equipped',rarity:item?.name.match(/\[(\w+)\]/)?.[1],
     art:item?equipmentArt(item.id)??(desktop&&id==='weapon'?uiArt('icon-attack.png'):undefined):undefined};
   }),this.selectedSlot,id=>{this.selectedSlot=id;refresh();});
  });
 }
 private renderSkills(ui:ReturnType<ResponsiveUIManager['openDialog']>, village=false) {
  const desktop=!isMobileLayout();
  if(!village&&this.wild.region===4)ui.row('Village work orders','Spend stored supplies on specialist training.','Open orders',()=>{this.closeMenu();this.openDesktopVillage(5);});
  const render=()=>{
   for(const skill of skills){
    const xp=this.prog.xp[skill]??0, current=level(xp);
    const draw=()=>{
     ui.note(`${skill} • Level ${current}/99 • ${masteryRank(current)}`);
     ui.note(masteryText(skill,current));if(['Woodcutting','Mining','Fishing'].includes(skill))ui.note(current>=5?'Continuous gathering unlocked • hold the action button.':'Level 5 unlocks continuous gathering.');
     if(current<99&&skill!=='Foraging'&&skill!=='Stewardship')ui.note('Next level: '+masteryText(skill,current+1));
     ui.progress(village?'XP':`${skill} XP`,xp,current===99?maxSkillXP:threshold(current+1));
     ui.note(current===99?'Maximum level':(threshold(current+1)-xp).toLocaleString()+' XP to next level');
     const next=skillMilestones.filter(entry=>entry.skill===skill&&entry.level>current).sort((a,b)=>a.level-b.level)[0];
     if(next)ui.note('Next unlock at level '+next.level+': '+next.label);
     const nextOrder=workOrders.find(order=>order.skill===skill&&(order.level??1)>current);
     if(nextOrder)ui.note('Village work order at level '+nextOrder.level+': '+nextOrder.label);
     const claimed=this.prog.tribe?.claimed??[];
     const available=challenges.filter(challenge=>challenge.skill===skill&&!claimed.includes(challenge.id));
     const challenge=available[0];
     const grandmaster=grandmasters.find(entry=>entry.skill===skill)!;
     if(challenge){
      const progress=challenge.objectives.map(objective=>criterionProgress(this.prog,skill,objective,this.wild.discovered.length));
      const label=progress.map(row=>row.label+' '+Math.min(row.current,row.target)+'/'+row.target).join(' · ');
      const ready=progress.every(row=>row.current>=row.target);
      if(ready)ui.row(challenge.tier,label,'Claim',()=>{if(this.claimMastery(challenge.id))this.closeMenu();});
      else ui.note(challenge.tier+' · '+label);
     }else if(!claimed.includes(grandmaster.id)){
      if(current===99)ui.row(grandmaster.title,'Level 99 and all challenges claimed','Claim',()=>{if(this.claimMastery(grandmaster.id))this.closeMenu();});
      else ui.note('Grandmaster: reach level 99.');
     }else ui.note('Grandmaster title: '+grandmaster.title);
     const gearForSkill=specialistGear.filter(item=>item.skill===skill&&this.prog.owned.includes(item.id));
     if(gearForSkill.length)ui.note(gearForSkill.map(item=>item.name+(this.prog.equipped[item.slot]===item.id?' (equipped)':' (owned)')).join(' · '));
     if(!desktop)return;
     const unlocks:Partial<Record<Skill,string>>={
      Fishing:'Level 10 unlocks the fishing net recipe with a pole and leather. New species become eligible as Fishing advances.',
      Leatherworking:'Waterskins at levels 1 and 10.',
      Smithing:'Canteens at levels 15 and 35.',
      Cooking:'20: extra common servings · 40: save firewood · 60: save provisions · 80: extra advanced servings · 99: mythical meals.',
      Farming:'Carrot 5 · Turnip 10 · Wheat 15 · Cabbage 20 · Pumpkin 35.',
     };
     if(unlocks[skill])ui.note(unlocks[skill]!);
    };
    if(desktop)ui.section('skill',draw);else draw();
   }
  };
  if(village)this.renderSkillOrders(ui);
  if(desktop)ui.section('skills',render);else render();
 }
 private renderSkillOrders(ui:ReturnType<ResponsiveUIManager['openDialog']>){
  ui.section('crafting',()=>{
   const bestOrders=workOrders.filter(order=>level(this.prog.xp[order.skill]??0)>=(order.level??1));
   for(const order of bestOrders.filter(candidate=>!bestOrders.some(other=>other.skill===candidate.skill&&(other.level??1)>(candidate.level??1)))){
    const unitCost=workOrderCost(this.prog,order,1);
    const description=resources.filter(resource=>unitCost[resource]).map(resource=>unitCost[resource]+' '+resource).join(' + ');
    const eligible=this.hasChest()&&(!order.facility||this.camp.built.includes(order.facility));
    const canPay=(batch:number)=>eligible&&resources.every(resource=>this.camp.storage[resource]>=(unitCost[resource]??0)*batch);
    for(const batch of [1,10,100]){
     if(batch>1&&!canPay(batch))continue;
     const detail=batch===1?description+' consumed · '+order.xp+' base XP · '+this.workOrderOwner(order)+
      (!eligible?' · Requires '+(this.hasChest()?order.facility:'storage chest'):!canPay(1)?' · Deposit the listed supplies':''):
      batch+' orders at the same cost and XP per order';
     ui.row(order.label,detail,batch===1?'Complete':'Complete ×'+batch,()=>{
      if(this.completeWorkOrder(order,batch)){this.closeMenu();this.openDesktopVillage(5);}
     },canPay(batch));
    }
   }
  },'Village work orders');
 }
 private selectedSpecialty:Skill='Woodcutting';
 private renderSpecialists(ui:ReturnType<ResponsiveUIManager['openDialog']>,refresh:()=>void){
  ui.section('crafting',()=>{
   const select=document.createElement('select');
   select.setAttribute('aria-label','Specialist equipment skill');
   for(const skill of skills)select.add(new Option(skill,skill));
   select.value=this.selectedSpecialty;
   select.onchange=()=>{this.selectedSpecialty=select.value as Skill;refresh();};
   ui.add(select);
   for(const item of specialistGear.filter(row=>row.skill===this.selectedSpecialty)){
    const route=item.acquisition;
    if(!route)continue;
    const effects=Object.entries(item.modifiers).map(([effect,amount])=>
     effect==='recruit-cost'?Math.round(50*amount)+' base food off regular hires':`+${Math.round(amount*100)}% ${effect}`).join(', ');
    const gearDetail=item.skill+' level '+item.level+' · '+effects;
    if(this.prog.owned.includes(item.id)){ui.note(item.name+' · '+gearDetail+' · Owned');continue;}
    if(route.kind==='discovery'){
     const find=rareDiscoveries.find(row=>row.id===route.discoveryId)!;
     ui.note(item.name+' · '+gearDetail+' · Rare find: '+find.name);
    }else if(route.kind==='accomplishment'){
     const ready=!!masteryClaim(this.prog,item.id,this.wild.discovered.length);
     ui.row(item.name,gearDetail+' · '+route.crossSkill+' level '+route.crossLevel+' · '+route.regions+' regions discovered','Claim',()=>{
      if(this.claimMastery(item.id))refresh();
     },ready);
    }else{
     const build=()=>stageSpecialistRecipe(this.prog,item.id,this.camp.built,this.camp.storage,this.wild.wildsLoot??{});
     const cost=resources.filter(resource=>route.stock[resource]).map(resource=>route.stock[resource]+' '+resource).join(' + ');
     ui.row(item.name,gearDetail+' · Requires '+route.facility+' and '+route.craftSkill+' level '+route.craftLevel+
      ' · '+cost+' + '+route.quantity+' '+wildLootName(route.material),'Craft',()=>{
      const staged=build();
      if(staged&&this.commitSkillProgress(staged.progression,staged.storage,staged.loot)){
       this.say('Crafted: '+item.name);refresh();
      }
     },!!build());
    }
   }
  },'Specialist equipment');
 }
 private renderMasteryChronicle(ui:ReturnType<ResponsiveUIManager['openDialog']>){
  const state=this.prog.tribe;
  const regions=this.wild.discovered.length;
  const completed=achievements.filter(row=>requirementsMet(this.prog,row.skill,row.objectives,regions));
  ui.section('chronicle',()=>{
   ui.progress('Skill achievements',completed.length,achievements.length);
   for(const skill of skills){
    const earned=completed.filter(row=>row.skill===skill);
    if(earned.length)ui.note(skill+' · '+earned.length+' milestones · latest: '+earned.at(-1)!.label);
   }
   for(const discovery of rareDiscoveries.filter(row=>row.chronicle!==false)){
    if(state?.discoveries.includes(discovery.id))ui.itemNote(discovery.name+' · '+wildLootName(discovery.itemId),itemArt(discovery.itemId));
    else ui.note(discovery.skill+' · Undiscovered '+discovery.rarity.toLowerCase()+' find');
   }
   const claimed=challenges.filter(row=>state?.claimed.includes(row.id));
   ui.progress('Mastery challenges claimed',claimed.length,challenges.length);
   for(const row of claimed)ui.note(row.skill+' · '+row.tier+' · '+(row.reward.kind==='title'?row.reward.title:'Reward claimed'));
   for(const item of specialistGear)ui.note(item.name+' · '+(this.prog.owned.includes(item.id)?'Discovered':'Undiscovered'));
   ui.progress('Grandmaster titles',grandmasters.filter(row=>state?.claimed.includes(row.id)).length,grandmasters.length);
   for(const row of grandmasters.filter(row=>state?.claimed.includes(row.id)))ui.note(row.title);
  },'Masters of the Tribe');
 }
 private renderDesktopInventory(ui:ReturnType<ResponsiveUIManager['openDialog']>, viewGear:(slot:string)=>void) {
  const items:InventoryItem[]=resources.map(resource=>({
   name:resource[0].toUpperCase()+resource.slice(1),category:'Supplies',
   count:this.player.inventory[resource],description:`Stored in Blackroot: ${this.camp.storage[resource]}`,art:itemArt(resource)??uiArt(`icon-${resource}.png`),
  }));
  items.push(
   {name:'Water',category:'Supplies',count:this.wild.water??0,description:'Drink to restore thirst.',art:itemArt('water')},
   {name:'Rabbit pelts',category:'Supplies',count:this.wild.materials?.pelt??0,description:'Process into leather at the crafting table.',art:itemArt('pelt')},
   {name:'Leather',category:'Supplies',count:this.wild.materials?.leather??0,description:'Material for equipment and waterskins.',art:itemArt('leather')},
   {name:'Axe',category:'Tools',description:'Level '+this.player.axeLevel+' • Woodcutting tool. Improvised combat damage caps at 6.',art:itemArt('axe')},
  );
  if(this.player.pickaxeLevel)items.push({name:'Pickaxe',category:'Tools',description:'Level '+this.player.pickaxeLevel,art:itemArt('pickaxe')});
  if(this.wild.bucket)items.push({name:'Iron Bucket',category:'Tools',description:'Carry water.',art:uiArt('icon-drink.png')});
  if(this.wild.fishingPole)items.push({name:'Fishing Pole',category:'Tools',description:'Cast at fishing spots.',art:itemArt('fishing-pole')});
  if(this.wild.fishingNet)items.push({name:'Fishing Net',category:'Tools',description:'Set at fishing spots for passive fishing.',art:uiArt('icon-fish.png')});
  if(this.wild.grenade)items.push({name:'Holy Hand Grenade of Black Rock',category:'Loot',count:1,description:'Approach the Rabbit King.',art:uiArt('icon-attack.png')});
  if(this.wild.tireless)ui.note('Tireless Swing • unlocked');
  for(const [id,count] of Object.entries(this.wild.wildsLoot??{})){
   if(count>0)items.push({name:wildLootName(id),category:'Loot',count,description:'Recovered in the Wilds.',art:itemArt(id)??uiArt('icon-bag.png')});
  }
  for(const f of fish){
   const count=this.wild.fishBag?.[f.id]??0;
   if(count>0)items.push({name:f.name,category:'Fish',count,rarity:f.rarity,description:f.fact,fish:f.frame});
  }
  for(const item of gear){
   if(!this.prog.owned.includes(item.id))continue;
   const equipped=this.prog.equipped[item.slot]===item.id;
   items.push({name:item.name,category:'Gear',rarity:item.name.match(/\[(\w+)\]/)?.[1],
    description:`${equipped?'Equipped':'Owned'} · ${this.equipmentDetails(item)}`,art:equipmentArt(item.id)??uiArt(item.slot==='weapon'?'icon-attack.png':'icon-bag.png'),
    view:()=>viewGear(item.slot)});
  }
  ui.add(desktopInventory(items,()=>{this.closeMenu();this.fishJournal();}));
 }
 private hasChest(){return this.camp.built.includes('chest')||this.camp.built.includes('stockpile');}
 private openCharacter(tab=0){
  if(this.menu||this.deathOverlay||this.resting||this.cast)return;
  this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();
  const ui=this.responsive.openDialog(!isMobileLayout()&&tab===2?'Skills':'Gruk',()=>this.closeMenu(),tab===2?'skills':'character');this.menu=ui.token;
  const refresh=(next=tab)=>{this.closeMenu();this.openCharacter(next);};
  ui.tabs(['Overview','Equipment','Skills'],tab,i=>refresh(i));
  const p=this.prog;
  if(tab===0){
   ui.section('overview',()=>{
   ui.characterPortrait();ui.note('Gruk • Blackroot clan');this.renderCombatStats(ui);
   const caps=this.foodCaps();const meters=[ui.progress('Health',Math.ceil(this.wild.health),caps.health),ui.progress('Stamina',Math.ceil(this.wild.stamina??100),caps.stamina),ui.progress('Food',Math.ceil(this.wild.hunger),100),ui.progress('Water',Math.ceil(this.wild.thirst),100)];const updateMeters=()=>{const values=[this.wild.health,this.wild.stamina??100,this.wild.hunger,this.wild.thirst];const limits=this.foodCaps();meters.forEach((update,i)=>update(Math.ceil(values[i]),i===0?limits.health:i===1?limits.stamina:100));};this.events.on('update',updateMeters);ui.token.once('destroy',()=>this.events.off('update',updateMeters));
   ui.note(`Armor ${armor(p)} • Weapon damage ${this.combatSheet().damage}`);
   ui.note(`Era ${p.era}: ${['Age of Ashes','Age of Settlement','Age of Iron'][p.era-1]}`);
   ui.note(`Axe level ${this.player.axeLevel} • Pickaxe ${this.player.pickaxeLevel?'level '+this.player.pickaxeLevel:'not owned'}`);
   });
   ui.row('Blackroot Cookbook','Browse recipes or eat a packed meal','Open cookbook',()=>{this.closeMenu();this.openCookbook('meals');});
   ui.row('Combat loadout','Attributes, abilities, mastery and ammunition','Open loadout',()=>{this.closeMenu();this.openCombatLoadout();});
  }else if(tab===1){
   ui.note(`Armor ${armor(p)} • Weapon damage ${this.combatSheet().damage}`);
   const slots=[['head','Head'],['chest','Chest'],['hands','Hands'],['legs','Legs'],['feet','Feet'],['waist','Waist'],['weapon','Main hand'],['offhand','Off hand'],['ring','Ring'],['necklace','Necklace'],['trinket','Trinket']];
   this.renderEquipmentSlots(ui,slots,()=>refresh());
   const available=gear.filter(g=>g.slot===this.selectedSlot&&p.owned.includes(g.id));
   if(!available.length)ui.note('No compatible gear owned. Craft equipment in Village > Gear.');
   for(const g of available){const on=p.equipped[g.slot]===g.id;ui.row(g.name,this.equipmentDetails(g),on?'Unequip':'Equip',()=>{equip(p,g.id);this.save();refresh();},true,equipmentArt(g.id),g.name.match(/\[(\w+)\]/)?.[1]);}
   ui.note(`Tools: Axe level ${this.player.axeLevel} • Pickaxe ${this.player.pickaxeLevel?'level '+this.player.pickaxeLevel:'not owned'} • Fishing pole ${this.wild.fishingPole?'owned':'not owned'} • Net ${this.wild.fishingNet?'owned':'not owned'} • Bucket ${this.wild.bucket?'owned':'not owned'}`);
  }else{
   this.renderSkills(ui);
  }
 }
 private storageAccess(localStockpile:boolean){
  if(this.hutRoom)return localStockpile&&this.hutRoom.building==='stockpile'&&roomAction(this.player.x,this.player.y,'stockpile')==='STORAGE';
  return this.nearCamp()||(localStockpile&&this.nearProduction()?.b==='stockpile');
 }
 private openInventory(storage=false,tab=0,localStockpile=false){if(this.menu||this.deathOverlay||this.resting||!this.hasChest())return;if(storage&&!this.storageAccess(localStockpile))return;this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const ui=this.responsive.openDialog(storage?'Wooden Chest':!isMobileLayout()&&tab===1?'Inventory':'Gruk',()=>this.closeMenu(),'inventory');this.menu=ui.token;const p=this.prog;const refresh=(next=tab)=>{this.save();this.closeMenu();this.openInventory(storage,next,localStockpile);};ui.tabs(storage?['Character','Inventory','Storage']:['Character','Inventory'],tab,i=>refresh(i));if(tab===0){ui.note(`Armor ${armor(p)} • Weapon damage ${this.combatSheet().damage}`);const slots=[['head','Head'],['chest','Chest'],['hands','Hands'],['legs','Legs'],['feet','Feet'],['waist','Waist'],['weapon','Main hand'],['offhand','Off hand'],['ring','Ring'],['necklace','Necklace'],['trinket','Trinket']];this.renderEquipmentSlots(ui,slots,()=>refresh(),true);const available=gear.filter(g=>g.slot===this.selectedSlot&&p.owned.includes(g.id));if(!available.length)ui.note('No compatible gear owned. Craft equipment in Village → Gear.');for(const g of available){const on=p.equipped[g.slot]===g.id;ui.row(g.name,this.equipmentDetails(g),on?'Unequip':'Equip',()=>{equip(p,g.id);refresh();},true,equipmentArt(g.id),g.name.match(/\[(\w+)\]/)?.[1]);}}else if(tab===1){ui.row('Packed meals','Browse and consume crafted food','Open cookbook',()=>{this.closeMenu();this.openCookbook('meals');});if(!isMobileLayout()){this.renderDesktopInventory(ui,slot=>{this.selectedSlot=slot;refresh(0);});return;}ui.note('Carried resources');for(const [id,count] of Object.entries(this.wild.wildsLoot??{})){if(count>0)ui.itemNote(wildLootName(id)+': '+count,itemArt(id));}const carriedFish=fish.filter(f=>(this.wild.fishBag?.[f.id]??0)>0);ui.note(`Carried fish: ${carriedFish.reduce((n,f)=>n+(this.wild.fishBag?.[f.id]??0),0)}`);for(const f of carriedFish){ui.fishArt(f.frame);ui.note(`${f.name} ×${this.wild.fishBag![f.id]} • ${f.rarity}`);}ui.row('Angler’s Journal','Fish collection and processing','Open',()=>{this.closeMenu();this.fishJournal();});if(this.wild.grenade)ui.note('Holy Hand Grenade of Black Rock • 1 use • approach Rabbit King');if(this.wild.tireless)ui.note('Tireless Swing • unlocked');for(const r of resources)ui.itemNote(`${r}: ${this.player.inventory[r]}`,itemArt(r)??uiArt(`icon-${r}.png`));for(const [id,label,count] of [['water','Water',this.wild.water],['pelt','Rabbit pelts',this.wild.materials?.pelt??0],['leather','Leather',this.wild.materials?.leather??0]] as const)ui.itemNote(label+': '+count,itemArt(id));ui.itemNote(`Axe Lv ${this.player.axeLevel}`,itemArt('axe'));ui.itemNote(`Pickaxe ${this.player.pickaxeLevel||'not owned'} • Bucket ${this.wild.bucket?'owned':'not owned'}`,this.player.pickaxeLevel?itemArt('pickaxe'):undefined);ui.note(`Fishing pole: ${this.wild.fishingPole?'owned':'not owned'} • Net: ${this.wild.fishingNet?'owned':'not owned'}`);for(const g of gear.filter(g=>p.owned.includes(g.id)))ui.row(g.name,p.equipped[g.slot]===g.id?'Equipped':'Owned','View',()=>{this.selectedSlot=g.slot;refresh(0);},true,equipmentArt(g.id),g.name.match(/\[(\w+)\]/)?.[1]);}else if(storage){ui.note('Stored resources are safe in the village and used for construction.');ui.row('Deposit all','Move all carried basic resources into storage','Deposit',()=>{if(!this.storageAccess(localStockpile))return;this.wild.deposited=(this.wild.deposited??0)+this.player.inventory.wood;this.camp.deposit(this.player);refresh();});for(const r of resources){ui.row(r,`Carried ${this.player.inventory[r]} • Stored ${this.camp.storage[r]}`,'Deposit all',()=>{if(!this.storageAccess(localStockpile))return;const n=this.player.inventory[r];if(r==='wood')this.wild.deposited=(this.wild.deposited??0)+n;this.camp.storage[r]+=n;this.player.inventory[r]=0;refresh();},this.player.inventory[r]>0,itemArt(r));ui.row(`Withdraw ${r}`,'Take up to 10','Withdraw',()=>{if(!this.storageAccess(localStockpile))return;const n=Math.min(10,this.camp.storage[r]);this.camp.storage[r]-=n;this.player.inventory[r]+=n;refresh();},this.camp.storage[r]>0,itemArt(r));}}}
 private progressionMenu(ui:ReturnType<ResponsiveUIManager['openDialog']>,refresh:()=>void){const p=this.prog,m=this.wild.materials??={};if(this.page===5){this.renderSkills(ui,true);ui.row('Blackroot Cookbook','Cooking milestones and their recipes','Open cookbook',()=>{this.closeMenu();this.openCookbook();});}if(this.page===6){ui.row('Faction commissions','Craft equipment from faction plans and current standing','View commissions',()=>{this.closeMenu();this.openFactionCommissions();});this.renderSpecialists(ui,refresh);this.frontierCrafting(ui,refresh);this.renderWarCrafting(ui,refresh);ui.note(`Armor ${armor(p)} • Weapon damage ${weapon(p).damage} • Leather ${m.leather??0}`);for(const g of gear.filter(g=>!('dropOnly' in g))){const owned=p.owned.includes(g.id),on=p.equipped[g.slot]===g.id;const cost={wood:g.wood,iron:g.iron};const allowed=g.iron===0||this.camp.built.includes('smith');ui.row(g.name,owned?(on?'Equipped':'Owned'):`${g.leather} leather • ${g.wood} wood • ${g.iron} iron${allowed?'':' • Requires smith'}`,owned?'View gear':'Craft',()=>{if(owned){this.closeMenu();this.openInventory(false);return;}else if(allowed&&(m.leather??0)>=g.leather&&spend(this.camp.storage,cost)){m.leather=(m.leather??0)-g.leather;if(g.skill==='Leatherworking'&&g.leather>1&&extraUnit(this.mastery(g.skill).craft))m.leather++;if(g.skill==='Smithing'&&g.iron>1&&extraUnit(this.mastery(g.skill).craft))this.camp.storage.iron++;else if(g.skill==='Smithing'&&g.iron===0&&g.wood>1&&extraUnit(this.mastery(g.skill).craft))this.camp.storage.wood++;p.owned.push(g.id);playBeyondEffect(this,'craft');this.xp(g.skill,100);this.emitReaction('milestone.skill-crafted');}refresh();},owned?this.hasChest():allowed&&(m.leather??0)>=g.leather&&this.camp.storage.wood>=g.wood&&this.camp.storage.iron>=g.iron,equipmentArt(g.id));}}if(this.page===7){ui.row('Factions','Discovered factions and settlements','Open factions',()=>{this.closeMenu();this.openFactions();});this.renderMasteryChronicle(ui);this.renderFrontierContracts(ui,refresh);const known=cookingRecipes.filter(recipe=>learnedRecipe(recipe,this.kitchen,this.cookingFacts())).length;ui.row('Blackroot Cookbook',known+'/'+cookingRecipes.length+' recipes discovered','Browse recipes',()=>{this.closeMenu();this.openCookbook();});const oldLore=this.wild.narrativeLore??[];const lore=unlockedLore(oldLore,{quests:this.wild.sideQuests??{},hall:this.story.data.hall,fire:this.story.data.fire,urga:this.story.data.urga,scout:!!this.wild.scout,relic:!!this.wild.relic,population:this.villagePopulation(),skills:this.prog.xp,dialogues:this.wild.narrative?.completed??{},discoveries:this.wild.narrativeDiscoveries??[],buildings:this.camp.built,regions:this.wild.discovered,boss:!!this.wild.bossKills,goblinKing:!!this.wild.goblinKingDefeated,well:!!this.wild.well,farm:(this.wild.farmPlots?.length??0)>0,irrigation:!!this.wild.irrigation,granary:!!this.wild.granary,campaign:(this.wild.quest??0)>=10&&new Set(this.wild.campaignDone??[]).size>=11});if(lore.length!==oldLore.length){this.wild.narrativeLore=lore;if(!this.save())this.wild.narrativeLore=oldLore;}ui.section('chronicle',()=>{for(const entry of campaignNarratives){const text=campaignCompletion(entry,this.campaignNarrativeContext());if(text)ui.note(entry.title+': '+text);}},isMobileLayout()?undefined:'Campaign records');ui.section('chronicle',()=>{for(const [id,q] of Object.entries(this.wild.sideQuests??{}))ui.note((id==='quests.004'?'Bread Across the River':id==='quests.006'?'Iron and Introductions':id==='quests.009'?"The Maker's Mark":id==='quests.047'?'A Proper Orcish Feast':id==='quests.010'?'Forged in Friendship':id)+' ? '+q.status);},isMobileLayout()?undefined:'Side quests');this.renderWarBestiary(ui,refresh);ui.section('chronicle',()=>{ui.note('Narrative history: '+(this.wild.narrative?.history.join(', ')||'None yet'));ui.note('Decisions: '+(this.wild.narrativeDecisions?.join(', ')||'None yet'));},isMobileLayout()?undefined:'Conversations and decisions');ui.section('chronicle',()=>{ui.note('Discoveries: '+(this.prog.discoveries.join(', ')||'None yet'));for(const find of frontierFinds)if(this.prog.discoveries.includes(find.name))ui.itemNote(find.name+' • '+find.description,find.reward?itemArt(frontierItem(find.reward)):undefined);for(const survivor of frontierSurvivors)if(this.prog.discoveries.includes(survivor.name))ui.note(survivor.name+' • '+(this.prog.recruits.some(recruit=>recruit.id===survivor.id)?'Recruited':'Needs '+survivor.need+' '+wildLootName(frontierItem(survivor.request))));for(const item of narrativeDiscoveries)if(this.wild.narrativeDiscoveries?.includes(item.id))ui.note(item.title+' ? '+item.text);},isMobileLayout()?undefined:'Discoveries');ui.section('chronicle',()=>{for(const entry of chronicleLore)if(this.wild.narrativeLore?.includes(entry.id))ui.note(entry.title+' ? '+entry.text);},isMobileLayout()?undefined:'Lore');ui.row("Faces of the Realm","Discover 100 characters","Open",()=>{this.closeMenu();this.npcJournal();});if(this.wild.bossKills)this.discover('Rabbit King Trophy');if(this.wild.goblinKingDefeated)this.discover('Goblin King Trophy');if(this.wild.relic)this.discover('Blackroot Clan Relic');ui.note(`Era ${p.era}: ${['Age of Ashes','Age of Settlement','Age of Iron'][p.era-1]}`);const ready=p.era===1?!!this.wild.bossKills&&this.story.data.huts>0:p.era===2?!!this.wild.goblinKingDefeated&&this.story.data.hall>=2:false;ui.row('Advance civilization',p.era===1?'Rabbit King defeated + hut':p.era===2?'Goblin King defeated + Great Hall 2':'Future eras in development','Advance',()=>{if(ready)p.era++;refresh();},ready);for(const id of ['Ancient Oak Seed','Forgotten Miner Journal','Golden Rabbit Pelt','Rabbit King Trophy','Goblin King Trophy','Blackroot Clan Relic'])ui.note(p.discoveries.includes(id)?id:'Undiscovered • '+id);ui.note('Kingdom goals: fortress, united clans, monuments, trade routes and multiple settlements (future content).');}}
 private narrativeMilestones?:Record<string,boolean>;
 private observeNarrativeMilestones(){
  const w=this.wild,p=this.prog,pop=this.villagePopulation();const facts:Record<string,boolean>={'low-health':w.health<25,'low-hunger':w.hunger<25,'low-thirst':w.thirst<25,'low-stamina':(w.stamina??100)<25,fire:this.story.data.fire,hall:this.story.data.hall>0,chest:this.hasChest(),pickaxe:this.player.pickaxeLevel>0,farm:this.camp.built.includes('farm'),mill:this.camp.built.includes('mill'),quarry:this.camp.built.includes('quarry'),well:!!w.well,granary:!!w.granary,irrigation:!!w.irrigation,pole:!!w.fishingPole,net:!!w.fishingNet,rabbit:(w.rabbits??0)>0,'rabbit-king':(w.bossKills??0)>0,'rabbit-defeat':(w.rabbitDeaths??0)>0,goblin:(w.goblins??0)>0,'goblin-king':!!w.goblinKingDefeated,death:(w.deaths??0)>0,weapon:!!p.equipped.weapon,armor:armor(p)>0,'full-leather':['head','chest','hands','legs','feet','waist'].every(k=>!!p.equipped[k]),'all-regions':new Set(w.discovered.filter(r=>r<9)).size>=9,'population-5':pop>=5,'population-10':pop>=10,'population-15':pop>=15,'population-25':pop>=25,'population-50':pop>=50,'population-75':pop>=75,'population-100':pop>=100,'hall-2':this.story.data.hall>=2,'hall-3':this.story.data.hall>=3,'hall-4':this.story.data.hall>=4,'hall-5':this.story.data.hall>=5,fortress:this.camp.built.includes('fortress'),'campaign-complete':(w.quest??0)>=10&&new Set(w.campaignDone??[]).size>=11};
  if(this.narrativeMilestones)for(const [key,value] of Object.entries(facts))if(value&&!this.narrativeMilestones[key])this.emitReaction(('milestone.'+key) as `milestone.${string}`);
  this.narrativeMilestones=facts;
 }
 private previousNight?:boolean;
 private narrativeInitialRegion:number|undefined;
 private enterRegion(r:number){if(this.factionVisit)this.narrateFaction('settlement_departed',this.factionVisit);this.factionVisit=undefined;this.factionNarrated.clear();this.factionLookouts.clear();this.factionTarget=undefined;this.factionChallenge=undefined;this.factionSpawnAt=0;this.cancelBossStrike();this.clearReinforcements();this.activeVariant='normal';this.bossTurn=0;this.enemySlowUntil=0;this.strikeFamily=undefined;this.targetCleared=false;this.cancelFishing();this.npcSprite?.destroy();this.npcSprite=undefined;this.npcRegion=-1;this.npcId=0;this.villageNpcs=[];this.wildObjects.forEach(o=>o.destroy());this.wildObjects=[];this.enemyBar?.destroy();this.enemyBar=undefined;this.enemy=undefined;this.wildCreature=undefined;this.goblinStatus=undefined;if(this.wild.region!==4)this.trees.forEach(t=>t.dispose());this.frontierSources.clear();this.survivorActors.clear();this.frontierStride=0;this.wild.region=r;this.responsive.setWorldBounds(r===4?VILLAGE.width:360,r===4?VILLAGE.height:445);if(r!==this.narrativeInitialRegion){this.emitReaction('region-entered');recordSideQuestEvent(this.wild.sideQuests!,sideQuestRegistry,'region.'+r);} this.narrativeInitialRegion=undefined;if(r===4&&this.wild.scout)this.wild.returnedScout=true;if(!this.wild.discovered.includes(r))this.wild.discovered.push(r);this.placeNarrativeDiscoveries();this.wildObjects.push(...factionSettlementArt(this,r));this.titleText.setText(regions[r].toUpperCase());this.defences.forEach(o=>o.setVisible(r===4));this.villageRoofs.forEach(o=>o.image.setVisible(r===4));this.villageTerrain.setVisible(r===4);this.gateArt?.setVisible(r===4);this.villageDetails?.setVisible(r===4);this.homeTrees.forEach(t=>t.setShown(r===4));this.extraHuts.forEach(t=>t.setVisible(r===4));this.camp.hutSprite.setVisible(r===4);this.camp.stockSprite.setVisible(r===4);this.fire.setVisible(r===4);this.structures.forEach(t=>t.setVisible(r===4));if(r===4){this.trees=this.homeTrees;return;}if(r===RIVERHAVEN){this.trees=[];this.wildObjects.push(...riverhavenArt(this));for(const v of venues){const hit=this.add.zone(v.x,v.y-12,38,38).setDepth(650).setInteractive();hit.on("pointerdown",(_p:unknown,_x:unknown,_y:unknown,e:Phaser.Types.Input.EventData)=>{e.stopPropagation();this.openVenue(v.name);});this.wildObjects.push(hit);}for(const v of [...residents,...this.riverVisitors()]){const n=npcs.find(n=>n.id===v.id)!;const sprite=this.add.sprite(v.x,v.y,"npc",n.frame).setOrigin(.5,1).setDisplaySize(28,28).setDepth(v.y);sprite.setInteractive(new Phaser.Geom.Rectangle(-7,-7,62,62),Phaser.Geom.Rectangle.Contains).on("pointerdown",(_p:unknown,_x:unknown,_y:unknown,e:Phaser.Types.Input.EventData)=>{e.stopPropagation();this.talkNpc(v.id);});this.villageNpcs.push({id:v.id,sprite});this.wildObjects.push(sprite);}return;}this.wildObjects.push(...(frontierRegion(r)?paintFrontier(this,r):[paintTerrain(this,r),...zoneDecorations(this,r)]));if(r===5)this.wildObjects.push(this.add.text(320,400,'Bog trail',{fontSize:'9px',color:'#e6d9ab',backgroundColor:'#283b2e'}).setOrigin(.5).setDepth(400));if(r===10){const bridge=this.add.rectangle(180,260,55,30,0x8c7147).setDepth(4);this.wildObjects.push(bridge);for(let i=0;i<3;i++){const ripple=this.add.rectangle(180,155+i*120,30,2,0xa2d2cb,.55).setDepth(5);this.wildObjects.push(ripple);this.tweens.add({targets:ripple,alpha:.1,duration:900+i*210,yoyo:true,repeat:-1});}}if(r===1){const falls=this.add.rectangle(101,130,18,22,0x7bb4ba,.6).setDepth(3);this.wildObjects.push(falls);this.tweens.add({targets:falls,alpha:.25,duration:600,yoyo:true,repeat:-1});}this.trees=wildNodes(r).map(n=>{const t=new Tree(this,n.x,n.y,n.kind,false,r===1);t.restoreUntil(this.wild.respawns[`${r}:${n.x}:${n.y}`]??0);return t;});if(frontierRegion(r))this.populateFrontier(r);if(r===1){for(const [x,y,key] of [[68,232,'hut'],[180,243,'ruins'],[101,126,'well']] as [number,number,string][])this.wildObjects.push(this.add.image(x,y,key).setOrigin(.5,1).setScale(.35).setDepth(y));const flame=this.add.image(68,397,'fire').setOrigin(.5,1).setScale(.3).setDepth(397);this.wildObjects.push(flame);for(let i=0;i<2;i++){const smoke=this.add.circle(68+i*3,383-i*8,3,0xd6d7c9,.28).setDepth(398);this.wildObjects.push(smoke);this.tweens.add({targets:smoke,y:smoke.y-15,alpha:.02,duration:1600+i*300,repeat:-1});}this.tweens.add({targets:flame,scaleX:.34,alpha:.8,duration:420,yoyo:true,repeat:-1});for(let i=0;i<3;i++){const mote=this.add.circle(80+i*82,220+i*67,1.5,0xe7dc82,.6).setDepth(550);this.wildObjects.push(mote);this.tweens.add({targets:mote,y:mote.y-12,alpha:.1,duration:1100+i*270,yoyo:true,repeat:-1});}}if(r===2){this.goblinStatus=this.add.text(180,115,this.goblinObjective(),{fontSize:"11px",color:"#ffe5a0",backgroundColor:"#283322",align:"center",wordWrap:{width:320}}).setOrigin(.5).setDepth(801);this.wildObjects.push(this.goblinStatus);}this.spawnEnemy();if(frontierBlocked(r,this.player.x,this.player.y))this.relocateFrontier(r);if(r===1&&!this.wild.scout)this.wildObjects.push(this.add.sprite(180,300,'chest').setDepth(300).setInteractive().on('pointerdown',()=>this.openChest()));if(r===2&&!this.wild.relic)this.wildObjects.push(this.add.sprite(180,400,'chest').setDepth(400).setInteractive().on('pointerdown',()=>this.openChest()));if(!frontierRegion(r))this.wildObjects.push(this.add.text(180,94,'Walk to edges to travel',{fontSize:'10px',color:'#fff0c9'}).setOrigin(.5).setDepth(800));}
 private die(cause:string){if(cause==='rabbit boss')this.wild.rabbitDeaths=(this.wild.rabbitDeaths??0)+1;if(this.resting)this.finishCampRest();const lines:Record<string,string>={goblin:'A goblin has defeated you. Somewhere, a very small creature is telling a very large story.', 'Goblin King':'Congratulations on your audience with royalty. It was brief, and mostly involved the floor.',bandit:'The bandit wanted your valuables. Apparently your dignity was included.', 'rabbit boss':'You lost a fight with a rabbit. The forest will be discussing this for generations.',thirst:'Surrounded by nature, defeated by a missing beverage. Outstanding.',starvation:'Gruk forgot lunch. Lunch did not forget Gruk.'};const lost=cause==='rabbit boss'?['Nothing but your dignity']:resources.map(r=>{const before=this.player.inventory[r];this.player.inventory[r]=Math.floor(before*.8);return `${before-this.player.inventory[r]} ${r}`;});this.enterRegion(4);this.player.setPosition(360,450);this.wild.combatUntil=0;this.wild.drinkReadyAt=0;combatProgress(this.prog).statuses={};this.combatBlocking=false;if(this.wild.culinary)delete this.wild.culinary.active;this.wild.health=this.foodCaps().health;this.wild.hunger=this.wild.thirst=100;this.wild.deaths=(this.wild.deaths??0)+1;this.save();this.wild.stamina=this.foodCaps().stamina;this.wild.pendingDeath={cause,body:lines[cause]??'An impressive failure of basic survival.',lost:lost.join(' • ')};this.save();this.showDeath();}
 private exert(cost:number){if((this.wild.tirelessUntil??0)>Date.now())cost*=.8;if((this.wild.stamina??100)<cost){this.say('Exhausted. Eat, drink or rest.');return false;}this.wild.stamina=(this.wild.stamina??100)-cost;this.wild.hunger=Math.max(0,this.wild.hunger-cost*.08);this.wild.thirst=Math.max(0,this.wild.thirst-cost*.12);return true;}
 private showDeath(){const death=this.wild.pendingDeath;if(!death||this.deathOverlay)return;this.closeMenu();const overlay=document.createElement('section');this.deathOverlay=overlay;Object.assign(overlay.style,{position:'fixed',inset:'0',zIndex:'2147483647',background:'#171510ee',display:'grid',placeItems:'center',padding:'20px',color:'#f5dfb6'});overlay.className='orc-desktop-death';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-label','Death and respawn');overlay.setAttribute('aria-modal','true');const box=document.createElement('div');Object.assign(box.style,{maxWidth:'480px',maxHeight:'90vh',overflow:'auto',textAlign:'center'});box.className='orc-desktop-death-card';const heading=document.createElement('h2');heading.textContent='Well, that was embarrassing.';const body=document.createElement('p');body.textContent=`Slain by: ${death.cause}. ${death.body} Lost: ${death.lost}.`;const timer=document.createElement('p');const respawn=document.createElement('button'),giveup=document.createElement('button');respawn.textContent='Respawn';giveup.textContent='Give up forever';respawn.disabled=giveup.disabled=true;box.append(heading,body,timer,respawn,giveup);overlay.append(box);document.body.append(overlay);let remaining=10;timer.textContent='Choose your fate in 10 seconds.';this.deathTimer=window.setInterval(()=>{remaining--;timer.textContent=remaining>0?`Choose your fate in ${remaining} seconds.`:'Choose your fate.';if(remaining<=0){window.clearInterval(this.deathTimer);respawn.disabled=giveup.disabled=false;if(!isMobileLayout())respawn.focus({preventScroll:true});}},1000);respawn.onclick=()=>{delete this.wild.pendingDeath;overlay.remove();this.deathOverlay=undefined;this.input.keyboard?.resetKeys();this.save();};giveup.onclick=()=>{const erase=()=>{if(!SaveSystem.reset()){timer.textContent='Could not erase save. Try again.';return;}this.resetting=true;location.reload();};const message='This permanently erases this Blackroot save.';if(!isMobileLayout())desktopConfirm(overlay,'Give up forever?',message,'Erase save',erase);else if(window.confirm('Permanently erase this Blackroot save? This cannot be undone.'))erase();};}

 private installDoorTargets(){
  for(const {building} of this.villageRoofs){
   const door=buildingDoor(building);
   const target=this.add.zone(door.x,door.y,28,20).setDepth(building.y+2).setInteractive();
   target.on('pointerdown',(_p:unknown,_x:unknown,_y:unknown,event:Phaser.Types.Input.EventData)=>{
    const nearest=this.nearVillageDoor();
    if(nearest?.x!==building.x||nearest.y!==building.y)return;
    event.stopPropagation();this.enterVillageDoor();
   });
   this.villageDoorTargets.push(target);
  }
 }
 private residentSchedule=new ResidentSchedule();
 private residentActors?:ResidentActors;
 private updateVillageLife(now:number,night:boolean,delta:number){
  const visible=this.wild.region===4&&!this.hutRoom;
  this.gateArt?.setVisible(visible);this.villageDoorTargets.forEach(target=>{target.input!.enabled=visible;});
  this.villageLife.update(now,night,{visible,fire:this.story.data.fire,urga:this.story.data.urga,hall:this.story.data.hall,well:!!this.wild.well,built:this.camp.built});
  if(!this.residentActors){
   this.residentActors=new ResidentActors(this);
   this.events.once('shutdown',()=>{this.residentActors?.destroy();this.residentActors=undefined;this.residentSchedule=new ResidentSchedule();});
  }
  if(visible&&this.prog.recruits.length){
   const sites=new Map<number,Workplace>(),halted=new Map<Workplace,'Storage limit reached'|'Requires Urga'>();
   const production=this.workplaceProduction();
   for(const [site,result] of production.sites){
    for(const resident of result.crew)sites.set(resident.id,site);
    if(result.status==='Storage limit reached'||result.status==='Requires Urga')halted.set(site,result.status);
   }
   const buildings=this.villageBuildings();
   const blocked=(x:number,y:number)=>this.villageCollision(x,y,buildings);
   this.residentSchedule.update(this.prog.recruits,sites,this.wild.clock??420,this.story.data.huts,
    production.canFund,this.time.now,delta,blocked,halted);
  }
  this.residentActors.update(visible,this.prog.recruits,this.residentSchedule);
  for(const {image,building} of this.villageRoofs){
   image.setVisible(visible);
   if(visible)image.setAlpha(roofOccludes(this.player.x,this.player.y,building)?.31:1);
  }
 }
 private travel(delta:number){if(this.menu||this.transitioning||this.hutRoom)return;const p=this.player;const home=this.wild.region===4;const left=16,right=home?704:344,top=100,bottom=home?937:492,cx=home?360:180,cy=home?510:260;if(this.transitionLock&&p.x>left+16&&p.x<right-16&&p.y>top+16&&p.y<bottom-16)this.transitionLock=false;let dx=0,dy=0;if(p.x<=left)dx=-1;else if(p.x>=right)dx=1;else if(p.y<=top)dy=-1;else if(p.y>=bottom)dy=1;const r=exitRegion(this.wild.region,dx,dy);if(r!==this.wild.region&&!this.transitionLock&&(home?(dx!==0?Math.abs(p.y-cy)<=38:Math.abs(p.x-cx)<=38):inEdgeOpening(dx,dy,p.x,p.y))){const villageTravel=r===RIVERHAVEN||this.wild.region===RIVERHAVEN;const arrive=()=>{const position=r===4?villageArrival(dx,dy):this.wild.region===10&&r===5?{x:320,y:420}:pairedEdgeArrival(dx,dy);this.enterRegion(r);const arrival=r===4?safeVillagePosition(position.x,position.y,(x,y)=>this.villageCollision(x,y)):position;p.setPosition(arrival.x,arrival.y);this.save();};if(r!==this.wild.region){this.transitioning=true;this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const cam=this.cameras.main;cam.once('camerafadeoutcomplete',()=>{arrive();this.transitionLock=true;cam.once('camerafadeincomplete',()=>{this.transitioning=false;this.input.keyboard?.resetKeys();});cam.fadeIn(180,0,0,0);});cam.fadeOut(180,0,0,0);return;}arrive();}this.survival+=delta;if(this.survival>=1000){this.survival=0;this.wild.hunger=Math.max(0,this.wild.hunger-.025);this.wild.thirst=Math.max(0,this.wild.thirst-.04);if(!this.wild.hunger||!this.wild.thirst)this.wild.health-=1;if(this.wild.health<=0)this.die(!this.wild.thirst?'thirst':'starvation');}}
 private goblinObjective(){const n=Math.min(6,this.wild.goblins??0);return n<6?`Defeat 6 goblins to unlock treasure: ${n}/6`:this.wild.goblinKingDefeated?'Goblin King defeated! Claim the treasure.':'Goblin Camp discovered — defeat the Goblin King!';}
 private kingPending(){return this.wild.region===2&&(this.wild.goblins??0)>=6&&!this.wild.goblinKingDefeated&&!this.wild.relic;}
 private chestNearby(){const r=this.wild.region;return ((r===1&&!this.wild.scout)||(r===2&&!this.wild.relic))&&Phaser.Math.Distance.Between(this.player.x,this.player.y,180,r===1?300:400)<=70;}
 private openChest(){if(this.menu)return;if(!this.chestNearby()){this.say('Move closer to the chest.');return;}const r=this.wild.region;this.held=false;this.joystick.vector.set(0,0);if(r===2&&(this.wild.goblins??0)<6){this.panel('Sealed clan relic',`Defeat six goblins to unlock this chest. Progress: ${this.wild.goblins??0}/6.`,[]);return;}if(r===2&&!this.wild.goblinKingDefeated){this.panel('Sealed clan relic','6/6 goblins defeated. The Goblin King has raised a camp nearby. Defeat him to unlock the treasure.',[]);return;}this.panel('Treasure chest',r===1?'Scout pack and 25 wood.':'Clan relic and 25 wood.',[['Take all',()=>{if(this.wild.region!==r||(r===1?this.wild.scout:this.wild.relic))return;if(r===1){this.wild.scout=true;this.emitReaction('scout-found');}else{this.wild.relic=true;this.emitReaction('relic-found');}this.player.inventory.wood+=3;this.save();this.enterRegion(r);this.say('Treasure collected!');}]]);}
 private challengeFenrir(){if(this.wild.region!==1||this.menu||this.cast||this.inCombat()||this.enemy||Date.now()<(this.wild.respawns['wilds:fenrir']??0)){this.say('The hunting grounds are not ready.');return;}const c:WildCreature={id:'wilds.creature.fenrir-the-white-fang',name:'Fenrir the White Fang',region:1,tier:4,hp:450,damage:24,defense:8,speed:100,attackMs:1100,detect:160,respawnMs:1800000,lootId:'wilds.item.white-fang',lootName:'White Fang',rare:true};this.wildCreature=c;this.enemyHP=Math.min(c.hp,this.wild.enemyHealth?.[this.wildHealthKey(c)]??c.hp);encounterRecord(combatProgress(this.prog),c.id,'normal');const art=beyondCreatureArt(this,'forest-wolf');this.enemy=this.add.sprite(284,135,art?.texture??'wolf',art?0:undefined).setOrigin(...(art?.origin??[.5,1] as const)).setDepth(135).setTint(0xe4e9e6).setScale(1.4);if(!this.placeCreature(this.enemy,c.id,true)){this.enemy=undefined;this.wildCreature=undefined;return;}this.enableTargetSelection(this.enemy);this.wildObjects.push(this.enemy);this.enemyBar?.destroy();this.enemyBar=new HealthBar(this);this.attackAt=0;this.hitAt=0;this.say('Fenrir enters the hunting grounds.');}
 private spawnWildCreature(){const region=this.wild.region,pool=this.regionalCreatures(region);if(this.enemy||!pool.length||Date.now()<(this.wild.respawns['wilds:'+region]??0))return;const saved=this.wild.wildsActive?.[region];let creature=pool.find(x=>x.id===saved);if(!creature){const common=pool.filter(x=>!x.rare),rare=pool.filter(x=>x.rare),choices=rare.length&&Math.random()<.1?rare:(common.length?common:pool);creature=choices[Math.floor(Math.random()*choices.length)];(this.wild.wildsActive??={})[region]=creature.id;}const state=combatProgress(this.prog),previous=state.variants[region];
 if(!previous||previous.id!==creature.id){state.variants[region]={id:creature.id,variant:saved===creature.id?'normal':rollVariant(creature.id)};this.save();}
 this.activeVariant=state.variants[region].variant;this.bossTurn=0;this.enemySlowUntil=0;this.strikeFamily=undefined;this.targetCleared=false;
 const baseName=creature.name;creature=variantCreature(creature,this.activeVariant);
 encounterRecord(state,creature.id,this.activeVariant);
 this.wildCreature=creature;this.enemyHP=Math.min(creature.hp,this.wild.enemyHealth?.[creature.id]??creature.hp);const locations:Record<string,[number,number]>={'Wild Boar':[65,354],'Giant Forest Spider':[292,326],'Forest Wolf':[290,226],'Giant Rat':[68,232],'Venomfang Snake':[270,421],'Corrupted Treant':[180,140]};const [spawnX,spawnY]=isFrontierCreature(creature)?[creature.x,creature.y]:region===1?(locations[baseName]??[180,250]):[180,300];if(isFrontierCreature(creature)){this.spawnFrontierCreature(creature);return;}const texture='wilds-'+creature.id.split('.').pop();const directional=this.textures.exists(texture),advanced=advancedCreatureArt(this,creature.id),motion=directional?undefined:beyondCreatureArt(this,creature.id.split('.').pop()!);const fallback=baseName==='Black Bear'?'bear':'goblin-anim';this.enemy=this.add.sprite(spawnX,spawnY,advanced?.texture??(directional?texture:motion?.texture??fallback),fallback==='bear'&&!directional&&!motion&&!advanced?undefined:0).setOrigin(.5,1).setDepth(spawnY);if(advanced){this.enemy.setOrigin(.5,advanced.originY).setScale(advanced.scale);}else if(motion){this.enemy.setOrigin(...motion.origin).setScale(motion.scale);}else if(!directional)this.enemy.setTint(creature.tier===3?0x8ca07d:creature.tier===2?0xc8a77c:0xb7d3a2);this.applyVariantPose(this.enemy);if(!this.placeCreature(this.enemy,creature.id)){this.enemy=undefined;this.wildCreature=undefined;return;}this.enableTargetSelection(this.enemy);this.wildObjects.push(this.enemy);this.enemyBar?.destroy();this.enemyBar=new HealthBar(this);this.attackAt=0;this.hitAt=0;}
 private updateWildCreature(delta:number){
  const e=this.enemy,c=this.wildCreature;
  if(!e||!c)return;
  if(isFrontierCreature(c)){this.moveFrontierCreature(e,c,delta);return;}
  const route=this.creatureRoutes.get(e)!;
  if(this.recoverCreature(e,route))return;
  const p=this.player,now=this.time.now,vx=p.x-e.x,vy=p.y-e.y,distance=Math.hypot(vx,vy);
  const profile=this.currentEnemyProfile(c),home=route.home,clear=this.creatureContact(e,profile.behavior==='ranged');
  const away=Math.hypot(e.x-home.x,e.y-home.y),hurt=this.enemyHP<c.hp;
  const engaged=this.creatureWillEngage(c)&&route.canPursue(e,now)&&distance<c.detect&&away<profile.leash&&(profile.behavior!=='ambush'||distance<c.detect*.65||hurt);
  const pose=this.creaturePose(e);
  const safe=c.region===1&&([[180,457],[68,399]] as const).some(([x,y])=>Math.hypot(p.x-x,p.y-y)<28);
  if(safe){this.hitAt=0;this.cancelBossStrike();pose.cancelAttack();pose.idle();return;}
  const reach=Math.max(28,profile.reach);
  if(this.hitAt){
   if(now<this.hitAt)return;
   this.hitAt=0;
   const landed=this.bossContact(e,c.damage,this.enemyRank());
   pose.contact();
   if(landed===undefined&&distance<reach+7&&clear){
    this.markCombat();this.incomingCombat(c.damage,this.enemyRank(),profile);
   }
   if(this.wild.health<=0){this.die(c.name);return;}
  }
  const fleeing=profile.behavior==='flee',passive=profile.behavior==='passive'&&!hurt;
  if(engaged&&!fleeing&&!passive&&distance<=reach&&now>=this.attackAt&&clear){
   const target=this.factionTarget,pattern=target?settlementCombat(target.site,target.member).pattern:creaturePattern(c.id);
   if(pattern){this.telegraphStrike(e,pattern);if(target?.member==='commander')this.narrateFaction('commander_ability_telegraphed',target.site);}
   else this.hitAt=now+profile.windup;
   this.attackAt=Math.max(this.attackAt,now+c.attackMs,this.hitAt+profile.recovery);
   this.markCombat();pose.attack(p,this.hitAt-now,!!this.bossStrike);return;
  }
  const retreat=profile.behavior==='ranged'&&distance<reach*.4;
  const pursuing=engaged&&!passive&&(fleeing||retreat||distance>reach*.8||!clear);
  const returning=!engaged&&away>4;
  if(!pursuing&&!returning){pose.idle();return;}
  const step=Math.min(delta,50)/1000*c.speed*(returning?.55:1)*(this.enemySlowUntil>now?.64:1);
  const point=pursuing&&(fleeing||retreat)?route.evade(e,p,step):route.move(e,returning?home:p,step,now,returning);
  if(!point||(point.x===e.x&&point.y===e.y)){pose.idle();return;}
  pose.move(point,delta,returning?'walk':fleeing?'flee':'run');
 }
 private wildHealthKey(c:WildCreature){return isFrontierCreature(c)?'frontier:'+c.region+':'+c.id:c.id;}
 private strikeWildCreature(outcome:StrikeResult){if(this.factionTarget){this.hitFactionEnemy(outcome);return;}const e=this.enemy,c=this.wildCreature;if(!e||!c)return;this.enemyHP-=outcome.damage;this.playBeyondHit();this.player.impact(e.x,e.y,0xe3a46b);if(isFrontierCreature(c))this.showCombatEffect('impact',e.x,e.y);if(this.enemyHP>0)this.creaturePose(e).hit();
 (this.wild.enemyHealth??={})[this.wildHealthKey(c)]=this.enemyHP;if(this.enemyHP<=0){this.retireCreature(e);this.enemy=undefined;delete this.wild.enemyHealth[this.wildHealthKey(c)];this.wild.kills++;const faction=creatureFaction(c.id);if(faction)this.factionNews(recordFactionEvent(this.factionWorld,faction,'member',Date.now()));this.emitReaction('combat-victory');this.xp('Combat',20*c.tier+fieldTrainingXP(this.prog,'Combat','wilderness',c.tier));this.xp('Hunting',10*c.tier+fieldTrainingXP(this.prog,'Hunting','wilderness',c.tier));this.skillDiscovery({skill:'Hunting',activity:'hunt',region:this.wild.region,source:c.id});if(isFrontierCreature(c)){if(c.boss){this.discover(c.name+' defeated');recordSideQuestEvent(this.wild.sideQuests!,sideQuestRegistry,'frontier.defeat.'+c.id.split('.').pop());}if(c.behavior==='flee'||c.id.endsWith('wild-boar'))this.player.inventory.food+=1+skillBonusUnit(this.prog,'Hunting','yield');if(Math.random()<frontierPerk(this.prog.equipped,'Hunting'))this.gainFrontier(c.lootId.replace('wilds.item.',''),1);}const result=rollFrontierLoot(c);this.noteCombatKill(c.id,c.tier,!!(isFrontierCreature(c)&&c.boss),result.drops.map(drop=>drop.id));const bag=this.wild.wildsLoot??={};for(const drop of result.drops){if(drop.equipment){if(!this.prog.owned.includes(drop.id))this.prog.owned.push(drop.id);else this.wild.gold=(this.wild.gold??0)+5;}else bag[drop.id]=(bag[drop.id]??0)+drop.quantity;}this.wild.gold=(this.wild.gold??0)+result.gold;const kills=this.wild.wildsKills??={};kills[c.id]=(kills[c.id]??0)+1;const boss=isFrontierCreature(c)&&c.boss;this.wild.respawns[boss?c.id:c.id==='wilds.creature.fenrir-the-white-fang'?'wilds:fenrir':'wilds:'+c.region]=Date.now()+c.respawnMs;if(!boss)delete this.wild.wildsActive?.[c.region];this.wildCreature=undefined;const rarities=['Common','Uncommon','Rare','Epic','Legendary','Mythical'];const prized=result.drops.reduce((best,drop)=>rarities.indexOf(drop.rarity)>rarities.indexOf(best.rarity)?drop:best);this.say(c.name+' defeated: '+result.drops.map(d=>d.name+' ['+d.rarity+']').join(', '),{title:'Loot acquired',detail:result.drops.map(d=>`${d.quantity} × ${d.name} · ${d.rarity}`).join('\n'),rarity:prized.rarity,icon:'icon-bag.png',itemArt:equipmentArt(prized.id)}); }this.save();}
 private enemyInRange(ignoreClear=false){
  const target=this.selectedCombatTarget(),family=equippedWeaponFamily(this.prog.equipped.weapon);
  return (!this.factionTarget||this.factionHostile(this.factionTarget.site))&&(ignoreClear||!this.targetCleared)&&!!target?.active&&
   Phaser.Math.Distance.Between(this.player.x,this.player.y,target.x,target.y)<=weaponFamilies[family].range&&this.creatureContact(target,family==='bow');
 }
 private smarthur(){this.panel('King Smarthur','Five defeats by a rabbit? Here. Take the Holy Hand Grenade of Black Rock before you embarrass the entire clan.',[['Accept sacred grenade',()=>{if(!this.wild.grenadeUsed){this.wild.grenade=true;this.discover('The Sacred Explosive');this.save();}}]]);}
 private throwHoly(){if(!this.wild.grenade||!this.wild.boss||this.wild.region!==3||!this.enemyInRange()||!this.enemy)return;const e=this.enemy;this.wild.grenade=false;this.wild.grenadeUsed=true;this.wild.boss=false;this.wild.bossKills=(this.wild.bossKills??0)+1;this.strikeFamily=undefined;this.noteCombatKill('wilds.creature.rabbit-king',4,true,[]);delete this.wild.enemyHealth?.boss;this.wild.respawns['enemy:3']=Date.now()+120000;this.enemy=undefined;this.hitAt=0;this.wildObjects=this.wildObjects.filter(o=>o!==e);const orb=this.add.circle(this.player.x,this.player.y-20,6,0xffd36a).setDepth(850);this.tweens.add({targets:orb,x:e.x,y:e.y-15,duration:350,onComplete:()=>{orb.destroy();this.player.impact(e.x,e.y,0xffd36a,0);e.destroy();this.cameras.main.shake(250,.008);}});this.discover('Rabbit King Trophy');this.discover('Overkill');this.xp('Combat',25);this.say('The beast has fallen. Ordinary rabbits will return.');this.save();}
 private farmLayoutDirty=true;
 private farmSprites:Phaser.GameObjects.Image[]=[];
 private farmSites(){const sites=this.wild.farmSites??=[];const count=Math.ceil((this.wild.farmPlots?.length??0)/4);for(let i=0;i<count;i++)sites[i]=farmPlot(i);return {sites,blocked:[] as FarmRect[]};}
 private drawFarm(now:number){if(this.wild.region!==4){this.farmSprites.forEach(s=>s.setVisible(false));return;}const plots=this.wild.farmPlots??[];if(this.farmLayoutDirty){this.farmSites();this.farmLayoutDirty=false;}const sites=this.wild.farmSites??[];for(let i=0;i<plots.length;i++){const site=sites[Math.floor(i/4)];const c=cropFor(this.wild.farmKinds?.[i]);const at=plots[i];const stage=!at?0:at<=now?3:Math.max(1,Math.min(2,Math.floor((1-(at-now)/c.ms)*3)+1));const key=`farm-${c.id}-${stage}`;let sprite=this.farmSprites[i];if(!site){sprite?.setVisible(false);continue;}if(!sprite){sprite=this.add.image(0,0,key).setOrigin(0);this.farmSprites[i]=sprite;sprite.setInteractive().on('pointerdown',()=>{if(!this.inCombat()&&this.nearFarm()===Math.floor(i/4))this.agriculture(Math.floor(i/4));});}if(sprite.texture.key!==key)sprite.setTexture(key);sprite.setPosition(site.x+(i%4)*20,site.y).setDepth(site.y+FARM_HEIGHT-1).setVisible(true);}}
 private sleeping=false;
 private buildingLabel(b:Building){return ({mill:'MANAGE MILL',yard:'MANAGE YARD',quarry:'MANAGE QUARRY',smith:'SMITHY',farm:'MANAGE FARM WORKERS',hall:'GREAT HALL',stockpile:'STOCKPILE',tower:'WATCHTOWER',barracks:'BARRACKS',fortress:'FORTRESS',hut:'ENTER HUT',chest:'STORAGE'})[b];}
 private fireObjective(){
  if(this.story.data.fire)return 'Campfire restored';
  return campfireObjective(this.player.inventory.wood,this.camp.storage.wood);
 }
 private restoreCampfire(){
  const next=new StorySystem({...this.story.data,entries:[...this.story.data.entries]});
  const stock={...this.camp.storage};
  if(!next.restoreFire(stock))return false;
  const snapshot=this.captureSave();snapshot.storage=stock;snapshot.story=next.data;
  if(!SaveSystem.save(snapshot)){this.say('Saving unavailable.');return false;}
  this.story.data=next.data;this.camp.storage=stock;this.refreshBuildings();this.emitReaction('milestone.fire');this.save();return true;
 }
 private urgaObjective(){
  if(this.story.data.urga)return 'Urga has returned to Blackroot.';
  return 'Urga is Blackroot’s forager. Look just west of the central campfire. Build a hut and bring '+urgaCost.wood+
    ' stored wood ('+this.camp.storage.wood+' available). Urga teaches safe foraging and unlocks the Great Hall and worker recruitment.';
 }
 private openUrgaRecruitment(){
  if(this.menu||this.wild.region!==4||this.story.data.urga||this.inCombat())return;
  const ui=this.responsive.openDialog('Welcome Urga',()=>this.closeMenu(),'conversation');this.menu=ui.token;
  ui.note(this.urgaObjective());
  ui.row('Urga','Return to Blackroot','Recruit',()=>{
   if(this.menu!==ui.token)return;
   const next=new StorySystem({...this.story.data,entries:[...this.story.data.entries]});
   const stock={...this.camp.storage};
   if(!next.recruit(stock))return;
   const snapshot=this.captureSave();snapshot.storage=stock;snapshot.story=next.data;
   if(!SaveSystem.save(snapshot)){this.say('Saving unavailable.');return;}
   this.story.data=next.data;this.camp.storage=stock;this.closeMenu();
   this.emitReaction('recruit');this.emitReaction('urga-recruited');this.save();this.talkUrga();
  },this.story.data.huts>0&&this.camp.storage.wood>=urgaCost.wood);
 }
 private campfireMenu(){
  if(this.menu||this.inCombat()||this.deathOverlay)return;
  if(this.resting){this.finishCampRest();return;}
  if(this.story.data.fire){
   this.panel('Campfire','Rest and recover health and stamina.',[['Cookbook',()=>this.openCookbook()],['Rest',()=>this.startCampRest()],...(this.wild.tireless?[['Tireless Swing',()=>this.startCampRest(true)] as [string,()=>void]]:[])]);
   return;
  }
  const ui=this.responsive.openDialog('Campfire',()=>this.closeMenu());this.menu=ui.token;
  ui.note(this.fireObjective());
  ui.row('Campfire','Use stored wood to relight the hearth.','Restore',()=>{
   if(this.menu===ui.token&&this.restoreCampfire())this.closeMenu();
  },this.camp.storage.wood>=campfireCost.wood);
 }
 private manageBuilding(b:Building){if(this.menu||this.inCombat()||this.deathOverlay||this.wild.region!==4)return;if(b==='mill'||b==='yard'){if(this.hutRoom)this.lumber(b);else this.panel(this.buildingLabel(b),'Enter the workshop or manage its production.',[['Enter building',()=>this.interior(1,b)],['Manage production',()=>this.lumber(b)]]);return;}if(b==='stockpile'){this.openInventory(true,2,true);return;}const go=(page:number)=>{this.page=page;this.openMenu();};const site=isWorkplace(b)?this.workplaceProduction().sites.get(b):undefined;const actions:[string,()=>void][]=[];if(!this.hutRoom)actions.push(['Enter building',()=>this.interior(1,b)]);if(site)actions.push(['Manage workers',()=>{this.inspectedWorkplace=isWorkplace(b)?b:undefined;go(2);}]);if(b==='smith')actions.push(['Craft equipment',()=>go(6)],['Craft supplies',()=>go(4)],['Upgrade tools',()=>go(0)]);if(b==='farm')actions.push(['Agriculture',()=>this.agriculture()]);if(b==='hall')actions.push(['Village and hall upgrades',()=>go(3)],['Campaign',()=>this.openCampaign()]);if(!actions.length)actions.push(['Village buildings',()=>go(1)]);this.panel(this.buildingLabel(b),site?`${site.crew.length} assigned • ${site.status} • ${Math.floor(site.rate)}/hour`:'Village structure • '+(b==='hall'?'Level '+this.story.data.hall:'Built'),actions);}
 private nearProduction(){if(this.wild.region!==4)return;const ids=this.camp.built.filter(b=>b!=='hut'&&b!=='chest');return this.structures.map((h,i)=>({h,b:ids[i]})).filter(v=>Phaser.Math.Distance.Between(this.player.x,this.player.y,v.h.x,v.h.y)<38).sort((a,b)=>Phaser.Math.Distance.Between(this.player.x,this.player.y,a.h.x,a.h.y)-Phaser.Math.Distance.Between(this.player.x,this.player.y,b.h.x,b.h.y))[0];}
 private nearFarm(){if(this.wild.region!==4)return;const sites=this.wild.farmSites??[];const i=sites.findIndex(r=>!!r&&Math.hypot(Math.max(r.x-this.player.x,0,this.player.x-r.x-r.width),Math.max(r.y-this.player.y,0,this.player.y-r.y-r.height))<24);return i<0?undefined:i;}
 private lumber(b:'mill'|'yard'){if(this.menu||this.inCombat()||this.wild.region!==4||!this.camp.built.includes(b))return;const w=this.wild,l=b==='mill'?w.millLevel??1:w.yardLevel??1;const ui=this.responsive.openDialog(b==='mill'?'Lumber Mill':'Lumber Yard',()=>this.closeMenu());this.menu=ui.token;const refresh=()=>{this.save();this.closeMenu();this.lumber(b);};const cap=this.woodCapacity();ui.note(`Level ${l}/10 • Shared lumber workforce ${this.camp.workers.wood}/${cap}`);ui.note(`Lifetime wood since tracking began: ${w.woodProduced??0} • Combined lumber production ${this.woodRate()}/hour`);ui.note(`Next hourly cycle in ${Math.ceil((3600000-this.production)/60000)} min • Requires stored food`);const cost=lumberUpgradeCost(l);ui.row('Upgrade',l<10?this.desktopCost(cost)+' • +10% efficiency, +1 capacity':'Maximum level','Upgrade',()=>{if(l<10&&spend(this.camp.storage,cost)){if(b==='mill')w.millLevel=l+1;else w.yardLevel=l+1;this.xp('Construction',100);this.responsive.notify({title:'Building upgraded',detail:this.buildingLabel(b)+' · Level '+(l+1),icon:'icon-build.png'});}refresh();},l<10&&this.camp.storage.wood>=cost.wood&&this.camp.storage.stone>=cost.stone);ui.row('Hire lumberjack',this.workerHireFood()+' food • housing required','Hire',()=>{if(this.hireResident(b))refresh();},this.canHireResident(b));const site=this.workplaceProduction().sites.get(b)!;ui.note(site.status+' • '+site.crew.map(resident=>resident.name).join(', '));ui.row('All workers','Manage village workforce','Open',()=>{this.inspectedWorkplace=b;this.closeMenu();this.page=2;this.openMenu();});}
 private inspectedResident?:number;
 private inspectedWorkplace?:Workplace;
 private workplaceProduction(){
  return villageProduction(this.prog.recruits,this.workplaceSettings(),this.camp.storage,this.story.data.urga,
   (resident,site)=>this.residentSchedule.unreachable(resident.id,site));
 }
 private nextProductionAttempt=0;
 private tickVillageProduction(delta:number){
  this.production=Math.min(productionInterval,this.production+Math.min(delta,1000));
  if(this.production<productionInterval||this.time.now<this.nextProductionAttempt)return;
  const result=this.workplaceProduction();
  if(!result.canFund||!result.upkeep){this.production=0;return;}
  const wild={...this.wild,woodProduced:Math.min(Number.MAX_SAFE_INTEGER,(this.wild.woodProduced??0)+result.woodAwarded)};
  const snapshot=this.captureSave();
  this.saveFailed=!SaveSystem.save({...snapshot,wild,storage:result.next,story:{...snapshot.story,elapsed:0}});
  if(this.saveFailed){this.nextProductionAttempt=this.time.now+5000;return;}
  this.wild.woodProduced=wild.woodProduced;this.camp.storage=result.next;this.production=0;
 }
 private workplaceSettings():VillageWorkplaces {
  return {built:this.camp.built,yardLevel:this.wild.yardLevel??1,millLevel:this.wild.millLevel??1,housing:this.story.capacity};
 }
 private restoreResidents(){
  const p=this.prog,village=this.workplaceSettings();
  p.recruits=migrateResidents(p.recruits,this.camp.workers,village,p.residentVersion);
  p.residentVersion=1;
  this.camp.workers=workerTotals(p.recruits,village);
 }
 private villagePopulation(){return 1+Number(this.story.data.urga)+this.prog.recruits.length;}
 private commitResidents(progression:typeof this.prog,storage=this.camp.storage){
  const workers=workerTotals(progression.recruits,this.workplaceSettings());
  const snapshot=this.captureSave();
  if(!SaveSystem.save({...snapshot,workers,storage,wild:{...this.wild,progression}})){
   this.say('Saving unavailable. Please try again.');return false;
  }
  this.wild.progression=progression;this.camp.workers=workers;this.camp.storage=storage;
  return true;
 }
 private canHireResident(site:Workplace){
  const village=this.workplaceSettings();
  return this.story.data.urga&&this.villagePopulation()<this.story.capacity&&
   residentAssignments(this.prog.recruits,village).get(site)!.length<workplaceCapacity(site,village)&&
   this.camp.storage.food>=this.workerHireFood();
 }
 private hireResident(site:Workplace){
  if(!this.canHireResident(site))return false;
  const storage={...this.camp.storage};
  if(!spend(storage,{food:this.workerHireFood()}))return false;
  const resident={...localResident(this.prog.recruits,workplaces[site].job,'local',this.wild.day),workplace:site};
  if(!this.commitResidents({...this.prog,recruits:[...this.prog.recruits,resident]},storage))return false;
  this.xp('Stewardship',140);this.save();
  return true;
 }
 private renderResidents(ui:ReturnType<ResponsiveUIManager['openDialog']>,refresh:()=>void){
  const p=this.prog,village=this.workplaceSettings(),assignments=residentAssignments(p.recruits,village);
  const production=this.workplaceProduction();
  if(this.story.data.urga&&!p.visitor&&Date.now()>=p.nextVisitor){
   const candidate=visitor(Date.now());
   if(candidate.rarity==='Legendary'&&p.recruits.some(resident=>resident.rarity==='Legendary')){
    candidate.rarity='Common';candidate.name='Krag Ashwalker';candidate.trait='Steady';
   }
   p.visitor=candidate;p.nextVisitor=Date.now()+1800000;this.save();
  }
  const candidate=p.visitor,site=availableWorkplace(p.recruits,'wood',village);
  if(candidate){
   ui.row('Welcome survivor',candidate.name+' · '+candidate.rarity+' · 50 food · Requires housing and a lumber workplace','Recruit',()=>{
    if(p.visitor!==candidate||this.villagePopulation()>=village.housing||!this.story.data.urga||!site||
      p.recruits.some(resident=>resident.id===candidate.id))return;
    const storage={...this.camp.storage};
    if(!spend(storage,{food:50}))return;
    const resident={...candidate,origin:'visitor' as const,joinedDay:this.wild.day,workplace:site};
    if(this.commitResidents({...p,visitor:undefined,recruits:[...p.recruits,resident]},storage)){
     this.xp('Stewardship',160);refresh();
    }
   },!!site&&this.story.data.urga&&this.villagePopulation()<village.housing&&this.camp.storage.food>=50);
   ui.row('Visitor','','Decline',()=>{delete p.visitor;refresh();});
  }
  const assigned=[...assignments.values()].reduce((total,group)=>total+group.length,0);
  ui.note(`Population ${this.villagePopulation()}/${village.housing} • ${assigned} assigned • ${p.recruits.length-assigned} available`);
  ui.note(`${this.camp.storage.food} stored food • ${production.upkeep} food needed for the next cycle`);
  if(!production.canFund&&production.upkeep&&this.story.data.urga)ui.note('Deposit carried food at the stockpile to fund the next production cycle.');
  if(this.inspectedWorkplace)ui.row('All residents','Show the entire settlement','Show all',()=>{this.inspectedWorkplace=undefined;refresh();});
  for(const site of workplaceIds){
   if(!village.built.includes(site)||(this.inspectedWorkplace&&this.inspectedWorkplace!==site))continue;
   const {crew,eligible,rate,status}=production.sites.get(site)!;
   ui.row(workplaces[site].name,`${crew.length}/${workplaceCapacity(site,village)} assigned • ${status} • ${Math.floor(rate)} ${workplaces[site].job}/hour • ${eligible.length} food/hour`,'View workers',
    ()=>{this.inspectedWorkplace=site;refresh();});
   if(this.inspectedWorkplace===site)ui.row('Hire a resident','Housing and an open worker slot required','Hire: '+this.workerHireFood()+' food',
    ()=>{if(this.hireResident(site))refresh();},this.canHireResident(site));
  }
  for(const resident of p.recruits){
   if(this.inspectedWorkplace&&resident.workplace!==this.inspectedWorkplace&&resident.workplace)continue;
   const open=this.inspectedResident===resident.id;
   const activity=this.residentSchedule.view(resident.id)?.activity;
   ui.row(resident.name,`${resident.workplace?workplaces[resident.workplace].name:'Available for work'}${activity?' • '+activity:''}`,open?'Close details':'Inspect',()=>{
    this.inspectedResident=open?undefined:resident.id;refresh();
   },true,uiArt('icon-tribe.png'));
   if(!open)continue;
   ui.note(`Orc resident • ${resident.trait} • ${resident.origin??'legacy'} recruit${resident.joinedDay!==undefined?' · joined day '+resident.joinedDay:''}`);
   if(resident.workplace)ui.note(workplaces[resident.workplace].tool+' provided at work • 1 stored food per production hour');
   const assign=(site?:Workplace)=>{
    const recruits=moveResident(p.recruits,resident.id,site,this.workplaceSettings());
    if(recruits&&this.commitResidents({...p,recruits}))refresh();
   };
   if(resident.workplace)ui.row('Current assignment','Free this resident for another workplace','Unassign',()=>assign());
   for(const site of workplaceIds){
    if(!village.built.includes(site)||site===resident.workplace)continue;
    const used=assignments.get(site)!.length,capacity=workplaceCapacity(site,village);
    ui.row(workplaces[site].name,`${used}/${capacity} occupied`,resident.workplace?'Reassign':'Assign',()=>assign(site),used<capacity);
   }
  }
 }
 private workerHireFood(){return 50-Math.round(50*skillEffect(this.prog,'Stewardship','recruit-cost'));}
 private woodCapacity(){return (this.camp.built.includes('mill')?2+(this.wild.millLevel??1):0)+(this.camp.built.includes('yard')?(this.wild.yardLevel??1):0);}
 private woodRate(){return this.workplaceProduction().output.wood;}
 private agriculture(plot?:number){if(this.wild.region!==4||this.menu)return;const w=this.wild,ui=this.responsive.openDialog('Agriculture',()=>this.closeMenu());this.menu=ui.token;const refresh=()=>{this.save();this.closeMenu();this.agriculture(plot);};const plots=w.farmPlots??=[];const now=Date.now();if(w.well){const elapsed=Math.max(0,Math.floor((now-(w.wellAt??now))/300000));w.wellWater=Math.min(50,(w.wellWater??0)+elapsed*10);w.wellAt=(w.wellAt??now)+elapsed*300000;}ui.note(`Carried water ${w.water} • Stored food ${this.camp.storage.food}`);ui.row('Small farm plot','100 wood + 25 stone • four spaces','Build',()=>{const {sites}=this.farmSites();const site=(plots.length<40?farmPlot(Math.floor(plots.length/4)):undefined);if(!site){ui.note('No clear space for a four-tile farm. No resources spent.');return;}if(plots.length<40&&spend(this.camp.storage,agricultureCosts.plot)){sites[Math.floor(plots.length/4)]=site;plots.push(0,0,0,0);this.xp('Construction',100);}refresh();},plots.length<40);ui.row('Village well',w.well?`${w.wellWater??0}/50 water`:'150 wood + 100 stone',w.well?'Collect':'Build',()=>{if(w.well){const amount=Math.min(w.wellWater??0,Math.max(0,this.capacity()-w.water));w.water+=amount;w.wellWater=(w.wellWater??0)-amount;}else if(spend(this.camp.storage,agricultureCosts.well)){w.well=true;w.wellAt=Date.now();this.xp('Construction',100);}refresh();});ui.row('Irrigation','250 wood + 150 stone + 25 iron • water from well',w.irrigation?'Built':'Build',()=>{if(!w.irrigation&&w.well&&spend(this.camp.storage,agricultureCosts.irrigation))w.irrigation=true;refresh();},!!w.well&&!w.irrigation);ui.row('Granary','300 wood + 100 stone • harvest directly into storage',w.granary?'Built':'Build',()=>{if(!w.granary&&spend(this.camp.storage,agricultureCosts.granary))w.granary=true;refresh();},!w.granary);const kinds=w.farmKinds??=[];const lv=level(this.prog.xp.Farming??0);ui.note(`Farming level ${lv} • Choose a crop for each empty space.`);plots.forEach((at,i)=>{if(plot!==undefined&&Math.floor(i/4)!==plot)return;const c=cropFor(kinds[i]);if(at){ui.row(`${c.name} ${i+1}`,at<=now?`Ready • ${c.food} food`:`Growing • ${Math.ceil((at-now)/1000)}s`,'Harvest',()=>{if(plots[i]&&plots[i]<=Date.now()){plots[i]=0;(w.granary?this.camp.storage:this.player.inventory).food+=c.food+(Math.random()<(lv-1)*.0015+skillEffect(this.prog,'Farming','yield')?1:0);this.harvestIngredient(`crop:${c.id}`);this.xp('Farming',c.xp+fieldTrainingXP(this.prog,'Farming','plot',c.level));this.skillDiscovery({skill:'Farming',activity:'harvest',region:this.wild.region,source:c.id});this.discover('Green Thumb');}refresh();},at<=now);}else{for(const crop of crops.filter(c=>c.level<=lv))ui.row(`Space ${i+1} • ${crop.name}`,`${crop.water} water • ${crop.ms/60000} min • ${crop.food} food`,'Plant',()=>{if(plots[i])return;if(w.irrigation&&(w.wellWater??0)>=crop.water)w.wellWater!-=crop.water;else if(w.water>=crop.water)w.water-=crop.water;else return;kinds[i]=crop.id;plots[i]=Date.now()+Math.ceil(crop.ms/(1+(lv-1)*.0025));refresh();},w.water>=crop.water||!!w.irrigation&&(w.wellWater??0)>=crop.water);}});ui.note('Next crops: '+crops.filter(c=>c.level>lv).map(c=>`${c.name} Lv ${c.level}`).join(' • '));}
 private fishDiscovery(f:Fish){this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const ui=this.responsive.openDialog('New Fish Discovered!',()=>this.closeMenu());this.menu=ui.token;ui.mark('completion',f.rarity);ui.fishArt(f.frame,true);ui.note(f.name+' • '+f.rarity);ui.note(f.fact);ui.progress('Species discovered',fish.filter(x=>!!this.wild.fishCaught?.[x.id]).length,100);ui.row('Added to Angler’s Journal','','Continue',()=>this.closeMenu());}
 private fishJournal(){if(this.menu||this.deathOverlay)return;this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const ui=this.responsive.openDialog('Angler’s Journal',()=>this.closeMenu());this.menu=ui.token;const caught=this.wild.fishCaught??={};const bag=this.wild.fishBag??={};ui.progress('Species discovered',fish.filter(f=>!!caught[f.id]).length,100);for(const f of fish){if(!caught[f.id]){ui.note('??? • '+f.rarity+' • Fishing Lv '+f.level);continue;}ui.fishArt(f.frame);ui.row(f.name,f.rarity+' • Caught '+caught[f.id]+' • Carried '+(bag[f.id]??0)+' • '+f.fact,'Process +'+f.food+' food',()=>{if(!(bag[f.id]>0))return;bag[f.id]--;this.player.inventory.food+=f.food;this.save();this.closeMenu();this.fishJournal();},(bag[f.id]??0)>0);}}
 private riverMenu(){this.held=false;const ui=this.responsive.openDialog(this.wild.region===1?'Hidden waterfall':this.wild.region===10?'Whispering Bog':this.wild.region===3?'Stillwater Pond':'Copper Creek',()=>this.closeMenu());this.menu=ui.token;ui.row('Fishing pole','Cast, then tap the flashing bobber','Cast',()=>{this.closeMenu();this.fish(false);},!!this.wild.fishingPole&&!this.fishingAt);if(this.wild.region===5&&this.wild.fishingNet)ui.row('Fishing net',this.wild.netReadyAt?`Ready in ${Math.max(0,Math.ceil((this.wild.netReadyAt-Date.now())/1000))}s`:'Set for 5 minutes','Use net',()=>{this.closeMenu();this.fish(true);},!this.wild.netReadyAt||Date.now()>=this.wild.netReadyAt);ui.row('Faces of the Realm','Discover 100 characters','Open',()=>{this.closeMenu();this.npcJournal();});ui.row('Angler’s Journal','Discover 100 species','Open',()=>{this.closeMenu();this.fishJournal();});if(this.wild.region===5)ui.row('River water','Drink directly','Sip',()=>{this.closeMenu();this.wildAction('SIP');});if(this.wild.region===5&&this.capacity()>0)ui.row('Water containers',`Collect water (${this.wild.water}/${this.capacity()})`,'Collect',()=>{this.closeMenu();this.wildAction('WATER');});}
 private fish(net:boolean){if(!(this.nearMeadowPond()||this.wild.region===5&&Math.abs(this.player.x-180)<40||this.wild.region===RIVERHAVEN&&Math.hypot(this.player.x-273,this.player.y-420)<42||this.wild.region===1&&Math.hypot(this.player.x-101,this.player.y-126)<36||this.wild.region===10&&Math.abs(this.player.x-180)<40)||this.fishingAt)return;if(net){if(!this.wild.fishingNet)return;if(!this.wild.netReadyAt){this.wild.netReadyAt=Date.now()+300000;this.say('Net set for five minutes.');}else if(Date.now()>=this.wild.netReadyAt){this.wild.netReadyAt=0;this.player.inventory.food+=8;this.xp('Fishing',60);this.say('+8 fish (food)');}this.save();return;}if(!this.wild.fishingPole||this.inCombat()||!this.exert(2))return;const now=Date.now(),baseTiming=fishingTiming(level(this.prog.xp.Fishing??0)),bonus=this.mealPower('fishing');const timing={wait:baseTiming.wait/(1+bonus),window:baseTiming.window*(1+bonus)};const x=this.player.x,y=this.player.y,by=Math.max(115,Math.min(475,y+(y>300?-32:32)));const bx=this.wild.region===RIVERHAVEN?310:this.wild.region===1?101:this.wild.region===3?243:180;const sprite=this.add.image(bx,by,'bobber-waiting-0').setDepth(850).setInteractive(new Phaser.Geom.Rectangle(-8,-8,48,48),Phaser.Geom.Rectangle.Contains);const line=this.add.graphics().setDepth(849);line.lineStyle(1,0xe2d9b9,.85).lineBetween(x,y-20,bx,by);const label=this.add.text(bx,by-25,'Waiting…',{fontSize:'10px',color:'#ffe6a0',backgroundColor:'#25352d'}).setOrigin(.5).setDepth(851);this.cast={x,y,bite:now+timing.wait,end:now+timing.wait+timing.window,sprite,line,label};this.fishingAt=now;if(!this.heldFish)this.held=false;this.player.swing(bx,by,'fish',500);sprite.on('pointerdown',(_p:Phaser.Input.Pointer,_x:number,_y:number,event:Phaser.Types.Input.EventData)=>{event.stopPropagation();this.reelFish();});this.say('Tap the bobber when it flashes!');}
 private wildLabel(){if(this.enemyInRange())return !this.factionTarget&&this.wild.region===3&&!this.wild.boss?'HUNT':'ATTACK';if(this.chestNearby())return 'OPEN CHEST';if(this.wild.region===1&&Math.hypot(this.player.x-284,this.player.y-115)<34)return 'CHALLENGE FENRIR';if(this.wild.region===5&&Math.hypot(this.player.x-320,this.player.y-420)<30)return 'ENTER BOG';if(this.nearMeadowPond()&&this.wild.fishingPole)return 'FISH';if(this.wild.region===1&&Math.hypot(this.player.x-101,this.player.y-126)<36&&this.wild.fishingPole)return 'FISH';if((this.wild.region===5||this.wild.region===10)&&Math.abs(this.player.x-180)<40){if(this.wild.fishingNet)return this.wild.netReadyAt?Date.now()>=this.wild.netReadyAt?'NET COLLECT':`NET ${Math.ceil((this.wild.netReadyAt-Date.now())/1000)}s`:'NET SET';if(this.wild.fishingPole)return 'FISH';return this.capacity()>0?'WATER':'SIP';}return '';}
 private wildAction(label=this.wildLabel()){if(!label)return false;if(label==='WATER'&&(this.inCombat()||this.wild.region!==5||Math.abs(this.player.x-180)>=40||this.wild.water>=this.capacity())){this.say('Cannot collect water here, in combat, or with a full container.');return true;}if((label==='ATTACK'||label==='HUNT')&&!this.enemyInRange())return true;if(label==='OPEN CHEST'){this.openChest();return true;}if(label==='ATTACK'||label==='HUNT'){this.beginCombatStrike('basic');return true;}if(this.time.now-this.lastChop<1000)return true;if(!this.exert(label==='WATER'?.5:0))return true;this.lastChop=this.time.now;if(label==='SIP'){this.drink(true);}else if(label==='WATER'){this.player.swing(180,this.player.y,'bucket');this.player.impact(180,this.player.y,0x74bde4);const amount=collectWater(this.wild.water,this.capacity());this.wild.water+=amount;this.say(amount?`+${amount} water collected (${this.wild.water}/${this.capacity()}).`:'Water container full.');}else if(label==='LEARN'){if(this.story.data.urga&&this.player.inventory.wood>=50){this.player.inventory.wood-=50;this.wild.hunter=true;}}this.save();return true;}
 private strikeLegacyCreature(outcome:StrikeResult){if(!this.enemy)return;this.enemyHP-=outcome.damage;this.playBeyondHit();this.player.impact(this.enemy.x,this.enemy.y,0xe3a46b);(this.wild.enemyHealth??={})[this.enemyKey()]=this.enemyHP;if(this.enemyHP>0)this.creaturePose(this.enemy).hit();if(this.enemyHP<=0){this.retireCreature(this.enemy);this.enemy=undefined;delete this.wild.enemyHealth[this.enemyKey()];this.wild.kills++;this.emitReaction('combat-victory');const r=this.wild.region;const boss=r===3&&!!this.wild.boss;this.noteCombatKill('wilds.creature.'+(r===3?(boss?'rabbit-king':'rabbit'):r===2?(this.kingPending()?'goblin-king':'goblin-scout'):'bandit-cutthroat'),boss?4:r===3?1:2,boss,[]);this.xp(r===3&&!this.wild.boss?'Hunting':'Combat',r===3?(this.wild.boss?250:15):this.kingPending()?250:40);if(r===3&&!this.wild.boss&&Math.random()<.001)this.discover('Golden Rabbit Pelt');this.wild.respawns[`enemy:${r}`]=Date.now()+(r===3?120000:600000);if(r===3&&this.wild.boss){this.discover('Rabbit King Trophy');this.wild.boss=false;this.wild.bossKills=(this.wild.bossKills??0)+1;this.wild.pelts=(this.wild.pelts??0)+1;this.player.inventory.food+=25;this.player.inventory.wood+=15;this.player.inventory.stone+=10;if(Math.random()<.05)this.wild.carrots=(this.wild.carrots??0)+1;if(Math.random()<.01)this.wild.crowns=(this.wild.crowns??0)+1;this.achievement('Fear the Fluff');}else if(r===3){this.player.inventory.food+=3;this.harvestIngredient('rabbit');(this.wild.materials??={}).pelt=((this.wild.materials??={}).pelt??0)+1+extraUnit(this.mastery('Hunting').speed);this.player.inventory.wood+=this.wild.stolen??0;this.wild.stolen=0;this.wild.rabbits=(this.wild.rabbits??0)+1;if(this.wild.rabbits%5===0&&!this.wild.bossKills){this.wild.boss=true;this.wild.respawns['enemy:3']=0;this.say('A harmless white rabbit appears. RUN AWAY!');this.achievement('What is the worst that could happen?');}}else{if(r===2){if(this.kingPending()){const site=settlementById.get('crown-clearing')!;const world=this.factionWorld;discoverSettlement(world,site,Date.now());const result=damageSettlement(world,site,'commander',0,Date.now(),true,this.wild.day??1);if(result){const loot=this.wild.wildsLoot??={};for(const award of result.awards)loot[award]=(loot[award]??0)+1;this.factionNews(result.incidents,'Goblin King defeated',[this.factionText('commander_defeated','goblins',site),this.factionText('commander_unique_reward_claimed','goblins',site)]);this.emitReaction('milestone.faction-commander-defeat');}this.discover('Goblin King Trophy');this.wild.goblinKingDefeated=true;this.player.inventory.wood+=15;this.player.inventory.stone+=10;this.achievement('King of the Clearing');this.say('Goblin King defeated! Treasure unlocked.');}else{this.factionNews(recordFactionEvent(this.factionWorld,'goblins','member',Date.now()));this.wild.goblins=(this.wild.goblins??0)+1;if(this.wild.goblins===6){this.wild.respawns['enemy:2']=0;this.say('6/6 goblins defeated! A Goblin Camp has appeared.');}}this.goblinStatus?.setText(this.goblinObjective());}if(r===8){this.factionNews(recordFactionEvent(this.factionWorld,'bandits','member',Date.now()));this.emitReaction('milestone.bandit-victory');}this.wild.raids++;this.wild.loot++;this.player.inventory.wood+=3;}}this.save();}
 private say(s:string, notice?:DesktopNotice){this.notice=s;this.noticeUntil=this.time.now+4500;this.desktopNotice=!!notice;if(notice)this.responsive.notify(notice);}
 private desktopNotice=false;
 private achievement(s:string){const list=this.wild.achievements??=[];if(!list.includes(s))list.push(s);}
 private enemyKey(){return this.kingPending()?'goblin-king':this.wild.region===3&&this.wild.boss?'boss':`enemy:${this.wild.region}`;}
 private spawnEnemy(){if(this.stageFactionEnemy())return;const r=this.wild.region;if(this.regionalCreatures(r).length && !(r===3&&(this.wild.boss||(!this.wild.wildsActive?.[3]&&this.wild.kills%2===0)))){this.spawnWildCreature();return;}if(this.enemy||![2,3,8].includes(r)||(!this.kingPending()&&Date.now()<(this.wild.respawns[`enemy:${r}`]??0)))return;const kind=r===3?'rabbit':r===2?'goblin':'bandit';this.bossTurn=0;this.activeVariant='normal';this.targetCleared=false;this.strikeFamily=undefined;encounterRecord(combatProgress(this.prog),'wilds.creature.'+(r===3?(this.wild.boss?'rabbit-king':'rabbit'):r===2?(this.kingPending()?'goblin-king':'goblin-scout'):'bandit-cutthroat'),'normal');this.enemyHP=Math.min(this.wild.enemyHealth?.[this.enemyKey()]??Infinity,this.combatEnemyMax());this.enemy=this.add.sprite(180,300,kind+'-anim',0).setOrigin(.5,1).setDepth(300);if(this.kingPending())this.enemy.setScale(1.65).setTint(0xffcc77);if(!this.placeCreature(this.enemy,kind,this.kingPending()||r===3&&!!this.wild.boss)){this.enemy=undefined;return;}this.enableTargetSelection(this.enemy);this.wildObjects.push(this.enemy);this.enemyBar?.destroy();this.enemyBar=new HealthBar(this);if(this.kingPending()){const site=settlementById.get('crown-clearing')!;const world=this.factionWorld;if(this.nearSettlement(49)===site){discoverSettlement(world,site,Date.now());siteState(world,site).commanderKnown=true;this.narrateFaction('commander_discovered',site);}const camp=this.add.rectangle(180,275,100,72,0x493522,.85).setStrokeStyle(2,0xb69a65).setDepth(3);const sign=this.add.text(180,235,'GOBLIN CAMP — KING',{fontSize:'11px',color:'#ffdb88',backgroundColor:'#382719'}).setOrigin(.5).setDepth(290);this.wildObjects.push(camp,sign);}this.attackAt=0;this.hitAt=0;}
 private updateEnemy(delta:number){
  this.updateFactionTerritory();
  this.spawnEnemy();
  if(this.wildCreature){this.updateWildCreature(delta);return;}
  const e=this.enemy;
  if(!e)return;
  const route=this.creatureRoutes.get(e)!;
  if(this.recoverCreature(e,route))return;
  const p=this.player,r=this.wild.region,boss=r===3&&!!this.wild.boss,bunny=r===3&&!boss;
  const d=Math.hypot(p.x-e.x,p.y-e.y),now=this.time.now,kind=r===3?'rabbit':r===2?'goblin':'bandit';
  const allegiance=r===2?'goblins':r===8?'bandits':undefined;
  const clear=this.creatureContact(e),engaged=d<150&&route.canPursue(e,now)&&
   (!allegiance||this.kingPending()||this.factionWorld.reputation[allegiance].score<10||this.enemyHP<this.combatEnemyMax()),pose=this.creaturePose(e);
  if(this.hitAt&&now>=this.hitAt){
   this.hitAt=0;
   const special=this.bossContact(e,rabbitKingCombat.damage,this.enemyRank());
   pose.contact();
   if(special??(d<42&&clear)){
    if(special===undefined){
     this.markCombat();
     this.incomingCombat((boss?rabbitKingCombat.damage:this.kingPending()?18:this.earlyLegacyEnemy().damage)*((this.wild.clock??420)<300||(this.wild.clock??420)>=1380?1.25:1),this.enemyRank());
    }
    if(boss){
     this.say(this.wild.health>0?'The rabbit takes an arm. Gruk is reconsidering his career.':'Technically unarmed. Run away!');
     if(this.wild.health<=0)this.achievement('Technically Unarmed');
    }
    if(this.wild.health<=0){this.die(boss?'rabbit boss':this.kingPending()?'Goblin King':kind);return;}
   }
  }
  if(bunny&&d<30&&clear&&now>this.stealAt){
   this.stealAt=now+5000;
   if(Math.random()<.2&&p.inventory.wood>0){
    const n=Math.min(p.inventory.wood,1+Math.floor(Math.random()*5));
    p.inventory.wood-=n;this.wild.stolen=(this.wild.stolen??0)+n;
    this.say('A bunny stole '+n+' wood!');this.achievement('Petty Theft');this.save();
   }
  }
  if(this.hitAt)return;
  if(!bunny&&engaged&&clear&&d<36&&now>=this.attackAt){
   if(!boss||!this.telegraphBoss(e,'rabbit-king')){
    this.attackAt=now+(this.kingPending()?1100:boss?1500:this.earlyLegacyEnemy().attackMs);this.hitAt=now+300;
   }
   this.markCombat();pose.attack(p,this.hitAt-now,!!this.bossStrike);return;
  }
  const returning=!engaged&&Math.hypot(e.x-route.home.x,e.y-route.home.y)>4;
  if(engaged&&(bunny||d>28||!clear)||returning){
   const step=Math.min(delta,50)/1000*(boss?280:bunny?145:75)*(returning?.55:1);
   const point=bunny&&engaged?route.evade(e,p,step):route.move(e,returning?route.home:p,step,now,returning);
   if(point&&(point.x!==e.x||point.y!==e.y)){
    pose.move(point,delta,returning?'walk':bunny?'flee':'run');return;
   }
  }
  pose.idle();
 }
 private hutTexture(i:number){const l=this.wild.huts?.[i]??1;return l===1?'hut':`hut${l}`;}
 private openHut(i:number,h:Phaser.GameObjects.Sprite){if(this.menu||this.wild.region!==4||Phaser.Math.Distance.Between(this.player.x,this.player.y,h.x,h.y)>85)return;this.held=false;const level=this.wild.huts?.[i]??0,cap=[0,4,6,8,12,20][level],costs=[hutCost(this.story.data.huts),...hutUpgrades];this.panel(`Hut ${i+1} • Level ${level}`,`Housing capacity: ${cap}\nPopulation: ${this.villagePopulation()}\nResidents assigned automatically`,[[level===0?'Build hut':level===5?'Maximum level':`Upgrade: ${costText(costs[level])}`,()=>{if(level===0){if(this.story.hut(this.camp.storage)){this.emitReaction('building-built');this.xp('Construction',100);if(!this.camp.built.includes('hut'))this.camp.built.push('hut');}}else if(level<5&&spend(this.camp.storage,costs[level])){this.wild.huts![i]++;this.responsive.notify({title:'Hut upgraded',detail:'Level '+(level+1)+' · Housing for '+[0,4,6,8,12,20][level+1],icon:'icon-build.png'});}else if(level<5&&!isMobileLayout())this.say('This upgrade requires '+costText(costs[level])+'.');this.refreshBuildings();this.save();}],['Enter hut',()=>{if(level)this.interior(level);else this.say('Build the hut first.');}]]);}
 private nearHut(){if(this.wild.region!==4)return undefined;return [this.camp.hutSprite,...this.extraHuts].map((h,i)=>({h,i})).find(({h})=>Phaser.Math.Distance.Between(this.player.x,this.player.y,h.x,h.y)<42);}
 private eat(){if(this.menu||this.deathOverlay)return;if(this.inCombat()){this.say("Cannot eat during combat.");return;}if(!this.player.inventory.food){this.say('No carried food.');return;}this.player.inventory.food--;this.wild.stamina=Math.min(this.foodCaps().stamina,(this.wild.stamina??100)+5);this.wild.hunger=Math.min(100,this.wild.hunger+15*(1+this.mastery('Cooking').speed));this.xp('Cooking',5);this.save();}
 private inCombat(){return Date.now()<(this.wild.combatUntil??0);}
 private combatOpponent?:Phaser.GameObjects.Sprite;
 private markCombat(){this.finishCampRest();this.lastCombat=this.time.now;this.wild.combatUntil=Date.now()+COMBAT_MS;this.combatOpponent=this.enemy;}
 private capacity(){return waterCapacity(this.wild.bucket,this.wild.waterTier??0);}
 private drink(river=false){if(this.menu||this.deathOverlay)return;if(this.inCombat()){this.say('Cannot drink during combat.');return;}if(river&&(this.wild.region!==5||Math.abs(this.player.x-180)>=40))return;if(!river&&!this.wild.water){this.say('No carried water.');return;}const now=Date.now();if(!canDrink(this.wild.thirst,now,this.wild.drinkReadyAt??0,this.wild.combatUntil??0)){this.say(this.wild.thirst>=100?'Already hydrated.':'Wait before drinking again.');return;}if(!river)this.wild.water--;this.wild.thirst=Math.min(100,this.wild.thirst+20);this.wild.drinkReadyAt=now+DRINK_MS;this.save();playBeyondEffect(this,"drink");}
 private swingRest=false;
 private startCampRest(swing=false){
  if(this.inCombat()){this.say('Cannot rest during combat.');return;}
  if(this.wild.region!==4||!this.story.data.fire||Math.hypot(this.player.x-360,this.player.y-410)>55){this.say('Move closer to the campfire to rest.');return;}
  this.beginRest(swing);
 }
 private beginRest(swing=false){
  if(this.resting||this.player.gatheringBusy||this.inCombat()||this.cast)return;
  this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();
  this.swingRest=swing;this.resting=true;this.campRestTick=0;this.restSeconds=0;
  this.emitReaction('milestone.rest');this.player.sit();this.say('Resting • use Stop Rest or move to stand.');
 }
 private finishCampRest(){
  if(!this.resting)return;
  this.swingRest=false;this.player.setAngle(0);this.resting=false;this.campRestTick=0;
  this.held=false;this.player.stand();this.save();this.say('Stopped resting.');
 }
 private tickRest(delta:number,caps:{health:number;stamina:number}){
  this.campRestTick+=Math.min(delta,1000);
  if(this.swingRest)this.player.setAngle(Math.sin(this.time.now/220)*12);
  if(this.campRestTick<1000)return;
  this.campRestTick-=1000;this.restSeconds++;
  this.wild.stamina=Math.min(caps.stamina,(this.wild.stamina??100)+(this.swingRest?3:1));
  const recovery=this.hutRoom?[25,40,60,80,100][this.hutRoom.level-1]??25:25;
  this.wild.health=Math.min(caps.health,this.wild.health+recovery/30);
  if(this.swingRest&&this.restSeconds===30){this.wild.tirelessUntil=Date.now()+300000;this.save();}
 }
 private villageBuildings():PlacedBuilding[]{const ids=this.camp.built.filter(b=>b!=='hut'&&b!=='chest');return [{kind:'hut',x:this.camp.hutSprite.x,y:this.camp.hutSprite.y},...this.extraHuts.map(h=>({kind:'hut' as const,x:h.x,y:h.y})),...this.structures.map((h,i)=>({kind:ids[i],x:h.x,y:h.y})),{kind:this.hasChest()?'chest':'stockpile',x:this.camp.stockSprite.x,y:this.camp.stockSprite.y}];}
 private nearVillageDoor(){if(this.wild.region!==4||this.hutRoom||this.inCombat()||this.cast)return;const ids=this.camp.built.filter(b=>b!=='hut'&&b!=='chest');const doors=[...[this.camp.hutSprite,...this.extraHuts].map((h,i)=>({kind:'hut' as Building,x:h.x,y:h.y,index:i})),...this.structures.map((h,i)=>({kind:ids[i],x:h.x,y:h.y,index:-1}))];return doors.filter(d=>d.kind!=='hut'||(this.wild.huts?.[d.index]??0)>0).map(d=>({...d,door:buildingDoor(d)})).filter(d=>Math.hypot(this.player.x-d.door.x,this.player.y-d.door.y)<14).sort((a,b)=>Math.hypot(this.player.x-a.door.x,this.player.y-a.door.y)-Math.hypot(this.player.x-b.door.x,this.player.y-b.door.y))[0];}
 private enterVillageDoor(){const d=this.nearVillageDoor();if(!d||this.inCombat()||this.menu||this.deathOverlay)return;this.interior(d.kind==='hut'?(this.wild.huts?.[d.index]??1):1,d.kind==='hut'?undefined:d.kind);}
 private villageCollision(x:number,y:number,buildings=this.villageBuildings()){return villageBarrierBlocked(x,y,this.camp.built.includes('fortress'))||(this.camp.built.includes('fortress')&&gateBlocked(x,y,this.gateState))||(this.wild.well&&Math.hypot(x-villageFeatures.well.x,y-villageFeatures.well.y)<12)||this.homeTrees.some(t=>t.active&&t.kind!=='food'&&Math.hypot(x-t.x,y-t.y)<(t.kind==='wood'?8:11))||buildings.some(b=>buildingBlocked(x,y,b));}
 private drawVillageGates(){this.gateArt?.destroy();this.gateArt=undefined;if(this.camp.built.includes('fortress'))this.gateArt=drawGates(this,this.gateState).setVisible(this.wild.region===4&&!this.hutRoom);}
 private toggleVillageGate(){const id=nearbyGate(this.player.x,this.player.y);if(!id)return;const next=!this.gateState[id];if(next&&gateBlocked(this.player.x,this.player.y,{[id]:true})){this.say('Step clear of the gate.');return;}this.gateState[id]=next;this.drawVillageGates();this.say(next?'Gate closed.':'Gate opened.');}
 private interior(level:number,building?:Building){if(this.hutRoom||this.wild.region!==4||this.inCombat()||this.menu||this.deathOverlay||this.cast)return;this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const returnX=this.player.x,returnY=this.player.y;const shield=this.add.zone(360,485,2720,2720).setDepth(1999).setInteractive().on('pointerdown',(pointer:Phaser.Input.Pointer,_x:unknown,_y:unknown,e:Phaser.Types.Input.EventData)=>{e.stopPropagation();const clicked=pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;const action=roomAction(this.player.x,this.player.y,building);const station=roomStations(building).find(entry=>entry.label===action);if(action==='LEAVE HUT'?clicked.y>=392&&clicked.y<=449&&Math.abs(clicked.x-180)<39:station&&clicked.x>=station.x-14&&clicked.x<=station.x+station.width+14&&clicked.y>=station.y-75&&clicked.y<=station.y+station.height)this.act();});const art=drawHutInterior(this,building);this.hutRoom={level,building,returnX,returnY,art,shield};playBeyondEffect(this,"door-open");this.cameras.main.stopFollow();this.responsive.setWorldBounds(360,445,true);this.player.setPosition(hutEntry.x,hutEntry.y).setDepth(2001);this.say(building==='hall'?'Use the map table for village business or the stove to cook.':building?'Approach the work station, or the doorway to leave.':'Approach the bed to rest, or the doorway to leave.');}
 private hutRestMenu(){const level=this.hutRoom?.level;if(!level)return;this.panel('Inside the hut',`HP ${Math.ceil(this.wild.health)}/100 - Stored food ${this.camp.storage.food}`, [['Rest free',()=>this.rest(level,false)],['Sleep: 5 food',()=>this.rest(level,true)]]);}
 private leaveHut(){this.finishCampRest();const room=this.hutRoom;if(!room)return;this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();room.art.destroy();room.shield.destroy();this.hutRoom=undefined;playBeyondEffect(this,"door-close");this.responsive.setWorldBounds(VILLAGE.width,VILLAGE.height);const pos=safeVillagePosition(room.returnX,room.returnY,(x,y)=>this.villageCollision(x,y));this.player.setPosition(pos.x,pos.y).setDepth(pos.y);this.cameras.main.startFollow(this.player,true,1,.12).centerOn(pos.x,pos.y);this.save();}
 private rest(level:number,sleep:boolean){if(!sleep){this.beginRest();return;}if(this.inCombat()){this.say("Cannot rest during combat.");return;}if(sleep&&this.wild.lastSleep!==undefined&&this.wild.lastSleep===this.wild.day){this.say("Already slept today. Rest instead.");return;}if(sleep&&!spend(this.camp.storage,{food:5})){this.say('Need 5 stored food.');return;}this.save();let left=sleep?[60,50,40,30,15][level-1]:30;this.panel(sleep?'Sleeping':'Resting','Recovery in progress. Stay inside until finished.',[]);const panel=this.menu;this.sleeping=sleep;const timer=this.time.addEvent({delay:1000,loop:true,callback:()=>{if(this.menu!==panel&&!sleep){timer.remove();return;}left--;if(!sleep)this.wild.stamina=Math.min(this.foodCaps().stamina,(this.wild.stamina??100)+1);if(!sleep)this.wild.health=Math.min(this.foodCaps().health,this.wild.health+[25,40,60,80,100][level-1]/30);if(left<=0){timer.remove();this.sleeping=false;if(sleep){this.wild.health=this.foodCaps().health;this.wild.stamina=this.foodCaps().stamina;this.wild.clock=420;this.wild.day=(this.wild.day??1)+1;this.wild.lastSleep=this.wild.day;}if(this.menu===panel)this.closeMenu();this.save();this.say('Gruk is rested.');}else this.say(`Resting: ${left}s`);}});}
 private help(){if(this.deathOverlay||this.menu)return;this.panel('Adventurer guide','Space / action: interact nearby.\nHut: enter, rest or sleep.\nEAT / F: consume carried food.\nDRINK: consume carried water.\nChest: open and take all.\nMove away from enemy swings.',[[`Touch controls: ${this.responsive.touchMode()}`,()=>{this.responsive.cycleTouch();this.help();}],['Reset tutorial tips',()=>{this.wild.tips=[];this.save();}], [this.wild.tipsOff?'Enable tips':'Disable tips',()=>{this.wild.tipsOff=!this.wild.tipsOff;this.save();}]]);}
 private tutorial(){if(this.menu||this.wild.tipsOff||this.player.gatheringBusy||this.held)return;const w=this.wild;const seen=w.tips??=[];const label=this.wildLabel();const tips:[string,boolean,string][]=[['hut',!this.nearTree()&&!!this.nearHut()&&this.story.data.huts>0,'Approach the hut and press Space or ENTER HUT. Select Enter hut, then rest or sleep.'],['chest',label.startsWith('OPEN'),'Press Space or the action button to open the chest, then Take all.'],['health',w.health<50,'Return to your hut to rest. Water restores thirst only. Rest to recover health.'],['food',w.hunger<50,'Tap EAT or press F to consume carried food.'],['water',w.thirst<50,'Drink directly at Riverbend before crafting a bucket. Craft an iron bucket in Village > Craft to carry water.'],['travel',w.region!==4,'Walk to map edges to explore. Return to Blackroot to deposit supplies.'],['combat',label==='ATTACK'&&!w.boss,'Press ATTACK or Space to strike. Move away during enemy windup.'],['tree',!!this.nearTree(),'Approach a resource and press Space or the action button to gather.']];const tip=tips.find(([id,ready])=>ready&&!seen.includes(id));if(tip){seen.push(tip[0]);this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();this.say(tip[2]);this.save();}}
 private panel(title:string,body:string,buttons:[string,()=>void][],portrait?:string){this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const journal=title.includes('Quest')||title.includes('Milestone')||title==='Story archive';const ui=this.responsive.openDialog(title,()=>this.closeMenu(),journal?'quests':undefined,journal);this.menu=ui.token;if(title.startsWith('Quest complete')||title.startsWith('Milestone complete'))ui.mark('completion');if(portrait){const image=document.createElement('img');image.className='orc-npc-portrait orc-survivor-portrait';image.src=portrait;image.alt='';ui.add(image);}ui.note(body);if(buttons.length===1)ui.primary(()=>{this.closeMenu();buttons[0][1]();});buttons.forEach(([label,fn])=>ui.row(label,'','Select',()=>{this.closeMenu();fn();}));}
 private campaignNarrativeContext(){const p=this.prog;return {quest:this.wild.quest??0,done:this.wild.campaignDone??[],scout:!!this.wild.scout,relic:!!this.wild.relic,urga:this.story.data.urga,hall:this.story.data.hall,population:this.villagePopulation(),regions:this.wild.discovered,fullyEquipped:!!p.equipped.weapon&&(['head','chest','hands','legs','feet','waist'] as const).every(slot=>!!p.equipped[slot])};}
 private questInfo(){const d=this.story.data,s=this.camp.storage,w=this.wild;return {names:['A Flicker in the Ashes','The Last Lumberjack','Shelter From the Rain','Stone and Sweat','The Missing Scout','The Lumber Yard','Shadows in the Woods','Raising the Great Hall','The Truth of the Fire','Blackroot Reborn'],goals:[this.fireObjective(),`Chop trees ${w.trees??0}/10; deposit wood ${w.deposited??0}/30`,`Build hut (${d.huts}/1); gather wood ${d.harvests.wood}/50`,`Store stone ${s.stone}/20`,`Recover scout pack and return (${w.returnedScout?'done':'pending'})`,`Build Lumber Yard; assign lumberjack (${this.camp.workers.wood}/1)`,`Defeat goblins ${w.goblins??0}/5`,`Build Great Hall (${d.hall}/1) • ${costText(hallCosts[0])}`,`Defeat Goblin King and recover relic`,`Population ${this.villagePopulation()}/10; store 500 wood and 250 stone`],ready:[d.fire,d.huts>0||((w.trees??0)>=10&&(w.deposited??0)>=30),d.huts>0,d.harvests.stone>=20&&(s.stone>=20||d.hall>0||this.camp.built.includes('yard')),!!w.returnedScout,this.camp.built.includes('yard')&&(this.camp.workers.wood>0||d.hall>0),(w.goblins??0)>=5,d.hall>0,!!w.relic,this.villagePopulation()>=10&&s.wood>=500&&s.stone>=250]};}
 private advanceQuest(){if(this.menu||this.deathOverlay||this.player.gatheringBusy||this.held||this.resting||this.enemyInRange())return;const q=this.wild.quest??0,info=this.questInfo();if(q<info.names.length&&info.ready[q]){this.wild.quest=q+1;const stock=this.camp.storage;if(q===0)stock.wood+=10;if(q===5)stock.wood+=50;const stories=['The first flame rises from the ashes. Gruk has a home to rebuild.','The timber piles grow. Perhaps the forest has not forgotten Blackroot.','A roof stands where ruins once lay. There is room for another survivor.','Stone will give the village foundations that fire cannot easily take.','The missing scout’s belongings have returned. The trails hold more secrets.','The sound of axes returns to Blackroot. Gruk is no longer rebuilding alone.','He returned with more questions than answers, but at least they were better questions.','The Great Hall stands again. The clan has a place to gather.','He wiped soot from the mark. Recovering it explained where it had gone, not why it had been taken.','The village lives again. Its story is far from over.'];const authored=campaignCompletion(campaignNarratives[q],this.campaignNarrativeContext());this.story.record(stories[q]);this.save();this.panel('Quest complete: '+info.names[q],stories[q]+(authored&&authored!==stories[q]?'\n\n'+authored:'')+'\n\nNext quest: '+(info.names[q+1]??this.campaignInfo().find((_,i)=>!(this.wild.campaignDone??[]).includes(i))?.name??'Campaign complete')+'\n'+(info.goals[q+1]??''),[['Continue',()=>{}]]);return;}const done=this.wild.campaignDone??=[];const quests=this.campaignInfo();const i=quests.findIndex((v,i)=>v.ready&&!done.includes(i));if(i<0)return;const v=quests[i];done.push(i);this.camp.storage.food+=v.reward;this.story.record(v.story);this.save();const next=quests.find((_,j)=>!done.includes(j));this.panel('Milestone complete: '+v.name,v.story+(campaignCompletion(campaignNarratives[i+10],this.campaignNarrativeContext())?'\n\n'+campaignCompletion(campaignNarratives[i+10],this.campaignNarrativeContext()):'')+'\n\nReward: '+v.reward+' food deposited in village storage.\n\n'+(next?'Next campaign objective: '+next.name+'\n'+next.goal:'Campaign complete.'),[['Continue',()=>{}]]);}
 private campaignInfo(){const w=this.wild,p=this.prog;return campaign({urga:this.story.data.urga,chest:this.hasChest(),pole:!!w.fishingPole,fishXP:p.xp.Fishing??0,well:!!w.well,plots:w.farmPlots?.length??0,farmXP:p.xp.Farming??0,granary:!!w.granary,rabbitVictory:!!w.bossKills,leatherGear:gear.filter(g=>g.skill==='Leatherworking'&&p.owned.includes(g.id)).length,armed:gear.some(g=>g.slot==='weapon'&&p.owned.includes(g.id)),regions:new Set(w.discovered.filter(r=>r<9)).size,relic:!!w.relic,hall:this.story.data.hall,population:this.villagePopulation(),fortress:this.camp.built.includes('fortress'),irrigation:!!w.irrigation});}
 private openCampaign(){if(this.menu||this.deathOverlay)return;const ui=this.responsive.openDialog('The Ashes of Blackroot',()=>this.closeMenu(),'quests',true);this.menu=ui.token;ui.row('Factions','Discovered settlements and standings','Open factions',()=>{this.closeMenu();this.openFactions();});this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const done=this.wild.campaignDone??=[];const quests=this.campaignInfo();ui.note(`Campaign milestones: ${done.length}/${quests.length}. Complete objectives in any order. Rewards are granted automatically when safe.`);quests.forEach((q,i)=>{const claimed=done.includes(i);const narrative=claimed?campaignCompletion(campaignNarratives[i+10],this.campaignNarrativeContext()):campaignOpening(campaignNarratives[i+10],this.campaignNarrativeContext());if(narrative)ui.note(q.name+': '+narrative);ui.row(q.name,claimed?q.story:q.goal+` • Reward: ${q.reward} food`,claimed?'Complete':q.ready?'Claim':'Pending',()=>{if(done.includes(i)||!this.campaignInfo()[i].ready)return;done.push(i);this.camp.storage.food+=q.reward;this.story.record(q.story);this.save();this.closeMenu();this.openCampaign();},!claimed&&q.ready);});ui.row('Story archive','Read the memories of Blackroot','Read',()=>{this.closeMenu();this.panel('Story archive',this.story.data.entries.join('\n\n')||'The story has only just begun.',[]);});}
 private openQuest(){const q=this.wild.quest??0,info=this.questInfo();const current=campaignNarratives[q];const opening=current&&campaignOpening(current,this.campaignNarrativeContext());this.panel('Quest journal',info.names.map((n,i)=>(i<q?'✓ ':i===q?'→ ':'🔒 ')+n+(i===q?'\n'+info.goals[i]:'')).join('\n')+(opening?'\n\n'+opening:''),[]);}
 private closeMenu(){if(this.sleeping)return;this.menu?.destroy();this.menu=undefined;this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();}
 private emitReaction(event:import('../systems/NarrativeEvents').NarrativeEvent){if(!this.wild.narrativeEvents)return;queueReaction(this.wild.narrativeEvents,event,Date.now(),{region:this.wild.region,urga:this.story.data.urga,huts:this.story.data.huts});}
 private installDevelopmentReaction(){
  if(!import.meta.env.DEV||authoredReactions.some(r=>r.id==='dev.reward-fixture'))return;
  authoredReactions.push({id:'dev.reward-fixture',event:'skill-level',text:'Development fixture: choose a reward.',priority:100,once:false,cooldownMs:2000,choices:[{id:'food',label:'Take one food',effects:[{kind:'resource',resource:'food',amount:1},{kind:'flag',id:'dev.chose-food',value:true}]},{id:'wood',label:'Take one wood',effects:[{kind:'resource',resource:'wood',amount:1},{kind:'flag',id:'dev.chose-wood',value:true}]}]});
 }
 private deferredReaction?:string;
 private presentReaction(){
  if(this.menu||this.inCombat()||this.cast||this.deathOverlay||this.wild.pendingDeath||this.resting||this.player.gatheringBusy||this.held)return;
  const state=this.wild.narrativeEvents;if(!state?.pending?.length)return;
  const ambient=takeAmbientReaction(state,Date.now(),document.querySelector<HTMLInputElement>('#orc-ambient-commentary')?.checked!==false);
  if(ambient){this.say(ambient.text);this.save();}
  const pending=state.pending;if(!pending?.length||pending[0]===this.deferredReaction||isAmbientReaction(pending[0]))return;
  const reaction=authoredReactions.find(d=>d.id===pending[0]);if(!reaction){pending.shift();return;}
  const ui=this.responsive.openDialog('Gruk',()=>{this.deferredReaction=reaction.id;this.closeMenu();});this.menu=ui.token;ui.note(reaction.text);
  const occurrence=(state.occurrences[reaction.id]??0)+1;
  for(const choice of reaction.choices??[{id:'continue',label:'Continue',effects:[]}])ui.row('', '',choice.label,()=>{if(this.menu!==ui.token||this.inCombat()||this.cast||this.deathOverlay||!state.pending?.includes(reaction.id)||(state.occurrences[reaction.id]??0)+1!==occurrence)return;const next=restoreReactionState(state);next.pending=next.pending!.filter(id=>id!==reaction.id);next.occurrences[reaction.id]=occurrence;next.lastShown[reaction.id]=Date.now();const snapshot=this.captureSave();snapshot.wild={...snapshot.wild,narrativeEvents:next,narrativeDecisions:[...(this.wild.narrativeDecisions??[]),reaction.id+':'+choice.id].slice(-200)};const receipt='event:'+reaction.id+(reaction.once?'':':'+occurrence);if(!this.commitNarrative(snapshot,receipt,choice.effects)){this.say('Saving unavailable. Please try again.');return;}this.wild.narrativeEvents=next;this.wild.narrativeDecisions=snapshot.wild.narrativeDecisions;this.closeMenu();});
 }
 private captureSave(){return {version:2 as const,wild:this.wild,storage:this.camp.storage,axeLevel:this.player.axeLevel,pickaxeLevel:this.player.pickaxeLevel,x:this.hutRoom?.returnX??this.player.x,y:this.hutRoom?.returnY??this.player.y,inventory:this.player.inventory,built:this.camp.built,workers:this.camp.workers,story:{...this.story.data,elapsed:Math.floor(this.production)}};}
 private commitNarrative(snapshot:ReturnType<MainScene['captureSave']>,id:string,effects:TransactionEffect[]){if(this.resetting)return false;const committed=commitSaveTransaction(snapshot,id,effects,candidate=>SaveSystem.save(candidate));this.saveFailed=!committed;if(!committed)return false;this.player.inventory=committed.inventory;this.wild.narrative=committed.wild!.narrative;this.wild.narrativeReceipts=committed.wild!.narrativeReceipts;this.wild.gold=committed.wild!.gold;this.wild.progression=committed.wild!.progression;this.wild.npcState=committed.wild!.npcState;this.questTransactionNotice(id);return true;}
 private questTransactionNotice(receipt:string) {
  const match=receipt.match(/^quest:(quests\.\d+):(accept|complete|reward)$/);
  if(!match)return;
  if(match[2]!=='accept')playBeyondEffect(this,'quest-complete');
  if(isMobileLayout())return;
  const detail=desktopSideQuests[match[1]]?.[0];
  if(detail)this.responsive.notify({title:match[2]==='accept'?'Quest accepted':'Quest completed',detail,icon:'icon-story.png'});
 }
 private updateMusic(){
  const engaged=!!this.enemy?.active&&!this.wild.pendingDeath;
  const creature=this.wildCreature;
  const boss=creature?(isFrontierCreature(creature)&&!!creature.boss)||creature.id==='wilds.creature.fenrir-the-white-fang':
   this.wild.region===3&&!!this.wild.boss||this.kingPending();
  const combat=engaged&&this.combatOpponent===this.enemy&&this.inCombat();
  this.ambience?.updateMusic(musicFor(this.wild.region,combat,engaged&&boss&&(combat||this.enemyInRange())));
 }
 private save():boolean{
  if(this.resetting)return false;
  this.saveFailed=!SaveSystem.save(this.captureSave());
  if(this.saveFailed)return false;
  for(const row of this.masteryNotices.splice(0)){
   this.emitReaction(`milestone.${row.id}`);
   this.say('Discovered: '+row.name,{title:row.rarity+' discovery',detail:([row.feedback??row.quantity+' × '+wildLootName(row.itemId),gear.find(item=>item.id===discoveryEquipment(row.id))?.name].filter(Boolean)).join(' · '),icon:'icon-story.png',rarity:row.rarity});
  }
  return true;
 }
 update(_time:number,delta:number){
  if(this.enemy)this.creaturePose(this.enemy).tick();
  for(const {actor} of this.reinforcements)this.creaturePose(actor).tick();
  const now=Date.now();const state=this.wild.culinary;this.updateMusic();this.updateCombatHud(now);
 if(state?.active&&state.active.endsAt<=now)delete state.active;
 const caps=this.foodCaps();
 if(this.wild.health>caps.health)this.wild.health=caps.health;
 if((this.wild.stamina??100)>caps.stamina)this.wild.stamina=caps.stamina;
 const meal=state?activeFood(state,now):undefined;
 const mealSeconds=meal?Math.ceil((state!.active!.endsAt-now)/1000):0;
 const staminaRegen=this.mealPower('staminaRegen');
 if(staminaRegen&&!this.menu&&!this.deathOverlay&&!this.inCombat())this.wild.stamina=Math.min(caps.stamina,(this.wild.stamina??100)+staminaRegen*Math.min(delta,1000)/1000);
 if(!this.deathOverlay&&!this.wild.pendingDeath&&hasStatus(combatProgress(this.prog),'venom',now)&&now>=this.nextPoison){
  this.nextPoison=now+1400;
  const poison=resolveStrike({level:99},this.combatSheet().stats,{damage:2,type:'venom'},()=>.5);
  this.wild.health=Math.max(0,this.wild.health-poison.damage);
  if(this.wild.health<=0){this.die('Venom');return;}
 }
 this.updateFishing();if(!this.menu&&!this.deathOverlay)this.updateNpc(now);this.drawFarm(now);for(const t of this.trees)t.tick(now);if(this.wild.pendingDeath){this.showDeath();return;}if(!this.menu){this.wild.clock=(this.wild.clock??420)+Math.min(delta,1000)*.0004;if(this.wild.clock>=1440){this.wild.clock-=1440;this.wild.day=(this.wild.day??1)+1;}}const clock=this.wild.clock??420;const currentNight=clock<300||clock>=1380;this.updateVillageLife(now,currentNight,delta);this.ambience?.update(this.wild.region,currentNight,(this.wild.region===4&&(this.hutRoom?(this.hutRoom.building==='smith'||roomAction(this.player.x,this.player.y,this.hutRoom.building)==='COOKBOOK'):this.story.data.fire&&this.atVillageFeature(villageCommons.fire,75)))||(this.wild.region===1&&Math.hypot(this.player.x-68,this.player.y-397)<65),this.player,this.hutRoom?.building==="smith");if(this.previousNight!==undefined&&this.previousNight!==currentNight)this.emitReaction(currentNight?'night':'day');this.previousNight=currentNight;const hour=clock/60;const night=hour<5||hour>=23;const shade=night?.35:hour<7?(7-hour)*.175:hour>=21?(hour-21)*.175:0;const brightness=`brightness(${(1-shade).toFixed(2)})`;if(this.game.canvas.style.filter!==brightness)this.game.canvas.style.filter=brightness;const clockText=String(Math.floor(hour)).padStart(2,'0')+':'+String(Math.floor(clock%60)).padStart(2,'0');const timeLabel=`Day ${this.wild.day??1} ${clockText} · STA ${Math.floor(this.wild.stamina??100)}${(this.wild.tirelessUntil??0)>now?` · Tireless ${Math.ceil(((this.wild.tirelessUntil??0)-now)/1000)}s`:""}`;this.responsive.isolateWorld();if(!this.menu&&!this.transitioning){const v=this.joystick.vector.clone();const k=this.keys;
 if(isMobileLayout()){v.x+=Number(k.D.isDown||k.RIGHT.isDown)-Number(k.A.isDown||k.LEFT.isDown);v.y+=Number(k.S.isDown||k.DOWN.isDown)-Number(k.W.isDown||k.UP.isDown);}
 else{const movement=this.gameKeyboard.movement();v.x+=movement.x;v.y+=movement.y;}
 if(v.lengthSq()){this.heldGather=undefined;this.heldFish=undefined;}if(v.lengthSq())this.combatFacing={x:v.x/v.length(),y:v.y/v.length()};
 if(hasStatus(combatProgress(this.prog),'slow',now))v.scale(.58);
 this.cameras.main.setFollowOffset(0,Phaser.Math.Linear(this.cameras.main.followOffset.y,-Math.sign(v.y)*18,.12));if(this.cast&&v.lengthSq())this.cancelFishing("Fishing cancelled.");if(this.resting&&v.lengthSq())this.finishCampRest();if(this.resting){this.tickRest(delta,caps);}else{const oldX=this.player.x,oldY=this.player.y;this.player.move(v,delta,(x,y)=>this.hutRoom?hutBlocked(x,y,this.hutRoom.building):(this.wild.region===4&&this.villageCollision(x,y))||(this.wild.region===RIVERHAVEN&&villageBlocked(x,y))||(this.wild.region===10&&Math.abs(x-180)<20&&Math.abs(y-260)>22)||frontierBlocked(this.wild.region,x,y)||this.trees.some(t=>t.active&&t.kind!=='food'&&Phaser.Math.Distance.Between(x,y,t.x,t.y)<(t.kind==='wood'?8:11)),this.wild.region===4&&!this.hutRoom?{left:16,right:704,top:100,bottom:937}:undefined,1+this.mealPower('movement'));this.playFrontierStep(Math.hypot(this.player.x-oldX,this.player.y-oldY));}if(this.hutRoom)this.player.setDepth(2001);}this.travel(delta);if(this.deathOverlay)return;if(!this.menu){this.updateEnemy(delta);if(!this.deathOverlay)this.updateReinforcements(delta);if(this.deathOverlay)return;if(this.wild.hunger>=25&&this.wild.thirst>=25&&!this.inCombat()&&!(this.resting&&this.hutRoom)){this.regen+=delta;if(this.regen>=(this.wild.region===4?5000:15000)){this.regen=0;this.wild.health=Math.min(caps.health,this.wild.health+1);}}else this.regen=0;if(this.held&&this.enemyInRange())this.act();this.tickHeldGathering();}const touch=this.responsive.touchControls();this.joystick.setVisible(touch&&!this.menu);this.action.setVisible(false);const camp=this.nearCamp(),tree=this.nearTree();this.tickVillageProduction(delta);this.quest.setText(this.wild.region!==4?`HP ${Math.ceil(this.wild.health)} • Food ${Math.ceil(this.wild.hunger)} • Thirst ${Math.ceil(this.wild.thirst)}`:!this.story.data.fire?`Build a hut • Campfire ${Math.min(10,this.camp.storage.wood)}/10 wood`:!this.story.data.huts?`Build a hut • ${Math.min(25,this.camp.storage.wood)}/25 wood`:this.story.objective(this.player.pickaxeLevel,this.camp.storage,this.camp.workers,this.camp.built));this.hud.setText('WOOD     STONE     IRON     FOOD\n'+resources.map(r=>`${this.player.inventory[r]}/${this.camp.storage[r]}`).join('       '));const ready=!!tree&&this.unlocked(tree);const context=this.contextAction();this.action.setText(context).setAlpha(context==='—'?.4:1);this.upgrade.setVisible(false);this.hint.setPosition(this.scale.width/2,90).setVisible(isMobileLayout()&&(this.time.now<this.noticeUntil||this.saveFailed)).setText(this.time.now<this.noticeUntil?this.notice:this.saveFailed?'Saving unavailable':'');if(!this.menu){this.advanceQuest();if(!this.menu&&this.wild.region===4)this.tutorial();}this.observeNarrativeMilestones();this.presentReaction();const qi=this.questInfo(),q=this.wild.quest??0, nextCampaign=this.campaignInfo().find((_,i)=>!(this.wild.campaignDone??[]).includes(i));const questName=q<10?qi.names[q]:nextCampaign?.name??'Campaign complete',questGoal=(q<10?qi.goals[q]:nextCampaign?.goal??'')+(this.wild.region===4&&this.story.data.fire&&!this.story.data.urga?' • '+(this.story.data.huts?'Find Urga west of the fire • '+urgaCost.wood+' stored wood to recruit':'Build a hut to welcome Urga near the fire'):'');this.quest.setText(questName+' • '+questGoal);this.playerBar?.update(this.player,this.wild.health,caps.health,0x78cf52);if(this.enemy){const max=this.combatEnemyMax();this.enemyBar?.update(this.enemy,this.enemyHP,max,this.kingPending()?0xe6bb50:0xd94b3d);}else this.enemyBar?.hide();this.titleText.setVisible(false);this.hud.setVisible(false);this.quest.setVisible(false);this.responsive.updateHud(questName,questGoal,this.player.inventory.food,this.wild.water??0,!!this.menu,this.regionDisplayName(),resources.map(r=>`${r.toUpperCase()} ${this.player.inventory[r]}/${this.camp.storage[r]}`),` ${timeLabel}${meal?' · Meal '+mealSeconds+'s':''}${this.inCombat()?" · ⚔ Combat":""} · HP ${Math.ceil(this.wild.health)} · STA ${Math.ceil(this.wild.stamina??100)} · Food ${Math.ceil(this.wild.hunger)} · Water ${Math.ceil(this.wild.thirst)}`,this.action.text,this.wild.region===4,this.hasChest(),this.wild.gold??0,[caps.health,caps.stamina]);
 if(!isMobileLayout())this.responsive.updateDesktop({
  quest:questName,goals:questGoal,food:this.player.inventory.food,water:this.wild.water??0,gold:this.wild.gold??0,
  carried:resources.map(r=>this.player.inventory[r]),stored:resources.map(r=>this.camp.storage[r]),
  vitals:[this.wild.health,this.wild.stamina??100,this.wild.hunger,this.wild.thirst],caps:[caps.health,caps.stamina,100,100],
  day:this.wild.day??1,time:clockText,night,combat:this.inCombat(),
  effect:[(this.wild.tirelessUntil??0)>now?'Tireless '+Math.ceil((this.wild.tirelessUntil!-now)/1000)+'s':'',meal?meal.name+' · '+mealSeconds+'s':''].filter(Boolean).join(' · '),
  home:this.wild.region===4,inventoryUnlocked:this.hasChest(),
  rest:this.wild.region===4&&this.story.data.fire&&!this.hutRoom&&!this.resting&&Math.hypot(this.player.x-360,this.player.y-410)<55,
  context,contextIcon:this.responsive.contextIcon(context),
  fishing:this.cast?(now>=this.cast.bite?'Hooked! Click the bobber':'Waiting for a bite…'):'',
  notice:this.saveFailed?'Saving unavailable':this.time.now<this.noticeUntil&&!this.desktopNotice?this.notice:'',
 });
 this.responsive.sync(this.quest.text,this.hud.text,`HP ${Math.ceil(this.wild.health)} | Hunger ${Math.ceil(this.wild.hunger)} | Thirst ${Math.ceil(this.wild.thirst)}`);}
}
