// ============================================================
// EMBERFORGE — everything that is only true on the other side of the door
//
// One file, so the realm can be read, balanced or taken out in one place.
// The registries it feeds (items, skills, monsters, abilities, quests,
// achievements, codex) each import their own slice and nothing else.
//
// Three goods were already in the game before the door opened: Cinder Iron,
// Smelter Flux and Ember Steel, freighted through the Cinderworks Gate.
// They stay defined in items.js and are marked `shipped` in EMBERFORGE_30.
//
// Imports nothing: the registries import this.
// ============================================================

const E = 'pr_emberforge_';

// ---------------- Places ----------------

export const EMBERFORGE_SITES = [
  { id: 'foundry', name: 'Cinderwake Foundry', scene: 'cinderwake-foundry', icon: '🏭',
    blurb: 'Brick, brass and a kettle that is never off. Nothing here will hurt you except possibly the tea.' },
  { id: 'survey', name: 'Basalt Survey', scene: 'basalt-survey', icon: '⛏️', skill: 'mining',
    blurb: 'Black terraces with red in the cracks. The good ore is exactly as close to the red as you would expect.' },
  { id: 'halls', name: 'Smelting Halls', scene: 'smelting-halls', icon: '♨️', skill: 'smithing', quest: 'pr_q011',
    blurb: 'Four furnaces, three of them lit. The fourth is where they keep the biscuits.' },
  { id: 'depths', name: 'Crucible Depths', scene: 'crucible-depths', icon: '⚔️', fight: true, quest: 'pr_q011',
    blurb: 'Under the furnaces, where the heat goes when nobody is using it. Things have moved in.' },
  { id: 'sanctum', name: 'Warden Sanctum', scene: 'warden-sanctum', icon: '👑', fight: true, quest: 'pr_q014',
    blurb: 'One round room, one very large set of footprints, all facing the door.' },
];

export const EMBERFORGE_PEOPLE = {
  guide: { id: 'guide', name: 'Foreman Ister Coalby', short: 'Ister', role: 'Foreman', art: 'guide',
    lines: [
      ['pr_q018', 'It went out like a lamp. Forty years I have walked round that room the long way. I may go and stand in it.'],
      ['pr_q014', 'Gloves, coolant, and somebody willing. That is more than we have ever had at once. It is down there. It does not sleep, it just stops.'],
      ['pr_q011', 'You came back. Good. Iron is up the terraces, trouble is down the stairs, and the kettle is where it has always been.'],
      ['', 'You are standing in Cinderwake, and you came through a door I had propped shut with an anvil. We will talk about the anvil later. Have a look at the terraces first.'],
    ] },
  smelter: { id: 'smelter', name: 'Odell Venn', short: 'Odell', role: 'Smelting specialist', art: 'smelting_specialist',
    lines: [
      ['pr_q014', 'You are wearing the gloves. Everyone buys the gloves and nobody wears the gloves. I could cry.'],
      ['pr_q013', 'A banked furnace burns a third of the coal. It is not a secret. It is just boring, so nobody does it.'],
      ['pr_q012', 'That is Ember Steel. You will want to put it down now. No, on the stone.'],
      ['', 'Two of iron, one of flux, and enough coal to regret. If it glows orange it is hot. If it stops glowing it is still hot.'],
    ] },
  trader: { id: 'trader', name: 'Pim Astley', short: 'Pim', role: 'Trader', art: 'trader',
    lines: [
      ['pr_q016', 'The board is up. It is not work, it is favours with numbers on. Pays in Insignia, and I take Insignia.'],
      ['pr_q005', 'A crate. A real crate, with a label. Do you know how long I have been trading with people who have pockets?'],
      ['', 'I would sell you something, but everything I own is on that shelf and the shelf is what I sleep on.'],
    ] },
};

// ---------------- Items ----------------
// `ward` is how much of a heat attack a piece turns aside (systems/heat.js).

const res = (id, name, icon, rarity, sell, use) => ({ id: E + id, name, icon, type: 'resource', rarity, sell, use });
const gear = (id, name, icon, slot, rarity, sell, stats, ward = 0) =>
  ({ id: E + id, name, icon, type: 'equipment', slot, rarity, sell, stats, ...(ward ? { ward } : {}) });

