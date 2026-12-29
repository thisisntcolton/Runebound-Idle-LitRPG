import fs from 'node:fs';
import path from 'node:path';
import {ITEMS} from './registry/items.js';
const root=path.resolve(import.meta.dirname,'..');
const here=import.meta.dirname;
const hero=path.join(root,'RB-ART-004-living-hero'), armor=path.join(root,'armory/RB-ART-005-plate-mail'),pr=path.join(root,'portal-realms/PR-ART-002-emberforge/runtime/icons');
const modulePaths={
 'hero/reference/appearance.mjs':hero+'/reference/appearance.mjs',
 'hero/reference/hero-head.mjs':hero+'/reference/hero-head.mjs',
 'hero/runtime/asset-map.mjs':hero+'/runtime/asset-map.mjs',
 'hero/runtime/hero-rig.mjs':hero+'/runtime/hero-rig.mjs',
 'armor/runtime/armor-map.mjs':armor+'/runtime/armor-map.mjs',
 'armor/runtime/armored-hero.mjs':armor+'/runtime/armored-hero.mjs'
};
const modules=Object.fromEntries(Object.entries(modulePaths).map(([k,p])=>[k,fs.readFileSync(p,'utf8')]));
const candidateWeapons=JSON.parse(fs.readFileSync(here+'/preview/weapon-mappings.json','utf8'));
modules['hero/runtime/asset-map.mjs']+='\nObject.assign(ASSETS.items,'+JSON.stringify(candidateWeapons)+');\n';
const assets={};
function add(key,p){const ext=path.extname(p);assets[key]=[ext==='.webp'?'image/webp':'image/png',fs.readFileSync(p).toString('base64')]}
for(const n of ['body.png','wardrobes.png','wardrobes-tint.png','weapons.png'])add('hero/runtime/'+n,hero+'/runtime/'+n);
for(const [id,n] of [['bronze_weapon','bronze-sword.png'],['iron_weapon','iron-longsword.png']]){add('hero/runtime/weapons/'+n,hero+'/runtime/weapons/'+n);add('icons/'+id+'.png',hero+'/reference/'+n)}
for(const n of fs.readdirSync(armor+'/runtime/atlases'))add('armor/runtime/atlases/'+n,armor+'/runtime/atlases/'+n);
for(const i of Object.values(ITEMS).filter(i=>i.type==='equipment')){
 const p=armor+'/runtime/icons/'+i.id+'.png';const q=pr+'/'+i.id+'.png';if(fs.existsSync(p))add('icons/'+i.id+'.png',p);else if(fs.existsSync(q))add('icons/'+i.id+'.png',q)
}
for(const n of fs.readdirSync(here+'/preview/icons')){add('icons/'+n,here+'/preview/icons/'+n);if(n.endsWith('_weapon.png'))add('hero/runtime/weapons/'+n,here+'/preview/icons/'+n)}
add('backdrop',here+'/preview/armory.webp');
const registry=Object.fromEntries(Object.values(ITEMS).filter(x=>x.type==='equipment').map(x=>[x.id,x]));
const js=fs.readFileSync(here+'/preview/app.mjs','utf8');
const safe=s=>JSON.stringify(s).replace(/</g,'\\u003c');
const bootstrap=`
const moduleSources=${safe(modules)};
const assetData=${safe(assets)};
const registry=${safe(registry)};
const assetURLs=Object.fromEntries(Object.entries(assetData).map(([k,[type,b64]])=>[k,URL.createObjectURL(new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type}))]));
const moduleURLs={};
for(const [key,raw] of Object.entries(moduleSources)){
  const code=raw.replace(/from\\s+['"]([^'"]+)['"]/g,(m,source)=>{
    const parts=source.includes('RB-ART-004-living-hero/')?['hero',...source.split('RB-ART-004-living-hero/')[1].split('/')]:[...key.split('/').slice(0,-1),...source.split('/')];
    const norm=[];for(const p of parts){if(p==='..')norm.pop();else if(p!=='.')norm.push(p)}
    const dep=moduleURLs[norm.join('/')];if(!dep)throw Error('Missing module '+norm.join('/'));return 'from '+JSON.stringify(dep)
  });
  moduleURLs[key]=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
}
${js}
`;
const html=fs.readFileSync(here+'/preview/shell.html','utf8').replace('<!-- BUNDLE -->','<script type="module">'+bootstrap.replaceAll('</script','<\\/script')+'</script>');
fs.writeFileSync(here+'/Runebound-Hero-Sheet-Preview.html',html);
console.log('wrote standalone preview:',html.length,'characters',Object.keys(registry).length,'equipment IDs',Object.keys(assets).length,'embedded assets');
