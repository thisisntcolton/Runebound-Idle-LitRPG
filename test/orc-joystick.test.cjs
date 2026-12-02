const ts=require('typescript'),fs=require('fs'),assert=require('node:assert/strict');
const m={};new Function('exports',ts.transpileModule(fs.readFileSync('src/orcvillage/ui/JoystickMath.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(m);
const v=m.joystickVector;
assert.deepEqual(v(0,0,.12),{x:0,y:0});assert.deepEqual(v(.1,0,.12),{x:0,y:0});
const diagonal=v(3,3,.12);assert.ok(Math.abs(Math.hypot(diagonal.x,diagonal.y)-1)<1e-10);assert.ok(Math.abs(diagonal.x-diagonal.y)<1e-10);
const partial=v(.56,0,.12);assert.ok(Math.abs(partial.x-.5)<1e-10);assert.equal(partial.y,0);
assert.deepEqual(v(-2,0,0),{x:-1,y:0});
console.log('Joystick dead zone and normalization assertions passed');
