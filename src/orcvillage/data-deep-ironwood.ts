// Scaled from the authored normalized route graph.
export const deepIronwood={
  "points": [
    {
      "id": "entrance",
      "name": "Entrance clearing",
      "x": 180,
      "y": 457,
      "role": "safe"
    },
    {
      "id": "camp",
      "name": "Hunter’s camp",
      "x": 68,
      "y": 399,
      "role": "safe"
    },
    {
      "id": "mushrooms",
      "name": "Mushroom grove",
      "x": 270,
      "y": 421,
      "role": "gather"
    },
    {
      "id": "boars",
      "name": "Boar territory",
      "x": 65,
      "y": 354,
      "role": "combat"
    },
    {
      "id": "ironwood",
      "name": "Ancient Ironwood",
      "x": 169,
      "y": 321,
      "role": "gather"
    },
    {
      "id": "spiders",
      "name": "Spider Hollow",
      "x": 292,
      "y": 326,
      "role": "combat"
    },
    {
      "id": "cabin",
      "name": "Abandoned cabin",
      "x": 68,
      "y": 232,
      "role": "explore"
    },
    {
      "id": "shrine",
      "name": "Forgotten Orc shrine",
      "x": 180,
      "y": 243,
      "role": "explore"
    },
    {
      "id": "wolves",
      "name": "Wolf den",
      "x": 292,
      "y": 226,
      "role": "combat"
    },
    {
      "id": "waterfall",
      "name": "Hidden waterfall",
      "x": 101,
      "y": 126,
      "role": "gather"
    },
    {
      "id": "corruption",
      "name": "Corrupted grove",
      "x": 180,
      "y": 137,
      "role": "combat"
    },
    {
      "id": "fenrir",
      "name": "Fenrir’s hunting grounds",
      "x": 284,
      "y": 115,
      "role": "boss"
    }
  ],
  "links": [
    {
      "a": "entrance",
      "b": "ironwood"
    },
    {
      "a": "entrance",
      "b": "camp"
    },
    {
      "a": "entrance",
      "b": "mushrooms"
    },
    {
      "a": "camp",
      "b": "boars"
    },
    {
      "a": "boars",
      "b": "cabin"
    },
    {
      "a": "boars",
      "b": "ironwood"
    },
    {
      "a": "mushrooms",
      "b": "spiders"
    },
    {
      "a": "spiders",
      "b": "ironwood"
    },
    {
      "a": "spiders",
      "b": "wolves"
    },
    {
      "a": "cabin",
      "b": "shrine"
    },
    {
      "a": "shrine",
      "b": "wolves"
    },
    {
      "a": "ironwood",
      "b": "shrine"
    },
    {
      "a": "cabin",
      "b": "waterfall"
    },
    {
      "a": "shrine",
      "b": "corruption"
    },
    {
      "a": "corruption",
      "b": "fenrir"
    }
  ],
  "discoveries": [
    {
      "id": "ironwood.discovery.01",
      "region": 1,
      "title": "Rings of the Ancients",
      "text": "Countless seasons etched into a fallen trunk.",
      "x": 169,
      "y": 321
    },
    {
      "id": "ironwood.discovery.02",
      "region": 1,
      "title": "The Last Hunt",
      "text": "A journal describes a hunter who never returned.",
      "x": 68,
      "y": 232
    },
    {
      "id": "ironwood.discovery.03",
      "region": 1,
      "title": "Old Oath",
      "text": "A weathered carving records a promise to protect the forest.",
      "x": 180,
      "y": 243
    },
    {
      "id": "ironwood.discovery.04",
      "region": 1,
      "title": "Silver Curtain",
      "text": "A hidden pool behind the falling water.",
      "x": 101,
      "y": 126
    },
    {
      "id": "ironwood.discovery.05",
      "region": 1,
      "title": "Rooted Trails",
      "text": "Boar tracks reveal a natural gathering route.",
      "x": 65,
      "y": 354
    },
    {
      "id": "ironwood.discovery.06",
      "region": 1,
      "title": "Silken Warning",
      "text": "Webs mark the boundary of a spider territory.",
      "x": 292,
      "y": 326
    },
    {
      "id": "ironwood.discovery.07",
      "region": 1,
      "title": "White Tracks",
      "text": "Unusually large pawprints lead north.",
      "x": 292,
      "y": 226
    },
    {
      "id": "ironwood.discovery.08",
      "region": 1,
      "title": "Cold Embers",
      "text": "A campfire recently abandoned by a traveler.",
      "x": 68,
      "y": 399
    },
    {
      "id": "ironwood.discovery.09",
      "region": 1,
      "title": "Blackened Sap",
      "text": "Dark sap seeps from a twisted tree.",
      "x": 180,
      "y": 137
    },
    {
      "id": "ironwood.discovery.10",
      "region": 1,
      "title": "The White Fang",
      "text": "Discover the northern hunting grounds.",
      "x": 284,
      "y": 115
    }
  ]
};
