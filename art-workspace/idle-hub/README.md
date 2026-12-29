# Idle Hub — Realmfolk art workspace

Idle Hub is the shared home of an Idle Realms account: one customizable avatar, personal home and trophy gallery, a town square, and social visits. It is a distinct world, not a reskin of Blackroot, Runebound or From Ale to Empire. Art direction recalls the welcoming social browser games of the 2000s, with original, crisp, sculpted 2.5D fantasy characters and environments, playful silhouettes, readable props and warm mythic architecture. No external game characters or assets are included.

## Pack index

| Pack | Scope | Status |
| --- | --- | --- |
| [IH-ART-000](IH-ART-000-visual-direction/) | Realmfolk concept lineup and portal plaza concept | Visual direction / review |
| [IH-ART-001](IH-ART-001-realmfolk-avatars/) | Traveler and Explorer four-direction avatar movement and social poses | Pilot atlases exported and geometrically validated; in-game integration pending |
| IH-ART-001B (proposed) | Remaining body archetypes, alternating stride, idle breathing, run and gesture transitions | Planned |
| IH-ART-002 (proposed) | Modular base bodies, hair, complexion, clothing and accessories; attachment anchors | Planned |
| IH-ART-003 (proposed) | Town square and portal landmarks, ground paths, props and environment animations | Planned |
| IH-ART-004 (proposed) | Personal home exteriors, rooms and modular interior decoration | Planned |
| IH-ART-005 (proposed) | Furniture, collectibles, display stands, trophies and realm-specific cosmetics | Planned |
| IH-ART-006 (proposed) | Social emotes, guest interactions and animated NPCs | Planned |
| IH-ART-007 (proposed) | Leaderboard fixtures, profile frames, achievement badges and reward presentation | Planned |

These pack IDs beyond 001 are proposals for review, not implemented features. Trophy asset IDs should eventually map to verified realm achievements without tying the image to a particular ownership mechanism. NFT-based rewards, account linking, social permissions and save behavior are gameplay/backend design work outside this art branch.

## Art principles and integration

- Keep a common ground anchor and visual scale across body types and animation states. Use a separable shadow in the renderer.
- Character wardrobe must eventually share the base-body rig/pivots, direction convention and pose timeline. Pilot outfits are baked, not modular.
- Design for the same avatar in the hub, home, profile and trophy room. Do not replace realm-specific heroes.
- Distinguish realm destinations using palette, silhouette, materials and icon motifs, with consistent visual language and readable navigation.
- Separate review art from transparent runtime assets. Ship only approved assets used by the runtime. Validate movement in the actual renderer before release.
- No gameplay, profiles, saves, rewards or deployment changed in this workspace.
