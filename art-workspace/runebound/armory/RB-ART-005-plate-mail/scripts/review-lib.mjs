import fs from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {renderArmoredHero,CELL,PIVOT,CLIPS} from '../runtime/armored-hero.mjs';
import {ARMORY} from '../runtime/armor-map.mjs';
import {defaultLook} from '../../../RB-ART-004-living-hero/reference/appearance.mjs';
export {renderArmoredHero,CELL,PIVOT,CLIPS,ARMORY,defaultLook};
export const root=dirname(dirname(fileURLToPath(import.meta.url))),heroRoot=join(root,'../../RB-ART-004-living-hero');
export const sharp=createRequire(import.meta.url)('sharp'),sha=b=>createHash('sha256').update(b).digest('hex');
const cache=new Map();
export async function raster(config,scale=1){const r=renderArmoredHero({...config,heroAssetBase:'hero/',armorAssetBase:'armor/'});let defs=[];let ids=new Map();
 // Embed each exact atlas once, then reuse it in nested cropped SVG fragments.
 const svg=r.svg.replace(/<image href="((?:hero|armor)\/[^"]+)"([^>]*?)\/>/g,(_,f,attr)=>{
  if(!cache.has(f)){const i=f.indexOf('/'),base=f.slice(0,i)==='hero'?heroRoot:root;cache.set(f,fs.readFileSync(join(base,f.slice(i+1))).toString('base64'));}
  let id=ids.get(f);if(!id){id='img'+ids.size;ids.set(f,id);const width=attr.match(/width="([^"]+)"/)?.[1],height=attr.match(/height="([^"]+)"/)?.[1];defs.push('<image id="'+id+'" href="data:image/png;base64,'+cache.get(f)+'" width="'+width+'" height="'+height+'"/>');}
  const remain=attr.replace(/\s*(?:width|height)="[^"]+"/g,'');return '<use href="#'+id+'"'+remain+'/>';
 }).replace('<defs>','<defs>'+defs.join('')).replace('<svg xmlns=','<svg width="'+CELL[0]*scale+'" height="'+CELL[1]*scale+'" xmlns=');
 return {r,png:await sharp(Buffer.from(svg)).png().toBuffer()};
}
export async function bounds(buf){const {data,info:{width,height}}=await sharp(buf).ensureAlpha().raw().toBuffer({resolveWithObject:true});let x0=width,y0=height,x1=-1,y1=-1,opaque=0;for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(data[(y*width+x)*4+3]>32){x0=Math.min(x,x0);y0=Math.min(y,y0);x1=Math.max(x,x1);y1=Math.max(y,y1);opaque++;}return {x0,y0,x1,y1,opaque,width,height};}
export function setGear(set){return {...ARMORY.sets[set].items};}
