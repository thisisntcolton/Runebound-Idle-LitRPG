/* Original generated art extraction only. No gameplay runtime. */
const fs=require('fs'),path=require('path'),sharp=require('sharp'),crypto=require('crypto');
const root=__dirname,spec=JSON.parse(fs.readFileSync(path.join(root,'spec.json'),'utf8')),map=JSON.parse(fs.readFileSync(path.join(root,'source-map.json'),'utf8'));
const src=path.resolve(root,'..','generated_images'),sourceDir=path.join(root,'source');
const cell=spec.cell[0],pivot=spec.pivot,isIcon=spec.packId.endsWith('B');
for(const d of ['runtime/atlases',isIcon?'runtime/icons':'runtime/sprites','source','previews'])fs.mkdirSync(path.join(root,d),{recursive:true});
const m={...spec,status:'art only; original visual candidates tied to existing registry IDs',atlases:{},assets:{},reviewNotes:[],warnings:[]};
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const cmp=(a,b)=>a.cy-b.cy;
function components(raw,w,h){
 const n=w*h,seen=new Uint8Array(n),q=new Int32Array(n),cs=[];
 for(let i=0;i<n;i++){
  if(seen[i]||raw[i*4+3]<64)continue;
  let head=0,tail=1;q[0]=i;seen[i]=1;let x0=w,y0=h,x1=-1,y1=-1;
  while(head<tail){const a=q[head++],x=a%w,y=a/w|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);for(const b of [x?a-1:-1,x<w-1?a+1:-1,y?a-w:-1,y<h-1?a+w:-1])if(b>=0&&!seen[b]&&raw[b*4+3]>=64){seen[b]=1;q[tail++]=b}}
  if(tail>=90)cs.push({count:tail,points:q.slice(0,tail),x0,x1,y0,y1,cx:(x0+x1)/2,cy:(y0+y1)/2});
 }
 return cs.sort((a,b)=>b.count-a.count);
}
function boxDist(a,b){
 const x=Math.max(a.x0-b.x1,b.x0-a.x1,0),y=Math.max(a.y0-b.y1,b.y0-a.y1,0);
 return Math.hypot(x,y);
}
function isolate(raw,w,h,cores){
 const l=Math.max(0,Math.min(...cores.map(c=>c.x0))-3),r=Math.min(w,Math.max(...cores.map(c=>c.x1))+4),t=Math.max(0,Math.min(...cores.map(c=>c.y0))-3),b=Math.min(h,Math.max(...cores.map(c=>c.y1))+4),W=r-l,H=b-t,mask=new Uint8Array(W*H),out=Buffer.alloc(W*H*4);
 for(const c of cores)for(const i of c.points){let x=i%w-l,y=(i/w|0)-t;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){let xx=x+dx,yy=y+dy;if(xx>=0&&yy>=0&&xx<W&&yy<H)mask[yy*W+xx]=1}}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(mask[y*W+x]){let j=((y+t)*w+x+l)*4,k=(y*W+x)*4;if(raw[j+3]>=32)raw.copy(out,k,j,j+4)}
 let x0=W,y0=H,x1=-1,y1=-1,count=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(out[(y*W+x)*4+3]>=32){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);count++}
 if(count<500)throw Error('empty candidate');
 return{raw:out,w:W,h:H,box:{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1},sourceBounds:[l+x0,t+y0,x1-x0+1,y1-y0+1],count,components:cores.length};
}
function chooseGroups(cores,cols,rows,w,h,key){
 const n=cols*rows;if(cores.length<n)throw Error(key+' contains only '+cores.length+' meaningful components; expected '+n);
 let majors=cores.slice(0,n).sort(cmp),groups=[];
 for(let row=0;row<rows;row++)for(const c of majors.slice(row*cols,(row+1)*cols).sort((a,b)=>a.cx-b.cx))groups.push([c]);
 // Attach intentional disconnected props only if close to main silhouette.
 // Distant and tiny matte/noise components are discarded.
 for(const c of cores.slice(n)){
  let best=-1,dist=Infinity;
  for(let i=0;i<n;i++){
   const a=groups[i][0],d=boxDist(a,c);
   if(c.count>=Math.max(120,a.count*.0012)&&d<Math.min(w/cols,h/rows)*.13&&d<dist){dist=d;best=i}
  }
  if(best>=0)groups[best].push(c);
 }
 return groups;
}
async function normal(p,scale){
 const w=Math.max(1,Math.round(p.box.w*scale)),h=Math.max(1,Math.round(p.box.h*scale));
 const img=await sharp(p.raw,{raw:{width:p.w,height:p.h,channels:4}}).extract({left:p.box.x,top:p.box.y,width:p.box.w,height:p.box.h}).resize(w,h,{fit:'fill',kernel:'lanczos3'}).png().toBuffer();
 const left=Math.round(pivot[0]-w/2),top=isIcon?Math.round(pivot[1]-h/2):pivot[1]-h;
 return {buf:await sharp({create:{width:cell,height:cell,channels:4,background:'#00000000'}}).composite([{input:img,left,top}]).png({compressionLevel:9}).toBuffer(),bounds:[left,top,w,h]};
}
async function board(b){
 const f=map[b.key]&&fs.existsSync(path.join(src,map[b.key]))?path.join(src,map[b.key]):path.join(sourceDir,b.key+'.webp');
 const {data,info}=await sharp(f).ensureAlpha().raw().toBuffer({resolveWithObject:true});const w=info.width,h=info.height;const n=b.cols*b.rows;
 for(let i=0;i<data.length;i+=4)if(data[i+3]<32)data.fill(0,i,i+4);
 const cores=components(data,w,h),groups=chooseGroups(cores,b.cols,b.rows,w,h,b.key),parts=groups.map(g=>isolate(data,w,h,g));
 console.log(b.key,w,h,'core component sizes',cores.slice(0,n+8).map(c=>c.count),'groups',parts.map(p=>p.components),'bounds',parts.map(p=>p.sourceBounds));
 const layers=[],review=[];
 for(let row=0;row<b.rows;row++){
  const rowParts=parts.slice(row*b.cols,(row+1)*b.cols);
  const scales=rowParts.map(p=>Math.min((isIcon?86:cell-24)/p.box.w,(isIcon?86:pivot[1]-16)/p.box.h));
  const shared=Math.min(...scales);
  for(let col=0;col<b.cols;col++){
   const i=row*b.cols+col,p=rowParts[col],a=isIcon?b.items[i]:{id:'gw_'+b.works[row].id+'_'+(col+1),workId:b.works[row].id,workName:b.works[row].name,stage:col+1,stageTitle:b.works[row].stages[col],projectId:'gw_'+b.works[row].id+'_'+(col+1)};
   const normalized=await normal(p,isIcon?scales[col]:shared);
   const file='runtime/'+(isIcon?'icons':'sprites')+'/'+a.id+'.png';
   fs.writeFileSync(path.join(root,file),normalized.buf);
   const asset={...a,file,atlas:b.key,rect:[col*cell,row*cell,cell,cell],pivot,visibleBounds:normalized.bounds,sourceBounds:p.sourceBounds,sourceComponentCount:p.components,sha256:sha(path.join(root,file))};
   m.assets[a.id]=asset;
   layers.push({input:normalized.buf,left:col*cell,top:row*cell});
   review.push(normalized.buf);
  }
 }
 const atlas='runtime/atlases/'+b.key+'.webp';
 await sharp({create:{width:b.cols*cell,height:b.rows*cell,channels:4,background:'#00000000'}}).composite(layers).webp({lossless:true,effort:4}).toFile(path.join(root,atlas));
 m.atlases[b.key]={file:atlas,dimensions:[b.cols*cell,b.rows*cell],grid:[b.cols,b.rows],sourceSize:[w,h],sourceCoreComponentCount:cores.length,sha256:sha(path.join(root,atlas))};
 const sourceTarget=path.join(sourceDir,b.key+'.webp');
 if(f!==sourceTarget)await sharp(f).webp({quality:87,alphaQuality:100}).toFile(sourceTarget);
 return review;
}
async function main(){
 const pictures=[];
 for(const b of spec.boards)pictures.push(...await board(b));
 const W=isIcon?160:256,H=W;
 const layers=[];
 for(let i=0;i<pictures.length;i++){let img=await sharp(pictures[i]).resize(W,H,{fit:'contain'}).png().toBuffer();layers.push({input:img,left:(i%3)*W,top:Math.floor(i/3)*H});}
 const review='previews/'+(isIcon?'dominion-icons-review':'great-works-stages-review')+'.webp';
 await sharp({create:{width:3*W,height:Math.ceil(pictures.length/3)*H,channels:4,background:'#42382a'}}).composite(layers).webp({quality:92}).toFile(path.join(root,review));
 m.preview={file:review,columns:3,rows:Math.ceil(pictures.length/3),order:'board row major; stages left to right; see spec.json'};
 fs.writeFileSync(path.join(root,'manifest.json'),JSON.stringify(m,null,2)+'\n');
 console.log('Exported '+Object.keys(m.assets).length+' independently isolated sprites; '+Object.keys(m.atlases).length+' atlas(es)');
}
main().catch(e=>{console.error(e);process.exit(1)})
