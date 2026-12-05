import {villageCommons,hutPlot} from '../systems/VillageLayout';
import Phaser from 'phaser';import {Player} from './Player';import {empty,resources,Building} from '../systems/Economy';
export class Camp {storage=empty();built:Building[]=[];workers={wood:0,stone:0,iron:0,food:0};readonly x=360;readonly y=397;hutSprite:Phaser.GameObjects.Sprite;stockSprite:Phaser.GameObjects.Sprite;constructor(s:Phaser.Scene){this.hutSprite=s.add.sprite(hutPlot(0).x,hutPlot(0).y,'hut').setOrigin(.5,1).setDepth(hutPlot(0).y);this.stockSprite=s.add.sprite(villageCommons.stock.x,villageCommons.stock.y,'stockpile').setOrigin(.5,1).setDepth(villageCommons.stock.y);}
 deposit(p:Player){for(const r of resources){this.storage[r]+=p.inventory[r];p.inventory[r]=0;}}
}
