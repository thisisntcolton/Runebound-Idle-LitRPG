import Phaser from 'phaser';
import assetMap from './assets.json';
import { carried, guestPose, MerchantAnimator, staffPose, type Pose } from './animation.ts';
import { characterId, characters, items, merchant, modules, textures, type CharacterId, type Region, type TextureId } from './art/registry.ts';
import { customers, foodIds, productIds, products, recipes, type ProductId } from './catalog.ts';
import { finished, startPosition, type Lines, type Point, type Save } from './business.ts';
import { anchor, depthOf, handheld, isRoof, plan, propRegion, requiredTextures, stockProps, stockYard, supplierGoods, tap, vessel, type Prop } from './establishment.ts';
import { behindCounter, blocked, collision, dimensions, landscape, type Scenery } from './layout.ts';
import type { Shop } from './shop.ts';

type Art = keyof typeof assetMap;
type Hooks = {
  shop: () => Shop; direction: () => Point; tick: (seconds: number) => void;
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
  'effects.reaction_happy', 'effects.reaction_angry', 'effects.reaction_delighted'];

/** Largest whole number of device pixels per art pixel that still shows enough of the scene. */
export function pixelScale(width: number, height: number, ratio: number) {
  return Math.max(1, Math.floor(Math.min(width * ratio / 260, height * ratio / 200, 2 * ratio)));
}

type GuestView = {
  sprite: Phaser.GameObjects.Sprite; reaction: Phaser.GameObjects.Image; id: CharacterId;
  held?: Phaser.GameObjects.Image; holding?: ProductId; bubble?: Phaser.GameObjects.Container;
};
const bartenderTexture = 'bartender';
/** The bartender is the merchant's own sheet in other colours: burgundy shirt, olive apron, dark hair. */
function recolor(red: number, green: number, blue: number, row: number): [number, number, number] {
  const light = (red + green + blue) / 3, shade = (r: number, g: number, b: number): [number, number, number] => [light * r, light * g, light * b];
  if (light < 26) return [red, green, blue];
  if (blue > red + 4) return shade(1.75, .72, .72);
  const brown = red > green * 1.28 && green > blue * 1.05 && red < 175;
  if (!brown) return [red, green, blue];
  return row < 25 ? shade(.78, .68, .72) : row < 48 ? shade(.98, 1.14, .74) : [red, green, blue];
}

