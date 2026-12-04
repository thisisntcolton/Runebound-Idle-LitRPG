import type {Building} from './Economy';
/** Stable plot identity prevents existing buildings from moving when construction order differs. */
export const villageProductionPlots:Record<Exclude<Building,'hut'|'chest'>,{x:number;y:number;district:'industrial'|'civic'|'agricultural'}>={
 yard:{x:112,y:265,district:'industrial'},mill:{x:180,y:265,district:'industrial'},quarry:{x:248,y:265,district:'industrial'},
 smith:{x:112,y:313,district:'industrial'},stockpile:{x:180,y:313,district:'industrial'},farm:{x:248,y:313,district:'agricultural'},
 hall:{x:112,y:361,district:'civic'},tower:{x:180,y:361,district:'civic'},barracks:{x:248,y:361,district:'civic'},fortress:{x:112,y:409,district:'civic'}
};
