# Merchant source illustrations

These are original generated source sheets and concept artwork from the G6-ART-002 production session, maintained separately from the 48×64 runtime atlas. They are not automatically compatible with Phaser slicing at native coordinates.

- `merchant-action-concepts.png`: approved-appearance concept reference, 12 key poses.
- `merchant-idle-source.png`: four-direction idle poses.
- `merchant-walk-source.png`: updated walk cycle.
- `merchant-pour-source.png`: pouring keyframes; source repeats east, normalized west runtime frames are mirrored.
- `merchant-serve-source.png`: serving keyframes; runtime direction order was corrected.

The runtime atlas was technically sliced, nearest-neighbor normalized and anchored to the existing foot baseline. The alternative atlas preserves the original walk frames exactly. Refer to the parent pack manifest and validation report.