export const EMBERFORGE_ITEMS = [
  res('basalt_plate', 'Basalt Plate', '⬛', 'rare', 210, 'Heavy armour, the outpost, and furnace glass.'),
  res('slag_pearl', 'Slag Pearl', '🫧', 'uncommon', 260, 'Crucible Coolant and Ashward Tonic.'),
  res('heatstone', 'Heatstone', '🔶', 'rare', 420, 'Heat-proof gear and the Ashglass Stabilizer.'),
  res('brass_cog', 'Brass Cog', '⚙️', 'rare', 240, 'Caravan Frames, heat-proof gear and the outpost.'),
  res('furnace_glass', 'Furnace Glass', '🔍', 'rare', 620, 'Lenses, helms, and the Ashglass Stabilizer.'),
  { ...res('warden_core', 'Warden Core', '🔆', 'legendary', 9000, 'Ashglass Stabilizer and the finest Emberforge gear.'), keep: true },
  { ...res('ashglass_stabilizer', 'Ashglass Stabilizer', '🔮', 'legendary', 14500, 'The Foundry Road and the Furnace Staff.'), keep: true },

  gear('cindersteel_sword', 'Cindersteel Sword', '🗡️', 'weapon', 'epic', 4200, { atk: 92, str: 112 }),
  gear('basalt_hammer', 'Basalt Hammer', '🔨', 'weapon', 'epic', 4600, { atk: 72, str: 136 }),
  gear('brassbolt_bow', 'Brassbolt Bow', '🏹', 'weapon', 'epic', 4600, { atk: 134, str: 96 }),
  gear('forge_spark_wand', 'Forge Spark Wand', '🪄', 'weapon', 'epic', 5200, { atk: 112, str: 116 }, .04),
  gear('furnace_staff', 'Furnace Staff', '🔱', 'weapon', 'legendary', 46000, { atk: 168, str: 206 }, .08),
  gear('crucible_helm', 'Crucible Helm', '⛑️', 'helmet', 'epic', 3400, { def: 46, hp: 46 }, .10),
  gear('smelter_coat', 'Smelter Coat', '🧥', 'chest', 'epic', 4400, { def: 88, hp: 90 }, .14),
  gear('basalt_legguards', 'Basalt Legguards', '👖', 'legs', 'epic', 3600, { def: 70, hp: 44 }, .06),
  // Nothing in the game wears gloves as a slot of their own, so they go where a ring would.
  gear('riveted_gloves', 'Riveted Gloves', '🧤', 'ring', 'rare', 1900, { def: 14, hp: 12, atk: 6 }, .12),
  gear('ashstep_boots', 'Ashstep Boots', '🥾', 'boots', 'epic', 3000, { def: 24, hp: 24, atk: 22 }, .06),
  gear('ember_loop', 'Ember Loop', '💍', 'ring', 'legendary', 22000, { atk: 26, str: 30, hp: 20 }, .06),
  gear('coalheart_pendant', 'Coalheart Pendant', '📿', 'amulet', 'legendary', 24000, { atk: 24, str: 28, hp: 34 }, .08),

  { id: E + 'cinderwake_insignia', name: 'Cinderwake Insignia', icon: '🎖️', type: 'valuable', rarity: 'rare', sell: 900,
    use: 'Pim at the Foundry trades goods and tomes for them.', keep: true },
  { id: E + 'founders_crucible_token', name: "Founder's Crucible Token", icon: '🪙', type: 'valuable', rarity: 'legendary', sell: 60000,
    use: 'Sells for a great deal, or trades for a Warden Core.', keep: true },

  { id: E + 'crucible_coolant', name: 'Crucible Coolant', icon: '🧊', type: 'potion', rarity: 'rare', sell: 800, duration: 600, effects: { heat: .25 } },
  { id: E + 'ashward_tonic', name: 'Ashward Tonic', icon: '🫗', type: 'potion', rarity: 'epic', sell: 2100, duration: 900, effects: { heat: .35, reduction: .10 } },
  { id: E + 'forgehand_skillet', name: 'Forgehand Skillet', icon: '🍳', type: 'food', rarity: 'epic', sell: 1300, heal: 380, duration: 900, effects: { heat: .10, damage: .06 },
    blurb: 'Cooked on the furnace door. Eaten standing up. It has never once been photographed.' },
];

/** The catalogue's thirty, and which of them the Cinderworks Gate had already brought through. */
export const EMBERFORGE_30 = {
  shipped: ['cinder_iron', 'ember_steel', 'smelter_flux'].map(id => E + id),
  added: [...EMBERFORGE_ITEMS.map(i => i.id), ...['furnace_strike', 'heat_ward', 'tempered_resolve'].map(id => `${E}tome_of_${id}`)],
};

// ---------------- Abilities ----------------
// Kept out of ABILITY_LIST: that list is the pool every boss and rift rolls
// tomes from, and an Era I player must not be handed one of these.

