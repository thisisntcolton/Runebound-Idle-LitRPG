// RB-ART-004. Presentation-only reusable articulated rig.
// The host supplies look, actual classId, actual equipped weapon, clip and authoritative normalized progress.
// Nothing here mutates gameplay state, time, XP, gear or combat.
import { ASSETS } from './asset-map.mjs';
import { normalizeLook, CLOTH_COLOR, BUILDS } from '../reference/appearance.mjs';
import { heroHead } from '../reference/hero-head.mjs';

export const PIVOT=[104,160], CELL=[208,184], FACING='right';
export const CLASS_IDS=['rogue','ranger','mage','priest','artisan','warden','beastmaster','wanderer','paladin','necromancer','shaman','druid','artificer'];
// Angles (degrees) from the bone's local down axis, absolute within the facing-right rig.
// torso/head positive rotations lean toward opponent. Each key owns a complete pose.
const base={root:0,lean:3,head:0,nThigh:-10,nShin:9,fThigh:12,fShin:-9,nUpper:-24,nFore:-80,fUpper:12,fFore:-52,weapon:-37,lift:0,bodyDrop:0};
const K=(t,p={})=>({t,...base,...p});
const at=(d,contact,loop,keys,holdLast=false)=>({durationMs:d,contact,loop,holdLast,keys});
export const CLIPS={
 idle:at(950,null,true,[K(0),K(.25,{lean:2,head:-2,nUpper:-26,nFore:-78}),K(.5,{lean:4,head:1,nUpper:-22,nFore:-82}),K(.75,{lean:3,head:1}),K(1)]),
 approach:at(600,null,true,[K(0,{nThigh:-31,nShin:17,fThigh:25,fShin:-8,nUpper:25,nFore:-25,fUpper:-36,fFore:-65,lean:9}),K(.25,{nThigh:-4,nShin:3,fThigh:6,fShin:25,nUpper:0,fUpper:-5,lean:7,lift:1}),K(.5,{nThigh:25,nShin:-8,fThigh:-31,fShin:17,nUpper:-40,nFore:-70,fUpper:23,fFore:-30,lean:9}),K(.75,{nThigh:6,nShin:25,fThigh:-4,fShin:3,nUpper:-7,fUpper:0,lean:7,lift:1}),K(1,{nThigh:-31,nShin:17,fThigh:25,fShin:-8,nUpper:25,nFore:-25,fUpper:-36,fFore:-65,lean:9})]),
 attack:at(680,.58,false,[K(0),K(.22,{root:-2,lean:-13,head:-5,nUpper:35,nFore:112,weapon:-115,fUpper:-23,fFore:-85}),K(.42,{lean:-9,nUpper:55,nFore:-135,weapon:-145,nThigh:-18,fThigh:20}),K(.58,{root:7,lean:22,head:7,nUpper:-80,nFore:-100,weapon:0,nThigh:-26,nShin:12,fThigh:27,fShin:-9}),K(.74,{root:5,lean:15,nUpper:-50,nFore:-32,weapon:45,nThigh:-22,fThigh:24}),K(1)]),
 ranged:at(850,.65,false,[K(0),K(.2,{lean:0,nUpper:-65,nFore:-80,fUpper:-46,fFore:-105,weapon:-90}),K(.43,{root:-1,lean:-8,nUpper:-83,nFore:-91,fUpper:-58,fFore:70,weapon:-90}),K(.65,{root:1,lean:1,nUpper:-90,nFore:-90,fUpper:40,fFore:-87,weapon:-90}),K(.83,{nUpper:-44,nFore:-75,fUpper:0,fFore:-42,weapon:-85}),K(1)]),
 cast:at(820,.60,false,[K(0),K(.2,{lean:-9,head:-6,nUpper:-40,nFore:-140,fUpper:-25,fFore:-120,weapon:-90}),K(.42,{lean:-5,nUpper:-132,nFore:-164,fUpper:-45,fFore:-100,weapon:-75}),K(.6,{root:3,lean:11,nUpper:-84,nFore:-105,fUpper:-18,fFore:-80,weapon:-45}),K(.82,{lean:5,nUpper:-42,nFore:-82,weapon:-45}),K(1)]),
 guard:at(540,.46,false,[K(0),K(.22,{lean:-5,nUpper:-55,nFore:-142,fUpper:-45,fFore:-135,weapon:-88,nThigh:-16,fThigh:19}),K(.46,{root:-3,lean:-12,head:-4,nUpper:-62,nFore:-148,fUpper:-56,fFore:-140,weapon:-82,nThigh:-18,fThigh:22,bodyDrop:1}),K(.7,{lean:-3,nUpper:-57,nFore:-138,fUpper:-44,fFore:-130,weapon:-85}),K(1)]),
 hurt:at(370,.20,false,[K(0),K(.2,{root:-4,lean:-23,head:-13,nUpper:23,nFore:-22,fUpper:28,fFore:-18,weapon:10,nThigh:-15,nShin:22,fThigh:24}),K(.55,{root:-2,lean:-10,head:-5,nUpper:10,nFore:-47,weapon:-15}),K(1)]),
 defeat:at(1150,null,false,[K(0),K(.2,{root:-4,lean:-27,head:-15,nUpper:22,nFore:-26,fUpper:30,fFore:-18,weapon:35,nThigh:-19,nShin:37,fThigh:25,fShin:18}),K(.45,{root:-7,lean:26,head:12,nThigh:-63,nShin:76,fThigh:-42,fShin:70,nUpper:-18,nFore:-35,fUpper:-30,fFore:-35,weapon:80,bodyDrop:9}),K(.72,{root:-9,lean:79,head:4,nThigh:-67,nShin:-3,fThigh:-55,fShin:13,nUpper:-68,nFore:-68,fUpper:-32,fFore:-63,weapon:20,bodyDrop:12}),K(1,{root:-9,lean:90,head:0,nThigh:-79,nShin:-35,fThigh:-65,fShin:-23,nUpper:-80,nFore:-96,fUpper:-45,fFore:-80,weapon:0,bodyDrop:14})],true),
 victory:at(750,null,false,[K(0),K(.26,{lean:-4,nUpper:-147,nFore:-167,fUpper:146,fFore:168,weapon:-95,lift:2}),K(.5,{lean:0,nUpper:-164,nFore:-174,fUpper:155,fFore:166,weapon:-85,lift:4}),K(.78,{lean:4,nUpper:-120,nFore:-140,fUpper:90,fFore:135,weapon:-45}),K(1)],false),
 recover:at(640,null,false,[K(0,{lean:34,nThigh:-52,nShin:62,fThigh:-34,fShin:50,nUpper:-38,nFore:-15,bodyDrop:9}),K(.45,{lean:15,nThigh:-32,nShin:26,nUpper:-42,nFore:-20,fThigh:18,bodyDrop:3}),K(1)]),
};
export const CLASS_EFFECTS={
 rogue:'RB-ART-002/ability-slash',ranger:'RB-ART-002/critical',mage:'RB-ART-002/burn',priest:'RB-ART-002/heal',artisan:null,warden:'RB-ART-002/ward',beastmaster:'existing-pet-renderer',wanderer:null,paladin:'PR-ART-007A/paladin-aegis + paladin-radiant-pulse',necromancer:'PR-ART-007A/necromancer-soul-mark + necromancer-spectral-followup',shaman:'runtime/fx/shaman-totem.png',druid:'runtime/fx/druid-verdant.png',artificer:'runtime/fx/artificer-charge.png'
};
const degree=d=>d*Math.PI/180;
const rotate=(x,y,a)=>[x*Math.cos(degree(a))-y*Math.sin(degree(a)),x*Math.sin(degree(a))+y*Math.cos(degree(a))];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
const point=(p,l,a)=>add(p,rotate(0,l,a));
export function samplePose(clip='idle',phase=0){const c=CLIPS[clip]||CLIPS.idle;let t=Number.isFinite(phase)?phase:0;t=c.loop&&t>1?t%1:Math.min(1,Math.max(0,t));const j=c.keys.findIndex(k=>k.t>=t);if(j<1)return {...c.keys[Math.max(0,j)]};const a=c.keys[j-1],b=c.keys[j],f=(t-a.t)/(b.t-a.t);const p={t};for(const k of Object.keys(base))p[k]=a[k]+(b[k]-a[k])*f;return p;}
const clean=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const round=x=>Number(x.toFixed(3));
const tf=(x,y,a=0)=>'translate('+round(x)+' '+round(y)+') rotate('+round(a)+')';
function colorFilter(hex){const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);let k=[r,g,b].map(v=>.55+v*1.8);return k.map(v=>[.2126*v,.7152*v,.0722*v,0,0].join(' ')).concat('0 0 0 1 0').join(' ')}
function cropSprite(key,x,y,w,h,path,tint=false){
 const it=ASSETS.items[key];if(!it)return '';const atl=ASSETS.atlases[it.atlas];const [cx,cy,cw,ch]=it.crop;
 const inner=(file,fx='')=>'<image href="'+clean(path+file)+'" width="'+atl.size[0]+'" height="'+atl.size[1]+'" '+fx+'/>';
 let img=inner(atl.file,tint&&it.atlas==='body'?'filter="url(#cloth)"':'');
 if(tint&&it.atlas==='wardrobes')img+=inner(ASSETS.atlases['wardrobes-tint'].file,'filter="url(#cloth)"');
 return '<svg x="'+round(x)+'" y="'+round(y)+'" width="'+round(w)+'" height="'+round(h)+'" viewBox="'+[cx,cy,cw,ch].join(' ')+'" preserveAspectRatio="none" overflow="hidden">'+img+'</svg>';
}
function iconWeapon(weapon,p,angle,path,allowCandidate,clip){
 if(!weapon)return {html:'',mode:'none'};
 const exact=ASSETS.items['canonical/'+weapon.id];
 // Actual two canonical icon files are used if present. In any other case the candidate must be explicitly approved, or keep the true item icon beside the hero.
 const candidate=ASSETS.weaponCandidates[weapon.id]||weapon.candidate;
 if(clip==='defeat'||clip==='victory')return {html:'',mode:'retained-equipment-hidden-for-pose'};
 if(exact){const w=42,h=42,[gx,gy]=exact.gripUV;return {mode:'canonical-grip',html:'<g transform="'+tf(...p,angle-exact.baseAngleDegrees)+'"><image href="'+clean(path+exact.file)+'" x="'+(-w*gx)+'" y="'+(-h*gy)+'" width="'+w+'" height="'+h+'"/></g>'}}
 if(allowCandidate&&candidate&&ASSETS.items['weapons/'+candidate]){const it=ASSETS.items['weapons/'+candidate],w=candidate==='forgehammer'?43:candidate==='bow'?49:candidate==='lantern-staff'?55:49,h=w*it.crop[3]/it.crop[2];return {mode:'approved-candidate-grip',html:'<g transform="'+tf(...p,angle)+'">'+cropSprite('weapons/'+candidate,-w*it.gripUV[0],-h*it.gripUV[1],w,h,path)+'</g>'}}
 if(weapon.iconUrl)return {mode:'exact-icon-fallback',html:'<image href="'+clean(weapon.iconUrl)+'" x="32" y="-74" width="20" height="20"/>'};
 if(weapon.icon)return {mode:'exact-symbol-fallback',html:'<text x="36" y="-58" font-size="17">'+clean(weapon.icon)+'</text>'};
 return {mode:'host-itemIcon-fallback-required',html:''};
}
// Geometry is independent of any game state. The renderer returns both SVG and explicit equipment-fallback mode.
export function renderHero({look:rawLook,classId='default',weapon=null,clip='idle',phase=0,assetBase='../',allowCandidateWeapons=false,reducedMotion=false}={}){
 const look=normalizeLook(rawLook),build=BUILDS[look.build].shoulder,p=samplePose(reducedMotion?'idle':clip,reducedMotion?0:phase);
 const h=[p.root,-40],nearHip=add(h,[6*build,0]),farHip=add(h,[-6*build,0]);
 const leg=(hip,thigh,shin)=>{const knee=point(hip,17,thigh),ankle=point(knee,16,shin);return {hip,knee,ankle,thigh,shin}};
 const near=leg(nearHip,p.nThigh,p.nShin),far=leg(farHip,p.fThigh,p.fShin);
 const shoulder=(x)=>add(h,rotate(x*build,-23,p.lean));
 const arm=(s,upper,fore)=>{const elbow=point(s,13,upper),wrist=point(elbow,12,fore);return {s,elbow,wrist,upper,fore}};
 const na=arm(shoulder(9),p.nUpper,p.nFore),fa=arm(shoulder(-8),p.fUpper,p.fFore);
 const neck=add(h,rotate(2,-30,p.lean));
 const ground=Math.max(near.ankle[1]+8,far.ankle[1]+8,clip==='defeat'?neck[1]+8:-999,clip==='defeat'?na.wrist[1]+5:-999);
 const dy=-ground-p.lift; // floor aligns planted boot, elevated victory is deliberately above it
 const clothing=CLOTH_COLOR[look.cloth];
 const limb=(key,pos,w,h,a,tint=false,ay=-2)=>'<g transform="'+tf(...pos,a)+'">'+cropSprite('body/'+key,-w/2,ay,w,h,assetBase,tint)+'</g>';
 const drawLeg=(l)=>limb('thigh',l.hip,10*build,21,l.thigh,true)+limb('shin',l.knee,9*build,20,l.shin)+limb('boot',l.ankle,14*build,10,0,false,-2);
 const drawArm=(a,withHand=true)=>limb('upper-arm',a.s,10*build,16,a.upper,true)+limb('forearm',a.elbow,9*build,16,a.fore)+(withHand?limb('hand',a.wrist,9,10,a.fore,false,-2):'');
 const wardrobe=CLASS_IDS.includes(classId)?classId:'default';
 const torso='<g transform="'+tf(...h,p.lean)+'">'+cropSprite('wardrobes/'+wardrobe,-17*build,-32,34*build,34,assetBase,true)+'</g>';
 // The existing editor's head is used without its baked neckline/torso. Anchor neck at 70,104.
 const head='<g transform="'+tf(...neck,p.head+p.lean*.38)+ ' scale(.335) translate(-70 -104)">'+heroHead(look)+'</g>';
 const weap=iconWeapon(weapon,na.wrist,p.weapon,assetBase,allowCandidateWeapons,clip);
 const html='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="-24 -12 208 184" role="img" aria-label="'+clean((rawLook?.name||'Hero')+' · '+wardrobe+' · '+clip)+'"><defs><filter id="cloth" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="'+colorFilter(clothing)+'"/></filter></defs><g transform="translate(80 '+round(148+dy)+')"><g opacity=".73">'+drawLeg(far)+drawArm(fa)+'</g>'+drawLeg(near)+limb('pelvis',h,28*build,15,0,false,-4)+torso+head+drawArm(na,false)+weap.html+limb('hand',na.wrist,9,10,na.fore,false,-2)+'</g></svg>';
 return {svg:html.replaceAll('id="cloth"','id="cloth-'+look.cloth+'"').replaceAll('url(#cloth)','url(#cloth-'+look.cloth+')'),weaponMode:weap.mode,look,classId:wardrobe,clip,phase,anchors:{ground:PIVOT,nearWrist:[104+na.wrist[0],160+dy+na.wrist[1]],headNeck:[104+neck[0],160+dy+neck[1]],leftAnkle:[104+far.ankle[0],160+dy+far.ankle[1]],rightAnkle:[104+near.ankle[0],160+dy+near.ankle[1]]}};
}
