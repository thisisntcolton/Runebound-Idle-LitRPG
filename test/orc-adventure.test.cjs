const test=require('node:test');
const assert=require('node:assert/strict');
const load=require('./load-orc-typescript.cjs');
const {movementIntent,movementFacing,walkPosition,standardMovementBounds,cameraResponse,adventureZoom,canopyCovers,actorDepth}=load('src/orcvillage/systems/AdventureMovement.ts');
const {worldImpact,gatherFeedback}=load('src/orcvillage/systems/WorldInteraction.ts');

test('eight directions share max speed and preserve analog magnitude',()=>{
 const start={x:140,y:180};
 const step=(x,y)=>walkPosition(start,movementIntent(x,y),50,standardMovementBounds,()=>false);
 const distance=p=>Math.hypot(p.x-start.x,p.y-start.y);
 for(const [x,y] of [[1,1],[-1,1],[-1,-1],[1,-1],[0,1],[0,-1],[1,0],[-1,0]]){
  assert.ok(Math.abs(distance(step(x,y))-5.6)<1e-8);
 }
 assert.ok(Math.abs(distance(step(0,.5))-2.8)<1e-8);
 const slowed=(x,y)=>{
  const intent=movementIntent(x,y);
  return distance(walkPosition(start,{x:intent.x*.58,y:intent.y*.58},50,standardMovementBounds,()=>false));
 };
 assert.ok(Math.abs(slowed(1,1)-slowed(0,1))<1e-8);
 assert.deepEqual(step(0,0),start);
 assert.equal(movementFacing({x:1,y:1},2),2);
 assert.equal(movementFacing({x:1,y:1},0),0);
 assert.equal(movementFacing({x:-1,y:0},0),1);
});

test('substeps catch thin walls, slide along them and apply world boundaries',()=>{
 const bounds={left:16,right:344,top:100,bottom:492};
 const wall=x=>x>=131&&x<=134;
 const point=walkPosition({x:127,y:200},movementIntent(1,1),180,bounds,wall,4);
 assert.ok(point.x<131);
 assert.ok(point.y>210);
 assert.deepEqual(walkPosition({x:343,y:125},{x:1,y:0},100,bounds,()=>false),{x:344,y:125});
});

test('camera response is time-based and zoom retains fit and bounds',()=>{
 const point={x:1280,y:720},village={x:720,y:955};
 const whole=cameraResponse(1000/30,.34),half=cameraResponse(1000/60,.34);
 assert.ok(Math.abs(whole-(half+(1-half)*half))<1e-8);
 assert.ok(adventureZoom(point,village,false,'wide')<adventureZoom(point,village,false,'standard'));
 assert.ok(adventureZoom(point,village,false,'close')>adventureZoom(point,village,false,'standard'));
 assert.equal(adventureZoom(point,village,true,'close'),adventureZoom(point,village,true,'wide'));
 assert.ok(adventureZoom({x:2560,y:1080},{x:360,y:445},false,'wide')>=2560/360);
});

test('room depth is ordered by feet and forest canopy only softens in front of Gruk',()=>{
 assert.ok(actorDepth(260,true)>actorDepth(250,true));
 assert.ok(actorDepth(170,true)>2000);
 assert.equal(actorDepth(370,false),370);
 assert.equal(canopyCovers({x:100,y:185},{x:100,y:210},45,68),true);
 assert.equal(canopyCovers({x:100,y:211},{x:100,y:210},45,68),false);
 assert.equal(canopyCovers({x:121,y:185},{x:100,y:210},45,68),false);
});

test('interrupted or invalid impacts settle zero times and valid impacts settle exactly once',()=>{
 let rewards=0;
 const accepted=worldImpact(()=>rewards++);
 assert.equal(accepted.resolve(true),true);
 assert.equal(accepted.resolve(true),false);
 const canceled=worldImpact(()=>rewards++);
 canceled.cancel();
 assert.equal(canceled.resolve(true),false);
 const invalid=worldImpact(()=>rewards++);
 assert.equal(invalid.resolve(false),false);
 assert.equal(invalid.resolve(true),false);
 assert.equal(rewards,1);
 assert.equal(gatherFeedback(4,'wood',10,'Woodcutting'),'+4 wood\n+10 Woodcutting XP');
 assert.equal(gatherFeedback(4,'wood',0,'Woodcutting'),'+4 wood');
});
