// ============================================================
// THE AGE OF DOMINION — everything Era II asks a town to be
//
// Specialists, civic buildings, the Great Works, commercial orders, the
// Adventurers' Guild and its missions. Data only, no imports, and every
// number that decides a balance question is here to be changed.
//
// What outlasts an Ascension: finished Great Works and what was given to
// unfinished ones, the districts, the guild's charter, its discoveries and
// its records. What does not: specialists, anything half made, orders, and
// parties still out. Adventurers go home but remember you.
// ============================================================

const E = 'pr_emberforge_', B = 'pr_bridge_', D = 'dom_';
const MIN = 60_000, HOUR = 60 * MIN;

// ---------------- Specialists ----------------
export const WORKFORCE = {
  SKILL_LEVEL: 50,               // earned level in their skill before anyone will sign
  HIRELING_RANK: 3,              // and the first hireling must be this good
  FEE_TIMES: 1000,               // of the first hireling's own price
  RANK_COST: [1, 2, 4],          // times that fee, for ranks 1, 2 and 3
  RATE: [.15, .20, .25],         // of what you would do yourself at that work
  WAGE_SHARE: .4,                // of the value they add, per piece of work
  WAGE_FLOOR: 1,                 // gold per level of the work, at the very least
  XP: false,                     // they are paid; what they learn is theirs
  LIMITS: [0, 100_000, 1_000_000, 10_000_000],   // spending limits offered; 0 is none
};
const face = (skin, hair, hairCol, beard, cloth, build, mouth = 1, brows = 0) => ({ face: hair % 4, skin, hair, hairCol, eyes: cloth % 5, eyeCol: skin % 6, brows, mouth, beard, mark: 0, build, cloth });
const specialist = (skill, title, name, classId, look, line, equipment = {}, clip = 'attack') => ({ id: 'sp_' + skill, skill, title, name, classId, look, line, equipment, clip });
export const SPECIALISTS = [
  specialist('woodcutting', 'Master Forester', 'Isaura Fenn', 'ranger', face(3, 3, 2, 0, 10, 2), 'Marks every tree before she fells it. Has never explained what the marks mean.'),
  specialist('mining', 'Deep Earth Prospector', 'Orrin Slate', 'artisan', face(1, 8, 7, 2, 7, 2, 0), 'Taps the wall, listens, and walks somewhere else. He has not been wrong yet.', { helmet: 'iron_helmet', boots: 'iron_boots' }),
  specialist('fishing', 'Master Angler', 'Wenna Tidewell', 'wanderer', face(5, 4, 0, 0, 5, 1), 'Keeps a diary of every fish. The fish are not aware of this.', {}, 'ranged'),
  specialist('smithing', 'Foundry Engineer', 'Bertrand Coke', 'artificer', face(2, 0, 1, 2, 4, 2, 0, 2), 'Draws it first, builds it second, apologises to the ceiling third.', { legs: 'steel_legs' }),
  specialist('cooking', 'Master Chef', 'Paloma Reyes-Thorn', 'default', face(4, 6, 0, 0, 8, 1), 'Will not discuss Bumblewort. Has asked twice whether he is well.', {}, 'cast'),
  specialist('alchemy', 'Arcane Chemist', 'Doctor Lys Amaranth', 'mage', face(9, 1, 9, 0, 3, 0, 2), 'Labels everything. The labels are in a language nobody else has.', {}, 'cast'),
  specialist('farming', 'Agricultural Steward', 'Tobiah Marsh', 'druid', face(6, 5, 0, 1, 2, 2), 'Rotates the crops, the tools and, on occasion, the help.'),
  specialist('thieving', 'Guild Informant', 'Somebody Called Teal', 'rogue', face(0, 9, 0, 0, 9, 0, 2, 2), 'Applied for the post by leaving a letter in a locked drawer.'),
  specialist('runecrafting', 'Runic Scholar', 'Magister Ode Vell', 'priest', face(7, 2, 6, 0, 11, 1, 0), 'Reads runes aloud, quietly, with one hand on the desk.', {}, 'cast'),
];
export const getSpecialist = skill => SPECIALISTS.find(s => s.skill === skill);

// ---------------- Items ----------------
// The pr_bridge_ goods keep the names and pictures the Portal Realms catalogue gave them.
const res = (id, name, icon, rarity, sell, use, extra = {}) => ({ id, name, icon, type: 'resource', rarity, sell, use, keep: true, ...extra });
const part = (id, name, icon, rarity, sell, use) => res(id, name, icon, rarity, sell, use, { type: 'component' });
const MAIL = [['silverweave', 'Silverweave', 8, 'rare', 420], ['runemail', 'Runemail', 16, 'epic', 1450], ['cinderweave', 'Cinderweave', 30, 'epic', 9200]];
// Armory runbook: linked mail gives up a fifth of plate's protection for reach and accuracy.
const MAIL_SLOTS = { helmet: ['Helmet', '🪖', m => ({ def: 1.6 * m, hp: 1.6 * m })], chest: ['Chest', '🦺', m => ({ def: 3.2 * m, hp: 3.2 * m, atk: .5 * m, str: .5 * m })],
  legs: ['Legs', '👖', m => ({ def: 2.4 * m, hp: 1.6 * m, atk: .5 * m, str: .5 * m })], boots: ['Boots', '🥾', m => ({ def: .8 * m, hp: .8 * m, atk: 1 * m })] };
const mail = MAIL.flatMap(([key, name, mult, rarity, sell]) => Object.entries(MAIL_SLOTS).map(([slot, [word, icon, stats]]) => ({ id: `arm_mail_${key}_${slot}`, name: `${name} ${word}`, icon, type: 'equipment', slot, rarity,
  sell: Math.round(sell * (slot === 'chest' ? 1.2 : 1)), stats: Object.fromEntries(Object.entries(stats(mult)).map(([k, v]) => [k, Math.round(v)])), use: 'Linked mail: lighter than plate, and quicker on the draw.' })));
