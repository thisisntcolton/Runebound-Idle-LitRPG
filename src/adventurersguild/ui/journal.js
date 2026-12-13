import { combatHistory } from './tabletop.js';
import { campaignOf } from '../data/campaigns.js';

export function journalView(run, history, scenes, escape) {
  if (!run) {
    return '<section class="story"><h1>Adventure journal</h1>' +
      (history?.length ? '<ul>' + history.slice().reverse().map(entry =>
        '<li>' + escape(campaignOf(entry)?.title || entry.contract) + ' — ' +
        escape(scenes[entry.ending]?.title || (entry.win ? 'Completed' : 'Unfinished')) + '</li>'
      ).join('') + '</ul>' : '<p>Your discoveries will appear here once you accept a contract.</p>') + '</section>';
  }
  const visited = [...new Set([...run.history.map(entry => entry.scene), run.scene])];
  return `<section class="story"><h1>Adventure journal</h1>${journalSummary(run, scenes, escape)}
    <h2>Discovered locations</h2><ul>${visited.map(id => `<li>${escape(scenes[id]?.title || id)}</li>`).join('')}</ul>
    <h2>Decisions and encounters</h2>${run.history.length ? `<ol>${run.history.map(entry =>
      `<li><strong>${escape(scenes[entry.scene]?.title || entry.scene)}</strong> — ${escape(entry.choice)}${entry.check ? ` · ${escape(entry.check.name)}: ${entry.check.total}` : ''}${entry.combatLog?`<details><summary>Encounter history</summary><div class="log">${combatHistory(entry.combatLog,entry.narration,escape)}</div></details>`:(entry.narration||[entry.check?.narration]).filter(Boolean).map(receipt=>`<p><em>${escape(receipt.text)}</em></p>`).join('')}</li>`
    ).join('')}</ol>` : '<p>No decisions recorded yet.</p>'}</section>`;
}

export function journalSummary(run, scenes, escape, sidebar = false) {
  const campaign = campaignOf(run);
  const data = [
    ['evidence', 'Copied the smugglers’ ledger'],
    ['rescued', 'Freed the missing courier'],
    ['lever', 'Opened the secondary channel'],
  ];
  const chapter = scenes[run.scene].chapter;
  const chapterIndex = campaign.chapters?.findIndex(entry => entry.title === chapter) ?? -1;
  const objectives = campaign.objectives?.filter(({flag}) => flag === 'mm_rescued' || chapterIndex >= 3 || run.flags[flag]);
  const clues = campaign.clues || (run.contract === 'ashmere' || !run.contract ? data : []);
  const discoveries = [...clues.filter(([flag])=>run.flags[flag]).map(([,text])=>text),
    ...Object.values(run.exploration?.entries||{})];
  if (run.scene==='mm_013'||run.history.some(entry=>entry.scene==='mm_013')) {
    discoveries.unshift('Elias’s overturned wagon was found on the forest road.');
  }
  return `${!sidebar && chapterIndex >= 0 ? `<h2>Chapter ${chapterIndex + 1} of ${campaign.chapters.length}</h2><p>${escape(chapter)}</p>` : ''}
    <h2>${sidebar ? 'Current Objectives' : 'Objective'}</h2><p>${escape(campaign.objective)}</p>
    ${objectives ? `<ul>${objectives.map(({flag,text}) => `<li>${run.flags[flag] ? 'Complete: ' : ''}${escape(text)}</li>`).join('')}</ul>` : ''}
    ${scenes[run.scene].ending ? `<p>${escape(scenes[run.scene].title)} · ${run.settled ? 'Contract closed' : 'Outcome unclaimed'}</p>` : ''}
    <h2>Discovered Clues</h2>${discoveries.length ? '<ul>'+discoveries.map(text => `<li>${escape(text)}</li>`).join('')+'</ul>' : '<p>No clues recorded yet.</p>'}
    ${sidebar ? '<h2>Recent Events</h2>'+ (run.history.length ? '<ul>'+run.history.slice(-3).reverse().map(entry=>`<li>${escape(entry.choice)}</li>`).join('')+'</ul>' : '<p>The adventure has just begun.</p>') : ''}`;
}
