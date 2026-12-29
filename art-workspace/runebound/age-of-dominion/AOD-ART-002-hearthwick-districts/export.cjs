const fs=require('fs'),path=require('path'),sharp=require('sharp'),crypto=require('crypto');
const root=__dirname,srcDir=path.join(root,'source'),outDir=path.join(root,'runtime'),prevDir=path.join(root,'previews');
const input=JSON.parse(fs.readFileSync(path.join(root,'source-map.json'),'utf8'));
const localSources=path.resolve(root,'..','generated_images');const cell=256,pivot=[128,244];
const boards={
 'legacy-commerce':{rows:3,cols:3,buildings:['lumber_yard','market_stall','cafe']},
 'legacy-production':{rows:3,cols:3,buildings:['hatchery','apothecary','inn']},
 'legacy-resource':{rows:3,cols:3,buildings:['herb_garden','quarry','smithy']},
 'new-district-buildings':{rows:2,cols:4,civic:['aod_adventurers_guild','aod_guild_dispatch','aod_merchant_exchange','aod_grand_warehouse','aod_foremen_hall','aod_artisans_cooperative','aod_rune_research_institute','aod_alchemists_conservatory']},
 'roads-and-props':{rows:3,cols:4,props:['road_horizontal','road_vertical','road_corner','road_t_junction','stone_archway','footbridge','market_awning_arch','street_well','flower_bed','cargo_pallet','guild_notice_board','double_street_lantern']}
};
const m={packId:'AOD-ART-002',name:'Hearthwick: The Dominion Districts',version:'1.0.0',status:'art_candidates_only',cell:[cell,cell],pivot,atlas:{},legacyBuildings:{},civicBuildings:{},streetModules:{},locations:{},districts:[],warnings:[],notes:['All level bands are illustrative art states; use the actual game building registry and real levels.','Civic building names/asset IDs are proposed, not registered game IDs. Grand Warehouse is an advanced warehouse art candidate; do not create a duplicate warehouse business.','Road tiles are decorative perspective modules; not a tested seamless tileset.','City overview is an atmospheric district navigation illustration, not the actual save, parcel registry or map geometry.','Atlases are lossless WebP for download efficiency; each isolated sprite remains RGBA PNG.']};
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
// Connected core detection isolates complete art silhouettes even where the
// generator's alignment is not a perfectly regular grid. Dilation retains
// the original antialiased perimeter without stray neighboring fragments.
function components(raw,w,h){const n=w*h,seen=new Uint8Array(n),q=new Int32Array(n),found=[];for(let i=0;i<n;i++){if(seen[i]||raw[i*4+3]<64)continue;let head=0,tail=1;q[0]=i;seen[i]=1;let x0=w,y0=h,x1=-1,y1=-1;while(head<tail){const a=q[head++],x=a%w,y=(a/w)|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);for(const b of [x?a-1:-1,x<w-1?a+1:-1,y?a-w:-1,y<h-1?a+w:-1]){if(b>=0&&!seen[b]&&raw[b*4+3]>=64){seen[b]=1;q[tail++]=b}}}if(tail>=500)found.push({count:tail,points:q.slice(0,tail),x0,x1,y0,y1,cx:(x0+x1)/2,cy:(y0+y1)/2})}return found.sort((a,b)=>b.count-a.count)}
function isolate(raw,w,h,c){const l=Math.max(0,c.x0-3),r=Math.min(w,c.x1+4),t=Math.max(0,c.y0-3),b=Math.min(h,c.y1+4),W=r-l,H=b-t,mask=new Uint8Array(W*H),out=Buffer.alloc(W*H*4);for(const i of c.points){const x=i%w-l,y=(i/w|0)-t;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){let xx=x+dx,yy=y+dy;if(xx>=0&&yy>=0&&xx<W&&yy<H)mask[yy*W+xx]=1}}for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(mask[y*W+x]){let j=((y+t)*w+x+l)*4,k=(y*W+x)*4;if(raw[j+3]>=32)raw.copy(out,k,j,j+4)}return{raw:out,w:W,h:H,left:l,top:t}}
function bounds(d,w,h){let x0=w,y0=h,x1=-1,y1=-1,count=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>=32){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);count++}if(x1<0)throw Error('empty asset cell');return{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1,count}}
function clean(d){for(let i=0;i<d.length;i+=4){if(d[i+3]<32){d[i]=d[i+1]=d[i+2]=d[i+3]=0}}return d}
async function sourceFile(key){if(input[key]&&fs.existsSync(path.join(localSources,input[key])))return path.join(localSources,input[key]);const local=path.join(srcDir,key+'.webp');if(fs.existsSync(local))return local;throw Error('source not found '+key)}
async function normalize(p,scale){const w=Math.max(1,Math.round(p.bounds.w*scale)),h=Math.max(1,Math.round(p.bounds.h*scale));const src=await sharp(p.raw,{raw:{width:p.w,height:p.h,channels:4}}).extract({left:p.bounds.x,top:p.bounds.y,width:p.bounds.w,height:p.bounds.h}).resize(w,h,{kernel:'lanczos3',fit:'fill'}).png().toBuffer();const left=Math.round(pivot[0]-w/2),top=pivot[1]-h;return{buf:await sharp({create:{width:cell,height:cell,channels:4,background:'#00000000'}}).composite([{input:src,left,top}]).png().toBuffer(),rect:[left,top,w,h]}}
async function build(key,info){
 const f=await sourceFile(key),{data,info:meta}=await sharp(f).ensureAlpha().raw().toBuffer({resolveWithObject:true});const raw=clean(data),w=meta.width,h=meta.height,parts=[],grid=[];
 const cores=components(raw,w,h),expected=info.rows*info.cols;
 if(cores.length!==expected)throw Error(key+' expected '+expected+' silhouette components, got '+cores.length);
 const sorted=cores.sort((a,b)=>a.cy-b.cy);
 for(let row=0;row<info.rows;row++){const rowC=sorted.slice(row*info.cols,(row+1)*info.cols).sort((a,b)=>a.cx-b.cx);grid.push(rowC.map(c=>[c.x0,c.y0,c.x1-c.x0+1,c.y1-c.y0+1]));
  for(let col=0;col<info.cols;col++){const core=rowC[col],p=isolate(raw,w,h,core),b=bounds(p.raw,p.w,p.h);if(b.count<1000)throw Error('nearly empty '+key+' '+row+','+col);parts.push({raw:p.raw,w:p.w,h:p.h,bounds:b,row,col,sourceBounds:[p.left+b.x,p.top+b.y,b.w,b.h]});
  }
 }
 const layers=[];
 for(let row=0;row<info.rows;row++){
  const group=parts.slice(row*info.cols,(row+1)*info.cols);
  const scales=group.map(p=>Math.min(236/p.bounds.w,230/p.bounds.h));
  const uniformScale=Math.min(...scales);
  for(let col=0;col<info.cols;col++){
   const p=group[col],scale=info.buildings?uniformScale:scales[col],norm=await normalize(p,scale),id=info.buildings?info.buildings[row]+'-'+['starter','developed','masterwork'][col]:(info.civic||info.props)[row*info.cols+col];
   const file='runtime/sprites/'+id+'.png';fs.writeFileSync(path.join(root,file),norm.buf);
   layers.push({input:norm.buf,left:col*cell,top:row*cell});
   const asset={id,file,atlas:key,rect:[col*cell,row*cell,cell,cell],pivot,visibleBounds:norm.rect,sourceBounds:p.sourceBounds,sha256:sha(path.join(root,file))};
   if(info.buildings){const registryId=info.buildings[row];m.legacyBuildings[registryId]??={registryId,bands:{}};m.legacyBuildings[registryId].bands[['starter','developed','masterwork'][col]]=asset}
   else if(info.civic)m.civicBuildings[id]={...asset,registered:false,reviewOnlyId:true}
   else m.streetModules[id]={...asset,tileable:false}
  }
 }
 const atlas='runtime/atlases/'+key+'.webp';await sharp({create:{width:cell*info.cols,height:cell*info.rows,channels:4,background:'#00000000'}}).composite(layers).webp({lossless:true,effort:4}).toFile(path.join(root,atlas));
 if(f!==path.join(srcDir,key+'.webp'))await sharp(f).webp({quality:87,alphaQuality:100}).toFile(path.join(srcDir,key+'.webp'));
 m.atlas[key]={file:atlas,dimensions:[cell*info.cols,cell*info.rows],grid:[info.cols,info.rows],sourceDimensions:[w,h],sourceCoreBoundsByRow:grid,sha256:sha(path.join(root,atlas))};
 console.log(key,'source',w,h,'isolated',parts.length,'silhouettes');
}
const configs={
 'old-hearthwick':{starter:['lumber_yard','market_stall','cafe','apothecary','smithy','inn','hatchery','herb_garden','quarry'],developed:['lumber_yard','market_stall','cafe','apothecary','smithy','inn','hatchery','herb_garden','quarry'],masterwork:['lumber_yard','market_stall','cafe','apothecary','smithy','inn','hatchery','herb_garden','quarry']},
 'merchant-quarter':{review:['pr_town_hall','aod_grand_warehouse','aod_merchant_exchange']},
 'craftsmens-ward':{review:['aod_adventurers_guild','aod_artisans_cooperative','aod_foremen_hall']},
 'arcane-district':{review:['aod_rune_research_institute','aod_alchemists_conservatory','aod_guild_dispatch']}
};
function legacyDependency(){const candidates=[path.resolve(root,'..','pr-art-001/pack'),path.resolve(root,'../../portal-realms/PR-ART-001-hearthwick-portals')];return candidates.find(p=>fs.existsSync(path.join(p,'manifest.json')))}
async function previews(){
 const legacy=legacyDependency();if(!legacy)throw Error('PR-ART-001 dependency missing');
 const prev=JSON.parse(fs.readFileSync(path.join(legacy,'manifest.json'),'utf8'));
 m.districts=prev.locations.map(({id,file,dimensions,nativeSize,plots})=>({id,dependency:'PR-ART-001',file,dimensions,nativeSize,plots,policy:'Keep actual save IDs; proposed indices are art-only. Review occupancy is hypothetical.'}));
 for(const d of prev.locations){
  const [W,H]=d.dimensions;for(const [band,ids] of Object.entries(configs[d.id])){
   const layers=[];
   for(let i=0;i<ids.length;i++){
    const id=ids[i],p=d.plots[i];const b=m.legacyBuildings[id]?.bands[band]||m.civicBuildings[id];let sprite;
    if(b)sprite=await fs.promises.readFile(path.join(root,b.file));
    else{let a=prev.sprites[id];const [x,y,w,h]=a.rect;sprite=await sharp(path.join(legacy,a.atlas)).extract({left:x,top:y,width:w,height:h}).png().toBuffer()}
    const size=Math.round(p.displayCellNativePx*W/d.nativeSize[0]);
    sprite=await sharp(sprite).resize(size,size,{fit:'fill'}).png().toBuffer();
    layers.push({input:sprite,left:Math.round(p.groundAnchorUV[0]*W-pivot[0]*size/cell),top:Math.round(p.groundAnchorUV[1]*H-pivot[1]*size/cell)});
   }
   const dest='previews/'+d.id+'-'+band+'.webp';
   await sharp(path.join(legacy,d.file)).composite(layers).webp({quality:90}).toFile(path.join(root,dest));
  }
 }
 // Artifact-only examples, with no actual state or gameplay registration.
 m.previewScenarios=configs;
}
async function main(){
 for(const [key,info] of Object.entries(boards))await build(key,info);
 const overview=await sourceFile('hearthwick-overview');const dst='runtime/locations/hearthwick-dominion-overview.webp';
 await sharp(overview).resize({width:1600,withoutEnlargement:true}).webp({quality:85}).toFile(path.join(root,dst));
 if(overview!==path.join(srcDir,'hearthwick-overview.webp'))await sharp(overview).webp({quality:90}).toFile(path.join(srcDir,'hearthwick-overview.webp'));
 const om=await sharp(path.join(root,dst)).metadata();
 m.locations.overview={file:dst,dimensions:[om.width,om.height],sha256:sha(path.join(root,dst)),kind:'illustrative overview—not a registry/parcel map'};
 await previews();
 fs.writeFileSync(path.join(root,'manifest.json'),JSON.stringify(m,null,2)+'\n');
 console.log('legacy',Object.keys(m.legacyBuildings).length*3,'civic',Object.keys(m.civicBuildings).length,'street',Object.keys(m.streetModules).length,'warnings',m.warnings);
}
main().catch(e=>{console.error(e);process.exit(1)})
