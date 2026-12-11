import { expandedCatalogue, expandedActivityQuote, performExpandedActivity } from '../systems/expanded-actions.js';
import { expansion } from '../systems/expansion.js';
import { state } from '../core/state.js';

const sections = [...new Set(expandedCatalogue.map(activity => activity.category))];
let selected = '';

export function activityDirectory(c, esc, money) {
  const all = expandedCatalogue.map(activity => ({ activity, quote: expandedActivityQuote(c, activity) }))
    .filter(({ activity, quote }) => quote.visible && (c.paths?.sentence
      ? activity.category === 'Justice and prison' : activity.category !== 'Childhood' || c.age <= 12));
  const tabs = sections.filter(category => all.some(({ activity }) => activity.category === category));
  if (!tabs.includes(selected)) selected = tabs[0];
  const cards = all.filter(({ activity }) => activity.category === selected);
  return `<section class="life-panel expanded-directory"><h2>Life activities</h2>
    <label for="ls-expanded-category">Category</label>
    <select id="ls-expanded-category">${tabs.map(category => `<option ${category === selected ? 'selected' : ''}>${esc(category)}</option>`).join('')}</select>
    <div class="action-grid">${cards.map(({ activity, quote }) => `
      <button class="action-card" data-act="${quote.view ? 'expanded-view' : 'expanded-action'}"
        data-id="${esc(quote.view || activity.id)}" ${quote.reason ? 'disabled' : ''}>
        <strong>${esc(activity.name)}</strong>
        <small>${quote.points ? quote.points + ' AP' : 'Free'}${quote.cash ? ' · ' + money(quote.cash) : ''}${quote.reason ? ' · ' + esc(quote.reason) : ''}</small>
      </button>`).join('')}</div></section>`;
}

export function updateActivityCategory(category) {
  if (sections.includes(category)) selected = category;
}

export function expandedReadout(c, id, esc, money) {
  const x = expansion(c);
  const cards = {
    pilot_insurance: ['Household coverage', x.policy ? 'Active · $45 per season' : 'First payment $45. Coverage begins next season at $45 per season and covers 65% of a qualifying vehicle or property loss.',
      ...Object.entries(x.cases).map(([kind, claim]) => `${kind} · ${money(claim.loss)} recorded loss · ${claim.paid ? 'claim paid' : money(claim.covered) + ' eligible'}`)],
    pilot_justice: ['Justice record', `Time remaining: ${c.paths?.sentence || 0} years`, `Convictions: ${c.paths?.convictions || 0}`, `Exposure: ${c.paths?.heat || 0}/100`,
      x.records.paroleReview ? 'Review requested. Release follows the existing sentence.' : 'Reintegration and ordinary activities are available after release.'],
    pilot_sports: ['Sports and records', x.memberships.sports ? 'Local club member' : 'Look for a local club trial.',
      `Latest competition score: ${x.records.sportsResult ?? '—'}`, `Medals: ${x.records.medal || 0}`],
    pilot_entertainment: ['Entertainment', x.records.selected ? 'Selected for a venue performance' : 'Auditions are available under Entertainment.',
      `Venue performances: ${x.records.performances || 0}`],
    pilot_travel: ['Travel', `Home region: ${x.region}`, 'Local landmark $15 · Weekend trip $120 · International trip $650. Overseas residence adds $90 per season.',
      `Completed international trips: ${x.records.trips || 0}`],
    pilot_community: ['Community', x.memberships.community ? 'Community group member' : 'Contact a group or volunteer to join.',
      `Recorded donations: ${money(x.donations)}`],
    pilot_retirement: ['Retirement', c.life.retired ? '$18,000 annual pension' : 'The pension starts on retirement.',
      `Mentoring sessions: ${x.records.mentoring || 0}`],
    pilot_housing: ['Housing support', `Housing arrears: ${money(x.arrears)}`, 'Affordable housing search costs $125. Temporary accommodation remains available while rebuilding.'],
    pilot_estate: ['Estate plan', `Savings: ${money(x.savings)} · Housing arrears: ${money(x.arrears)}`,
      `Preferred heir: ${c.life.people.find(person => person.id === x.beneficiary)?.name || 'Unspecified'}`,
      `Family memories: ${x.records.memories || 0}`],
  };
  const [title, ...lines] = cards[id] || [];
  if (!title) return '';
  return `<section class="life-panel"><h2>${esc(title)}</h2>${lines.map(line => `<p>${esc(line)}</p>`).join('')}
    <button class="ls-btn ls-btn-ghost" data-act="life-tab" data-id="activities">Back to activities</button></section>`;
}

export function expansionSummary(c, esc, money) {
  const x = expansion(c);
  const paths = Object.entries(x.memberships).filter(([, active]) => active);
  if (!paths.length && !x.arrears && !x.savings && x.region === 'Home') return '';
  return `<section class="life-panel"><h3>Current plans and circumstances</h3>
    ${x.region !== 'Home' ? `<p>Region: ${esc(x.region)}</p>` : ''}
    ${x.savings || x.arrears ? `<p>Savings ${money(x.savings)} · Housing arrears ${money(x.arrears)}</p>` : ''}
    ${paths.length ? `<p>Memberships: ${paths.map(([id]) => esc(id.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase())).join(', ')}</p>` : ''}
  </section>`;
}

export function runExpandedAction(id) {
  return state.character?.alive && performExpandedActivity(id);
}
