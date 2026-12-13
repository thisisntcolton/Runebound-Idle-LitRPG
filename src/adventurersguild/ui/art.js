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

export const diceFaces = [4, 6, 8, 10, 20];
export const coverArt = {ashmere: 'watchtower', littlebranch: 'forest-road', missing_merchant: 'forest-road-large'};

const namedPortraits = {
  mm_001: ['mara', 'Guildmaster Mara Venn'], mm_003: ['mara', 'Guildmaster Mara Venn'],
  mm_002: ['nessa', 'Nessa Reed'], mm_155: ['nessa', 'Nessa Reed'],
  mm_039: ['osric', 'Osric Vale'], mm_123: ['osric', 'Osric Vale'],
  mm_096: ['harl', 'Harl'], mm_103: ['harl', 'Harl'],
  mm_071: ['brakka', 'Chief Brakka'],
};

export const npcPortrait = scene => namedPortraits[scene];

export function locationArt(scene) {
  if (scene === 'mm_013' || scene === 'mm_014' || scene === 'mm_017') return 'forest-road-large';
  if (scene === 'mm_001' || scene === 'mm_003' || scene === 'mm_160') return 'guildhall';
  if (scene === 'mm_092' || scene === 'mm_095' || scene === 'mm_096') return 'watchtower';
}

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