export const EMBERFORGE_ABILITIES = {
  furnace_strike: { id: 'furnace_strike', name: 'Furnace Strike', icon: '🔥', slot: 'strike', cooldown: 13000, rarity: 'epic', realm: 'emberforge', tome: E + 'tome_of_furnace_strike',
    desc: 'Every 13s your next hit lands for ×2.7 damage, and a closed shell does not soften it.', flavor: 'You do not swing it so much as let it go.',
    effect: { type: 'damageMult', value: 2.7, pierce: true } },
  heat_ward: { id: 'heat_ward', name: 'Heat Ward', icon: '🧯', slot: 'guard', cooldown: 0, rarity: 'epic', realm: 'emberforge', tome: E + 'tome_of_heat_ward',
    desc: 'Passive: every blow lands 8% softer, and a further 20% of any heat is turned aside.', flavor: 'Stand slightly to the left of the furnace. That is the whole technique.',
    effect: { type: 'ward', value: .08 }, passive: { heat: .20 } },
  tempered_resolve: { id: 'tempered_resolve', name: 'Tempered Resolve', icon: '⚒️', slot: 'utility', cooldown: 22000, rarity: 'epic', realm: 'emberforge', tome: E + 'tome_of_tempered_resolve',
    desc: 'Every 22s, recover 20% of your maximum health.', flavor: 'Heated, struck, cooled, and asked again.',
    effect: { type: 'regen', value: .20 } },
};

// ---------------- Work ----------------
// `realm` means it can only be done standing there. `quest` means nobody has
// shown you how yet. Levels are placed where the second hundred goes quiet.

const forge = (id, name, icon, level, xp, input, quest = 'pr_q012', baseTime = 13000) =>
  ({ id: E + id, name, icon, level, baseTime, xp, realm: 'emberforge', quest, input, output: { [E + id]: 1 } });

