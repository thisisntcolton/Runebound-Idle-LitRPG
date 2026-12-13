import authored from './missing-merchant.json' with {type: 'json'};

const id = number => 'mm_' + String(number).padStart(3, '0');
const fact = name => 'mm_' + name;
const visit = {
  19: 'met_pip',
  27: 'helped_pip',
  65: 'met_luma',
  67: 'met_luma',
  68: 'met_luma',
  70: 'met_luma',
  112: 'rescued',
  121: 'found_ledger',
  139: 'quarry_delivery',
  140: 'quarry_delivery',
  141: 'submitted',
  145: 'submitted',
  151: 'agreement',
};

// Entry requirements apply to every incoming route, not just the final buttons.
const required = {
  68: ['met_pip'],
  120: ['rescued'],
  123: ['ledger'],
  131: ['rescued', 'ledger'],
  133: ['rescued'],
  136: ['rescued'],
  137: ['medicine'],
  138: ['rescued'],
  139: ['medicine'],
  140: ['medicine'],
  141: ['ledger'],
  143: ['rescued'],
  145: ['ledger', 'rescued'],
  146: ['rescued', 'submitted'],
  149: ['submitted', 'rescued'],
  150: ['submitted', 'rescued'],
  151: ['medicine', 'quarry_delivery', 'rescued'],
  153: ['medicine', 'quarry_delivery'],
  154: ['quarry_delivery'],
  155: ['rescued'],
  157: ['rescued', 'submitted'],
  158: ['rescued', 'medicine', 'quarry_delivery', 'agreement'],
  159: ['rescued', 'quarry_delivery'],
  160: ['rescued', 'submitted', 'medicine', 'quarry_delivery', 'agreement'],
};

const choice = (text, next, properties = {}) => ({ text, next: id(next), time: 0, ...properties });
const check = (text, skill, dc, yes, no, properties) => ({
  text, skill, outcomes: [{min: dc, next: id(yes)}, {min: -99, next: id(no)}], ...properties,
});

const adapted = Object.fromEntries(Object.entries(authored.scenes).map(([key, scene]) => {
  const number = Number(key.slice(3));
  return [key, {
    ...scene,
    ...(visit[number] ? {visitFlag: fact(visit[number])} : {}),
    ...(required[number] ? {requiresAll: required[number].map(fact)} : {}),
    choices: scene.choices.map(({dc, ...option}) => {
      if (dc !== undefined && dc !== option.outcomes?.[0]?.min) throw new Error(key + ': inconsistent check DC');
      if (option.skill === 'animalHandling') option.skill = 'animal handling';
      return option;
    }),
  }];
}));

function revise(number, index, changes) {
  Object.assign(adapted[id(number)].choices[index], changes);
}
function add(number, ...choices) {
  adapted[id(number)].choices.push(...choices);
}
function alternate(number, flag, body) {
  adapted[id(number)].bodyVariants = [{requires: fact(flag), body}];
}

revise(5, 0, {flag: fact('manifest')});
revise(29, 0, {flag: fact('oil_receipt')});
revise(59, 0, {unless: fact('rested'), flag: fact('rested')});
revise(68, 0, {flag: fact('met_luma')});
revise(96, 0, {unless: fact('harl_defeated')});
revise(103, 0, {foes: ['merchant_harl'], flag: fact('harl_defeated'), unless: fact('harl_defeated')});
revise(108, 0, {flag: fact('marked_crates')});
revise(109, 0, {unless: fact('scout_defeated')});
revise(116, 0, {foes: ['merchant_scout'], flag: fact('scout_defeated'), unless: fact('scout_defeated')});
revise(113, 0, {flag: fact('duplicate_page')});
revise(121, 0, {flag: fact('ledger')});
revise(122, 0, {text: 'Confront Osric and secure the ledger', flag: fact('ledger')});
revise(127, 0, {foes: ['merchant_harl'], flag: fact('harl_defeated'), unless: fact('harl_defeated')});
revise(127, 1, {unless: fact('harl_defeated')});
revise(130, 1, {foes: ['merchant_harl'], flag: fact('harl_defeated'), unless: fact('harl_defeated')});
revise(134, 1, {requires: fact('rescued')});
revise(135, 0, {flag: fact('medicine')});
revise(136, 1, {text: 'Visit the quarry first with the medicine'});
revise(142, 0, {flag: fact('public_testimony')});
revise(147, 1, {requires: fact('submitted')});
revise(154, 0, {requires: fact('rescued')});

