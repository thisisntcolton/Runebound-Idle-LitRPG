import { equippedChampion, itemById, ranks } from './road.ts';
import { renderRoad } from './road-ui.js';
import { CLASSES, TICK_MS } from './duel.ts';
import { DuelV3 } from './duel-v3.ts';
import { restoreLoadout, weapons } from './strategy.ts';
import { isRival, rivalOffer } from './rivals.ts';
import { installProfiles, makePreparation, preparationControls, updateKit } from './preparation.js';
import { resumeDuel } from './versioned-duel.ts';
import { interpolate } from './presentation.js';
import { CombatAudio } from './audio.js';
import { fresh, decode, SAVE_KEY, beginStrategic, settle, upgrade, prepareSave, REWARDS } from './progression.ts';
import { ArenaRenderer } from './renderer.js';
import { loadAssets } from './character-assets.js';
import { godsPitEnabled } from './preview.js';

if (godsPitEnabled) mount();

function mount() {
  const el = id => document.getElementById(id);
  const canvas = el('arena');
  const quarters = el('quarters');
  const assetBase = new URL(import.meta.env.BASE_URL + 'assets/godspit/', document.baseURI);
  const audio = new CombatAudio(new URL('audio/gp002/', assetBase).href);
  let save, renderer, duel, previous, current;
  let frameId = 0, last = null, accumulator = 0, visualTime = 0;
  let draftKit, draftRival = 'practice';
  let version = 3, readOnly = false, storedRaw;
  let assetsPromise, resultAnimationUntil = 0;
  let saveWarning = '', graphicsWarning = '';

  const showPreparation = makePreparation(el);
  installProfiles(el);
  el('unavailable').hidden = true;
  el('game').hidden = false;
  function showWarnings() {
    const text = [saveWarning, graphicsWarning].filter(Boolean).join(' ');
    el('notice').textContent = text;
    el('notice').hidden = !text;
  }
  try {
    storedRaw = localStorage.getItem(SAVE_KEY);
    save = decode(storedRaw);
    if (storedRaw && !save) {
      readOnly = true;
      saveWarning = 'This champion save could not be opened. Its data is preserved. Reopen the build that created it or restore a compatible backup.';
    }
  } catch {
    saveWarning = 'Local storage is unavailable. Progress lasts for this session.';
  }
  quarters.open = !save || matchMedia('(min-width: 821px)').matches;

  function persist(next) {
    if (readOnly) return false;
    const candidate = { ...next, lastSeen: Date.now() };
    try {
      if (storedRaw !== undefined && localStorage.getItem(SAVE_KEY) !== storedRaw) {
        readOnly = true;
        duel = null;
        saveWarning = 'Champion progress changed in another tab. Reload this page to continue.';
        showWarnings();
        updateControls();
        return false;
      }
      const raw = JSON.stringify(candidate);
      localStorage.setItem(SAVE_KEY, raw);
      storedRaw = raw;
      saveWarning = '';
    } catch {
      saveWarning = 'Progress could not be saved. Keep this page open to retain this session.';
    }
    save = candidate;
    showWarnings();
    return true;
  }

  function setup() {
    const profile = save ?? fresh(el('class').value);
    const kit = restoreLoadout(profile.champion, save ? save.kit : draftKit);
    const selected = (save ? save.selectedRival : draftRival) ?? 'practice';
    const id = isRival(selected) && rivalOffer(selected, profile).available ? selected : 'practice';
    return { profile, kit, id };
  }

  function updateControls() {
    const champion = save?.champion;
    const locked = Boolean(readOnly || duel || save?.pending);
    el('record').textContent = save ? `${save.wins} W / ${save.losses} L / ${save.draws} D` : '';
    el('level').textContent = champion?.level ?? '—';
    el('gold').textContent = save?.gold ?? '—';
    el('xp').textContent = champion ? `${save.xp}/${champion.level * 60}` : '—';
    if (champion) {
      el('class').value = champion.classId;
      el('name').value = champion.name;
    }
    el('class').disabled = Boolean(save) || readOnly;
    el('name').disabled = locked;
    const { profile, kit, id } = setup();
    showPreparation(profile, kit, id, locked);
    renderRoad(el('road'), save, locked, next => { if (persist(next)) ready(); });
    el('create').hidden = Boolean(save) || readOnly;
    el('engage').disabled = el('fight').disabled = !renderer || !save || locked;
    for (const slot of ['weapon', 'armor']) {
      const rank = champion?.[slot] ?? 0;
      const cost = 25 + rank * 20;
      const label = slot === 'weapon' ? 'Weapon' : 'Armor';
      el(slot).textContent = `${label} +${rank} · ${rank >= 20 ? 'MAX' : cost + ' gold'}`;
      el(slot).disabled = locked || rank >= 20 || (save?.gold ?? 0) < cost;
    }
  }

  function updateHealth() {
    for (const side of ['player', 'enemy']) {
      const fighter = current[side];
      el(side + 'Name').textContent = `${fighter.name} · Lv ${fighter.level}`;
      const bar = el(side + 'HP');
      bar.max = fighter.maxHp;
      bar.value = fighter.hp;
      el(side + 'HPText').textContent = `${fighter.hp} / ${fighter.maxHp} HP`;
      const skills = CLASSES[fighter.classId].abilities;
      const status = fighter.hp === 0 ? 'Fallen'
        : fighter.stagger ? 'Staggered'
        : fighter.action ? fighter.action.label + ' · windup'
        : fighter.skillCooldown ? `Ability cooldown ${(fighter.skillCooldown / 10).toFixed(1)}s`
        : `Ability charge ${Math.min(fighter.energy, version === 2 ? 75 : 100)}/${version === 2 ? 75 : 100}`;
      const passive = fighter.classId === 'knight' ? skills[1] : fighter.frenzy ? 'Frenzy active' : 'Frenzy below 50% HP';
      if (version === 3) {
        const action = fighter.hp === 0 ? 'Fallen' : fighter.stagger ? 'Staggered'
          : fighter.action ? fighter.action.label + ' windup' : fighter.activity;
        const effects = [fighter.bleed ? 'Bleeding' : '', fighter.frenzy ? 'Frenzy' : ''].filter(Boolean);
        el(side + 'Ability').textContent = [action, `Stamina ${Math.floor(fighter.energy)}/100`, ...effects].join(' | ');
      } else el(side + 'Ability').textContent = `${status} · ${passive}`;
    }
  }

  function requestFrame() {
    if (!frameId && renderer && !document.hidden) frameId = requestAnimationFrame(frame);
  }
  function stopFrame() {
    cancelAnimationFrame(frameId);
    frameId = 0;
    last = null;
  }
  function ready() {
    resultAnimationUntil = 0;
    version = 3;
    visualTime = 0;
    el('battleReport').hidden = true;
    el('battleReport').open = false;
    const { profile, kit, id } = setup();
    el('skills').textContent = 'Equipped ability: ' + weapons[kit.weaponId].ability + '. Ascension: ' + ranks[profile.road?.rank ?? 0] + '.';
    el('phase').textContent = readOnly ? 'Champion save unavailable' : save ? 'Ready for battle' : 'Create your champion to enter';
    current = new DuelV3({ ...equippedChampion(profile, kit), kit }, rivalOffer(id, profile).fighter, 0).snapshot();
    if (save?.report) showReport(save.report);
    previous = current;
    renderer?.reset();
    updateHealth();
    updateControls();
    requestFrame();
  }
  function start() {
    if (!renderer || !save || duel || readOnly) return;
    if (!save.pending) {
      const prepared = beginStrategic(save, setup().id);
      if (!prepared.pending || !persist(prepared)) return;
    }
    version = save.pending.engineVersion ?? 1;
    duel = resumeDuel(save.pending);
    previous = current = duel.snapshot();
    accumulator = visualTime = 0;
    resultAnimationUntil = 0;
    last = null;
    renderer.reset();
    el('log').replaceChildren();
    el('battleReport').hidden = true;
    el('battleReport').open = false;
    el('phase').textContent = 'Combat in progress';
    if (matchMedia('(max-width: 820px)').matches) quarters.open = false;
    updateHealth();
    updateControls();
    requestFrame();
  }
  function logEvent(event) {
    const line = document.createElement('div');
    const name = current[event.side].name;
    const detail = event.kind === 'windup' ? ' winds up' : event.amount ? ' · ' + event.amount + ' damage' : '';
    line.textContent = `${(event.tick / 10).toFixed(1)}s · ${name} · ${event.label}${detail}`;
    const log = el('log');
    log.append(line);
    if (log.children.length > 60) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
  }
  function finish() {
    const before = save;
    const outcome = current.outcome;
    const next = settle(before, before.pending.seed, outcome, current);
    if (!persist(next)) {
      el('phase').textContent = 'Reload to see your saved progress';
      return;
    }
    duel = null;
    const result = { player: 'Victory', enemy: 'Defeat', draw: 'Draw' }[outcome];
    const levelUp = next.champion.level > before.champion.level ? ` · Level ${next.champion.level}` : '';
    const xp = before.pending.engineVersion === 3 ? before.pending.rewards[outcome].xp : REWARDS[outcome].xp;
    el('phase').textContent = `${result} · +${xp} XP · +${next.gold - before.gold} gold${levelUp}${next.road?.lastLoot ? ' · Loot: ' + itemById(next.road.lastLoot).name : ''}${(next.road?.divinity ?? 0) > (before.road?.divinity ?? 0) ? ' · +1 Divinity' : ''}`;
    if (outcome === 'player') audio.play('victory');
    showReport(version === 3 ? next.report : undefined);
    updateControls();
  }
  function showReport(report) {
    const stats = report?.stats ?? current.stats;
    const labels = { player: 'Victory', enemy: 'Defeat', draw: 'Draw' };
    const table = el('battleStats');
    const body = table.tBodies[0];
    body.replaceChildren();
    table.hidden = !stats;
    el('battleTime').textContent = `${(current.tick / 10).toFixed(1)}s · ${stats ? 'Duel statistics' : 'Statistics unavailable for legacy duels'}`;
    if (report) {
      const p = report.stats.player, e = report.stats.enemy;
      const observations = [`${weapons[report.strategy.weaponId].name}: ${p.hits}/${p.attempts} strikes landed.`];
      if (p.counters) observations.push(`${p.counters} counterattacks attempted.`);
      if (e.damagePrevented) observations.push(`The rival prevented ${e.damagePrevented} potential damage.`);
      if (p.misses) observations.push(`${p.misses} ${p.misses === 1 ? 'attack' : 'attacks'} missed or fell short.`);
      el('battleTime').textContent = `${labels[report.outcome]} vs ${report.rival} | ${(report.ticks / 10).toFixed(1)}s | +${report.xp} XP, +${report.gold} gold`;
      el('battleObservation').textContent = observations.join(' ');
    } else el('battleObservation').textContent = '';
    if (stats) {
      for (const [key, label] of [
        ['damageDealt', 'Damage dealt'], ['damagePrevented', 'Damage prevented'], ['blocks', 'Blocks'],
        ['parries', 'Parries'], ['dodges', 'Dodges'], ['misses', 'Misses'], ['criticalHits', 'Critical hits'], ['skills', 'Abilities used'],
        ...(report ? [['damageReceived', 'Damage received'], ['hits', 'Successful attacks'],
          ['heavyAttacks', 'Heavy attacks'], ['counters', 'Counterattacks'], ['staminaSpent', 'Stamina spent'], ['bleedDamage', 'Bleed damage']] : [])
      ]) {
        const row = body.insertRow();
        const heading = document.createElement('th');
        heading.scope = 'row';
        heading.textContent = label;
        row.append(heading);
        row.insertCell().textContent = stats.player[key];
        row.insertCell().textContent = stats.enemy[key];
      }
    }
    el('battleReport').hidden = false;
  }
  function frame(now) {
    frameId = 0;
    const delta = last === null ? 0 : Math.min(100, now - last);
    last = now;
    const speed = Number(el('speed').value);
    visualTime += delta * speed / 1000;
    if (duel && !current.outcome) {
      accumulator += delta * speed;
      while (accumulator >= TICK_MS && !current.outcome) {
        accumulator -= TICK_MS;
        previous = current;
        current = duel.step();
        const eventTime = current.tick * TICK_MS / 1000;
        if (current.outcome) {
          visualTime = eventTime;
          resultAnimationUntil = eventTime + 1.95;
        }
        for (const event of current.events) {
          renderer.event(event, eventTime, version);
          audio.event(event, speed);
          logEvent(event);
        }
        if (current.tick % 4 === 0 && speed < 4 && [current.player, current.enemy].some(f => ['advance', 'strafe', 'retreat'].includes(f.motion))) audio.play('step');
        updateHealth();
      }
    }
    const alpha = duel && !current.outcome ? accumulator / TICK_MS : 1;
    const visible = interpolate(previous, current, alpha);
    visible.engineVersion = version;
    for (const side of ['player', 'enemy']) {
      visible[side].moving = !current.outcome && (previous[side].x !== current[side].x || previous[side].z !== current[side].z);
    }
    renderer.render(visible, visualTime);
    if (duel && current.outcome) finish();
    if (duel || visualTime < resultAnimationUntil) requestFrame();
    else last = null;
  }

  async function loadCharacters(arena) {
    try {
      assetsPromise ??= loadAssets(new URL('gp001/', assetBase).href);
      const assets = await assetsPromise;
      if (renderer !== arena) return;
      arena.setCharacterAssets(assets);
      requestFrame();
    } catch (error) {
      if (renderer !== arena) return;
      console.warn('God’s Pit character assets unavailable', error);
      graphicsWarning = 'Articulated champions are unavailable. The arena is using its backup models.';
      showWarnings();
    }
  }

  function mountRenderer() {
    try {
      renderer = new ArenaRenderer(canvas, el('effects'));
      graphicsWarning = '';
      void loadCharacters(renderer);
    } catch {
      graphicsWarning = 'The 3D arena requires WebGL. Enable hardware acceleration or try a WebGL-capable browser.';
    }
    showWarnings();
    if (renderer && save?.pending) start();
    else ready();
  }

  el('create').onclick = () => {
    if (save || readOnly) return;
    const profile = fresh(el('class').value);
    profile.champion.name = el('name').value.trim() || profile.champion.name;
    persist(prepareSave({ ...profile, kit: draftKit, selectedRival: draftRival }));
    ready();
  };
  el('class').onchange = () => { draftKit = undefined; ready(); };
  el('name').onchange = () => {
    if (!save || save.pending) return;
    const name = el('name').value.trim() || CLASSES[save.champion.classId].title;
    persist({ ...save, champion: { ...save.champion, name } });
    ready();
  };
  for (const id of preparationControls) el(id).onchange = () => {
    if (duel || save?.pending || readOnly) return;
    const { profile, kit } = setup();
    if (id === 'rival') {
      const selected = el(id).value;
      if (!rivalOffer(selected, profile).available) return;
      if (save) persist(prepareSave({ ...save, selectedRival: selected }));
      else draftRival = selected;
    } else {
      const next = updateKit(el, profile.champion, id, kit);
      if (save) persist(prepareSave({ ...save, kit: next }));
      else draftKit = next;
    }
    ready();
  };
  el('prepare').onclick = () => {
    quarters.open = true;
    quarters.scrollIntoView({ block: 'nearest' });
    quarters.querySelector('summary').focus({ preventScroll: true });
  };
  for (const slot of ['weapon', 'armor']) {
    el(slot).onclick = () => {
      const next = upgrade(save, slot);
      if (next === save) return;
      persist(next);
      ready();
    };
  }
  el('fight').onclick = start;
  el('engage').onclick = () => {
    start();
    if (duel) canvas.scrollIntoView({ block: 'center' });
  };
  el('sound').onclick = async () => {
    if (audio.enabled) audio.disable();
    else await audio.enable();
    el('sound').textContent = audio.enabled ? 'Sound on' : 'Sound off';
    el('sound').setAttribute('aria-pressed', String(audio.enabled));
  };
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    stopFrame();
    renderer?.dispose();
    renderer = duel = null;
    graphicsWarning = 'The 3D arena was interrupted. Combat will resume from the start when graphics recover.';
    showWarnings();
    updateControls();
  });
  canvas.addEventListener('webglcontextrestored', mountRenderer);
  const resize = new ResizeObserver(requestFrame);
  resize.observe(canvas);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopFrame();
      audio.stop();
    }
    else requestFrame();
  });
  window.addEventListener('pagehide', () => {
    stopFrame();
    audio.stop();
    resize.disconnect();
    renderer?.dispose();
    renderer = duel = null;
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    resize.observe(canvas);
    mountRenderer();
  });
  mountRenderer();
}
