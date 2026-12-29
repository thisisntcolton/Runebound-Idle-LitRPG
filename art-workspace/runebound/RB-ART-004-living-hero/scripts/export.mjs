import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
const sharp=createRequire(import.meta.url)('sharp');
const root=dirname(dirname(fileURLToPath(import.meta.url))),temp=fs.mkdtempSync(join(tmpdir(),'rb004-'));
const mag=(...a)=>execFileSync('magick',a,{maxBuffer:32*1024*1024});
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const dims=p=>mag('identify','-format','%w %h',p).toString().split(' ').map(Number);
const source=id=>join(root,'source',id+'.webp');
const specs=[
 {id:'body',src:'body-parts',cols:4,rows:4,cell:[128,128],names:['torso','pelvis','upper-arm','forearm','hand','thigh','shin','boot','cape','shoulder-pad','chest-panel','mantle','bracer','knee-pad','pouch','sash']},
 {id:'wardrobes',src:'class-wardrobes',cols:4,rows:4,cell:[128,128],names:['rogue','ranger','mage','priest','artisan','warden','beastmaster','wanderer','paladin','necromancer','shaman','druid','artificer','default','iron-shoulder','embroidered']},
 {id:'weapons',src:'weapon-reference',cols:4,rows:3,cell:[160,112],names:['bronze-blade','iron-blade','steel-blade','mythril-blade','runic-blade','adamant-blade','starfall-blade','unwritten-edge','forgehammer','wyrmslayer-blade','bow','lantern-staff']}
];
const meta={schema:1,pack:'RB-ART-004',sources:[],atlases:{},items:{},weaponCandidates:{bronze_weapon:'bronze-blade',iron_weapon:'iron-blade',steel_weapon:'steel-blade',mythril_weapon:'mythril-blade',runite_weapon:'runic-blade',adamant_weapon:'adamant-blade',starfall_weapon:'starfall-blade',unwritten_edge:'unwritten-edge',vulkan_hammer:'forgehammer',wyrmslayer_blade:'wyrmslayer-blade'},status:'art-only modular rig; candidate weapon variants need owner visual approval'};
function components(p){let o=mag(p,'-alpha','extract','-threshold','50%','-define','connected-components:verbose=true','-connected-components','8','null:').toString();return o.split('\n').map(l=>l.match(/^\s*(\d+): (\d+)x(\d+)\+(\d+)\+(\d+) ([\d.]+),([\d.]+) ([\de+.-]+) srgb\(255,255,255\)/)).filter(Boolean).map(m=>({x:+m[4],y:+m[5],w:+m[2],h:+m[3],cx:+m[6],cy:+m[7],area:+m[8]})).filter(x=>x.area>5000).sort((a,b)=>a.cy-b.cy)}
function bounds(p){const r=mag(p,'-alpha','extract','-threshold','50%','-trim','-format','%wx%h%O','info:').toString().match(/^(\d+)x(\d+)\+(\d+)\+(\d+)$/);if(!r)throw Error('bounds '+p);return [+r[3],+r[4],+r[1],+r[2]]}
try{
 for(const s of specs){let p=source(s.src),[sw,sh]=dims(p),bs=components(p),files=[];
 if(bs.length!==s.names.length)throw Error(s.id+' component count '+bs.length);
 meta.sources.push({file:'source/'+s.src+'.webp',size:[sw,sh],sha256:sha(p),components:bs.length,original:'original generated PNG in Library; compressed alpha-preserving review master'});
 for(let r=0;r<s.rows;r++){let row=bs.slice(r*s.cols,r*s.cols+s.cols).sort((a,b)=>a.cx-b.cx);
 for(let c=0;c<s.cols;c++){const b=row[c],name=s.names[r*s.cols+c],x=Math.max(0,b.x-5),y=Math.max(0,b.y-5),w=Math.min(sw,b.x+b.w+5)-x,h=Math.min(sh,b.y+b.h+5)-y,dst=join(temp,s.id+'-'+name+'.png');
 mag(p,'-crop',w+'x'+h+'+'+x+'+'+y,'+repage','-resize',(s.cell[0]-14)+'x'+(s.cell[1]-14),'-background','none','-gravity','center','-extent',s.cell.join('x'),'PNG32:'+dst);
 const [bx,by,bw,bh]=bounds(dst);if(bx<3||by<3||bx+bw>s.cell[0]-3||by+bh>s.cell[1]-3)throw Error('padding '+name);
 const key=s.id+'/'+name;
 meta.items[key]={atlas:s.id,cellRect:[c*s.cell[0],r*s.cell[1],...s.cell],crop:[c*s.cell[0]+bx-2,r*s.cell[1]+by-2,bw+4,bh+4],sourceRect:[x,y,w,h],opaqueBounds:[bx,by,bw,bh],frameSha256:sha(dst)};
 if(s.id==='weapons'){const f=name==='bow'?.5:name==='forgehammer'?.34:name==='lantern-staff'?.28:.17;meta.items[key].gripUV=[f,.5];meta.items[key].baseAngleDegrees=0;meta.items[key].reviewOnly=true;}
 files.push(dst);
 }}
 const rr=[];for(let r=0;r<s.rows;r++){let out=join(temp,s.id+'row'+r+'.png');mag(...files.slice(r*s.cols,r*s.cols+s.cols),'+append','PNG32:'+out);rr.push(out)}
 const rel='runtime/'+s.id+'.png',out=join(root,rel);mag(...rr,'-append','PNG32:'+out);let size=dims(out);meta.atlases[s.id]={file:rel,size,cell:s.cell,rows:s.rows,columns:s.cols,sha256:sha(out)};
 mag(out,'-background','#28242d','-alpha','remove','-alpha','off','-quality','90',join(root,'previews',s.id+'-contact.webp'));
 }
 // Isolate blue-gray textile pixels as an independently tintable RGBA overlay. Preserve warm clasps, bronze, leather and most bright gems.
 const p=join(root,'runtime/wardrobes.png'),{data,info}=await sharp(p).ensureAlpha().raw().toBuffer({resolveWithObject:true});const overlay=Buffer.alloc(data.length);
 let selected=0;for(let i=0;i<data.length;i+=4){const [r,g,b,a]=data.subarray(i,i+4);if(a&&b>=r+5&&b>=g+1&&b<175&&b-r<45){data.copy(overlay,i,i,i+4);selected++;}}
 const tint=join(root,'runtime/wardrobes-tint.png');await sharp(overlay,{raw:{width:info.width,height:info.height,channels:4}}).png().toFile(tint);meta.atlases['wardrobes-tint']={file:'runtime/wardrobes-tint.png',size:[info.width,info.height],cell:[128,128],sha256:sha(tint),pixels:selected,mask:'approximate blue-gray cloth selection; bright gems and warm metals excluded'};
 // Existing exact inventory icons reused only for the two already-reviewed grip mappings.
 const prior=join(root,'reference');for(const [id,name] of [['bronze_weapon','bronze-sword'],['iron_weapon','iron-longsword']]){const src=join(prior,name+'.png'),dst=join(root,'runtime/weapons',name+'.png');fs.copyFileSync(src,dst);meta.items['canonical/'+id]={file:'runtime/weapons/'+name+'.png',size:dims(dst),sha256:sha(dst),source:'RB-ART-002 approved existing inventory icon',gripUV:[.23,.76],baseAngleDegrees:-45,reviewGrip:true}}
 fs.writeFileSync(join(root,'manifest.json'),JSON.stringify(meta,null,2)+'\n');fs.writeFileSync(join(root,'runtime','asset-map.mjs'),'export const ASSETS = '+JSON.stringify(meta,null,2)+';\n');
 console.log(JSON.stringify({assets:Object.keys(meta.items).length,atlases:Object.keys(meta.atlases).length,sourceComponents:meta.sources.map(x=>x.components),selectedClothPixels:selected}));
}finally{fs.rmSync(temp,{recursive:true,force:true})}
function resolvePrior(){return join(root,'../../rb-art-002/pack')}
