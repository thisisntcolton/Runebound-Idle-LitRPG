import {raidEligible,raidHitPoints,raidRules,resolveRaid,restoreRaid,settleRaid,tickRaid,type Raider,type RaidPoint} from '../systems/VillageRaid';
import {creaturePath} from '../systems/CreatureNavigation';
import {residentStepClear} from '../systems/ResidentSchedule';
import {addFactionAction,factionStanding,factions,goblinAction,restoreFactions} from '../systems/Factions';
import {villageProductionPlots,VILLAGE,hutPlot,farmPlot,villageArrival,migrateVillageGeometry,homeResourcePosition,villageCommons} from '../systems/VillageLayout';
import {encampmentShelter,modularVillageBuilding,type VillageRoof} from '../assets/ModularVillageBuilding';
import {buildingBlocked,buildingDoor,roofOccludes,PlacedBuilding} from '../systems/VillageBuildings';
import {villageBarrierBlocked,safeVillagePosition,nearbyGate,gateBlocked,restoreVillageGates} from '../systems/VillageGeometry';
import {villageDefences,drawGates} from '../assets/VillageDefences';
import {hutEntry,hutBlocked,roomAction,roomStations} from '../systems/HutInterior';
import {drawHutInterior} from '../assets/HutInteriorArt';
import {preloadVillagePackArt,setVillagePackFiltering} from '../assets/VillagePackArt';
import {paintVillageTerrain,villageGround} from '../assets/VillageGround';
import {VillageLife} from '../assets/VillageLife';
import {addWorkstationProp,filterWorkstationProps,preloadSurvivorArt,survivorPortrait} from '../assets/SurvivorArt';
import {equipmentArt,itemArt} from '../assets/ItemArt';
import {villageFeatures} from '../systems/VillageDistricts';
import {AmbientAudio} from '../systems/AmbientAudio';
import {musicFor} from '../systems/AudioProfile';
import {zoneDecorations} from '../assets/ZoneEnvironment';
import {inEdgeOpening,pairedEdgeArrival} from '../systems/ZoneTransitions';
import {frontierBlocked,frontierClues,frontierContracts,frontierFinds,frontierForage,frontierGear,frontierItem,frontierNames,frontierNodes,frontierPerk,frontierRegion,frontierSurvivors,type FrontierNode} from '../data-frontier';
import {CreatureNavigation,creatureFootprint,meleeTerrainClear,nearestCreatureTile} from '../systems/CreatureNavigation';
import {frontierBosses,frontierBossSites,frontierCreatures,isFrontierCreature,type FrontierCreature} from '../data-frontier-creatures';
import {paintFrontier,skinFrontierNode} from '../assets/FrontierTerrain';
import {createFrontierEffects,frontierEnvironmentalSounds,preloadFrontierEnvironment} from '../assets/FrontierEnvironment';
import {beyondCreatureArt,beyondPortrait,createBeyondAnimations,preloadBeyondArt} from '../assets/BeyondArt';
import {beyondAmbience,beyondScore,playBeyondEffect,preloadBeyondAudio} from '../assets/BeyondAudio';
import {addLivingCreature,creaturePose,type CreaturePose} from '../systems/LivingCreature';
import {advancedCreatureArt,createAdvancedCombatAnimations,frontierContactCues,preloadAdvancedCombatArt,spawnAdvancedCombatEffect,type AdvancedCombatEffect} from '../assets/AdvancedCombatArt';
import {rollFrontierLoot,wildLootName} from '../systems/WildLoot';
import {wildCreatures,wildPool,type WildCreature} from '../data-wilds';
import {ability,abilityIds,earlyLegacyCombat,combatTuning,shieldStyle,warGear,warGearById,weaponFamilies,type AbilityId,type GearSource,type WeaponFamily} from '../data-combat';
import {bossPhase,chooseBossPattern,creaturePattern,enemyProfile,rabbitKingCombat,rollVariant,variantCreature,} from '../data-combat-enemies';
import {bestiaryMilestones,equipAbility,lockReason,claimHuntingMilestone,encounterRecord,hasStatus,masteryCredit,masteryLevel,recordCombatKill,setCombatStatus,type Variant} from '../systems/CombatProgress';
import {abilityUse,combatLoadout,combatProgress,rollWarGear} from '../systems/CombatLoadout';
import {CombatDirector,type Blow,type CombatCue} from '../systems/CombatDirector';
import {countFeat,learnTechniques,ownFacts,searchManuals,switchLoadout,type UnlockFacts} from '../systems/CombatProgress';
import {usableShield} from '../systems/Guard';
import {bodyBonus} from '../systems/CombatStats';
import {combatStatuses,enemyEffects,playerEffects} from '../data-effects';
import {statRules,statText} from '../data-stats';
import {manuals,relicRecipes,training,uniqueEffects} from '../data-armory';
import {EffectBoard} from '../systems/EffectBoard';
import {aimBlow,feedsBloodroot,markWounds,type Victim} from '../systems/StrikeRules';
import {affixOf,baseRarity,duplicateScrap,forgeRelic,gearRarity,relicState,reworkOffer,rework,rollScrap,temper,temperOffer,traitsOf,type SmithOffer} from '../systems/GearTraits';
import {averageDamage,compareGear,gearFacts,gearSummary,lightTime} from '../systems/GearInspection';
import {abilityBook} from '../ui/AbilityBook';
import {gearCard} from '../ui/GearCard';
import {statSheet} from '../ui/StatSheet';
import {AXE,broken,condition,repairItem,repairOffer} from '../systems/Durability';
import {enemyRules,enemyTemper,staggerEnemy} from '../systems/EnemyTactics';
import {Battlefield,type FieldCue,type Foe,type FoeBlow} from '../systems/Battlefield';
import {Encounters,restoreEncounters,settlingHostility,type EncounterChange} from '../systems/Encounters';
import {enemyRoles} from '../data-enemy-roles';
import {encounters,type DifficultyId,type EncounterDefinition,type EncounterMember} from '../data-encounters';
import {CombatEffects} from '../assets/CombatEffects';
import {armorMitigation,averageStrike,criticalChance,criticalMultiplier,hitChance,resolveStrike,type CombatStats,type DamageType,type StrikeResult} from '../systems/CombatResolver';
import {bindHoldTrade} from '../ui/HoldTrade';
import {CombatHud,type CombatUtility,type UtilityView} from '../ui/CombatHud';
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
import {preloadResidentCargo,ResidentActors} from '../assets/ResidentActors';
import {AmbientGroup} from '../assets/AmbientActor';
import {installGrukEquipment,preloadGrukEquipment} from '../assets/GrukEquipment';
import {filterLivingMotion,installMotionInspector,preloadLivingMotion} from '../assets/AnimatedActor';
import {residentMotion,townsfolkMotion,workState,workerRoleMotion} from '../data-actor-motion';
import type {RoutineSpec} from '../systems/AmbientRoutine';
import {productionInterval,villageProduction} from '../systems/VillageProduction';
import {StorySystem,freshStory,hallCosts,campfireCost,campfireObjective,hutCost,urgaCost,hutUpgrades} from '../systems/Story';
import {resources,nodes,toolCost,toolName,costText,damage,cooldown,hitsRequired,buildings,Building,affordable,spend,Resource,Stock,agricultureCosts,firstPickaxeCost,lumberUpgradeCost,yardCatalogueUpgradeCosts} from '../systems/Economy';
import Phaser from 'phaser';import {createArt,preloadArt} from '../assets/Art';import {Player} from '../entities/Player';import {Tree} from '../entities/Tree';import {Camp} from '../entities/Camp';import {Joystick} from '../ui/Joystick';import {UpgradeSystem} from '../systems/UpgradeSystem';import {SaveSystem} from '../systems/SaveSystem';
// Presentation only: how far people stroll around the spot the game places them on.
const visitorStroll:RoutineSpec={range:[22,10],pause:[4000,10000],speed:30};
const townStroll:RoutineSpec={range:[20,9],pause:[3500,11000],speed:30};
const survivorStroll:RoutineSpec={range:[11,6],pause:[8000,16000],speed:28};
const townWorkers=[['fisher',277,447],['cook',66,428]] as const;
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

/** What the scene keeps for each enemy, next to the battlefield's own record of it. */
interface FoeBody {
 actor:Phaser.GameObjects.Sprite;bar:HealthBar;mark?:Phaser.GameObjects.Graphics;
 /** Where a lone enemy's wounds are saved. Members of a group and helpers have none. */
 key?:string;
 /** Set for the older encounters that predate the creature lists. */
 legacy?:'rabbit'|'rabbit-king'|'goblin'|'goblin-king'|'bandit';
 /** Called by a boss. It gives no reward of its own. */
 helper?:true;
 /** The weapon that last hurt it, which learns from the kill. */
 family?:WeaponFamily;
}
type SceneFoe=Foe<FoeBody>;

