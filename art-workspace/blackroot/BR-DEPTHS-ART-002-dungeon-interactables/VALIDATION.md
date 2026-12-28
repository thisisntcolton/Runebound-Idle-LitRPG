# BR-DEPTHS-ART-002 — validation

The reproducible asset validator passed; see `validation.json`.

- 34 source/runtime/preview/design files match the manifest SHA-256, byte lengths and applicable dimensions.
- All 128 cells are in bounds, disjoint and registered; all contain visible pixels and a transparent outer cell boundary.
- All 1,236,992 atlas pixels have alpha 0 or 255.
- All 28 state families and 2 effect sequences have four distinct frame hashes and shared scale/pivot within each sequence.
- 8 independent pickup cells are nonempty and use unique proposed IDs.
- 8 GIF previews decode with four frames each.
- No surviving source pixels intersect selected source grid cuts. Source mattes/speckle were normalized and source masters preserved.
- Contact sheets and examples on the Rootbound Warrens ground material were visually inspected for recognizable state changes, source row order, readable doors, opened vs claimed treasure, and breakage/depletion.

No in-engine behavior was run. Frame uniqueness and alpha/geometry checks do not prove perfect animation, collision alignment, accessibility, cooldown timing, reward persistence or actual movement and combat. Four-state sequences are appropriate for a state-driven initial implementation, but can be expanded after an actual playtest.
