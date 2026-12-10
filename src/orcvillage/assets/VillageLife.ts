import Phaser from 'phaser';
import type {Building,Stock} from '../systems/Economy';
import type {Recruit} from '../systems/Progression';
import {survivorArtRoles} from '../data-survivor-art';
import {villageFeatures} from '../systems/VillageDistricts';
import {villageCommons,villageProductionPlots} from '../systems/VillageLayout';
import {addSurvivorSprite,addWorkstationProp,playSurvivorPose} from './SurvivorArt';

type Props={visible:boolean;fire:boolean;urga:boolean;hall:number;well:boolean;built:readonly Building[];workers:Stock;recruits:readonly Recruit[]};
const work = [
 {kind:'wood',at:'yard',tint:0xcdbc89},{kind:'stone',at:'quarry',tint:0xc0b2a0},
 {kind:'iron',at:'smith',tint:0xcc9275},{kind:'food',at:'farm',tint:0xb1bd79},
] as const;

/** Scenery and short local work loops. Simulation remains in the existing worker system. */
export class VillageLife {
 private props?:Phaser.GameObjects.Graphics;
 private ambient?:Phaser.GameObjects.Graphics;
 private residents:Phaser.GameObjects.Sprite[]=[];
 private workstations:Phaser.GameObjects.Image[]=[];
 private signature='';
 constructor(private scene:Phaser.Scene) {}

 update(now:number,night:boolean,state:Props){
  const recruited=state.recruits.filter(person=>survivorArtRoles[person.id]);
  const signature=[state.fire,state.urga,state.hall,state.well,...state.built,...Object.values(state.workers),...recruited.map(person=>person.id+':'+person.job)].join('/');
  if(!state.visible){
   this.props?.setVisible(false);this.ambient?.setVisible(false);
   this.residents.forEach(sprite=>sprite.setVisible(false));
   this.workstations.forEach(sprite=>sprite.setVisible(false));
   return;
  }
  if(this.signature!==signature){this.signature=signature;this.refresh(state,recruited);}
  this.props?.setVisible(true);this.ambient?.setVisible(true);
  this.residents.forEach(sprite=>sprite.setVisible(true));
  this.workstations.forEach(sprite=>sprite.setVisible(true));
  const g=this.ambient!.clear();
  if(state.fire){
   this.smoke(g,now,360,393,0);
   if(night)g.fillStyle(0xff9f42,.08).fillEllipse(360,402,73,42).fillStyle(0xffbd61,.15).fillEllipse(360,402,40,25);
  }
  for(const kind of ['smith','mill','hall'] as const){
   if(!state.built.includes(kind))continue;
   const {x,y}=villageProductionPlots[kind];
   this.smoke(g,now,x+12,y-42,kind==='smith'?5:2);
   if(kind==='smith')for(let i=0;i<4;i++){
    const f=((now/350+i/4)%1);
    g.fillStyle(i%2?0xf9a55c:0xffd686,.68*(1-f)).fillRect(x+10+i*3+f*7,y-14-f*16,2,2);
   }
   if(night)g.fillStyle(0xeab16a,.11+Math.sin(now/190)*.018).fillEllipse(x,y+6,45,23);
  }
  if(state.well){
   const {x,y}=villageFeatures.well;
   for(let i=0;i<4;i++){
    const drift=(now/180+i*5)%17;
    g.fillStyle(0x9ebaa3,.5).fillRect(x-10+drift,y-12+i%3*2,4,1);
   }
  }
  for(const [x,y] of [[279,353],[306,495],[231,553],[431,655],[642,617],[62,583]]){
   const sway=Math.sin(now/540+x)*2;
   g.lineStyle(1,0x788d4b,.8).lineBetween(x,y,x+sway,y-5).lineBetween(x+2,y+1,x+3+sway,y-3);
  }
 }

 private refresh(state:Props,recruited:readonly Recruit[]){
  this.destroy();
  const scene=this.scene;
  const g=scene.add.graphics().setDepth(8);
  this.props=g;this.ambient=scene.add.graphics().setDepth(980);
  if(state.well){
   const {x,y}=villageFeatures.well;
   g.fillStyle(0x433b32).fillEllipse(x,y+2,35,20).fillStyle(0x9a8f71).fillEllipse(x,y-4,34,19);
   g.fillStyle(0x567575).fillEllipse(x,y-8,22,13);
   for(const dx of [-16,13])g.fillStyle(0x6c4d31).fillRect(x+dx,y-23,3,22);
   g.fillStyle(0x9e7850).fillRect(x-17,y-23,33,3);
  }
  if(state.hall){
   const {x,y}=villageFeatures.notice;
   g.fillStyle(0x4c3627).fillRect(x-10,y-18,20,12).fillRect(x-8,y-7,2,8).fillRect(x+6,y-7,2,8);
   g.fillStyle(0xc39e64).fillRect(x-7,y-16,7,7).fillRect(x+2,y-15,5,6);
  }
  if(state.urga){
   const {x,y}=villageCommons.urga;
   this.residents.push(this.actor(x,y,0xc79b94));
  }
  const stations:readonly [Building,string,number,number][]= [
   ['yard','workbench',465,313],['mill','lumberyard',543,322],
   ['smith','tannery',520,397],['farm','farm-plot',611,588],['hall','cookfire',385,324],
  ];
  for(const [building,art,x,y] of stations)if(state.built.includes(building)){
   const prop=addWorkstationProp(scene,art,x,y);
   if(prop)this.workstations.push(prop);
  }
  for(const job of work){
   if(!state.workers[job.kind])continue;
   const kind=job.at==='yard'&&state.built.includes('mill')?'mill':job.at;
   if(!state.built.includes(kind))continue;
   const plot=villageProductionPlots[kind];
   const left=plot.x-11,right=plot.x+12,y=plot.y+21;
   const recruit=recruited.find(person=>person.job===job.kind);
   const named=recruit&&addSurvivorSprite(scene,recruit.id,left,y);
   const sprite=named||this.actor(left,y,job.tint);
   this.residents.push(sprite);
   if(named&&recruit){
    playSurvivorPose(named,recruit.id,'work_proxy');
    scene.tweens.add({targets:named,x:right,yoyo:true,repeat:-1,duration:2400,hold:1800,repeatDelay:1500,
     onUpdate:()=>playSurvivorPose(named,recruit.id,named.x-left<1||right-named.x<1?'work_proxy':'walk_proxy')});
   }else scene.tweens.add({targets:sprite,x:right,yoyo:true,repeat:-1,duration:2400,hold:1800,repeatDelay:1500,
    onYoyo:()=>sprite.setFrame(12),onRepeat:()=>sprite.setFrame(20)});
  }
 }

 private actor(x:number,y:number,tint:number){
  return this.scene.add.sprite(x,y,'gruk',4).setOrigin(.5,52/56).setScale(.64).setTint(tint).setDepth(y);
 }
 private smoke(g:Phaser.GameObjects.Graphics,now:number,x:number,y:number,seed:number){
  for(let i=0;i<5;i++){
   const age=(now+i*650+seed*137)%3250/3250;
   g.fillStyle(0xd4c9a9,(1-age)*.23).fillEllipse(x+age*12+Math.sin(age*7+i)*2,y-age*36,3+age*10,3+age*7);
  }
 }
 destroy(){
  this.props?.destroy();this.ambient?.destroy();
  for(const sprite of this.residents){this.scene.tweens.killTweensOf(sprite);sprite.destroy();}
  this.residents=[];
  this.workstations.forEach(prop=>prop.destroy());this.workstations=[];
 }
}
