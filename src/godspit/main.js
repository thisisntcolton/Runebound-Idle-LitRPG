import { Duel, CLASSES, TICK_MS } from './duel.ts';
import { fresh, decode, SAVE_KEY, begin, settle, upgrade, opponent, REWARDS } from './progression.ts';
import { ArenaRenderer } from './renderer.js';
import { loadAssets } from './character-assets.js';
import { godsPitEnabled } from './preview.js';

if (godsPitEnabled) mount();

function mount() {
  const el = id => document.getElementById(id);
  const canvas = el('arena');
  const quarters = el('quarters');
  let save, renderer, duel, previous, current;
  let frameId = 0, last = null, accumulator = 0, visualTime = 0, finishing = 0;
  let assetsPromise, resultAnimationUntil = 0;
  let saveWarning = '', graphicsWarning = '';

  el('unavailable').hidden = true;
  el('game').hidden = false;
  function showWarnings() {
    const text = [saveWarning, graphicsWarning].filter(Boolean).join(' ');
    el('notice').textContent = text;
    el('notice').hidden = !text;
  }
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    save = decode(raw);
    if (raw && !save) saveWarning = 'The local champion save could not be read. Create a champion to start again.';
  } catch {
    saveWarning = 'Local storage is unavailable. Progress lasts for this session.';
  }
  quarters.open = !save || matchMedia('(min-width: 821px)').matches;

  function persist(next) {
    save = { ...next, lastSeen: Date.now() };
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
      saveWarning = '';
    } catch {
      saveWarning = 'Progress could not be saved. Keep this page open to retain this session.';
    }
    showWarnings();
  }

  function updateControls() {
    const champion = save?.champion;
    const locked = Boolean(duel || save?.pending);
    el('record').textContent = save ? `${save.wins} W / ${save.losses} L / ${save.draws} D` : '';
    el('level').textContent = champion?.level ?? '—';
    el('gold').textContent = save?.gold ?? '—';
    el('xp').textContent = champion ? `${save.xp}/${champion.level * 60}` : '—';
    if (champion) {
      el('class').value = champion.classId;
      el('name').value = champion.name;
    }
    el('class').disabled = Boolean(save);
    el('name').disabled = locked;
    el('stance').disabled = locked;
    el('create').hidden = Boolean(save);
    el('fight').disabled = !renderer || !save || locked;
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
    const profile = save ?? fresh(el('class').value);
    el('skills').textContent = CLASSES[profile.champion.classId].abilities.join(' · ');
    el('phase').textContent = save ? 'Ready for battle' : 'Create your champion to enter';
    current = new Duel(profile.champion, opponent(profile), 0).snapshot();
    previous = current;
    renderer?.reset();
    updateHealth();
    updateControls();
    requestFrame();
  }
  function start() {
    if (!renderer || !save || duel) return;
    if (!save.pending) persist(begin(save));
    const { player, enemy, seed } = save.pending;
    duel = new Duel(player, enemy, seed);
    previous = current = duel.snapshot();
    accumulator = finishing = 0;
    resultAnimationUntil = 0;
    last = null;
    renderer.reset();
    el('log').replaceChildren();
    el('phase').textContent = 'Combat in progress';
    if (matchMedia('(max-width: 820px)').matches) quarters.open = false;
    updateHealth();
    updateControls();
    requestFrame();
  }
  function logEvent(event) {
    const line = document.createElement('div');
    const name = current[event.side].name;
    line.textContent = `${(event.tick / 10).toFixed(1)}s · ${name} · ${event.label}${event.amount ? ' · ' + event.amount + ' damage' : ''}`;
    const log = el('log');
    log.append(line);
    if (log.children.length > 60) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
  }
  function finish() {
    const before = save;
    const outcome = current.outcome;
    const next = settle(before, before.pending.seed, outcome);
    persist(next);
    duel = null;
    const result = { player: 'Victory', enemy: 'Defeat', draw: 'Draw' }[outcome];
    const levelUp = next.champion.level > before.champion.level ? ` · Level ${next.champion.level}` : '';
    el('phase').textContent = `${result} · +${REWARDS[outcome].xp} XP · +${next.gold - before.gold} gold${levelUp}`;
    updateControls();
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
        const eventTime = visualTime - accumulator / 1000;
        if (current.outcome) resultAnimationUntil = eventTime + 1.95;
        for (const event of current.events) {
          renderer.event(event, eventTime);
          logEvent(event);
        }
        updateHealth();
      }
    }
    const alpha = duel && !current.outcome ? accumulator / TICK_MS : 1;
    const interpolate = side => ({
      ...current[side],
      x: previous[side].x + (current[side].x - previous[side].x) * alpha,
      moving: previous[side].x !== current[side].x && !current.outcome
    });
    renderer.render({ ...current, player: interpolate('player'), enemy: interpolate('enemy') }, visualTime);
    if (duel && current.outcome) {
      finishing += delta;
      if (finishing >= 700) finish();
    }
    if (duel || visualTime < resultAnimationUntil) requestFrame();
    else last = null;
  }

  async function loadCharacters(arena) {
    try {
      assetsPromise ??= loadAssets(new URL(import.meta.env.BASE_URL + 'assets/godspit/gp001/', document.baseURI).href);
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
      renderer = new ArenaRenderer(canvas);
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
    if (save) return;
    const profile = fresh(el('class').value);
    profile.champion.name = el('name').value.trim() || profile.champion.name;
    profile.champion.stance = el('stance').value;
    persist(profile);
    ready();
  };
  el('class').onchange = ready;
  el('name').onchange = () => {
    if (!save || save.pending) return;
    const name = el('name').value.trim() || CLASSES[save.champion.classId].title;
    persist({ ...save, champion: { ...save.champion, name } });
    ready();
  };
  el('stance').value = save?.champion.stance ?? 'balanced';
  el('stance').onchange = () => {
    if (!save || save.pending) return;
    persist({ ...save, champion: { ...save.champion, stance: el('stance').value } });
    ready();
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
    if (document.hidden) stopFrame();
    else requestFrame();
  });
  window.addEventListener('pagehide', () => {
    stopFrame();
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
