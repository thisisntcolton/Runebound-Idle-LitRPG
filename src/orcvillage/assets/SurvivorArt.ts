import Phaser from 'phaser';
import {survivorArtRoles} from '../data-survivor-art';

const base=import.meta.env.BASE_URL+'assets/blackroot/beyond/survivors/';
const manifestKey='blackroot-survivor-manifest';
type Pose='idle'|'walk_proxy'|'work_proxy'|'interact_proxy';
type RoleArt={role:string;sprite:string;portrait:string;sheet:string;frameWidth:number;frameHeight:number;
 origin:[number,number];animations:Record<Pose,number[]>};
type Manifest={assets:RoleArt[];props:string[]};
const usedRoles=new Set<string>(Object.values(survivorArtRoles).filter(role=>role!==undefined));
const usedProps=new Set(['workbench','cookfire','farm-plot','lumberyard','mine-setup','fish-rack','alchemy-table','tannery']);
const poseKey=(role:string,pose:Pose)=>'survivor-'+role+'-'+pose;
const sheetKey=(role:string)=>'survivor-'+role+'-motion';
const spriteKey=(role:string)=>'survivor-'+role+'-still';
const propKey=(prop:string)=>'survivor-prop-'+prop;
const poses:Record<Pose,{frameRate:number;repeat:number}>={
 idle:{frameRate:3,repeat:-1},walk_proxy:{frameRate:7,repeat:-1},
 work_proxy:{frameRate:5,repeat:-1},interact_proxy:{frameRate:8,repeat:0},
};
const manifest=(scene:Phaser.Scene):Manifest|undefined=>scene.cache.json.get(manifestKey);

export function preloadSurvivorArt(scene:Phaser.Scene){
 scene.load.once('filecomplete-json-'+manifestKey,(_key:string,_type:string,data:Manifest)=>{
  for(const art of data.assets){
   if(!usedRoles.has(art.role))continue;
   scene.load.image(spriteKey(art.role),base+art.sprite);
   scene.load.spritesheet(sheetKey(art.role),base+art.sheet,{frameWidth:art.frameWidth,frameHeight:art.frameHeight});
  }
  for(const prop of data.props)if(usedProps.has(prop))scene.load.image(propKey(prop),base+'prop-'+prop+'.png');
 });
 scene.load.json(manifestKey,base+'manifest.json');
}

export function createSurvivorAnimations(scene:Phaser.Scene){
 const data=manifest(scene);
 if(!data)return;
 for(const art of data.assets){
  if(!usedRoles.has(art.role))continue;
  const texture=sheetKey(art.role),still=spriteKey(art.role);
  if(scene.textures.exists(still))scene.textures.get(still).setFilter(Phaser.Textures.FilterMode.NEAREST);
  if(!scene.textures.exists(texture))continue;
  scene.textures.get(texture).setFilter(Phaser.Textures.FilterMode.NEAREST);
  for(const pose of Object.keys(poses) as Pose[]){
   const key=poseKey(art.role,pose);
   if(!scene.anims.exists(key))scene.anims.create({
    key,frames:scene.anims.generateFrameNumbers(texture,{frames:art.animations[pose]}),...poses[pose],
   });
  }
 }
 for(const prop of usedProps)if(scene.textures.exists(propKey(prop)))scene.textures.get(propKey(prop)).setFilter(Phaser.Textures.FilterMode.NEAREST);
}

function artFor(scene:Phaser.Scene,id:number){
 const role=survivorArtRoles[id];
 return role?manifest(scene)?.assets.find(art=>art.role===role):undefined;
}

export function survivorPortrait(scene:Phaser.Scene,id:number){
 const art=artFor(scene,id);
 return art?base+art.portrait:undefined;
}

export function addSurvivorSprite(scene:Phaser.Scene,id:number,x:number,y:number){
 const art=artFor(scene,id);
 if(!art)return;
 const sheet=sheetKey(art.role),still=spriteKey(art.role);
 const animated=scene.textures.exists(sheet);
 if(!animated&&!scene.textures.exists(still))return;
 const actor=scene.add.sprite(x,y,animated?sheet:still,animated?0:undefined).setOrigin(...art.origin).setScale(.38).setDepth(y);
 playSurvivorPose(actor,id,'idle');
 return actor;
}

export function playSurvivorPose(sprite:Phaser.GameObjects.Sprite,id:number,pose:Pose){
 const role=survivorArtRoles[id];
 if(!role||sprite.texture.key!==sheetKey(role))return;
 const key=poseKey(role,pose);
 if(!sprite.scene.anims.exists(key))return;
 if(pose==='interact_proxy'){
  if(sprite.anims.isPlaying&&sprite.anims.currentAnim?.key===key)return;
  sprite.play(key).chain(poseKey(role,'idle'));
 }else sprite.play(key,true);
}

export function addWorkstationProp(scene:Phaser.Scene,prop:string,x:number,y:number,scale=.24){
 const texture=propKey(prop);
 if(!scene.textures.exists(texture))return;
 const image=scene.add.image(x,y,texture).setOrigin(.5,109/112).setScale(scale).setDepth(y);
 // These cutouts include a detached stroke above the useful illustration.
 const top=prop==='workbench'?40:prop==='cookfire'?29:0;
 if(top)image.setCrop(0,top,112,109-top);
 return image;
}
