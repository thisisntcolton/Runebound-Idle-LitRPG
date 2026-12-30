import Phaser from 'phaser';
import type {AnimatedActor} from './AnimatedActor';
import {livingTexture} from '../data-actor-motion';
import type {Progression} from '../systems/Progression';
import {broken} from '../systems/Durability';

const sheets={
 swordBody:'gruk-sword-body-only',
 guardBody:'gruk-guard-body-only',
 sword:'gruk-sword-weapon',
 shield:'gruk-guard-shield',
 swordHood:'gruk-sword-helmet',
 guardHood:'gruk-guard-helmet',
} as const;
type Sheet=keyof typeof sheets;
// Batch 001 has not been approved. Add all six keys after the reference-sheet review.
const approved:readonly Sheet[]=[];
const all=Object.keys(sheets) as Sheet[];
const complete=()=>all.every(id=>approved.includes(id));
const key=(id:Sheet)=>'gruk-equipment-'+sheets[id];
const width=64,height=72;

export function preloadGrukEquipment(scene:Phaser.Scene){
 if(!complete())return;
 const base=import.meta.env.BASE_URL+'assets/blackroot/living/gruk/overlays/';
 for(const id of all)scene.load.spritesheet(key(id),base+sheets[id]+'.png',{frameWidth:width,frameHeight:height});
}

export function installGrukEquipment(scene:Phaser.Scene,actor:AnimatedActor,progress:()=>Progression,guarding:()=>boolean){
 if(!complete())return;
 // Activate atomically: no gearless replacement body if any layer is missing or malformed.
 for(const id of all){
  if(!scene.textures.exists(key(id)))return;
  const texture=scene.textures.get(key(id)),source=texture.getSourceImage();
  if(source.width!==width*4||source.height!==height*4||texture.frameTotal!==17)return;
  for(let i=0;i<16;i++){
   const frame=texture.get(String(i));
   if(frame.name!==String(i)||frame.realWidth!==width||frame.realHeight!==height)return;
  }
 }
 for(const id of all)scene.textures.get(key(id)).setFilter(Phaser.Textures.FilterMode.NEAREST);

 const swordBody=key('swordBody'),guardBody=key('guardBody'),north={12:'behind',13:'behind',14:'behind',15:'behind'} as const;
 actor.setEquipmentLayer('weapon',{clips:{[swordBody]:{texture:key('sword'),side:'front',frameSides:north}}});
 actor.setEquipmentLayer('shield',{clips:{[guardBody]:{texture:key('shield'),side:'front',frameSides:north}}});
 actor.setEquipmentLayer('helmet',{
  visible:()=>progress().equipped.head==='hood',
  clips:{[swordBody]:{texture:key('swordHood'),side:'front'},[guardBody]:{texture:key('guardHood'),side:'front'}},
 });
 const attack=livingTexture('gruk','axe-attack'),idle=livingTexture('gruk','idle');
 const swordPose={texture:swordBody,pivot:[32,64]} as const,guardPose={texture:guardBody,pivot:[32,64]} as const;
 actor.setEquipmentBody(texture=>{
  const {equipped:gear,combat}=progress();
  // Do not make an equipped but unsupported head item look like the pilot hood or bare head.
  if(gear.head&&gear.head!=='hood')return;
  if(texture===attack&&gear.weapon==='sword'&&!broken(combat,'sword'))return swordPose;
  if(texture===idle&&guarding()&&gear.offhand==='shield'&&!broken(combat,'shield'))return guardPose;
 });
}
