import Phaser from 'phaser';
type Decoration={x:number;y:number;key:string;scale:number;alpha?:number};
/** Cosmetic placements do not replace harvest nodes or change their saved coordinates. */
const scenes:Record<number,Decoration[]>={
 0:[{x:45,y:175,key:'stone',scale:.65},{x:300,y:220,key:'iron',scale:.55},{x:65,y:405,key:'stone',scale:.9},{x:300,y:390,key:'stone',scale:.7}],
 2:[{x:75,y:170,key:'barrel',scale:.65},{x:275,y:180,key:'hut2',scale:.5},{x:65,y:400,key:'barrel',scale:.5}],
 3:[{x:70,y:170,key:'tree2',scale:.8},{x:300,y:190,key:'tree',scale:.9},{x:55,y:405,key:'food',scale:.6},{x:300,y:390,key:'food',scale:.6}],
 5:[{x:50,y:190,key:'tree2',scale:.9},{x:310,y:360,key:'tree',scale:.7},{x:65,y:370,key:'stump',scale:.7}],
 6:[{x:55,y:170,key:'ruins',scale:.6},{x:290,y:175,key:'stone',scale:.75},{x:70,y:400,key:'iron',scale:.65},{x:300,y:395,key:'barrel',scale:.5}],
 7:[{x:45,y:165,key:'tree2',scale:1.1},{x:300,y:170,key:'tree',scale:1},{x:50,y:405,key:'tree',scale:1},{x:300,y:405,key:'tree2',scale:.9}],
 8:[{x:60,y:175,key:'hut2',scale:.55},{x:300,y:180,key:'barrel',scale:.65},{x:60,y:395,key:'barrel',scale:.65},{x:300,y:390,key:'hut',scale:.45}],
 10:[{x:60,y:175,key:'tree2',scale:.85,alpha:.75},{x:300,y:175,key:'tree',scale:.75,alpha:.75},{x:55,y:405,key:'food',scale:.55},{x:300,y:395,key:'tree2',scale:.8,alpha:.7}]
};
export function zoneDecorations(scene:Phaser.Scene,region:number):Phaser.GameObjects.GameObject[]{
 const result:Phaser.GameObjects.GameObject[]=[];
 for(const d of scenes[region]??[]){const shadow=scene.add.ellipse(d.x,d.y,26,7,0x10150c,.25).setDepth(d.y-1);const sprite=scene.add.image(d.x,d.y,d.key).setOrigin(.5,1).setScale(d.scale).setAlpha(d.alpha??1).setDepth(d.y);result.push(shadow,sprite);if(d.key==='tree'||d.key==='tree2')scene.tweens.add({targets:sprite,angle:1.2,duration:1800+(d.x%4)*170,yoyo:true,repeat:-1});}
 if(region===5||region===9||region===10){for(let i=0;i<4;i++){const x=region===9?315:180,y=125+i*90;const ripple=scene.add.rectangle(x,y,13,2,0xb1ded5,.45).setDepth(4);result.push(ripple);scene.tweens.add({targets:ripple,x:x+9,alpha:.08,duration:1200+i*220,yoyo:true,repeat:-1});}}
 return result;
}
