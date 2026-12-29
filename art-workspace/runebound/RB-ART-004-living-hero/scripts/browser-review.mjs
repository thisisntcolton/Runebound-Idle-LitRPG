import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {dirname,join,resolve,extname} from 'node:path';
import fs from 'node:fs';
import http from 'node:http';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const server=http.createServer((req,res)=>{try{const p=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+'/'))throw Error('bad path');let mime={'.html':'text/html','.mjs':'text/javascript','.png':'image/png','.webp':'image/webp','.json':'application/json'}[extname(p)]||'application/octet-stream';res.setHeader('Content-Type',mime);res.end(fs.readFileSync(p));}catch{res.statusCode=404;res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;try{browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});const page=await browser.newPage({viewport:{width:1200,height:780},reducedMotion:'reduce'});let errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400&& !r.url().endsWith('favicon.ico'))errors.push(r.status()+' '+r.url())});await page.goto('http://127.0.0.1:'+server.address().port+'/preview/index.html');await page.waitForFunction(()=>window.__review);
 const scenarios=[
 {classId:'rogue',clip:'idle',phase:0,weapon:'iron_weapon'}, {classId:'paladin',clip:'attack',phase:.58,weapon:'starfall_weapon',look:{face:2,skin:6,hair:2,hairCol:5,eyes:4,eyeCol:4,brows:2,mouth:1,beard:3,mark:1,build:2,cloth:3}},
 {classId:'necromancer',clip:'cast',phase:.6,weapon:'lantern-staff',look:{face:4,skin:9,hair:5,hairCol:6,eyes:1,eyeCol:6,brows:0,mouth:2,beard:0,mark:4,build:0,cloth:5}},
 {classId:'ranger',clip:'ranged',phase:.65,weapon:'bow',look:{skin:4,hair:3,hairCol:8,face:1,eyes:2,eyeCol:3,brows:1,mouth:1,beard:0,mark:2,build:1,cloth:2}},
 {classId:'warden',clip:'guard',phase:.46,weapon:'vulkan_hammer',look:{skin:7,hair:8,face:2,beard:4,build:2,cloth:1}},
 {classId:'druid',clip:'defeat',phase:1,weapon:'unknown',look:{skin:8,hair:4,hairCol:4,build:0,cloth:10,mark:3}}
 ];
 for(let i=0;i<scenarios.length;i++){await page.evaluate(s=>window.__review.set(s),scenarios[i]);await page.waitForTimeout(130);await page.locator('#hero').screenshot({path:join(root,'previews','review-'+i+'.png')});}
 await page.evaluate(s=>window.__review.set(s),scenarios[1]);await page.screenshot({path:join(root,'previews','desktop-review.png')});await page.setViewportSize({width:390,height:844});await page.screenshot({path:join(root,'previews','phone-review.png')});if(errors.length)throw Error(JSON.stringify(errors));
 console.log(JSON.stringify({browser:'Chromium standalone art renderer only',scenarios:scenarios.length,viewportChecks:[1200,390],pageErrors:errors.length}));}
 finally{if(browser)await browser.close();server.close()}
