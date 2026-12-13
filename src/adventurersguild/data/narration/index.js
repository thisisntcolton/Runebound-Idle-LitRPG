import manifest from './foundation/manifest.json' with {type:'json'};
import pack0 from './foundation/adventuring/rest.json' with {type:'json'};
import pack1 from './foundation/combat/critical.json' with {type:'json'};
import pack2 from './foundation/combat/defeat.json' with {type:'json'};
import pack3 from './foundation/combat/melee.json' with {type:'json'};
import pack4 from './foundation/combat/misses.json' with {type:'json'};
import pack5 from './foundation/combat/ranged.json' with {type:'json'};
import pack6 from './foundation/creatures/wolves.json' with {type:'json'};
import pack7 from './foundation/exploration/checks.json' with {type:'json'};
import pack8 from './foundation/magic/healing.json' with {type:'json'};
import pack9 from './foundation/social/checks.json' with {type:'json'};

// Register additional packs here; the combat and adventure rules do not import individual packs.
export const narrationPacks = [{
  manifest,
  files:{
    'adventuring/rest.json':pack0,
    'combat/critical.json':pack1,
    'combat/defeat.json':pack2,
    'combat/melee.json':pack3,
    'combat/misses.json':pack4,
    'combat/ranged.json':pack5,
    'creatures/wolves.json':pack6,
    'exploration/checks.json':pack7,
    'magic/healing.json':pack8,
    'social/checks.json':pack9,
  },
}];
