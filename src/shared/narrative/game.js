import {createNarrativeAdapter} from './engine.js';
import {createNarrativeRegistry} from './registry.js';
import {styleProfile} from './language.js';

// A small, independently versioned local pack. No imports from other games.
export function createGameNarrator(game, rows, profile) {
  const registry=createNarrativeRegistry([{
    manifest:{schemaVersion:2,id:game+'-sample',scope:game,version:'1.0.0',count:rows.length,files:{'sample.json':rows.length}},
    files:{'sample.json':rows},
  }]);
  return createNarrativeAdapter({game,registry,style:styleProfile(profile)});
}
