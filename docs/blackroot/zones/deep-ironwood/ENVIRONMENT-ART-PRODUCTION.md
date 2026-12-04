# Deep Ironwood environment artwork

The accompanying JSON gives provisional production requirements for each supplied asset. Terrain uses seamless 32?32 pixel tiles and top-left origins. Decorations use transparent backgrounds and bottom-center anchors. Collision is separate from artwork. Animated assets use four horizontal cells at 6 fps. Render pixel art with nearest-neighbor filtering. Dimensions are provisional until tested against the 360?445 region and should not be treated as approved final artwork. The concept image is reference only.


The pilot depth-sorts actors and tree sprites by ground Y, uses separate ground shadows and a small trunk collision footprint. The camp flame and three firefly placeholders are tweened; asset-specific water, smoke, vegetation and waterfall animations remain future work. Region exits retain the existing edge coordinates; transitions involving the pilot fade and require the player to leave the arrival boundary before another edge transition.

Tiled evaluation: the current Phaser renderer can consume exported tile maps and object layers in future, but this pilot uses existing cached terrain and authored route data. A conversion and collision pipeline has not been implemented or tested.
