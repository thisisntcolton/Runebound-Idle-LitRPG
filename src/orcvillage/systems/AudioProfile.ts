export const regionalMusic = {
 3:'meadows', 4:'village', 5:'copper-creek', 6:'forgotten-ruins', 7:'briarwood', 9:'village',
} as const;

export type MusicTrack = typeof regionalMusic[keyof typeof regionalMusic] | 'exploration' | 'combat' | 'boss';
export type AmbienceTrack = 'village-day' | 'village-night' | 'forest-night' | 'forge-room';

export function musicFor(region:number,combat:boolean,boss:boolean):MusicTrack {
 if(boss)return 'boss';
 if(combat)return 'combat';
 return regionalMusic[region as keyof typeof regionalMusic]??'exploration';
}

export function ambienceFor(region:number,night:boolean,inForge:boolean):AmbienceTrack|undefined {
 if(inForge)return 'forge-room';
 if(region===4||region===9)return night?'village-night':'village-day';
 if(night&&region===7)return 'forest-night';
}
