import Phaser from 'phaser';
import assetMap from './assets.json';
import { customers } from './catalog.ts';
import { mugCapacity, startPosition, type Point, type Save } from './business.ts';
import { additions, blocked, collision, dimensions, landscape, type Scenery } from './layout.ts';
import type { Traffic } from './traffic.ts';

type Art = keyof typeof assetMap;
type Hooks = {
  save: () => Save; traffic: () => Traffic; direction: () => Point; tick: (seconds: number) => void;
  isPaused: () => boolean; ready: () => void; assetError: () => void;
};
const assets = Object.entries(assetMap) as Array<[Art, {file:string;origin:number[];width:number;height:number}]>;
const xDirection = (x: number) => x < 0 ? 'west' : 'east';
function artInfo(id: string) { return assetMap[id as Art]; }

export function assetURL(id: Art) {
  return new URL('assets/ale-to-empire/' + assetMap[id].file, document.baseURI).href;
}

export class VillageScene extends Phaser.Scene {
  private hero!: Phaser.GameObjects.Sprite;
  private built: Phaser.GameObjects.Image[] = [];
  private buildKey = '';
  private walls = collision({ stage: 'stand', upgrades: [] });
  private guests = new Map<number, { sprite: Phaser.GameObjects.Image; icon: Phaser.GameObjects.Image }>();
  private direction = 'south';
  private mugs: Phaser.GameObjects.Image[] = [];
  private mugKey = '';
  private wash!: Phaser.GameObjects.Rectangle;

  constructor(private hooks: Hooks) { super('roadside'); }

  preload() {
    this.load.on('loaderror', () => this.hooks.assetError());
    for (const [id] of assets) {
      if (id === 'characters.merchant_walk_atlas') this.load.spritesheet(id, assetURL(id), { frameWidth: 48, frameHeight: 64 });
      else if (id === 'effects.effects_atlas') this.load.spritesheet(id, assetURL(id), { frameWidth: 32, frameHeight: 32 });
      else this.load.image(id, assetURL(id));
    }
  }

  create() {
    for (let y = 16; y < dimensions.height; y += 32) for (let x = 16; x < dimensions.width; x += 32) {
      const pattern = (x * 39 ^ y * 51 ^ (x * y / 64 | 0)) & 15;
      const tile = y === 272 ? 'terrain.grass_north_dirt_south' : y === 368 ? 'terrain.dirt_north_grass_south' :
        y > 272 && y < 368 ? 'terrain.dirt_01' : pattern === 2 ? 'terrain.grass_flowers' :
        pattern < 6 ? 'terrain.grass_02' : 'terrain.grass_01';
      this.add.image(x, y, tile).setDepth(-20);
    }
    for (const item of landscape) this.scenery(item);
    this.add.text(623, 194, 'Future plots', { fontFamily: 'Georgia', fontSize: '13px',
      color: '#fff1cf', backgroundColor: '#302318', padding: { x: 6, y: 3 } }).setOrigin(.5, 1).setDepth(225);
    this.mugs = Array.from({ length: 6 }, (_, index) => this.add.image(360 + index * 11, 218,
      'props.empty_pewter_mug').setOrigin(.5, 1).setScale(.66).setDepth(232).setVisible(false));
    for (const [index, dir] of ['south', 'west', 'east', 'north'].entries()) {
      this.anims.create({ key: 'walk-' + dir, frames: this.anims.generateFrameNumbers('characters.merchant_walk_atlas',
        { start: index * 4, end: index * 4 + 3 }), frameRate: 7, repeat: -1 });
    }
    this.anims.create({ key: 'sale-spark', frames: this.anims.generateFrameNumbers('effects.effects_atlas',
      { start: 0, end: 4 }), frameRate: 10 });
    this.hero = this.add.sprite(startPosition.x, startPosition.y, 'characters.merchant_walk_atlas', 0).setOrigin(.5, .96875);
    this.cameras.main.setBounds(0, 0, dimensions.width, dimensions.height).startFollow(this.hero, true, .14, .14);
    this.wash = this.add.rectangle(dimensions.width / 2, dimensions.height / 2, dimensions.width, dimensions.height, 0x33283e, 0).setDepth(800);
    const resize = () => this.cameras.main.setZoom(this.scale.width >= 1040 && this.scale.height >= 500 ? 1.55 : this.scale.width < 580 ? 1.15 : 1.25);
    resize();
    this.scale.on('resize', resize);
    this.events.once('shutdown', () => this.scale.off('resize', resize));
    this.syncBuilding(this.hooks.save());
    this.reposition();
    this.hooks.ready();
  }

