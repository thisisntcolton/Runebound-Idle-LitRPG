import Phaser from 'phaser';
import type {Building} from '../systems/Economy';
/** Procedural placeholder room; geometry and interaction are defined separately. */
export function drawHutInterior(scene:Phaser.Scene, building?:Building) {
 const g=scene.add.graphics().setDepth(2000);
 g.fillStyle(0x171b17).fillRect(0,65,360,445);
 g.fillStyle(0x493829).fillRect(58,142,244,304);
 g.fillStyle(0x715638).fillRect(68,165,224,272);
 for(let y=170;y<436;y+=18)g.lineStyle(1,0x513e2b,.7).lineBetween(68,y,292,y);
 g.fillStyle(0x393026).fillRect(68,150,224,20).fillRect(58,150,10,290).fillRect(292,150,10,290);
 if(building){g.fillStyle(0x38291d).fillRect(75,185,60,53);g.fillStyle(0x98764b).fillRect(78,181,54,18);g.fillStyle(0xaaa79a).fillRect(88,185,18,6).fillRect(112,187,12,5);}else{g.fillStyle(0x372b20).fillRect(75,177,60,71);g.fillStyle(0xaaa087).fillRect(79,181,52,59);g.fillStyle(0x69553f).fillRect(79,211,52,29);}
 g.fillStyle(0x3f3024).fillRect(229,177,53,60);g.fillStyle(0x846949).fillRect(234,182,43,46);
 if(building==='smith'){g.fillStyle(0x313335).fillRect(238,188,30,22);g.fillStyle(0xf19a3c).fillRect(244,192,18,12);}
 else if(building==='farm'){g.fillStyle(0x70843d).fillRect(237,185,14,25).fillRect(256,185,14,25);}
 else if(building==='hall'){g.fillStyle(0x9f3c30).fillRect(242,182,25,28);g.fillStyle(0xe0bb70).fillRect(252,187,5,17);}
 else if(building==='mill'||building==='yard'){g.fillStyle(0x513a26).fillCircle(251,202,15);g.lineStyle(2,0xba9866).strokeCircle(251,202,12).lineBetween(239,202,263,202).lineBetween(251,190,251,214);}
 else if(building==='quarry'){g.fillStyle(0x92958c).fillTriangle(237,213,247,186,259,213).fillTriangle(253,213,267,191,277,213);}
 else if(building){g.fillStyle(0x8a9291).fillRect(242,188,5,25).fillRect(257,188,5,25);}

 g.fillStyle(0x34291f).fillRect(153,430,54,10);g.fillStyle(0xb59463).fillRect(160,430,40,4);
 g.fillStyle(0xe8c57e,.18).fillCircle(180,210,55).fillStyle(0xeac270).fillCircle(180,171,4);
 return g;
}