add(14, check('Read the trail as a Ranger', 'survival', 12, 15, 16, {requiresClass: 'Ranger', edge: 'advantage'}));
add(89,
  check('Brace and lift the grate as a Fighter', 'athletics', 12, 93, 94, {requiresClass: 'Fighter', edge: 'advantage'}),
  check('Work out the hinge mechanism as a Wizard', 'investigation', 12, 93, 94, {requiresClass: 'Wizard', edge: 'advantage'}),
  choice('Take the service stair instead', 95));
add(96, choice('Pass the gate now that Harl is gone', 101, {requires: fact('harl_defeated')}));
add(98, check('Ease the lock with a Rogue’s practiced hand', 'sleight of hand', 12, 106, 107, {requiresClass: 'Rogue', requiresTool:'thieves-tools', edge: 'advantage'}));
add(106, choice('Escort Elias to the escape passage', 120, {requires: fact('rescued')}));
add(109, choice('Take the stairs now that the scout is gone', 115, {requires: fact('scout_defeated')}));
add(113, choice('Free Elias and take the duplicate page', 112, {unless: fact('rescued'), flag: fact('duplicate_page')}));
add(118, choice('Show Vey the signed statement and ask for the key', 117, {requires: fact('testimony')}));
add(121, choice('Match Elias’s duplicate page and secure the ledger', 123, {requires: fact('duplicate_page'), flag: fact('ledger')}));
add(127, choice('Proceed with the ledger without Harl', 128, {requires: fact('harl_defeated')}));
add(128, choice('Find the prisoner before leaving', 106, {unless: fact('rescued')}));
add(129, choice('Find the prisoner before leaving', 106, {unless: fact('rescued')}));
add(130, choice('Slip back to the prisoner with the ledger', 106, {unless: fact('rescued')}));
add(132,
  check('Explain the fever treatment as a Cleric', 'medicine', 10, 134, 135, {requiresClass: 'Cleric', edge: 'advantage'}),
  choice('Go back for Elias before moving the crates', 106, {unless: fact('rescued')}));
add(138,
  choice('Give Tamsin Elias’s account without the ledger', 148, {unless: fact('ledger')}),
  choice('Take the recovered medicine to Oda', 140, {requires: fact('medicine'), unless: fact('quarry_delivery')}));
add(139, choice('Return for Elias before going to Oakford', 106, {unless: fact('rescued')}));
add(140, choice('Return for Elias before the hearing', 106, {unless: fact('rescued')}));
add(141, choice('Return to the tower to free Elias', 106, {unless: fact('rescued')}));
add(142, choice('Ask Tamsin to continue the investigation', 148, {unless: fact('submitted')}));
add(147, choice('Ask Tamsin to investigate with the witness statements', 148));
add(148,
  choice('Return to the tower to search for Elias', 95, {unless: fact('rescued')}),
  choice('Report to the guild without Elias', 156, {unless: fact('rescued')}));
add(151, choice('Visit the sickroom before leaving', 152));
add(152,
  choice('Return with Elias without waiting for charges', 155, {unless: fact('submitted')}),
  choice('Return to Tamsin to continue the search', 148, {unless: fact('rescued')}));
add(153, choice('Ask Brakka and Tamsin to arrange the first trade', 151, {unless: fact('agreement')}));
add(154,
  choice('Ask Brakka and Tamsin to arrange the first trade', 151, {unless: fact('agreement')}),
  choice('Return to the tower to free Elias', 106, {unless: fact('rescued')}));