export const DOMINION_ITEMS = [
  res(B + 'charter_seal', 'Charter Seal', '📜', 'rare', 400, 'Paid for commercial orders. The Guild and the Great Works both ask for them.', { type: 'valuable' }),
  part(B + 'bronze_fitting', 'Bronze Fitting', '🔩', 'uncommon', 90, 'Packing Crates, field gear and the Great Works.'),
  part(B + 'stitching_cord', 'Stitching Cord', '🧵', 'uncommon', 120, 'Linked mail, Field Kits and Survey Stakes.'),
  part(B + 'trail_leather', 'Trail Leather', '🟫', 'rare', 260, 'Brought back by hunting parties. Lines mail and Field Kits.'),
  part(B + 'packing_crate', 'Packing Crate', '📦', 'uncommon', 340, 'Caravan missions, commercial orders and the Caravan Network.'),
  part(B + 'survey_stakes', 'Survey Stakes', '📍', 'uncommon', 220, 'Every surveying party plants a bundle.'),
  res(B + 'portal_essence', 'Portal Essence', '💧', 'epic', 1400, 'Attuned Keystones, and lanterns that work where lanterns do not.'),
  part(B + 'attuned_keystone', 'Attuned Keystone', '🗝️', 'epic', 5200, 'The Interrealm Caravan Network and the Grand Library.'),
  part(D + 'seasoned_beam', 'Seasoned Beam', '🪵', 'rare', 900, 'Everything large that Hearthwick builds.'),
  part(D + 'civic_girder', 'Civic Girder', '🏗️', 'epic', 4200, 'The Great Works, from the second stage on.'),
  part(D + 'field_kit', 'Field Kit', '🎒', 'rare', 1100, 'Mission gear: better odds on any mission. Used up on the way.'),
  part(D + 'warded_lantern', 'Warded Lantern', '🏮', 'epic', 3000, 'Mission gear: much better odds underground and among ruins.'),
  part(D + 'medics_satchel', "Medic's Satchel", '🩺', 'rare', 1300, 'Mission gear: halves the chance that anybody comes home hurt.'),
  res(D + 'relic_fragment', 'Relic Fragment', '🏺', 'epic', 1600, 'Recovered by the Guild. The Hall of Legends and the Academy want them.'),
  res(D + 'old_chart', 'Old Chart', '🗺️', 'rare', 700, 'Recovered by surveyors. The Library and the Caravan Network want them.'),
  { id: D + 'wayfarers_charm', name: "Wayfarer's Charm", icon: '🧭', type: 'equipment', slot: 'amulet', rarity: 'epic', sell: 9000, stats: { atk: 18, str: 16, hp: 24 }, use: 'Found once in a while by a party that did very well.' },
  { id: D + 'quartermasters_band', name: "Quartermaster's Band", icon: '💍', type: 'equipment', slot: 'ring', rarity: 'epic', sell: 9000, stats: { def: 16, hp: 26, str: 10 }, use: 'Found once in a while by a party that did very well.' },
  ...mail,
];

// ---------------- Civic buildings ----------------
const civic = (id, name, icon, sheet, cell, gold, items, desc, blurb, opens) => ({ civic: true, staffSlots: 0, cycleMs: Infinity, inputs: {}, revenue: [0, 0], id, name, icon, art: [sheet, cell], desc, blurb, cost: { gold, items }, opens });
export const DOMINION_CIVIC = Object.fromEntries([
  civic('pr_expedition_hall', "Adventurers' Guild", '🧭', 'buildings-expansion-b', 0, 6_000_000, { elder_log: 120, runite_bar: 40, maple_log: 300 },
    'Hire professional adventurers and send them on missions while you do something else.', 'The sign says QUIET PLEASE. Nobody can find out who put it up.', 'guild'),
  civic('pr_weapons_foundry', 'Advanced Foundry', '⚒️', 'building-variations', 4, 8_000_000, { steel_bar: 400, runite_bar: 60, coal: 1500 },
    'Works bars into fittings and girders, a batch at a time, for as long as you have metal.', 'Vera walked round it once and asked where the back door was. She meant to use it.', 'works'),
  civic('pr_artificers_workshop', 'Great Workshop', '⚙️', 'buildings-expansion-a', 6, 8_000_000, { yew_log: 400, elder_log: 200, steel_bar: 200 },
    'Seasons beams, stitches field gear and links mail armour.', 'There is a drawer for everything and one drawer nobody opens.', 'works'),
  civic('pr_arcane_academy', 'Arcane Academy', '🔮', 'buildings-expansion-a', 7, 14_000_000, { elder_log: 260, void_rune: 12, binding_sigil: 8 },
    'Attunes keystones, wards lanterns, and trains the adventurers you have signed.', 'Lectures are open to all. Leaving early is discouraged by the door.', 'works'),
  civic('pr_trade_guild', 'Merchant Guild', '⚖️', 'buildings-expansion-a', 2, 14_000_000, { elder_log: 200, runite_bar: 60, maple_log: 500 },
    'Two more commercial orders at a time, and larger ones than the Town Hall is trusted with.', 'The scales in the window are accurate. The ones inside are persuasive.', 'orders'),
  civic('pr_caravan_depot', 'Caravan Depot', '🛞', 'buildings-expansion-a', 3, 16_000_000, { elder_log: 260, pr_bridge_caravan_frame: 12, steel_bar: 300 },
    'Lets the Guild and the workshops draw on the Warehouse directly, and gets every party home a tenth sooner.', 'It smells of oats and rope and somewhere else.', null),
].map(b => [b.id, b]));

// ---------------- Great Works ----------------
// Each stage is an ordinary civic project, so what is given is kept exactly
// as the charters' goods are: for good, and through every Ascension.
const work = (id, name, icon, sheet, cell, blurb, stages) => ({ id, name, icon, art: [sheet, cell], blurb, stages: stages.map(([title, reward, needs, text], i) => ({ id: `gw_${id}_${i + 1}`, work: id, stage: i + 1, name: `${name}: ${title}`, title, icon, text, reward, needs,
  building: 'pr_town_hall', after: i ? [`gw_${id}_${i}`] : ['freehold_charter'], dominion: true })) });
