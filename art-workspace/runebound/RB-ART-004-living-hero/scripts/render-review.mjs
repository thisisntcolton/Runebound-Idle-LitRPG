import fs from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {renderHero,CLIPS,CLASS_IDS,CELL} from '../runtime/hero-rig.mjs';
import {defaultLook,OPTIONS} from '../reference/appearance.mjs';
const sharp=createRequire(import.meta.url)('sharp');const root=dirname(dirname(fileURLToPath(import.meta.url)));
const imgs=new Map();
function inline(svg){return svg.replace(/href="runtime\/([^"]+)"/g,(_,f)=>{if(!imgs.has(f))imgs.set(f,fs.readFileSync(join(root,'runtime',f)).toString('base64'));return 'href="data:image/png;base64,'+imgs.get(f)+'"'})}
async function frame(config,scale=1){const r=renderHero({...config,assetBase:''}),svg=inline(r.svg).replace('<svg xmlns=', '<svg width="'+CELL[0]*scale+'" height="'+CELL[1]*scale+'" xmlns=');return sharp(Buffer.from(svg)).png().toBuffer()}
const preview=join(root,'previews');const scenarios=[{classId:'rogue',clip:'idle',phase:0,weapon:{id:'iron_weapon'}},{classId:'paladin',clip:'attack',phase:.58,weapon:{id:'starfall_weapon'},look:{face:2,skin:6,hair:2,hairCol:5,eyes:4,eyeCol:4,brows:2,mouth:1,beard:3,mark:1,build:2,cloth:3}},{classId:'necromancer',clip:'cast',phase:.6,weapon:{id:'lantern-staff',candidate:'lantern-staff'},look:{face:4,skin:9,hair:5,hairCol:6,eyes:1,eyeCol:6,brows:0,mouth:2,beard:0,mark:4,build:0,cloth:5}},{classId:'ranger',clip:'ranged',phase:.65,weapon:{id:'bow',candidate:'bow'},look:{skin:4,hair:3,hairCol:8,face:1,eyes:2,eyeCol:3,brows:1,mouth:1,beard:0,mark:2,build:1,cloth:2}},{classId:'warden',clip:'guard',phase:.46,weapon:{id:'vulkan_hammer'},look:{skin:7,hair:8,face:2,beard:4,build:2,cloth:1}},{classId:'druid',clip:'defeat',phase:1,weapon:{id:'unknown',icon:'⚒️'},look:{skin:8,hair:4,hairCol:4,build:0,cloth:10,mark:3}}];
for(let i=0;i<scenarios.length;i++)fs.writeFileSync(join(preview,'review-'+i+'.png'),await frame({...scenarios[i],allowCandidateWeapons:true},2));
// 13 wardrobe references and 10 animation contact poses
async function grid(name,configs,cols){const frames=await Promise.all(configs.map(x=>frame(x,1)));let w=CELL[0]*cols,h=CELL[1]*Math.ceil(configs.length/cols);const composed=await sharp({create:{width:w,height:h,channels:4,background:'#28242d'}}).composite(frames.map((input,i)=>({input,left:(i%cols)*CELL[0],top:Math.floor(i/cols)*CELL[1]}))).webp({quality:92}).toBuffer();fs.writeFileSync(join(preview,name+'.webp'),composed);}
await grid('all-class-wardrobes',CLASS_IDS.map((classId,i)=>({classId,look:{...defaultLook(),skin:i%12,hair:i%10,hairCol:i%12,cloth:i%12,build:i%3}})),5);
await grid('all-animations',Object.entries(CLIPS).flatMap(([clip,c])=>c.keys.map(k=>({classId:'ranger',clip,phase:k.t,weapon:{id:'iron_weapon'},look:{...defaultLook(),hair:2,skin:4,cloth:8,build:1}}))),6);
// Render a 10fps authored-clip GIF: use sampled frames, not existing actor motion.
const g=join(preview,'motion-frames');fs.mkdirSync(g,{recursive:true});const clips=['idle','approach','attack','guard','cast','hurt','defeat'];const names=[];let i=0;
for(const clip of clips){for(let j=0;j<8;j++){const dst=join(g,String(i++).padStart(3,'0')+'.png');fs.writeFileSync(dst,await frame({classId:'paladin',look:{...defaultLook(),skin:6,hair:4,hairCol:5,cloth:3,build:2,beard:3},clip,phase:j/7,weapon:{id:'iron_weapon'}}));names.push(dst);}}
execFileSync('magick',['-delay','9','-loop','0',...names,'-background','#28242d','-alpha','remove','-alpha','off','-layers','Optimize',join(preview,'paladin-rig-motion.gif')]);fs.rmSync(g,{recursive:true,force:true});
console.log(JSON.stringify({renderer:'sharp/librsvg (rasterized actual SVG output)',scenarios:scenarios.length,classes:CLASS_IDS.length,clips:Object.keys(CLIPS).length,animatedPreviewFrames:i}));
