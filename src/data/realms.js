// ============================================================
// THE PORTAL REALMS — where the door goes
//
// A realm is a place the hero can stand. There is one hero and they are in
// one of them. Hearthwick is home: it is always there, always free to
// return to, and it is what a save falls back to if it names somewhere this
// version of the game does not know.
//
// Realms marked `later` are drawn on the atlas so a player can see how big
// the map is. Nothing about them can be pressed. It is also the way to shut a
// realm that has a fault without taking the release back: its hero goes home,
// its outpost stands still, and everything it remembers stays in the save.
//
// `at` is [left, top, width, height] of the realm on the atlas painting, as
// fractions of its size (PR-ART-001 manifest, worldAtlas.nodes).
// ============================================================
import { EMBERFORGE_SITES } from './emberforge.js';

export const HOME = 'hearthwick';

export const REALMS = [
  { id: HOME, name: 'Hearthwick', epithet: 'Home', at: [.323, .340, .326, .558], emblem: 0,
    blurb: 'The green, the forge, the inn, and everyone who would notice if you did not come back.',
    known: 'Everything you already do, from the oaks to the Descent.' },
  { id: 'emberforge', name: 'Emberforge', epithet: 'The Foundry World', at: [.027, .048, .293, .388], emblem: 1,
    quest: 'pr_q001', arrival: 'foundry', sites: EMBERFORGE_SITES, zone: 'emberforge', outpost: 'emberforge',
    blurb: 'A foundry the size of a county, still lit. Somebody has been keeping it going, and they are short of hands.',
    known: 'Mining, smelting, heat-proof gear, five creatures, and the Crucible Warden.',
    goods: ['pr_emberforge_cinder_iron', 'pr_emberforge_ember_steel', 'pr_emberforge_basalt_plate', 'pr_emberforge_heatstone', 'pr_emberforge_brass_cog'] },
  { id: 'verdantia', name: 'Verdantia', epithet: 'Unreached', at: [.006, .478, .290, .470], emblem: 2,
    later: 'The door shows leaves, and closes. Nobody has got it to hold.' },
  { id: 'mirrorfen', name: 'Mirrorfen', epithet: 'Unreached', at: [.658, .058, .329, .388], emblem: 3,
    later: 'Lamps on black water. The door will not say whose.' },
  { id: 'frostward', name: 'Frostward', epithet: 'Unreached', at: [.688, .473, .308, .475], emblem: 4,
    later: 'Cold enough to frost the hinges on this side.' },
  { id: 'astralis', name: 'Astralis', epithet: 'Unreached', at: [.353, .011, .296, .320], emblem: 5,
    later: 'The door opens onto nothing at all, and something in the nothing is keeping time.' },
];
export const getRealm = id => REALMS.find(r => r.id === id);

// ---------------- Cargo ----------------
//
// Personal travel is free and instant. Goods are not: they are packed, they
// wait to be loaded, and they take time on the road. Time here is time the
// game has played out, watched or away, under the same offline limit as the
// town, so no shipment has a clock of its own to cheat.

export const CARGO = {
  LOADING_MS: 60_000,        // still cancellable, in full
  BASE_FEE: 400,
  FEE_PER_UNIT: 12,
  KEEP_HISTORY: 20,
  REMEMBER: 200,             // delivered ids that can never be delivered again
};

/** What the door can manage. Each step is something the player has done. */
export const PORTAL_TIERS = [
  { tier: 0, look: 'dormant',    name: 'Dormant',    slots: 0, hold: 0,   transitMs: 0 },
  { tier: 1, look: 'charged',    name: 'Charged',    slots: 1, hold: 60,  transitMs: 5 * 60_000 },
  { tier: 2, look: 'stabilized', name: 'Stabilised', slots: 2, hold: 160, transitMs: 10 * 60_000 },
  { tier: 3, look: 'stabilized', name: 'Licensed',   slots: 3, hold: 240, transitMs: 10 * 60_000 },
];
/** The Foundry Road, a Hearthwick project, on top of whatever tier the door is at. */
export const ROAD = { project: 'foundry_road', look: 'expanded', name: 'Expanded', hold: 240, transitMs: 6 * 60_000 };

// ---------------- Outposts ----------------
//
// One per realm, small on purpose. A shift needs wages, provisions, the
// job's materials and room to put the result; without all four nobody is
// paid and nothing is used. It earns no gold, trains no skill, and stops
// when its shed is full, so it can only ever do what has been shipped to
// and from it.

export const OUTPOSTS = {
  emberforge: {
    id: 'emberforge', realm: 'emberforge', name: 'Cinderwake Outpost', quest: 'pr_q012',
    shiftMs: 5 * 60_000,
    wageFactor: 20,          // a town shift is seconds, this one is minutes
    levels: [
      { name: 'Camp', art: 'camp', crew: 1, shed: 240,
        cost: { gold: 350000, items: { elder_log: 40, steel_bar: 40, pr_emberforge_basalt_plate: 20 } } },
      { name: 'Staffed Workshop', art: 'staffed_workshop', crew: 2, shed: 600,
        cost: { gold: 900000, items: { pr_emberforge_ember_steel: 60, pr_emberforge_basalt_plate: 80, pr_emberforge_brass_cog: 25 } } },
      { name: 'Improved Outpost', art: 'improved_outpost', crew: 3, shed: 1200,
        cost: { gold: 2500000, items: { pr_emberforge_ember_steel: 200, pr_emberforge_brass_cog: 100, pr_emberforge_furnace_glass: 60 } } },
    ],
    /** `inputs` and `makes` are per worker, per shift. */
    jobs: [
      { id: 'survey', name: 'Cut Cinder Iron', icon: '⛏️', fx: 'mining_impact', inputs: {},
        makes: { pr_emberforge_cinder_iron: 6, pr_emberforge_basalt_plate: 1 }, text: 'Works the near face of the survey. Needs nothing but dinner.' },
      { id: 'flux', name: 'Refine Smelter Flux', icon: '🧂', fx: 'quench_steam', inputs: { iron_ore: 6, coal: 6 },
        makes: { pr_emberforge_smelter_flux: 5 }, text: 'Ordinary ore and ordinary coal, both of which have to come from Hearthwick.' },
      { id: 'smelt', name: 'Smelt Ember Steel', icon: '♨️', fx: 'forge_sparks', inputs: { pr_emberforge_cinder_iron: 6, pr_emberforge_smelter_flux: 3, coal: 4 },
        makes: { pr_emberforge_ember_steel: 3 }, text: 'Uses the iron and flux already in the shed.' },
      { id: 'cogs', name: 'Cut Brass Cogs', icon: '⚙️', fx: 'forge_sparks', quest: 'pr_q015', inputs: { bronze_bar: 6, steel_bar: 1 },
        makes: { pr_emberforge_brass_cog: 3 }, text: 'From the pattern you took off the jackals.' },
    ],
  },
};
export const getOutpost = id => OUTPOSTS[id];
