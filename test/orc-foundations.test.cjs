// Run with node test/orc-foundations.test.cjs; transpile isolated modules using installed TypeScript.
const ts=require('typescript'),fs=require('fs'),assert=require('node:assert/strict');
const listeners={};let mobile=true;global.window={addEventListener:(k,f)=>listeners[k]=f,removeEventListener:(k)=>delete listeners[k]};global.HTMLElement=class {};global.MutationObserver=class {observe(){}disconnect(){}};global.document={body:{classList:{contains:()=>mobile}},documentElement:{dataset:{}},querySelector:()=>null,querySelectorAll:()=>[],activeElement:null,addEventListener(){},removeEventListener(){}};
const m={exports:{}};new Function('exports',ts.transpileModule(fs.readFileSync('src/orcvillage/systems/InputSystem.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(m.exports);
let menu=false,blocked=false,actions=0,closed=0,opened=0,released=0,focused=0;
const shell={dataset:{view:'inventory'}};
const input=m.exports.installGameInput({gameplayFocus:()=>focused++,blocked:()=>blocked,menu:()=>menu,menuSurface:()=>menu?shell:undefined,act:()=>actions++,release:()=>released++,resetMovement(){},close:()=>{closed++;menu=false;},open:()=>opened++,eat:()=>{},desktopShortcuts:{interact:'Space',inventory:'KeyU'},navigate:()=>{menu=true;}});
function key(code,repeat=false,target=undefined,type='keydown'){let prevented=false;listeners[type]({code,repeat,target,preventDefault(){prevented=true},stopImmediatePropagation(){}});return prevented;}
const up=code=>key(code,false,undefined,'keyup');
assert.equal(key('Space'),true);assert.equal(actions,1);key('Space',true);assert.equal(actions,1);key('Escape');assert.equal(opened,0);menu=true;key('Escape');assert.equal(closed,1);menu=true;assert.equal(key('Space'),false);assert.equal(actions,1);menu=false;blocked=true;key('Space');assert.equal(actions,1);blocked=false;key('KeyE');assert.equal(opened,1);up('Space');assert.ok(released>0);
mobile=false;
const button=Object.assign(new HTMLElement(),{matches:()=>false,closest:selector=>selector.includes('button')});
const field=Object.assign(new HTMLElement(),{matches:()=>true});
assert.equal(key('Space',false,button),true);assert.equal(actions,2);
menu=true;
assert.equal(key('Space',true,button),true);assert.equal(up('Space'),true);
assert.equal(key('KeyW'),false);key('Escape');up('Escape');assert.equal(input.movement().y,0);
assert.equal(key('KeyW',true),true);assert.equal(input.movement().y,0);up('KeyW');
assert.equal(key('KeyW'),true);assert.equal(input.movement().y,-1);up('KeyW');
key('Tab');up('Tab');assert.equal(key('Space',false,button),false);up('Space');
assert.equal(key('KeyU'),true);up('KeyU');assert.equal(menu,true);
assert.equal(key('KeyU',false,field),false);up('KeyU');assert.equal(menu,true);
assert.equal(key('KeyU',false,button),true);up('KeyU');assert.equal(menu,false);
assert.ok(focused>=2);
assert.equal(key('Space',false,button),true);assert.equal(actions,3);up('Space');
input.dispose();assert.equal(Object.keys(listeners).length,0);console.log('Input regression assertions passed');
