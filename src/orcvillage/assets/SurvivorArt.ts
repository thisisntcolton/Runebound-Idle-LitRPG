import Phaser from 'phaser';
import {survivorArtRoles} from '../data-survivor-art';

const base=import.meta.env.BASE_URL+'assets/blackroot/beyond/survivors/';
const manifestKey='blackroot-survivor-manifest';
type RoleArt={role:string;portrait:string};
type Manifest={assets:RoleArt[];props:string[]};
const usedProps=new Set(['workbench','cookfire','farm-plot','lumberyard','mine-setup','fish-rack','alchemy-table','tannery']);
const propKey=(prop:string)=>'survivor-prop-'+prop;
const manifest=(scene:Phaser.Scene):Manifest|undefined=>scene.cache.json.get(manifestKey);

export function preloadSurvivorArt(scene:Phaser.Scene){
 scene.load.once('filecomplete-json-'+manifestKey,(_key:string,_type:string,data:Manifest)=>{
  for(const prop of data.props)if(usedProps.has(prop))scene.load.image(propKey(prop),base+'prop-'+prop+'.png');
 });
 scene.load.json(manifestKey,base+'manifest.json');
}

export function filterWorkstationProps(scene:Phaser.Scene){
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

export function addWorkstationProp(scene:Phaser.Scene,prop:string,x:number,y:number,scale=.24){
 const texture=propKey(prop);
 if(!scene.textures.exists(texture))return;
 const image=scene.add.image(x,y,texture).setOrigin(.5,109/112).setScale(scale).setDepth(y);
 // These cutouts include a detached stroke above the useful illustration.
 const top=prop==='workbench'?40:prop==='cookfire'?29:0;
 if(top)image.setCrop(0,top,112,109-top);
 return image;
}
