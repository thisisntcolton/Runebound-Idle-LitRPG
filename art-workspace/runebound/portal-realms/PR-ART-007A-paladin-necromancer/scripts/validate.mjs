import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const m=JSON.parse(readFileSync(resolve(root,'manifest.json'),'utf8'));
const v=JSON.parse(readFileSync(resolve(root,'validation.json'),'utf8'));
const sha=buf=>createHash('sha256').update(buf).digest('hex');
const mag=(args)=>execFileSync('magick',args,{maxBuffer:24*1024*1024});
function checkAsset(a){const p=resolve(root,a.file),bytes=readFileSync(p),[w,h]=mag(['identify','-format','%w %h',p]).toString().split(' ').map(Number);if(sha(bytes)!==a.sha256||w!==a.width||h!==a.height)throw Error('hash/dimensions mismatch: '+a.file);}
for(const a of [...m.sourceMasters,...m.assets])checkAsset(a);
const result=[];
function frames(a,actor=false){const p=resolve(root,a.file), seen=new Set();let maxGroundError=0;
 for(const f of a.frames){const [x,y,w,h]=f.rect;const pixels=mag([p,'-crop',w+'x'+h+'+'+x+'+'+y,'+repage','-depth','8','rgba:-']);
  if(pixels.length!==w*h*4)throw Error('frame decode size '+a.file+' '+f.index);
  let minx=w,miny=h,maxx=-1,maxy=-1,count=0;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const at=(j*w+i)*4,alpha=pixels[at+3];if(!alpha){pixels[at]=pixels[at+1]=pixels[at+2]=0;}if(alpha>=(actor?128:31)){count++;minx=Math.min(minx,i);maxx=Math.max(maxx,i);miny=Math.min(miny,j);maxy=Math.max(maxy,j);}}
  if(count<1||minx<1||miny<1||maxx>=w-1||maxy>=h-1)throw Error('blank/clipped frame '+a.file+'/'+f.index);
  if(actor){const err=Math.abs(maxy+1-a.pivot[1]);maxGroundError=Math.max(maxGroundError,err);if(err>2)throw Error('ground anchor '+a.file+'/'+f.index+' '+err);}
  const digest=sha(pixels);if(seen.has(digest))throw Error('duplicate visible pixel content '+a.file+'/'+f.index);seen.add(digest);
 }
 result.push({file:a.file,frames:a.frames.length,distinct:seen.size,...(actor?{maxGroundError}:{})});
}
for(const a of m.classes)frames(a.actor,true);
for(const a of m.effects)frames(a);
const n=result.reduce((s,a)=>s+a.frames,0);if(n!==70||!v.summary.geometryChecksPassed)throw Error('expected 70 valid frames');
console.log(JSON.stringify({assetsVerified:m.assets.length,reviewMastersVerified:m.sourceMasters.length,framesVerified:n,results:result},null,2));