export const EMBERFORGE_ACTIONS = {
  mining: [
    { id: 'pr_basalt', name: 'Split Basalt', icon: '⬛', level: 75, baseTime: 9500, xp: 235, realm: 'emberforge', output: { [E + 'basalt_plate']: 1 } },
    { id: 'pr_cinder_iron', name: 'Cinder Iron Face', icon: '🟥', level: 85, baseTime: 11000, xp: 320, realm: 'emberforge', quest: 'pr_q011', output: { [E + 'cinder_iron']: 1 } },
    { id: 'pr_heatstone', name: 'Heatstone Pocket', icon: '🔶', level: 90, baseTime: 12000, xp: 390, realm: 'emberforge', quest: 'pr_q011', output: { [E + 'heatstone']: 1 } },
    { id: 'pr_deep_terrace', name: 'The Lower Terrace', icon: '⛏️', level: 120, baseTime: 13000, xp: 1420, realm: 'emberforge', quest: 'pr_q011', output: { [E + 'cinder_iron']: 2, [E + 'basalt_plate']: 1 } },
    { id: 'pr_crucible_vein', name: 'The Crucible Vein', icon: '🌋', level: 150, baseTime: 15000, xp: 3300, realm: 'emberforge', quest: 'pr_q018', output: { [E + 'cinder_iron']: 4, [E + 'heatstone']: 2 } },
  ],
  smithing: [
    { id: 'pr_flux', name: 'Mill Flux at the Halls', icon: '🧂', level: 85, baseTime: 6500, xp: 125, realm: 'emberforge', quest: 'pr_q011', input: { iron_ore: 3, coal: 3 }, output: { [E + 'smelter_flux']: 2 } },
    { id: 'pr_ember_steel', name: 'Pour Ember Steel', icon: '♨️', level: 88, baseTime: 11000, xp: 360, realm: 'emberforge', quest: 'pr_q011',
      input: { [E + 'cinder_iron']: 2, [E + 'smelter_flux']: 1, coal: 3 }, output: { [E + 'ember_steel']: 1 } },
    { id: 'pr_brass_cog', name: 'Cut Brass Cogs', icon: '⚙️', level: 90, baseTime: 8500, xp: 290, realm: 'emberforge', quest: 'pr_q015',
      input: { bronze_bar: 4, steel_bar: 1 }, output: { [E + 'brass_cog']: 2 } },
    { id: 'pr_furnace_glass', name: 'Blow Furnace Glass', icon: '🔍', level: 93, baseTime: 10500, xp: 375, realm: 'emberforge', quest: 'pr_q012',
      input: { [E + 'basalt_plate']: 2, coal: 4 }, output: { [E + 'furnace_glass']: 1 } },
    { id: 'pr_banked_steel', name: 'Banked Furnace', icon: '🔥', level: 100, baseTime: 10000, xp: 400, realm: 'emberforge', quest: 'pr_q013',
      input: { [E + 'cinder_iron']: 2, [E + 'smelter_flux']: 1, coal: 1 }, output: { [E + 'ember_steel']: 1 } },
    { id: 'pr_caravan_frame', name: 'Bolt Up a Caravan Frame', icon: '🛞', level: 104, baseTime: 14000, xp: 620, realm: 'emberforge', quest: 'pr_q015',
      input: { [E + 'ember_steel']: 1, [E + 'brass_cog']: 2, elder_log: 1 }, output: { pr_bridge_caravan_frame: 1 } },
    { id: 'pr_ashglass', name: 'Set an Ashglass Stabilizer', icon: '🔮', level: 108, baseTime: 18000, xp: 1700, realm: 'emberforge', quest: 'pr_q018',
      input: { [E + 'furnace_glass']: 4, [E + 'heatstone']: 6, [E + 'warden_core']: 1 }, output: { [E + 'ashglass_stabilizer']: 1 } },
    { id: 'pr_double_pour', name: 'Double Pour', icon: '♨️', level: 126, baseTime: 13000, xp: 1700, realm: 'emberforge', quest: 'pr_q013',
      input: { [E + 'cinder_iron']: 6, [E + 'smelter_flux']: 2, coal: 3 }, output: { [E + 'ember_steel']: 4 } },
    forge('riveted_gloves', 'Rivet a Pair of Gloves', '🧤', 88, 420, { [E + 'heatstone']: 4, steel_bar: 4, [E + 'basalt_plate']: 3 }),
    forge('cindersteel_sword', 'Forge Cindersteel Sword', '🗡️', 95, 700, { [E + 'ember_steel']: 6, runite_bar: 1 }),
    forge('basalt_hammer', 'Forge Basalt Hammer', '🔨', 98, 760, { [E + 'ember_steel']: 5, [E + 'basalt_plate']: 8 }),
    forge('ashstep_boots', 'Forge Ashstep Boots', '🥾', 96, 640, { [E + 'ember_steel']: 3, [E + 'heatstone']: 3 }),
    forge('basalt_legguards', 'Forge Basalt Legguards', '👖', 100, 800, { [E + 'ember_steel']: 4, [E + 'basalt_plate']: 10 }),
    forge('crucible_helm', 'Forge Crucible Helm', '⛑️', 102, 860, { [E + 'ember_steel']: 4, [E + 'furnace_glass']: 2, [E + 'heatstone']: 3 }),
    forge('smelter_coat', 'Stitch a Smelter Coat', '🧥', 106, 1150, { [E + 'ember_steel']: 7, [E + 'heatstone']: 6, silkleaf: 8 }),
    forge('brassbolt_bow', 'Build a Brassbolt Bow', '🏹', 103, 880, { [E + 'ember_steel']: 4, [E + 'brass_cog']: 6, elder_log: 4 }, 'pr_q015'),
    forge('forge_spark_wand', 'Set a Forge Spark Wand', '🪄', 107, 1200, { [E + 'ember_steel']: 3, [E + 'furnace_glass']: 5, [E + 'heatstone']: 4 }),
    forge('ember_loop', 'Close an Ember Loop', '💍', 114, 1700, { [E + 'warden_core']: 1, [E + 'ember_steel']: 6 }, 'pr_q018', 16000),
    forge('coalheart_pendant', 'Set a Coalheart Pendant', '📿', 122, 2100, { [E + 'warden_core']: 1, [E + 'heatstone']: 10, [E + 'furnace_glass']: 4 }, 'pr_q018', 16000),
    forge('furnace_staff', 'Raise the Furnace Staff', '🔱', 145, 4200, { [E + 'ashglass_stabilizer']: 1, [E + 'warden_core']: 2, [E + 'ember_steel']: 20 }, 'pr_q018', 18000),
  ],
  alchemy: [
    { id: 'pr_coolant', name: 'Mix Crucible Coolant', icon: '🧊', level: 80, baseTime: 9500, xp: 300, quest: 'pr_q012',
      input: { [E + 'slag_pearl']: 2, herb_kingsleaf: 1 }, output: { [E + 'crucible_coolant']: 1 } },
    { id: 'pr_tonic', name: 'Brew Ashward Tonic', icon: '🫗', level: 98, baseTime: 11000, xp: 520, quest: 'pr_q014',
      input: { [E + 'slag_pearl']: 3, [E + 'heatstone']: 1, herb_voidbloom: 2 }, output: { [E + 'ashward_tonic']: 1 } },
  ],
  cooking: [
    { id: 'pr_skillet', name: 'Forgehand Skillet', icon: '🍳', level: 86, baseTime: 11000, xp: 480, quest: 'pr_q011',
      input: { leviathan_steak: 1, emberpepper: 3, coal: 2 }, output: { [E + 'forgehand_skillet']: 1 } },
  ],
};

