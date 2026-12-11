// Original procedural scene description, in X/Z ground-plane coordinates. Group by material for static batching.
export function arenaParts() {
    const parts = [];
    const p = (kind, color, x, y, z, w, h, d, yaw = 0) => parts.push({ kind, color, x, y, z, w, h, d, yaw });
    p('cylinder', '28252b', 0, -.45, 0, 12.9, .78, 12.9);
    p('cylinder', '665849', 0, -.05, 0, 12.2, .19, 12.2);
    p('cylinder', '89745a', 0, .085, 0, 10.3, .12, 10.3);
    p('cylinder', '594b3d', 0, .158, 0, 10.05, .025, 10.05);
    p('cylinder', '87704d', 0, .174, 0, 2.45, .012, 2.45);
    p('cylinder', '514335', 0, .183, 0, 2.24, .012, 2.24);
    // staggered paving slabs (decorative, no collision), restrained palette
    for (let row = -5; row <= 5; row++)
        for (let col = -5; col <= 5; col++) {
            let x = col * .84 + (row % 2) * .42, z = row * .84;
            if (Math.hypot(x, z) > 4.72 || Math.hypot(x, z) < 1.3)
                continue;
            p('box', ['645445', '6d5a49', '5f5043', '735f4c'][((row * 17 + col * 11) % 4 + 4) % 4], x, .18, z, .815, .025, .815);
        }
    for (let i = 0; i < 32; i++) {
        let a = i * Math.PI / 16, x = Math.cos(a) * 5.5, z = Math.sin(a) * 5.5;
        const back = z < .8;
        p('box', '4c4340', x, .38, z, 1.08, .53, .63, Math.PI / 2 - a);
        p('box', '746152', x, .68, z, 1.12, .12, .70, Math.PI / 2 - a);
        if (back) {
            p('box', '3b3435', x, 1.05, z, 1.08, .66, .62, Math.PI / 2 - a);
            p('box', '62554b', x, 1.4, z, 1.12, .13, .66, Math.PI / 2 - a);
            if (i % 2 === 0) {
                p('box', '796859', x, 1.88, z, .44, 1.05, .46, Math.PI / 2 - a);
                p('box', '89735c', x, 2.43, z, .62, .16, .60, Math.PI / 2 - a);
            }
        }
    }
    for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4, x = Math.cos(a) * 5.62, z = Math.sin(a) * 5.62;
        p('box', '534139', x, .36, z, .69, .52, .69);
        p('cylinder', '73604b', x, .95, z, .35, .94, .35);
        p('cylinder', '493a31', x, 1.45, z, .69, .20, .69);
        p('cylinder', 'ab7a42', x, 1.58, z, .73, .08, .73);
        if (z < 0) {
            p('box', '762d2a', x, 2.28, z, .62, .94, .09, Math.PI / 2 - a);
            p('box', 'b68c50', x, 2.28, z, .17, .17, .11, Math.PI / 2 - a);
        }
    }
    return parts;
}
export const TORCHES = Array.from({ length: 8 }, (_, i) => ({ x: Math.cos(i * Math.PI / 4) * 5.62, z: Math.sin(i * Math.PI / 4) * 5.62, y: 1.72 }));
