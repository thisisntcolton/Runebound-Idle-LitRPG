import Phaser from 'phaser';

const base = import.meta.env.BASE_URL + 'assets/blackroot/beyond/';
const manifestKey = 'blackroot-beyond-manifest';
type Pose = 'idle'|'walk'|'attack';
interface CreatureArt {
 name:string;
 frameWidth:number;
 frameHeight:number;
 origin:[number,number];
 frames:number;
 path:string;
}
const aliases:Readonly<Record<string,string>> = {
 'meadow-deer':'deer',
 'copperback':'copperback-guardian',
};
// These encounters already have articulated movement and attack animations.
const keepLegacyAnimation = new Set(['rabbit','goblin-scout']);
const artName = (id:string) => aliases[id] ?? id;
const textureKey = (name:string) => 'beyond-creature-'+name;
const entries = (scene:Phaser.Scene):CreatureArt[] => (scene.cache.json.get(manifestKey) as CreatureArt[]|undefined) ?? [];

export function preloadBeyondArt(scene:Phaser.Scene) {
 scene.load.once('filecomplete-json-'+manifestKey, (_key:string,_type:string,data:CreatureArt[])=>{
  for (const art of data) {
   if (keepLegacyAnimation.has(art.name)) continue;
   const path=art.path.replace(/\.png$/,'-motion.png');
   scene.load.spritesheet(textureKey(art.name),base+path,{frameWidth:art.frameWidth,frameHeight:art.frameHeight});
  }
 });
 scene.load.json(manifestKey,base+'manifest.json');
}

export function createBeyondAnimations(scene:Phaser.Scene) {
 for (const art of entries(scene)) {
  const texture=textureKey(art.name);
  if (!scene.textures.exists(texture)) continue;
  scene.textures.get(texture).setFilter(Phaser.Textures.FilterMode.NEAREST);
  for (const [pose,row,frameRate,repeat] of [['idle',0,4,-1],['walk',1,8,-1],['attack',2,10,0]] as const) {
   const key=texture+'-'+pose;
   const start=row*art.frames,end=start+art.frames-1;
   if (!scene.anims.exists(key)) scene.anims.create({key,frames:scene.anims.generateFrameNumbers(texture,{start,end}),frameRate,repeat});
  }
 }
}

export function beyondCreatureArt(scene:Phaser.Scene,id:string) {
 const name=artName(id),texture=textureKey(name);
 if (!scene.textures.exists(texture)) return;
 const art=entries(scene).find(item=>item.name===name);
 if (art) return {texture,origin:art.origin,scale:art.frameWidth===96?.76:.56};
}

export function playBeyondPose(sprite:Phaser.GameObjects.Sprite,pose:Pose,texture=sprite.texture.key) {
 if (!texture.startsWith('beyond-creature-')) return false;
 sprite.play(texture+'-'+pose,true);
 return true;
}

export function beyondPortrait(scene:Phaser.Scene,id:string) {
 const art=entries(scene).find(item=>item.name===artName(id));
 return art && base+art.path;
}