// ---------------- What lives under it ----------------
//
// `habit` is a creature's rhythm, read by systems/heat.js. `every` counts its
// own swings. Nothing here asks the player to react: it asks what they wore.

const drop = (id, qty = 1) => ({ item: E + id, qty });

export const EMBERFORGE_ZONE = {
  id: 'emberforge', name: 'Crucible Depths', icon: '🌋', level: 88, era: 2, realm: 'emberforge',
  desc: 'Under the furnaces. Every creature here fights hot, and what you wear against the heat matters more than what you swing.',
  monsters: [
    { id: E + 'cinder_mite', name: 'Cinder Mite', icon: '🐜', level: 90, hp: 1250, attack: 215, maxHit: 95, defense: 215, attackSpeed: 1700, gold: [330, 620], lootProfile: 'elite',
      habit: { kind: 'spit', every: 3, mult: 1.6, heat: true, name: 'Ember spit', tell: 'It glows at the seams before it spits.' },
      loot: { common: [drop('cinder_iron'), { item: 'coal', qty: [3, 6] }], uncommon: [drop('slag_pearl')],
        rare: [drop('slag_pearl', [2, 3])], epic: [drop('heatstone', [3, 5]), drop('cinderwake_insignia')], legendary: [drop('cinderwake_insignia', 4)] } },
    { id: E + 'basalt_shell', name: 'Basalt Shell', icon: '🐢', level: 94, hp: 1900, attack: 235, maxHit: 165, defense: 270, attackSpeed: 3200, gold: [400, 760], lootProfile: 'elite',
      habit: { kind: 'shell', every: 3, ms: 3200, take: .45, name: 'Shell', tell: 'It pulls in. Blows land at under half until it opens again.' },
      loot: { common: [drop('basalt_plate'), drop('cinder_iron')], uncommon: [drop('basalt_plate', [1, 3])],
        rare: [drop('basalt_plate', [3, 5])], epic: [{ item: 'runite_chest', qty: 1 }, drop('cinderwake_insignia')], legendary: [drop('cinderwake_insignia', 4)] } },
    { id: E + 'forge_wraith', name: 'Forge Wraith', icon: '👻', level: 98, hp: 1550, attack: 260, maxHit: 135, defense: 235, attackSpeed: 2700, gold: [430, 820], lootProfile: 'elite',
      habit: { kind: 'cast', every: 2, mult: 1.5, heat: true, name: 'Ember cast', tell: 'Its hands light first. Every second blow is a cast.' },
      loot: { common: [drop('slag_pearl'), { item: 'rune_essence', qty: [3, 6] }], uncommon: [drop('heatstone'), drop('slag_pearl')],
        rare: [drop('heatstone', [2, 3])], epic: [drop('cinderwake_insignia')], legendary: [drop('tome_of_heat_ward')] } },
    { id: E + 'brass_jackal', name: 'Brass Jackal', icon: '🐺', level: 102, hp: 1700, attack: 275, maxHit: 125, defense: 255, attackSpeed: 2300, gold: [460, 880], lootProfile: 'elite',
      habit: { kind: 'lunge', every: 4, quick: 700, name: 'Lunge', tell: 'It crouches, then strikes twice in a breath.' },
      loot: { common: [drop('smelter_flux', [1, 2]), { item: 'steel_bar', qty: 1 }], uncommon: [drop('brass_cog')],
        rare: [drop('brass_cog', [2, 3])], epic: [drop('cinderwake_insignia')], legendary: [drop('tome_of_tempered_resolve')] } },
    { id: E + 'crucible_warden', name: 'Crucible Warden', icon: '🤖', level: 110, boss: true, quest: 'pr_q014', hp: 9000, attack: 330, maxHit: 270, defense: 330, attackSpeed: 3100, gold: [2600, 4800], lootProfile: 'boss',
      habit: { kind: 'pulse', every: 4, mult: 1.9, heat: true, coolMs: 5200, open: 1.4, name: 'Heat pulse',
        phases: [{ under: .6, every: 3 }, { under: .3, every: 2, mult: 2.2 }],
        tell: 'It opens its chest before a heat pulse. Afterwards it has to cool, stands still, and takes 40% more.' },
      loot: { common: [drop('ember_steel', [1, 3]), drop('basalt_plate', [3, 6])], uncommon: [drop('ember_steel', [2, 4]), drop('heatstone', [2, 4])],
        rare: [drop('furnace_glass', [2, 4]), drop('heatstone', [4, 6])], epic: [drop('warden_core'), drop('cinderwake_insignia', 3)], legendary: [drop('founders_crucible_token'), drop('tome_of_furnace_strike')] } },
  ],
};
export const WARDEN = E + 'crucible_warden';
export const EMBERFORGE_CREATURES = EMBERFORGE_ZONE.monsters.map(m => m.id);

