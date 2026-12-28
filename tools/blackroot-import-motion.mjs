// Imports reviewed motion sheets from an extracted `art-workspace/blackroot` folder.
//   node tools/blackroot-import-motion.mjs <art-workspace/blackroot> [--check]
// Copies runtime PNGs only, verifies each checksum and size against its manifest, and generates
// src/orcvillage/data-living-motion.ts. --check verifies the committed output without writing.
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {basename,join} from 'node:path';
import {inflateSync} from 'node:zlib';

const [source,flag]=process.argv.slice(2);
if(!source)throw new Error('Usage: node tools/blackroot-import-motion.mjs <art-workspace/blackroot> [--check]');
const root='public/assets/blackroot/living',output='src/orcvillage/data-living-motion.ts';
const artCommit='f52f1d01dd46768c31c62b1e1df69017e7cb45ed';
const packs={
 'BR-ART-001-gruk':'gruk','BR-ART-002-gruk-work':'gruk','BR-ART-003-gruk-combat':'gruk',
 'BR-ART-025-gruk-actions':'gruk',
 'BR-ART-004-villagers':'residents','BR-ART-005-creatures':'creatures','BR-ART-006-bosses':'bosses',
 'BR-ART-018-townsfolk':'townsfolk','BR-ART-026-frontier-boss-combat':'bosses',
};
// The packs name non-walking gaits "locomotion"; the game asks for one movement state.
const stateName=action=>action==='locomotion'?'walk':action;
/** Alpha channel of an 8-bit RGBA, non-interlaced PNG. */
function alphaOf(image){
 const width=image.readUInt32BE(16),height=image.readUInt32BE(20),data=[];
 if(image[24]!==8||image[25]!==6||image[28]!==0)throw new Error('Expected an 8-bit RGBA PNG');
 for(let at=8;at<image.length;){
  const length=image.readUInt32BE(at);
  if(image.toString('ascii',at+4,at+8)==='IDAT')data.push(image.subarray(at+8,at+8+length));
  at+=length+12;
 }
 const raw=inflateSync(Buffer.concat(data)),span=width*4,rows=Buffer.alloc(span*height);
 for(let y=0;y<height;y++)for(let x=0;x<span;x++){
  const left=x>3?rows[y*span+x-4]:0,up=y?rows[(y-1)*span+x]:0,corner=x>3&&y?rows[(y-1)*span+x-4]:0;
  const guess=left+up-corner,a=Math.abs(guess-left),b=Math.abs(guess-up),c=Math.abs(guess-corner);
  const paeth=a<=b&&a<=c?left:b<=c?up:corner;
  rows[y*span+x]=raw[y*(span+1)+1+x]+[0,left,up,left+up>>1,paeth][raw[y*(span+1)]];
 }
 return (x,y)=>rows[y*span+x*4+3];
}
/** Later packs list a rectangle per frame; earlier ones list native bounds. */
function boundsOf(clip,label){
 for(const [row,{direction,frames}] of (clip.orientationRows??[]).entries())for(const [column,frame] of frames.entries())
  if(direction!==clip.directions[row]||[frame.x,frame.y,frame.width,frame.height].join()!==[column*clip.frameWidth,row*clip.frameHeight,clip.frameWidth,clip.frameHeight].join())
   throw new Error(label+': '+direction+' frame '+column+' is off the grid');
 if(!clip.frames)return clip.nativeBounds;
 return clip.frames.map((frame,index)=>{
  const column=index%clip.columns,row=Math.floor(index/clip.columns);
  const expected=[column*clip.frameWidth,row*clip.frameHeight,clip.frameWidth,clip.frameHeight];
  if(frame.rectangle.join()!==expected.join()||frame.direction!==clip.directions[row])throw new Error(label+': frame '+index+' is off the grid');
  const [x,y,width,height]=frame.nativePlacement;
  return {x,y,width,height};
 });
}
const actors={};
let sheets=0;