export const GREAT_WORKS = [
  work('wall', 'Hearthwick Great Wall', '🧱', null, 'wall', 'The first wall was there to keep Hearthwick in. This one faces the other way.', [
    ['Foundations', 'A raid shuts your businesses for half as long.', { gold: 8_000_000, oak_log: 3000, willow_log: 1500, iron_bar: 400, coal: 1000 }, 'Every sort of timber there is, and somebody to argue about where the corner goes.'],
    ['Ramparts', 'Raiders no longer get at your stockrooms.', { gold: 25_000_000, maple_log: 2000, yew_log: 900, steel_bar: 600, dom_seasoned_beam: 40, pr_bridge_bronze_fitting: 120 }, 'High enough to see over the edge. People have started bringing lunch.'],
    ['The Gatehouse', 'Raiders no longer reach the treasury: a raid takes no gold.', { gold: 80_000_000, elder_log: 700, heartwood_log: 60, dom_civic_girder: 40, minor_rune: 200, void_rune: 25 }, 'Marrow has asked to lay the last stone. He has asked four times.']]),
  work('market', 'Grand Market', '🎪', 'buildings-expansion-a', 2, 'Forty stalls, one roof, and a bell that means either noon or a bargain.', [
    ['The Square', 'One more commercial order at a time.', { gold: 10_000_000, maple_log: 1200, wheat: 2000, root_veg: 1500, bronze_bar: 800, pr_bridge_packing_crate: 30 }, 'Clear the ground, pave it, and tell the pigeons.'],
    ['The Arcades', 'New commercial orders arrive every five hours instead of eight.', { gold: 30_000_000, yew_log: 700, moon_gourd: 500, bread: 600, sage_elixir: 150, dom_seasoned_beam: 45 }, 'Feed the builders, dose the merchants, roof the lot.'],
    ['The Exchange', 'One more order, and every order pays an extra Charter Seal.', { gold: 90_000_000, sunfruit: 300, leviathan_steak: 200, dom_civic_girder: 35, pr_bridge_charter_seal: 40, greater_rune: 150 }, 'A counting house with a dome. The dome was not in the drawings.']]),
  work('foundry', 'Royal Foundry', '🔥', 'building-variations', 4, 'There has never been a king of Hearthwick. The Foundry is Royal anyway. It has the bearing.', [
    ['The Great Hearth', 'Every workshop batch finishes a quarter sooner.', { gold: 12_000_000, coal: 4000, iron_bar: 900, steel_bar: 600, copper_ore: 3000 }, 'One fire, lit once.'],
    ['The Bellows Hall', 'The Advanced Foundry uses a fifth less metal.', { gold: 35_000_000, mythril_bar: 400, runite_bar: 150, dom_seasoned_beam: 40, pr_bridge_bronze_fitting: 150 }, 'You will be able to hear it from the Meadow.'],
    ['The Crown Mould', 'The Great Workshop can link Cinderweave mail.', { gold: 100_000_000, dom_civic_girder: 45, pr_emberforge_ember_steel: 80, pr_emberforge_heatstone: 40, void_rune: 30 }, 'It takes metal from the other side of the door, and it takes a great deal of it.']]),
  work('library', 'Grand Library', '📚', 'buildings-expansion-b', 1, 'Sable Quill has been carrying it about in her head. She would like to put it down.', [
    ['The Reading Room', 'Adventurers learn a quarter more from every mission.', { gold: 10_000_000, yew_log: 600, rune_essence: 1500, dom_old_chart: 10, herb_mooncap: 600 }, 'Shelves first. The books will follow. Books do.'],
    ['The Stacks', 'Discoveries turn up half as often again.', { gold: 30_000_000, elder_log: 500, greater_rune: 120, dom_old_chart: 25, dom_seasoned_beam: 35 }, 'It goes down further than it goes up.'],
    ['The Closed Shelf', 'A mission can never end with nothing: the notes alone bring back an Old Chart.', { gold: 85_000_000, blank_tome: 20, pr_bridge_attuned_keystone: 6, dom_civic_girder: 30, dom_relic_fragment: 30 }, 'Twenty empty books. By the morning after, they were not empty.']]),
  work('caravans', 'Interrealm Caravan Network', '🛞', 'buildings-expansion-a', 3, 'Roads, waystations, and a timetable that everyone agrees is a brave attempt.', [
    ['Waystations', "The portal's hold takes 120 more cargo.", { gold: 12_000_000, maple_log: 1500, bread: 800, pr_bridge_packing_crate: 40, pr_bridge_caravan_frame: 10, coal: 1500 }, 'A dry floor, a stove and a bell, every six miles.'],
    ['The Paved Road', 'Missions take fifteen in every hundred less time.', { gold: 35_000_000, dom_old_chart: 20, pr_emberforge_basalt_plate: 150, dom_seasoned_beam: 40, healing_salve: 300 }, 'Basalt, because it does not mind.'],
    ['The Timetable', "One more cargo shipment through the door at a time.", { gold: 100_000_000, pr_bridge_attuned_keystone: 8, pr_bridge_caravan_frame: 60, dom_civic_girder: 40, pr_bridge_charter_seal: 50 }, 'Keystones at both ends, so that the road knows where it is going.']]),
  work('legends', 'Hall of Legends', '🏛️', 'buildings-expansion-b', 2, 'For everybody who went out and came back, and a room at the end for the ones who are only late.', [
    ['The Long Gallery', 'Room for three more adventurers on the books.', { gold: 15_000_000, elder_log: 400, mythril_bar: 300, dom_relic_fragment: 8, strength_potion: 100 }, 'Leave space on the walls. There will be more.'],
    ['The Infirmary', 'Hurt adventurers recover in half the time.', { gold: 40_000_000, healing_salve: 500, herb_kingsleaf: 200, dom_seasoned_beam: 45, dom_relic_fragment: 20 }, 'The nicest room in the building, on purpose.'],
    ['The Eternal Flame', 'Adventurers stay signed through an Ascension.', { gold: 120_000_000, dom_civic_girder: 50, void_rune: 60, pr_bridge_portal_essence: 20, dom_relic_fragment: 45, pr_bridge_charter_seal: 60 }, 'A fire that the loop does not get to put out.']]),
];
export const getWork = id => GREAT_WORKS.find(w => w.id === id);

