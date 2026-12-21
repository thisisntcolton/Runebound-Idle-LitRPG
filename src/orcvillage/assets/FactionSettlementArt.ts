import type Phaser from 'phaser';
import {factions,factionSettlements} from '../data-factions';
import {frontierBlocked} from '../data-frontier';
import {siteContent} from '../systems/FactionContent';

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
  const {definition,layout,civilians}=siteContent(site.id);
  const shelter=definition.tier>=3?'hut3':site.faction==='ogres'?'ruins':definition.defeatAllowed?'hut':'market';
  const project=([column,row]:readonly number[])=>({x:x+(column-10)*3,y:y+(row-9)*2});
  for(const [index,obstacle] of layout.obstacles.slice(0,2).entries()){
   const [left,top,width,height]=obstacle.rect,point=project([left+width/2,top+height/2]);
   if(!frontierBlocked(region,point.x,point.y))objects.push(scene.add.image(point.x,point.y,index===0?shelter:'hut')
    .setScale(definition.tier>=3?.54:.43).setOrigin(.5,1).setDepth(point.y));
  }
  const cache=project(layout.points.find(point=>point.tag==='stockpile')?.at??[7,12]);
  if(!frontierBlocked(region,cache.x,cache.y))objects.push(scene.add.image(cache.x,cache.y,'chest').setScale(.48).setOrigin(.5,1).setDepth(cache.y));
  if(civilians&&scene.textures.exists('npc')){
   const entry=project(layout.entry);
   if(!frontierBlocked(region,entry.x,entry.y))objects.push(scene.add.sprite(entry.x,entry.y,'npc',site.faction==='humans'?0:67).setDisplaySize(20,20)
    .setOrigin(.5,1).setDepth(entry.y));
  }
 }
 return objects;
}