export class VillageScene extends Phaser.Scene {
  private hero!: Phaser.GameObjects.Sprite;
  private staff!: Phaser.GameObjects.Sprite;
  private plates!: Record<'merchant' | 'bartender', Phaser.GameObjects.Image>;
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
  /** Over the brewing barrel: how far the batch is, and then the drink itself. */
  private gauge!: Phaser.GameObjects.Graphics;
  private brewed!: Phaser.GameObjects.Image;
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
    this.paintBartender();
    this.anims.create({ key: 'sale-spark', frames: this.anims.generateFrameNumbers('effects.effects_atlas',
      { start: 0, end: 4 }), frameRate: 10 });
    this.till = this.region(coin, 0, 0).setDepth(760).setVisible(false);
    this.gauge = this.add.graphics().setDepth(755);
    this.brewed = this.region(items['items.served_drinks.pale_ale'].icon, 0, 0).setDepth(760).setVisible(false);
    this.hero = this.add.sprite(startPosition.x, startPosition.y, merchant.texture, 0).setOrigin(merchant.origin[0], merchant.origin[1]);
    this.staff = this.add.sprite(0, 0, bartenderTexture, 0).setOrigin(merchant.origin[0], merchant.origin[1]).setVisible(false);
    const plate = () => this.prop({ id: handheld.pretzel!, x: 0, y: 0, row: 0 }).setScale(.5).setVisible(false);
    this.plates = { merchant: plate(), bartender: plate() };
    this.cameras.main.setBounds(-margin, -margin, dimensions.width + margin * 2, dimensions.height + margin * 2)
      .setRoundPixels(true).startFollow(this.hero, true, .14, .14, 0, -36);
    this.wash = this.add.rectangle(-margin, -margin, dimensions.width + margin * 2, dimensions.height + margin * 2, 0x33283e)
      .setOrigin(0).setAlpha(0).setDepth(800);
    const resize = () => {
      const ratio = 1 / this.scale.zoom;
      this.cameras.main.setZoom(pixelScale(this.scale.width / ratio, this.scale.height / ratio, ratio));
      this.cameras.main.setFollowOffset(0, -this.lead);
    };
    resize();
    this.scale.on('resize', resize);
    this.events.once('shutdown', () => this.scale.off('resize', resize));
    this.syncBuilding(this.hooks.shop().save);
    this.reposition();
    this.hooks.ready();
  }

  reposition() {
    if (!this.hero) return;
    const { save } = this.hooks.shop();
    this.syncBuilding(save);
    if (blocked(save.position, this.walls)) save.position = { ...startPosition };
    this.hero.setPosition(save.position.x, save.position.y).setDepth(save.position.y);
    this.cameras.main.centerOn(this.hero.x, this.hero.y + this.lead);
  }

  /** How far the view looks ahead towards the road. A low window stays on the merchant, clear of the counters above. */
  private get lead() { return this.cameras.main.height / this.cameras.main.zoom < 260 ? -8 : 36; }

  /** Plays the hand-over after a committed sale. */
  serve(byMerchant: boolean, mug: boolean) {
    if (byMerchant) this.animator.serve(mug);
    if (!this.hero || this.hooks.shop().save.reducedMotion) return;
    const effect = this.add.sprite(anchor.x + 15, anchor.y - 36, 'effects.effects_atlas').setDepth(750).play('sale-spark');
    effect.once('animationcomplete', () => effect.destroy());
  }

  /** Head and shoulders of the bartender, for the Staff page. */
  portrait(target: HTMLCanvasElement) {
    const sheet = this.textures.get(bartenderTexture).getSourceImage() as HTMLCanvasElement, brush = target.getContext('2d')!;
    brush.imageSmoothingEnabled = false;
    brush.drawImage(sheet, 4, merchant.height * 4, 40, 44, 0, 0, 40, 44);
  }

  /** Read-only state for rendered tests. */
  inspect() {
    const { save, traffic, bartender, service } = this.hooks.shop();
    const guests = traffic.guests.map(g => ({ key: g.key, kind: g.kind, role: g.role, mode: g.mode, x: g.point.x, y: g.point.y,
      moving: g.moving, direction: g.direction,
      order: g.orderId, lines: g.lines, ...guestPose(g) }));
    return { position: { ...save.position }, pose: this.pose, guests, zoom: this.cameras.main.zoom, view: { x: this.cameras.main.worldView.x, y: this.cameras.main.worldView.y }, order: traffic.order()?.id,
      staff: { duty: bartender.duty, x: bartender.point.x, y: bartender.point.y, moving: bartender.moving, ...staffPose(bartender) },
      work: [...service.work].map(([worker, work]) => ({ worker, order: work.order, need: work.need.length })),
      props: stockProps(save).map(p => p.id), kegs: stockProps(save).filter(p => p.id.endsWith('keg')).length,
      brewing: save.batches.map(item => ({ ...item })),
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
  private paintBartender() {
    if (this.textures.exists(bartenderTexture)) return;
    const source = this.textures.get(merchant.texture).getSourceImage() as HTMLImageElement;
    const canvas = this.textures.createCanvas(bartenderTexture, source.width, source.height)!;
    canvas.draw(0, 0, source);
    const image = canvas.context.getImageData(0, 0, source.width, source.height), { data } = image;
    for (let i = 0; i < data.length; i += 4) if (data[i + 3])
      data.set(recolor(data[i]!, data[i + 1]!, data[i + 2]!, Math.floor(i / 4 / source.width) % merchant.height), i);
    canvas.context.putImageData(image, 0, 0);
    canvas.refresh();
    const columns = source.width / merchant.width;
    for (let frame = 0; frame < columns * source.height / merchant.height; frame++)
      canvas.add(frame, 0, frame % columns * merchant.width, Math.floor(frame / columns) * merchant.height, merchant.width, merchant.height);
  }

  /** What a customer wants, shown above their head: one icon per unit. */
  private bubble(lines: Lines) {
    const wanted = productIds.flatMap(id => Array.from({ length: lines[id] ?? 0 }, () => id));
    const width = wanted.length * 17 + 5, box = this.add.graphics();
    box.fillStyle(0x3a2a1e).fillRect(-width / 2 - 1, -23, width + 2, 22).fillRect(-width / 2, -24, width, 24).fillRect(-2, 0, 4, 3)
      .fillStyle(0xf7e8c6).fillRect(-width / 2, -23, width, 22).fillRect(-1, -1, 2, 3);
    const icons = wanted.map((id, i) => this.region(items[products[id].icon].icon, -width / 2 + 11 + i * 17, -12).setScale(.5));
    return this.add.container(0, 0, [box, ...icons]).setDepth(700);
  }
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
    const shop = this.hooks.shop(), s = shop.save, paused = this.hooks.isPaused();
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
      const now = shop.save, aim = tap(now), task = shop.service.work.get('merchant')?.task;
      this.pose = this.animator.update({ seconds: dt, moved: { x: p.x - before.x, y: p.y - before.y }, pour: task && products[task.product].kind === 'drink' ? { elapsed: task.elapsed, duration: task.length } : undefined,
        toTap: { x: aim.x - p.x, y: aim.y - p.y }, greet: behindCounter(p), still: now.reducedMotion });
      this.hero.setFrame(this.pose.frame).setPosition(Math.round(p.x), Math.round(p.y)).setDepth(p.y);
    }
    const current = shop.save;
    this.renderStaff(shop);
    this.syncStock(current);
    this.till.setVisible(current.till > 0).setPosition(anchor.x + 62,
      anchor.y - 58 - (current.reducedMotion ? 0 : Math.round(Math.sin(this.clock * 3) * 2)));
    this.renderBatch(current);
    const { x, y } = current.position, hidden = Math.abs(x - anchor.x) < 110 && y < anchor.y - 60 && y > anchor.y - 150;
    for (const image of this.roof) image.setAlpha(hidden ? .4 : 1);
    this.wash.setAlpha(current.time < 120 ? 0 : current.time < 165 ? .12 : .30);
    this.renderGuests(shop.traffic, current.reducedMotion);
  }

  private renderBatch(s: Save) {
    const done = finished(s), busy = s.batches.find(item => item.left > 0), x = vessel.x, y = vessel.y - 46;
    this.gauge.clear();
    if (busy) this.gauge.fillStyle(0x2a1d14).fillRect(x - 14, y, 28, 6).fillStyle(0x6d5236).fillRect(x - 13, y + 1, 26, 4)
      .fillStyle(0xf0b650).fillRect(x - 13, y + 1, Math.round(26 * (1 - busy.left / busy.total)), 4);
    this.brewed.setVisible(Boolean(done));
    if (!done) return;
    const { icon } = items[products[recipes[done.recipe].product].icon], name = frameName(icon), sheet = this.textures.get(icon.texture);
    if (!sheet.has(name)) sheet.add(name, 0, icon.x, icon.y, icon.width, icon.height);
    this.brewed.setTexture(icon.texture, name).setPosition(x, y - 8 - (s.reducedMotion ? 0 : Math.round(Math.sin(this.clock * 3) * 2)));
  }

  private renderStaff({ bartender, service, save }: Shop) {
    const { x, y } = bartender.point;
    this.staff.setVisible(bartender.present).setFrame(staffPose(bartender, save.reducedMotion).frame).setPosition(Math.round(x), Math.round(y)).setDepth(y);
    const { position } = save, hands = { merchant: { ...position, facing: this.animator.facing }, bartender: { x, y, facing: bartender.facing } };
    for (const worker of ['merchant', 'bartender'] as const) {
      const product = service.work.get(worker)?.task?.product, at = hands[worker];
      const food = product && foodIds.includes(product) ? handheld[product] : undefined;
      this.plates[worker].setVisible(Boolean(food));
      if (food) this.show(this.plates[worker], food).setPosition(Math.round(at.x) + (at.facing === 'west' ? -10 : at.facing === 'east' ? 10 : 4), Math.round(at.y) - 17).setDepth(at.y + .1);
    }
  }
  /** Points an existing image at another item. */
  private show(image: Phaser.GameObjects.Image, id: Prop['id']) {
    const r = propRegion(id), name = frameName(r), sheet = this.textures.get(r.texture);
    if (!sheet.has(name)) sheet.add(name, 0, r.x, r.y, r.width, r.height);
    return image.setTexture(r.texture, name).setOrigin(r.pivot[0]! / r.width, r.pivot[1]! / r.height);
  }

  private renderGuests(traffic: Shop['traffic'], still: boolean) {
    const seen = new Set<number>();
    for (const guest of traffic.guests) {
      seen.add(guest.key);
      let view = this.guests.get(guest.key);
      if (!view) {
        const id = characterId(customers[guest.kind]!.art), actor = characters[id];
        view = { id, sprite: this.add.sprite(0, 0, actor.texture, 0).setOrigin(actor.origin[0], actor.origin[1]),
          reaction: this.add.image(0, 0, 'effects.reaction_happy').setDepth(700).setVisible(false) };
        this.guests.set(guest.key, view);
      }
      const x = Math.round(guest.point.x), y = Math.round(guest.point.y), held = carried(guest), actor = characters[view.id];
      view.sprite.setFrame(guestPose(guest, still).frame).setDisplaySize(actor.width, actor.height + guest.build).setPosition(x, y).setDepth(guest.point.y);
      if (held) {
        view.held ??= this.prop({ id: 'items.served_drinks.pale_ale', x: 0, y: 0, row: 0 });
        if (view.holding !== held.product) {
          view.holding = held.product;
          this.show(view.held, handheld[held.product] ?? products[held.product].icon).setScale(handheld[held.product] ? .5 : 1);
        }
        view.held.setPosition(x + held.x, y + held.y).setDepth(guest.point.y + .1);
      }
      view.held?.setVisible(Boolean(held));
      const top = y - actor.height + actor.top - guest.build;
      if (guest.mode === 'queue') view.bubble ??= this.bubble(guest.lines);
      else { view.bubble?.destroy(); view.bubble = undefined; }
      view.bubble?.setPosition(x, top + 1);
      view.reaction.setVisible(Boolean(guest.reaction && guest.clock < 6));
      if (guest.reaction) view.reaction.setTexture('effects.reaction_' + guest.reaction).setPosition(x + 20, top + 6);
    }
    for (const [key, view] of this.guests) if (!seen.has(key)) {
      view.sprite.destroy(); view.reaction.destroy(); view.held?.destroy(); view.bubble?.destroy(); this.guests.delete(key);
    }
  }
}
