import Phaser from 'phaser';

/** Replaceable ground-level settlement details, derived entirely from existing progress. */
export function villageGround(scene: Phaser.Scene, fire: boolean, huts: number, hall: number, fortress: boolean) {
 const g = scene.add.graphics().setDepth(2);
 // Broken foundations and ash mark the settlement that stood here before Gruk returned.
 if (!hall) {
  for (const [x,y] of [[78,155],[272,165]] as [number,number][]) {
   g.lineStyle(3, 0x514638, .8).strokeRect(x-16,y-9,32,18);
   g.lineStyle(2, 0x302d25,.9).lineBetween(x-12,y+4,x+10,y-5).lineBetween(x-7,y-5,x+12,y+5);
   g.fillStyle(0x38392c,.55).fillEllipse(x,y+11,43,8);
  }
 }
 // A compact camp grows into a worked communal clearing as structures are earned.
 if (fire) {
  g.lineStyle(2,0x9c8760,.75).strokeCircle(180,190,17);
  for (const [x,y] of [[158,202],[203,198],[163,176],[201,177]] as [number,number][]) g.fillStyle(0x685847).fillRect(x,y,7,3);
 }
 if (huts) {
  g.lineStyle(3,0xa08c62,.75);
  g.lineBetween(180,221,180,310).lineBetween(180,310,77,320).lineBetween(180,310,282,320);
 }
 if (hall) {
  g.fillStyle(0x8f8059,.65).fillEllipse(180,242,80,25);
  for (let i=0;i<7;i++) g.fillStyle(i%2?0xafa17a:0x776d50,.75).fillRect(151+i*9,238+(i%2)*4,7,4);
 }
 if (fortress) {
  // Decorative threshold stones frame the existing southern route without blocking it.
  g.fillStyle(0x726b56).fillRect(143,465,14,8).fillRect(203,465,14,8);
  g.fillStyle(0xb49b61).fillRect(146,460,8,5).fillRect(206,460,8,5);
 }
 return g;
}
