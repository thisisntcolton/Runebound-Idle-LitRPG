const fs=require('fs'),ts=require('typescript'),assert=require('node:assert/strict'),m={};
new Function('exports',ts.transpileModule(fs.readFileSync('src/orcvillage/systems/VillageBuildings.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(m);
const kinds=['hut','chest','stockpile','yard','mill','quarry','farm','tower','barracks','smith','hall','fortress'];
for(const kind of kinds){const b={kind,x:180,y:250},door=m.buildingDoor(b);assert(m.buildingBlocked(180,249,b));assert(!m.buildingBlocked(door.x,door.y,b));assert(!m.buildingBlocked(180,250-m.buildingFootprints[kind].back-1,b));}
const buildings=[{kind:'hut',x:180,y:157},...Array.from({length:12},(_,i)=>({kind:'hut',x:75+(i%4)*70,y:320+Math.floor(i/4)*55})),...kinds.filter(k=>k!=='hut'&&k!=='chest').map((kind,i)=>({kind,x:112+(i%3)*68,y:265+Math.floor(i/3)*48}))];
const q=[[180,230]],seen=new Set(['180,230']),blocked=(x,y)=>buildings.some(b=>m.buildingBlocked(x,y,b));
for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of [[2,0],[-2,0],[0,2],[0,-2]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(nx>=18&&nx<=342&&ny>=102&&ny<=490&&!seen.has(k)&&!blocked(nx,ny)){seen.add(k);q.push([nx,ny]);}}}
for(const b of buildings){const door=m.buildingDoor(b);const accessible=q.some(([x,y])=>Math.hypot(x-door.x,y-door.y)<18);assert(accessible,`${b.kind} at ${b.x},${b.y} has no accessible approach`);}
console.log('Building footprints and dense village approach connectivity passed');