// ---------------- Workshop batches ----------------
const make = (building, id, name, minutes, fee, input, output, extra = {}) => ({ id, building, name, ms: minutes * MIN, fee, input, output, ...extra });
const mailBatch = (key, bar, n, fee, extra) => Object.keys(MAIL_SLOTS).map((slot, i) => make('pr_artificers_workshop', `mail_${key}_${slot}`, `Link ${MAIL.find(m => m[0] === key)[1]} ${MAIL_SLOTS[slot][0]}`, 30, fee,
  { [bar]: n + [0, 3, 2, 0][i], [B + 'stitching_cord']: 3, [B + 'trail_leather']: 1 + (slot === 'chest' ? 1 : 0) }, { [`arm_mail_${key}_${slot}`]: 1 }, { mail: true, ...extra }));
export const RECIPES = [
  make('pr_weapons_foundry', 'fitting', 'Cast Bronze Fittings', 6, 6_000, { bronze_bar: 12, coal: 6 }, { [B + 'bronze_fitting']: 4 }),
  make('pr_weapons_foundry', 'girder', 'Roll a Civic Girder', 25, 60_000, { steel_bar: 14, runite_bar: 2, coal: 24, [B + 'bronze_fitting']: 4 }, { [D + 'civic_girder']: 1 }),
  make('pr_artificers_workshop', 'cord', 'Twist Stitching Cord', 6, 5_000, { silkleaf: 3, herb_sagewort: 10 }, { [B + 'stitching_cord']: 4 }),
  make('pr_artificers_workshop', 'beam', 'Season a Beam', 12, 15_000, { maple_log: 12, yew_log: 6, elder_log: 3 }, { [D + 'seasoned_beam']: 1 }),
  make('pr_artificers_workshop', 'crate', 'Knock Together Packing Crates', 8, 8_000, { willow_log: 16, oak_log: 20, [B + 'bronze_fitting']: 2 }, { [B + 'packing_crate']: 2 }),
  make('pr_artificers_workshop', 'stakes', 'Cut Survey Stakes', 6, 5_000, { yew_log: 4, [B + 'stitching_cord']: 1 }, { [B + 'survey_stakes']: 3 }),
  make('pr_artificers_workshop', 'kit', 'Pack a Field Kit', 12, 18_000, { [B + 'stitching_cord']: 2, [B + 'bronze_fitting']: 2, iron_bar: 10, bread: 4 }, { [D + 'field_kit']: 1 }),
  make('pr_artificers_workshop', 'satchel', "Fill a Medic's Satchel", 12, 18_000, { healing_salve: 8, [B + 'stitching_cord']: 2, herb_kingsleaf: 1 }, { [D + 'medics_satchel']: 1 }),
  ...mailBatch('silverweave', 'mythril_bar', 6, 40_000), ...mailBatch('runemail', 'runite_bar', 6, 120_000), ...mailBatch('cinderweave', E + 'ember_steel', 6, 400_000, { needs: 'gw_foundry_3' }),
  make('pr_arcane_academy', 'lantern', 'Ward a Lantern', 20, 50_000, { greater_rune: 4, iron_bar: 12, [B + 'bronze_fitting']: 2 }, { [D + 'warded_lantern']: 1 }),
  make('pr_arcane_academy', 'keystone', 'Attune a Keystone', 45, 200_000, { [B + 'portal_essence']: 2, void_rune: 3, rune_essence: 40 }, { [B + 'attuned_keystone']: 1 }),
];
export const getRecipe = id => RECIPES.find(r => r.id === id);
export const BATCH_SIZES = [1, 5, 10];

// ---------------- Commercial orders ----------------
export const ORDERS = {
  EVERY_MS: 8 * HOUR, FASTER_MS: 5 * HOUR,   // the second is the Grand Market's Arcades
  PAYS: 1.15,                                 // times what the same goods would sell for one by one
  HALL: 2, MERCHANT_GUILD: 2, MERCHANT_SIZE: 2.5,
};
/** item: [how many a plain order asks for, the skill and level that make it] */
export const ORDER_KINDS = [
  { id: 'timber', name: 'Timber', who: 'The shipwrights at Low Harbour', seals: 1, goods: { oak_log: [800, 'woodcutting', 1], willow_log: [500, 'woodcutting', 10], maple_log: [320, 'woodcutting', 25], yew_log: [180, 'woodcutting', 45], elder_log: [100, 'woodcutting', 65], heartwood_log: [40, 'woodcutting', 105] } },
  { id: 'metal', name: 'Metal bars', who: 'A regiment that would rather not say which', seals: 1, goods: { bronze_bar: [260, 'smithing', 1], iron_bar: [200, 'smithing', 12], steel_bar: [150, 'smithing', 25], mythril_bar: [70, 'smithing', 45], runite_bar: [30, 'smithing', 65] } },
  { id: 'provisions', name: 'Provisions', who: 'A pilgrimage, on foot, and hungry', seals: 1, goods: { bread: [220, 'cooking', 1], root_stew: [140, 'cooking', 15], gourd_pie: [70, 'cooking', 40], leviathan_steak: [40, 'cooking', 65] } },
  { id: 'alchemy', name: 'Alchemical supplies', who: 'The infirmary at Saint Orla', seals: 2, goods: { sage_elixir: [70, 'alchemy', 12], healing_salve: [70, 'alchemy', 18], stoneskin_tonic: [50, 'alchemy', 25], strength_potion: [30, 'alchemy', 42] } },
  { id: 'runes', name: 'Runes', who: 'A lighthouse. They were specific', seals: 2, goods: { rune_essence: [260, 'runecrafting', 1], minor_rune: [80, 'runecrafting', 10], greater_rune: [36, 'runecrafting', 28], void_rune: [10, 'runecrafting', 62] } },
  { id: 'components', name: 'Manufactured components', who: 'The next town along, which would like to be more like this one', seals: 3, component: true, goods: { [B + 'bronze_fitting']: [24, 'smithing', 1], [B + 'packing_crate']: [10, 'woodcutting', 10], [D + 'seasoned_beam']: [6, 'woodcutting', 65] } },
];

