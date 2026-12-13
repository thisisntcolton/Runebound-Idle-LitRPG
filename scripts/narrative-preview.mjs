import fs from 'node:fs';
import path from 'node:path';
import irne from '../src/shared/narrative/package.json' with {type:'json'};
import {createNarrativeAdapter} from '../src/shared/narrative/engine.js';
import {createEntityRegistry} from '../src/shared/narrative/entities.js';
import {createNarrativeRegistry} from '../src/shared/narrative/registry.js';
import {styleProfile} from '../src/shared/narrative/language.js';
import {universalNarration} from '../src/shared/narrative/universal.js';

const json=file=>JSON.parse(fs.readFileSync(file,'utf8'));
function loadPack(file) {
  const manifest=json(file);
  const directory=path.dirname(path.resolve(file));
  const files=Object.fromEntries(Object.keys(manifest.files||{}).map(relative=>{
    const candidate=path.resolve(directory,relative);
    const resolved=path.relative(directory,candidate);
    if(!resolved||resolved==='..'||resolved.startsWith('..'+path.sep)||path.isAbsolute(resolved)){
      throw Error('Narration file must stay inside its pack directory: '+relative);
    }
    return [relative,json(candidate)];
  }));
  return {manifest,files};
}

async function main() {
  const [option,...args]=process.argv.slice(2);
  if(option==='--version'){console.log(irne.version);return;}
  if(option==='--validate'&&args.length){
    console.log(JSON.stringify({engine:irne.version,counts:createNarrativeRegistry(args.map(loadPack)).counts},null,2));
    return;
  }
  if(!option||option==='--help'){
    console.log('Usage: npm run narrative:preview -- --config <json file | ->\n       npm run narrative:preview -- --validate <manifest.json> [...]');
    return;
  }
  if(option!=='--config'||args.length!==1) throw Error('Use --help for preview options');
  const [file]=args;
  const request=json(file==='-'?0:file);
  const registry=request.game==='adventurers-guild'
    ?(await import('../src/adventurersguild/core/narration.js')).narrationLibrary
    :createNarrativeRegistry([universalNarration]);
  const directory=file==='-'?process.cwd():path.dirname(path.resolve(file));
  for(const manifest of request.packs||[]) registry.register(loadPack(path.resolve(directory,manifest)));
  const entities=request.profiles?createEntityRegistry():undefined;
  if(entities) entities.register(request.game,request.profiles);
  const style=styleProfile(request.style);
  const adapter=createNarrativeAdapter({game:request.game,registry,entities,style});
  const runs=request.runs??12;
  if(!Number.isInteger(runs)||runs<1||runs>100) throw Error('runs must be in [1, 100]');
  const recent=[...(request.recent||[])];
  const trace=adapter.inspect(request.event,recent);
  const samples=[];
  for(let index=0;index<runs;index++){
    const receipt=adapter.select(request.event,recent);
    samples.push(receipt);
    if(receipt) recent.push(receipt.id);
  }
  console.log(JSON.stringify({engine:irne.version,...trace,samples},null,2));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
