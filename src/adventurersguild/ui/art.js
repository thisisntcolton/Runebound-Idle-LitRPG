const root = import.meta.env?.BASE_URL || './';
export const art = path => root + 'assets/adventurers-guild/' + path + '.png';
export const icon = (path, className = '') => `<img class="ag-icon ${className}" src="${art(path)}" alt="" aria-hidden="true">`;

export const portraits = {
  ranger: 'Woodland traveler',
  dwarf: 'Braided veteran',
  cleric: 'Hooded elder',
  wizard: 'Silver-haired scholar',
  rogue: 'Roadworn wanderer',
};

export const portraitArt = hero => Object.hasOwn(portraits, hero.portrait)
  ? 'portraits/' + hero.portrait : 'navigation/party';

export const ancestryArt = {
  Human: 'human', 'High Elf': 'elf', 'Hill Dwarf': 'dwarf', 'Lightfoot Halfling': 'halfling',
};

export const diceFaces = [4, 6, 8, 10, 12, 20, 100];
export const dieArt = sides => diceFaces.includes(sides)
  ? 'illustrated/dice/' + (sides === 100 ? 'percentile' : 'd' + sides)
  : null;

export const coverArt = {
  ashmere: 'illustrated/covers/silent-bell',
  littlebranch: 'illustrated/covers/little-branch',
  missing_merchant: 'illustrated/covers/missing-merchant',
};

const namedPortraits = {
  mm_001: ['mara', 'Guildmaster Mara Venn'], mm_003: ['mara', 'Guildmaster Mara Venn'],
  mm_002: ['nessa', 'Nessa Reed'], mm_155: ['nessa', 'Nessa Reed'],
  mm_039: ['osric', 'Osric Vale'], mm_123: ['osric', 'Osric Vale'],
  mm_096: ['harl', 'Harl'], mm_103: ['harl', 'Harl'],
  mm_071: ['brakka', 'Chief Brakka'],
};

export const npcPortrait = scene => namedPortraits[scene];

const illustratedLocations = {
  'hub/guildhall': ['mm_001', 'mm_003', 'mm_160'],
  'hub/merchant-stall': ['mm_045'],
  'merchant/oakford': ['mm_060', 'mm_138'],
  'merchant/watchtower-road': ['mm_092'],
  'merchant/goblin-camp': ['mm_066'],
  'merchant/underground-passage': ['mm_093'],
  'ashmere/bell-tower': ['start', 'tower'],
  'ashmere/village': ['saved'],
  'little-branch/great-tree': ['lb19'],
  'little-branch/cottage': ['lb46'],
};

const sceneArt = new Map([
  ...Object.entries(illustratedLocations).flatMap(([path, scenes]) =>
    scenes.map(scene => [scene, 'illustrated/' + path])),
  ...['mm_013','mm_014','mm_017'].map(scene => [scene, 'scenes/forest-road-large']),
  ...['mm_095','mm_096'].map(scene => [scene, 'scenes/watchtower']),
]);

export const locationArt = scene => sceneArt.get(scene);

export function choiceArt(choice) {
  if (choice.foes) return 'choices/combat';
  if (choice.heal) return 'choices/rest';
  if (['survival','perception','investigation','persuasion','stealth'].includes(choice.skill)) return 'skills/' + choice.skill;
  if (/^ask|speak|question|explain|tell/i.test(choice.text)) return 'choices/talk';
  if (/^search|inspect|examine|watch|read/i.test(choice.text)) return 'choices/investigate';
  if (/^take the ledger|recover|keep|collect/i.test(choice.text)) return 'choices/loot';
  if (/^follow|go|leave|depart|return|take the/i.test(choice.text)) return 'choices/follow';
  return 'choices/interact';
}
