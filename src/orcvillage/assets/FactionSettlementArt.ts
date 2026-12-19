import type Phaser from 'phaser';
import {factions,factionSettlements} from '../data-factions';

export function factionSettlementArt(scene:Phaser.Scene,region:number){
 const objects:Phaser.GameObjects.GameObject[]=[];
 for(const site of factionSettlements){
  if(site.region!==region)continue;
  const {x,y}=site,color=factions[site.faction].color;
  const banner=scene.add.graphics().setDepth(y-8);
  banner.fillStyle(0x33241a).fillRect(x-2,y-26,2,25).fillRect(x-7,y-27,15,2);
  banner.fillStyle(color).fillRect(x-6,y-24,12,12).fillTriangle(x-6,y-12,x+6,y-12,x,y-7);
  banner.lineStyle(1,0xe1cb99).lineBetween(x-3,y-19,x+3,y-19);
  switch(site.faction){
   case 'goblins':banner.lineBetween(x-2,y-21,x,y-15).lineBetween(x,y-15,x+2,y-21);break;
   case 'humans':banner.lineBetween(x-3,y-16,x+3,y-16);break;
   case 'bandits':banner.lineBetween(x-3,y-16,x+3,y-21).lineBetween(x-3,y-21,x+3,y-16);break;
   case 'ironfang':banner.lineBetween(x-3,y-19,x+1,y-15).lineBetween(x+1,y-15,x+3,y-21);break;
   case 'ogres':banner.lineBetween(x-2,y-16,x+2,y-16).lineBetween(x-1,y-22,x+1,y-22);break;
  }
  objects.push(banner);
  if(site.id==='riverhaven'||site.id==='crown-clearing')continue;
  const shelter=site.tier===3?'hut3':site.faction==='ogres'?'ruins':'hut';
  objects.push(scene.add.image(x+18,y-12,shelter).setScale(.47).setOrigin(.5,1).setDepth(y-12),
   scene.add.image(x-17,y+6,'chest').setScale(.52).setOrigin(.5,1).setDepth(y+6));
 }
 return objects;
}
