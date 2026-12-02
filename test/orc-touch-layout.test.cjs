const ts=require('typescript'),fs=require('fs'),assert=require('node:assert/strict');
const api={};new Function('exports',ts.transpileModule(fs.readFileSync('src/orcvillage/ui/TouchLayout.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(api);
assert.equal(api.touchProfile(390,844),'compactPortrait');
assert.equal(api.touchProfile(768,1024),'expandedPortrait');
assert.equal(api.touchProfile(1180,820),'expandedLandscape');
assert.equal(api.touchProfile(844,390),'compactPortrait');
// A size change within a profile should not be confused with a profile change.
assert.equal(api.touchProfile(768,1024),api.touchProfile(780,1024));
assert.notEqual(api.touchProfile(768,1024),api.touchProfile(390,844));
assert.notEqual(api.touchProfile(768,1024),api.touchProfile(1180,820));
const d=api.restoreTouchLayout(null,'compactPortrait');assert.equal(d.joystick.size,96);assert.equal(d.action.size,64);
const v=api.restoreTouchLayout({joystick:{x:2,y:-1,size:999},action:{size:1},opacity:2,hand:'left'},'expandedPortrait');
assert.equal(v.joystick.x,1);assert.equal(v.joystick.y,0);assert.equal(v.joystick.size,144);assert.equal(v.action.size,56);assert.equal(v.opacity,25);assert.equal(v.hand,'left');
assert.deepEqual(api.restoreTouchLayout(JSON.parse(JSON.stringify(v)),'expandedPortrait'),v);
const mirrored=api.mirrorTouchLayout(d);assert.equal(mirrored.hand,'left');assert.equal(mirrored.joystick.x,1-d.joystick.x);assert.equal(mirrored.action.size,d.action.size);assert.equal(mirrored.opacity,d.opacity);
assert.ok(Math.abs(api.mirrorTouchLayout(mirrored).joystick.x-d.joystick.x)<1e-10);
const obstacle={left:120,top:200,right:220,bottom:300};const safe=api.findTouchPosition(.5,.5,80,340,500,[obstacle]);assert.ok(safe);const cx=safe.x*340,cy=safe.y*500;assert.ok(cx+40<=obstacle.left||cx-40>=obstacle.right||cy+40<=obstacle.top||cy-40>=obstacle.bottom);
assert.equal(api.findTouchPosition(.5,.5,80,100,100,[{left:0,top:0,right:100,bottom:100}]),null);
console.log('Touch layout profile and preference validation assertions passed');
