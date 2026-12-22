import {deepIronwood} from '../data-deep-ironwood';
import Phaser from 'phaser';
/** Seeded, cached pixel terrain. No per-frame drawing or collision changes. */
export function paintTerrain(scene:Phaser.Scene,region:number){
 const key=`blackroot-ground-${region}`;
 if(!scene.textures.exists(key)){
  const tex=scene.textures.createCanvas(key,360,445)!;const c=tex.context;
  const rng=new Phaser.Math.RandomDataGenerator(['blackroot-v8',String(region)]);
  const rocky=region===0||region===6;
  const palettes:Record<number,string[]>={0:['#53534b','#67665b','#7b7869','#464942'],1:['#334c30','#415d35','#536b3b','#2b432b'],2:['#594a34','#695139','#765940','#493d2c'],3:['#61723b','#718447','#829355','#506a38'],4:['#465b32','#52683a','#607541','#3b502e'],5:['#527044','#66814e','#718b53','#466442'],6:['#3e4841','#505a50','#5f6658','#333d38'],7:['#35472d','#435631','#52623a','#2b3b29'],8:['#514532','#62513a','#705b3f','#403a2d'],9:['#536b3b','#617a42','#71864a','#425b31'],10:['#354f43','#405d4a','#516a4e','#293f37']};const colors=palettes[region]??palettes[4];
  for(let y=0;y<445;y+=4)for(let x=0;x<360;x+=4){c.fillStyle=colors[rng.between(0,3)];c.fillRect(x,y,4,4);}
  for(let i=0;i<1900;i++){const x=rng.between(0,359),y=rng.between(0,444);c.fillStyle=i%3===0?'#849253':'#34492c';c.fillRect(x,y,2,1);if(i%5===0)c.fillRect(x+1,y-2,1,3);}
  if(region!==1&&region!==4&&region!==5&&region!==9){
   c.lineCap='round';c.beginPath();c.moveTo(0,195);c.bezierCurveTo(70,185,115,210,180,195);
   c.bezierCurveTo(245,175,295,205,360,195);c.moveTo(180,35);c.bezierCurveTo(160,115,200,155,180,195);
   c.bezierCurveTo(160,270,205,330,180,427);
   if(region===2){c.strokeStyle='#685741';c.lineWidth=24;c.stroke();}
   c.strokeStyle=rocky?'#777461':'#82734d';c.lineWidth=18;c.stroke();
   if(region===2){
    const grit=new Phaser.Math.RandomDataGenerator(['goblin-road']);
    c.lineWidth=15;
    for(let i=0;i<420;i++){
     const x=grit.between(0,359),y=grit.between(30,425);
     if(!c.isPointInStroke(x,y))continue;
     c.fillStyle=i%3?'#918157':'#726345';c.fillRect(x,y,2,1);
    }
   }
  }
  if(region===1){c.lineCap='round';c.lineJoin='round';c.strokeStyle='#817349';c.lineWidth=19;for(const link of deepIronwood.links){const a=deepIronwood.points.find(p=>p.id===link.a)!,b=deepIronwood.points.find(p=>p.id===link.b)!;c.beginPath();c.moveTo(a.x,a.y-65);c.lineTo(b.x,b.y-65);c.stroke();}c.strokeStyle='#9b8b5b';c.lineWidth=13;for(const link of deepIronwood.links){const a=deepIronwood.points.find(p=>p.id===link.a)!,b=deepIronwood.points.find(p=>p.id===link.b)!;c.beginPath();c.moveTo(a.x,a.y-65);c.lineTo(b.x,b.y-65);c.stroke();}}
  if(region===4){for(let y=50;y<380;y+=2){const center=180+Math.round(Math.sin(y/35)*5);const w=y<145?Math.round(48+18*Math.sin(y/45)):20;c.fillStyle='#80714c';c.fillRect(center-w,y,w*2,2);for(let i=0;i<12;i++){c.fillStyle=i%2?'#a18b5b':'#695d40';c.fillRect(center+rng.between(-w,w-2),y,2,1);}}}
  if(region===5||region===10){for(let y=0;y<445;y+=2){const x=180+Math.round(Math.sin(y/35)*3);c.fillStyle='#93865c';c.fillRect(x-32,y,64,2);c.fillStyle='#345f69';c.fillRect(x-27,y,54,2);c.fillStyle='#467d86';c.fillRect(x-23,y,46,2);if(y%8===0){c.fillStyle='#79a7a2';c.fillRect(x+rng.between(-20,10),y,8,1);}}}
  for(let i=0;i<95;i++){const x=rng.between(4,355),y=rng.between(4,440);if((region===4||region===5)&&Math.abs(x-180)<55)continue;c.fillStyle='#293d29';c.fillRect(x-2,y+2,6,2);c.fillStyle=i%4===0?'#b9a06d':'#768b4a';c.fillRect(x,y,3,2);if(i%4===0){c.fillStyle='#e1c58b';c.fillRect(x+1,y-1,1,2);}}
  tex.refresh();
 }
 return scene.add.image(0,65,key).setOrigin(0).setDepth(region===4?0:1);
}