// ---------------- The Adventurers' Guild ----------------
export const GUILD = {
  LEVELS: [
    { name: 'Chartered', roster: 6, party: 3, parties: 1 },
    { name: 'Respected', roster: 9, party: 4, parties: 1, cost: { gold: 12_000_000, items: { [B + 'charter_seal']: 8, runite_bar: 60 } } },
    { name: 'Renowned', roster: 12, party: 4, parties: 2, cost: { gold: 45_000_000, items: { [B + 'charter_seal']: 24, [D + 'seasoned_beam']: 20, void_rune: 15 } } },
  ],
  RANKS: ['Novice', 'Journeyman', 'Veteran', 'Champion', 'Legend'],
  RANK_XP: [0, 100, 320, 800, 1800],
  RANK_POWER: .3,                 // more power per rank above the first
  WANTED: 1.4,                    // times power, for a role the mission asks for
  BOARD: 4, BOARD_EVERY_MS: 12 * HOUR, REROLL: 25_000,
  RESIGN: .5,                     // of the recruiting price, to sign somebody again after an Ascension
  HURT_MS: [1 * HOUR, 4 * HOUR],
  TRAIN: { gold: 250_000, items: { [D + 'relic_fragment']: 2 }, xp: 90 },   // gold is per rank
  REPORTS: 12,
};
const role = (id, name, classId, price, wage, strengths, does, equipment = {}, clip = 'attack', tools = null) => ({ id, name, classId, price, wage, strengths, does, equipment, clip, tools });
/** `equipment` is what they are drawn wearing, by rank band: novice, veteran, legend. */
export const ROLES = [
  role('warrior', 'Warrior', 'warden', 450_000, 9_000, 'Caravans, hunts and anything with a door to hold', 'Stands in front.', [{ weapon: 'bronze_weapon', chest: 'bronze_chest', boots: 'bronze_boots' }, { weapon: 'iron_weapon', chest: 'steel_chest', legs: 'steel_legs', boots: 'steel_boots' }, { weapon: 'iron_weapon', helmet: 'runite_helmet', chest: 'runite_chest', legs: 'runite_legs', boots: 'runite_boots' }]),
  role('ranger', 'Ranger', 'ranger', 420_000, 8_000, 'Hunting, surveying and forests', 'Has already been there.', [{}, { boots: 'iron_boots' }, { chest: 'arm_mail_silverweave_chest', boots: 'arm_mail_silverweave_boots' }], 'ranged'),
  role('mage', 'Mage', 'mage', 520_000, 10_000, 'Ruins, rifts and rare materials', 'Knows what it does. Mostly.', [{}, {}, {}], 'cast'),
  role('healer', 'Healer', 'priest', 480_000, 9_000, 'Fewer injuries on every mission', 'Brings everybody back.', [{}, {}, {}], 'cast'),
  role('rogue', 'Rogue', 'rogue', 440_000, 8_500, 'Artifacts, locks and dungeons', 'Goes in first, quietly.', [{ weapon: 'bronze_weapon' }, { weapon: 'iron_weapon' }, { weapon: 'iron_weapon', legs: 'arm_mail_runemail_legs' }]),
  role('engineer', 'Engineer', 'artificer', 500_000, 9_500, 'Supplies, foundries and caravans', 'Mends it on the move.', [{}, { boots: 'steel_boots' }, { legs: 'mythril_legs', boots: 'mythril_boots' }]),
  role('scholar', 'Scholar', 'wanderer', 460_000, 8_000, 'More discoveries on every mission', 'Writes it down.', [{}, {}, {}], 'cast'),
];
export const getRole = id => ROLES.find(r => r.id === id);
export const GUILD_NAMES = [['Ansel', 'Brida', 'Cato', 'Delphine', 'Edric', 'Fia', 'Garrick', 'Hesper', 'Ivo', 'Jessamy', 'Kestrel', 'Lorcan', 'Mabry', 'Neve', 'Osric', 'Petronel', 'Quillon', 'Rowan', 'Sunniva', 'Tarn', 'Una', 'Verity', 'Wystan', 'Yarrow'],
  ['Ashby', 'Blackthorn', 'Copperpot', 'Dunmere', 'Eastlake', 'Farrow', 'Greaves', 'Holloway', 'Ironside', 'Kettle', 'Larkspur', 'Mossgrave', 'Nightingale', 'Oakhand', 'Pennywhistle', 'Redfern', 'Saltmarsh', 'Tallow', 'Underhill', 'Wick']];

export const MISSION_RISKS = [
  { id: 'cautious', name: 'Cautious', chance: .12, haul: .7, hurt: .4, desc: 'Turn back early. A smaller haul, and almost nobody gets hurt.' },
  { id: 'steady', name: 'Steady', chance: 0, haul: 1, hurt: 1, desc: 'The plan as written.' },
  { id: 'bold', name: 'Bold', chance: -.15, haul: 1.6, hurt: 1.8, desc: 'Push on. The best hauls, and the worst evenings.' },
];
export const MISSION_FOOD = [
  { id: 'none', name: 'What they can carry', chance: -.08, items: {}, desc: 'Nobody will thank you.' },
  { id: 'rations', name: 'Trail rations', chance: 0, items: { bread: 2 }, desc: 'Bread, and enough of it.' },
  { id: 'hot', name: 'A proper kitchen', chance: .05, items: { root_stew: 2 }, desc: 'People make better decisions after stew.' },
  { id: 'feast', name: 'Feast and physic', chance: .1, items: { gourd_pie: 1, healing_salve: 1 }, desc: 'Fed, patched and in high spirits.' },
];   // items are per person, per two hours or part of them
export const MISSION_GEAR = [
  { id: 'none', name: 'Nothing extra', item: null, chance: 0 },
  { id: 'kit', name: 'Field Kit', item: D + 'field_kit', chance: .1 },
  { id: 'lantern', name: 'Warded Lantern', item: D + 'warded_lantern', chance: .04, dark: .18 },
  { id: 'satchel', name: "Medic's Satchel", item: D + 'medics_satchel', chance: .03, hurt: .5 },
];
export const MISSION_FUNDING = [
  { id: 'lean', name: 'Lean', fee: .7, chance: -.06 }, { id: 'full', name: 'Full', fee: 1, chance: 0 }, { id: 'lavish', name: 'Lavish', fee: 1.6, chance: .06 },
];
export const CATEGORIES = { gathering: 'Gathering', hunting: 'Hunting', dungeon: 'Dungeon investigation', artifact: 'Artifact recovery', caravan: 'Caravan protection', survey: 'Regional survey', supply: 'Supply gathering', rare: 'Rare materials' };
const RAW = 3;   // raw goods come back by the cartload; made and recovered things do not
const mission = (id, name, region, scene, category, hours, level, difficulty, fee, wants, haul, extra, blurb, found) => ({ id, name, region, scene, category, hours, level, difficulty, fee, wants, blurb, found, needs: {}, ...extra,
  haul: Object.fromEntries(Object.entries(haul).map(([item, n]) => [item, item.startsWith(B) || item.startsWith(D) ? n : n * RAW])) });
