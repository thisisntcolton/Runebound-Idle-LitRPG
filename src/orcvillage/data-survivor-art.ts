export type SurvivorArtRole='herbalist'|'miner'|'scout'|'crafter'|'woodcutter'|'farmer'|'tinkerer';

// Cast the role art by existing ID. A missing entry keeps the established atlas stand-in.
export const survivorArtRoles:Readonly<Partial<Record<number,SurvivorArtRole>>>={
 12001:'herbalist', // Talla Reedhand, forager
 12003:'miner', // Brok Flintthumb, creek mason
 12004:'tinkerer', // Morga Bellkeeper, salvager
 12005:'farmer', // Brena Waxhand, beekeeper
 12006:'woodcutter', // Rusk Thornbinder, hedge layer
 12009:'crafter', // Nara Splitbark, carpenter
 12010:'scout', // Thorn Stonewake, ruin surveyor
};
