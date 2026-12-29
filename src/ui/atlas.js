// ============================================================
// THE WORLD ATLAS — where the door goes, and how well it holds
// ============================================================
import { questDone, projectDone } from '../core/state.js';
import { HOME, REALMS, ROAD, getRealm } from '../data/realms.js';
import { getItem } from '../data/items.js';
import { getProject } from '../data/districts.js';
import { door, here, realmStatus, tally, firstClear, realms } from '../systems/portals.js';
import { shipments, cargoOpen } from '../systems/cargo.js';
import { shiftPlan, STATUS_TEXT } from '../systems/outpost.js';
import { WARDEN, EMBERFORGE_CREATURES, REALM_QUESTS } from '../data/emberforge.js';
import { ART_ROOT, itemIcon } from './realm-art.js';
import { doorPicture, emblem, minutes, questsAt, realmQuestCard, realmUI, speech } from './realm-parts.js';

const STATUS = { home: 'Home', open: 'Open', sealed: 'Sealed', later: 'Unreached' };

function node(r) {
  const [x, y, w, h] = r.at, status = realmStatus(r), at = here() === r.id;
  const style = `left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%`;
  const label = `<span class="rb-node-name">${r.name}<small>${at ? 'You are here' : STATUS[status]}</small></span>`;
  return status === 'later' ? `<div class="rb-node later" style="${style}">${label}</div>`
    : `<button class="rb-node ${status} ${at ? 'here' : ''} ${realmUI.realm === r.id ? 'selected' : ''}" style="${style}" data-act="realm-select" data-realm="${r.id}" aria-pressed="${realmUI.realm === r.id}">${status === 'open' || at ? '<i class="rb-node-glow"></i>' : ''}${label}</button>`;
}

function cargoLine(id) {
  if (id === HOME || !cargoOpen()) return '';
  const all = shipments(), next = all.filter(s => s.state === 'transit').sort((a, b) => a.left - b.left)[0];
  return `<p><b>Cargo:</b> ${all.length ? `${all.length} of ${door().slots} slots in use${next ? `, next arrival in ${minutes(next.left)}` : ', loading'}` : 'nothing on the road'}.</p>`;
}

function realmDetail(r) {
  const status = realmStatus(r), at = here() === r.id;
  if (r.id === HOME) return `<section class="card rb-realm-detail"><div class="card-title">${emblem(r.emblem)} ${r.name} <span class="pill">${at ? 'You are here' : 'Home'}</span></div>
    <p>${r.blurb}</p><p><b>There:</b> ${r.known}</p>
    ${at ? '<button class="btn" data-act="nav" data-view="town">Look around the town</button>' : `<button class="btn btn-primary" data-act="realm-travel" data-realm="${HOME}">Return to Hearthwick</button>`}</section>`;
  const plan = shiftPlan(r.outpost), done = REALM_QUESTS.filter(q => questDone(q.id)).length;
  const beaten = EMBERFORGE_CREATURES.filter(id => tally(`slew.${id}`)).length, seen = !!realms().seen[r.id];
  return `<section class="card rb-realm-detail ${r.id}"><div class="card-title">${emblem(r.emblem)} ${r.name} <span class="pill">${r.epithet}</span></div>
    <p>${status === 'open' ? r.blurb : 'Orange light, a long way down. Something in there is keeping time with a hammer.'}</p>
    ${status === 'later' ? `<p class="lock-req">${r.later}</p>` : status !== 'open' ? `<p class="lock-req">Opens when the door is banked: “${REALM_QUESTS[0].name}”.</p>` : `
    <p><b>There:</b> ${r.known}</p>
    <p class="rb-known">${r.goods.map(id => `<span class="rb-good">${itemIcon(getItem(id))} ${getItem(id).name}</span>`).join(' ')}</p>
    ${seen ? `<p><b>So far:</b> ${done} of ${REALM_QUESTS.length} quests · ${beaten} of ${EMBERFORGE_CREATURES.length} creatures beaten · the Warden ${firstClear(WARDEN) ? 'has fallen' : 'still stands'}${plan ? ` · outpost: ${plan.level.name}, ${STATUS_TEXT[plan.status].toLowerCase()}` : ''}.</p>` : '<p><b>Nobody from Hearthwick has been through yet.</b></p>'}
    ${cargoLine(r.id)}
    <div class="rb-row-buttons">${at ? '<button class="btn btn-primary" data-act="nav" data-view="emberforge">Look around</button>' : `<button class="btn btn-primary" data-act="realm-travel" data-realm="${r.id}">Travel to ${r.name}</button>`}
      ${cargoOpen() ? '<button class="btn" data-act="nav" data-view="cargo">Loading dock</button>' : ''}</div>
    <p class="muted">Travel is free. It stops whatever you are doing here first.</p>`}</section>`;
}

