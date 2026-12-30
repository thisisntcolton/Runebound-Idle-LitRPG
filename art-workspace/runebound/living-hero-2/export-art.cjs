// Source master and source sheet extraction. All artwork is original generated painted raster art.
// No per-limb stretching. Normalize full images to a fixed shared floor pivot.
const sharp=require('sharp'),fs=require('fs'),path=require('path');const P=__dirname, W=1280,H=960,PX=610,PY=910;
const src=path.join(P,'source');const runtime=path.join(P,'runtime');
const generated=process.argv[2];
const sources={idle:'exec-101dcc85-bbe5-4bac-b84e-02d490aa9498.png',bare:'exec-eab610b3-b1b5-42a0-809f-e4c0dfa57f10.png',steel:'exec-a31e9bd8-03d5-4c11-a1b1-38259b3135e0.png',base:'exec-0d6e9798-3766-4d92-8059-c1b6d3f6497f.png',steelbare:'exec-58852813-97fc-49e6-afb0-ed5b60f49c08.png',action:'exec-33415ac3-5ddc-4634-97f4-869272b5e255.png'};
const sourcePath=k=>path.join(src,k+'.webp');
async function normalize(file, rect, pivot, scale, out){
 let {data,info}=await sharp(file).extract({left:rect[0],top:rect[1],width:rect[2],height:rect[3]}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 // Remove almost-invisible alpha haze. Preserve the original painted silhouette and anti-aliasing.
 for(let i=3;i<data.length;i+=4){if(data[i]<32){data[i]=data[i-1]=data[i-2]=data[i-3]=0;}}
 let width=Math.round(info.width*scale),height=Math.round(info.height*scale);const image=await sharp(data,{raw:info}).resize(width,height,{fit:'fill',kernel:'lanczos3'}).png().toBuffer();const left=Math.round(PX-(pivot[0]-rect[0])*scale),top=Math.round(PY-(pivot[1]-rect[1])*scale);if(left<0||top<0||left+width>W||top+height>H)throw Error('Frame would clip: '+out+' '+JSON.stringify({left,top,width,height}));await sharp({create:{width:W,height:H,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite([{input:image,left,top}]).webp({quality:94,alphaQuality:100,effort:6}).toFile(path.join(runtime,out));return {left,top,width,height};
}
(async()=>{if(generated)for(const [k,n] of Object.entries(sources))await sharp(path.join(generated,n)).webp({lossless:true,effort:6}).toFile(sourcePath(k));
 const masters=[['idle','colt-idle.webp'],['bare','colt-no-helmet.webp'],['steel','colt-steel-chest.webp'],['base','colt-base-clothing.webp'],['steelbare','colt-steel-no-helmet.webp']];const geometry={};for(const [k,name] of masters)geometry[name]=await normalize(sourcePath(k),[120,20,865,1460],[450,1463],.6,name);
 const rects=[[147,9,286,472],[527,29,388,450],[1105,9,330,470],[41,550,480,440],[552,564,425,426],[1161,519,292,475]],pivots=[[242,477],[753,475],[1231,475],[180,986],[699,986],[1260,990]];
 for(let i=0;i<6;i++){const name='colt-attack-'+(i+1)+'.webp';geometry[name]=await normalize(sourcePath('action'),rects[i],pivots[i],1.84,name);}
 fs.writeFileSync(path.join(P,'geometry.json'),JSON.stringify({width:W,height:H,pivot:[PX,PY],geometry},null,2)+'\n');console.log(geometry);
})().catch(e=>{console.error(e);process.exit(1)});
