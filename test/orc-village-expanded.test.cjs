const fs=require('fs'),ts=require('typescript'),assert=require('node:assert/strict');
function load(file){const m={};new Function('exports',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(m);return m;}
const l=load('src/orcvillage/systems/VillageLayout.ts'),b=load('src/orcvillage/systems/VillageBuildings.ts'),g=load('src/orcvillage/systems/VillageGeometry.ts');
const buildings=[...Array.from({length:13},(_,i)=>({kind:'hut',...l.hutPlot(i)})),...Object.entries(l.villageProductionPlots).map(([kind,p])=>({kind,...p}))];
const blocked=(x,y)=>buildings.some(v=>b.buildingBlocked(x,y,v))||g.villageBarrierBlocked(x,y,true);
const q=[[360,450]],seen=new Set(['360,450']);for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of [[5,0],[-5,0],[0,5],[0,-5]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(nx>=20&&nx<=700&&ny>=100&&ny<=935&&!seen.has(k)&&!blocked(nx,ny)){seen.add(k);q.push([nx,ny]);}}}
for(const v of buildings){const p=b.buildingDoor(v);assert(q.some(([x,y])=>Math.hypot(x-p.x,y-p.y)<12),`${v.kind} door not reachable`);}
for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const p=l.villageArrival(dx,dy);assert(q.some(([x,y])=>Math.hypot(x-p.x,y-p.y)<12),'arrival not reachable');}
console.log('Expanded village building and regional route reachability passed');
const legacyNodes=[[45,125],[310,130],[55,225],[305,235],[45,335],[310,340],[100,420],[250,430],[70,270],[290,285],[35,180],[325,185],[70,390],[325,405],[35,465],[120,110],[235,110],[180,455]];
for(const [x,y] of legacyNodes){const p=l.homeResourcePosition(x,y);assert(q.some(([qx,qy])=>Math.hypot(qx-p.x,qy-p.y)<35),`resource ${x},${y} inaccessible`);}
for(let i=0;i<10;i++){const p=l.farmPlot(i);assert(q.some(([x,y])=>x>=p.x-15&&x<=p.x+p.width+15&&Math.abs(y-(p.y+p.height))<15),`farm ${i} inaccessible`);}
console.log('Expanded village resource and farm approaches passed');
