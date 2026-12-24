import Phaser from 'phaser';
import assetMap from './assets.json';
import { carriedMug, guestPose, MerchantAnimator, type Pose } from './animation.ts';
import { characterId, characters, items, merchant, modules, textures, type CharacterId, type Region, type TextureId } from './art/registry.ts';
import { customers } from './catalog.ts';
import { startPosition, type Point, type Save } from './business.ts';
import { anchor, depthOf, isRoof, plan, propRegion, requiredTextures, stockProps, stockYard, supplierGoods, tap, type Prop } from './establishment.ts';
import { behindCounter, blocked, collision, dimensions, landscape, type Scenery } from './layout.ts';
import type { Traffic } from './traffic.ts';

type Art = keyof typeof assetMap;
type Hooks = {
  save: () => Save; traffic: () => Traffic; direction: () => Point; tick: (seconds: number) => void;
  pour: () => { elapsed: number; duration: number } | undefined;
  isPaused: () => boolean; ready: () => void; assetError: () => void;
};
const legacy = assetMap as Record<string, { file: string; origin: number[]; width: number; height: number }>;
const root = (file: string) => new URL('assets/ale-to-empire/' + file, document.baseURI).href;
/** Ground drawn past the playable area so tall or wide views never show an empty edge. */
const margin = 96;
const frameName = (r: Region) => r.x + ',' + r.y + ',' + r.width + ',' + r.height;
const coin = items['items.inventory_utility.coin_stack'].icon;
const scenic: Art[] = [...new Set(landscape.map(item => item.art as Art)), 'terrain.grass_01', 'terrain.grass_02', 'terrain.grass_flowers',
  'terrain.dirt_01', 'terrain.grass_north_dirt_south', 'terrain.dirt_north_grass_south',
  'effects.reaction_happy', 'effects.reaction_angry', 'effects.reaction_delighted', 'effects.reaction_order_beer'];

/** Largest whole number of device pixels per art pixel that still shows enough of the scene. */
export function pixelScale(width: number, height: number, ratio: number) {
  return Math.max(1, Math.floor(Math.min(width * ratio / 260, height * ratio / 200, 2 * ratio)));
}

type GuestView = { sprite: Phaser.GameObjects.Sprite; icon: Phaser.GameObjects.Image; mug: Phaser.GameObjects.Image; id: CharacterId };

export class VillageScene extends Phaser.Scene {
  private hero!: Phaser.GameObjects.Sprite;
  private animator = new MerchantAnimator();
  private built: Phaser.GameObjects.Image[] = [];
  private roof: Phaser.GameObjects.Image[] = [];
  private props: Phaser.GameObjects.Image[] = [];
  private buildKey = '';
  private stockKey = '';
  private walls = collision({ stage: 'stand', upgrades: [] });
  private guests = new Map<number, GuestView>();
  private wash!: Phaser.GameObjects.Rectangle;
  private till!: Phaser.GameObjects.Image;
  private clock = 0;
  private pose: Pose = { clip: 'idle-east', frame: 0 };

  private hooks: Hooks;
  constructor(hooks: Hooks) { super('roadside'); this.hooks = hooks; }

  preload() {
    this.load.on('loaderror', () => this.hooks.assetError());
    for (const id of scenic) this.load.image(id, root(legacy[id]!.file));
    this.load.spritesheet('effects.effects_atlas', root(legacy['effects.effects_atlas']!.file), { frameWidth: 32, frameHeight: 32 });
    for (const actor of [merchant, ...Object.values(characters)])
      this.load.spritesheet(actor.texture, root(textures[actor.texture].file), { frameWidth: actor.width, frameHeight: actor.height });
    for (const id of requiredTextures()) this.load.image(id, root(textures[id].file));
  }