  reposition() {
    if (!this.hero) return;
    const save = this.hooks.save();
    this.syncBuilding(save);
    if (blocked(save.position, this.walls)) save.position = { ...startPosition };
    this.hero.setPosition(save.position.x, save.position.y).setDepth(save.position.y);
    this.cameras.main.centerOn(this.hero.x, this.hero.y);
  }

  celebrate() {
    if (!this.hero || this.hooks.save().reducedMotion) return;
    const effect = this.add.sprite(415, 210, 'effects.effects_atlas').setDepth(750).play('sale-spark');
    effect.once('animationcomplete', () => effect.destroy());
  }

  private scenery(item: Scenery) {
    const art = artInfo(item.art);
    return this.add.image(item.point.x, item.point.y, item.art)
      .setOrigin(art.origin[0], art.origin[1]).setDepth(item.floor ? -3 : item.point.y);
  }

  private syncBuilding(s: Save) {
    const key = s.stage + ':' + s.upgrades.join(',');
    if (key === this.buildKey) return;
    this.buildKey = key;
    for (const object of this.built) object.destroy();
    this.built = additions(s).map(item => {
      const image = this.scenery(item);
      if (item.art === 'props.cloth_awning') image.setDepth(222);
      return image;
    });
    this.walls = collision(s);
  }

  update(_time: number, milliseconds: number) {
    const dt = Math.min(milliseconds / 1000, .05);
    const s = this.hooks.save();
    this.syncBuilding(s);
    if (!this.hooks.isPaused()) {
      const input = this.hooks.direction();
      const length = Math.hypot(input.x, input.y);
      if (length) {
        const p = s.position, dx = input.x / length * 138 * dt, dy = input.y / length * 138 * dt;
        if (!blocked({ x: p.x + dx, y: p.y }, this.walls)) p.x += dx;
        if (!blocked({ x: p.x, y: p.y + dy }, this.walls)) p.y += dy;
        this.direction = Math.abs(input.x) > Math.abs(input.y) ? xDirection(input.x) : input.y < 0 ? 'north' : 'south';
        this.hero.play('walk-' + this.direction, true);
      } else this.idle();
      this.hero.setPosition(Math.round(s.position.x), Math.round(s.position.y)).setDepth(s.position.y);
      this.hooks.tick(dt);
    } else this.idle();
    const current = this.hooks.save(), count = mugCapacity(current);
    const mugKey = count + ':' + current.mugs.length;
    if (mugKey !== this.mugKey) {
      this.mugKey = mugKey;
      for (const [i, mug] of this.mugs.entries()) mug.setVisible(i < count)
        .setTexture(i < current.mugs.length ? 'props.foaming_beer_mug' : 'props.empty_pewter_mug');
    }
    this.wash.setAlpha(s.time < 120 ? 0 : s.time < 165 ? .12 : .30);
    this.renderGuests(this.hooks.traffic());
  }

  private idle() {
    this.hero.stop().setFrame(['south', 'west', 'east', 'north'].indexOf(this.direction) * 4);
  }

  private renderGuests(traffic: Traffic) {
    const seen = new Set<number>();
    for (const guest of traffic.guests) {
      seen.add(guest.key);
      let pair = this.guests.get(guest.key);
      if (!pair) {
        const id = customers[guest.kind]!.art, art = artInfo(id);
        pair = { sprite: this.add.image(0, 0, id).setOrigin(art.origin[0], art.origin[1]),
          icon: this.add.image(0, 0, 'effects.reaction_order_beer').setDepth(700).setScale(.73) };
        this.guests.set(guest.key, pair);
      }
      const { x, y } = guest.point;
      pair.sprite.setPosition(Math.round(x), Math.round(y)).setDepth(y);
      pair.icon.setVisible(Boolean(guest.reaction || (guest === traffic.head && traffic.order())));
      pair.icon.setTexture(guest.reaction ? 'effects.reaction_' + guest.reaction : 'effects.reaction_order_beer')
        .setPosition(Math.round(x) + 18, Math.round(y) - pair.sprite.displayHeight + 4);
    }
    for (const [key, pair] of this.guests) if (!seen.has(key)) {
      pair.sprite.destroy(); pair.icon.destroy(); this.guests.delete(key);
    }
  }
}
