import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { state, defaultState, replaceState, actionTime, maxHp } from '../src/core/state.js';
import { getAction } from '../src/data/skills.js';
import { startSkillAction } from '../src/systems/skills.js';
import { startCombat } from '../src/systems/combat.js';
import { setOut } from '../src/systems/adventure.js';
import {
  MOBILE_SHELL_QUERY, describeActivity, stopMobileActivity,
  syncActivityBar, syncNavigationHTML, syncDestinationPicker, bindLogDisclosure, createRefreshGate,
} from '../src/ui/mobile-shell.js';
const reset = () => replaceState(defaultState());
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('mobile HUD is read-only when idle and routes to the real skills view', () => {
  reset();
  const before = JSON.stringify(state);
  assert.deepEqual(describeActivity(), {
    name: 'Idle', detail: 'Choose an activity', progress: null, progressLabel: 'Activity progress',
    view: 'skills', stop: null, stopLabel: 'Stop',
  });
  assert.equal(JSON.stringify(state), before);
  assert.equal(stopMobileActivity('skill'), false);
});
test('activity HUD tracks actual training progress and stop uses existing engine control', () => {
  reset();
  assert.ok(startSkillAction('woodcutting', 'oak'));
  state.activity.progress = actionTime('woodcutting', getAction('woodcutting','oak')) / 2;
  const before = JSON.stringify(state);
  const display = describeActivity();
  assert.equal(display.name, 'Oak Tree');
  assert.equal(display.view, 'skill:woodcutting');
  assert.equal(display.progress, 50);
  assert.match(display.detail, /Woodcutting · .*s left/);
  assert.equal(JSON.stringify(state), before);
  assert.equal(stopMobileActivity('combat'), false);
  assert.equal(state.activity.type, 'skill');
  assert.equal(stopMobileActivity('skill'), true);
  assert.equal(state.activity, null);
});
test('normal combat shortcut shows HP and preserves real retreat behavior', () => {
  reset();
  assert.ok(startCombat('meadow', 'slime'));
  state.combat.playerHp = maxHp() / 2;
  const info = describeActivity();
  assert.equal(info.name, 'Gloopy Slime');
  assert.equal(info.progress, 50);
  assert.equal(info.stop, 'combat');
  assert.equal(info.view, 'combat');
  assert.equal(stopMobileActivity('combat'), true);
  assert.equal(state.activity, null);
});
test('unstable rift, dungeon, Descent, boss and guard never expose a generic retreat shortcut', () => {
  for (const [key,value] of [
    ['unstable',true], ['dungeonId','example'], ['deep',true],
    ['worldBoss',true], ['guard',{name:'Test guard',hp:10}],
  ]) {
    reset();
    startCombat('meadow','slime');
    state.combat[key] = value;
    const before = JSON.stringify(state);
    const info = describeActivity();
    assert.equal(info.stop, null, key);
    assert.equal(info.view, key === 'unstable' ? 'rifts' : 'combat', key);
    assert.equal(stopMobileActivity('combat'), false, key);
    assert.equal(JSON.stringify(state), before, key);
  }
});
test('adventure HUD and return reuse road activity handlers', () => {
  reset();
  setOut();
  assert.equal(describeActivity().view, 'road');
  assert.equal(describeActivity().stop, 'adventure');
  assert.equal(stopMobileActivity('adventure'), true);
  assert.equal(state.activity, null);
});

