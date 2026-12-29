import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const sharp=createRequire(import.meta.url)('sharp');
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export async function scan(file,cols,rows,overrides={}){
 const {data,info:{width:w,height:h}}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const a=(x,y)=>data[(y*w+x)*4+3];
 const count=(x0,x1,y0,y1)=>{let n=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(a(x,y)>=32)n++;return n};
 function cuts(p,n,d,spread=.23){
  const result=[0];for(let k=1;k<n;k++){const ideal=Math.round(d*k/n),r=Math.round(d/n*spread);let best=ideal,min=Infinity;for(let j=Math.max(result.at(-1)+1,ideal-r);j<=Math.min(d-1,ideal+r);j++){let score=Math.abs(j-ideal)*.15;for(let z=-2;z<=2;z++)score+=p[j+z]||0;if(score<min){min=score;best=j}}result.push(best)}result.push(d);return result;
 }
 const yproj=Array(h).fill(0);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a(x,y)>=32)yproj[y]++;
 const yc=overrides.y||cuts(yproj,rows,h);let cells=[];
 for(let j=0;j<rows;j++){
  const p=Array(w).fill(0);for(let y=yc[j];y<yc[j+1];y++)for(let x=0;x<w;x++)if(a(x,y)>=32)p[x]++;
  const xc=overrides.x?.[j]||cuts(p,cols,w);
  if(overrides.componentRows?.includes(j)){
   const y0=yc[j],y1=yc[j+1],rh=y1-y0,labels=new Int32Array(w*rh),components=[],q=new Int32Array(w*rh);let id=0;
   for(let i=0;i<labels.length;i++){if(labels[i]||a(i%w,y0+Math.floor(i/w))<16)continue;id++;let head=0,tail=1;q[0]=i;labels[i]=id;let l=w,r=-1,t=h,b=-1;
    while(head<tail){const k=q[head++],x=k%w,y=Math.floor(k/w);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y+y0);b=Math.max(b,y+y0);for(const v of [x>0?k-1:-1,x<w-1?k+1:-1,y>0?k-w:-1,y<rh-1?k+w:-1])if(v>=0&&!labels[v]&&a(v%w,y0+Math.floor(v/w))>=16){labels[v]=id;q[tail++]=v}}
    components.push({id,n:tail,box:[l,t,r-l+1,b-t+1]});
   }
   const major=components.sort((a,b)=>b.n-a.n).slice(0,cols).sort((a,b)=>a.box[0]-b.box[0]);if(major.length!==cols||major.at(-1).n<100||components.slice(cols).some(c=>c.n>major.at(-1).n*.025))throw Error('component row ambiguous '+j);
   for(let i=0;i<cols;i++){const c=major[i],[l,t,cw,ch]=c.box,componentMask=Buffer.alloc(cw*ch);for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)if(labels[(t-y0+y)*w+l+x]===c.id)componentMask[y*cw+x]=1;cells.push({index:j*cols+i,grid:[xc[i],y0,xc[i+1]-xc[i],rh],box:c.box,edge:0,n:c.n,componentMask})}
   continue;
  }
  for(let i=0;i<cols;i++){
   const [x0,x1,y0,y1]=[xc[i],xc[i+1],yc[j],yc[j+1]];
   const bent=overrides.bentX?.[j]; 
   function cut(k,y){if(bent&&k===bent.cut){let v=bent.points[0][1];for(const [t,x] of bent.points)if(y>=t)v=x;return v}return xc[k];}
   let l=w,r=-1,t=h,b=-1,n=0,edge=0;
   for(let y=y0;y<y1;y++)for(let x=cut(i,y);x<cut(i+1,y);x++)if(a(x,y)>=16){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);n++;if(x===cut(i,y)||x===cut(i+1,y)-1||y===y0||y===y1-1)edge++}
   cells.push({index:j*cols+i,grid:[x0,y0,x1-x0,y1-y0],box:n?[l,t,r-l+1,b-t+1]:null,edge,n,...(bent&&(i===bent.cut||i===bent.cut-1)?{mask:{side:i===bent.cut?'right':'left',points:bent.points}}:{})});
  }
 }
 return {width:w,height:h,cells};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const [file,c,r,out]=process.argv.slice(2);const o=await scan(file,+c,+r);
 console.log(JSON.stringify(o));
 if(out){
 const rects=o.cells.map(({index,grid:[x,y,w,h],box})=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="red" fill="none" stroke-width="2"/><text x="${x+6}" y="${y+18}" font-family="sans-serif" fill="yellow" font-size="18">${index+1}</text>${box?`<rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" stroke="#35d6ff" fill="none" stroke-width="1"/>`:''}`).join('');
 await sharp(file).flatten({background:'#37322f'}).composite([{input:Buffer.from(`<svg width="${o.width}" height="${o.height}">${rects}</svg>`)}]).png().toFile(out);
 }
}
