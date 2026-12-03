// Run with node test/orc-resize-game.test.cjs.
const ts=require('typescript'),fs=require('fs'),assert=require('node:assert/strict');
const m={exports:{}};
new Function('exports',ts.transpileModule(fs.readFileSync('src/orcvillage/ui/ResizeGame.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(m.exports);
const parent={clientWidth:1280,clientHeight:720};let cached={...parent},calls=[];
const game={isBooted:true,scale:{width:1280,height:720,getParentBounds(){calls.push('bounds');cached={...parent};},resize(w,h){calls.push('resize');this.width=cached.clientWidth;this.height=cached.clientHeight;assert.deepEqual([w,h],[cached.clientWidth,cached.clientHeight]);}}};
parent.clientHeight=667;m.exports.resizeGameToParent(game,parent);
assert.deepEqual(calls,['bounds','resize']);assert.equal(game.scale.height,667);
parent.clientHeight=720;m.exports.resizeGameToParent(game,parent);assert.equal(game.scale.height,720);
calls=[];m.exports.resizeGameToParent(game,parent);assert.deepEqual(calls,[]);
parent.clientHeight=0;m.exports.resizeGameToParent(game,parent);assert.deepEqual(calls,[]);
console.log('Parent bounds and display transition resize assertions passed');
