// Build a one-file offline preview (no game/save dependencies).
const fs=require('fs'),path=require('path'),root=__dirname,out=process.argv[2]||path.join(root,'Living-Hero-2.0-Preview.html');
const data=JSON.parse(fs.readFileSync(path.join(root,'preview/items.json'))),manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json')));
const assets={};for(const file of [...manifest.variants.map(v=>v.file),...manifest.variants.flatMap(v=>v.attack?.frames.map(f=>f.file)||[]),manifest.background,manifest.faceStudies,...Object.keys(data).map(id=>'icons/'+id+'.png')]){const mime=file.endsWith('.png')?'image/png':'image/webp';assets[file]=`data:${mime};base64,${fs.readFileSync(path.join(root,file)).toString('base64')}`;}
let css=fs.readFileSync(path.join(root,'preview/style.css'),'utf8').replace('../runtime/armory.webp',assets[manifest.background]);let app=fs.readFileSync(path.join(root,'preview/app.js'),'utf8');
app=app.replace("const ITEMS=await fetch('./items.json').then(r=>r.json()), ART=await fetch('../manifest.json').then(r=>r.json());",`const ITEMS=${JSON.stringify(data)}, ART=${JSON.stringify(manifest)};\nconst ASSETS=${JSON.stringify(assets)};`);
app=app.replace("const asset=path=>'../'+path;","const asset=path=>ASSETS[path];");
if(app.includes("await fetch(")||app.includes("const asset=path=>'../'+path"))throw Error('Asset replacement incomplete');
let html=fs.readFileSync(path.join(root,'preview/index.html'),'utf8').replace('<link rel="stylesheet" href="style.css">',`<style>${css}</style>`).replace('<script type="module" src="app.js"></script>',`<script type="module">\n${app.replaceAll('</script','<\\/script')}\n</script>`);fs.writeFileSync(out,html);console.log(out,Buffer.byteLength(html));