// ---------------- Quests ----------------
//
// `steps` read lifetime tallies in state.portalRealms.tally, so doing a thing
// before being asked still counts. `give` is handed over, once, by the
// player's own press; `any` takes the cheapest first.

const step = (text, key, count = 1) => ({ text, key, count });
const steps = (...list) => ({ kind: 'steps', steps: list });

export const REALM_QUESTS = [
  { id: 'pr_q001', name: 'The Door That Stayed', giver: 'Old Marrow', main: true, when: { era: 2 }, place: 'atlas',
    brief: 'The old hearth portal should have gone with the rest of the box. It did not. Look it over, ask Sable Quill what she makes of it, and feed it enough to stay open.',
    goal: steps(step('Look at the door', 'door.look'), step('Ask Sable Quill about it', 'door.ask'), step('Bank it with 200 coal and 10 rune shards', 'give.door')),
    give: { key: 'give.door', items: { coal: 200, rune_shard: 10 }, waive: 'cinderworks_gate', waived: 'The Cinderworks Gate already braced it.' },
    reward: { gold: 12000 }, unlocks: 'The way to Emberforge, and home again, free.',
    offer: '[ QUEST ] Marrow would like you to look at a door. He says it is looking back.' },
  { id: 'pr_q011', name: 'The Forge Beyond the Gate', giver: 'Foreman Ister Coalby', main: true, when: { era: 2, requires: 'pr_q001' }, place: 'foundry',
    brief: 'Go through to Cinderwake Foundry, meet whoever is keeping it lit, and split enough basalt to show you can.',
    goal: steps(step('Arrive at Cinderwake Foundry', 'site.foundry'), step('Speak to the foreman', 'met.guide'), step('Split 25 Basalt Plates', `got.${E}basalt_plate`, 25)),
    reward: { gold: 15000, items: { [E + 'smelter_flux']: 6 } }, unlocks: 'The iron face, the Smelting Halls and the Crucible Depths.',
    offer: '[ QUEST ] There is a light on, on the other side of the door.' },
  { id: 'pr_q005', name: 'The First Cargo', giver: 'Pim Astley', main: true, when: { era: 2, requires: 'pr_q011' }, place: 'cargo',
    brief: 'You can carry yourself through the door. A crate is another matter. Pack at least 20 of anything useful in Hearthwick and send it to Cinderwake.',
    goal: steps(step('Deliver one shipment of 20 goods or more', 'ship.first')),
    reward: { gold: 20000, items: { [E + 'cinderwake_insignia']: 1 } }, unlocks: 'A second cargo slot and a much larger hold.',
    offer: '[ QUEST ] Pim has a loading dock and nothing to load.' },
  { id: 'pr_q012', name: 'Iron Under Ash', giver: 'Odell Venn', when: { era: 2, requires: 'pr_q011' }, place: 'halls',
    brief: 'Bring Cinder Iron down from the terraces and pour your first Ember Steel at the Halls.',
    goal: steps(step('Gather 80 Cinder Iron', `got.${E}cinder_iron`, 80), step('Smelt 20 Ember Steel', `made.${E}ember_steel`, 20)),
    reward: { gold: 18000 }, unlocks: 'Alloy recipes: Cindersteel, heat-proof gear, furnace glass and coolant. The outpost license.',
    offer: '[ QUEST ] Odell has a furnace free and an opinion about your gloves.' },
  { id: 'pr_q013', name: 'A Furnace Needs Fuel', giver: 'Odell Venn', when: { era: 2, requires: 'pr_q012' }, place: 'halls',
    brief: 'The fourth furnace is cold for want of ordinary things. Hand over timber, coal and something for the crew to eat.',
    goal: steps(step('Hand over the supplies', 'give.fuel')),
    give: { key: 'give.fuel', items: { maple_log: 150, coal: 300 }, any: { any_food: 40 } },
    reward: { gold: 22000 }, unlocks: 'The Banked Furnace: Ember Steel for a third of the coal.',
    offer: '[ QUEST ] Three furnaces lit. The fourth is full of biscuits, for now.' },
  { id: 'pr_q014', name: 'Cooling the Crucible', giver: 'Odell Venn', when: { era: 2, requires: 'pr_q012' }, place: 'halls',
    brief: 'Nobody goes near the Warden bare-handed twice. Make a pair of Riveted Gloves and mix some Crucible Coolant.',
    goal: steps(step('Make Riveted Gloves', `made.${E}riveted_gloves`), step('Mix 5 Crucible Coolant', `made.${E}crucible_coolant`, 5)),
    reward: { gold: 26000, items: { [E + 'crucible_coolant']: 2 } }, unlocks: 'The Warden Sanctum, and the recipe for Ashward Tonic.',
    offer: '[ QUEST ] Odell would like you to keep your hands.' },
  { id: 'pr_q015', name: 'The Brass Trail', giver: 'Pim Astley', when: { era: 2, requires: 'pr_q011' }, place: 'depths',
    brief: 'The jackals are made of somebody\'s machine. Take 50 of them apart and bring back enough cogs to see how it went together.',
    goal: steps(step('Defeat 50 Brass Jackals', `slew.${E}brass_jackal`, 50), step('Recover 40 Brass Cogs', `got.${E}brass_cog`, 40)),
    reward: { gold: 24000, items: { [E + 'brass_cog']: 4 } }, unlocks: 'Patterns for Brass Cogs, Caravan Frames and the Brassbolt Bow.',
    offer: '[ QUEST ] Something down there is ticking, and it is not the clock.' },
  { id: 'pr_q016', name: 'Smoke and Stone', giver: 'Foreman Ister Coalby', when: { era: 2, requires: 'pr_q011' }, place: 'depths',
    brief: 'Clear the stairs. Forty each of the mites, the shells and the wraiths would let the night shift use the door again.',
    goal: steps(step('Defeat 40 Cinder Mites', `slew.${E}cinder_mite`, 40), step('Defeat 40 Basalt Shells', `slew.${E}basalt_shell`, 40), step('Defeat 40 Forge Wraiths', `slew.${E}forge_wraith`, 40)),
    reward: { gold: 30000, items: { [E + 'cinderwake_insignia']: 2 } }, unlocks: 'The contract board at the Foundry.',
    offer: '[ QUEST ] The night shift has been going the long way round.' },
  { id: 'pr_q017', name: 'A Kiln of Our Own', giver: 'Foreman Ister Coalby', when: { era: 2, requires: 'pr_q012', also: ['pr_q005'] }, place: 'outpost',
    brief: 'License a plot behind the Foundry, hire somebody, pay them for three shifts, and send Ember Steel home to Hearthwick.',
    goal: steps(step('License the outpost', 'outpost.licensed'), step('Complete 3 paid shifts', 'shift.emberforge', 3), step('Ship 20 Ember Steel to Hearthwick', `ship.${E}ember_steel`, 20)),
    reward: { gold: 40000, items: { [E + 'brass_cog']: 10 } }, unlocks: 'A third cargo slot and a larger hold.',
    offer: '[ QUEST ] There is a plot behind the Foundry nobody is using. Ister has a form for it.' },
  { id: 'pr_q018', name: 'The Crucible Warden', giver: 'Foreman Ister Coalby', main: true, when: { era: 2, requires: 'pr_q014' }, place: 'sanctum',
    brief: 'It was built to keep the furnace safe, and it has decided what from. Put it out.',
    goal: steps(step('Defeat the Crucible Warden', `slew.${WARDEN}`)),
    reward: { gold: 90000, items: { [E + 'warden_core']: 2, [E + 'founders_crucible_token']: 1 } }, unlocks: 'A trophy for Hearthwick, the Crucible Vein, and everything that can be made from a Warden Core.',
    offer: '[ QUEST ] One round room. One very large set of footprints.' },
];

