const fs=require('fs'),ts=require('typescript'),assert=require('node:assert/strict'),m={};
new Function('exports',ts.transpileModule(fs.readFileSync('src/orcvillage/systems/HutInterior.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(m);
assert.equal(m.hutBlocked(m.hutEntry.x,m.hutEntry.y),false);
assert.equal(m.hutAction(m.hutEntry.x,m.hutEntry.y),'LEAVE HUT');
assert.equal(m.hutBlocked(71,300),true);
assert.equal(m.hutBlocked(100,200),true);
assert.equal(m.hutBlocked(250,200),true);
// Flood-fill the room at two-unit resolution and establish that a usable bed position is reachable.
const q=[[180,410]],seen=new Set(['180,410']);let rest=false;
for(let i=0;i<q.length;i++){const [x,y]=q[i];if(m.hutAction(x,y)==='REST')rest=true;for(const [dx,dy] of [[2,0],[-2,0],[0,2],[0,-2]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(!seen.has(k)&&!m.hutBlocked(nx,ny)){seen.add(k);q.push([nx,ny]);}}}
assert.equal(rest,true);console.log('Hut interior entry, collision, exit and bed accessibility passed');
