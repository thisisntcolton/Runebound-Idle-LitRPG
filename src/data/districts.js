// ============================================================
// HEARTHWICK, PAST THE WALL — districts and civic projects
//
// Districts add plots to the end of the list; they never renumber one.
// Old Hearthwick is plots 0-8 and always will be. A district marked
// `later` is shown so the player can see where the town is going, and
// nothing in it can be bought.
//
// `reserved` names what the first plots of a district are kept for, in
// order. A kept plot takes that building and nothing else, and that
// building stands nowhere else. Plots not named are open to any business.
//
// Civic projects are finite. Each takes a fixed list of goods once, at
// any pace, and finishes for good: they are the town's memory, so they
// survive Ascension along with the land. None of them grants XP or a
// town-wide bonus.
// ============================================================

export const DISTRICTS = [
  { id: 'old_hearthwick', name: 'Old Hearthwick', first: 0, plots: 9,
    blurb: 'Nine parcels round the green, and everything you have built on them.' },
  { id: 'merchant_quarter', name: 'The Merchant Quarter', first: 9, plots: 3, project: 'freehold_charter',
    reserved: ['pr_town_hall', 'pr_warehouse'],
    blurb: 'Paved ground outside the old wall, close to the road. One parcel is kept for a Town Hall, one for a Warehouse, and the third is for a business of your choice.' },
  { id: 'craftsmens_ward', name: "The Craftsmen's Ward", first: 12, plots: 3, later: 'Opens when two realms are trading with Hearthwick.' },
  { id: 'arcane_district', name: 'The Arcane District', first: 15, plots: 3, later: 'Opens when the town can put the old magic to work.' },
];
export const getDistrict = id => DISTRICTS.find(d => d.id === id);
export const districtOfPlot = index => DISTRICTS.find(d => index >= d.first && index < d.first + d.plots);
/** The one building a plot is kept for, or null if any business may stand there. */
export const reservedFor = index => { const d = districtOfPlot(index); return d?.reserved?.[index - d.first] ?? null; };

// `needs` is what a project takes in total. `gold` is a line like any other.
// `after` lists projects that must be finished; `building` one that must stand.
export const PROJECTS = [
  { id: 'freehold_charter', name: 'A Charter Beyond the Cycle', icon: '📜',
    text: 'The loop kept Hearthwick to nine parcels because nine was the number it had been given. Nobody is counting now. Put the timber and the coin on the table and the town can have the ground past the wall.',
    reward: 'Opens the Merchant Quarter: ground for a Town Hall, a Warehouse and one more business, yours at once.',
    needs: { gold: 1500000, yew_log: 200, elder_log: 120, steel_bar: 80, runite_bar: 25 } },
  { id: 'cinderworks_gate', name: 'The Cinderworks Gate', icon: '🔥', building: 'pr_town_hall',
    text: 'The old hearth portal will take freight long before it will take a person. Brace it, feed it, and the foundries on the other side will start answering.',
    reward: 'Opens a supply line to Emberforge: Cinder Iron to mine, Ember Steel to smelt, and Caravan Frames for the Town Smithy to build.',
    needs: { gold: 1000000, elder_log: 100, coal: 300, runite_bar: 30, rune_shard: 10 } },
  { id: 'great_warehouse', name: 'The Great Warehouse', icon: '📦', building: 'pr_warehouse', after: ['cinderworks_gate'],
    text: 'Hoists, rails and a clerk with a slate. Built out of foundry frames, because nothing local will hold the weight.',
    reward: 'The Warehouse keeps your businesses stocked by itself, and can take in what the town produces.',
    needs: { gold: 2000000, pr_bridge_caravan_frame: 20, pr_emberforge_ember_steel: 20, elder_log: 150 } },
  { id: 'foundry_road', name: 'The Foundry Road', icon: '🛤️', building: 'pr_town_hall', after: ['cinderworks_gate'], quest: 'pr_q005',
    text: 'The door was made for people. Widen it, pave it, and set something in the lintel that will keep it from arguing. Everything on this list has to come through it first.',
    reward: 'The portal is expanded: 240 more in the hold, and the road takes six minutes instead of ten.',
    needs: { gold: 3000000, pr_bridge_caravan_frame: 24, pr_emberforge_ember_steel: 120, pr_emberforge_brass_cog: 80, pr_emberforge_furnace_glass: 40, pr_emberforge_ashglass_stabilizer: 1, elder_log: 150 } },
];
export const getProject = id => PROJECTS.find(p => p.id === id);