// ---------------- The contract board and the trader ----------------
// Contracts are finite: each is asked for once and paid for once.

export const CONTRACTS = [
  { id: 'pr_c01', name: 'Handrails', items: { [E + 'ember_steel']: 60 }, gold: 60000, insignia: 2 },
  { id: 'pr_c02', name: 'Something for the Night Shift', items: { sunfruit_tart: 40, [E + 'forgehand_skillet']: 20 }, gold: 60000, insignia: 2 },
  { id: 'pr_c03', name: 'Windows, Finally', items: { [E + 'furnace_glass']: 40 }, gold: 75000, insignia: 3 },
  { id: 'pr_c04', name: 'The Long Belt', items: { [E + 'brass_cog']: 80, elder_log: 60 }, gold: 90000, insignia: 3 },
  { id: 'pr_c05', name: 'In Case It Comes Back', items: { [E + 'ashward_tonic']: 15, [E + 'heatstone']: 60 }, gold: 120000, insignia: 4 },
];

export const TRADES = [
  { id: 'coolant', price: { [E + 'cinderwake_insignia']: 1 }, gives: { [E + 'crucible_coolant']: 3 } },
  { id: 'heatstone', price: { [E + 'cinderwake_insignia']: 1 }, gives: { [E + 'heatstone']: 6 } },
  { id: 'cogs', price: { [E + 'cinderwake_insignia']: 1 }, gives: { [E + 'brass_cog']: 8 } },
  { id: 'ward', price: { [E + 'cinderwake_insignia']: 12 }, gives: { [E + 'tome_of_heat_ward']: 1 } },
  { id: 'resolve', price: { [E + 'cinderwake_insignia']: 12 }, gives: { [E + 'tome_of_tempered_resolve']: 1 } },
  { id: 'strike', price: { [E + 'cinderwake_insignia']: 16 }, gives: { [E + 'tome_of_furnace_strike']: 1 }, quest: 'pr_q018' },
  { id: 'core', price: { [E + 'founders_crucible_token']: 1 }, gives: { [E + 'warden_core']: 1 }, quest: 'pr_q018' },
];