/** haul: item -> how many a plain success brings back. `level` is the hero's combat level when the Guild lists it. */
export const MISSIONS = [
  mission('m_hedgerow', 'The Hedgerow Round', 'Sunlit Meadow', 'battle/meadow.png', 'gathering', .5, 1, 24, 15_000, ['ranger', 'scholar'], { herb_sagewort: 40, herb_mooncap: 18, wheat: 30 }, {},
    'Half an hour, a basket, and somebody who can tell one mushroom from the other one.', ['The Counted Hedge', 'There are nine gaps in it. There were nine last cycle, in the same places, and nobody made them.']),
  mission('m_boarrun', 'Boar on the Low Road', 'Sunlit Meadow', 'battle/meadow.png', 'hunting', 1, 10, 28, 25_000, ['ranger', 'warrior'], { [B + 'trail_leather']: 3, root_veg: 20 }, {},
    'Something large has been taking the turnips. Something larger has been taking the something large.', ['The Low Road Bell', 'Rings when a cart is coming. It has never been attached to anything.']),
  mission('m_gloomroot', 'Under Gloomroot, Properly', 'Gloomroot Forest', 'battle/forest.png', 'survey', 2, 12, 34, 45_000, ['ranger', 'scholar', 'rogue'], { yew_log: 30, [D + 'old_chart']: 1 }, { needs: { [B + 'survey_stakes']: 1 } },
    'Everybody who comes back says it was fine. The Guild would like that in writing, with measurements.', ['The Tree That Was Drawn', 'One trunk in the middle has no rings. It is the same all the way through, like a stick of rock.']),
  mission('m_timberline', 'Timber for the Yards', 'Gloomroot Forest', 'battle/forest.png', 'supply', 4, 20, 40, 70_000, ['engineer', 'warrior'], { maple_log: 90, yew_log: 45, elder_log: 18 }, {},
    'Four hours, two carts and a disagreement about ropes.', ['A Felling Mark', "Isaura's, on a stump older than Isaura."]),
  mission('m_hollowdeep', 'The Second Chamber', 'Hollowdeep Caves', 'battle/caves.png', 'dungeon', 2, 26, 42, 60_000, ['rogue', 'mage', 'warrior'], { [D + 'relic_fragment']: 1, coal: 40, mythril_ore: 10 }, { dark: true },
    'The maps disagree past here and always have. Bring a light and an open mind.', ['The Third Map', 'It agrees with neither of the others. It is the only one that is right.']),
  mission('m_ratking', "The Rat King's Ledger", 'The Rat Warrens', 'locations/mystic-rift.png', 'artifact', 4, 30, 48, 90_000, ['rogue', 'scholar'], { [D + 'relic_fragment']: 2, greater_rune: 3 }, { dark: true },
    'He kept accounts. In very small handwriting, on very small paper, and somebody wants them back.', ['The Smallest Ledger', 'It balances.']),
  mission('m_saltroad', 'The Salt Caravan', 'The Road', 'locations/the-road.png', 'caravan', 4, 35, 52, 110_000, ['warrior', 'engineer', 'healer'], { [B + 'charter_seal']: 2, moon_gourd: 25, bread: 30 }, { needs: { [B + 'packing_crate']: 2 } },
    'Eleven wagons and one opinionated mule. Keep the wagons.', ["The Mule's Opinion", 'It stopped, and would not cross the bridge. They went round. There was no bridge.']),
  mission('m_cindershard', 'Cindershard Embers', 'Cindershard Peaks', 'battle/peaks.png', 'rare', 6, 45, 60, 170_000, ['mage', 'engineer'], { mythril_ore: 25, runite_ore: 12, herb_emberpetal: 25, [B + 'portal_essence']: 1 }, {},
    'The mountain grumbles. Take that as a no, and then take the good ore.', ['A Warm Stone', 'It is still warm. It has been three weeks.']),
  mission('m_kingsleaf', "The Healer's List", 'Cindershard Peaks', 'battle/peaks.png', 'supply', 2, 48, 54, 80_000, ['healer', 'ranger'], { herb_kingsleaf: 10, herb_voidbloom: 12, healing_salve: 8 }, {},
    'Everything on it grows in places that nobody would choose to stand.', ['The Name on the List', 'The last line is not a herb. It is Mirella.']),
  mission('m_spire', 'A Night Above the Spire', 'Dragonspire', 'battle/dragonspire.png', 'survey', 8, 70, 76, 300_000, ['ranger', 'scholar', 'healer'], { [D + 'old_chart']: 4, [B + 'portal_essence']: 2, runite_ore: 14 }, { needs: { [B + 'survey_stakes']: 2 } },
    'Not to fight anything. To sit, and count what moves, and be awake at the end of it.', ['What Moved', 'Four things. Three of them were expected.']),
  mission('m_hoard', 'What the Drakes Sat On', 'Dragonspire', 'battle/dragonspire.png', 'artifact', 6, 75, 82, 260_000, ['warrior', 'rogue', 'mage'], { [D + 'relic_fragment']: 5, void_rune: 3, runite_bar: 6 }, {},
    'A hoard is only a museum with poor access.', ['The First Coin', "It has Hearthwick on the back. Hearthwick has never minted a coin."]),
  mission('m_ridge', 'Beyond the Ridge', 'The Wastes', 'battle/repo_camp.png', 'dungeon', 4, 80, 84, 200_000, ['engineer', 'rogue', 'scholar'], { glitched_ore: 22, orphaned_shard: 6, [B + 'portal_essence']: 2, [D + 'relic_fragment']: 2 }, { dark: true },
    'Ferrin drew the route. He is honest about why he will not walk it.', ['A Form, Filled In', 'Purpose of visit: to see. Duration of stay: —']),
  mission('m_cinderwake', 'The Cinderwake Run', 'Emberforge', 'realms/cinderwake-foundry.webp', 'caravan', 6, 85, 90, 320_000, ['warrior', 'engineer', 'mage'], { [E + 'ember_steel']: 8, [E + 'brass_cog']: 10, [B + 'charter_seal']: 3 }, { realm: 'emberforge', needs: { [B + 'packing_crate']: 3 } },
    'Through the door with crates, and back through it with better ones.', ["Ister's Second Kettle", 'She did not say there was a first one missing.']),
  mission('m_basalt', 'The Unlit Terrace', 'Emberforge', 'realms/basalt-survey.webp', 'rare', 8, 90, 98, 420_000, ['mage', 'engineer', 'healer'], { [E + 'heatstone']: 12, [E + 'basalt_plate']: 30, [E + 'cinder_iron']: 25, [B + 'portal_essence']: 3 }, { realm: 'emberforge', dark: true },
    'There is a terrace nobody works. Odell has asked for a sample and declined to say of what.', ['The Cold Seam', 'Every other rock on the terrace is hot. This one is holding its breath.']),
];
export const getMission = id => MISSIONS.find(m => m.id === id);
/** Now and then, from a party that did very well. */
export const RARE_FINDS = [D + 'wayfarers_charm', D + 'quartermasters_band', 'arm_mail_silverweave_boots', 'arm_mail_runemail_helmet', 'blank_tome'];
export const MISSION_ODDS = { BASE: .3, SCALE: .45, MIN: .08, MAX: .95, TRIUMPH: .22, PARTIAL: .55, HURT: .16, DISCOVERY: .22, SCHOLAR: .12, HEALER: .6, RARE: .08, HAUL: { triumph: 1.5, success: 1, partial: .5, failure: 0 }, XP_HOUR: 22 };
export const MISSION_LINES = {
  setout: ['{who} was first through the gate and would like that noted.', 'They left on time, which {who} is still talking about.', '{who} checked the straps twice. Nobody has let them forget it.'],
  good: ['{who} found the easy way, and then found out why nobody used it, and used it anyway.', 'The weather broke in their favour. {who} took the credit.', '{who} talked somebody out of an ambush by asking whether they were hungry.', 'A locked gate, and {who}, and then an unlocked gate.'],
  bad: ['The bridge on the map was not on the river. {who} was, briefly.', '{who} heard something following them. It was following something else. That was worse.', 'A wheel, a rock, and a long silence from {who}.', 'They lost an hour to fog and {who} lost a boot to it.'],
  triumph: ['And then {who} did something that the others have agreed not to exaggerate, because they do not need to.', 'At the last, {who} simply would not turn round. They were right.'],
  success: ['The work was done as asked. {who} signed for it.', 'They came home tired, whole and slightly smug.'],
  partial: ['They got about half of what they went for, and all of themselves.', 'It was going well until it was not. {who} called it, and called it correctly.'],
  failure: ['There was nothing to bring back, so they brought back {who}.', 'They turned round a mile short. It was the right mile.'],
};

