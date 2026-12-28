import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {at,entries,info,actor,effects,scenes} from './export.mjs';
import {hero} from './hero.mjs';
import {previews} from './preview.mjs';
const actorFrames={};
for(const [name,h] of [['slime',39],['boar',70],['wolf',66]])actorFrames[name]=await actor(name,h);
const heroData=await hero();await scenes();await effects();
entries.weapons={};
for(const [id,name,sha] of [['bronze_weapon','bronze-sword','001c2b85c72bb97f0474114156fc1e54a6274957'],['iron_weapon','iron-longsword','0e4256e25567101a10e7ac35efe8b3e231cf3be5']]){
 const p='runtime/battle/weapons/'+name+'.png';fs.copyFileSync(at('reference/'+name+'.png'),at(p));
 entries.weapons[id]={sheet:'battle/weapons/'+name+'.png',grip:[15.5,47.5],baseTip:[57,6],baseAngleDeg:-44,scale:.82,source:'public/assets/runebound/runtime/gear/'+name+'.png',sourceGitBlob:sha,...await info(p)};
}
entries.sourceReference={main:'7cd81fecc799218c5e8d68c1d1541f6a2deda41c',contract:'docs/runebound-last-flame/ART-REQUEST.md',actorRegistry:'src/data/monsters.js',battleRenderer:'src/data/battle-art.js',appearance:'src/data/appearance.js',originalArtRefs:{slime:'0e0a7c05fc2b04d4558737f7f363ffa27e796fd1',boar:'dd878aafef6d153f55352255a9ac404486fb24e4',wolf:'28bb6f9b037cc5adf162b8ac2d1e29b973ac3120',meadow:'361c6baef5a4351d2a738948f4fa1a469329267d',forest:'c9b6a567d3e102886b1b3a34dd2fe897efdc1e75'}};
entries.sourceFiles=await Promise.all(fs.readdirSync(at('source')).filter(n=>n.endsWith('.png')).sort().map(n=>info('source/'+n)));
entries.notes=[
 'Original Runebound battle pack. No art from Blackroot, no code/save/balance changes.',
 'All frame indices and coordinates zero-based. 128×128 cells; pivot [64,116] for actors. All enemy facing left, hero right. Pose art only. The attack contact index is 3. Windups, impacts, and defeat are driven by authoritative gameplay events; no new timers or outcomes.',
 'Each actor uses one source-wide scale; the second hero source is normalized against the standing height of the first. The wolf contact pose is intentionally raised 7px.',
 'Hero layers are disjoint visible-pixel cutouts, not interchangeable rigs. Composite reproduces the flat source exactly. Head/hand anchors and skin/tunic mask regions are manual/pixel-based pilot approximations and require visual approval. Only supported appearance/gear combinations may use the pilot; retain existing heroBust and weapon truth for unsupported choices. Do not use the flat hero as an unconditional live default.',
 'Weapon angle is screen clockwise from rightward +x to grip-to-tip direction, rotate relative to the weapon base angle. Show weapon only for a supported sword and grip state; weapon-hidden cast/victory/defeat are visual proposals, no inventory mutation. Draw over body/outfit/hair and under foreground hand; weapons may extend beyond cell so do not use cell clipping. Original bronze/iron item art is reused unchanged as first physical kit.',
 'Preview scenes/GIFs are art-only mockups, not browser screenshots or gameplay tests.',
 'Effects are new art; existing renderer currently has programmatic effects and requires a separate opt-in mapping. Preserve simple mode reduced-motion and event timing.'
];
await previews(actorFrames,heroData);
entries.previews=await Promise.all(fs.readdirSync(at('preview')).sort().map(async n=>{const p='preview/'+n;return info(p)}));
fs.writeFileSync(at('manifest.json'),JSON.stringify(entries,null,2)+'\n');
const registryMeta=({sheet,cell,size,pivot,scale,faces,clips})=>({sheet,cell,size,pivot,scale,faces,clips});
fs.writeFileSync(at('registry-candidate.json'),JSON.stringify({battleActors:Object.fromEntries(Object.entries(entries.actors).map(([id,o])=>[id,registryMeta(o)])),battleHeroPreviewOnly:{default:registryMeta(entries.hero)},battleStages:Object.fromEntries(Object.entries(entries.stages).map(([id,o])=>[id,o.path])),note:'Enemy/stage entries match current checkBattleArt; do not register flat hero as battleHeroes.default without look/gear gating and layer renderer.'},null,2)+'\n');
console.log('Built',Object.keys(entries.actors).length,'enemies',heroData.frames.length,'hero frames',Object.keys(entries.effects).length,'effects',entries.sourceFiles.length,'masters');
