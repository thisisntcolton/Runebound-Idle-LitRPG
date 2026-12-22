const test=require('node:test');
const assert=require('node:assert/strict');
const {EventEmitter}=require('node:events');
const load=require('./load-orc-typescript.cjs');
const {CreatureAnimation}=load('src/orcvillage/systems/CreatureAnimation.ts');
const {creatureGround}=load('src/orcvillage/assets/CreatureGround.ts');

function fixture(base='goblin-anim',id='goblin',animations=['goblin-walk','goblin-attack']){
 const calls=[];
 const pos=function(x,y){this.x=x;this.y=y;return this;};
 const depth=function(value){this.depth=value;return this;};
 const shadow={setPosition:pos,setDepth:depth,destroy(){calls.push('shadow:destroy');}};
 const scene={time:{now:0},add:{ellipse:()=>shadow},anims:{exists:key=>animations.includes(key)},
  textures:{get:()=>({has:()=>true})}};
 const actor=Object.assign(new EventEmitter(),{
  x:20,y:10,displayWidth:48,scene,texture:{key:base},frame:{name:0,realHeight:48},originY:1,
  tintTopLeft:0xffcc77,tintTopRight:0xffcc77,tintBottomLeft:0xffcc77,tintBottomRight:0xffcc77,
  anims:{isPlaying:false,timeScale:1},setPosition:pos,setDepth:depth,
  setFlipX(flip){this.flipX=flip;return this;},
  setOrigin(x,y){this.originY=y;return this;},
  setTint(...tint){calls.push(['tint',...tint]);return this;},
  play(key){calls.push(key);this.anims.currentAnim={key,frames:[0,1,2,3],frameRate:10};this.anims.isPlaying=true;return this;},
  stop(){this.anims.isPlaying=false;return this;},
  setTexture(key,frame){this.texture.key=key;this.frame.name=frame??0;return this;},
  disableInteractive(){calls.push('disabled');},
  destroy(){calls.push('destroy');this.emit('destroy');},
 });
 return {actor,scene,shadow,calls,pose:new CreatureAnimation(actor,id)};
}

test('movement does not restart a loop and tiny reversals retain facing',()=>{
 const {pose,scene,actor,calls,shadow}=fixture();
 pose.move({x:24,y:10},16,'run');
 scene.time.now+=16;
 pose.move({x:23,y:10.5},16,'walk');
 pose.idle();
 assert.deepEqual(calls,['goblin-walk']);
 assert.equal(actor.flipX,false);
 assert.equal(shadow.x,23);
 assert.equal(shadow.y,10.5);
 assert.equal(shadow.depth,10.25);
 scene.time.now+=130;
 pose.idle();
 assert.equal(actor.anims.isPlaying,false);
 assert.equal(actor.flipX,false);
});

test('windup holds the one-shot and movement waits for recovery without freezing position',()=>{
 const {pose,actor,calls}=fixture();
 pose.attack({x:5,y:10},300);
 pose.move({x:22,y:11},16,'run');
 assert.equal(actor.x,22);
 assert.equal(actor.flipX,true);
 actor.anims.isPlaying=false;
 pose.tick();
 assert.deepEqual(calls,['goblin-attack']);
 pose.contact();
 pose.tick();
 assert.deepEqual(calls,['goblin-attack','goblin-walk']);
});

test('hit pulses are bounded, restore original tint, and death owns cleanup',()=>{
 const base='beyond-creature-forest-wolf',death='beyond-advanced-forest-wolf-combat-death';
 const {pose,scene,actor,calls}=fixture(base,'wilds.creature.forest-wolf',[death]);
 pose.hit();pose.hit();
 scene.time.now=100;pose.tick();pose.hit();
 assert.deepEqual(calls,[['tint',0xf4b8a7],['tint',0xffcc77,0xffcc77,0xffcc77,0xffcc77]]);
 scene.time.now=210;pose.hit();pose.die();
 assert.equal(calls.at(-1),death);
 actor.emit('animationcomplete');
 assert.deepEqual(calls.slice(-2),['destroy','shadow:destroy']);
 assert.equal(actor.listenerCount('animationupdate'),0);
});

test('ground metadata changes the rendered origin without changing navigation or depth',()=>{
 const {pose,actor}=fixture();
 pose.move({x:24,y:12},16,'walk');
 actor.frame.name=2;actor.emit('animationupdate');
 assert.equal(actor.originY,creatureGround['goblin-anim'][2]/48);
 assert.equal(actor.x,24);
 assert.equal(actor.y,12);
 assert.equal(actor.depth,12);
 assert.deepEqual(creatureGround['rabbit-anim'],Array(8).fill(46));
});