function fakeElement() {
  const attrs = new Map(), handlers = {}, classes = new Set();
  return {
    textContent: '', dataset: {}, hidden: false, value: 0,
    classList: { toggle(name, on) { on ? classes.add(name) : classes.delete(name); }, contains: name => classes.has(name) },
    getAttribute: name => attrs.get(name) ?? null,
    setAttribute: (name, value) => attrs.set(name, value),
    addEventListener: (name, fn) => { handlers[name] = fn; },
    click() { handlers.click(); }, focus() { this.focused = true; },
  };
}
test('HUD updates stable nodes rather than replacing interactive controls', () => {
  reset(); startSkillAction('woodcutting','oak');
  const ids = ['mobile-activity','mobile-activity-open','mobile-activity-name','mobile-activity-detail','mobile-activity-progress','mobile-activity-stop'];
  const elements = Object.fromEntries(ids.map(id => [id, fakeElement()]));
  const doc = { getElementById: id => elements[id] };
  syncActivityBar(doc);
  const button = elements['mobile-activity-stop'];
  assert.equal(button.hidden, false);
  assert.equal(button.dataset.kind, 'skill');
  state.activity.progress = 1000;
  syncActivityBar(doc);
  assert.equal(elements['mobile-activity-stop'], button);
  assert.ok(elements['mobile-activity-progress'].value > 0);
  stopMobileActivity(button.dataset.kind);
  syncActivityBar(doc);
  assert.equal(button.hidden, true);
  assert.equal(elements['mobile-activity-progress'].hidden, true);
});
test('navigation DOM is not rewritten for unchanged destinations', () => {
  let writes = 0;
  const nav = { set innerHTML(value) { writes++; } };
  assert.equal(syncNavigationHTML(nav,'same'), true);
  assert.equal(syncNavigationHTML(nav,'same'), false);
  assert.equal(writes,1);
  assert.equal(syncNavigationHTML(nav,'changed'), true);
  assert.equal(writes,2);
});
test('native destination picker mirrors existing views and preserves an open picker', () => {
  let writes = 0;
  const doc = { activeElement: null, createElement: () => ({}) };
  const select = { ownerDocument:doc, options:[], value:'', replaceChildren(...nodes) { writes++; this.options=nodes; } };
  let level = '1/99';
  const sidebar = { querySelectorAll: () => [
    { dataset:{view:'skills'}, querySelector:k => k==='.nav-label'?{textContent:'Master Ledger'}:null },
    { dataset:{view:'skill:woodcutting'}, querySelector:k => k==='.nav-label'?{textContent:'Woodcutting'}:k==='.nav-level'?{textContent:level}:{} },
  ] };
  syncDestinationPicker(select,sidebar,'skill:woodcutting');
  assert.equal(select.value,'skill:woodcutting');
  assert.equal(select.options[1].textContent, 'Woodcutting · 1/99 · • Active');
  doc.activeElement=select; level='2/99';
  syncDestinationPicker(select,sidebar,'skill:woodcutting');
  assert.equal(writes,1);
  doc.activeElement=null; syncDestinationPicker(select,sidebar,'skill:woodcutting');
  assert.equal(writes,2);
  assert.match(select.options[1].textContent, /2\/99/);
});
test('mobile log defaults closed, opens on demand and never changes the desktop save preference', () => {
  const settings = { logCollapsed:false };
  const elements = Object.fromEntries(['system-log','log-toggle','mobile-log-toggle'].map(id => [id,fakeElement()]));
  const media = { matches:true, addEventListener(_name, fn) { this.change=fn; } };
  const doc = { getElementById:id=>elements[id] };
  bindLogDisclosure(doc,media,()=>settings);
  const log = elements['system-log'], show = elements['mobile-log-toggle'], toggle = elements['log-toggle'];
  assert.equal(log.classList.contains('mobile-log-open'),false);
  assert.equal(show.getAttribute('aria-expanded'),'false');
  show.click();
  assert.equal(show.getAttribute('aria-expanded'),'true');
  assert.equal(log.classList.contains('mobile-log-open'),true);
  toggle.click();
  assert.equal(log.classList.contains('mobile-log-open'),false);
  assert.equal(settings.logCollapsed,false);
  media.matches=false; media.change();
  assert.equal(toggle.getAttribute('aria-expanded'),'true');
  toggle.click();
  assert.equal(settings.logCollapsed,true);
  media.matches=true;media.change();show.click();
  assert.equal(log.classList.contains('mobile-log-open'),true);
  assert.equal(settings.logCollapsed,true);
  media.matches=false;media.change();
  assert.equal(log.classList.contains('collapsed'),true);
});
test('background render gate defers while touching and scrolling, then renders once', () => {
  let clock=0, renders=0, focused=false, mobile=true, sequence=0;
  const timers=new Map();
  const gate=createRefreshGate({
    mobile:()=>mobile, focused:()=>focused, render:()=>renders++,
    now:()=>clock, schedule:(f,ms)=>{const id=++sequence;timers.set(id,{f,at:clock+ms});return id;}, cancel:id=>timers.delete(id),
  });
  const advance = ms => { clock+=ms; for(const [id,t] of [...timers])if(t.at<=clock){timers.delete(id);t.f();} };
  gate.pointerDown(1); gate.request();gate.request();advance(1000);
  assert.equal(renders,0);
  gate.pointerUp(1); advance(75);gate.scroll();advance(179);
  assert.equal(renders,0);
  advance(1);assert.equal(renders,1);
  focused=true;gate.request();advance(200);assert.equal(renders,1);
  focused=false;gate.focusOut();advance(60);assert.equal(renders,2);
  gate.pointerDown(2);gate.request();gate.navigated();gate.pointerUp(2);advance(500);
  assert.equal(renders,2);
  mobile=false;gate.request();assert.equal(renders,3);
});
test('touch-shell markup and CSS target the same responsive query and only Runebound', () => {
  const html=read('runebound.html'), css=read('src/runebound-mobile.css');
  assert.ok(html.includes('viewport-fit=cover'));
  assert.ok(html.includes('/src/runebound-mobile.css'));
  assert.ok(css.includes('@media '+MOBILE_SHELL_QUERY));
  for(const id of ['mobile-destination','mobile-log-toggle','mobile-activity','mobile-activity-open','mobile-activity-stop','mobile-activity-progress']) {
    assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
  }
  assert.ok(css.includes('env(safe-area-inset-bottom'));
  assert.ok(css.includes('--rb-touch-target: 44px'));
  assert.match(css, /@media \(max-width: 360px\)[\s\S]*?\.rb-skill-ledger \{ grid-template-columns: 1fr; \}/);
});
