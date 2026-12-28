import { SAVE_KEY as ALE_SAVE_KEY } from '../ale/catalog.ts';
import { decode as decodeAle } from '../ale/save.ts';
import { readSave, runebound, lineage, guild, blackroot } from './saves.js';
import { SAVE_KEY, decode } from '../godspit/progression.ts';
// Vite replaces this flag for the hosted release; direct local imports are previews.
const previewGamesEnabled = typeof __PREVIEW_GAMES__ === 'undefined' || __PREVIEW_GAMES__;

function godsPit(raw) {
  const save = decode(JSON.stringify(raw));
  if (!save) return null;
  return {
    summary: [save.champion.name, 'Level ' + save.champion.level],
    lastPlayed: Number.isSafeInteger(save.lastSeen) && save.lastSeen <= Date.now() ? save.lastSeen : null
  };
}

export const games = [
  { id:'runebound', name:'Runebound', genre:'Idle LitRPG', tagline:'Master the skills. Break the cycle.', description:'Master skills, face powerful foes, collect gear and uncover the mysteries of a world caught in a cycle.', features:['Skills and mastery','Combat and equipment','Town building and discovery'], url:'./runebound.html', accent:'#8ba9c3', symbol:'ᚱ', key:'runebound-save-v1', adapter:runebound, version:'2.0', featured:false },
  ...(previewGamesEnabled ? [
    { id:'lineage', name:'Lineage', genre:'Generational Life Simulator', tagline:'One life ends. A legacy begins.', description:'Experience life from birth to death, make meaningful decisions, build relationships, establish a family, and continue your legacy through future generations.', features:['Life choices','Relationships and family','Generational legacy'], url:'./lifesim.html', accent:'#9bac86', symbol:'❧', key:'lifesim-save-v1', adapter:lineage, featured:false },
    { id:'guild', name:'Adventurer’s Guild', genre:'Guild Management RPG', tagline:'Legends aren’t born. They’re recruited.', description:'Recruit adventurers, assemble parties, equip heroes, manage your guild, and send expeditions into dangerous territories.', features:['Recruit and equip heroes','Build your guild','Lead expeditions'], url:'./adventurersguild.html', accent:'#c39583', symbol:'⚔', key:'adventurersguild-save-v1', adapter:guild, featured:false },
  ] : []),
  { id:'blackroot', name:'Blackroot', genre:'Survival and Village Building RPG', tagline:'From ashes, a kingdom rises.', description:'Return to the ruins of your ancestral village as Gruk, an Orc determined to rebuild his clan. Gather resources, master skills, discover new settlements, recruit villagers, battle dangerous creatures, and transform Blackroot into a thriving kingdom.', features:['Survival RPG','Village Building','Exploration','Skill Progression'], url:'./orcvillage.html', accent:'#b7bd8a', symbol:'ᛉ', key:'orc-village-v1', adapter:blackroot, version:'0.8.9', featured:true }
];
if (previewGamesEnabled) games.push({
  id: 'godspit',
  name: "God's Pit",
  genre: '3D Idle Gladiator RPG',
  tagline: 'One champion. One opponent.',
  description: 'Create your champion, earn the favor of the gods, and compete in autonomous gladiatorial battles.',
  features: ['Autonomous 1v1 combat', 'Persistent champion', 'Weapon and armor upgrades'],
  url: './godspit.html',
  accent: '#d6a565',
  symbol: '⚔',
  key: SAVE_KEY,
  adapter: godsPit,
  version: '0.1'
});
games.push({
  id:'ale', name:'From Ale to Empire', genre:'Fantasy Business Simulator',
  tagline:'One barrel. A new beginning.',
  description:'Leave adventuring behind, sell beer to passing travelers, and turn a roadside stand into a Tiki Bar.',
  features:['Hands-on service','Shop upgrades','Business ledger'],
  url:'./ale-to-empire.html', accent:'#d0a060', symbol:'⚑', key:ALE_SAVE_KEY, version:'0.1',
  adapter(raw) {
    const save = decodeAle(JSON.stringify(raw));
    return save?.intro ? { summary:[save.stage === 'tiki' ? 'Tiki Bar' : 'Beer Stand', 'Day ' + save.day],
      lastPlayed:save.lastSeen > 0 && save.lastSeen <= Date.now() ? save.lastSeen : null } : null;
  }
});
export function savesForGames(storage) { return Object.fromEntries(games.map(game => [game.id, game.adapter(readSave(game.key, storage))])); }
export const featuredGame = games.find(game => game.featured) ?? games[0];