  create() {
    this.ground();
    for (const item of landscape) this.scenery(item);
    this.add.text(676, 238, 'Future plots', { fontFamily: 'Georgia', fontSize: '10px',
      color: '#fff1cf', backgroundColor: '#302318', padding: { x: 4, y: 2 } }).setOrigin(.5, 1).setDepth(238);
    for (const prop of supplierGoods) this.prop(prop);
    this.anims.create({ key: 'sale-spark', frames: this.anims.generateFrameNumbers('effects.effects_atlas',
      { start: 0, end: 4 }), frameRate: 10 });
    this.till = this.region(coin, 0, 0).setDepth(760).setVisible(false);
    this.hero = this.add.sprite(startPosition.x, startPosition.y, merchant.texture, 0).setOrigin(merchant.origin[0], merchant.origin[1]);
    this.cameras.main.setBounds(-margin, -margin, dimensions.width + margin * 2, dimensions.height + margin * 2)
      .setRoundPixels(true).startFollow(this.hero, true, .14, .14, 0, -36);
    this.wash = this.add.rectangle(-margin, -margin, dimensions.width + margin * 2, dimensions.height + margin * 2, 0x33283e)
      .setOrigin(0).setAlpha(0).setDepth(800);
    const resize = () => {
      const ratio = 1 / this.scale.zoom;
      this.cameras.main.setZoom(pixelScale(this.scale.width / ratio, this.scale.height / ratio, ratio));
    };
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
    this.cameras.main.centerOn(this.hero.x, this.hero.y + 36);
  }

  /** Plays the hand-over after a committed sale. */
  serve() {
    this.animator.serve();
    if (!this.hero || this.hooks.save().reducedMotion) return;
    const effect = this.add.sprite(anchor.x + 15, anchor.y - 36, 'effects.effects_atlas').setDepth(750).play('sale-spark');
    effect.once('animationcomplete', () => effect.destroy());
  }

  /** Read-only state for rendered tests. */
  inspect() {
    const guests = this.hooks.traffic().guests.map(g => ({ key: g.key, kind: g.kind, mode: g.mode, x: g.point.x, y: g.point.y,
      moving: g.moving, ...guestPose(g) }));
    return { position: { ...this.hooks.save().position }, pose: this.pose, guests, zoom: this.cameras.main.zoom,
      kegs: stockProps(this.hooks.save()).filter(p => p.id.endsWith('keg')).length,
      missing: this.children.list.filter(o => 'texture' in o && (o as Phaser.GameObjects.Image).texture.key === '__MISSING').length };
  }

  private ground() {
    for (let y = 16 - margin; y < dimensions.height + margin; y += 32) for (let x = 16 - margin; x < dimensions.width + margin; x += 32) {
      const pattern = (x * 39 ^ y * 51 ^ (x * y / 64 | 0)) & 15;
      const tile: Art = y === 272 ? 'terrain.grass_north_dirt_south' : y === 368 ? 'terrain.dirt_north_grass_south' :
        y > 272 && y < 368 ? 'terrain.dirt_01' : pattern === 2 ? 'terrain.grass_flowers' :
        pattern < 6 ? 'terrain.grass_02' : 'terrain.grass_01';
      this.add.image(x, y, tile).setDepth(-20);
    }
  }

  /** Places an atlas rectangle by its manifest pivot, registering the frame on first use. */
  private region(r: Region, x: number, y: number, texture: TextureId = r.texture) {
    const name = frameName(r), sheet = this.textures.get(texture);
    if (!sheet.has(name)) sheet.add(name, 0, r.x, r.y, r.width, r.height);
    return this.add.image(x, y, texture, name).setOrigin(r.pivot[0]! / r.width, r.pivot[1]! / r.height);
  }
  private prop({ id, x, y, row }: Prop) { return this.region(propRegion(id), x, y).setDepth(row); }
  private scenery(item: Scenery) {
    const { origin } = legacy[item.art]!;
    return this.add.image(item.point.x, item.point.y, item.art)
      .setOrigin(origin[0], origin[1]).setDepth(item.floor ? -3 : item.point.y);
  }

  private syncBuilding(s: Save) {
    const key = s.stage + ':' + s.upgrades.join(',');
    if (key === this.buildKey) return;
    this.buildKey = key;
    for (const object of this.built) object.destroy();
    const { floor, pieces } = plan(s), yard = stockYard(s);
    const tiles = Array.from({ length: floor.columns * floor.rows }, (_, i) => this.region(modules[floor.id],
      floor.x + i % floor.columns * 32, floor.y + Math.floor(i / floor.columns) * 32).setDepth(-15));
    this.roof = [];
    const placed = pieces.map(piece => {
      const image = this.region(modules[piece.id], piece.x, piece.y).setDepth(depthOf(piece));
      if (isRoof(piece)) this.roof.push(image);
      return image;
    });
    this.built = [...tiles, this.region(modules['stand.plank_stoop'], yard.x, yard.y + 2).setDepth(-3), ...placed];
    this.walls = collision(s);
  }