export class MainScene extends Phaser.Scene {
 private frontierStride=0; private frontierSources=new Map<Tree,FrontierNode>(); private villageRoofs:VillageRoof[]=[];private villageDoorTargets:Phaser.GameObjects.Zone[]=[];private villageTerrain!:Phaser.GameObjects.Image;private villageLife!:VillageLife;private gateArt?:Phaser.GameObjects.Graphics;private defences:Phaser.GameObjects.Graphics[]=[];private hutRoom?:{level:number;building?:Building;returnX:number;returnY:number;art:Phaser.GameObjects.Container;shield:Phaser.GameObjects.Zone};private villageDetails?:Phaser.GameObjects.Graphics;private ambience?:AmbientAudio;private transitioning=false;private transitionLock=false;private playerBar?:HealthBar; private responsive!:ResponsiveUIManager; private regen=0;private lastCombat=-10000;private wild=freshWild();private held=false;private stealAt=0;private noticeUntil=0;private notice="";private extraHuts:Phaser.GameObjects.Sprite[]=[];private menuAnchor?:Phaser.GameObjects.Sprite;private wildObjects:Phaser.GameObjects.GameObject[]=[];private homeTrees:Tree[]=[];private goblinStatus?:Phaser.GameObjects.Text;private titleText!:Phaser.GameObjects.Text;private survival=0;private deathOverlay?:HTMLElement;private deathTimer?:number;private story=new StorySystem(freshStory());private quest!:Phaser.GameObjects.Text;private fire!:Phaser.GameObjects.Sprite;private player!:Player;private camp!:Camp;private trees:Tree[]=[];private joystick!:Joystick;private keys!:Record<string,Phaser.Input.Keyboard.Key>;private hud!:Phaser.GameObjects.Text;private action!:Phaser.GameObjects.Text;private upgrade!:Phaser.GameObjects.Text;private hint!:Phaser.GameObjects.Text;private lastChop=-1000;private page=3;private selectedSlot="weapon";private farmAdded=false;private production=0;private structures:Phaser.GameObjects.Sprite[]=[];private menu?:Phaser.GameObjects.Container;private resting=false;private campRestTick=0;private restSeconds=0;private saveFailed=false;private resetting=false;
 private gameKeyboard!:ReturnType<typeof installGameInput>;
 constructor(){super('Main');}
 preload(){preloadArt(this);preloadBeyondArt(this);preloadBeyondAudio(this);preloadVillagePackArt(this);preloadAdvancedCombatArt(this);preloadFrontierEnvironment(this);preloadSurvivorArt(this);preloadLivingMotion(this);preloadGrukEquipment(this);preloadResidentCargo(this);this.load.atlas("npc",import.meta.env.BASE_URL+"assets/orcvillage/npc/npc-atlas.png",import.meta.env.BASE_URL+"assets/orcvillage/npc/npc-atlas.json");this.load.atlas('fish',import.meta.env.BASE_URL+'assets/orcvillage/fish/fish-atlas.png',import.meta.env.BASE_URL+'assets/orcvillage/fish/fish-atlas.json');}
 create(){this.ambience=new AmbientAudio(this.sound,region=>beyondAmbience(this,region),region=>frontierEnvironmentalSounds(this,region),track=>beyondScore(this,track));const startAmbience=()=>this.ambience?.start();window.addEventListener('pointerdown',startAmbience);window.addEventListener('touchend',startAmbience,{capture:true,passive:true});window.addEventListener('keydown',startAmbience);const uiClick=(event:MouseEvent)=>{if(event.target instanceof Element&&event.target.closest('#orc-header button:not(:disabled),#orc-header summary,.orc-management button:not(:disabled),.orc-readable-hud button:not(:disabled),.orc-desktop-hud button:not(:disabled)'))playBeyondEffect(this,'ui-click');};document.addEventListener('click',uiClick,true);this.events.once('shutdown',()=>{window.removeEventListener('pointerdown',startAmbience);window.removeEventListener('touchend',startAmbience,true);window.removeEventListener('keydown',startAmbience);document.removeEventListener('click',uiClick,true);this.ambience?.destroy();});createArt(this);setVillagePackFiltering(this);createBeyondAnimations(this);createAdvancedCombatAnimations(this);createFrontierEffects(this);filterWorkstationProps(this);filterLivingMotion(this);installMotionInspector(this);createFarmArt(this);createBobberArt(this);this.responsive=new ResponsiveUIManager(this);this.events.on("orc-dialog-opening",this.cancelWorldAction,this);this.events.once("shutdown",()=>this.events.off("orc-dialog-opening",this.cancelWorldAction,this));this.villageTerrain=paintVillageTerrain(this);this.villageLife=new VillageLife(this);this.events.once('shutdown',()=>this.villageLife.destroy());this.camp=new Camp(this);this.trees=[[45,125],[310,130],[55,225],[305,235],[45,335],[310,340],[100,420],[250,430],[70,270],[290,285]].map(([x,y])=>new Tree(this,homeResourcePosition(x,y).x,homeResourcePosition(x,y).y));const save=SaveSystem.load();this.player=new Player(this,save?.x??180,save?.y??230);this.playerBar=new HealthBar(this);this.cameras.main.startFollow(this.player,true,1,.12);if(save){this.camp.storage=save.storage;this.player.axeLevel=save.axeLevel;this.player.inventory=save.inventory;this.player.pickaxeLevel=save.pickaxeLevel;this.camp.built=save.built;this.camp.workers=save.workers;}this.trees.push(...[[35,180],[325,185],[70,390]].map(([x,y])=>new Tree(this,homeResourcePosition(x,y).x,homeResourcePosition(x,y).y,'stone')),...[[325,405],[35,465]].map(([x,y])=>new Tree(this,homeResourcePosition(x,y).x,homeResourcePosition(x,y).y,'iron')),...[[120,110],[235,110],[180,455]].map(([x,y])=>new Tree(this,homeResourcePosition(x,y).x,homeResourcePosition(x,y).y,'food')));this.story=new StorySystem(save?.story??freshStory());if(save&&!save.story){this.story.data.fire=save.built.length>0;this.story.data.huts=save.built.includes('hut')?1:0;this.story.data.hall=save.built.includes('hall')?1:0;this.story.data.urga=save.built.includes('farm')||save.workers.food>0;const pop=this.story.population(save.workers);if(pop>this.story.capacity)this.story.data.huts+=Math.ceil((pop-this.story.capacity)/4);}this.production=this.story.data.elapsed;this.fire=this.add.sprite(360,410,'fire').setOrigin(.5,1).setDepth(410);this.titleText=this.responsive.register(this.add.text(0,0,'BLACKROOT VILLAGE',{fontSize:'16px',color:'#e8d5a5',fontStyle:'bold'}).setOrigin(.5,0).setDepth(901),{x:.5,y:.0125});this.quest=this.responsive.register(this.add.text(0,0,'',{fontSize:'10px',backgroundColor:'#283322',color:'#ffe2a1'}).setOrigin(.5).setDepth(901).setVisible(false),{x:.5,y:.119});this.hud=this.responsive.register(this.add.text(0,0,'',{fontFamily:'Arial, sans-serif',fontSize:'11px',align:'center',color:'#fff0c9'}).setOrigin(.5).setDepth(901),{x:.5,y:.067});this.joystick=new Joystick(this,this.responsive);this.action=this.responsive.register(this.add.text(0,0,'—',{fontFamily:'Arial, sans-serif',fontSize:'16px',color:'#fff0c9',backgroundColor:'#665032',padding:{x:15,y:24},align:'center',fixedWidth:116}).setOrigin(.5).setDepth(1000).setInteractive().on('pointerdown',()=>{this.startHeldAction();}),{x:.79,y:.89});this.input.on('pointerup',()=>this.held=false);this.input.on('gameout',()=>this.held=false);this.game.events.on('blur',()=>{this.director?.reset();this.cancelFishing();this.held=false;this.input.keyboard?.resetKeys();});this.upgrade=this.responsive.register(this.add.text(0,0,'CAMP MENU',{fontFamily:'Arial, sans-serif',fontSize:'13px',color:'#fff0c9',backgroundColor:'#665032',padding:{x:10,y:12}}).setOrigin(.5).setDepth(1000).setInteractive().on('pointerdown',()=>this.openMenu()),{x:.5,y:.94});this.hint=this.responsive.register(this.add.text(0,0,'',{fontFamily:'Arial, sans-serif',fontSize:'11px',color:'#d9dfc8'}).setOrigin(.5).setDepth(1000).setVisible(false),{x:.5,y:.85});this.keys=this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT',false) as Record<string,Phaser.Input.Keyboard.Key>;this.game.canvas.tabIndex=-1;const dismissWindow=()=>this.responsive.advanceDialog();window.addEventListener('orc-dismiss-window',dismissWindow);this.events.once('shutdown',()=>window.removeEventListener('orc-dismiss-window',dismissWindow));this.gameKeyboard=installGameInput({gameplayFocus:()=>this.game.canvas.focus({preventScroll:true}),blocked:()=>!!this.deathOverlay,menu:()=>!!this.menu,menuSurface:()=>this.responsive.activeDialog(),combat:(slot,held)=>this.combatSlot(slot,held),resetMovement:()=>this.input.keyboard?.resetKeys(),act:()=>{this.startHeldAction();},release:completed=>this.releaseHeldAction(completed),close:()=>this.responsive.advanceDialog(),open:()=>isMobileLayout()?this.openMenu():this.openDesktopVillage(this.page),eat:()=>this.eat(),desktopShortcuts:desktopPreferences.shortcuts,navigate:shortcut=>this.openDesktopShortcut(shortcut)});this.events.once('shutdown',this.gameKeyboard.dispose);this.createCombat();this.combatHud=new CombatHud(this.game.canvas,{press:slot=>this.combatSlot(slot,true),release:slot=>this.combatSlot(slot,false),run:utility=>this.combatUtility(utility)});this.events.once('shutdown',()=>this.combatHud.destroy());this.responsive.isolateWorld();this.joystick.setVisible(this.responsive.touchControls());this.action.setVisible(false);this.action.disableInteractive();this.upgrade.disableInteractive();this.upgrade.setVisible(false);this.titleText.setVisible(false);this.hud.setVisible(false);this.responsive.installHud(()=>this.eat(),()=>this.drink(),()=>{this.startHeldAction();},completed=>this.releaseHeldAction(completed),()=>this.openMenu(),()=>this.openInventory(false,1),()=>this.openCampaign(),()=>{this.page=5;this.openMenu();},()=>{this.page=1;this.openMenu();},()=>this.openCharacter(),{
  inventory:()=>this.openDesktopShortcut('inventory'),
  character:()=>this.openDesktopShortcut('character'),
  skills:()=>this.openDesktopShortcut('skills'),
  crafting:()=>this.openDesktopVillage(4),
  construction:()=>this.openDesktopVillage(1),
  village:()=>this.openDesktopVillage(3),
  quests:()=>this.openDesktopShortcut('quests'),
  chronicle:()=>this.openDesktopVillage(7),
  eat:()=>this.eat(),drink:()=>this.drink(),rest:()=>this.campfireMenu()
 });const help=document.createElement('button');help.textContent='Help';help.onclick=()=>this.help();document.getElementById('orc-story')?.before(help);this.events.once('shutdown',()=>help.remove());this.time.addEvent({delay:2000,loop:true,callback:()=>this.save()});const persist=()=>this.save();window.addEventListener('pagehide',persist);this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>window.removeEventListener('pagehide',persist));this.homeTrees=this.trees.slice();this.wild=save?.wild??freshWild();this.wild.gateState=restoreVillageGates(this.wild.gateState);this.wild.factions=restoreFactions(this.wild.factions);this.wild.villageRaid=restoreRaid(this.wild.villageRaid);this.wild.encounters=restoreEncounters(this.wild.encounters);if(save){const migrated=migrateVillageGeometry(this.wild,this.player.x,this.player.y);this.wild=migrated.wild;this.player.setPosition(migrated.x,migrated.y);}else{this.wild.villageLayoutVersion=1;this.player.setPosition(360,450);/* Something to throw before the first pickaxe. */this.player.inventory.stone=5;}this.wild.narrative=restoreNarrative(this.wild.narrative);this.installDevelopmentReaction();this.wild.narrativeEvents=restoreReactionState(this.wild.narrativeEvents);this.wild.sideQuests=restoreSideQuests(this.wild.sideQuests);this.wild.narrativeDiscoveries=Array.isArray(this.wild.narrativeDiscoveries)?[...new Set(this.wild.narrativeDiscoveries.filter((id):id is string=>typeof id==='string'&&/^(?:discoveries\.\d{3}|(?:ironwood\.(?:discovery|secret)|bog\.discovery)\.\d{2})$/.test(id)))]:[];this.wild.narrativeLore=Array.isArray(this.wild.narrativeLore)?[...new Set(this.wild.narrativeLore.filter((id):id is string=>typeof id==='string'&&/^lore\.\d{3}$/.test(id)))]:[];this.wild.narrativeDecisions=Array.isArray(this.wild.narrativeDecisions)?this.wild.narrativeDecisions.filter((x):x is string=>typeof x==='string'&&x.length<=200).slice(-200):[];this.wild.progression=restoreProgression(this.wild.progression);this.restoreResidents();this.wild.stamina??=100;this.wild.clock??=420;this.events.once("shutdown",()=>{this.deathOverlay?.remove();window.clearInterval(this.deathTimer);});this.wild.huts??=Array(this.story.data.huts).fill(1);this.refreshBuildings();for(const [oldKey,newKey] of [['4:285:505','4:250:490'],['4:435:505','4:470:505']]){if(this.wild.respawns[oldKey]!==undefined){this.wild.respawns[newKey]=Math.max(this.wild.respawns[newKey]??0,this.wild.respawns[oldKey]);delete this.wild.respawns[oldKey];}}this.homeTrees.forEach(t=>t.restoreUntil(this.wild.respawns[`4:${t.x}:${t.y}`]??0));const start=this.wild.region;this.narrativeInitialRegion=start;this.wild.region=4;if(start!==4)this.enterRegion(start);else {this.responsive.setWorldBounds(VILLAGE.width,VILLAGE.height);this.placeNarrativeDiscoveries();const pos=safeVillagePosition(this.player.x,this.player.y,(x,y)=>this.villageCollision(x,y));this.player.setPosition(pos.x,pos.y);this.cameras.main.centerOn(pos.x,pos.y);}installIntro(paused=>{if(paused){this.held=false;this.joystick.setVisible(false);this.input.keyboard?.resetKeys();this.joystick.vector.set(0,0);this.scene.pause();}else{this.input.keyboard?.resetKeys();this.scene.resume();}},()=>{if(!SaveSystem.reset())return false;this.resetting=true;return true;},()=>{this.story.data.introSeen=true;this.save();},()=>{if(!this.menu&&!this.deathOverlay)this.openCampaign();});}
 private atVillageFeature(point:{x:number;y:number},range:number){return Math.hypot(this.player.x-point.x,this.player.y-point.y)<range;}
 private nearCamp(){return !this.nearTree()&&this.wild.region===4&&Phaser.Math.Distance.Between(this.player.x,this.player.y,this.camp.stockSprite.x,this.camp.stockSprite.y)<53;}
 private resourceDistance(t:Tree){const y=t.kind==='food'?t.y-t.sprite.displayHeight*.4:t.y;return Phaser.Math.Distance.Between(t.x,y,this.player.x,this.player.y);}
 private nearTree(){return this.trees.filter(t=>t.active&&this.unlocked(t)&&this.resourceDistance(t)<43).sort((a,b)=>this.resourceDistance(a)-this.resourceDistance(b))[0];}
 private tool(t:Tree){return t.kind==='wood'?this.player.axeLevel:t.kind==='food'?1:this.player.pickaxeLevel;}
 private unlocked(t:Tree){const node=this.frontierSources.get(t);if(node){const skill=node.kind==='wood'?'Woodcutting':node.kind==='food'?'Cooking':'Mining';return this.tool(t)>0&&Math.max(level(this.prog.xp[skill]??0),node.kind==='food'?level(this.prog.xp.Foraging??0):1)>=node.level;}return (t.kind!=='food'||this.story.data.urga)&&this.tool(t)>0&&(t.kind!=='iron'||this.player.pickaxeLevel>=11);}
 private villageNpcs: {id:number;sprite:Phaser.GameObjects.Sprite}[]=[];private npcSprite?:Phaser.GameObjects.Sprite;private npcId=0;private npcRegion=-1;private npcCheck=0;
 private get npcState(){return this.wild.npcState??=freshNpcs();}
 private updateNpc(now:number){if(this.wild.region===RIVERHAVEN)return;if(now<this.npcCheck&&this.npcRegion===this.wild.region)return;this.npcCheck=now+1000;const r=this.wild.region;const n=currentNpc(this.npcState,r,now);if(n?.id===this.npcId&&r===this.npcRegion)return;this.npcSprite?.destroy();this.npcSprite=undefined;this.npcId=n?.id??0;this.npcRegion=r;if(!n)return;const x=r===4?villageCommons.visitor.x:145,y=r===4?villageCommons.visitor.y:235;this.npcSprite=this.addPerson(n,x,y,visitorStroll);if(r===4)this.npcSprite.setInteractive().on('pointerdown',()=>this.talkNpc());this.save();}
 /** Townsfolk and other people of the region. Residents and Urga are drawn by the village itself. */
 private people?:AmbientGroup;
 private get regionPeople(){
  if(!this.people){this.people=new AmbientGroup(this);this.events.once('shutdown',()=>{this.people=undefined;});}
  return this.people;
 }
 private survivorActors=new Map<number,Phaser.GameObjects.Sprite>();
 private addPerson(n:Npc,x:number,y:number,routine:RoutineSpec){
  const motion=townsfolkMotion(n.id,n.frame);
  return this.regionPeople.add(motion,n.id,{x,y},motion.clips.walk?routine:undefined);
 }
 private personPathClear=(from:{x:number;y:number},to:{x:number;y:number})=>{
  const region=this.wild.region;
  return residentStepClear(from,to,region===4?(x,y)=>this.villageCollision(x,y):region===RIVERHAVEN?villageBlocked:
   (x,y)=>frontierBlocked(region,x,y)||this.trees.some(t=>t.active&&t.kind!=='food'&&Math.hypot(x-t.x,y-t.y)<12));
 };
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
 private nearVenue(){return venues.filter(v=>Math.hypot(v.x-this.player.x,v.y-this.player.y)<38).sort((a,b)=>Math.hypot(a.x-this.player.x,a.y-this.player.y)-Math.hypot(b.x-this.player.x,b.y-this.player.y))[0];}
 private riverVisitors(){const slot=Math.floor(Date.now()/1800000);const pool=npcs.filter(n=>!residents.some(r=>r.id===n.id));return [0,1,2].map((i)=>({id:pool[(slot+i*31)%pool.length].id,x:[70,215,145][i],y:[285,255,440][i]}));}
 private openVenue(name:string,fromNpc=false){if(this.wild.region!==RIVERHAVEN||this.menu||this.inCombat()||this.deathOverlay||this.cast)return;const v=venues.find(v=>v.name===name);if(!v||(!fromNpc&&Math.hypot(v.x-this.player.x,v.y-this.player.y)>48)){this.say('Move closer.');return;}if(name==='Village Gate'){this.enterRegion(5);this.player.setPosition(335,260);this.save();return;}if(name==='Docks'){if(!this.wild.fishingPole){this.say('Craft a fishing pole first.');return;}this.fish(false);return;}this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const ui=this.responsive.openDialog(name,()=>this.closeMenu(),name==='Notice Board'?undefined:'merchant');this.menu=ui.token;if(name==='Notice Board'){ui.note('Riverhaven contracts are coming soon. Visit the merchants to trade.');return;}if(cookingRecipes.some(recipe=>recipe.discovery.kind==='merchant'&&recipe.discovery.venue===name))ui.row('Recipe folios','Permanently learn recipes with carried gold','Browse',()=>{this.closeMenu();this.openCookbook('merchant',name);});if(name==='Tavern'){ui.note('Rumor: traders remember smoke rising above Blackroot.');ui.row('Faces of the Realm','Meet the villagers','Journal',()=>{this.closeMenu();this.npcJournal();});} this.renderTrades(ui,name);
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
   const {bag,key,label,price,buy,art,rarity}=entry;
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
    if(bag==='inventory')snapshot.inventory=nextBag as Stock;
    else next[bag]=nextBag;
    snapshot.wild=next;
    if(!SaveSystem.save(snapshot)){this.say('Saving unavailable. Please try again.');return false;}
    this.player.inventory=snapshot.inventory;this.wild.gold=next.gold;this.wild.tradeLedger=next.tradeLedger;
    if(bag!=='inventory')this.wild[bag]=nextBag;
    this.emitReaction(buy?'milestone.purchase':'milestone.sale');playBeyondEffect(this,'coin');
    this.responsive.notify({title:(buy?'Bought ':'Sold ')+n+' × '+label,detail:(buy?'−':'+')+n*price+' gold',icon:'icon-coin.png',itemArt:itemArt(key)});
    refresh();return true;
   };
   ui.token.once('destroy',bindHoldTrade(button,execute,active));
  }
  refresh();
 }
 private npcJournal(){if(this.menu||this.deathOverlay||this.inCombat())return;this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const ui=this.responsive.openDialog('Faces of the Realm',()=>this.closeMenu());this.menu=ui.token;ui.progress('Faces discovered',Object.keys(this.npcState.met).length,100);for(const n of npcs){const m=this.npcState.met[n.id];if(!m){ui.note('??? • '+npcCategories[n.category]+' • '+n.rarity);continue;}ui.npcArt(n.id);ui.note(n.name+' • '+n.rarity+' • Age '+n.age+' • '+regions[m.region]);ui.note(n.bio+' '+n.quote);ui.progress('Relationship',m.relationship,100);}}
 private fishingAt=0; private cast?:{x:number;y:number;bite:number;end:number; sprite:Phaser.GameObjects.Image;line:Phaser.GameObjects.Graphics;label:Phaser.GameObjects.Text};
 private cancelFishing(message?:string){const c=this.cast;if(!c)return;this.cast=undefined;this.fishingAt=0;this.player.stance='idle';this.player.art.onDraw=undefined;c.sprite.destroy();c.line.destroy();c.label.destroy();if(message)this.say(message);}
 private fishingValid(){const c=this.cast;return !!c&&(this.wild.region===3||this.wild.region===5||this.wild.region===RIVERHAVEN||this.wild.region===1||this.wild.region===10)&&!this.menu&&!this.deathOverlay&&!this.wild.pendingDeath&&!this.inCombat()&&Math.hypot(this.player.x-c.x,this.player.y-c.y)<2&&!document.hidden;}
 private updateFishing(){const c=this.cast;if(!c)return;if(!this.fishingValid()){this.cancelFishing('Fishing cancelled.');return;}const now=Date.now(),phase=fishingPhase(now,c.bite,c.end);if(phase==='missed'){this.missedFish('The fish got away!');return;}c.sprite.setTexture(`bobber-${phase}-${Math.floor(now/150)%4}`);this.player.stance=phase==='hooked'?'work-hooked':'work-fishing';this.player.look(c.sprite.x,c.sprite.y);c.label.setText(phase==='hooked'?'HOOKED! TAP!':phase==='nibble'?'Nibble…':'Waiting…');}
 /** Runs the line from the drawn rod to the bobber. The rod sheet's own line is too thin to read alone. */
 private drawFishingLine(c:NonNullable<MainScene['cast']>,taut:boolean){
  const {motion}=this.player.art,flying=motion.acting==='fish'&&motion.actionProgress<.5;
  c.sprite.setAlpha(flying?.01:1);c.line.clear();
  if(flying)return;
  const from=this.player.art.anchor()??{x:c.x,y:c.y-20},to={x:c.sprite.x,y:c.sprite.y-3};
  const bend=new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(from.x,from.y),
   new Phaser.Math.Vector2((from.x+to.x)/2,(from.y+to.y)/2+(taut?0:9)),new Phaser.Math.Vector2(to.x,to.y));
  bend.draw(c.line.lineStyle(1,0xe2d9b9,.85),taut?1:12);
 }
 private missedFish(message:string){const c=this.cast;if(!c)return;const x=c.sprite.x,y=c.sprite.y;this.cancelFishing(message);playBeyondEffect(this,'fishing-splash');const splash=this.add.image(x,y,'bobber-splash-0').setDepth(850);for(let i=1;i<4;i++)this.time.delayedCall(i*100,()=>{if(splash.active)splash.setTexture(`bobber-splash-${i}`);});this.time.delayedCall(400,()=>splash.destroy());const label=this.add.text(x,y-28,message,{fontSize:'11px',color:'#ffe6a0',backgroundColor:'#25352d'}).setOrigin(.5).setDepth(851);this.time.delayedCall(1800,()=>label.destroy());}
 private reelFish(){const c=this.cast;if(!c)return;if(!this.fishingValid()){this.cancelFishing('Fishing cancelled.');return;}const phase=fishingPhase(Date.now(),c.bite,c.end);if(phase!=='hooked'){this.missedFish(phase==='missed'?'The fish got away!':'Too soon! The fish escaped.');return;}const x=c.sprite.x,y=c.sprite.y;this.cancelFishing();this.player.swing(x,y,'reel',450);playBeyondEffect(this,'fishing-splash');const splash=this.add.image(x,y,'bobber-splash-0').setDepth(850);for(let i=1;i<4;i++)this.time.delayedCall(i*100,()=>{if(splash.active)splash.setTexture(`bobber-splash-${i}`);});this.time.delayedCall(400,()=>splash.destroy());this.lastChop=this.time.now;const fishingLevel=level(this.prog.xp.Fishing??0);let f=rollFish(fishingLevel);if(Math.random()<frontierPerk(this.prog.equipped,'Fishing')){const other=rollFish(fishingLevel);if(other.weight<f.weight)f=other;}const bag=this.wild.fishBag??={};const caught=this.wild.fishCaught??={};const first=!caught[f.id];const kept=1+skillBonusUnit(this.prog,'Fishing','catch');bag[f.id]=(bag[f.id]??0)+kept;caught[f.id]=(caught[f.id]??0)+kept;this.emitReaction('milestone.first-fish');if(f.rarity==='Rare'&&this.npcState.met['18'])this.emitReaction('milestone.rare-fish');if(f.rarity==='Legendary')this.emitReaction('milestone.legendary-fish');if(f.rarity==='Mythic')this.emitReaction('milestone.mythic-fish');this.xp('Fishing',f.xp);this.skillDiscovery({skill:'Fishing',activity:'catch',region:this.wild.region,source:String(f.id)});if(first)this.fishDiscovery(f);else this.say('+'+kept+' '+f.name);this.save();}
  private contextAction(){if(this.resting)return "STOP REST";if(!this.hutRoom&&this.wild.region===4&&this.camp.built.includes('fortress')&&nearbyGate(this.player.x,this.player.y))return 'GATE';if(this.hutRoom){const action=roomAction(this.player.x,this.player.y,this.hutRoom.building);return action==='LEAVE HUT'&&this.hutRoom.building?'LEAVE BUILDING':action;}const door=this.nearVillageDoor();const nearestTree=this.wild.region===4?this.nearTree():undefined;if(door&&(!nearestTree||this.resourceDistance(nearestTree)>Math.hypot(this.player.x-door.door.x,this.player.y-door.door.y)))return 'ENTER BUILDING';if(this.wild.region===4&&!this.inCombat()){if(this.story.data.fire&&this.atVillageFeature(villageCommons.urga,20))return 'TALK TO URGA';if(this.story.data.hall&&this.atVillageFeature(villageFeatures.notice,17))return 'NOTICE BOARD';if(this.wild.well&&this.atVillageFeature(villageFeatures.well,27))return 'VILLAGE WELL';}if(this.wild.region===RIVERHAVEN){if(this.nearNpc())return "TALK";return this.nearVenue()?.name.toUpperCase()??"—";}if(this.wild.region===3&&this.wild.boss&&this.wild.grenade&&this.enemyInRange())return "HOLY GRENADE";if(this.canChallengeRabbit())return 'CHALLENGE RABBIT KING';const wild=this.wildLabel();if(this.nearNpc()&&!this.inCombat()&&wild!=='ATTACK'&&wild!=='HUNT')return 'TALK';if(!this.inCombat()&&this.frontierAction())return this.frontierAction();if(!this.inCombat()&&this.nearNarrativeDiscovery())return 'INSPECT';if(wild==='FISH'||wild.startsWith('NET'))return wild;const building=this.nearProduction();const resource=this.nearTree();if(wild==='ATTACK'||wild==='HUNT')return wild;if(!this.inCombat()&&this.nearNarrativeDiscovery())return 'INSPECT';if(resource&&(!building||this.resourceDistance(resource)<=Phaser.Math.Distance.Between(this.player.x,this.player.y,building.h.x,building.h.y)))return resource.crop?'HARVEST':nodes[resource.kind].action;if(!this.inCombat()&&building)return this.buildingLabel(building.b);if(!this.inCombat()&&this.nearFarm()!==undefined)return 'MANAGE FARM';if(!this.inCombat()&&this.wild.region===4&&Phaser.Math.Distance.Between(this.player.x,this.player.y,360,410)<30)return 'CAMPFIRE';const tree=this.nearTree();return wild==='ATTACK'||wild==='HUNT'?wild:tree?(tree.crop?'HARVEST':nodes[tree.kind].action):wild|| (this.nearCamp()?(this.hasChest()?'STORAGE':'DEPOSIT'):this.nearHut()?'ENTER HUT':'—');}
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
  if(sword)playBeyondEffect(this,'sword-hit');
  playBeyondEffect(this,'creature-hurt');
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
   // They keep at their trade until Gruk walks up, then stop and turn to him.
   const sprite=this.regionPeople.add(residentMotion(survivor.id),survivor.id,survivor,survivorStroll,workState(survivor.job)),size=28/sprite.scale;
   sprite.setInteractive(new Phaser.Geom.Rectangle(sprite.displayOriginX-size/2,sprite.displayOriginY-size,size,size),Phaser.Geom.Rectangle.Contains);
   sprite.on('pointerdown',(_p:unknown,_x:unknown,_y:unknown,event:Phaser.Types.Input.EventData)=>{
    event.stopPropagation();
    if(Math.hypot(survivor.x-this.player.x,survivor.y-this.player.y)<26)this.exploreFrontier();
    else this.say('Move closer to speak.');
   });
   this.survivorActors.set(survivor.id,sprite);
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
   // They set off for the village, so the figure standing in the wild leaves with them.
   this.survivorActors.get(survivor.id)?.destroy();this.survivorActors.delete(survivor.id);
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
 private spawnFrontierCreature(c:FrontierCreature,variant:Variant='normal'){
  const actor=this.drawCreature(c,c.x,c.y,variant),key=this.wildHealthKey(c);
  encounterRecord(combatProgress(this.prog),c.id,variant);
  this.roamer=this.enlist(actor,c,{variant,boss:!!c.boss,key});
 }
 /** The best art there is for a creature, at the size and colour of its kind. */
 private drawCreature(c:WildCreature,x:number,y:number,variant:Variant='normal'){
  const name=c.id.split('.').pop()!,living=addLivingCreature(this,c.id,x,y);
  let actor=living;
  if(!actor){
   const directional='wilds-'+name,advanced=advancedCreatureArt(this,c.id),motion=this.textures.exists(directional)?undefined:beyondCreatureArt(this,name);
   const own=isFrontierCreature(c)?[c.texture+'-anim',c.texture].find(key=>this.textures.exists(key)):this.textures.exists(directional)?directional:undefined;
   actor=this.add.sprite(x,y,advanced?.texture??motion?.texture??own??'goblin-anim',0).setOrigin(.5,1).setDepth(y);
   if(advanced)actor.setOrigin(.5,advanced.originY).setScale(advanced.scale);
   else if(motion)actor.setOrigin(...motion.origin).setScale(motion.scale);
   else if(isFrontierCreature(c))actor.setTint(c.tint).setScale(c.boss?1.55:c.behavior==='flee'?.93:1);
   else if(!own)actor.setTint(c.tier===3?0x8ca07d:c.tier===2?0xc8a77c:0xb7d3a2);
  }
  this.applyVariantPose(actor,variant);
  return actor;
 }
 /** Gives a drawn creature its own record on the battlefield. Returns nothing if there is no room to stand. */
 private enlist(actor:Phaser.GameObjects.Sprite,creature:WildCreature,options:{variant?:Variant;boss?:boolean;key?:string;legacy?:FoeBody['legacy'];
  helper?:true;elite?:boolean;name?:string;member?:EncounterMember;group?:NonNullable<SceneFoe['group']>;definition?:EncounterDefinition;id?:string;
  spec?:Partial<Parameters<Battlefield<FoeBody>['add']>[0]>}={}):SceneFoe|undefined{
  const {variant='normal',boss=false,legacy,member,group,definition}=options,profile=enemyProfile(creature.id),frontier=isFrontierCreature(creature)?creature:undefined;
  const route=this.placeCreature(actor,options.helper?'':creature.id,boss,variant);
  if(!route)return;
  const reach=legacy?36:member?enemyRoles[member.role].reach:frontier?boss?frontier.reach:Math.max(frontier.reach,profile.reach):Math.max(28,profile.reach);
  const foe=this.field.add({
   id:options.id??'roamer',body:{actor,bar:new HealthBar(this),key:options.key,legacy,helper:options.helper},route,creature,name:options.name,variant,
   x:actor.x,y:actor.y,health:options.key?this.wild.enemyHealth?.[options.key]:undefined,
   rank:legacy==='rabbit-king'?rabbitKingCombat.level:legacy==='goblin-king'?16:legacy?1:Math.min(99,Math.max(1,creature.tier*8-7)),
   reach,detect:definition?.detect??creature.detect,leash:definition?.leash??(legacy?Infinity:profile.leash),attackMs:creature.attackMs,
   windup:legacy?300:frontier?Math.max(frontier.windup,profile.windup):profile.windup,
   boss,elite:options.elite,size:boss?16:10,role:member?.role,group,
   flees:!member&&(legacy?legacy==='rabbit':frontier?frontier.behavior==='flee':profile.behavior==='flee'),
   ambushes:!member&&!legacy&&(frontier?frontier.behavior==='ambush':profile.behavior==='ambush'),
   temper:member?undefined:enemyTemper(creature.id,variant,boss),...options.spec});
  this.foesByActor.set(actor,foe);this.creatureAnimations.set(actor,creaturePose(actor,creature.id));
  if(!options.helper)this.targetCleared=false;
  this.enableTargetSelection(actor);this.trackCombatArt(actor);
  return foe;
 }
 /** Takes an enemy off the map without a victory. */
 private dismissFoe(foe:SceneFoe|undefined){
  if(!foe)return;
  this.field.remove(foe);this.forgetFoe(foe);foe.body.actor.destroy();
 }
 /** Clears everything that belonged to an enemy except its body, which may still have to fall. */
 private forgetFoe(foe:SceneFoe){
  const {actor,bar,mark}=foe.body;
  bar.destroy();mark?.destroy();foe.body.mark=undefined;this.combatEffects.guard(actor,undefined);
  this.foesByActor.delete(actor);
  if(this.chosenTarget===actor)this.chosenTarget=undefined;
  if(this.director.focus===actor)this.director.focus=undefined;
  if(this.roamer===foe)this.roamer=undefined;
 }
 private challengeFrontier(){
  const site=frontierBossSites.find(item=>item.boss.region===this.wild.region&&Math.hypot(item.x-this.player.x,item.y-this.player.y)<26);
  if(!site||this.menu||this.inCombat()||this.cast)return;
  const boss=site.boss;
  if(this.roamer?.creature.id===boss.id)return;
  if((this.wild.respawns[boss.id]??0)>Date.now()){this.say('The lair is quiet. Return later.');return;}
  this.panel(boss.name,'Optional encounter. Watch the windup and step out of reach.',[['Challenge',()=>{
   this.dismissFoe(this.roamer);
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
 private director!:CombatDirector<Phaser.GameObjects.Sprite>;
 private combatEffects!:CombatEffects;
 /** Every enemy outside the village, each with its own health, timing and place. */
 private field!:Battlefield<FoeBody>;
 private encounters!:Encounters<FoeBody>;
 private foesByActor=new Map<Phaser.GameObjects.Sprite,SceneFoe>();
 /** The region's lone creature or boss, which respawns and is saved by itself. Groups belong to encounters. */
 private roamer?:SceneFoe;
 private combatIssue={text:'',until:0};
 private targetCleared=false;
 private creatureAnimations=new WeakMap<Phaser.GameObjects.Sprite,CreaturePose>();
 private creaturePose(actor:Phaser.GameObjects.Sprite){return this.creatureAnimations.get(actor)!;}
 private placeCreature(actor:Phaser.GameObjects.Sprite,id:string,large:boolean,variant:Variant){
  const radius=(large?8:5)+(variant==='normal'?0:1);
  const blocked=creatureFootprint(this.wild.region,radius,id.endsWith('.giant-hornet'),(x,y)=>
   this.trees.some(t=>t.active&&t.kind!=='food'&&Math.hypot(x-t.x,y-t.y)<(t.kind==='wood'?8:11)+radius));
  const home=nearestCreatureTile(actor,blocked)??nearestCreatureTile(actor,blocked,400);
  if(!home){actor.destroy();return;}
  actor.setPosition(home.x,home.y).setDepth(home.y);
  return new CreatureNavigation(home,blocked,this.field.mayPlan);
 }
 private creatureContact(actor:Phaser.GameObjects.Sprite,ranged=false){
  if(this.raidEntry(actor))return residentStepClear(actor,this.player,(x,y)=>this.villageCollision(x,y));
  return ranged?this.shotClear(actor,this.player):meleeTerrainClear(this.wild.region,actor,this.player);
 }
 /** Whether a missile could fly straight from one place to another. */
 private shotClear(from:{x:number;y:number},to:{x:number;y:number}){
  const x=to.x-from.x,y=to.y-from.y,steps=Math.ceil(Math.hypot(x,y)/6);
  for(let step=1;step<steps;step++)if(this.missileBlocked(from.x+x*step/steps,from.y+y*step/steps))return false;
  return true;
 }
 private nextPoison=0;
 private combatHud!:CombatHud;
 private reinforced=false;
 /** Picked with the mouse, a finger or the Target control. Otherwise Gruk's own aim decides. */
 private chosenTarget?:Phaser.GameObjects.Sprite;

 private applyVariantPose(sprite:Phaser.GameObjects.Sprite,variant:Variant){
  const styles={large:[1.13,0xdcd199],alpha:[1.17,0xe8ac80],named:[1.09,0xdfb6fb],legendary:[1.20,0xffd580]} as const;
  if(variant==='normal')return;
  const [scale,tint]=styles[variant];
  sprite.setScale(sprite.scaleX*scale,sprite.scaleY*scale).setTint(tint);
 }
 private enableTargetSelection(sprite:Phaser.GameObjects.Sprite){
  sprite.setInteractive().on('pointerdown',()=>{if(!this.menu){this.targetCleared=false;this.chosenTarget=sprite;}});
 }
 /** Whether an enemy is, or on sight would be, fighting Gruk. Peaceful faction members and undisturbed animals are not. */
 private wouldFight(actor:Phaser.GameObjects.Sprite){
  const foe=this.foesByActor.get(actor);
  return !foe?.group||foe.hostile||this.foeHostility(foe)>0;
 }
 private foeHostility(foe:SceneFoe){
  const definition=this.encounters.of(foe);
  return definition?settlingHostility(definition,definition.faction&&factionStanding(this.wild.factions!,definition.faction).current.label):1;
 }
 private shownTarget?:Phaser.GameObjects.Sprite;
 private selectedCombatTarget(){
  const away=(actor:Phaser.GameObjects.Sprite)=>Math.hypot(this.player.x-actor.x,this.player.y-actor.y);
  if(this.chosenTarget?.active)return this.chosenTarget;
  const targets=this.combatTargets().filter(actor=>this.wouldFight(actor)),{focus}=this.director;
  if(focus?.active&&targets.includes(focus)&&away(focus)<=175)return focus;
  // Stay with the enemy already shown until another is clearly nearer.
  let closest=targets.includes(this.shownTarget!)?this.shownTarget:undefined,distance=closest?away(closest)-18:Infinity;
  for(const actor of targets)if(away(actor)<distance){closest=actor;distance=away(actor);}
  return this.shownTarget=closest;
 }
 private canChallengeRabbit(){
  return this.wild.region===3&&!!this.wild.bossKills&&!this.wild.boss&&!this.inCombat()&&
   Date.now()>=(this.wild.respawns['enemy:3']??0)&&Math.hypot(this.player.x-180,this.player.y-300)<26;
 }
 private challengeRabbit(){
  if(!this.canChallengeRabbit()||this.menu||this.cast)return;
  this.panel('Rabbit King','The clearing is quiet. Challenge the Rabbit King again?', [['Challenge',()=>{
   if(!this.canChallengeRabbit())return;
   this.dismissFoe(this.roamer);
   this.wild.boss=true;this.wild.respawns['enemy:3']=0;
   if(this.wild.enemyHealth)delete this.wild.enemyHealth.boss;
   this.spawnEnemy();this.save();
  }]]);
 }
 /** Some bosses call two helpers once they are hurt. */
 private bossReinforcements(){
  const boss=this.roamer,id=boss?.creature.id??'';
  if(!boss?.boss||this.reinforced||!['wilds.creature.broodmother','wilds.creature.forgotten-sentinel'].includes(id)||bossPhase(boss.health,boss.maxHealth)===0)return;
  this.reinforced=true;
  const spiders=id.endsWith('broodmother'),name=spiders?'Broodling':'Watch remnant',kind='wilds.creature.'+(spiders?'cave-spider':'restless-skeleton');
  const base=frontierCreatures.find(entry=>entry.id===kind)!,health=spiders?16:23;
  for(const offset of [-31,31]){
   const location=[{x:boss.x+offset,y:boss.y+27},{x:boss.x+offset/2,y:boss.y-23}].find(point=>!frontierBlocked(this.wild.region,point.x,point.y));
   if(!location)continue;
   const actor=this.drawCreature(base,location.x,location.y);
   actor.setScale(actor.scaleX*.74,actor.scaleY*.74);
   const foe=this.enlist(actor,{...base,name,hp:health,damage:3,defense:0,speed:44,attackMs:1850,detect:95},{helper:true,id:'helper'+offset,
    spec:{rank:9,reach:21,leash:Infinity,size:8,ambushes:false,patterns:[{name:'Bite',shape:'arc',range:26,angle:110,windup:550,recovery:900,power:1}]}});
   if(foe)foe.attackAt=this.field.clock+950;
  }
 }

 private noteCombatKill(foe:SceneFoe,id:string,tier:number,boss:boolean,drops:string[]){
  const {variant}=foe,{family}=foe.body;
  const state=combatProgress(this.prog),kit=this.combatSheet();
  if(family)masteryCredit(state,family,kit.stats.level??1,Math.max(1,tier*8-7),true);
  const special=id.split('.').pop() as GearSource;
  const source=boss?special:['named','legendary','alpha'].includes(variant)?'rare':'wild';
  const earned=rollWarGear(source,tier,variant)??(source==='rare'?rollWarGear('wild',tier,variant):undefined);
  if(earned){
   if(!this.prog.owned.includes(earned.id))this.prog.owned.push(earned.id);
   else{this.wild.gold=(this.wild.gold??0)+5;state.scrap+=duplicateScrap(earned.id);}
   drops.push(earned.id);
   this.responsive.notify({title:'Spoils recovered',detail:earned.name,rarity:earned.rarity,itemArt:equipmentArt(earned.id)});
  }
  if(variant!=='normal')this.wild.gold=(this.wild.gold??0)+(variant==='legendary'?14:variant==='named'?8:3);
  recordCombatKill(state,id,variant,drops,boss);
  state.scrap+=rollScrap(id,boss,variant);
  for(const manual of searchManuals(state,id))this.responsive.notify({title:'Technique manual found',detail:`${manual.name} teaches ${ability(manual.ability).name}.`,icon:'icon-story.png'});
  this.learnTechniques();
  if(foe.group)return;
  delete state.variants[this.wild.region];
  // Helpers do not outlive the boss that called them.
  for(const helper of this.field.foes.filter(entry=>entry.body.helper))this.dismissFoe(helper);
 }

 private combatSheet(progression=this.prog){return combatLoadout(progression,this.player.axeLevel,Date.now(),
  [{stat:'power',value:this.mastery('Combat').speed,source:'Combat skill'},{stat:'power',value:this.mealPower('damage'),source:'Meal'}],this.mealPower('resistance'));}
 /** What the village and the Bestiary know, for techniques that ask for more than fighting. */
 private unlockFacts():UnlockFacts{
  const state=combatProgress(this.prog),rank=level(this.prog.xp.Combat??0);
  return {...ownFacts(state,rank),skill:skill=>level(this.prog.xp[skill]??0),built:building=>building==='hall'?this.story.data.hall>0||this.camp.built.includes('hall'):this.camp.built.includes(building),
   victories:creature=>state.bestiary[creature]?.won??0,owns:family=>this.prog.owned.some(id=>warGearById.get(id)?.family===family)};
 }
 private learnTechniques(){
  for(const id of learnTechniques(combatProgress(this.prog),this.unlockFacts()))
   this.responsive.notify({title:'Technique learned',detail:`${ability(id).name}. Equip it from the ability book.`,icon:'icon-attack.png'});
 }
 private createCombat(){
  installGrukEquipment(this,this.player.art,()=>this.prog,()=>this.director?.fighter.blocking??false);
  this.combatEffects=new CombatEffects(this);
  this.createBattlefield();
  void this.installBench();
  this.director=new CombatDirector<Phaser.GameObjects.Sprite>({
   progress:()=>this.prog,kit:()=>this.combatSheet(),now:()=>Date.now(),player:()=>this.player,
   stamina:()=>this.wild.stamina??100,setStamina:value=>{this.wild.stamina=value;},maxStamina:()=>this.foodCaps().stamina,
   effort:id=>(id==='basic'?this.lightAttackEffort():1)*((this.wild.tirelessUntil??0)>Date.now()?.8:1),
   tire:amount=>{this.wild.hunger=Math.max(0,this.wild.hunger-amount*.08);this.wild.thirst=Math.max(0,this.wild.thirst-amount*.12);},
   stones:()=>this.player.inventory.stone,takeStone:()=>{this.player.inventory.stone--;},
   wood:()=>this.player.inventory.wood,takeWood:()=>{this.player.inventory.wood--;},
   targets:()=>this.combatTargets(),preferred:()=>this.chosenTarget?.active?this.chosenTarget:undefined,hostile:target=>this.wouldFight(target),
   pointer:()=>this.aimPointer(),freeAim:()=>this.targetCleared,
   reachable:(target,ranged)=>this.creatureContact(target,ranged),blocked:(x,y)=>this.missileBlocked(x,y),
   objection:(id,target)=>this.abilityObjection(id,target),
   strike:(target,blow)=>this.resolveCombatStrike(target,blow),perform:id=>this.performAbility(id),cue:cue=>this.presentCombat(cue),
  });
  this.events.once('shutdown',()=>this.combatEffects.clear());
  // Read-only view for the rendered checks, next to the motion inspector.
  if(new URLSearchParams(location.search).has('orc-motion'))Object.defineProperty(window,'orcCombat',{configurable:true,value:()=>({
   phase:this.director.fighter.phase,action:this.director.fighter.action,facing:this.director.facing,pace:this.director.pace,
   shots:this.director.shots.length,hostile:this.field.shots.length,stamina:this.wild.stamina,health:this.wild.health,stones:this.player.inventory.stone,
   enemy:this.roamer&&{x:this.roamer.x,y:this.roamer.y,health:this.roamer.health,strikesIn:this.field.strikesIn(this.roamer),pattern:this.roamer.strike?.pattern.name,
    held:this.field.held(this.roamer),open:this.field.open(this.roamer)},
   foes:this.field.foes.map(foe=>({id:foe.id,name:foe.name,role:foe.roleId,x:foe.x,y:foe.y,health:foe.health,max:foe.maxHealth,phase:this.field.phase(foe),mood:foe.mood,strikesIn:this.field.strikesIn(foe),charges:foe.charges})),
   encounters:this.encounters.all(),target:this.foesByActor.get(this.selectedCombatTarget()!)?.id,work:{...this.field.work},objects:this.children.length,
   paused:this.combatPaused,canFight:this.canFight})});
 }
 /** True while a development bench fight has replaced the region. Nothing is saved or rewarded until a reload. */
 private benching=false;
 /** Development only: orcBench.start('mixed5'), or a menu with ?orc-encounter in the address. */
 private async installBench(){
  // The check stands here so that a production build drops everything below it, bench data included.
  if(!import.meta.env.DEV&&import.meta.env.MODE!=='fixture')return;
  const {benchEncounter,benchScenarios}=await import('../data-encounter-bench');
  const spent:number[]=[],tick=this.field.tick.bind(this.field);
  this.field.tick=ms=>{const from=performance.now();tick(ms);if(spent.push(performance.now()-from)>4000)spent.shift();};
  const start=(id:string,options:{difficulty?:DifficultyId;immortal?:boolean}={})=>{
   const definition=benchEncounter(id,this.wild.region,this.player,options.difficulty);
   if(!definition||this.wild.region===4||this.wild.region===RIVERHAVEN)return false;
   this.benching=true;SaveSystem.save=()=>true;
   for(const foe of [...this.field.foes])this.dismissFoe(foe);
   this.encounters.clear();this.field.shots.length=0;this.wild.encounters={};
   if(options.immortal)this.time.addEvent({delay:100,loop:true,callback:()=>{this.wild.health=Math.max(this.wild.health,90);this.wild.stamina=100;}});
   this.encounters.start(definition);
   return true;
  };
  Object.defineProperty(window,'orcBench',{configurable:true,value:{scenarios:benchScenarios,start,shots:()=>this.field.shots.length,
   /** Milliseconds per frame spent on enemies since the last call. */
   cost:()=>{const mean=spent.reduce((sum,ms)=>sum+ms,0)/Math.max(1,spent.length),worst=Math.max(0,...spent);spent.length=0;return {mean:+mean.toFixed(3),worst:+worst.toFixed(2)};}}});
  if(!new URLSearchParams(location.search).has('orc-encounter'))return;
  const panel=document.createElement('label'),choice=document.createElement('select');
  Object.assign(panel.style,{position:'fixed',left:'8px',bottom:'8px',zIndex:'99999',background:'#241c12',color:'#f5dfb6',padding:'6px',font:'12px sans-serif'});
  panel.append('Encounter bench (not saved) ',choice);choice.append(new Option('Choose…',''));
  for(const [id,{name}] of Object.entries(benchScenarios))choice.append(new Option(name,id));
  choice.onchange=()=>{if(choice.value&&!start(choice.value))this.say('Leave the village first.');choice.blur();};
  document.body.append(panel);this.events.once('shutdown',()=>panel.remove());
 }
 private createBattlefield(){
  const player=()=>this.player;
  this.field=new Battlefield<FoeBody>({
   player,facing:()=>this.director.facing,sight:(from,ranged)=>ranged?this.shotClear(from,this.player):meleeTerrainClear(this.wild.region,from,this.player),
   blocked:(x,y)=>this.missileBlocked(x,y),
   safe:()=>this.wild.region===1&&([[180,457],[68,399]] as const).some(([x,y])=>Math.hypot(this.player.x-x,this.player.y-y)<28),
   hostility:foe=>this.foeHostility(foe),
   strength:foe=>{const clock=this.wild.clock??420,{legacy}=foe.body;return legacy&&legacy!=='rabbit-king'&&(clock<300||clock>=1380)?1.25:1;},
   hit:(foe,blow)=>this.takeFoeBlow(foe,blow),
   move:(foe,point,ms,gait)=>this.creaturePose(foe.body.actor).move(point,ms,gait),
   shift:(foe,point)=>{foe.body.actor.setPosition(point.x,point.y).setDepth(point.y);},
   idle:(foe,watch)=>{const pose=this.creaturePose(foe.body.actor);pose.idle();if(watch)pose.watch?.(watch);},
   relocate:(foe,point)=>{foe.body.actor.setPosition(point.x,point.y).setDepth(point.y);this.creaturePose(foe.body.actor).relocate();},
   cue:cue=>this.presentFoe(cue),
   bleed:(foe,damage)=>{this.combatEffects.text(foe.x+8,foe.y,'−'+damage,'bad');this.hurtFoe(foe,damage,true);},
  });
  this.encounters=new Encounters<FoeBody>(this.field,()=>this.wild.encounters??={},{now:()=>Date.now(),
   spawn:(definition,member,group,id)=>this.spawnMember(definition,member,group,id),changed:(change,definition)=>this.encounterChanged(change,definition)});
 }
 private spawnMember(definition:EncounterDefinition,member:EncounterMember,group:NonNullable<SceneFoe['group']>,id:string){
  const kind='wilds.creature.'+member.creature;
  const creature=frontierCreatures.find(entry=>entry.id===kind&&entry.region===definition.region)??frontierCreatures.find(entry=>entry.id===kind)??wildCreatures.find(entry=>entry.id===kind);
  if(!creature)return;
  encounterRecord(combatProgress(this.prog),kind,'normal');
  const actor=this.drawCreature(creature,member.at[0],member.at[1]);
  if(member.elite)actor.setScale(actor.scaleX*1.14,actor.scaleY*1.14);
  return this.enlist(actor,creature,{member,group,definition,id,name:member.name,elite:member.elite});
 }
 private encounterChanged(change:EncounterChange,definition:EncounterDefinition){
  if(change==='activated'&&this.encounters.status(definition.id)?.alive)this.say(definition.name+': they have seen you.');
  else if(change==='reinforced')this.say(definition.reinforcements!.announce);
  else if(change==='completed'){this.say(definition.name+' defeated.');this.save();}
 }
 /** Starts the region's groups, and later brings back those whose wait is over once Gruk is well away. */
 private startEncounters(region:number){for(const definition of encounters)if(definition.region===region)this.encounters.start(definition);}
 private nextRenewal=0;
 private renewEncounters(){
  if(this.time.now<this.nextRenewal)return;
  this.nextRenewal=this.time.now+3000;
  const now=Date.now();
  for(const definition of encounters){
   const record=this.wild.encounters?.[definition.id];
   if(definition.region!==this.wild.region||!record||now<record.until||this.encounters.status(definition.id)?.phase==='active')continue;
   if(definition.members.some(({at:[x,y]})=>Math.hypot(x-this.player.x,y-this.player.y)<150))continue;
   for(const foe of this.field.foes.filter(foe=>foe.group?.id===definition.id))this.dismissFoe(foe);
   this.encounters.forget(definition.id);this.encounters.start(definition);
  }
 }
 /** An enemy's blow or arrow has reached Gruk. */
 private takeFoeBlow(foe:SceneFoe,{pattern,damage,heavy,from,missile}:FoeBlow){
  const {legacy,actor}=foe.body,{player}=this;
  this.markCombat();
  const result=this.incomingCombat(actor,damage,foe.rank,legacy||foe.body.helper?undefined:foe.profile,pattern.type??'physical',heavy?220:0,missile,from,missile);
  if(result.outcome==='hit'&&pattern.status)setCombatStatus(combatProgress(this.prog),pattern.status,Date.now(),4500);
  const cue=legacy?undefined:frontierContactCues[foe.creature.id];
  if(cue?.hit)this.showCombatEffect(cue.hit,player.x,player.y,player.x<foe.x);
  if(legacy==='rabbit-king'){
   this.say(this.wild.health>0?'The rabbit takes an arm. Gruk is reconsidering his career.':'Technically unarmed. Run away!');
   if(this.wild.health<=0)this.achievement('Technically Unarmed');
  }
  if(this.wild.health<=0)this.die(legacy==='rabbit-king'?'rabbit boss':legacy==='goblin-king'?'Goblin King':legacy??foe.name);
 }
 /** Turns what an enemy does into movement, sound and words. */
 private presentFoe(cue:FieldCue<FoeBody>){
  const {foe}=cue,{actor}=foe.body,pose=this.creaturePose(actor),effects=this.combatEffects;
  switch(cue.type){
   case 'windup':
    this.markCombat();pose.attack(this.player,cue.ms,true);
    if(foe.boss&&chooseBossPattern(foe.creature.id,foe.health,foe.maxHealth,0))this.say(cue.pattern.name+' — step clear or guard.');
    break;
   case 'contact':{
    pose.contact();
    const effect=foe.body.legacy?undefined:frontierContactCues[foe.creature.id],point=foe.strike?.point;
    if(effect?.sound)playBeyondEffect(this,effect.sound);
    if(effect?.ground)this.showCombatEffect(effect.ground,foe.x,foe.y);
    if(cue.pattern.shape==='circle'&&point)this.showCombatEffect('dust',point.x,point.y);
    break;
   }
   case 'cancel':pose.cancelAttack();break;
   case 'chant':pose.attack(this.player,cue.ms,true);effects.text(foe.x,foe.y,cue.kind==='mend'?'Mending…':'Rallying…','good');break;
   case 'mended':pose.contact();effects.text(cue.target.x,cue.target.y,'+'+cue.amount,'mend');effects.ring(cue.target.x,cue.target.y,0x86e08a);break;
   case 'rallied':pose.contact();for(const ally of cue.targets)effects.ring(ally.x,ally.y,0xffc65c);effects.text(foe.x,foe.y,'Rallied','bad');break;
   case 'staggered':effects.text(actor.x,actor.y-14,'Staggered','good');break;
   case 'alert':this.encounters.alert(foe);effects.text(foe.x,foe.y,'!','critical',true);break;
  }
 }
 private combatTargets(){
  return [...this.field.foes.map(foe=>foe.body.actor),...Array.from(this.raidActors.values(),entry=>entry.actor)].filter(actor=>actor.active);
 }
 /** A mouse that is being used points the way; a resting one does not override the keyboard. */
 private aimPointer(){
  const pointer=this.input.activePointer;
  if(isMobileLayout()||pointer.wasTouch||!pointer.moveTime||performance.now()-pointer.moveTime>3000)return;
  return this.cameras.main.getWorldPoint(pointer.x,pointer.y);
 }
 private missileBlocked(x:number,y:number){
  if(this.wild.region===4)return this.villageCollision(x,y);
  return x<16||x>344||y<100||y>492||frontierBlocked(this.wild.region,x,y)||this.trees.some(t=>t.active&&t.kind!=='food'&&Math.hypot(x-t.x,y-t.y)<7);
 }
 /** The world is stopped, so nothing in a fight may move on. */
 private get combatPaused(){
  return !!this.menu||document.documentElement.dataset.orcEditing==='true'||!!document.querySelector('.orc-settings[open],dialog[open]');
 }
 private get canFight(){
  const {region}=this.wild;
  return !this.combatPaused&&!this.deathOverlay&&!this.wild.pendingDeath&&!this.transitioning&&!this.hutRoom&&!this.cast&&!this.resting&&
   region!==RIVERHAVEN&&(region!==4||this.wild.villageRaid?.phase==='active');
 }
 private combatSlot(slot:number,held:boolean){
  if(!held){this.director.release(slot);return;}
  if(this.menu||this.deathOverlay||this.transitioning||this.hutRoom)return;
  this.cancelWorldAction();
  if(this.canFight)this.director.press(slot);
 }
 private combatUtility(utility:CombatUtility){
  if(this.menu||this.deathOverlay||this.transitioning)return;
  if(utility==='target'){
   const near=this.combatTargets().filter(actor=>Math.hypot(actor.x-this.player.x,actor.y-this.player.y)<=175);
   const chosen=this.selectedCombatTarget();
   const next=near[(this.targetCleared?0:near.findIndex(actor=>actor===chosen)+1)%near.length];
   this.targetCleared=false;
   if(!next)return;
   this.chosenTarget=next;
   this.say((this.foesByActor.get(next)?.name??'Goblin raider')+' selected.');
  }else if(utility==='clearTarget'){
   this.targetCleared=true;this.chosenTarget=undefined;this.held=false;this.say('Free aim: attacks go where Gruk faces.');
  }else if(utility==='context')this.act();
  else if(this.canFight)this.director.use('dodge');
 }
 private abilityObjection(id:AbilityId,target?:Phaser.GameObjects.Sprite){
  if(ability(id).kind==='self'&&!this.inCombat()&&!this.combatTargets().some(actor=>Math.hypot(actor.x-this.player.x,actor.y-this.player.y)<=175))return 'Requires a nearby enemy.';
  if(id!=='execute')return;
  const foe=target&&this.foesByActor.get(target),raid=target&&this.raidEntry(target);
  const share=foe?foe.health/foe.maxHealth:raid?raid.raider.hp/raidHitPoints(this.wild.villageRaid!.tier):1;
  if(share>.25)return 'Execution needs a target at or below 25% health.';
 }
 private performAbility(id:AbilityId){
  const state=combatProgress(this.prog),now=Date.now(),entry=ability(id);
  if(id==='dodge'){
   setCombatStatus(state,'evade',now,entry.duration??0);
   const {facing}=this.director;
   for(let step=0;step<8;step++){
    const x=this.player.x+facing.x*4,y=this.player.y+facing.y*4,home=this.wild.region===4;
    if(x<22||x>(home?698:338)||y<108||y>(home?929:484)||(home?this.villageCollision(x,y):frontierBlocked(this.wild.region,x,y))||
     this.trees.some(t=>t.active&&t.kind!=='food'&&Math.hypot(x-t.x,y-t.y)<11))break;
    this.player.setPosition(x,y).setDepth(y);
   }
  }else if(id==='wind'){
   const cap=this.foodCaps().stamina;this.wild.stamina=Math.min(cap,(this.wild.stamina??cap)+cap*.25);
  }else if(id==='stance'||id==='cry'||id==='rage'||id==='unbreakable')setCombatStatus(state,id==='stance'?'guard':id==='cry'?'warCry':id,now,entry.duration??0);
  playBeyondEffect(this,id==='dodge'?'sword-swing':'buff');
  this.combatEffects.text(this.player.x,this.player.y,entry.name,'good');this.save();
 }
 /** Turns what the combat rules report into movement, sound and words. */
 private presentCombat(cue:CombatCue){
  const {player,combatEffects:effects}=this,now=this.time.now;
  switch(cue.type){
   case 'start':{
    const kit=this.combatSheet(),entry=ability(cue.id),ranged=entry.kind==='throw'||(!!kit.style.ranged&&!entry.shield);
    player.strike(cue.facing,ranged?undefined:['mace','warhammer'].includes(kit.implement.styleId??'')?'club':'attack',cue.windup,cue.total,entry.tactic==='heavy'&&cue.id!=='execute'||cue.id==='fury');
    if(this.enemyInRange(true))this.markCombat();
    this.field.anticipate(cue.facing,kit.range);
    break;
   }
   case 'release':{
    const hit=ability(cue.id).hit,kit=this.combatSheet(),style=kit.implement.styleId??'';
    if(cue.source==='melee')effects.swing(player,this.director.facing,
     ['mace','warhammer','club','unarmed'].includes(style)?'blunt':['spear','dagger'].includes(style)?'thrust':'arc',kit.range);
    if(cue.source==='melee'&&hit&&(hit.shape==='circle'||hit.shape==='line'))effects.sweep(player,this.director.facing,hit.shape,hit.range??this.combatSheet().range+(hit.extra??0),hit.width);
    player.releaseStrike(cue.source!=='melee');
    if(cue.source==='melee')playBeyondEffect(this,'sword-swing');
    if(cue.source!=='melee')this.save();
    else if(!cue.landed&&this.combatTargets().some(actor=>Math.hypot(actor.x-player.x,actor.y-player.y)<120))
     effects.text(player.x+this.director.facing.x*26,player.y+this.director.facing.y*26,'Miss');
    break;
   }
   case 'blast':effects.ring(cue.x,cue.y,0xffa040,cue.radius*.6);effects.shake(.004,110);playBeyondEffect(this,'forge-strike');break;
   case 'returned':effects.text(player.x,player.y-12,'Returned','good');break;
   case 'issue':
    if(cue.text===this.combatIssue.text&&now<this.combatIssue.until)break;
    this.combatIssue={text:cue.text,until:now+1200};
    this.say(cue.text);playBeyondEffect(this,'ui-error');
    effects.text(player.x,player.y,/stamina/.test(cue.text)?'Too tired':/stone/.test(cue.text)?'No stones':/carried wood/.test(cue.text)?'No wood':/^No arrows|arrows or bolts/.test(cue.text)?'No arrows':/^Needs/.test(cue.text)?'Wrong weapon':/^Block/.test(cue.text)?'Block first':'Not yet','bad');
    break;
   case 'guard':if(!cue.raised)player.brace();break;
   case 'guarded':
    effects.contact(player,cue.outcome);
    if(cue.outcome==='perfect'){effects.shake(.0015,60);playBeyondEffect(this,'forge-strike');}
    else if(cue.outcome==='broken'){effects.shake(.005,150);playBeyondEffect(this,'debuff');}
    else{effects.hitStop(35,player);playBeyondEffect(this,'mine');}
    break;
   case 'staggered':player.cancelStrike();effects.text(player.x,player.y-12,'Staggered','bad');break;
   case 'cancel':player.cancelStrike();break;
   case 'wear':{
    const name=this.combatItemName(cue.item),gone=cue.state==='broken';
    this.say(name+(gone?' has broken. Repair it at the smithy or from the combat loadout.':' is badly worn. Repair it soon.'),
     {title:gone?'Equipment broken':'Equipment worn',detail:name+(gone?' cannot be used until it is repaired.':' is below 25% condition.'),icon:'icon-attack.png'});
    playBeyondEffect(this,gone?'debuff':'ui-error');this.save();break;
   }
  }
 }
 private combatItemName(id:string){return id===AXE?'Gathering axe':(gear.find(item=>item.id===id)?.name??'Equipment').replace(/ \[\w+\]$/,'');}
 private staggerCreature(actor:Phaser.GameObjects.Sprite,power:number){
  const foe=this.foesByActor.get(actor);
  if(foe){this.field.stagger(foe,power);return;}
  const raid=this.raidEntry(actor);
  if(!raid||!(power>0))return;
  const {time,interrupts}=staggerEnemy(enemyTemper('wilds.creature.goblin-scout'),power);
  if(raid.raider.winding&&interrupts){raid.raider.winding=false;raid.raider.strikeMs=1800;raid.mark?.destroy();raid.mark=undefined;this.creaturePose(actor).cancelAttack();}
  else if(!raid.raider.winding)raid.raider.strikeMs=Math.max(raid.raider.strikeMs,time);
  if(interrupts)this.combatEffects.text(actor.x,actor.y-14,'Staggered','good');
 }
 /** Advances Gruk's side of the fight and draws both. Enemies keep their own clock, which stops with the world. */
 private updateCombat(delta:number){
  const {director,combatEffects:effects,player,field}=this;
  if(this.combatPaused){director.reset();return;}
  if(!this.canFight){director.clear();field.shots.length=0;}
  else director.tick(delta);
  if(this.deathOverlay)return;
  const {blocking,perfect}=director.fighter;
  if(blocking)player.brace(director.facing);
  effects.guard(player,blocking?director.facing:undefined,perfect?0xffe9a0:0xcfe3ee);
  if(this.chosenTarget&&(!this.chosenTarget.active||Math.hypot(this.chosenTarget.x-player.x,this.chosenTarget.y-player.y)>200))this.chosenTarget=undefined;
  this.drawFoes();
  effects.sync([...director.shots,...field.shots],shot=>field.shots.includes(shot as typeof field.shots[number])?'enemy-arrow':['rock','axe'].includes((shot.payload as Blow).source)?(shot.payload as Blow).source as 'rock'|'axe':'arrow');
  this.tickRaiderWounds();
 }
 /** Warnings, guards and health bars for everyone in the fight. */
 private drawFoes(){
  const {field,combatEffects:effects,player}=this,now=field.clock,crowded=field.engaged.length>1;
  const target=this.targetCleared||!this.canFight?undefined:this.selectedCombatTarget();
  let near=0;
  for(const foe of field.foes){
   const {actor,bar}=foe.body,{strike,chant}=foe,warned=strike&&!strike.until,away=Math.hypot(foe.x-player.x,foe.y-player.y);
   this.creaturePose(actor).tick();
   if(foe.mood==='engaged'&&away<110)near++;
   if(warned||chant){
    const mark=foe.body.mark??=this.add.graphics();
    // Under every body, so that the ground tells the story and nobody hides it.
    mark.setVisible(true).setDepth(Math.min(foe.y,player.y)-40);
    if(warned)effects.telegraph(mark,strike.pattern,strike.point,strike.facing,(now-strike.startedAt)/Math.max(1,strike.landsAt-strike.startedAt));
    else effects.chant(mark,foe,chant!.kind,(now-chant!.startedAt)/Math.max(1,chant!.endsAt-chant!.startedAt));
   }else foe.body.mark?.setVisible(false);
   effects.guard(actor,now<foe.guardUntil?foe.guardFacing:undefined,0xe0b070,foe.role?150:120);
   if(foe===this.roamer||foe.mood==='engaged'||foe.hurt||actor===this.chosenTarget){
    bar.update(actor,foe.health,foe.maxHealth,foe.body.legacy==='goblin-king'?0xe6bb50:0xd94b3d,
     now<foe.openUntil&&now<foe.staggeredUntil?0x7fd4ff:now<foe.ralliedUntil?0xff9a3c:foe.elite||foe.boss?0xf2c14e:undefined,crowded&&actor!==target?.62:1);
   }else bar.hide();
  }
  // In a crowd a ring of light keeps Gruk easy to find.
  effects.footing(near>1?player:undefined);
  effects.aim(target&&(target===this.chosenTarget||this.combatTargets().length>1&&this.inCombat())&&Math.hypot(target.x-player.x,target.y-player.y)<=175?target:undefined,target===this.chosenTarget);
 }
 private updateCombatHud(now:number){
  const enemy=this.selectedCombatTarget(),state=combatProgress(this.prog),mobile=isMobileLayout();
  if(!enemy?.active||Math.hypot(this.player.x-enemy.x,this.player.y-enemy.y)>175||!this.canFight){this.combatHud.hide();return;}
  const kit=this.combatSheet(),raid=this.raidEntry(enemy),foe=this.foesByActor.get(enemy);
  const status=combatStatuses.filter(id=>hasStatus(state,id,now)).map(id=>playerEffects[id].name).join(' / ');
  const wounds=(foe?foe.effects.list(this.field.clock):raid?this.raiderWounds(raid).list(this.director.fighter.clock):[]).map(({id,stacks})=>enemyEffects[id].name+(stacks>1?' ×'+stacks:'')).join(' / ');
  const title=this.targetCleared?'Free aim':raid?`Goblin raider · ${Math.ceil(raid.raider.hp)} HP`:foe?`${foe.elite?'★ ':''}${foe.name} Lv ${foe.rank} · ${foe.health}/${foe.maxHealth} HP`:'';
  const notes=[status,!this.targetCleared&&wounds,!this.targetCleared&&foe?.role?.name,this.targetCleared?'':foe?this.enemyDifficulty(kit,foe):'Raid',
   kit.style.ranged&&'Arrows '+state.arrows,state.slots.includes('throw')&&'Stones '+this.player.inventory.stone,state.slots.includes('throwingAxe')&&'Wood '+this.player.inventory.wood];
  const utilities:UtilityView[]=[];
  if(!state.slots.includes('dodge')){
   const dodge=this.director.describe('dodge');
   // A small screen only offers what can be used at this level.
   if(!mobile||!lockReason('dodge',{level:kit.stats.level??1}))utilities.push({id:'dodge',label:'Dodge',shortcut:'dodge',issue:dodge.issue,remaining:dodge.remaining});
  }
  if(this.targetCleared||this.combatTargets().length>1)utilities.push({id:'target',label:'Target',shortcut:'target'});
  if(!this.targetCleared)utilities.push({id:'clearTarget',label:mobile?'Free aim':'Clear',shortcut:'clearTarget'});
  const context=mobile?this.contextAction():'—';
  if(!['—','ATTACK','HUNT'].includes(context))utilities.push({id:'context',label:context.charAt(0)+context.slice(1).toLowerCase()});
  this.combatHud.update({title,status:notes.filter(Boolean).join(' · '),slots:this.director.view(),utilities,danger:this.combatTelegraphScreenBounds(),
   fighter:this.onScreen({x:this.player.x,y:this.player.y-14},14)});
 }
 /** Where on the screen the next blow is going to land. */
 private combatTelegraphScreenBounds(){
  const next=this.field.foes.filter(foe=>foe.strike&&!foe.strike.until).sort((a,b)=>a.strike!.landsAt-b.strike!.landsAt)[0]?.strike;
  if(!next)return undefined;
  const {pattern,facing}=next,ahead=pattern.shape!=='circle',length=Math.hypot(facing.x,facing.y)||1;
  // An arc only endangers the ground in front of the attacker.
  const reach=ahead?pattern.range*.55:0,radius=ahead?pattern.range*.55:pattern.range;
  const point={x:next.point.x+facing.x/length*reach,y:next.point.y+facing.y/length*reach};
  return this.onScreen(point,radius);
 }
 private onScreen(point:{x:number;y:number},radius:number){
  const camera=this.cameras.main,canvas=this.game.canvas.getBoundingClientRect();
  const origin=camera.getWorldPoint(0,0);
  const scaleX=canvas.width/this.scale.width,scaleY=canvas.height/this.scale.height;
  return {x:canvas.left+(point.x-origin.x)*camera.zoomX*scaleX,y:canvas.top+(point.y-origin.y)*camera.zoomY*scaleY,
   radius:radius*Math.max(camera.zoomX*scaleX,camera.zoomY*scaleY)};
 }
 private lightAttackEffort(){const skill=this.wild.region===3&&!this.wild.boss?'Hunting':'Combat';return 1-this.mastery(skill).gather-skillEffect(this.prog,skill,'combat-stamina');}
 /** Length of one light attack with these arms, in milliseconds. */
 private lightAttackTime(kit:ReturnType<MainScene['combatSheet']>){return lightTime(this.prog,kit);}
 private foeStats(foe:SceneFoe):CombatStats{
  if(foe.body.helper)return {level:foe.rank};
  const own=foe.body.legacy?undefined:foe.profile.stats;
  return {...own,level:foe.rank,armor:(own?.armor??0)+foe.creature.defense};
 }
 private enemyDifficulty(kit:ReturnType<MainScene['combatSheet']>,foe:SceneFoe){
  if(foe.body.legacy==='rabbit')return 'Low risk';
  // A member of a group brings the others along. They fall one after another and take turns, so each counts in part.
  const group=foe.group?this.field.foes.filter(entry=>entry.group===foe.group):[foe],turns=group.length>1?.6:1;
  let time=0,threat=0,first=0;
  for(const entry of group){
   const defense=this.foeStats(entry),plain=entry.body.helper||entry.body.legacy;
   time+=Math.max(0,entry.health/Math.max(.1,averageStrike(kit.stats,defense,kit.damage*ability('basic').coefficient*combatTuning.swingShare,kit.type))-1)*this.lightAttackTime(kit);
   const strike=averageStrike(defense,kit.stats,entry.creature.damage,plain?undefined:entry.profile.attack);
   threat+=strike/Math.max(600,entry.role?.interval??entry.creature.attackMs);first+=strike;
  }
  const pressure=(time*threat*turns+first*turns)/Math.max(1,this.wild.health);
  return pressure>=.85?'High risk':pressure>=.35?'Moderate risk':'Low risk';
 }
 private renderCombatStats(ui:ReturnType<ResponsiveUIManager['openDialog']>){
  const kit=this.combatSheet(),{stats}=kit,state=combatProgress(this.prog),time=this.lightAttackTime(kit)/1000,pct=(value:number)=>Math.round(value*100)+'%';
  const label=kit.implement.item===AXE?'Gathering axe':kit.implement.item?this.combatItemName(kit.implement.item):'Bare hands';
  ui.note(`${label} • ${kit.style.identity} • ${kit.family} mastery ${masteryLevel(state.mastery[kit.family])} • reach ${kit.range}`);
  ui.note(`Light Attack about ${averageDamage(kit,'basic').toFixed(1)} damage every ${time.toFixed(2)} s • ${(averageDamage(kit,'basic')/time).toFixed(1)} a second • Heavy Attack ${averageDamage(kit,'heavy').toFixed(1)}`);
  ui.note(`Accuracy ${pct(hitChance(stats,{level:stats.level}))} against an equal • Critical ${pct(criticalChance(stats))} for ×${criticalMultiplier(stats).toFixed(2)} • Armor stops ${pct(armorMitigation(stats.armor))}`);
  if(kit.implement.item===AXE)ui.note('The gathering axe is an improvised weapon, capped at 6 base damage. Equip a dedicated weapon for combat progression.');
  ui.note(`Resistance ${(['physical','fire','venom','arcane'] as const).map(type=>type+' '+pct(stats.resistance?.[type]??0)).join(' · ')}`);
  for(const id of kit.uniques)ui.note(uniqueEffects[id].name+' • '+uniqueEffects[id].text);
  ui.section('statistics',()=>ui.add(statSheet(kit)),'Statistics');
 }
 /** The four slots, saved loadouts and every technique. Looking is always possible; changing waits until the fight is over. */
 private openAbilityBook(){
  if(this.menu||this.deathOverlay)return;
  this.learnTechniques();this.save();
  const ui=this.responsive.openDialog('Abilities',()=>this.closeMenu(),'character');this.menu=ui.token;
  const state=combatProgress(this.prog),facts=this.unlockFacts(),held=()=>this.inCombat()?'Not during a fight.':undefined;
  ui.add(abilityBook({progress:this.prog,state,kit:this.combatSheet(),facts,shield:!!usableShield(this.prog),held,
   assign:(slot,id)=>!held()&&equipAbility(state,slot,id,facts)&&this.save(),
   swap:index=>!held()&&switchLoadout(state,index,facts.level)&&this.save()}));
 }
 private openTraining(){
  if(this.menu||this.deathOverlay||this.wild.region!==4||!this.camp.built.includes('barracks'))return;
  const ui=this.responsive.openDialog('Combat training',()=>this.closeMenu(),'character');this.menu=ui.token;
  const state=combatProgress(this.prog),rank=level(this.prog.xp.Combat??0),guards=Math.min(3,this.prog.recruits.filter(resident=>resident.workplace==='barracks').length);
  ui.note(`Lessons are paid for once and never forgotten. ${guards?`${guards} guard${guards>1?'s':''} to spar with: ${guards*10}% less gold.`:'Guards assigned here lower the price.'} Gold ${this.wild.gold??0}.`);
  for(const lesson of training){
   const entry=ability(lesson.ability),known=state.taught.includes(lesson.id),gold=Math.ceil(lesson.gold*(1-guards*.1));
   const issue=()=>known?'Learned':rank<lesson.level?'Requires Combat '+lesson.level:(this.wild.gold??0)<gold||!affordable(this.camp.storage,lesson.stock)?'Not enough':undefined;
   ui.row(entry.name,`${entry.description} • ${gold} gold, ${costText(lesson.stock)} stored${known?'':rank<lesson.level?' • Requires Combat '+lesson.level:''}`,known?'Learned':'Train',()=>{
    if(issue()||!spend(this.camp.storage,lesson.stock))return;
    this.wild.gold=(this.wild.gold??0)-gold;state.taught.push(lesson.id);
    this.learnTechniques();this.save();playBeyondEffect(this,'buff');this.closeMenu();this.openTraining();
   },!issue());
  }
  ui.section('chronicle',()=>{
   ui.note(`Blows blocked ${state.feats.blocks??0} • Perfect blocks ${state.feats.perfectBlocks??0}`);
   for(const manual of manuals)ui.note(state.taught.includes(manual.id)?`${manual.name} • read • ${ability(manual.ability).name}`:`An unread manual • ${manual.where} • ${state.searches[manual.id]??0} searched`);
  },'What else teaches');
 }
 private smithPurse(){return {stock:{...this.camp.storage},gold:this.wild.gold??0};}
 /** Runs a change on copies and keeps it only when the save went through, so nothing is paid twice or lost. */
 private atSmithy(change:(state:ReturnType<typeof combatProgress>,owned:string[],purse:ReturnType<MainScene['smithPurse']>)=>number|undefined){
  const state=combatProgress(this.prog),copy=structuredClone(state),owned=[...this.prog.owned],purse=this.smithPurse(),xp=change(copy,owned,purse);
  if(xp===undefined)return false;
  const snapshot=this.captureSave(),progression={...this.prog,owned,combat:copy};
  if(!SaveSystem.save({...snapshot,storage:purse.stock,wild:{...snapshot.wild,gold:purse.gold,progression}})){this.say('Saving unavailable.');return false;}
  this.camp.storage=purse.stock;this.wild.gold=purse.gold;this.wild.progression=progression;
  if(xp)this.xp('Smithing',xp);
  this.learnTechniques();this.save();playBeyondEffect(this,'craft');
  return true;
 }
 private openTempering(){
  if(this.menu||this.deathOverlay||this.wild.region!==4||!this.camp.built.includes('smith'))return;
  const ui=this.responsive.openDialog('Temper and relics',()=>this.closeMenu(),'crafting');this.menu=ui.token;
  const state=combatProgress(this.prog),smithing=level(this.prog.xp.Smithing??0),purse=this.smithPurse(),again=()=>{this.closeMenu();this.openTempering();};
  const price=(offer:SmithOffer)=>`${offer.scrap} scrap, ${offer.gold} gold, ${costText(offer.stock)}`;
  ui.note(`Scrap ${state.scrap} • Gold ${purse.gold} • Smithing ${smithing}. Tempering raises an item one step, up to Epic, and adds one modifier for good. Scrap comes from armed enemies, bosses and second copies.`);
  const worn=new Set(Object.values(this.prog.equipped)),items=gear.filter(item=>this.prog.owned.includes(item.id)).sort((a,b)=>Number(worn.has(b.id))-Number(worn.has(a.id)));
  ui.section('crafting',()=>{
   for(const item of items){
    const id=item.id,rarity=gearRarity(state,id),offer=temperOffer(state,id,smithing,purse),traits=traitsOf(state,id),name=this.combatItemName(id);
    if(offer)ui.row(name+(worn.has(id)?' (worn)':''),`${rarity} → ${offer.rarity} • ${price(offer)}${offer.issue?' • '+offer.issue.replace(/\.$/,''):''}`,'Temper',()=>{
     let words='';
     if(this.atSmithy((copy,_owned,money)=>{const done=temper(copy,id,smithing,money);if(done)words=`${affixOf(done.trait).name}: ${statText(affixOf(done.trait).stat,done.trait.value)} ${statRules[affixOf(done.trait).stat].name.toLowerCase()}`;return done?.offer.xp;})){this.say(name+' tempered. '+words+'.');again();}
    },!offer.issue,equipmentArt(id),rarity);
    const redo=reworkOffer(state,id,smithing,purse);
    if(redo)traits.forEach((trait,index)=>{
     const affix=affixOf(trait);
     ui.row(`${name}: ${affix.name}`,`${statText(affix.stat,trait.value)} ${statRules[affix.stat].name.toLowerCase()} • Swap for a different modifier: ${price(redo)}${redo.issue?' • '+redo.issue.replace(/\.$/,''):''}`,'Rework',()=>{
      if(this.atSmithy((copy,_owned,money)=>rework(copy,id,index,smithing,money)?.offer.xp))again();
     },!redo.issue,equipmentArt(id),rarity);
    });
   }
  },'Tempering');
  ui.section('crafting',()=>{
   for(const recipe of relicRecipes){
    const row=relicState(recipe,state,this.prog.owned,smithing,purse),{name,text}=uniqueEffects[recipe.item],item=warGearById.get(recipe.item)!;
    const proof=row.proof.map(({name:who,done,needed,wins})=>`${wins?'Victories over ':''}${who} ${done}/${needed}`).join(', ');
    ui.row(item.name,`${name}: ${text} • ${proof} • Smithing ${recipe.smithing} • ${recipe.scrap} scrap, ${recipe.gold} gold, ${costText(recipe.stock)}${row.issue&&!row.owned?' • '+row.issue.replace(/\.$/,''):''}`,row.owned?'Owned':'Forge',()=>{
     if(this.atSmithy((copy,owned,money)=>forgeRelic(recipe.item,copy,owned,smithing,money)?300:undefined)){this.say(item.name+' forged.');again();}
    },!row.issue,equipmentArt(recipe.item),item.rarity);
   }
  },'Relics');
 }
 private openCombatLoadout(){
  if(this.menu||this.deathOverlay)return;
  const ui=this.responsive.openDialog('Combat loadout',()=>this.closeMenu(),'character');this.menu=ui.token;
  const state=combatProgress(this.prog);
  this.renderCombatStats(ui);
  const refresh=()=>{this.save();this.closeMenu();this.openCombatLoadout();};
  this.renderRepairs(ui,refresh);
  ui.note(`Arrows and bolts ${state.arrows} carried • Stones ${this.player.inventory.stone} carried. `);
  ui.row('Fletch arrows','2 carried wood • 12 arrows','Fletch',()=>{
   if(this.player.inventory.wood<2||state.arrows>9987||this.inCombat())return;
   this.player.inventory.wood-=2;state.arrows+=12;refresh();
  },this.player.inventory.wood>=2&&state.arrows<=9987&&!this.inCombat());
  if(this.wild.region===4&&this.camp.built.includes('yard'))ui.row('Fletch a batch at the Lumber Yard','10 stored wood • 75 arrows or bolts','Fletch 75',()=>{
   if(this.inCombat()||state.arrows>9924||!spend(this.camp.storage,{wood:10}))return;
   state.arrows+=75;refresh();
  },this.camp.storage.wood>=10&&state.arrows<=9924&&!this.inCombat());
  ui.row('Ability book','Fill the four slots, change loadouts and see what there is to learn','Open abilities',()=>{this.closeMenu();this.openAbilityBook();});
  ui.section('chronicle',()=>{
   for(const family of Object.keys(weaponFamilies) as (keyof typeof weaponFamilies)[])ui.note(`${family[0].toUpperCase()+family.slice(1)} mastery ${masteryLevel(state.mastery[family])} • Signature ${ability(weaponFamilies[family].mastery).name}`);
  },'Weapon mastery');
 }
 /** Repairs use stored materials at home and carried ones elsewhere. Only a smithy restores ironwork completely. */
 private renderRepairs(ui:ReturnType<ResponsiveUIManager['openDialog']>,refresh:()=>void){
  const state=combatProgress(this.prog),home=this.wild.region===4,stock=home?this.camp.storage:this.player.inventory;
  const workshop=home&&this.camp.built.includes('smith');
  for(const id of Object.keys(state.wear)){
   const offer=repairOffer(state,id,workshop,stock.wood),left=Math.ceil(condition(state,id)*100);
   const price=offer&&(costText(offer.cost)||'free');
   const ready=()=>!!offer&&!this.inCombat()&&resources.every(key=>stock[key]>=(offer.cost[key]??0));
   ui.row(this.combatItemName(id),(broken(state,id)?'Broken':left+'% condition')+' • '+(offer?(offer.full?'Repair':'Patch up to 50%')+': '+price+(home?' stored':' carried'):'A smithy can restore the rest'),
    offer?.full===false?'Patch':'Repair',()=>{
    if(!offer||!ready()||!spend(stock,offer.cost))return;
    repairItem(state,id,offer);playBeyondEffect(this,'craft');refresh();
   },ready(),id===AXE?itemArt('axe'):equipmentArt(id));
  }
 }
 private openRepairs(){
  if(this.menu||this.deathOverlay)return;
  const ui=this.responsive.openDialog('Repairs',()=>this.closeMenu(),'crafting');this.menu=ui.token;
  if(!Object.keys(combatProgress(this.prog).wear).length)ui.note('Everything is in good condition.');
  this.renderRepairs(ui,()=>{this.save();this.closeMenu();this.openRepairs();});
 }
 private renderWarCrafting(ui:ReturnType<ResponsiveUIManager['openDialog']>,refresh:()=>void){
  ui.section('crafting',()=>{
   for(const item of warGear.filter(item=>item.source==='craft')){
    const yard=item.family==='crossbow';
    const ready=()=>!this.prog.owned.includes(item.id)&&level(this.prog.xp[item.skill]??0)>=item.level&&(!yard||this.camp.built.includes('yard'))&&
     (!item.iron||this.camp.built.includes('smith'))&&(this.wild.materials?.leather??0)>=item.leather&&
     this.camp.storage.wood>=item.wood&&this.camp.storage.iron>=item.iron;
    ui.row(item.name,`${item.use} • ${item.skill} ${item.level} • ${item.wood} wood, ${item.iron} iron, ${item.leather} leather${item.iron?' • Requires smith':''}${yard?' • Requires Lumber Yard':''}`,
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
 private combatText(x:number,y:number,result:StrikeResult,word=''){
  const text=result.outcome==='miss'?'Miss':result.outcome==='dodge'?'Dodge':`${word?word+' ':result.critical?'Critical ':result.resisted>0?'Resist ':''}−${result.damage}`;
  this.combatEffects.text(x,y,text,word==='Perfect'?'good':result.critical?'critical':result.damage?'damage':'plain',result.critical||word==='Perfect'||word==='Guard broken');
 }
 private incomingCombat(actor:Phaser.GameObjects.Sprite,damage:number,rank:number,profile?:ReturnType<typeof enemyProfile>,type:DamageType=profile?.attack??'physical',stagger=0,applyHindrance=true,from:{x:number;y:number}=actor,missile=false){
  const {outcome,result,counter}=this.director.incoming({damage,attacker:{level:rank,accuracy:profile?.stats?.accuracy},type,stagger,from,heavy:stagger>0,missile});
  this.wild.health=Math.max(0,this.wild.health-result.damage);
  if(applyHindrance&&result.outcome==='hit'&&profile?.hindrance)setCombatStatus(combatProgress(this.prog),profile.hindrance,Date.now(),4200);
  if(outcome==='hit'&&result.damage&&this.wild.health>0){
   if(!this.director.fighter.action)this.player.flinch(actor.active?actor:undefined);
   if(stagger)this.combatEffects.shake(.003);
  }
  if(counter)this.staggerCreature(actor,counter);
  this.combatText(this.player.x,this.player.y,result,outcome==='perfect'?'Perfect':outcome==='broken'?'Guard broken':outcome==='block'?'Block':'');
  return result;
 }
 private resolveCombatStrike(enemy:Phaser.GameObjects.Sprite,blow:Blow){
  if(!enemy.active)return;
  const {kit}=blow,heavy=blow.breaksGuard,effects=this.combatEffects;
  const foe=this.foesByActor.get(enemy),raid=foe?undefined:this.raidEntry(enemy);
  if(!foe&&!raid)return;
  const stats:CombatStats=foe?this.foeStats(foe):{level:this.wild.villageRaid?.tier===1?5:9};
  const open=foe&&heavy&&this.field.open(foe);
  if(open)stats.vulnerability=(stats.vulnerability??0)+enemyRules.openVulnerability;
  const victim:Victim=foe?{creature:foe.creature.id,stats,health:foe.health/foe.maxHealth,effects:foe.effects,now:this.field.clock}:
   {creature:'wilds.creature.goblin-scout',stats,health:raid!.raider.hp/raidHitPoints(this.wild.villageRaid!.tier),effects:this.raiderWounds(raid!),now:this.director.fighter.clock};
  const aimed=aimBlow(blow,victim),result=resolveStrike(aimed.attacker,aimed.defender,{damage:kit.damage,coefficient:aimed.coefficient,stagger:aimed.stagger,type:kit.type});
  let word=open&&result.damage?'Opening':'';
  const guard=foe&&result.damage?this.field.guardAgainst(foe,!!heavy,this.player):undefined;
  if(guard){
   result.damage=Math.max(1,Math.round(result.damage*guard.taken));
   word=guard.stagger?'Guard broken':'Blocked';
   if(!guard.stagger)result.stagger=result.healing=0;
  }
  this.markCombat();
  this.combatText(enemy.x,enemy.y,result,word);
  if(!result.damage){this.save();return;}
  if(feedsBloodroot(blow,victim)&&this.director.feedBloodroot())effects.text(this.player.x,this.player.y,'Bloodroot','mend');
  if(guard?.stagger!==0)for(const name of markWounds(blow,result,victim))effects.text(enemy.x,enemy.y-14,name,'bad');
  const held=word==='Blocked';
  effects.contact(enemy,held?'block':word==='Guard broken'?'broken':result.critical?'critical':heavy?'heavy':'hit');
  effects.hitStop(held?28:heavy||result.critical?75:25,this.player,enemy);
  if(!held&&(heavy||result.critical))effects.shake(heavy?.0035:.002);
  if(held)playBeyondEffect(this,'mine');
  else if(heavy)playBeyondEffect(this,'guardian-slam');
  else if(result.critical)playBeyondEffect(this,'forge-strike');
  if(result.healing)this.wild.health=Math.min(this.foodCaps().health,this.wild.health+result.healing);
  if(result.stagger)this.staggerCreature(enemy,result.stagger);
  if(raid){this.damageRaider(raid,result.damage);return;}
  if(!foe)return;
  // Throwing stones teaches nothing about the weapon in the other hand.
  if(blow.source==='melee'||blow.source==='arrow')foe.body.family=kit.family;
  this.hurtFoe(foe,result.damage,false,held);
 }
 /** Every wound an enemy takes comes through here, and only the one that kills it is rewarded. */
 private hurtFoe(foe:SceneFoe,damage:number,quiet=false,guarded=false){
  const {actor,key,legacy,helper}=foe.body,fell=this.field.hurt(foe,damage);
  if(!helper&&!quiet&&!guarded){
   this.playBeyondHit();
   if(!legacy&&isFrontierCreature(foe.creature))this.showCombatEffect('impact',foe.x,foe.y);
  }
  if(key)(this.wild.enemyHealth??={})[key]=foe.health;
  if(!fell){if(!quiet)this.creaturePose(actor).hit();this.save();return;}
  if(key)delete this.wild.enemyHealth![key];
  this.forgetFoe(foe);this.retireCreature(actor);
  if(!helper&&(!foe.group||this.encounters.fallen(foe))&&!this.benching){
   this.wild.kills++;this.emitReaction('combat-victory');
   if(legacy)this.rewardLegacy(foe,legacy);else this.rewardCreature(foe);
  }
  this.save();
 }
 private showCombatEffect(effect:AdvancedCombatEffect,x:number,y:number,flip=false){
  const sprite=spawnAdvancedCombatEffect(this,effect,x,y,flip);
  if(sprite)this.trackCombatArt(sprite);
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
 private act(){if(this.transitioning||this.deathOverlay)return;if(this.cast&&!this.enemyInRange())return;if(this.resting){this.finishCampRest();return;}if(this.menu||this.player.gatheringBusy&&!this.enemyInRange())return;const action=this.contextAction();if(action==='ENTER BUILDING'){this.enterVillageDoor();return;}if(action==='GATE'){this.toggleVillageGate();return;}if(this.hutRoom){if(action==='LEAVE HUT'||action==='LEAVE BUILDING')this.leaveHut();else if(action==='REST')this.hutRestMenu();else if(action==='WORK STATION'&&this.hutRoom.building)this.manageBuilding(this.hutRoom.building);else if(action==='COOKBOOK')this.openCookbook();else if(action==='STORAGE')this.openInventory(true,2,true);return;}if(action==='TALK TO URGA'){this.talkUrga();return;}if(action==='NOTICE BOARD'){this.openCampaign();return;}if(action==='VILLAGE WELL'){this.agriculture();return;}if(action==='INSPECT'){this.inspectNarrativeDiscovery();return;}if(action==='EXPLORE'){this.exploreFrontier();return;}if(action==='CHALLENGE'){this.challengeFrontier();return;}if(action==='CHALLENGE FENRIR'){this.challengeFenrir();return;}if(action==='CHALLENGE RABBIT KING'){this.challengeRabbit();return;}if(action==='ENTER BOG'){this.transitioning=true;this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const cam=this.cameras.main;cam.once('camerafadeoutcomplete',()=>{this.enterRegion(10);this.player.setPosition(25,260);this.transitionLock=true;this.save();cam.once('camerafadeincomplete',()=>{this.transitioning=false;this.input.keyboard?.resetKeys();});cam.fadeIn(180,0,0,0);});cam.fadeOut(180,0,0,0);return;}if(this.wild.region===RIVERHAVEN){if(action==='TALK')this.talkNpc();else {const v=this.nearVenue();if(v)this.openVenue(v.name);}return;}const building=this.nearProduction();if(building&&action===this.buildingLabel(building.b)){this.manageBuilding(building.b);return;}if(action==='CAMPFIRE'){this.campfireMenu();return;}if(action==='MANAGE FARM'){this.agriculture(this.nearFarm());return;}if(action==='TALK'){this.talkNpc();return;}if(action==='HOLY GRENADE'){this.throwHoly();return;}if(action==='STORAGE'){this.openInventory(true,2);return;}if(action==='DEPOSIT'){const items=resources.filter(r=>this.player.inventory[r]>0).map(r=>`+${this.player.inventory[r]} ${r}`);this.wild.deposited=(this.wild.deposited??0)+this.player.inventory.wood;this.camp.deposit(this.player);this.say(items.length?`Deposited: ${items.join(" • ")}`:"Nothing to deposit.");this.save();return;}if(action==='FISH'||action.startsWith('NET')){this.riverMenu();return;}if(['ATTACK','HUNT','LEARN','OPEN CHEST','WATER','SIP'].includes(action)&&this.wildAction(action))return;const h=action==='ENTER HUT'?this.nearHut():undefined;if(h){this.openHut(h.i,h.h);return;}const t=this.nearTree();if(t?.kind==='wood'&&broken(this.prog.combat,AXE)){this.held=false;this.heldGather=undefined;this.say('The gathering axe is broken. Repair it from the combat loadout.');return;}if(!t||!this.unlocked(t)||this.time.now-this.lastChop<this.gatherDelay(t))return;if(!this.exert(this.gatherStamina(t)))return;this.lastChop=this.time.now;const duration=this.gatherDelay(t);const gatherEpoch=this.gatherEpoch;const strikeDamage=t.kind==='food'?1:damage(this.tool(t),t.hp);const region=this.wild.region;this.player.swing(t.x,t.y,t.kind==='wood'?'axe':t.kind==='food'?(t.crop?'harvest':'gather'):'pickaxe',duration);this.time.delayedCall(duration*.5,()=>{if(gatherEpoch!==this.gatherEpoch||this.inCombat()||this.deathOverlay||this.wild.pendingDeath||this.wild.region!==region||!this.trees.includes(t)||!t.active||this.resourceDistance(t)>=43||this.menu)return;this.player.impact(t.x,t.y,t.kind==='wood'?0xb48a50:t.kind==='food'?0x83b34e:t.kind==='iron'?0xd9d6bb:0xa3a39a,0);const effect=t.kind==='wood'?'chop':t.kind==='stone'||t.kind==='iron'?'mine':undefined;if(!effect||!playBeyondEffect(this,effect))this.player.gatherSound(t.kind);let reward=t.chop(strikeDamage);if(reward&&t.kind==='food'&&!t.crop)reward+=skillBonusUnit(this.prog,'Foraging','yield');if(reward&&t.kind!=='food')reward+=extraUnit(this.mastery(t.kind==='wood'?'Woodcutting':'Mining').gather);if(reward&&this.mealPower('gatherYield')&&extraUnit(this.mealPower('gatherYield')))reward++;this.player.inventory[t.kind]+=reward;if(reward){recordGathered(this.prog,t.kind,reward);const source=this.frontierSources.get(t);if(source){this.gainFrontier(source.id,1);recordSideQuestEvent(this.wild.sideQuests!,sideQuestRegistry,'frontier.'+source.id);if(source.rare&&Math.random()<.035)this.gainFrontier(source.rare,1);}this.deferredReaction=undefined;if(t.kind==='wood')this.emitReaction('first-tree');if(t.kind==='food'){this.emitReaction('gather-food');if(!source){this.harvestIngredient(t.crop?'crop:potato':'berries');this.harvestIngredient('herbs');}else if(source.ingredient&&!(frontierForage[source.ingredient] as readonly string[]).includes(source.id))this.harvestIngredient(source.ingredient);}if(t.kind==='wood'||t.kind==='stone'||t.kind==='iron')queueReaction(this.wild.narrativeEvents!,t.kind==='wood'?'gather-wood':t.kind==='stone'?'gather-stone':'gather-iron',Date.now());if(t.kind==='food'&&!t.crop){this.xp('Foraging',source?24+fieldTrainingXP(this.prog,'Foraging','frontier',source.level):16);this.skillDiscovery({skill:'Foraging',activity:'forage',region,source:source?.id??'food'});}else if(t.crop){this.xp('Farming',12);this.skillDiscovery({skill:'Farming',activity:'harvest',region,source:'potato'});}if(t.kind==='wood'){this.xp('Woodcutting',10+fieldTrainingXP(this.prog,'Woodcutting','timber',this.player.axeLevel));this.skillDiscovery({skill:'Woodcutting',activity:'harvest',region,source:'wood',toolLevel:this.player.axeLevel});if(Math.random()<1/250)this.discover('Ancient Oak Seed');}else if(t.kind!=='food'){this.xp('Mining',t.kind==='iron'?30+fieldTrainingXP(this.prog,'Mining','iron',this.player.pickaxeLevel):15);this.skillDiscovery({skill:'Mining',activity:'harvest',region,source:t.kind,toolLevel:this.player.pickaxeLevel});if(Math.random()<1/500)this.discover('Forgotten Miner Journal');}if(t.kind==='wood')this.wild.trees=(this.wild.trees??0)+1;this.wild.respawns[`${this.wild.region}:${t.x}:${t.y}`]=Date.now()+t.respawn;this.story.data.harvests[t.kind]+=reward;if(source)this.say('Gathered '+source.name,{title:source.name,detail:'+1 field material',icon:'icon-bag.png',itemArt:itemArt(frontierItem(source.id))??itemArt(t.kind)});const text=this.add.text(t.x,t.y-40,`+${reward} ${t.kind}`,{fontSize:'13px',color:'#fff1a5'}).setOrigin(.5).setDepth(850);this.tweens.add({targets:text,y:t.y-70,alpha:0,duration:800,onComplete:()=>text.destroy()});this.save();}});}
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
  const otherPurposes:Partial<Record<Building,string>>={hut:'Houses returning villagers.',hall:'Expands housing and unlocks later buildings.',tower:'A watch post overlooking Blackroot.',barracks:'A gathering place for the village guard. Gruk can train new techniques here.'};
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
  const caps=this.wild.culinary?culinaryCaps(this.wild.culinary):{health:100,stamina:100},extra=bodyBonus(this.prog);
  return {...caps,health:caps.health+extra.health,stamina:caps.stamina+extra.stamina};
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
   case 'dodge':case 'target':case 'clearTarget':this.combatUtility(shortcut);break;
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
  const facts=gearFacts(this.prog,item.id,progress=>this.combatSheet(progress));
  return facts?facts.rarity+' • '+gearSummary(facts):'';
 }
 /** One owned item, with everything it does and what putting it on would change. */
 private gearRow(ui:ReturnType<ResponsiveUIManager['openDialog']>,item:typeof gear[number],change:()=>void){
  const on=this.prog.equipped[item.slot]===item.id,sheet=(progress:typeof this.prog)=>this.combatSheet(progress),facts=gearFacts(this.prog,item.id,sheet)!;
  const card=ui.row(facts.name,on?'Equipped':'Owned',on?'Unequip':'Equip',()=>{
   equip(this.prog,item.id);
   // Health and stamina lent by an item leave with it.
   const caps=this.foodCaps();this.wild.health=Math.min(caps.health,this.wild.health);this.wild.stamina=Math.min(caps.stamina,this.wild.stamina??100);
   change();
  },true,equipmentArt(item.id),facts.rarity);
  card.classList.add('orc-has-gear-card');card.append(gearCard(facts,compareGear(this.prog,item.id,sheet)));
 }
 private renderEquipmentSlots(ui:ReturnType<ResponsiveUIManager['openDialog']>, slots:string[][], refresh:()=>void, inventory=false) {
  const desktop=!isMobileLayout();
  ui.section('equipment',()=>{
   if(desktop||!inventory)ui.characterPortrait();
   ui.slots(slots.map(([id,label])=>{
    const item=gear.find(g=>g.id===this.prog.equipped[id]);
    return {id,label,item:item?this.combatItemName(item.id):'Empty',description:item?this.equipmentDetails(item):'No item equipped',rarity:item?gearRarity(this.prog.combat,item.id):undefined,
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
   items.push({name:this.combatItemName(item.id),category:'Gear',rarity:gearRarity(this.prog.combat,item.id),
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
   ui.row('Ability book','Learn about techniques, fill the four slots and change loadouts','Open abilities',()=>{this.closeMenu();this.openAbilityBook();});
   ui.row('Combat loadout','Statistics, repairs, mastery and ammunition','Open loadout',()=>{this.closeMenu();this.openCombatLoadout();});
  }else if(tab===1){
   ui.note(`Armor ${armor(p)} • Weapon damage ${this.combatSheet().damage}`);
   const slots=[['head','Head'],['chest','Chest'],['hands','Hands'],['legs','Legs'],['feet','Feet'],['waist','Waist'],['weapon','Main hand'],['offhand','Off hand'],['ring','Ring'],['necklace','Necklace'],['trinket','Trinket']];
   this.renderEquipmentSlots(ui,slots,()=>refresh());
   const available=gear.filter(g=>g.slot===this.selectedSlot&&p.owned.includes(g.id));
   if(!available.length)ui.note('No compatible gear owned. Craft equipment in Village > Gear.');
   for(const g of available)this.gearRow(ui,g,()=>{this.save();refresh();});
   ui.note(`Tools: Axe level ${this.player.axeLevel} • Pickaxe ${this.player.pickaxeLevel?'level '+this.player.pickaxeLevel:'not owned'} • Fishing pole ${this.wild.fishingPole?'owned':'not owned'} • Net ${this.wild.fishingNet?'owned':'not owned'} • Bucket ${this.wild.bucket?'owned':'not owned'}`);
  }else{
   this.renderSkills(ui);
  }
 }
 private storageAccess(localStockpile:boolean){
  if(this.hutRoom)return localStockpile&&this.hutRoom.building==='stockpile'&&roomAction(this.player.x,this.player.y,'stockpile')==='STORAGE';
  return this.nearCamp()||(localStockpile&&this.nearProduction()?.b==='stockpile');
 }
 private openInventory(storage=false,tab=0,localStockpile=false){if(this.menu||this.deathOverlay||this.resting||!this.hasChest())return;if(storage&&!this.storageAccess(localStockpile))return;this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const ui=this.responsive.openDialog(storage?'Wooden Chest':!isMobileLayout()&&tab===1?'Inventory':'Gruk',()=>this.closeMenu(),'inventory');this.menu=ui.token;const p=this.prog;const refresh=(next=tab)=>{this.save();this.closeMenu();this.openInventory(storage,next,localStockpile);};ui.tabs(storage?['Character','Inventory','Storage']:['Character','Inventory'],tab,i=>refresh(i));if(tab===0){ui.note(`Armor ${armor(p)} • Weapon damage ${this.combatSheet().damage}`);const slots=[['head','Head'],['chest','Chest'],['hands','Hands'],['legs','Legs'],['feet','Feet'],['waist','Waist'],['weapon','Main hand'],['offhand','Off hand'],['ring','Ring'],['necklace','Necklace'],['trinket','Trinket']];this.renderEquipmentSlots(ui,slots,()=>refresh(),true);const available=gear.filter(g=>g.slot===this.selectedSlot&&p.owned.includes(g.id));if(!available.length)ui.note('No compatible gear owned. Craft equipment in Village → Gear.');for(const g of available)this.gearRow(ui,g,()=>refresh());}else if(tab===1){ui.row('Packed meals','Browse and consume crafted food','Open cookbook',()=>{this.closeMenu();this.openCookbook('meals');});if(!isMobileLayout()){this.renderDesktopInventory(ui,slot=>{this.selectedSlot=slot;refresh(0);});return;}ui.note('Carried resources');for(const [id,count] of Object.entries(this.wild.wildsLoot??{})){if(count>0)ui.itemNote(wildLootName(id)+': '+count,itemArt(id));}const carriedFish=fish.filter(f=>(this.wild.fishBag?.[f.id]??0)>0);ui.note(`Carried fish: ${carriedFish.reduce((n,f)=>n+(this.wild.fishBag?.[f.id]??0),0)}`);for(const f of carriedFish){ui.fishArt(f.frame);ui.note(`${f.name} ×${this.wild.fishBag![f.id]} • ${f.rarity}`);}ui.row('Angler’s Journal','Fish collection and processing','Open',()=>{this.closeMenu();this.fishJournal();});if(this.wild.grenade)ui.note('Holy Hand Grenade of Black Rock • 1 use • approach Rabbit King');if(this.wild.tireless)ui.note('Tireless Swing • unlocked');for(const r of resources)ui.itemNote(`${r}: ${this.player.inventory[r]}`,itemArt(r)??uiArt(`icon-${r}.png`));for(const [id,label,count] of [['water','Water',this.wild.water],['pelt','Rabbit pelts',this.wild.materials?.pelt??0],['leather','Leather',this.wild.materials?.leather??0]] as const)ui.itemNote(label+': '+count,itemArt(id));ui.itemNote(`Axe Lv ${this.player.axeLevel}`,itemArt('axe'));ui.itemNote(`Pickaxe ${this.player.pickaxeLevel||'not owned'} • Bucket ${this.wild.bucket?'owned':'not owned'}`,this.player.pickaxeLevel?itemArt('pickaxe'):undefined);ui.note(`Fishing pole: ${this.wild.fishingPole?'owned':'not owned'} • Net: ${this.wild.fishingNet?'owned':'not owned'}`);for(const g of gear.filter(g=>p.owned.includes(g.id)))ui.row(g.name,p.equipped[g.slot]===g.id?'Equipped':'Owned','View',()=>{this.selectedSlot=g.slot;refresh(0);},true,equipmentArt(g.id),g.name.match(/\[(\w+)\]/)?.[1]);}else if(storage){ui.note('Stored resources are safe in the village and used for construction.');ui.row('Deposit all','Move all carried basic resources into storage','Deposit',()=>{if(!this.storageAccess(localStockpile))return;this.wild.deposited=(this.wild.deposited??0)+this.player.inventory.wood;this.camp.deposit(this.player);refresh();});for(const r of resources){ui.row(r,`Carried ${this.player.inventory[r]} • Stored ${this.camp.storage[r]}`,'Deposit all',()=>{if(!this.storageAccess(localStockpile))return;const n=this.player.inventory[r];if(r==='wood')this.wild.deposited=(this.wild.deposited??0)+n;this.camp.storage[r]+=n;this.player.inventory[r]=0;refresh();},this.player.inventory[r]>0,itemArt(r));ui.row(`Withdraw ${r}`,'Take up to 10','Withdraw',()=>{if(!this.storageAccess(localStockpile))return;const n=Math.min(10,this.camp.storage[r]);this.camp.storage[r]-=n;this.player.inventory[r]+=n;refresh();},this.camp.storage[r]>0,itemArt(r));}}}
 private progressionMenu(ui:ReturnType<ResponsiveUIManager['openDialog']>,refresh:()=>void){const p=this.prog,m=this.wild.materials??={};if(this.page===5){this.renderSkills(ui,true);ui.row('Blackroot Cookbook','Cooking milestones and their recipes','Open cookbook',()=>{this.closeMenu();this.openCookbook();});}if(this.page===6){if(Object.keys(combatProgress(p).wear).length)ui.section('crafting',()=>this.renderRepairs(ui,refresh),'Repairs');this.renderSpecialists(ui,refresh);this.frontierCrafting(ui,refresh);this.renderWarCrafting(ui,refresh);ui.note(`Armor ${armor(p)} • Weapon damage ${weapon(p).damage} • Leather ${m.leather??0}`);for(const g of gear.filter(g=>!('dropOnly' in g))){const owned=p.owned.includes(g.id),on=p.equipped[g.slot]===g.id;const cost={wood:g.wood,iron:g.iron};const allowed=g.iron===0||this.camp.built.includes('smith');ui.row(g.name,owned?(on?'Equipped':'Owned'):`${g.leather} leather • ${g.wood} wood • ${g.iron} iron${allowed?'':' • Requires smith'}`,owned?'View gear':'Craft',()=>{if(owned){this.closeMenu();this.openInventory(false);return;}else if(allowed&&(m.leather??0)>=g.leather&&spend(this.camp.storage,cost)){m.leather=(m.leather??0)-g.leather;if(g.skill==='Leatherworking'&&g.leather>1&&extraUnit(this.mastery(g.skill).craft))m.leather++;if(g.skill==='Smithing'&&g.iron>1&&extraUnit(this.mastery(g.skill).craft))this.camp.storage.iron++;else if(g.skill==='Smithing'&&g.iron===0&&g.wood>1&&extraUnit(this.mastery(g.skill).craft))this.camp.storage.wood++;p.owned.push(g.id);playBeyondEffect(this,'craft');this.xp(g.skill,100);this.emitReaction('milestone.skill-crafted');}refresh();},owned?this.hasChest():allowed&&(m.leather??0)>=g.leather&&this.camp.storage.wood>=g.wood&&this.camp.storage.iron>=g.iron,equipmentArt(g.id));}}if(this.page===7){this.renderMasteryChronicle(ui);this.renderFrontierContracts(ui,refresh);const known=cookingRecipes.filter(recipe=>learnedRecipe(recipe,this.kitchen,this.cookingFacts())).length;ui.row('Blackroot Cookbook',known+'/'+cookingRecipes.length+' recipes discovered','Browse recipes',()=>{this.closeMenu();this.openCookbook();});const oldLore=this.wild.narrativeLore??[];const lore=unlockedLore(oldLore,{quests:this.wild.sideQuests??{},hall:this.story.data.hall,fire:this.story.data.fire,urga:this.story.data.urga,scout:!!this.wild.scout,relic:!!this.wild.relic,population:this.villagePopulation(),skills:this.prog.xp,dialogues:this.wild.narrative?.completed??{},discoveries:this.wild.narrativeDiscoveries??[],buildings:this.camp.built,regions:this.wild.discovered,boss:!!this.wild.bossKills,goblinKing:!!this.wild.goblinKingDefeated,well:!!this.wild.well,farm:(this.wild.farmPlots?.length??0)>0,irrigation:!!this.wild.irrigation,granary:!!this.wild.granary,campaign:(this.wild.quest??0)>=10&&new Set(this.wild.campaignDone??[]).size>=11});if(lore.length!==oldLore.length){this.wild.narrativeLore=lore;if(!this.save())this.wild.narrativeLore=oldLore;}ui.section('chronicle',()=>{for(const entry of campaignNarratives){const text=campaignCompletion(entry,this.campaignNarrativeContext());if(text)ui.note(entry.title+': '+text);}},isMobileLayout()?undefined:'Campaign records');ui.section('chronicle',()=>{for(const [id,q] of Object.entries(this.wild.sideQuests??{}))ui.note((id==='quests.004'?'Bread Across the River':id==='quests.006'?'Iron and Introductions':id==='quests.009'?"The Maker's Mark":id==='quests.047'?'A Proper Orcish Feast':id==='quests.010'?'Forged in Friendship':id)+' ? '+q.status);},isMobileLayout()?undefined:'Side quests');this.renderWarBestiary(ui,refresh);ui.section('chronicle',()=>{ui.note('Narrative history: '+(this.wild.narrative?.history.join(', ')||'None yet'));ui.note('Decisions: '+(this.wild.narrativeDecisions?.join(', ')||'None yet'));},isMobileLayout()?undefined:'Conversations and decisions');ui.section('chronicle',()=>{ui.note('Discoveries: '+(this.prog.discoveries.join(', ')||'None yet'));for(const find of frontierFinds)if(this.prog.discoveries.includes(find.name))ui.itemNote(find.name+' • '+find.description,find.reward?itemArt(frontierItem(find.reward)):undefined);for(const survivor of frontierSurvivors)if(this.prog.discoveries.includes(survivor.name))ui.note(survivor.name+' • '+(this.prog.recruits.some(recruit=>recruit.id===survivor.id)?'Recruited':'Needs '+survivor.need+' '+wildLootName(frontierItem(survivor.request))));for(const item of narrativeDiscoveries)if(this.wild.narrativeDiscoveries?.includes(item.id))ui.note(item.title+' ? '+item.text);},isMobileLayout()?undefined:'Discoveries');ui.section('chronicle',()=>{for(const entry of chronicleLore)if(this.wild.narrativeLore?.includes(entry.id))ui.note(entry.title+' ? '+entry.text);},isMobileLayout()?undefined:'Lore');ui.row("Faces of the Realm","Discover 100 characters","Open",()=>{this.closeMenu();this.npcJournal();});if(this.wild.bossKills)this.discover('Rabbit King Trophy');if(this.wild.goblinKingDefeated)this.discover('Goblin King Trophy');if(this.wild.relic)this.discover('Blackroot Clan Relic');ui.note(`Era ${p.era}: ${['Age of Ashes','Age of Settlement','Age of Iron'][p.era-1]}`);const ready=p.era===1?!!this.wild.bossKills&&this.story.data.huts>0:p.era===2?!!this.wild.goblinKingDefeated&&this.story.data.hall>=2:false;ui.row('Advance civilization',p.era===1?'Rabbit King defeated + hut':p.era===2?'Goblin King defeated + Great Hall 2':'Future eras in development','Advance',()=>{if(ready)p.era++;refresh();},ready);for(const id of ['Ancient Oak Seed','Forgotten Miner Journal','Golden Rabbit Pelt','Rabbit King Trophy','Goblin King Trophy','Blackroot Clan Relic'])ui.note(p.discoveries.includes(id)?id:'Undiscovered • '+id);ui.note('Kingdom goals: fortress, united clans, monuments, trade routes and multiple settlements (future content).');}}
 private narrativeMilestones?:Record<string,boolean>;
 private observeNarrativeMilestones(){
  const w=this.wild,p=this.prog,pop=this.villagePopulation();const facts:Record<string,boolean>={'low-health':w.health<25,'low-hunger':w.hunger<25,'low-thirst':w.thirst<25,'low-stamina':(w.stamina??100)<25,fire:this.story.data.fire,hall:this.story.data.hall>0,chest:this.hasChest(),pickaxe:this.player.pickaxeLevel>0,farm:this.camp.built.includes('farm'),mill:this.camp.built.includes('mill'),quarry:this.camp.built.includes('quarry'),well:!!w.well,granary:!!w.granary,irrigation:!!w.irrigation,pole:!!w.fishingPole,net:!!w.fishingNet,rabbit:(w.rabbits??0)>0,'rabbit-king':(w.bossKills??0)>0,'rabbit-defeat':(w.rabbitDeaths??0)>0,goblin:(w.goblins??0)>0,'goblin-king':!!w.goblinKingDefeated,death:(w.deaths??0)>0,weapon:!!p.equipped.weapon,armor:armor(p)>0,'full-leather':['head','chest','hands','legs','feet','waist'].every(k=>!!p.equipped[k]),'all-regions':new Set(w.discovered.filter(r=>r<9)).size>=9,'population-5':pop>=5,'population-10':pop>=10,'population-15':pop>=15,'population-25':pop>=25,'population-50':pop>=50,'population-75':pop>=75,'population-100':pop>=100,'hall-2':this.story.data.hall>=2,'hall-3':this.story.data.hall>=3,'hall-4':this.story.data.hall>=4,'hall-5':this.story.data.hall>=5,fortress:this.camp.built.includes('fortress'),'campaign-complete':(w.quest??0)>=10&&new Set(w.campaignDone??[]).size>=11};
  if(this.narrativeMilestones)for(const [key,value] of Object.entries(facts))if(value&&!this.narrativeMilestones[key])this.emitReaction(('milestone.'+key) as `milestone.${string}`);
  this.narrativeMilestones=facts;
 }
 private previousNight?:boolean;
 private narrativeInitialRegion:number|undefined;
 private enterRegion(r:number){this.director.clear();this.clearRaidActors();for(const foe of [...this.field.foes])this.dismissFoe(foe);this.foesByActor.clear();this.field.clear();this.encounters.clear();this.combatEffects.clear();this.roamer=undefined;this.shownTarget=this.chosenTarget=undefined;this.reinforced=false;this.targetCleared=false;this.cancelFishing();this.npcSprite?.destroy();this.npcSprite=undefined;this.npcRegion=-1;this.npcId=0;this.villageNpcs=[];this.wildObjects.forEach(o=>o.destroy());this.wildObjects=[];this.goblinStatus=undefined;if(this.wild.region!==4)this.trees.forEach(t=>t.dispose());this.frontierSources.clear();this.survivorActors.clear();this.frontierStride=0;this.wild.region=r;this.responsive.setWorldBounds(r===4?VILLAGE.width:360,r===4?VILLAGE.height:445);if(r!==this.narrativeInitialRegion){this.emitReaction('region-entered');recordSideQuestEvent(this.wild.sideQuests!,sideQuestRegistry,'region.'+r);} this.narrativeInitialRegion=undefined;if(r===4&&this.wild.scout)this.wild.returnedScout=true;if(!this.wild.discovered.includes(r))this.wild.discovered.push(r);this.placeNarrativeDiscoveries();this.titleText.setText(regions[r].toUpperCase());this.defences.forEach(o=>o.setVisible(r===4));this.villageRoofs.forEach(o=>o.image.setVisible(r===4));this.villageTerrain.setVisible(r===4);this.gateArt?.setVisible(r===4);this.villageDetails?.setVisible(r===4);this.homeTrees.forEach(t=>t.setShown(r===4));this.extraHuts.forEach(t=>t.setVisible(r===4));this.camp.hutSprite.setVisible(r===4);this.camp.stockSprite.setVisible(r===4);this.fire.setVisible(r===4);this.structures.forEach(t=>t.setVisible(r===4));if(r===4){this.trees=this.homeTrees;return;}if(r===RIVERHAVEN){this.trees=[];this.wildObjects.push(...riverhavenArt(this));for(const v of venues){const hit=this.add.zone(v.x,v.y-12,38,38).setDepth(650).setInteractive();hit.on("pointerdown",(_p:unknown,_x:unknown,_y:unknown,e:Phaser.Types.Input.EventData)=>{e.stopPropagation();this.openVenue(v.name);});this.wildObjects.push(hit);}for(const v of [...residents,...this.riverVisitors()]){const n=npcs.find(n=>n.id===v.id)!;const sprite=this.addPerson(n,v.x,v.y,townStroll),reach=36/sprite.scale;sprite.setInteractive(new Phaser.Geom.Rectangle(sprite.displayOriginX-reach/2,sprite.displayOriginY-reach*.9,reach,reach),Phaser.Geom.Rectangle.Contains).on("pointerdown",(_p:unknown,_x:unknown,_y:unknown,e:Phaser.Types.Input.EventData)=>{e.stopPropagation();this.talkNpc(v.id);});this.villageNpcs.push({id:v.id,sprite});this.wildObjects.push(sprite);}for(const [role,x,y] of townWorkers)this.wildObjects.push(this.regionPeople.add(workerRoleMotion[role],x*7+y,{x,y},townStroll));return;}this.wildObjects.push(...(frontierRegion(r)?paintFrontier(this,r):[paintTerrain(this,r),...zoneDecorations(this,r)]));if(r===5)this.wildObjects.push(this.add.text(320,400,'Bog trail',{fontSize:'9px',color:'#e6d9ab',backgroundColor:'#283b2e'}).setOrigin(.5).setDepth(400));if(r===10){const bridge=this.add.rectangle(180,260,55,30,0x8c7147).setDepth(4);this.wildObjects.push(bridge);for(let i=0;i<3;i++){const ripple=this.add.rectangle(180,155+i*120,30,2,0xa2d2cb,.55).setDepth(5);this.wildObjects.push(ripple);this.tweens.add({targets:ripple,alpha:.1,duration:900+i*210,yoyo:true,repeat:-1});}}if(r===1){const falls=this.add.rectangle(101,130,18,22,0x7bb4ba,.6).setDepth(3);this.wildObjects.push(falls);this.tweens.add({targets:falls,alpha:.25,duration:600,yoyo:true,repeat:-1});}this.trees=wildNodes(r).map(n=>{const t=new Tree(this,n.x,n.y,n.kind,false,r===1);t.restoreUntil(this.wild.respawns[`${r}:${n.x}:${n.y}`]??0);return t;});if(frontierRegion(r))this.populateFrontier(r);if(r===1){for(const [x,y,key] of [[68,232,'hut'],[180,243,'ruins'],[101,126,'well']] as [number,number,string][])this.wildObjects.push(this.add.image(x,y,key).setOrigin(.5,1).setScale(.35).setDepth(y));const flame=this.add.image(68,397,'fire').setOrigin(.5,1).setScale(.3).setDepth(397);this.wildObjects.push(flame);for(let i=0;i<2;i++){const smoke=this.add.circle(68+i*3,383-i*8,3,0xd6d7c9,.28).setDepth(398);this.wildObjects.push(smoke);this.tweens.add({targets:smoke,y:smoke.y-15,alpha:.02,duration:1600+i*300,repeat:-1});}this.tweens.add({targets:flame,scaleX:.34,alpha:.8,duration:420,yoyo:true,repeat:-1});for(let i=0;i<3;i++){const mote=this.add.circle(80+i*82,220+i*67,1.5,0xe7dc82,.6).setDepth(550);this.wildObjects.push(mote);this.tweens.add({targets:mote,y:mote.y-12,alpha:.1,duration:1100+i*270,yoyo:true,repeat:-1});}}if(r===2){this.goblinStatus=this.add.text(180,115,this.goblinObjective(),{fontSize:"11px",color:"#ffe5a0",backgroundColor:"#283322",align:"center",wordWrap:{width:320}}).setOrigin(.5).setDepth(801);this.wildObjects.push(this.goblinStatus);}this.spawnEnemy();this.startEncounters(r);if(frontierBlocked(r,this.player.x,this.player.y))this.relocateFrontier(r);if(r===1&&!this.wild.scout)this.wildObjects.push(this.add.sprite(180,300,'chest').setDepth(300).setInteractive().on('pointerdown',()=>this.openChest()));if(r===2&&!this.wild.relic)this.wildObjects.push(this.add.sprite(180,400,'chest').setDepth(400).setInteractive().on('pointerdown',()=>this.openChest()));if(!frontierRegion(r))this.wildObjects.push(this.add.text(180,94,'Walk to edges to travel',{fontSize:'10px',color:'#fff0c9'}).setOrigin(.5).setDepth(800));}
 private die(cause:string){if(this.wild.villageRaid?.phase==='active'&&this.wild.region===4){resolveRaid(this.wild.villageRaid,'defeat');this.settleVillageRaid();}if(cause==='rabbit boss')this.wild.rabbitDeaths=(this.wild.rabbitDeaths??0)+1;if(this.resting)this.finishCampRest();const lines:Record<string,string>={goblin:'A goblin has defeated you. Somewhere, a very small creature is telling a very large story.', 'Goblin King':'Congratulations on your audience with royalty. It was brief, and mostly involved the floor.',bandit:'The bandit wanted your valuables. Apparently your dignity was included.', 'rabbit boss':'You lost a fight with a rabbit. The forest will be discussing this for generations.',thirst:'Surrounded by nature, defeated by a missing beverage. Outstanding.',starvation:'Gruk forgot lunch. Lunch did not forget Gruk.'};const lost=cause==='rabbit boss'?['Nothing but your dignity']:resources.map(r=>{const before=this.player.inventory[r];this.player.inventory[r]=Math.floor(before*.8);return `${before-this.player.inventory[r]} ${r}`;});this.enterRegion(4);this.player.setPosition(360,450);this.wild.combatUntil=0;this.wild.drinkReadyAt=0;combatProgress(this.prog).statuses={};combatProgress(this.prog).breath=0;if(this.wild.culinary)delete this.wild.culinary.active;this.wild.health=this.foodCaps().health;this.wild.hunger=this.wild.thirst=100;this.wild.deaths=(this.wild.deaths??0)+1;this.save();this.wild.stamina=this.foodCaps().stamina;this.wild.pendingDeath={cause,body:lines[cause]??'An impressive failure of basic survival.',lost:lost.join(' • ')};this.save();this.showDeath();}
 private exert(cost:number){if((this.wild.tirelessUntil??0)>Date.now())cost*=.8;if((this.wild.stamina??100)<cost){this.say('Exhausted. Eat, drink or rest.');return false;}this.wild.stamina=(this.wild.stamina??100)-cost;this.wild.hunger=Math.max(0,this.wild.hunger-cost*.08);this.wild.thirst=Math.max(0,this.wild.thirst-cost*.12);return true;}
 private showDeath(){const death=this.wild.pendingDeath;if(!death||this.deathOverlay)return;this.closeMenu();this.director.fall();const overlay=document.createElement('section');this.deathOverlay=overlay;Object.assign(overlay.style,{position:'fixed',inset:'0',zIndex:'2147483647',background:'#171510ee',display:'grid',placeItems:'center',padding:'20px',color:'#f5dfb6'});overlay.className='orc-desktop-death';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-label','Death and respawn');overlay.setAttribute('aria-modal','true');const box=document.createElement('div');Object.assign(box.style,{maxWidth:'480px',maxHeight:'90vh',overflow:'auto',textAlign:'center'});box.className='orc-desktop-death-card';const heading=document.createElement('h2');heading.textContent='Well, that was embarrassing.';const fallen=document.createElement('canvas');fallen.className='orc-fallen';fallen.setAttribute('aria-hidden','true');Object.assign(fallen.style,{display:'block',margin:'0 auto',height:'min(144px,24vh)',imageRendering:'pixelated'});this.player.fall();this.player.art.copyTo(fallen);const body=document.createElement('p');body.textContent=`Slain by: ${death.cause}. ${death.body} Lost: ${death.lost}.`;const timer=document.createElement('p');const respawn=document.createElement('button'),giveup=document.createElement('button');respawn.textContent='Respawn';giveup.textContent='Give up forever';respawn.disabled=giveup.disabled=true;box.append(heading,fallen,body,timer,respawn,giveup);overlay.append(box);document.body.append(overlay);let remaining=10;timer.textContent='Choose your fate in 10 seconds.';this.deathTimer=window.setInterval(()=>{remaining--;timer.textContent=remaining>0?`Choose your fate in ${remaining} seconds.`:'Choose your fate.';if(remaining<=0){window.clearInterval(this.deathTimer);respawn.disabled=giveup.disabled=false;if(!isMobileLayout())respawn.focus({preventScroll:true});}},1000);respawn.onclick=()=>{delete this.wild.pendingDeath;overlay.remove();this.deathOverlay=undefined;this.director.rise();this.player.recover();this.input.keyboard?.resetKeys();this.save();};giveup.onclick=()=>{const erase=()=>{if(!SaveSystem.reset()){timer.textContent='Could not erase save. Try again.';return;}this.resetting=true;location.reload();};const message='This permanently erases this Blackroot save.';if(!isMobileLayout())desktopConfirm(overlay,'Give up forever?',message,'Erase save',erase);else if(window.confirm('Permanently erase this Blackroot save? This cannot be undone.'))erase();};}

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
  this.villageLife.update(now,night,{visible,fire:this.story.data.fire,urga:this.story.data.urga,hall:this.story.data.hall,well:!!this.wild.well,built:this.camp.built},delta,this.player,this.personPathClear);
  this.people?.update(this.time.now,delta,this.player,this.personPathClear);
  if(!this.residentActors){
   this.residentActors=new ResidentActors(this);
   this.events.once('shutdown',()=>{this.residentActors?.destroy();this.residentActors=undefined;this.residentSchedule=new ResidentSchedule();});
  }
  if(this.prog.recruits.length){
   const sites=new Map<number,Workplace>(),halted=new Map<Workplace,'Storage limit reached'|'Requires Urga'>();
   const production=this.workplaceProduction();
   for(const [site,result] of production.sites){
    for(const resident of result.crew)sites.set(resident.id,site);
    if(result.status==='Storage limit reached'||result.status==='Requires Urga')halted.set(site,result.status);
   }
   const buildings=this.villageBuildings();
   const blocked=(x:number,y:number)=>this.villageCollision(x,y,buildings);
   this.residentSchedule.update(this.prog.recruits,sites,this.wild.clock??420,this.story.data.huts,
    production.canFund,this.time.now,delta,blocked,halted,this.wild.villageRaid?.phase==='active');
  }
  this.residentActors.update(visible,this.prog.recruits,this.residentSchedule,this.time.now,delta,this.player,this.personPathClear);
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
 private challengeFenrir(){if(this.wild.region!==1||this.menu||this.cast||this.inCombat()||this.roamer||Date.now()<(this.wild.respawns['wilds:fenrir']??0)){this.say('The hunting grounds are not ready.');return;}const c:WildCreature={id:'wilds.creature.fenrir-the-white-fang',name:'Fenrir the White Fang',region:1,tier:4,hp:450,damage:24,defense:8,speed:100,attackMs:1100,detect:160,respawnMs:1800000,lootId:'wilds.item.white-fang',lootName:'White Fang',rare:true};encounterRecord(combatProgress(this.prog),c.id,'normal');const art=beyondCreatureArt(this,'forest-wolf');const actor=addLivingCreature(this,c.id,284,135)??this.add.sprite(284,135,art?.texture??'wolf',art?0:undefined).setOrigin(...(art?.origin??[.5,1] as const)).setDepth(135).setTint(0xe4e9e6).setScale(1.4);this.roamer=this.enlist(actor,c,{boss:true,key:this.wildHealthKey(c)});if(!this.roamer)return;this.say('Fenrir enters the hunting grounds.');}
 private spawnWildCreature(){const region=this.wild.region,pool=this.regionalCreatures(region);if(this.roamer||!pool.length||Date.now()<(this.wild.respawns['wilds:'+region]??0))return;const saved=this.wild.wildsActive?.[region];let creature=pool.find(x=>x.id===saved);if(!creature){const common=pool.filter(x=>!x.rare),rare=pool.filter(x=>x.rare),choices=rare.length&&Math.random()<.1?rare:(common.length?common:pool);creature=choices[Math.floor(Math.random()*choices.length)];(this.wild.wildsActive??={})[region]=creature.id;}const state=combatProgress(this.prog),previous=state.variants[region];
 if(!previous||previous.id!==creature.id){state.variants[region]={id:creature.id,variant:saved===creature.id?'normal':rollVariant(creature.id)};this.save();}
 const {variant}=state.variants[region],baseName=creature.name;creature=variantCreature(creature,variant);
 if(isFrontierCreature(creature)){this.spawnFrontierCreature(creature,variant);return;}
 encounterRecord(state,creature.id,variant);
 const locations:Record<string,[number,number]>={'Wild Boar':[65,354],'Giant Forest Spider':[292,326],'Forest Wolf':[290,226],'Giant Rat':[68,232],'Venomfang Snake':[270,421],'Corrupted Treant':[180,140]};
 const [x,y]=region===1?locations[baseName]??[180,250]:[180,300];
 this.roamer=this.enlist(this.drawCreature(creature,x,y,variant),creature,{variant,key:this.wildHealthKey(creature)});
 }
 private wildHealthKey(c:WildCreature){return isFrontierCreature(c)?'frontier:'+c.region+':'+c.id:c.id;}
 /** Experience, loot and standing for one of the listed creatures. Called once per kill. */
 private rewardCreature(foe:SceneFoe){const c=foe.creature;this.xp('Combat',20*c.tier+fieldTrainingXP(this.prog,'Combat','wilderness',c.tier));this.xp('Hunting',10*c.tier+fieldTrainingXP(this.prog,'Hunting','wilderness',c.tier));this.skillDiscovery({skill:'Hunting',activity:'hunt',region:this.wild.region,source:c.id});if(isFrontierCreature(c)){if(c.boss){this.discover(c.name+' defeated');recordSideQuestEvent(this.wild.sideQuests!,sideQuestRegistry,'frontier.defeat.'+c.id.split('.').pop());}if(c.behavior==='flee'||c.id.endsWith('wild-boar'))this.player.inventory.food+=1+skillBonusUnit(this.prog,'Hunting','yield');if(Math.random()<frontierPerk(this.prog.equipped,'Hunting'))this.gainFrontier(c.lootId.replace('wilds.item.',''),1);}const result=rollFrontierLoot(c);this.noteCombatKill(foe,c.id,c.tier,!!(isFrontierCreature(c)&&c.boss),result.drops.map(drop=>drop.id));const bag=this.wild.wildsLoot??={};for(const drop of result.drops){if(drop.equipment){if(!this.prog.owned.includes(drop.id))this.prog.owned.push(drop.id);else{this.wild.gold=(this.wild.gold??0)+5;combatProgress(this.prog).scrap+=duplicateScrap(drop.id);}}else bag[drop.id]=(bag[drop.id]??0)+drop.quantity;}this.wild.gold=(this.wild.gold??0)+result.gold;const kills=this.wild.wildsKills??={};kills[c.id]=(kills[c.id]??0)+1;this.recordGoblinDefeat(c.id);if(foe.group&&this.wild.region===2&&c.id.includes('.goblin-'))this.countClearingGoblin();const boss=isFrontierCreature(c)&&c.boss;if(!foe.group){this.wild.respawns[boss?c.id:c.id==='wilds.creature.fenrir-the-white-fang'?'wilds:fenrir':'wilds:'+c.region]=Date.now()+c.respawnMs;if(!boss)delete this.wild.wildsActive?.[c.region];}const rarities=['Common','Uncommon','Rare','Epic','Legendary','Mythical'];const prized=result.drops.reduce((best,drop)=>rarities.indexOf(drop.rarity)>rarities.indexOf(best.rarity)?drop:best);this.combatEffects.reward(foe,prized.rarity);if(result.gold)playBeyondEffect(this,'coin');else if(rarities.indexOf(prized.rarity)>=2)playBeyondEffect(this,'discovery');this.say(c.name+' defeated: '+result.drops.map(d=>d.name+' ['+d.rarity+']').join(', '),{title:'Loot acquired',detail:result.drops.map(d=>`${d.quantity} × ${d.name} · ${d.rarity}`).join('\n'),rarity:prized.rarity,icon:'icon-bag.png',itemArt:equipmentArt(prized.id)});}
 private enemyInRange(ignoreClear=false){
  const target=this.selectedCombatTarget(),kit=this.combatSheet();
  return (ignoreClear||!this.targetCleared)&&!!target?.active&&
   Phaser.Math.Distance.Between(this.player.x,this.player.y,target.x,target.y)<=kit.range&&this.creatureContact(target,!!kit.style.ranged);
 }
 private smarthur(){this.panel('King Smarthur','Five defeats by a rabbit? Here. Take the Holy Hand Grenade of Black Rock before you embarrass the entire clan.',[['Accept sacred grenade',()=>{if(!this.wild.grenadeUsed){this.wild.grenade=true;this.discover('The Sacred Explosive');this.save();}}]]);}
 private throwHoly(){if(!this.wild.grenade||!this.wild.boss||this.wild.region!==3||!this.enemyInRange()||!this.roamer)return;const foe=this.roamer,e=foe.body.actor;this.wild.grenade=false;this.wild.grenadeUsed=true;this.wild.boss=false;this.wild.bossKills=(this.wild.bossKills??0)+1;foe.body.family=undefined;this.noteCombatKill(foe,'wilds.creature.rabbit-king',4,true,[]);this.field.remove(foe);this.forgetFoe(foe);delete this.wild.enemyHealth?.boss;this.wild.respawns['enemy:3']=Date.now()+120000;this.wildObjects=this.wildObjects.filter(o=>o!==e);const orb=this.add.circle(this.player.x,this.player.y-20,6,0xffd36a).setDepth(850);this.tweens.add({targets:orb,x:e.x,y:e.y-15,duration:350,onComplete:()=>{orb.destroy();this.player.impact(e.x,e.y,0xffd36a,0);e.destroy();this.cameras.main.shake(250,.008);}});this.discover('Rabbit King Trophy');this.discover('Overkill');this.xp('Combat',25);this.say('The beast has fallen. Ordinary rabbits will return.');this.save();}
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
 private manageBuilding(b:Building){if(this.menu||this.inCombat()||this.deathOverlay||this.wild.region!==4)return;if(b==='mill'||b==='yard'){if(this.hutRoom)this.lumber(b);else this.panel(this.buildingLabel(b),'Enter the workshop or manage its production.',[['Enter building',()=>this.interior(1,b)],['Manage production',()=>this.lumber(b)]]);return;}if(b==='stockpile'){this.openInventory(true,2,true);return;}const go=(page:number)=>{this.page=page;this.openMenu();};const site=isWorkplace(b)?this.workplaceProduction().sites.get(b):undefined;const actions:[string,()=>void][]=[];if(!this.hutRoom)actions.push(['Enter building',()=>this.interior(1,b)]);if(site)actions.push(['Manage workers',()=>{this.inspectedWorkplace=isWorkplace(b)?b:undefined;go(2);}]);if(b==='barracks')actions.push(['Combat training',()=>this.openTraining()],['Ability book',()=>this.openAbilityBook()]);if(b==='smith')actions.push(['Repair equipment',()=>this.openRepairs()],['Temper and relics',()=>this.openTempering()],['Craft equipment',()=>go(6)],['Craft supplies',()=>go(4)],['Upgrade tools',()=>go(0)]);if(b==='farm')actions.push(['Agriculture',()=>this.agriculture()]);if(b==='hall')actions.push(['Village and hall upgrades',()=>go(3)],['Campaign',()=>this.openCampaign()]);if(!actions.length)actions.push(['Village buildings',()=>go(1)]);this.panel(this.buildingLabel(b),site?`${site.crew.length} assigned • ${site.status} • ${Math.floor(site.rate)}/hour`:'Village structure • '+(b==='hall'?'Level '+this.story.data.hall:'Built'),actions);}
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
  const resident={...localResident(this.prog.recruits,workplaces[site].job??'wood','local',this.wild.day),workplace:site};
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
   ui.row(workplaces[site].name,`${crew.length}/${workplaceCapacity(site,village)} assigned • ${status} • ${workplaces[site].job?`${Math.floor(rate)} ${workplaces[site].job}/hour • ${eligible.length} food/hour`:workplaces[site].tool+' duty, no production'}`,'View workers',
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
   if(resident.workplace){
    const role=workplaces[resident.workplace];
    ui.note(role.job?role.tool+' provided at work • 1 stored food per production hour':
     resident.workplace==='tower'?'Lookouts add 30 seconds of warning when assigned before a raid is scheduled.':
     'Guards holding the rally reduce incoming raid damage near the rally. They do not attack or earn rewards.');
   }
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
 private agriculture(plot?:number){if(this.wild.region!==4||this.menu)return;const w=this.wild,ui=this.responsive.openDialog('Agriculture',()=>this.closeMenu());this.menu=ui.token;const refresh=()=>{this.save();this.closeMenu();this.agriculture(plot);};const plots=w.farmPlots??=[];const now=Date.now();if(w.well){const elapsed=Math.max(0,Math.floor((now-(w.wellAt??now))/300000));w.wellWater=Math.min(50,(w.wellWater??0)+elapsed*10);w.wellAt=(w.wellAt??now)+elapsed*300000;}ui.note(`Carried water ${w.water} • Stored food ${this.camp.storage.food}`);ui.row('Small farm plot','100 wood + 25 stone • four spaces','Build',()=>{const {sites}=this.farmSites();const site=(plots.length<40?farmPlot(Math.floor(plots.length/4)):undefined);if(!site){ui.note('No clear space for a four-tile farm. No resources spent.');return;}if(plots.length<40&&spend(this.camp.storage,agricultureCosts.plot)){sites[Math.floor(plots.length/4)]=site;plots.push(0,0,0,0);this.xp('Construction',100);}refresh();},plots.length<40);ui.row('Village well',w.well?`${w.wellWater??0}/50 water`:'150 wood + 100 stone',w.well?'Collect':'Build',()=>{if(w.well){const amount=Math.min(w.wellWater??0,Math.max(0,this.capacity()-w.water));w.water+=amount;w.wellWater=(w.wellWater??0)-amount;if(amount)this.player.mime(villageFeatures.well.x,villageFeatures.well.y,'bucket');}else if(spend(this.camp.storage,agricultureCosts.well)){w.well=true;w.wellAt=Date.now();this.xp('Construction',100);}refresh();});ui.row('Irrigation','250 wood + 150 stone + 25 iron • water from well',w.irrigation?'Built':'Build',()=>{if(!w.irrigation&&w.well&&spend(this.camp.storage,agricultureCosts.irrigation))w.irrigation=true;refresh();},!!w.well&&!w.irrigation);ui.row('Granary','300 wood + 100 stone • harvest directly into storage',w.granary?'Built':'Build',()=>{if(!w.granary&&spend(this.camp.storage,agricultureCosts.granary))w.granary=true;refresh();},!w.granary);const kinds=w.farmKinds??=[];const lv=level(this.prog.xp.Farming??0);ui.note(`Farming level ${lv} • Choose a crop for each empty space.`);plots.forEach((at,i)=>{if(plot!==undefined&&Math.floor(i/4)!==plot)return;const c=cropFor(kinds[i]);if(at){ui.row(`${c.name} ${i+1}`,at<=now?`Ready • ${c.food} food`:`Growing • ${Math.ceil((at-now)/1000)}s`,'Harvest',()=>{if(plots[i]&&plots[i]<=Date.now()){plots[i]=0;const site=w.farmSites?.[Math.floor(i/4)];if(site)this.player.mime(site.x,site.y,'harvest');(w.granary?this.camp.storage:this.player.inventory).food+=c.food+(Math.random()<(lv-1)*.0015+skillEffect(this.prog,'Farming','yield')?1:0);this.harvestIngredient(`crop:${c.id}`);this.xp('Farming',c.xp+fieldTrainingXP(this.prog,'Farming','plot',c.level));this.skillDiscovery({skill:'Farming',activity:'harvest',region:this.wild.region,source:c.id});this.discover('Green Thumb');}refresh();},at<=now);}else{for(const crop of crops.filter(c=>c.level<=lv))ui.row(`Space ${i+1} • ${crop.name}`,`${crop.water} water • ${crop.ms/60000} min • ${crop.food} food`,'Plant',()=>{if(plots[i])return;if(w.irrigation&&(w.wellWater??0)>=crop.water)w.wellWater!-=crop.water;else if(w.water>=crop.water)w.water-=crop.water;else return;kinds[i]=crop.id;plots[i]=Date.now()+Math.ceil(crop.ms/(1+(lv-1)*.0025));refresh();},w.water>=crop.water||!!w.irrigation&&(w.wellWater??0)>=crop.water);}});ui.note('Next crops: '+crops.filter(c=>c.level>lv).map(c=>`${c.name} Lv ${c.level}`).join(' • '));}
 private fishDiscovery(f:Fish){this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const ui=this.responsive.openDialog('New Fish Discovered!',()=>this.closeMenu());this.menu=ui.token;ui.mark('completion',f.rarity);ui.fishArt(f.frame,true);ui.note(f.name+' • '+f.rarity);ui.note(f.fact);ui.progress('Species discovered',fish.filter(x=>!!this.wild.fishCaught?.[x.id]).length,100);ui.row('Added to Angler’s Journal','','Continue',()=>this.closeMenu());}
 private fishJournal(){if(this.menu||this.deathOverlay)return;this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const ui=this.responsive.openDialog('Angler’s Journal',()=>this.closeMenu());this.menu=ui.token;const caught=this.wild.fishCaught??={};const bag=this.wild.fishBag??={};ui.progress('Species discovered',fish.filter(f=>!!caught[f.id]).length,100);for(const f of fish){if(!caught[f.id]){ui.note('??? • '+f.rarity+' • Fishing Lv '+f.level);continue;}ui.fishArt(f.frame);ui.row(f.name,f.rarity+' • Caught '+caught[f.id]+' • Carried '+(bag[f.id]??0)+' • '+f.fact,'Process +'+f.food+' food',()=>{if(!(bag[f.id]>0))return;bag[f.id]--;this.player.inventory.food+=f.food;this.save();this.closeMenu();this.fishJournal();},(bag[f.id]??0)>0);}}
 private riverMenu(){this.held=false;const ui=this.responsive.openDialog(this.wild.region===1?'Hidden waterfall':this.wild.region===10?'Whispering Bog':this.wild.region===3?'Stillwater Pond':'Copper Creek',()=>this.closeMenu());this.menu=ui.token;ui.row('Fishing pole','Cast, then tap the flashing bobber','Cast',()=>{this.closeMenu();this.fish(false);},!!this.wild.fishingPole&&!this.fishingAt);if(this.wild.region===5&&this.wild.fishingNet)ui.row('Fishing net',this.wild.netReadyAt?`Ready in ${Math.max(0,Math.ceil((this.wild.netReadyAt-Date.now())/1000))}s`:'Set for 5 minutes','Use net',()=>{this.closeMenu();this.fish(true);},!this.wild.netReadyAt||Date.now()>=this.wild.netReadyAt);ui.row('Faces of the Realm','Discover 100 characters','Open',()=>{this.closeMenu();this.npcJournal();});ui.row('Angler’s Journal','Discover 100 species','Open',()=>{this.closeMenu();this.fishJournal();});if(this.wild.region===5)ui.row('River water','Drink directly','Sip',()=>{this.closeMenu();this.wildAction('SIP');});if(this.wild.region===5&&this.capacity()>0)ui.row('Water containers',`Collect water (${this.wild.water}/${this.capacity()})`,'Collect',()=>{this.closeMenu();this.wildAction('WATER');});}
 private fish(net:boolean){if(!(this.nearMeadowPond()||this.wild.region===5&&Math.abs(this.player.x-180)<40||this.wild.region===RIVERHAVEN&&Math.hypot(this.player.x-273,this.player.y-420)<42||this.wild.region===1&&Math.hypot(this.player.x-101,this.player.y-126)<36||this.wild.region===10&&Math.abs(this.player.x-180)<40)||this.fishingAt)return;if(net){if(!this.wild.fishingNet)return;if(!this.wild.netReadyAt){this.wild.netReadyAt=Date.now()+300000;this.say('Net set for five minutes.');}else if(Date.now()>=this.wild.netReadyAt){this.wild.netReadyAt=0;this.player.inventory.food+=8;this.xp('Fishing',60);this.say('+8 fish (food)');}this.save();return;}if(!this.wild.fishingPole||this.inCombat()||!this.exert(2))return;const now=Date.now(),baseTiming=fishingTiming(level(this.prog.xp.Fishing??0)),bonus=this.mealPower('fishing');const timing={wait:baseTiming.wait/(1+bonus),window:baseTiming.window*(1+bonus)};const x=this.player.x,y=this.player.y,by=Math.max(115,Math.min(475,y+(y>300?-32:32)));const bx=this.wild.region===RIVERHAVEN?310:this.wild.region===1?101:this.wild.region===3?243:180;const sprite=this.add.image(bx,by,'bobber-waiting-0').setDepth(850).setInteractive(new Phaser.Geom.Rectangle(-8,-8,48,48),Phaser.Geom.Rectangle.Contains);const line=this.add.graphics().setDepth(849);const label=this.add.text(bx,by-25,'Waiting…',{fontSize:'10px',color:'#ffe6a0',backgroundColor:'#25352d'}).setOrigin(.5).setDepth(851);this.cast={x,y,bite:now+timing.wait,end:now+timing.wait+timing.window,sprite,line,label};this.fishingAt=now;this.player.art.onDraw=()=>{if(this.cast)this.drawFishingLine(this.cast,this.player.stance==='work-hooked');};if(!this.heldFish)this.held=false;this.player.swing(bx,by,'fish',500);this.player.stance='work-fishing';sprite.on('pointerdown',(_p:Phaser.Input.Pointer,_x:number,_y:number,event:Phaser.Types.Input.EventData)=>{event.stopPropagation();this.reelFish();});this.say('Tap the bobber when it flashes!');}
 private wildLabel(){if(this.enemyInRange())return this.wild.region===3&&!this.wild.boss?'HUNT':'ATTACK';if(this.chestNearby())return 'OPEN CHEST';if(this.wild.region===1&&Math.hypot(this.player.x-284,this.player.y-115)<34)return 'CHALLENGE FENRIR';if(this.wild.region===5&&Math.hypot(this.player.x-320,this.player.y-420)<30)return 'ENTER BOG';if(this.nearMeadowPond()&&this.wild.fishingPole)return 'FISH';if(this.wild.region===1&&Math.hypot(this.player.x-101,this.player.y-126)<36&&this.wild.fishingPole)return 'FISH';if((this.wild.region===5||this.wild.region===10)&&Math.abs(this.player.x-180)<40){if(this.wild.fishingNet)return this.wild.netReadyAt?Date.now()>=this.wild.netReadyAt?'NET COLLECT':`NET ${Math.ceil((this.wild.netReadyAt-Date.now())/1000)}s`:'NET SET';if(this.wild.fishingPole)return 'FISH';return this.capacity()>0?'WATER':'SIP';}return '';}
 private wildAction(label=this.wildLabel()){if(!label)return false;if(label==='WATER'&&(this.inCombat()||this.wild.region!==5||Math.abs(this.player.x-180)>=40||this.wild.water>=this.capacity())){this.say('Cannot collect water here, in combat, or with a full container.');return true;}if((label==='ATTACK'||label==='HUNT')&&!this.enemyInRange())return true;if(label==='OPEN CHEST'){this.openChest();return true;}if(label==='ATTACK'||label==='HUNT'){if(this.canFight)this.director.use('basic');return true;}if(this.time.now-this.lastChop<1000)return true;if(!this.exert(label==='WATER'?.5:0))return true;this.lastChop=this.time.now;if(label==='SIP'){this.drink(true);}else if(label==='WATER'){this.player.swing(180,this.player.y,'bucket');this.player.impact(180,this.player.y,0x74bde4);const amount=collectWater(this.wild.water,this.capacity());this.wild.water+=amount;this.say(amount?`+${amount} water collected (${this.wild.water}/${this.capacity()}).`:'Water container full.');}else if(label==='LEARN'){if(this.story.data.urga&&this.player.inventory.wood>=50){this.player.inventory.wood-=50;this.wild.hunter=true;}}this.save();return true;}
 /** Rewards for the older encounters in the glade, the goblin clearing and the bandit camp. */
 private rewardLegacy(foe:SceneFoe,legacy:NonNullable<FoeBody['legacy']>){const r=this.wild.region,boss=legacy==='rabbit-king',king=legacy==='goblin-king';this.noteCombatKill(foe,foe.creature.id,boss?4:r===3?1:2,boss,[]);this.xp(r===3&&!boss?'Hunting':'Combat',r===3?boss?250:15:king?250:40);if(r===3&&!boss&&Math.random()<.001)this.discover('Golden Rabbit Pelt');this.wild.respawns[`enemy:${r}`]=Date.now()+(r===3?120000:600000);if(boss){this.discover('Rabbit King Trophy');this.wild.boss=false;this.wild.bossKills=(this.wild.bossKills??0)+1;this.wild.pelts=(this.wild.pelts??0)+1;this.player.inventory.food+=25;this.player.inventory.wood+=15;this.player.inventory.stone+=10;if(Math.random()<.05)this.wild.carrots=(this.wild.carrots??0)+1;if(Math.random()<.01)this.wild.crowns=(this.wild.crowns??0)+1;this.achievement('Fear the Fluff');}else if(r===3){this.player.inventory.food+=3;this.harvestIngredient('rabbit');(this.wild.materials??={}).pelt=((this.wild.materials??={}).pelt??0)+1+extraUnit(this.mastery('Hunting').speed);this.player.inventory.wood+=this.wild.stolen??0;this.wild.stolen=0;this.wild.rabbits=(this.wild.rabbits??0)+1;if(this.wild.rabbits%5===0&&!this.wild.bossKills){this.wild.boss=true;this.wild.respawns['enemy:3']=0;this.say('A harmless white rabbit appears. RUN AWAY!');this.achievement('What is the worst that could happen?');}}else{if(r===2){this.recordGoblinDefeat(foe.creature.id);if(king){this.discover('Goblin King Trophy');this.wild.goblinKingDefeated=true;this.player.inventory.wood+=15;this.player.inventory.stone+=10;this.achievement('King of the Clearing');this.say('Goblin King defeated! Treasure unlocked.');}else this.countClearingGoblin();this.goblinStatus?.setText(this.goblinObjective());}if(r===8)this.emitReaction('milestone.bandit-victory');this.wild.raids++;this.wild.loot++;this.player.inventory.wood+=3;}}
 /** Any goblin beaten in the clearing counts towards the sealed relic. */
 private countClearingGoblin(){
  this.wild.goblins=(this.wild.goblins??0)+1;
  if(this.wild.goblins===6){this.wild.respawns['enemy:2']=0;this.say('6/6 goblins defeated! A Goblin Camp has appeared.');}
  this.goblinStatus?.setText(this.goblinObjective());
 }
 private say(s:string, notice?:DesktopNotice){this.notice=s;this.noticeUntil=this.time.now+4500;this.desktopNotice=!!notice;if(notice)this.responsive.notify(notice);}
 private desktopNotice=false;
 private achievement(s:string){const list=this.wild.achievements??=[];if(!list.includes(s))list.push(s);}
 private enemyKey(){return this.kingPending()?'goblin-king':this.wild.region===3&&this.wild.boss?'boss':`enemy:${this.wild.region}`;}
 private spawnEnemy(){const r=this.wild.region;if(this.regionalCreatures(r).length && !(r===3&&(this.wild.boss||(!this.wild.wildsActive?.[3]&&this.wild.kills%2===0)))){this.spawnWildCreature();return;}
  if(this.roamer||![2,3,8].includes(r)||(!this.kingPending()&&Date.now()<(this.wild.respawns[`enemy:${r}`]??0)))return;
  // The king does not walk in on a fight with his own guard.
  const king=this.kingPending();
  if(king&&this.encounters.engaged)return;
  const legacy=r===3?this.wild.boss?'rabbit-king':'rabbit':r===2?king?'goblin-king':'goblin':'bandit',boss=legacy==='rabbit-king'||king;
  const kind=legacy==='goblin'?'goblin-scout':legacy==='bandit'?'bandit-cutthroat':legacy,plain=earlyLegacyCombat[r===3?'rabbit':r===2?'goblin':'bandit'];
  const id='wilds.creature.'+kind,name={'rabbit-king':'Rabbit King',rabbit:'Rabbit','goblin-king':'Goblin King',goblin:'Goblin Scout',bandit:'Bandit Cutthroat'}[legacy];
  const creature:WildCreature={id,name,region:r,tier:1,rare:false,lootId:'',lootName:'',respawnMs:0,detect:150,speed:legacy==='rabbit-king'?280:legacy==='rabbit'?145:75,
   hp:legacy==='rabbit-king'?rabbitKingCombat.health:king?300:plain.health,damage:legacy==='rabbit-king'?rabbitKingCombat.damage:king?18:plain.damage,
   defense:boss?0:plain.armor,attackMs:legacy==='rabbit-king'?1500:king?1100:plain.attackMs};
  encounterRecord(combatProgress(this.prog),id,'normal');
  const art=r===3?'rabbit':r===2?'goblin':'bandit',living=addLivingCreature(this,kind,180,300);
  const actor=living??this.add.sprite(180,300,art+'-anim',0).setOrigin(.5,1).setDepth(300);
  if(!living&&king)actor.setScale(1.65).setTint(0xffcc77);
  this.roamer=this.enlist(actor,creature,{boss,legacy,key:this.enemyKey()});
  if(this.roamer&&king){
   const camp=this.add.rectangle(180,275,100,72,0x493522,.85).setStrokeStyle(2,0xb69a65).setDepth(3);
   const sign=this.add.text(180,235,'GOBLIN CAMP — KING',{fontSize:'11px',color:'#ffdb88',backgroundColor:'#382719'}).setOrigin(.5).setDepth(290);
   this.wildObjects.push(camp,sign);
  }
 }
 private updateEnemy(delta:number){
  if(!this.benching)this.spawnEnemy();
  this.stealWood();
  this.bossReinforcements();
  this.field.tick(delta);
  if(this.deathOverlay)return;
  this.encounters.tick();this.renewEncounters();
 }
 /** Rabbits in the glade help themselves when they get close. */
 private stealWood(){
  const bunny=this.roamer,{player,time:{now}}=this;
  if(bunny?.body.legacy!=='rabbit'||now<=this.stealAt||Math.hypot(player.x-bunny.x,player.y-bunny.y)>=30||!this.creatureContact(bunny.body.actor))return;
  this.stealAt=now+5000;
  if(Math.random()>=.2||player.inventory.wood<=0)return;
  const n=Math.min(player.inventory.wood,1+Math.floor(Math.random()*5));
  player.inventory.wood-=n;this.wild.stolen=(this.wild.stolen??0)+n;
  this.say('A bunny stole '+n+' wood!');this.achievement('Petty Theft');this.save();
 }
 private hutTexture(i:number){const l=this.wild.huts?.[i]??1;return l===1?'hut':`hut${l}`;}
 private openHut(i:number,h:Phaser.GameObjects.Sprite){if(this.menu||this.wild.region!==4||Phaser.Math.Distance.Between(this.player.x,this.player.y,h.x,h.y)>85)return;this.held=false;const level=this.wild.huts?.[i]??0,cap=[0,4,6,8,12,20][level],costs=[hutCost(this.story.data.huts),...hutUpgrades];this.panel(`Hut ${i+1} • Level ${level}`,`Housing capacity: ${cap}\nPopulation: ${this.villagePopulation()}\nResidents assigned automatically`,[[level===0?'Build hut':level===5?'Maximum level':`Upgrade: ${costText(costs[level])}`,()=>{if(level===0){if(this.story.hut(this.camp.storage)){this.emitReaction('building-built');this.xp('Construction',100);if(!this.camp.built.includes('hut'))this.camp.built.push('hut');}}else if(level<5&&spend(this.camp.storage,costs[level])){this.wild.huts![i]++;this.responsive.notify({title:'Hut upgraded',detail:'Level '+(level+1)+' · Housing for '+[0,4,6,8,12,20][level+1],icon:'icon-build.png'});}else if(level<5&&!isMobileLayout())this.say('This upgrade requires '+costText(costs[level])+'.');this.refreshBuildings();this.save();}],['Enter hut',()=>{if(level)this.interior(level);else this.say('Build the hut first.');}]]);}
 private nearHut(){if(this.wild.region!==4)return undefined;return [this.camp.hutSprite,...this.extraHuts].map((h,i)=>({h,i})).find(({h})=>Phaser.Math.Distance.Between(this.player.x,this.player.y,h.x,h.y)<42);}
 private eat(){if(this.menu||this.deathOverlay)return;if(this.inCombat()){this.say("Cannot eat during combat.");return;}if(!this.player.inventory.food){this.say('No carried food.');return;}this.player.inventory.food--;this.wild.stamina=Math.min(this.foodCaps().stamina,(this.wild.stamina??100)+5);this.wild.hunger=Math.min(100,this.wild.hunger+15*(1+this.mastery('Cooking').speed));this.xp('Cooking',5);this.save();}
 /** Wood brought into the village is carried in the arms until it is stored. Presentation only. */
 private haulingWood(){return this.wild.region===4&&!this.hutRoom&&this.player.inventory.wood>=5&&!this.inCombat();}
 private inCombat(){return Date.now()<(this.wild.combatUntil??0);}
 private markCombat(){this.finishCampRest();this.lastCombat=this.time.now;this.wild.combatUntil=Date.now()+COMBAT_MS;}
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
  this.emitReaction('milestone.rest');this.player.sit(this.hutRoom||swing?undefined:{x:360,y:410});this.say('Resting • use Stop Rest or move to stand.');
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
 private villageCollision(x:number,y:number,buildings=this.villageBuildings()){return villageBarrierBlocked(x,y,this.camp.built.includes('fortress'))||(this.camp.built.includes('fortress')&&gateBlocked(x,y,(this.wild.gateState??={})))||(this.wild.well&&Math.hypot(x-villageFeatures.well.x,y-villageFeatures.well.y)<12)||this.homeTrees.some(t=>t.active&&t.kind!=='food'&&Math.hypot(x-t.x,y-t.y)<(t.kind==='wood'?8:11))||buildings.some(b=>buildingBlocked(x,y,b));}
 private drawVillageGates(){this.gateArt?.destroy();this.gateArt=undefined;if(this.camp.built.includes('fortress'))this.gateArt=drawGates(this,(this.wild.gateState??={})).setVisible(this.wild.region===4&&!this.hutRoom);}
 private toggleVillageGate(){const id=nearbyGate(this.player.x,this.player.y);if(!id)return;const next=!(this.wild.gateState??={})[id];if(next&&gateBlocked(this.player.x,this.player.y,{[id]:true})){this.say('Step clear of the gate.');return;}(this.wild.gateState??={})[id]=next;this.drawVillageGates();this.residentSchedule.invalidateRoutes();this.save();this.say(next?'Gate closed.':'Gate opened.');}
 private interior(level:number,building?:Building){if(this.hutRoom||this.wild.region!==4||this.inCombat()||this.menu||this.deathOverlay||this.cast)return;this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const returnX=this.player.x,returnY=this.player.y;const shield=this.add.zone(360,485,2720,2720).setDepth(1999).setInteractive().on('pointerdown',(pointer:Phaser.Input.Pointer,_x:unknown,_y:unknown,e:Phaser.Types.Input.EventData)=>{e.stopPropagation();const clicked=pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;const action=roomAction(this.player.x,this.player.y,building);const station=roomStations(building).find(entry=>entry.label===action);if(action==='LEAVE HUT'?clicked.y>=392&&clicked.y<=449&&Math.abs(clicked.x-180)<39:station&&clicked.x>=station.x-14&&clicked.x<=station.x+station.width+14&&clicked.y>=station.y-75&&clicked.y<=station.y+station.height)this.act();});const art=drawHutInterior(this,building);this.hutRoom={level,building,returnX,returnY,art,shield};playBeyondEffect(this,"door-open");this.cameras.main.stopFollow();this.responsive.setWorldBounds(360,445,true);this.player.setPosition(hutEntry.x,hutEntry.y).setDepth(2001);this.say(building==='hall'?'Use the map table for village business or the stove to cook.':building?'Approach the work station, or the doorway to leave.':'Approach the bed to rest, or the doorway to leave.');}
 private hutRestMenu(){const level=this.hutRoom?.level;if(!level)return;this.panel('Inside the hut',`HP ${Math.ceil(this.wild.health)}/100 - Stored food ${this.camp.storage.food}`, [['Rest free',()=>this.rest(level,false)],['Sleep: 5 food',()=>this.rest(level,true)]]);}
 private leaveHut(){this.finishCampRest();const room=this.hutRoom;if(!room)return;this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();room.art.destroy();room.shield.destroy();this.hutRoom=undefined;playBeyondEffect(this,"door-close");this.responsive.setWorldBounds(VILLAGE.width,VILLAGE.height);const pos=safeVillagePosition(room.returnX,room.returnY,(x,y)=>this.villageCollision(x,y));this.player.setPosition(pos.x,pos.y).setDepth(pos.y);this.cameras.main.startFollow(this.player,true,1,.12).centerOn(pos.x,pos.y);this.save();}
 private rest(level:number,sleep:boolean){if(!sleep){this.beginRest();return;}if(this.inCombat()){this.say("Cannot rest during combat.");return;}if(sleep&&this.wild.lastSleep!==undefined&&this.wild.lastSleep===this.wild.day){this.say("Already slept today. Rest instead.");return;}if(sleep&&!spend(this.camp.storage,{food:5})){this.say('Need 5 stored food.');return;}this.save();let left=sleep?[60,50,40,30,15][level-1]:30;this.panel(sleep?'Sleeping':'Resting','Recovery in progress. Stay inside until finished.',[]);const panel=this.menu;this.sleeping=sleep;this.player.sleep();const timer=this.time.addEvent({delay:1000,loop:true,callback:()=>{if(this.menu!==panel&&!sleep){timer.remove();return;}left--;if(!sleep)this.wild.stamina=Math.min(this.foodCaps().stamina,(this.wild.stamina??100)+1);if(!sleep)this.wild.health=Math.min(this.foodCaps().health,this.wild.health+[25,40,60,80,100][level-1]/30);if(left<=0){timer.remove();this.sleeping=false;this.player.wake();if(sleep){this.wild.health=this.foodCaps().health;this.wild.stamina=this.foodCaps().stamina;this.wild.clock=420;this.wild.day=(this.wild.day??1)+1;this.wild.lastSleep=this.wild.day;}if(this.menu===panel)this.closeMenu();this.save();this.say('Gruk is rested.');}else this.say(`Resting: ${left}s`);}});}
 private help(){if(this.deathOverlay||this.menu)return;this.panel('Adventurer guide','Space / action: interact nearby.\nHut: enter, rest or sleep.\nEAT / F: consume carried food.\nDRINK: consume carried water.\nChest: open and take all.\n1 light attack, 2 heavy attack, 3 throw a carried stone, 4 hold to block (or the four round buttons).\nBlock just before a blow lands for a perfect block.\nStep out of the marked ground, then strike back while the enemy recovers.\nStamina spent fighting mostly returns after a breath.\nWorn equipment is repaired at the smithy or from the combat loadout.',[[`Touch controls: ${this.responsive.touchMode()}`,()=>{this.responsive.cycleTouch();this.help();}],['Reset tutorial tips',()=>{this.wild.tips=[];this.save();}], [this.wild.tipsOff?'Enable tips':'Disable tips',()=>{this.wild.tipsOff=!this.wild.tipsOff;this.save();}]]);}
 private tutorial(){if(this.menu||this.wild.tipsOff||this.player.gatheringBusy||this.held)return;const w=this.wild;const seen=w.tips??=[];const label=this.wildLabel();const tips:[string,boolean,string][]=[['hut',!this.nearTree()&&!!this.nearHut()&&this.story.data.huts>0,'Approach the hut and press Space or ENTER HUT. Select Enter hut, then rest or sleep.'],['chest',label.startsWith('OPEN'),'Press Space or the action button to open the chest, then Take all.'],['health',w.health<50,'Return to your hut to rest. Water restores thirst only. Rest to recover health.'],['food',w.hunger<50,'Tap EAT or press F to consume carried food.'],['water',w.thirst<50,'Drink directly at Riverbend before crafting a bucket. Craft an iron bucket in Village > Craft to carry water.'],['travel',w.region!==4,'Walk to map edges to explore. Return to Blackroot to deposit supplies.'],['combat',label==='ATTACK'&&!w.boss,'Press ATTACK or Space to strike. Move away during enemy windup.'],['tree',!!this.nearTree(),'Approach a resource and press Space or the action button to gather.']];const tip=tips.find(([id,ready])=>ready&&!seen.includes(id));if(tip){seen.push(tip[0]);this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();this.say(tip[2]);this.save();}}
 private panel(title:string,body:string,buttons:[string,()=>void][],portrait?:string){this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();const journal=title.includes('Quest')||title.includes('Milestone')||title==='Story archive';const ui=this.responsive.openDialog(title,()=>this.closeMenu(),journal?'quests':undefined,journal);this.menu=ui.token;if(title.startsWith('Quest complete')||title.startsWith('Milestone complete'))ui.mark('completion');if(portrait){const image=document.createElement('img');image.className='orc-npc-portrait orc-survivor-portrait';image.src=portrait;image.alt='';ui.add(image);}ui.note(body);if(buttons.length===1)ui.primary(()=>{this.closeMenu();buttons[0][1]();});buttons.forEach(([label,fn])=>ui.row(label,'','Select',()=>{this.closeMenu();fn();}));}
 private campaignNarrativeContext(){const p=this.prog;return {quest:this.wild.quest??0,done:this.wild.campaignDone??[],scout:!!this.wild.scout,relic:!!this.wild.relic,urga:this.story.data.urga,hall:this.story.data.hall,population:this.villagePopulation(),regions:this.wild.discovered,fullyEquipped:!!p.equipped.weapon&&(['head','chest','hands','legs','feet','waist'] as const).every(slot=>!!p.equipped[slot])};}
 private questInfo(){const d=this.story.data,s=this.camp.storage,w=this.wild;return {names:['A Flicker in the Ashes','The Last Lumberjack','Shelter From the Rain','Stone and Sweat','The Missing Scout','The Lumber Yard','Shadows in the Woods','Raising the Great Hall','The Truth of the Fire','Blackroot Reborn'],goals:[this.fireObjective(),`Chop trees ${w.trees??0}/10; deposit wood ${w.deposited??0}/30`,`Build hut (${d.huts}/1); gather wood ${d.harvests.wood}/50`,`Store stone ${s.stone}/20`,`Recover scout pack and return (${w.returnedScout?'done':'pending'})`,`Build Lumber Yard; assign lumberjack (${this.camp.workers.wood}/1)`,`Defeat goblins ${w.goblins??0}/5`,`Build Great Hall (${d.hall}/1) • ${costText(hallCosts[0])}`,`Defeat Goblin King and recover relic`,`Population ${this.villagePopulation()}/10; store 500 wood and 250 stone`],ready:[d.fire,d.huts>0||((w.trees??0)>=10&&(w.deposited??0)>=30),d.huts>0,d.harvests.stone>=20&&(s.stone>=20||d.hall>0||this.camp.built.includes('yard')),!!w.returnedScout,this.camp.built.includes('yard')&&(this.camp.workers.wood>0||d.hall>0),(w.goblins??0)>=5,d.hall>0,!!w.relic,this.villagePopulation()>=10&&s.wood>=500&&s.stone>=250]};}
 private advanceQuest(){if(this.menu||this.deathOverlay||this.player.gatheringBusy||this.held||this.resting||this.enemyInRange())return;const q=this.wild.quest??0,info=this.questInfo();if(q<info.names.length&&info.ready[q]){this.wild.quest=q+1;const stock=this.camp.storage;if(q===0)stock.wood+=10;if(q===5)stock.wood+=50;const stories=['The first flame rises from the ashes. Gruk has a home to rebuild.','The timber piles grow. Perhaps the forest has not forgotten Blackroot.','A roof stands where ruins once lay. There is room for another survivor.','Stone will give the village foundations that fire cannot easily take.','The missing scout’s belongings have returned. The trails hold more secrets.','The sound of axes returns to Blackroot. Gruk is no longer rebuilding alone.','He returned with more questions than answers, but at least they were better questions.','The Great Hall stands again. The clan has a place to gather.','He wiped soot from the mark. Recovering it explained where it had gone, not why it had been taken.','The village lives again. Its story is far from over.'];const authored=campaignCompletion(campaignNarratives[q],this.campaignNarrativeContext());this.story.record(stories[q]);this.save();this.panel('Quest complete: '+info.names[q],stories[q]+(authored&&authored!==stories[q]?'\n\n'+authored:'')+'\n\nNext quest: '+(info.names[q+1]??this.campaignInfo().find((_,i)=>!(this.wild.campaignDone??[]).includes(i))?.name??'Campaign complete')+'\n'+(info.goals[q+1]??''),[['Continue',()=>{}]]);return;}const done=this.wild.campaignDone??=[];const quests=this.campaignInfo();const i=quests.findIndex((v,i)=>v.ready&&!done.includes(i));if(i<0)return;const v=quests[i];done.push(i);this.camp.storage.food+=v.reward;this.story.record(v.story);this.save();const next=quests.find((_,j)=>!done.includes(j));this.panel('Milestone complete: '+v.name,v.story+(campaignCompletion(campaignNarratives[i+10],this.campaignNarrativeContext())?'\n\n'+campaignCompletion(campaignNarratives[i+10],this.campaignNarrativeContext()):'')+'\n\nReward: '+v.reward+' food deposited in village storage.\n\n'+(next?'Next campaign objective: '+next.name+'\n'+next.goal:'Campaign complete.'),[['Continue',()=>{}]]);}
 private campaignInfo(){const w=this.wild,p=this.prog;return campaign({urga:this.story.data.urga,chest:this.hasChest(),pole:!!w.fishingPole,fishXP:p.xp.Fishing??0,well:!!w.well,plots:w.farmPlots?.length??0,farmXP:p.xp.Farming??0,granary:!!w.granary,rabbitVictory:!!w.bossKills,leatherGear:gear.filter(g=>g.skill==='Leatherworking'&&p.owned.includes(g.id)).length,armed:gear.some(g=>g.slot==='weapon'&&p.owned.includes(g.id)),regions:new Set(w.discovered.filter(r=>r<9)).size,relic:!!w.relic,hall:this.story.data.hall,population:this.villagePopulation(),fortress:this.camp.built.includes('fortress'),irrigation:!!w.irrigation});}
 private raidActors=new Map<number,{raider:Raider;actor:Phaser.GameObjects.Sprite;path:RaidPoint[];retry:number;mark?:Phaser.GameObjects.Arc}>();
 private raidEntry(actor:Phaser.GameObjects.Sprite){
  for(const entry of this.raidActors.values())if(entry.actor===actor)return entry;
 }
 private clearRaidActors(){
  for(const entry of this.raidActors.values()){
   if(this.chosenTarget===entry.actor)this.chosenTarget=undefined;
   entry.mark?.destroy();entry.actor.destroy();
  }
  this.raidActors.clear();
 }
 private raidGuardSupport(){
  if(Math.hypot(this.player.x-raidRules.rally.x,this.player.y-raidRules.rally.y)>75)return 0;
  return this.prog.recruits.some(resident=>resident.workplace==='barracks'&&
   this.residentSchedule.view(resident.id)?.activity==='Holding rally')?2:0;
 }
 private raidStatus(){
  const raid=this.wild.villageRaid;
  switch(raid?.phase){
   case 'warning':return raid.remaining?`Raid warning - North Road: ${Math.ceil(raid.remaining/1000)} seconds to prepare. Return to Blackroot and equip for battle.`:'Raid warning: Goblins are waiting on the North Road. Return to Blackroot.';
   case 'active':return `Raid active - North Road: ${raid.attackers.filter(a=>a.hp>0).length} raiders remain.`;
   case 'resolved':return 'Defense resolved; recording the result.';
   case 'cooldown':return `Raid ${raid.outcome} - cooldown ${Math.ceil(raid.remaining/60000)} min of active play.`;
   case 'eligible':return 'Raid possible; goblins are looking for a usable approach.';
   default:return 'Raids require Hated standing, a Great Hall and Urga in the village.';
  }
 }
 private settleVillageRaid(){
  const current=this.wild.villageRaid;
  if(!current)return;
  const settled=settleRaid(current);
  if(!settled)return;
  const storage={...this.camp.storage};
  const faction=restoreFactions(this.wild.factions);
  const victory=settled.outcome==='victory',defeat=settled.outcome==='defeat';
  const lost=defeat?Math.min(raidRules.defeatWood,storage.wood):0;
  if(victory){
   storage.wood=Math.min(Number.MAX_SAFE_INTEGER,storage.wood+raidRules.rewardWood);
   addFactionAction(faction,'goblins','defense');
  }else storage.wood-=lost;
  const next=new StorySystem({...this.story.data,entries:[...this.story.data.entries]});
  const summary=victory?`Goblin raid repelled. Blackroot recovered ${raidRules.rewardWood} wood.`:
   defeat?`Goblin raid defeated Gruk. Blackroot lost ${lost} stored wood.`:'The goblin raiders withdrew. Blackroot earned no spoils.';
  next.record(summary);
  const snapshot=this.captureSave();
  const wild={...snapshot.wild,villageRaid:settled,factions:faction};
  if(!SaveSystem.save({...snapshot,storage,wild,story:{...snapshot.story,entries:next.data.entries}}))return;
  this.wild.villageRaid=settled;this.wild.factions=faction;
  this.camp.storage=storage;this.story.data.entries=next.data.entries;
  this.clearRaidActors();this.say(summary);
 }
 private readonly raiderEffects=new WeakMap<Raider,EffectBoard>();
 /** Raiders live in the raid's own save record, so their wounds are kept beside it. They do not slow down. */
 private raiderWounds(entry:{raider:Raider}){
  let board=this.raiderEffects.get(entry.raider);
  if(!board)this.raiderEffects.set(entry.raider,board=new EffectBoard());
  return board;
 }
 private tickRaiderWounds(){
  for(const entry of [...this.raidActors.values()]){
   const wound=this.raiderEffects.get(entry.raider)?.due(this.director.fighter.clock);
   if(!wound)continue;
   this.combatEffects.text(entry.actor.x+8,entry.actor.y,'−'+wound,'bad');this.damageRaider(entry,wound);
  }
 }
 private damageRaider(entry:NonNullable<ReturnType<MainScene['raidEntry']>>,damage:number){
  const raid=this.wild.villageRaid,{actor,raider}=entry;
  if(raid?.phase!=='active'||raider.hp<=0)return;
  raider.hp=Math.max(0,raider.hp-damage);
  if(raider.hp>0)this.creaturePose(actor).hit();
  else{
   entry.mark?.destroy();this.retireCreature(actor);this.raidActors.delete(raider.id);
   if(this.chosenTarget===actor)this.chosenTarget=undefined;
   if(raid.attackers.every(a=>!a.hp)){resolveRaid(raid,'victory');this.settleVillageRaid();}
  }
  this.save();
 }
 private raidSaveRetry=0;
 private updateVillageRaid(delta:number){
  const raid=this.wild.villageRaid;
  if(!raid||this.resetting||this.benching)return;
  if(raid.phase==='resolved'&&this.time.now>=this.raidSaveRetry){
   this.raidSaveRetry=this.time.now+2000;this.settleVillageRaid();
   return;
  }
  if(this.menu||this.transitioning||this.deathOverlay||this.wild.pendingDeath||document.hidden||document.querySelector('.orc-settings[open],dialog[open]'))return;
  const atVillage=this.wild.region===4&&!this.hutRoom;
  const eligible=raidEligible(factionStanding(this.wild.factions!,'goblins').current.label==='Hated',this.story.data.hall,this.story.data.urga);
  const previous=raid.phase;
  const approaches=previous==='eligible'?raidRules.approaches.filter(p=>!this.villageCollision(p.x,p.y)):[];
  const lookout=previous==='eligible'&&this.workplaceProduction().sites.get('tower')!.eligible.length>0;
  tickRaid(raid,delta,eligible,atVillage,approaches,lookout);
  if(raid.phase!==previous){
   if(raid.phase==='warning'||raid.phase==='active'){
    playBeyondEffect(this,'discovery');
    this.say(this.raidStatus(),{title:raid.phase==='warning'?'Goblin raid warning':'Blackroot under attack',detail:this.raidStatus(),icon:'icon-attack.png'});
   }
   this.save();
  }
  if(raid.phase==='resolved'){this.settleVillageRaid();return;}
  if(raid.phase!=='active'||!atVillage){if(this.raidActors.size)this.clearRaidActors();return;}
  const buildings=this.villageBuildings(),blocked=(x:number,y:number)=>this.villageCollision(x,y,buildings);
  const elapsed=Math.min(delta,100),bounds={left:16,right:704,top:96,bottom:938};
  let plan=true;
  for(const raider of raid.attackers){
   if(!raider.hp)continue;
   let entry=this.raidActors.get(raider.id);
   if(!entry){
    const actor=addLivingCreature(this,'goblin-scout',raider.x,raider.y)??this.add.sprite(raider.x,raider.y,'goblin-anim',0).setOrigin(.5,1).setDepth(raider.y);
    this.creatureAnimations.set(actor,creaturePose(actor,'goblin'));this.trackCombatArt(actor);
    actor.setInteractive().on('pointerdown',()=>{if(!this.menu){this.targetCleared=false;this.chosenTarget=actor;}});
    entry={raider,actor,path:[],retry:0};this.raidActors.set(raider.id,entry);
   }
   const {actor}=entry,pose=this.creaturePose(actor);
   pose.tick();
   const distance=Math.hypot(raider.x-this.player.x,raider.y-this.player.y);
   const contact=distance<30&&residentStepClear(raider,this.player,blocked);
   raider.strikeMs=Math.max(0,raider.strikeMs-elapsed);
   if(raider.winding){
    if(!entry.mark){
     entry.mark=this.add.circle(raider.x,raider.y,29,0xed942a,.20).setStrokeStyle(2,0xffb040).setDepth(raider.y-1);
     pose.attack(this.player,raider.strikeMs);
    }
    if(!raider.strikeMs){
     raider.winding=false;raider.strikeMs=1950;entry.mark.destroy();entry.mark=undefined;pose.contact();
     if(contact){
      this.markCombat();this.incomingCombat(actor,(raid.tier===1?7:10)-this.raidGuardSupport(),raid.tier===1?5:9);
      if(this.wild.health<=0){this.die('Goblin raid');return;}
      this.save();
     }
    }
    continue;
   }
   if(contact){
    if(!raider.strikeMs){raider.winding=true;raider.strikeMs=650;}
    pose.idle();continue;
   }
   const target=distance<185?this.player:raidRules.rally;
   if(plan&&this.time.now>=entry.retry){
    plan=false;entry.path=creaturePath(raider,target,blocked,bounds)??[];
    entry.retry=this.time.now+(entry.path.length?800:3500);
   }
   const next=entry.path[0];
   if(!next){pose.idle();continue;}
   const length=Math.hypot(next.x-raider.x,next.y-raider.y);
   const fraction=length?Math.min(1,elapsed*.045/length):1;
   const point={x:raider.x+(next.x-raider.x)*fraction,y:raider.y+(next.y-raider.y)*fraction};
   if(!residentStepClear(raider,point,blocked)){entry.path=[];pose.idle();continue;}
   raider.x=point.x;raider.y=point.y;pose.move(point,elapsed,'walk');
   if(fraction===1)entry.path.shift();
  }
 }
 private recordGoblinDefeat(creature:string){
  const action=goblinAction(creature),state=this.wild.factions??=restoreFactions(undefined);
  if(action&&addFactionAction(state,'goblins',action)){
   const standing=factionStanding(state,'goblins');
   this.responsive.notify({title:'Goblin clans: '+standing.current.label,detail:standing.hostility+' hostility',icon:'icon-tribe.png'});
  }
 }
 private openFactions(){
  const standing=factionStanding(this.wild.factions??=restoreFactions(undefined),'goblins');
  const ui=this.responsive.openDialog('Factions',()=>this.closeMenu(),'quests');
  this.menu=ui.token;
  ui.note(`Goblin clans: ${standing.current.label}: ${standing.hostility}/${factions.goblins.maximum} hostility`);
  if(standing.next)ui.note(`${standing.next.min-standing.hostility} hostility to ${standing.next.label}.`);
  ui.note(this.raidStatus());
  ui.note('Defeating goblin scouts, warriors, berserkers and their king increases organized hostility. Individual encounters remain dangerous at any standing.');
  for(const action of [...standing.recent].reverse()){
   const entry=factions.goblins.actions[action as keyof typeof factions.goblins.actions];
   ui.note(`${entry.label} (+${entry.weight})`);
  }
 }
 private openCampaign(){if(this.menu||this.deathOverlay)return;const ui=this.responsive.openDialog('The Ashes of Blackroot',()=>this.closeMenu(),'quests',true);this.menu=ui.token;this.held=false;this.joystick.vector.set(0,0);this.input.keyboard?.resetKeys();ui.row('Factions','Goblin clan standing and recent actions','Open',()=>{this.closeMenu();this.openFactions();});const done=this.wild.campaignDone??=[];const quests=this.campaignInfo();ui.note(`Campaign milestones: ${done.length}/${quests.length}. Complete objectives in any order. Rewards are granted automatically when safe.`);quests.forEach((q,i)=>{const claimed=done.includes(i);const narrative=claimed?campaignCompletion(campaignNarratives[i+10],this.campaignNarrativeContext()):campaignOpening(campaignNarratives[i+10],this.campaignNarrativeContext());if(narrative)ui.note(q.name+': '+narrative);ui.row(q.name,claimed?q.story:q.goal+` • Reward: ${q.reward} food`,claimed?'Complete':q.ready?'Claim':'Pending',()=>{if(done.includes(i)||!this.campaignInfo()[i].ready)return;done.push(i);this.camp.storage.food+=q.reward;this.story.record(q.story);this.save();this.closeMenu();this.openCampaign();},!claimed&&q.ready);});ui.row('Story archive','Read the memories of Blackroot','Read',()=>{this.closeMenu();this.panel('Story archive',this.story.data.entries.join('\n\n')||'The story has only just begun.',[]);});}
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
  const fighting=this.field.engaged.length>0&&!this.wild.pendingDeath,combat=fighting&&this.inCombat(),lone=this.roamer;
  const boss=!!lone?.boss&&!this.wild.pendingDeath&&(combat&&lone.mood==='engaged'||this.enemyInRange()&&this.selectedCombatTarget()===lone.body.actor);
  this.ambience?.updateMusic(musicFor(this.wild.region,combat,boss));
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
  this.updateVillageRaid(delta);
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
  if(poison.damage)this.player.flinch();
 }
 this.updateFishing();if(!this.menu&&!this.deathOverlay)this.updateNpc(now);this.drawFarm(now);for(const t of this.trees)t.tick(now);if(this.wild.pendingDeath){this.showDeath();return;}if(!this.menu){this.wild.clock=(this.wild.clock??420)+Math.min(delta,1000)*.0004;if(this.wild.clock>=1440){this.wild.clock-=1440;this.wild.day=(this.wild.day??1)+1;}}const clock=this.wild.clock??420;const currentNight=clock<300||clock>=1380;this.updateVillageLife(now,currentNight,delta);this.ambience?.update(this.wild.region,currentNight,(this.wild.region===4&&(this.hutRoom?(this.hutRoom.building==='smith'||roomAction(this.player.x,this.player.y,this.hutRoom.building)==='COOKBOOK'):this.story.data.fire&&this.atVillageFeature(villageCommons.fire,75)))||(this.wild.region===1&&Math.hypot(this.player.x-68,this.player.y-397)<65),this.player,this.hutRoom?.building==="smith");if(this.previousNight!==undefined&&this.previousNight!==currentNight)this.emitReaction(currentNight?'night':'day');this.previousNight=currentNight;const hour=clock/60;const night=hour<5||hour>=23;const shade=night?.35:hour<7?(7-hour)*.175:hour>=21?(hour-21)*.175:0;const brightness=`brightness(${(1-shade).toFixed(2)})`;if(this.game.canvas.style.filter!==brightness)this.game.canvas.style.filter=brightness;const clockText=String(Math.floor(hour)).padStart(2,'0')+':'+String(Math.floor(clock%60)).padStart(2,'0');const timeLabel=`Day ${this.wild.day??1} ${clockText} · STA ${Math.floor(this.wild.stamina??100)}${(this.wild.tirelessUntil??0)>now?` · Tireless ${Math.ceil(((this.wild.tirelessUntil??0)-now)/1000)}s`:""}`;this.responsive.isolateWorld();if(!this.menu&&!this.transitioning){const v=this.joystick.vector.clone();const k=this.keys;
 if(isMobileLayout()){v.x+=Number(k.D.isDown||k.RIGHT.isDown)-Number(k.A.isDown||k.LEFT.isDown);v.y+=Number(k.S.isDown||k.DOWN.isDown)-Number(k.W.isDown||k.UP.isDown);}
 else{const movement=this.gameKeyboard.movement();v.x+=movement.x;v.y+=movement.y;}
 if(v.lengthSq()){this.heldGather=undefined;this.heldFish=undefined;}if(v.lengthSq())this.director.face(v);
 if(hasStatus(combatProgress(this.prog),'slow',now))v.scale(.58);
 this.cameras.main.setFollowOffset(0,Phaser.Math.Linear(this.cameras.main.followOffset.y,-Math.sign(v.y)*18,.12));if(this.cast&&v.lengthSq())this.cancelFishing("Fishing cancelled.");if(this.resting&&v.lengthSq())this.finishCampRest();if(this.resting){this.tickRest(delta,caps);}else{const oldX=this.player.x,oldY=this.player.y;this.player.loaded=this.haulingWood();this.player.move(v,delta,(x,y)=>this.hutRoom?hutBlocked(x,y,this.hutRoom.building):(this.wild.region===4&&this.villageCollision(x,y))||(this.wild.region===RIVERHAVEN&&villageBlocked(x,y))||(this.wild.region===10&&Math.abs(x-180)<20&&Math.abs(y-260)>22)||frontierBlocked(this.wild.region,x,y)||this.trees.some(t=>t.active&&t.kind!=='food'&&Phaser.Math.Distance.Between(x,y,t.x,t.y)<(t.kind==='wood'?8:11)),this.wild.region===4&&!this.hutRoom?{left:16,right:704,top:100,bottom:937}:undefined,(1+this.mealPower('movement')+(this.combatSheet().stats.movement??0))*this.director.pace,this.director.fighter.blocking);this.playFrontierStep(Math.hypot(this.player.x-oldX,this.player.y-oldY));}if(this.hutRoom)this.player.setDepth(2001);}this.travel(delta);if(this.deathOverlay)return;this.updateCombat(delta);if(this.deathOverlay)return;if(!this.menu){if(!this.combatPaused)this.updateEnemy(delta);if(this.deathOverlay)return;if(this.wild.hunger>=25&&this.wild.thirst>=25&&!this.inCombat()&&!(this.resting&&this.hutRoom)){this.regen+=delta;if(this.regen>=(this.wild.region===4?5000:15000)){this.regen=0;this.wild.health=Math.min(caps.health,this.wild.health+1);}}else this.regen=0;if(this.held&&this.enemyInRange())this.act();this.tickHeldGathering();}const touch=this.responsive.touchControls();this.joystick.setVisible(touch&&!this.menu);this.action.setVisible(false);const camp=this.nearCamp(),tree=this.nearTree();this.tickVillageProduction(delta);this.quest.setText(this.wild.region!==4?`HP ${Math.ceil(this.wild.health)} • Food ${Math.ceil(this.wild.hunger)} • Thirst ${Math.ceil(this.wild.thirst)}`:!this.story.data.fire?`Build a hut • Campfire ${Math.min(10,this.camp.storage.wood)}/10 wood`:!this.story.data.huts?`Build a hut • ${Math.min(25,this.camp.storage.wood)}/25 wood`:this.story.objective(this.player.pickaxeLevel,this.camp.storage,this.camp.workers,this.camp.built));this.hud.setText('WOOD     STONE     IRON     FOOD\n'+resources.map(r=>`${this.player.inventory[r]}/${this.camp.storage[r]}`).join('       '));const ready=!!tree&&this.unlocked(tree);const context=this.contextAction();this.action.setText(context).setAlpha(context==='—'?.4:1);this.upgrade.setVisible(false);this.hint.setPosition(this.scale.width/2,90).setVisible(isMobileLayout()&&(this.time.now<this.noticeUntil||this.saveFailed)).setText(this.time.now<this.noticeUntil?this.notice:this.saveFailed?'Saving unavailable':'');if(!this.menu){this.advanceQuest();if(!this.menu&&this.wild.region===4)this.tutorial();}this.observeNarrativeMilestones();this.presentReaction();const qi=this.questInfo(),q=this.wild.quest??0, nextCampaign=this.campaignInfo().find((_,i)=>!(this.wild.campaignDone??[]).includes(i));const questName=q<10?qi.names[q]:nextCampaign?.name??'Campaign complete',questGoal=(q<10?qi.goals[q]:nextCampaign?.goal??'')+(this.wild.region===4&&this.story.data.fire&&!this.story.data.urga?' • '+(this.story.data.huts?'Find Urga west of the fire • '+urgaCost.wood+' stored wood to recruit':'Build a hut to welcome Urga near the fire'):'');this.quest.setText(questName+' • '+questGoal);this.playerBar?.update(this.player,this.wild.health,caps.health,0x78cf52);this.titleText.setVisible(false);this.hud.setVisible(false);this.quest.setVisible(false);this.responsive.updateHud(questName,questGoal,this.player.inventory.food,this.wild.water??0,!!this.menu,this.regionDisplayName(),resources.map(r=>`${r.toUpperCase()} ${this.player.inventory[r]}/${this.camp.storage[r]}`),` ${timeLabel}${meal?' · Meal '+mealSeconds+'s':''}${this.inCombat()?" · ⚔ Combat":""} · HP ${Math.ceil(this.wild.health)} · STA ${Math.ceil(this.wild.stamina??100)} · Food ${Math.ceil(this.wild.hunger)} · Water ${Math.ceil(this.wild.thirst)}`,this.action.text,this.wild.region===4,this.hasChest(),this.wild.gold??0,[caps.health,caps.stamina]);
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
