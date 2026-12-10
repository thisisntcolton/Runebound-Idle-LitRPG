import Phaser from 'phaser';
import type {FrontierRegion} from '../data-frontier';
import type {EnvironmentalSound} from '../systems/AmbientAudio';

const base = import.meta.env.BASE_URL+'assets/blackroot/beyond/environment/';
const manifestKey = 'frontier-environment-manifest';
interface Entry {
 name:string;
 path:string;
 kind:'prop'|'tile'|'animation'|'audio';
 origin?:[number,number];
 frameWidth?:number;
 frameHeight?:number;
 frames?:number;
 fps?:number;
}
const manifest = (scene:Phaser.Scene):Entry[]=>scene.cache.json.get(manifestKey)??[];
export const environmentTexture=(name:string)=>'frontier-env-'+name;
const audioKey=(name:string)=>'frontier-env-audio-'+name;

type Spot=readonly [x:number,y:number,art:string,scale:number];
export const frontierProps:Record<FrontierRegion,readonly Spot[]>={
 3:[[70,151,'hut',.37],[66,174,'campfire',.65],[132,128,'stone',.45],[300,211,'barrel',.47],
    [147,171,'yellow-flowers',.54],[228,269,'purple-flowers',.55],[287,322,'pink-reeds',.55],
    [202,361,'pink-reeds',.53],[284,387,'blue-flowers',.62],[184,296,'signpost',.6],
    [39,341,'blue-flowers',.56],[307,115,'tree2',.73]],
 5:[[290,133,'ruins',.48],[106,149,'tree2',.55],[87,387,'stone',.53],
    [125,241,'signpost',.55],[222,285,'lantern-post',.62],[216,394,'pink-reeds',.64],
    [143,322,'pink-reeds',.52],[127,170,'blue-flowers',.48],[278,163,'logs',.58]],
 6:[[273,295,'ruins',.64],[101,189,'ruins',.44],[248,440,'barrel',.47],
    [298,324,'rune-stone',.6],[114,427,'well',.58],[63,216,'vine',.53],
    [306,407,'vine',.53],[125,288,'blue-crystal',.53],[283,471,'pale-mushrooms',.54]],
 7:[[71,345,'hut2',.48],[284,156,'ruins',.37],[249,361,'logs',.73],
    [318,446,'tree2',.85],[38,434,'tree',.76],[64,381,'campfire',.63],
    [278,174,'rune-stone',.59],[60,222,'red-mushrooms',.56],
    [146,389,'pale-mushrooms',.53],[288,351,'vine',.56],[155,194,'grass-tuft',.58],
    [238,466,'stump',.58]],
};
export const environmentNodeArt:Readonly<Record<string,string>>={
 blackberry:'berry-bush',blueberry:'berry-bush',raspberry:'berry-bush',elderberry:'berry-bush',
 wildflower:'yellow-flowers',yarrow:'purple-flowers',fiber:'grass-tuft',reeds:'pink-reeds',
 'copper-ore':'copper-crystal',quartz:'blue-crystal',resin:'logs',
 chanterelle:'orange-mushrooms',morel:'pale-mushrooms','button-mushroom':'pale-mushrooms',glowcap:'red-mushrooms',
 'wild-garlic':'blue-flowers','ghost-fern':'grass-tuft',
};
const activeProps=new Set([...Object.values(frontierProps).flatMap(spots=>spots.map(spot=>spot[2])),...Object.values(environmentNodeArt)]);

export function preloadFrontierEnvironment(scene:Phaser.Scene) {
 scene.load.once('filecomplete-json-'+manifestKey, (_key:string,_type:string,assets:Entry[])=>{
  for(const entry of assets){
   const url=base+entry.path.slice(entry.path.lastIndexOf('/')+1);
   const key=environmentTexture(entry.name);
   switch(entry.kind){
    case 'audio':scene.load.audio(audioKey(entry.name),url);break;
    case 'animation':scene.load.spritesheet(key,url,{frameWidth:entry.frameWidth!,frameHeight:entry.frameHeight!});break;
    case 'tile':scene.load.image(key,url);break;
    case 'prop':if(activeProps.has(entry.name))scene.load.image(key,url);break;
   }
  }
 });
 scene.load.json(manifestKey,base+'manifest.json');
}

export function createFrontierEffects(scene:Phaser.Scene) {
 for(const entry of manifest(scene)){
  if(entry.kind==='audio')continue;
  const key=environmentTexture(entry.name);
  if(!scene.textures.exists(key))continue;
  scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
  if(entry.kind==='animation'&&!scene.anims.exists(key)){
   const frames=scene.anims.generateFrameNumbers(key,{start:0,end:entry.frames!-1});
   scene.anims.create({key,frames,frameRate:entry.fps,repeat:-1});
  }
 }
}

export function environmentOrigin(scene:Phaser.Scene,name:string):[number,number] {
 return manifest(scene).find(entry=>entry.kind==='prop'&&entry.name===name)?.origin??[.5,1];
}

export function playEnvironmentEffect(scene:Phaser.Scene,name:string,x:number,y:number) {
 const key=environmentTexture(name);
 if(!scene.anims.exists(key))return;
 return scene.add.sprite(x,y,key,0).play(key);
}

const soundSites:Record<FrontierRegion,readonly [name:string,x:number,y:number,radius:number,volume:number][]>={
 3:[['campfire',66,174,82,.42]],
 5:[['waterfall',188,134,112,.48]],
 6:[['forest-wind',299,324,78,.21]],
 7:[['campfire',64,381,76,.34],['forest-wind',268,175,110,.37]],
};
export function frontierEnvironmentalSounds(scene:Phaser.Scene,region:number):EnvironmentalSound[] {
 const sites=soundSites[region as FrontierRegion]??[];
 return sites.flatMap(([name,x,y,radius,volume])=>{
  const buffer:unknown=scene.cache.audio.get(audioKey(name));
  return typeof AudioBuffer!=='undefined'&&buffer instanceof AudioBuffer?[{buffer,x,y,radius,volume}]:[];
 });
}