// ---------------- Achievements and Codex ----------------

const pr = c => c.state.portalRealms || {};
const tally = (c, key) => pr(c).tally?.[key] || 0;
export const EMBERFORGE_ACHIEVEMENTS = [
  { id: 'pr_a006', icon: '🌋', name: 'First Heat', desc: 'Discover Cinderwake Foundry', era: 2, cond: c => tally(c, 'site.foundry') >= 1 },
  { id: 'pr_a007', icon: '♨️', name: 'Steel in the Ash', desc: 'Craft 100 Ember Steel', era: 2, cond: c => tally(c, `made.${E}ember_steel`) >= 100 },
  { id: 'pr_a008', icon: '🔥', name: 'A Furnace Never Sleeps', desc: 'Complete 50 paid Emberforge shifts', era: 2, cond: c => tally(c, 'shift.emberforge') >= 50 },
  { id: 'pr_a009', icon: '⚔️', name: 'Forged in Fire', desc: 'Defeat all four ordinary creatures of Emberforge and catalogue all five', era: 2,
    cond: c => EMBERFORGE_CREATURES.every(id => (id === WARDEN || tally(c, `slew.${id}`) >= 1) && c.state.codex?.seen?.[`b_${id}`]) },
  { id: 'pr_a010', icon: '👑', name: 'Furnacebreaker', desc: 'Defeat the Crucible Warden for the first time', era: 2, title: 'Furnacebreaker', cond: c => !!pr(c).firstClears?.[WARDEN] },
];

export const EMBERFORGE_CODEX = [
  { id: `b_${E}cinder_mite`, cat: 'bestiary', title: 'On Cinder Mites', when: { killsOf: { id: E + 'cinder_mite', n: 1 } },
    text: 'They eat clinker and spit what they cannot digest. The foundry kept a few on purpose, once, to clean the flues. Nobody has said who stopped counting them.' },
  { id: `b_${E}basalt_shell`, cat: 'bestiary', title: 'On Basalt Shells', when: { killsOf: { id: E + 'basalt_shell', n: 1 } },
    text: 'Slow, heavy, and entirely confident. It shuts when it is bored of you. The trick, which is not much of a trick, is to be hitting it when it opens.' },
  { id: `b_${E}forge_wraith`, cat: 'bestiary', title: 'On Forge Wraiths', when: { killsOf: { id: E + 'forge_wraith', n: 1 } },
    text: 'Soot in the shape of somebody working. They go through the motions of a shift, and the motions are hot. Ister will not come down here. The posture is familiar.' },
  { id: `b_${E}brass_jackal`, cat: 'bestiary', title: 'On Brass Jackals', when: { killsOf: { id: E + 'brass_jackal', n: 1 } },
    text: 'Every one is a different machine that had an idea. The cogs are numbered. The numbers run on from one jackal to the next, and there is one missing.' },
  { id: `b_${WARDEN}`, cat: 'bestiary', title: 'On the Crucible Warden', when: { killsOf: { id: WARDEN, n: 1 } },
    text: 'There is a maker\'s plate inside the chest: KEEP THE FIRE FROM THE PEOPLE. At some point the order of the words stopped mattering to it. It gets back up, eventually. So does everything here.' },
];

