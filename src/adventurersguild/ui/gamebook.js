import {campaignOf, deadline} from '../data/campaigns.js';
import {hpOf, sheet, xpThresholds} from '../core/rules.js';
import {art, icon, diceFaces, dieArt, ancestryArt, portraitArt} from './art.js';

const campaignBanners = {ashmere:'blue', littlebranch:'green', missing_merchant:'red'};

const navigation = {
  Guild: ['Guildhall','navigation/guildhall'],
  Heroes: ['Character','navigation/party'],
  Party: ['Party','navigation/party'],
  Inventory: ['Inventory','navigation/inventory'],
  Journal: ['Journal','navigation/journal'],
  Rules: ['Rules','navigation/rules'],
  Adventure: ['Adventure',dieArt(20)],
};

const nav = (tab, active, label = navigation[tab][0]) =>
  `<button data-action="tab:${tab}" ${tab === active ? 'aria-current="page"' : ''}>${icon(navigation[tab][1])}<span>${label}</span></button>`;

export function chapterHeader(run, scene, escape) {
  if (!run) return '';
  const campaign = campaignOf(run);
  const chapter = campaign.chapters?.findIndex(entry => entry.title === scene.chapter) ?? -1;
  const markers = campaign.chapters?.map((_, i) =>
    `<span class="${i === chapter ? 'current' : i < chapter ? 'passed' : ''}"></span>`).join('');
  return `<div class="ag-chapter ornament"><strong>${escape(campaign.title)}</strong>
    ${chapter >= 0 ? `<div>Chapter ${['I','II','III','IV','V','VI','VII'][chapter] || chapter+1}: ${escape(scene.chapter)}</div><div class="chapter-track" role="img" aria-label="Chapter ${chapter+1} of ${campaign.chapters.length}">${markers}</div>` : ''}
    ${campaign.hours ? `<div>${run.hours} / ${deadline(run)} hours</div><progress value="${run.hours}" max="${deadline(run)}" aria-label="Elapsed hours"></progress>` : ''}</div>`;
}

function characterPanel(hero, run, escape) {
  if (!hero) return '';
  const stats = sheet(hero);
  const hp = run?.battle?.units.find(unit => unit.id === hero.id)?.hp ?? hpOf(hero);
  const next = xpThresholds[hero.level];
  const ancestry = hero.species || 'Human';
  return `<div class="ag-identity">
    <img class="ag-portrait" src="${art(portraitArt(hero))}" alt="">
    <div><h2>${escape(hero.name)}</h2><div>${icon('classes/'+hero.type.toLowerCase())} ${hero.type} · Level ${hero.level}</div>
    <div>${ancestryArt[ancestry] ? icon('ancestries/'+ancestryArt[ancestry]) : ''} ${escape(ancestry)}</div></div>
  </div><div class="ag-vitals"><span class="hp">♥ ${hp} / ${stats.max} HP</span><span>⛨ ${stats.ac} AC</span></div>
  <div class="ag-xp"><span>XP</span>${next ? `<progress value="${hero.xp}" max="${next}" aria-label="Experience toward next level"></progress><span>${hero.xp} / ${next}</span>` : '<span>Maximum level</span>'}</div>
  <dl class="ag-abilities">${['str','dex','con','int','wis','cha'].map((ability,i) =>
    `<div><dt>${icon('abilities/'+(ability==='con'?'constitution':ability))} ${ability.toUpperCase()}</dt><dd>${stats.a[i]} <small>(${stats.m[i]>=0?'+':''}${stats.m[i]})</small></dd></div>`).join('')}</dl>`;
}

export function gamebookShell({state, active, party, content, chapter, journal, tip, modes, escape, inspected}) {
  const lead = party[0] || state.heroes[0];
  const banner = campaignBanners[state.run?.contract] || 'red';
  return `<div class="ag-book ${journal ? 'with-journal' : ''}">
    <header class="ag-masthead ornament">
      <a class="ag-brand" href="./index.html" aria-label="Adventurer’s Guild — Realms Hub">${icon('illustrated/ornaments/banner-'+banner)}<span>Adventurer’s<br> Guild</span></a>
      ${chapter || '<div class="ag-chapter"><strong>Guildhall</strong></div>'}
      <nav class="ag-top-nav" aria-label="Guild navigation">${['Adventure','Journal','Inventory','Rules','Guild'].map(key=>nav(key,active)).join('')}</nav>
      <details class="ag-menu"><summary aria-label="Open guild menu">☰</summary><nav>${['Guild','Party','Heroes','Rules'].map(key=>nav(key,active)).join('')}</nav></details>
    </header>
    <aside class="ag-character ornament" aria-label="Character">
      ${characterPanel(lead,state.run,escape)}
      <nav class="ag-character-nav" aria-label="Character navigation">
        ${lead ? `<button data-action="inspect:${lead.id}">${icon('navigation/party')} Character Sheet</button>` : nav('Heroes',active)}
        ${nav('Inventory',active)}
        ${lead ? `<button data-action="spells:${lead.id}">${icon('classes/wizard')} Spells &amp; Abilities</button>` : ''}
        ${nav('Journal',active)}${nav('Rules',active,'Rules Reference')}
        ${nav('Party',active)}${nav('Heroes',active,'Adventurers')}
      </nav>
      <div class="ag-coins">Gold <strong>${state.gold}</strong> <span>Reputation <strong>${state.reputation}</strong></span></div>
    </aside>
    <main class="ag-main" id="gamebook-content" tabindex="-1">${content}</main>
    ${journal ? `<aside class="ag-journal ag-paper" aria-label="Adventure Journal">${journal}${icon('illustrated/ornaments/wax-seal','journal-seal')}</aside>` : ''}
    <section class="ag-tabletop ornament" aria-label="Tabletop">
      <div class="ag-dice-tray" aria-hidden="true">${diceFaces.map(sides=>icon(dieArt(sides),sides===20?'featured-die':'')).join('')}</div>
      <div class="ag-assistance">
        <label>${icon('navigation/settings')} Assistance <select data-assistance>${modes.map(mode=>`<option ${mode===state.assistance?'selected':''}>${mode}</option>`).join('')}</select></label>
        ${tip ? `<p>${escape(tip)}</p>` : ''}
      </div>
    </section>
    <nav class="ag-bottom-nav" aria-label="Gamebook navigation">${['Heroes','Journal','Adventure','Inventory','Rules'].map(key=>nav(key,inspected?'Heroes':active)).join('')}</nav>
  </div>`;
}