alternate(53, 'sabotage', authored.scenes.mm_053.body);
adapted.mm_053.body = 'Smith Anwen says Osric’s hired guard Harl borrowed a tool that could cut through a wagon axle. She refuses to make weapons for the reeve again.';
alternate(96, 'harl_defeated', 'The gate is unguarded now that Harl has been defeated.');
alternate(106, 'rescued', 'Elias waits near the cellar exit. The discarded rope lies where you freed him.');
alternate(109, 'scout_defeated', 'The empty stair leads past the scout’s abandoned brazier.');
alternate(127, 'harl_defeated', 'Osric calls for Harl, but no one answers. The ledger is already in your hands.');
alternate(130, 'ledger', 'Osric bolts through a side door while Harl blocks your path. You still have the ledger.');
alternate(143, 'ledger', 'Elias is safe. You can return him to Nessa before pursuing the case, or make sure Tamsin receives your evidence.');
add(143, choice('Present the recovered ledger', 141, {requires: fact('ledger')}));
alternate(148, 'rescued', authored.scenes.mm_148.body);
adapted.mm_148.body = 'Tamsin records your account and promises to search the tower with lawful authority. Elias is still missing. You can return to search or report what you learned.';
alternate(152, 'submitted', authored.scenes.mm_152.body);
adapted.mm_152.body = 'Anwen gathers neighbors to help Oda. Without formal charges, the meeting concerns care for the sick, not a replacement for the reeve.';
alternate(154, 'helped_pip', authored.scenes.mm_154.body);
adapted.mm_154.body = 'Luma thanks you for helping the quarry. A goblin child watches from a bench, his ankle wrapped in clean cloth.';
alternate(9, 'heard_badge', authored.scenes.mm_009.body);
adapted.mm_009.body = 'Mara traces the road to Oakford on the old map. She points out the ridge trail as an alternative if the road has washed out.';
revise(7, 1, {flag: fact('heard_badge')});
adapted.mm_142.body += ' Without the ledger, hearing their accounts is a first step, not a formal ruling.';
adapted.mm_147.body = 'Witnesses speak about the tolls and the missing medicine. Accounts from Oakford and the quarry challenge the story printed on the reward notices.';
adapted.mm_135.choices[0].text += ' of medicine';
adapted.mm_139.body += ' The people at the quarry can begin treatment.';
alternate(140, 'shared_medicine', 'Oda thanks you for getting treatment to the quarry. She coordinates the remaining supplies and asks the villagers to make room for more patients.');

export const missingMerchantScenes = adapted;
export const missingMerchant = {
  title: authored.title,
  start: authored.start,
  description: 'Find Elias Reed, recover Oakford’s medicine, and decide what to do with the evidence you uncover.',
  chapters: authored.chapters.map(chapter => ({title: chapter.title, start: id(chapter.start)})),
  objective: 'Find Elias Reed and bring him back to Nessa.',
  chapterAdvice: [
    'Keep clues as you find them. A witness or an emblem can point you toward evidence, but cannot replace the original ledger.',
    'An ability check adds the relevant ability modifier and proficiency if trained. Low rolls here often change the route rather than ending the search.',
    'Persuasion can reassure a witness, but finding proof is a separate task.',
    'Stealth is a Dexterity check. Going openly is also a choice and needs no stealth roll.',
    'Look for another entrance before risking a fight. In combat, close to weapon range before attacking; Disengage lets you leave melee reach safely.',
    'A class-specific choice must be attempted by that class. Advantage keeps the higher of two d20s without changing the DC.',
    'The journal separates rescue, evidence, and medicine. An ending is based on what you actually accomplished.',
  ],
  objectives: [
    {flag: fact('rescued'), text: 'Free Elias Reed.'},
    {flag: fact('ledger'), text: 'Recover the original ledger.'},
    {flag: fact('submitted'), text: 'Submit the ledger to the authorities.'},
    {flag: fact('medicine'), text: 'Recover medicine from the tower.'},
    {flag: fact('quarry_delivery'), text: 'Deliver medicine to patients.'},
  ],
  clues: [
    ['manifest', 'Copied Sera’s medicine manifest'],
    ['sabotage', 'Found the saw cut in Elias’s axle'],
    ['oil_receipt', 'Kept the watchtower oil receipt'],
    ['dispatch', 'Kept the sealed road closure order'],
    ['letter', 'Kept Elias’s letter concerning illegal tolls'],
    ['testimony', 'Collected a signed witness statement'],
    ['toll_receipt', 'Kept Nib’s toll receipt'],
    ['duplicate_page', 'Collected Elias’s duplicate ledger page'],
  ].map(([key, text]) => [fact(key), text]),
  retreat: id(156),
  requiredScenes: Object.keys(adapted),
  rewards: {
    rescue: {gold: 30, xp: 300},
    retreat: {failed: true, gold: 0, xp: 0},
    justice: {gold: 30, xp: 450},
    reconciliation: {gold: 30, xp: 450},
    friendship: {gold: 30, xp: 450},
    complete: {gold: 30, xp: 600},
  },
};