// ---------------- Quests ----------------
const step = (text, key, count = 1) => ({ text, key, count });
const quest = (n, name, giver, brief, steps, reward, view, unlocks, requires, offer, main = false) => ({ id: `dom_q${String(n).padStart(2, '0')}`, name, giver, brief, goal: { kind: 'steps', steps }, reward, view, unlocks, main, badge: 'DOMINION',
  when: { era: 2, ...(requires ? { requires } : {}) }, offer: `[ QUEST ] ${offer}` });
export const DOMINION_QUESTS = [
  quest(1, 'More Hands Than Yours', 'Old Marrow', 'One good worker per trade got Hearthwick this far. The next stretch wants professionals, and professionals want paying.', [step('Sign a specialist', 'dom.hired')], { gold: 100_000, items: { [B + 'charter_seal']: 2 } }, 'workforce', 'A second pair of hands in every trade.', null, 'Marrow has drawn up a wage bill. He is sitting down.', true),
  quest(2, 'A Day’s Work', 'Old Marrow', 'Let them get on with it, and pay them for it.', [step('Specialists finish 250 pieces of work', 'dom.worked', 250)], { gold: 150_000 }, 'workforce', 'Nothing. That is what makes it work.', 'dom_q01', 'Somebody is whistling in the yard, and it is not Baldric.'),
  quest(3, 'Every Trade in Town', 'Old Marrow', 'Nine trades. Nine people who are better at them than anybody needs to be.', [step('Sign all nine specialists', 'dom.trades', 9)], { gold: 2_000_000, items: { [B + 'charter_seal']: 10 } }, 'workforce', 'A very long table at the harvest supper.', 'dom_q02', 'There is one empty peg left by the workshop door. Then there are several.'),
  quest(4, 'Signed, Sealed', 'Pell the Younger', 'There are orders pinned up in the Town Hall from places that are not Hearthwick. Fill one.', [step('Deliver a commercial order', 'dom.orders')], { gold: 100_000, items: { [B + 'charter_seal']: 2 } }, 'orders', 'Charter Seals, which other people turn out to want.', 'dom_q01', 'Pell has found the Town Hall noticeboard and read all of it aloud.', true),
  quest(5, 'A Name for Reliability', 'Pell the Younger', 'Fill enough of them that people stop checking the crates.', [step('Deliver 15 commercial orders', 'dom.orders', 15)], { gold: 1_000_000, items: { [B + 'charter_seal']: 8 } }, 'orders', 'A reputation.', 'dom_q04', 'The lighthouse has written again. They were specific.'),
  quest(6, 'The Ward', 'Forge-Sister Vera', 'The workshops have run out of wall to lean on. Open the ground beyond the Quarter.', [step("Open the Craftsmen's Ward", 'dom.ward')], { gold: 500_000 }, 'town', "Ground for the Adventurers' Guild, the Advanced Foundry and the Great Workshop.", 'dom_q04', 'Vera has started building on ground you do not own. She would like you to catch up.', true),
  quest(7, 'Not From Round Here', 'Sergeant Holt', "Somebody has to go and see. Build the Adventurers' Guild and sign three people who are paid to.", [step("Build the Adventurers' Guild", 'dom.built.pr_expedition_hall'), step('Sign three adventurers', 'dom.recruited', 3)], { gold: 500_000, items: { [D + 'field_kit']: 2 } }, 'guild', 'Professional missions.', 'dom_q06', 'There is a queue outside a building that is not finished.', true),
  quest(8, 'The First Party', 'Sergeant Holt', 'Pick the people, pack the food, pay the bill, and let them go without you.', [step('Bring a party home', 'dom.missions')], { gold: 300_000, items: { [B + 'charter_seal']: 3 } }, 'guild', 'The knack of not looking at the gate.', 'dom_q07', 'Holt has the map out. All of it.', true),
  quest(9, 'By the Book', 'Sergeant Holt', 'A guild that only hunts is a hunting club.', [step('Succeed in five different kinds of mission', 'dom.kinds', 5)], { gold: 1_500_000, items: { [D + 'warded_lantern']: 2 } }, 'guild', 'A guild with range.', 'dom_q08', 'Holt has made a chart of what the Guild is good at. It is one bar.'),
  quest(10, 'Things Worth Knowing', 'Sable Quill', 'They keep coming back with goods. Sable would like them to come back with sentences.', [step('Bring home six discoveries', 'dom.found', 6)], { gold: 2_000_000, items: { [D + 'old_chart']: 5 } }, 'guild', 'A shelf in the Library with your handwriting on it.', 'dom_q08', 'Sable Quill has asked what they saw. Nobody had thought to.'),
  quest(11, 'Made Here', 'Forge-Sister Vera', 'A town that buys its beams is a town that can be told no.', [step('Finish 20 workshop batches', 'dom.batches', 20)], { gold: 800_000, items: { [B + 'bronze_fitting']: 20 } }, 'works', 'Everything the Great Works will ask for.', 'dom_q06', 'Vera would like it known that the drawer is supposed to stick.'),
  quest(12, 'Something That Stays', 'Old Marrow', 'Finish one stage of a Great Work. Any of them. He does not mind which. He minds.', [step('Finish a stage of a Great Work', 'dom.stages')], { gold: 2_000_000, items: { [B + 'charter_seal']: 6 } }, 'greatworks', 'The first thing here that no cycle can take back.', 'dom_q04', 'Marrow has been pacing out something very large.', true),
  quest(13, 'A Wonder of Anywhere', 'Old Marrow', 'Finish one, all the way to the top.', [step('Complete a Great Work', 'dom.wonders')], { gold: 10_000_000, items: { [B + 'attuned_keystone']: 1 } }, 'greatworks', 'A view.', 'dom_q12', 'People have begun giving directions by it.', true),
  quest(14, 'Where the Old Magic Went', 'Mirella the Hedge-Witch', 'The ground by the old gate hums. Put something there that hums back.', [step('Open the Arcane District', 'dom.arcane'), step('Attune a Keystone', 'dom.made.keystone')], { gold: 4_000_000, items: { [B + 'portal_essence']: 3 } }, 'town', 'Ground for the Academy, the Merchant Guild and the Caravan Depot.', 'dom_q11', 'Mirella put her ear to the paving and laughed.', true),
  quest(15, 'The Age of Dominion', 'Old Marrow', 'All six. He has stopped pretending that he is not counting.', [step('Complete all six Great Works', 'dom.wonders', 6)], { gold: 50_000_000, items: { [B + 'attuned_keystone']: 3 } }, 'greatworks', 'Nothing further. That was the point of it.', 'dom_q13', 'Hearthwick is on other people’s maps now.', true),
];

