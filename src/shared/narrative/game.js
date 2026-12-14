import {createNarrativeAdapter} from './engine.js';
import {createNarrativeRegistry} from './registry.js';
import {styleProfile} from './language.js';

// A small, independently versioned local pack. No imports from other games.
export function createGameNarrator(game, rows, profile) {
  const registry=createNarrativeRegistry([{
    manifest:{schemaVersion:2,id:game+'-sample',scope:game,version:'1.0.0',count:rows.length,files:{'sample.json':rows.length}},
    files:{'sample.json':rows},
  }]);
  const style=styleProfile(profile);
  const adapter=createNarrativeAdapter({game,registry,style});
  const recent=[];
  return {...adapter,selectResolved(event){
    const receipt=adapter.select(event,recent);
    if(receipt){
      recent.push(receipt.id);
      if(recent.length>style.recentLimit) recent.shift();
    }
    return receipt;
  },register(pack){
    if(pack?.manifest?.scope!==game&&pack?.manifest?.scope!=='universal') throw Error('Narration pack scope does not match '+game);
    registry.register(pack);
  }};

}