  private syncStock(s: Save) {
    const list = stockProps(s), key = list.map(p => p.id + p.x + ',' + p.y).join('|');
    if (key === this.stockKey) return;
    this.stockKey = key;
    for (const object of this.props) object.destroy();
    this.props = list.map(item => this.prop(item));
  }

  update(_time: number, milliseconds: number) {
    const dt = Math.min(milliseconds / 1000, .05);
    const s = this.hooks.save(), paused = this.hooks.isPaused();
    this.syncBuilding(s);
    if (!paused) {
      const input = this.hooks.direction(), p = s.position, before = { ...p };
      const length = Math.hypot(input.x, input.y);
      if (length) {
        const dx = input.x / length * 138 * dt, dy = input.y / length * 138 * dt;
        if (!blocked({ x: p.x + dx, y: p.y }, this.walls)) p.x += dx;
        if (!blocked({ x: p.x, y: p.y + dy }, this.walls)) p.y += dy;
      }
      this.clock += dt;
      this.hooks.tick(dt);
      const now = this.hooks.save(), aim = tap(now);
      this.pose = this.animator.update({ seconds: dt, moved: { x: p.x - before.x, y: p.y - before.y }, pour: this.hooks.pour(),
        toTap: { x: aim.x - p.x, y: aim.y - p.y }, greet: behindCounter(p), still: now.reducedMotion });
      this.hero.setFrame(this.pose.frame).setPosition(Math.round(p.x), Math.round(p.y)).setDepth(p.y);
    }
    const current = this.hooks.save();
    this.syncStock(current);
    this.till.setVisible(current.till > 0).setPosition(anchor.x + 48,
      anchor.y - 42 - (current.reducedMotion ? 0 : Math.round(Math.sin(this.clock * 3) * 2)));
    const { x, y } = current.position, hidden = Math.abs(x - anchor.x) < 110 && y < anchor.y - 60 && y > anchor.y - 150;
    for (const image of this.roof) image.setAlpha(hidden ? .4 : 1);
    this.wash.setAlpha(current.time < 120 ? 0 : current.time < 165 ? .12 : .30);
    this.renderGuests(this.hooks.traffic(), current.reducedMotion);
  }

  private renderGuests(traffic: Traffic, still: boolean) {
    const seen = new Set<number>(), order = traffic.order();
    for (const guest of traffic.guests) {
      seen.add(guest.key);
      let view = this.guests.get(guest.key);
      if (!view) {
        const id = characterId(customers[guest.kind]!.art), actor = characters[id];
        view = { id, sprite: this.add.sprite(0, 0, actor.texture, 0).setOrigin(actor.origin[0], actor.origin[1]),
          mug: this.prop({ id: 'items.served_drinks.pale_ale', x: 0, y: 0, row: 0 }),
          icon: this.add.image(0, 0, 'effects.reaction_order_beer').setDepth(700) };
        this.guests.set(guest.key, view);
      }
      const x = Math.round(guest.point.x), y = Math.round(guest.point.y), mug = carriedMug(guest);
      view.sprite.setFrame(guestPose(guest, still).frame).setPosition(x, y).setDepth(guest.point.y);
      view.mug.setVisible(Boolean(mug)).setPosition(x + (mug?.x ?? 0), y + (mug?.y ?? 0)).setDepth(guest.point.y + .1);
      view.icon.setVisible(Boolean(guest.reaction || (guest === traffic.head && order)))
        .setTexture(guest.reaction ? 'effects.reaction_' + guest.reaction : 'effects.reaction_order_beer')
        .setPosition(x + 20, y - characters[view.id].height + characters[view.id].top + 6);
    }
    for (const [key, view] of this.guests) if (!seen.has(key)) {
      view.sprite.destroy(); view.icon.destroy(); view.mug.destroy(); this.guests.delete(key);
    }
  }
}
