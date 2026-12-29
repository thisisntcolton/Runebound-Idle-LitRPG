// RB-ART-005 reference adapter. Stateless art-only prototype using RB-ART-004's
// canonical appearance, pose definitions and floor pivot. The host supplies actual equipped IDs.
// No mechanics, inventory mutations, independent combat timer or class implementation.
import {ASSETS} from '../../../RB-ART-004-living-hero/runtime/asset-map.mjs';
import {CLIPS,CLASS_IDS,PIVOT,CELL,samplePose} from '../../../RB-ART-004-living-hero/runtime/hero-rig.mjs';
import {normalizeLook,CLOTH_COLOR,BUILDS} from '../../../RB-ART-004-living-hero/reference/appearance.mjs';
import {heroHead} from '../../../RB-ART-004-living-hero/reference/hero-head.mjs';
import {ARMORY} from './armor-map.mjs';
export {CLIPS,CLASS_IDS,PIVOT,CELL};
const PIECE_SLOT={helmet:'helmet',torso:'chest',pelvis:'chest','upper-arm':'chest',forearm:'chest',thigh:'legs',shin:'legs',boot:'boots'};
const SLOTS=['helmet','chest','legs','boots'];
export function resolveArmor(equipment={},allowProposedArmor=false){
 const equipped={},unmapped=[];
 for(const slot of SLOTS){const value=equipment?.[slot],id=typeof value==='string'?value:value?.id;if(!id)continue;const x=ARMORY.items[id];if(x?.slot===slot&&(allowProposedArmor||x.status==='legacy-id-visual-candidate'))equipped[slot]=x;else unmapped.push({slot,id});}
 return {equipped,unmapped};
}
const degree=d=>d*Math.PI/180;
const rotate=(x,y,a)=>[x*Math.cos(degree(a))-y*Math.sin(degree(a)),x*Math.sin(degree(a))+y*Math.cos(degree(a))];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
const point=(p,l,a)=>add(p,rotate(0,l,a));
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
export function renderArmoredHero({look:rawLook,classId='default',weapon=null,equipment={},clip='idle',phase=0,heroAssetBase='../../../RB-ART-004-living-hero/',armorAssetBase='../',allowCandidateWeapons=false,allowProposedArmor=false,hideHelmet=false,reducedMotion=false}={}){
 const assetBase=heroAssetBase, resolved=resolveArmor(equipment,allowProposedArmor);
 // Resolve every slot independently, rather than inferring a full suit from class or tier.
 const getArmor=piece=>resolved.equipped[PIECE_SLOT[piece]]?.parts[piece];
 const armorSprite=(piece,x,y,w,h,topFraction=1)=>{
  const it=ARMORY.parts[getArmor(piece)];if(!it)return '';const atlas=ARMORY.atlases[it.atlas], [cx,cy,cw,ch]=it.crop;
  return '<svg x="'+round(x)+'" y="'+round(y)+'" width="'+round(w)+'" height="'+round(h*topFraction)+'" viewBox="'+[cx,cy,cw,round(ch*topFraction)].join(' ')+'" preserveAspectRatio="none" overflow="hidden"><image href="'+clean(armorAssetBase+atlas.file)+'" width="'+atlas.size[0]+'" height="'+atlas.size[1]+'"/></svg>';
 };
 const effectiveClip=reducedMotion?'idle':clip;
 const look=normalizeLook(rawLook),build=BUILDS[look.build].shoulder,p=samplePose(effectiveClip,reducedMotion?0:phase);
 const h=[p.root,-40],nearHip=add(h,[6*build,0]),farHip=add(h,[-6*build,0]);
 const leg=(hip,thigh,shin)=>{const knee=point(hip,17,thigh),ankle=point(knee,16,shin);return {hip,knee,ankle,thigh,shin}};
 const near=leg(nearHip,p.nThigh,p.nShin),far=leg(farHip,p.fThigh,p.fShin);
 const shoulder=(x)=>add(h,rotate(x*build,-23,p.lean));
 const arm=(s,upper,fore)=>{const elbow=point(s,13,upper),wrist=point(elbow,12,fore);return {s,elbow,wrist,upper,fore}};
 const na=arm(shoulder(9),p.nUpper,p.nFore),fa=arm(shoulder(-8),p.fUpper,p.fFore);
 const neck=add(h,rotate(2,-30,p.lean));
 const ground=Math.max(near.ankle[1]+8,far.ankle[1]+8,effectiveClip==='defeat'?neck[1]+8:-999,effectiveClip==='defeat'?na.wrist[1]+5:-999);
 const dy=-ground-p.lift; // floor aligns planted boot, elevated victory is deliberately above it
 const clothing=CLOTH_COLOR[look.cloth];
 const limb=(key,pos,w,h,a,tint=false,ay=-2)=>{
 const armor=resolved.equipped[PIECE_SLOT[key]],mapped=getArmor(key);
 const widen=mapped&&['upper-arm','forearm','thigh','shin'].includes(key)?(armor.family==='plate'?1.16:1.08):1;
 return '<g transform="'+tf(...pos,a)+'">'+(mapped?armorSprite(key,-w*widen/2,ay,w*widen,h):cropSprite('body/'+key,-w/2,ay,w,h,assetBase,tint))+'</g>';
 };
 const drawLeg=(l)=>limb('thigh',l.hip,10*build,21,l.thigh,true)+limb('shin',l.knee,9*build,20,l.shin)+limb('boot',l.ankle,14*build,10,0,false,-2);
 const drawArm=(a,withHand=true)=>limb('upper-arm',a.s,10*build,16,a.upper,true)+limb('forearm',a.elbow,9*build,16,a.fore)+(withHand?limb('hand',a.wrist,9,10,a.fore,false,-2):'');
 const wardrobe=CLASS_IDS.includes(classId)?classId:'default';
 const torso='<g transform="'+tf(...h,p.lean)+'">'+(getArmor('torso')?armorSprite('torso',-17*build,-32,34*build,34):cropSprite('wardrobes/'+wardrobe,-17*build,-32,34*build,34,assetBase,true))+'</g>';
 // The existing editor's head is used without its baked neckline/torso. Anchor neck at 70,104.
 const helmetVisible=!!getArmor('helmet')&&!hideHelmet;
 const farPauldron=getArmor('upper-arm')?'<g opacity=".92">'+limb('upper-arm',fa.s,12*build,16,fa.upper,true)+'</g>':'';
 const head='<g transform="'+tf(...neck,p.head+p.lean*.38)+'">'+(helmetVisible?armorSprite('helmet',-14,-30,28,30):'')+'<g transform="scale(.335) translate(-70 -104)">'+heroHead(look)+'</g>'+(helmetVisible?armorSprite('helmet',-14,-30,28,30,.4):'')+'</g>';
 const weap=iconWeapon(weapon,na.wrist,p.weapon,assetBase,allowCandidateWeapons,effectiveClip);
 const html='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="-24 -12 208 184" role="img" aria-label="'+clean((rawLook?.name||'Hero')+' · '+wardrobe+' · '+clip)+'"><defs><filter id="cloth" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="'+colorFilter(clothing)+'"/></filter></defs><g transform="translate(80 '+round(148+dy)+')"><g opacity=".73">'+drawLeg(far)+drawArm(fa)+'</g>'+drawLeg(near)+limb('pelvis',h,28*build,15,0,false,-4)+torso+farPauldron+head+drawArm(na,false)+weap.html+limb('hand',na.wrist,9,10,na.fore,false,-2)+'</g></svg>';
 return {equipmentResolved:Object.fromEntries(Object.entries(resolved.equipped).map(([slot,item])=>[slot,item.id])),unmappedEquipment:resolved.unmapped,helmetVisible,svg:html.replaceAll('id="cloth"','id="cloth-'+look.cloth+'"').replaceAll('url(#cloth)','url(#cloth-'+look.cloth+')'),weaponMode:weap.mode,look,classId:wardrobe,clip,phase,anchors:{ground:PIVOT,nearWrist:[104+na.wrist[0],160+dy+na.wrist[1]],headNeck:[104+neck[0],160+dy+neck[1]],leftAnkle:[104+far.ankle[0],160+dy+far.ankle[1]],rightAnkle:[104+near.ankle[0],160+dy+near.ankle[1]]}};
}