for(const [pack,group] of Object.entries(packs)){
 const {clips}=JSON.parse(readFileSync(join(source,pack,'manifest.json'),'utf8'));
 for(const clip of clips){
  const name=basename(clip.file),label=`${pack}/${name}`;
  const image=readFileSync(join(source,pack,clip.file));
  if(createHash('sha256').update(image).digest('hex')!==clip.sha256)throw new Error(label+': checksum mismatch');
  const width=clip.frameWidth*clip.columns,height=clip.frameHeight*clip.rows;
  if(image.readUInt32BE(16)!==width||image.readUInt32BE(20)!==height)throw new Error(label+': expected '+width+'x'+height);
  const native=boundsOf(clip,label);
  if(clip.directions.length!==clip.rows||native?.length!==clip.columns*clip.rows)throw new Error(label+': incomplete manifest');
  const target=join(root,group,name);
  if(flag==='--check'){
   if(!existsSync(target)||!readFileSync(target).equals(image))throw new Error(target+' is missing or changed');
  }else{mkdirSync(join(root,group),{recursive:true});writeFileSync(target,image);}
  // Standing pose per direction: the frame with both feet down and the most sole on the ground.
  const alpha=alphaOf(image),planted=(row,column)=>{
   let count=0,feet=0,gap=9;
   for(let x=0;x<clip.frameWidth;x++){
    let touching=0;
    for(let y=clip.pivot[1]-2;y<=clip.pivot[1];y++)if(alpha(column*clip.frameWidth+x,row*clip.frameHeight+y)>127)touching++;
    if(touching&&gap>2)feet++;
    gap=touching?0:gap+1;count+=touching;
   }
   return count+(feet>1?clip.frameWidth:0);
  };
  const rest=clip.directions.map((_,row)=>{
   const contact=Array.from({length:clip.columns},(_,column)=>planted(row,column));
   return contact.indexOf(Math.max(...contact));
  });
  const durations=clip.frameDurationsMs;
  if(durations&&durations.length!==clip.columns)throw new Error(label+': expected a duration for each frame');
  const side=Math.max(0,clip.directions.indexOf('west'));
  const bounds=native.slice(side*clip.columns,(side+1)*clip.columns);
  const id=clip.actor,state=stateName(clip.action);
  actors[id]??={};
  if(actors[id][state])throw new Error(label+': duplicate '+id+' '+state);
  actors[id][state]={
   file:group+'/'+name,frameWidth:clip.frameWidth,frameHeight:clip.frameHeight,columns:clip.columns,
   rows:clip.directions,mirrored:clip.mirrored,pivot:clip.pivot,fps:clip.fps??clip.columns*1000/durations.reduce((sum,time)=>sum+time,0),loop:clip.loop,rest,
   height:clip.pivot[1]+1-Math.min(...bounds.map(box=>box.y)),
   ...durations&&{durations},...durations&&Number.isInteger(clip.visualContactFrame)&&{contact:clip.visualContactFrame},
  };
  sheets++;
 }
}

const lines=Object.entries(actors).map(([id,states])=>` '${id}':{\n`+
 Object.entries(states).map(([state,clip])=>`  '${state}':${JSON.stringify(clip)},\n`).join('')+' },\n').join('');
const text=`// Generated by tools/blackroot-import-motion.mjs from art/idle-realms-assets at ${artCommit}.
// Do not edit by hand. Gameplay-facing choices (scale, gait, fallbacks) live in data-actor-motion.ts.
export interface LivingSheet {
 file:string;frameWidth:number;frameHeight:number;columns:number;
 rows:readonly ('south'|'west'|'east'|'north')[];mirrored:readonly string[];
 pivot:readonly [number,number];fps:number;loop:boolean;
 /** Standing column for each row, used when no idle was authored. */
 rest:readonly number[];
 /** Tallest side pose above the ground in cell pixels. */
 height:number;
 /** Authored time for each frame in milliseconds. */
 durations?:readonly number[];
 /** Frame that shows the blow landing. */
 contact?:number;
}
export const livingSheets:Readonly<Record<string,Readonly<Record<string,LivingSheet>>>>={
${lines}};
`;
if(flag==='--check'){if(readFileSync(output,'utf8').replace(/\r\n/g,'\n')!==text)throw new Error(output+' is stale');}
else writeFileSync(output,text);
console.log(`${flag==='--check'?'Verified':'Imported'} ${sheets} sheets for ${Object.keys(actors).length} actors`);
