import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=dirname(dirname(fileURLToPath(import.meta.url))), temp=mkdtempSync(join(tmpdir(),'realmfolk-'));
const mag=(...args)=>execFileSync('magick',args,{maxBuffer:20*1024*1024,stdio:['ignore','pipe','pipe']});
const w=144,h=160,pivot={x:72,y:148},scale=0.5,directions=['south','west','east','north'];
const chars=['traveler','explorer'], groups=['movement','social'];
const sha=f=>createHash('sha256').update(readFileSync(f)).digest('hex');
const manifest={schema:1,pack:'IH-ART-001',release:'0.1.0-pilot',cell:{width:w,height:h,pivot},directions,sourceScale:scale,sampling:'linear / antialiased, no baked ground shadows',actors:[],clipContract:{idle:{atlas:'movement',columns:[0],fps:0,loop:false,kind:'hold'},walk:{atlas:'movement',columns:[1,2,3,4],fps:8,loop:true,kind:'loop'},wave:{atlas:'social',columns:[0,1,0],fps:4,loop:false,kind:'gesture'},sit:{atlas:'social',columns:[2],fps:0,loop:false,kind:'hold'},celebrate:{atlas:'social',columns:[3],fps:0,loop:false,kind:'hold'},interact:{atlas:'social',columns:[4],fps:0,loop:false,kind:'hold'}},limitations:['Two baked-costume starters; no independently interchangeable skin, clothes, hair or rig layers in this pilot.','Idle, sit, celebration and interact are single-pose holds; wave has two authored poses; walking four authored poses. Run, breath and enter/exit transitions not drawn.','Side walk poses can be similar on alternating strides, front/rear gait may repeat leg lead. Motion review in the actual renderer required.','Source images are visually inspected, alpha-preserving high-quality WebP review masters; original PNG generations are retained separately outside the repository.','Foot and head anchors are geometric visual hints; do not infer collision or interaction from them.']};
const val={pack:manifest.pack,atlasChecks:[],sourceChecks:[],frames:[],warnings:manifest.limitations};
mkdirSync(join(root,'runtime'),{recursive:true}); mkdirSync(join(root,'previews'),{recursive:true});
function detect(f){
 const id=mag('identify','-format','%w %h',f).toString().trim().split(' ').map(Number);
 const [W,H]=id;
 const mask=mag(f,'-alpha','extract','-depth','8','gray:-');
 const out=mag(f,'-alpha','extract','-threshold','50%','-define','connected-components:verbose=true','-connected-components','8','null:').toString();
 const all=out.split('\n').map(l=>l.match(/^\s*(\d+): (\d+)x(\d+)\+(\d+)\+(\d+) ([\d.]+),([\d.]+) ([\de+.-]+) srgb\(255,255,255\)/)).filter(Boolean).map(m=>({id:+m[1],width:+m[2],height:+m[3],x:+m[4],y:+m[5],cx:+m[6],cy:+m[7],area:+m[8]})).filter(x=>x.area>10000).sort((a,b)=>a.cy-b.cy);
 if(all.length!==20)throw Error(f+': expected 20 components, got '+all.length);
 const rows=Array.from({length:4},(_,r)=>all.slice(r*5,r*5+5).sort((a,b)=>a.cx-b.cx));
 if(rows.some(row=>row.some((b,i)=>i&&row[i-1].x+row[i-1].width>b.x)))throw Error('overlapping components: '+f);
 return {W,H,mask,rows};
}
function makeFrame(source,b,info,dst){
 const {W,H,mask}=info;
 const l=Math.max(0,b.x-3),t=Math.max(0,b.y-3),rr=Math.min(W,b.x+b.width+3),bb=Math.min(H,b.y+b.height+3);
 const cw=rr-l,ch=bb-t;
 // Use the lower 16% of the opaque body to estimate center of grounded feet.
 let sx=0,n=0;
 for(let y=b.y+Math.floor(b.height*.84);y<b.y+b.height;y++)for(let x=b.x;x<b.x+b.width;x++){if(mask[y*W+x]>=128){sx+=x+.5;n++}}
 const gx=n?sx/n:b.x+b.width/2,gy=b.y+b.height;
 const sw=Math.round(cw*scale),sh=Math.round(ch*scale);
 const dx=Math.round(pivot.x-(gx-l)*scale),dy=Math.round(pivot.y-(gy-t)*scale);
 if(dx<0||dy<0||dx+sw>w||dy+sh>h)throw Error('frame does not fit '+dst);
 mag(source,'-crop',cw+'x'+ch+'+'+l+'+'+t,'+repage','-filter','Lanczos','-resize',sw+'x'+sh+'!','PNG32:'+dst+'.crop.png');
 mag('-size',w+'x'+h,'xc:none',dst+'.crop.png','-geometry','+'+dx+'+'+dy,'-compose','Over','-composite','PNG32:'+dst);
 const alpha=mag(dst,'-alpha','extract','-threshold','50%','-trim','-format','%wx%h%O','info:').toString();
 const mm=alpha.match(/^(\d+)x(\d+)\+(\d+)\+(\d+)$/);if(!mm)throw Error('bad normalized bounds '+alpha);
 const bounds={width:+mm[1],height:+mm[2],x:+mm[3],y:+mm[4]};if(bounds.x<2||bounds.y<2||bounds.x+bounds.width>w-2||bounds.y+bounds.height>h-2)throw Error('clipped '+dst);
 const ground=bounds.y+bounds.height;
 if(Math.abs(ground-pivot.y)>2)throw Error('ground mismatch '+ground+' '+dst);
 return {sourceRect:{x:l,y:t,width:cw,height:ch},sourceBody:{x:b.x,y:b.y,width:b.width,height:b.height},placement:{x:dx,y:dy,width:sw,height:sh},ground,opaqueBounds:bounds,headAnchorHint:{x:Math.round(dx+(b.x+b.width/2-l)*scale),y:bounds.y},sha256:sha(dst)};
}
try{
 for(const id of chars){
  const actor={id:'ih.avatar.'+id,starterPreset:id,atlases:{},frames:{}};
  const paths={};
  for(const group of groups){
   const source=join(root,'source',id+'-'+group+'.webp'),info=detect(source),clips=[],frameRows=[];
   val.sourceChecks.push({file:'source/'+id+'-'+group+'.webp',width:info.W,height:info.H,components:20,sha256:sha(source)});
   for(let r=0;r<4;r++){const row=[];for(let c=0;c<5;c++){
     const dst=join(temp,id+'-'+group+'-'+r+'-'+c+'.png');
     const f=makeFrame(source,info.rows[r][c],info,dst); const frame={direction:directions[r],row:r,column:c,rect:{x:c*w,y:r*h,width:w,height:h},...f};
     clips.push(frame);row.push(dst); val.frames.push({actor:id,group,row:r,column:c,opaqueBounds:f.opaqueBounds,ground:f.ground,sha256:f.sha256});
   }const rowFile=join(temp,id+'-'+group+'-row'+r+'.png');mag(...row,'+append','PNG32:'+rowFile);frameRows.push(rowFile);}
   const rel='runtime/'+id+'-'+group+'.png',out=join(root,rel);mag(...frameRows,'-append','PNG32:'+out);
   const dims=mag('identify','-format','%w %h %[channels]',out).toString();
   if(dims!=='720 640 srgba 4.0'&&!dims.startsWith('720 640 srgba'))throw Error('bad atlas '+dims);
   const distinct=new Set(clips.map(f=>f.sha256)).size;
   actor.atlases[group]={file:rel,width:5*w,height:4*h,columns:5,rows:4,sha256:sha(out),source:'source/'+id+'-'+group+'.webp'};actor.frames[group]=clips;paths[group]=out;
   val.atlasChecks.push({file:rel,geometry:dims,frames:20,distinct,sha256:sha(out)});
   mag(out,'-background','#f0e4ce','-alpha','remove','-alpha','off','-quality','92',join(root,'previews',id+'-'+group+'-contact.webp'));
  }
  // Four directions side by side; all use the same pose index per GIF step.
  const seq=[];
  for(let c=1;c<=4;c++){
   const montage=join(temp,id+'-walk-preview-'+c+'.png');
   mag(...directions.map((_,r)=>join(temp,id+'-movement-'+r+'-'+c+'.png')),'+append','-background','#efe2cd','-alpha','remove','-alpha','off',montage);seq.push(montage);
  }
  mag('-delay','12','-loop','0',...seq,'-layers','Optimize',join(root,'previews',id+'-walk.gif'));
  const social=[];
  for(const [k,c] of [0,1,0].entries()){
   const montage=join(temp,id+'-wave-preview-'+k+'.png');
   mag(...directions.map((_,r)=>join(temp,id+'-social-'+r+'-'+c+'.png')),'+append','-background','#efe2cd','-alpha','remove','-alpha','off',montage);social.push(montage);
  }
  mag('-delay','25','-loop','0',...social,'-layers','Optimize',join(root,'previews',id+'-wave.gif'));
  manifest.actors.push(actor);
 }
 val.summary={actors:manifest.actors.length,sourceSheets:val.sourceChecks.length,runtimeAtlases:val.atlasChecks.length,frames:val.frames.length,allGeometriesValid:true,allFootPivotsWithinTwoPixels:true,uniqueFrameHashes:new Set(val.frames.map(f=>f.sha256)).size};
 writeFileSync(join(root,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');writeFileSync(join(root,'validation.json'),JSON.stringify(val,null,2)+'\n');console.log(JSON.stringify(val.summary));
}finally{rmSync(temp,{recursive:true,force:true})}