const NEXT = [
  'Finish “The Door That Stayed” and it will take you to Emberforge.',
  'Deliver a first shipment of 20 goods for a second cargo slot and a bigger hold.',
  'Finish “A Kiln of Our Own” at the outpost for a third slot.',
];
function doorSection() {
  const d = door(), road = projectDone(ROAD.project), next = NEXT[d.tier] || null;
  return `<section class="card rb-door-card"><div class="rb-door-frame">${doorPicture()}</div><div>
    <div class="card-title">The old hearth portal <span class="pill">${d.name}</span></div>
    <p>${d.tier ? `It holds ${d.hold} goods a shipment, ${d.slots} shipment${d.slots > 1 ? 's' : ''} at once, ${minutes(d.transitMs)} on the road. People go through free, in no time at all.`
      : 'It should have gone with the rest of the box. It has not been lit in anybody\'s memory, and the stone is warm.'}</p>
    ${next ? `<p class="muted"><b>Next:</b> ${next}</p>` : ''}
    ${d.tier && !road ? `<p class="muted"><b>${getProject(ROAD.project).name}</b>, a Town Hall project, makes the door wider and the road shorter.</p>` : ''}
    ${d.tier ? '' : `<div class="rb-row-buttons">
      <button class="btn ${tally('door.look') ? '' : 'btn-primary'}" data-act="door-look" ${tally('door.look') ? 'disabled' : ''}>${tally('door.look') ? 'Looked at' : 'Look at the door'}</button>
      <button class="btn ${tally('door.look') && !tally('door.ask') ? 'btn-primary' : ''}" data-act="door-ask" ${tally('door.look') ? '' : 'disabled'}>Ask Sable Quill</button></div>`}
    ${speech('door')}</div></section>`;
}

export function atlasPanel() {
  const quests = questsAt('atlas'), later = REALMS.filter(r => r.later);
  return `<div class="panel-header"><div class="panel-title">World Atlas</div><div class="panel-subtitle">You are in ${getRealm(here()).name}</div></div>
    <div class="rb-atlas"><img src="${ART_ROOT}realms/world-atlas.webp" width="1280" height="720" alt="Six islands in the dark: Hearthwick in the middle, Emberforge upper left, and four nobody has reached." fetchpriority="high">${REALMS.map(node).join('')}</div>
    <div class="rb-atlas-pick" role="group" aria-label="Realms you can reach">${REALMS.filter(r => !r.later).map(r => `<button class="btn ${realmUI.realm === r.id ? 'btn-primary' : ''}" data-act="realm-select" data-realm="${r.id}" aria-pressed="${realmUI.realm === r.id}">${emblem(r.emblem)} ${r.name}</button>`).join('')}</div>
    ${realmDetail(getRealm(realmUI.realm) || REALMS[1])}
    ${quests.map(q => realmQuestCard(q, { link: false })).join('')}
    ${doorSection()}
    <div class="section-title">Not yet</div>
    <div class="rb-later-list">${later.map(r => `<div class="rb-later">${emblem(r.emblem)}<span><b>${r.name}</b><small>${r.later}</small></span></div>`).join('')}</div>`;
}