const tally = (c, key) => c.state.portalRealms?.tally?.[key] || 0;
const deed = (id, icon, name, desc, key, n, extra = {}) => ({ id: D + id, icon, name, desc, era: 2, cond: c => tally(c, key) >= n, ...extra });
export const DOMINION_ACHIEVEMENTS = [
  deed('a_payroll', '🧾', 'On the Payroll', 'Sign your first specialist', 'dom.hired', 1),
  deed('a_guilds', '🛠️', 'Nine Trades, Nine Masters', 'Have a specialist in every trade', 'dom.trades', 9, { title: 'Employer of Record' }),
  deed('a_work', '⏱️', 'Somebody Else Did It', 'Specialists finish 10,000 pieces of work', 'dom.worked', 10_000),
  deed('a_orders', '📦', 'Paid on Delivery', 'Deliver 50 commercial orders', 'dom.orders', 50, { title: 'Purveyor' }),
  deed('a_party', '🧭', 'Without You', 'Bring home your first party', 'dom.missions', 1),
  deed('a_missions', '🏕️', 'A Going Concern', 'Bring home 50 parties', 'dom.missions', 50, { title: 'Guildmaster' }),
  deed('a_found', '🔎', 'Everything Worth Finding', 'Make every discovery the Guild knows of', 'dom.found', MISSIONS.length, { title: 'The Curious' }),
  deed('a_legend', '🌟', 'Local Legend', 'See an adventurer reach the highest rank', 'dom.legend', 1),
  deed('a_wonder', '🏛️', 'It Is Still There', 'Complete a Great Work', 'dom.wonders', 1, { title: 'Builder' }),
  deed('a_dominion', '👑', 'Dominion', 'Complete all six Great Works', 'dom.wonders', 6, { title: 'of the Dominion' }),
];
