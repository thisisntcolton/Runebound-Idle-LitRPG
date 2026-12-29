import fs from 'node:fs';import {join} from 'node:path';import {tmpdir} from 'node:os';import {execFileSync} from 'node:child_process';
import {root,raster,CELL,sharp,setGear,defaultLook,CLIPS} from './review-lib.mjs';
const tmp=fs.mkdtempSync(join(tmpdir(),'armory-motion-'));const files=[];let i=0;
try{
 for(const clip of ['idle','approach','attack','guard','hurt','defeat','victory','recover']){
  const frameCount=6;for(let j=0;j<frameCount;j++){const phase=j/(frameCount-1),looks=[{...defaultLook(),skin:5,hair:2,build:2,cloth:4},{...defaultLook(),skin:9,hair:5,hairCol:8,build:0,cloth:7}];let pair=await Promise.all(['plate/starfall','mail/cinderweave'].map((set,k)=>raster({equipment:setGear(set),allowProposedArmor:true,look:looks[k],classId:k?'artisan':'warden',weapon:{id:'iron_weapon'},clip,phase})));
   let file=join(tmp,String(i++).padStart(3,'0')+'.png');await sharp({create:{width:CELL[0]*2,height:CELL[1],channels:4,background:'#29252c'}}).composite(pair.map(({png},x)=>({input:png,left:x*CELL[0],top:0}))).png().toFile(file);files.push(file);
  }
 }
 execFileSync('magick',['-delay','10','-loop','0',...files,'-layers','Optimize',join(root,'previews','plate-mail-motion.gif')]);console.log('Preview:',files.length,'paired frames');
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
