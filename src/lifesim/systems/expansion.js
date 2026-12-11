import { clampStat } from '../core/state.js';
import { npcAge } from '../core/calendar.js';
import { ambition, CARS, level, train } from './ambition.js';
import { lifeOptions, npc } from './life.js';
import { CAREERS } from '../data/specialties.js';
import { HOMES, JOBS } from '../data/life.js';
import { canStartCommitment, startCommitment } from './commitments.js';

export function expansion(c) {
  return c.expansion ??= {
    completed: {}, memberships: {}, cases: {}, records: {}, arcs: {}, history: [],
    savings: 0, arrears: 0, housingStrikes: 0, damage: 0, beneficiary: null,
    region: 'Home', donations: 0, projects: {}, serial: 0,
  };
}



export function relatedPerson(c, kind) {
  const people = c.life.people;
  return people.find(n => {
    if (kind === 'loss') return n.status === 'deceased' && n.deathYear != null && c.year - n.deathYear <= 1;
    if (n.status !== 'alive') return false;
    if (kind === 'child') return n.role === 'Child' && npcAge(c, n) >= 5 && npcAge(c, n) < 18;
    if (kind === 'family') return ['Parent', 'Sibling', 'Child', 'Spouse'].includes(n.role);
    return n.role === kind;
  });
}

const business = c => Object.entries(c.paths?.active || {}).find(([id]) => +id >= 81 && +id <= 120);
const conditions = {
  singleOrg: c => !c.paths?.organization,
  adult: c => c.age >= 18,
  school: c => c.age >= 5 && c.age < 18,
  employed: c => Boolean(c.life.job),
  jobless: c => !c.life.job && !c.life.retired && !c.paths?.sentence,
  retired: c => c.life.retired,
  canRetire: c => c.age >= 65 && !c.life.retired,
  child: c => Boolean(relatedPerson(c, 'child')),
  hasHeir: c => c.children.length > 0,
  family: c => Boolean(relatedPerson(c, 'family')),
  friend: c => Boolean(relatedPerson(c, 'Friend')),
  single: c => !c.life.people.some(n => n.status === 'alive' && ['Partner', 'Spouse'].includes(n.role)),
  partner: c => Boolean(relatedPerson(c, 'Partner')),
  loss: c => Boolean(relatedPerson(c, 'loss')),
  condition: c => Object.keys(c.life.conditions).length > 0,
  well: c => c.stats.health >= 60,
  vehicle: c => Boolean(ambition(c).vehicle),
  home: c => c.life.home !== 'family' && c.life.home !== 'shelter',
  owner: c => c.flags.homeowner,
  hardship: (c, x) => c.money < 3000 || x.arrears > 0 || c.life.home === 'shelter',
  arrears: (c, x) => x.arrears > 0,
  displaced: c => c.life.home === 'shelter',
  damage: (c, x) => x.damage > 0,
  insured: (c, x) => x.policy != null,
  claim: (c, x) => Object.values(x.cases).some(item => item.reported && item.covered && !item.paid),
  business: c => Boolean(business(c)),
  staffed: c => (business(c)?.[1].employees || 0) > 0,
  repairableVehicle: c => { const vehicle = ambition(c).vehicle; return !!vehicle && vehicle.value < CARS[vehicle.id][1]; },
  crime: c => (c.paths?.crimeXP || 0) >= 20,
  organization: c => Boolean(c.paths?.organization),
  prison: c => Boolean(c.paths?.sentence),
  released: (c, x) => !c.paths?.sentence && x.released != null,
  travel: (c, x) => x.region !== 'Home',
  school_ready: (c, x) => (x.records.exam || 0) >= 2,
};

export function knownExpansionRequirement(key) {
  return Object.hasOwn(conditions, key) || /^(member|record|complete|case):[a-z][a-zA-Z0-9]*$/.test(key);
}

export function meetsExpansion(c, keys = []) {
  const x = expansion(c);
  return keys.every(key => {
    const [kind, id] = key.split(':');
    if (kind === 'member') return !!x.memberships[id];
    if (kind === 'record') return (x.records[id] || 0) > 0;
    if (kind === 'complete') return x.projects[id]?.done === true;
    if (kind === 'case') return Boolean(x.cases[id]);
    return conditions[key]?.(c, x) || false;
  });
}

function resolveOption(c, selector) {
  const options = lifeOptions(c);
  if (selector.startsWith('~')) return options.find(option => option.ok && option.id.startsWith(selector.slice(1)));
  return options.find(option => option.id === selector && option.ok);
}

export function operationQuote(c, operations, context = {}) {
  const x = expansion(c);
  let cash = 0;
  let points = 0;
  for (const [op, value, extra] of operations) {
    switch (op) {
      case 'option': {
        const option = resolveOption(c, value);
        if (!option) return { reason: 'No eligible option' };
        cash += option.cash;
        points += option.cost;
        break;
      }
      case 'project':
        if (!canStartCommitment(c, 'pilot:' + value) || x.projects[value]?.done) return { reason: 'Project already started or completed' };
        break;
      case 'advanceProject':
        if (!c.commitments.some(item => item.id === 'pilot:' + value)) return { reason: 'No active project' };
        break;
      case 'commitment':
        if (!canStartCommitment(c, value)) return { reason: 'Commitment unavailable' };
        break;
      case 'contact':
        if (!c.life.people.some(n => n.id === context.npcId && n.status === 'alive')
            && !relatedPerson(c, extra || 'family')) return { reason: 'No eligible contact' };
        break;
      case 'save':
        if (value < 0 && x.savings < -value) return { reason: 'Insufficient savings' };
        if (value > 0) cash += value;
        break;
      case 'marry': {
        const person = c.life.people.find(n => n.id === context.npcId && n.status === 'alive');
        if (!person || person.role !== 'Partner' || person.score < 80) return { reason: 'Partner commitment requires a relationship of 80 or higher' };
        break;
      }
      case 'policy':
        if (x.policy) return { reason: 'Already insured' };
        break;
      case 'reportAny':
        if (!Object.values(x.cases).some(item => !item.reported)) return { reason: 'No unreported incident' };
        break;
      case 'report':
        if (!x.cases[value] || x.cases[value].reported) return { reason: 'No unreported case' };
        break;
      case 'claim': {
        const item = x.cases[value];
        if (!item?.reported || !item.covered || item.paid) return { reason: 'No eligible unpaid claim' };
        break;
      }
      case 'parole':
        if (c.paths?.sentence !== 1) return { reason: 'Review opens in your final sentence year' };
        break;
      case 'repair':
        if (value === 'vehicle' && !ambition(c).vehicle || value === 'home' && !x.damage) return { reason: 'Nothing to repair' };
        break;
      case 'arrears':
        if (!x.arrears) return { reason: 'No housing arrears' };
        cash += Math.min(x.arrears, value);
        break;
      case 'restoreHousing':
        if (c.life.home !== 'shelter') return { reason: 'Already housed' };
        break;
      case 'hire':
      case 'operate':
      case 'closeBusiness':
        if (!business(c)) return { reason: 'No operating business' };
        break;
      case 'retire':
        if (!conditions.canRetire(c)) return { reason: 'Retirement unavailable' };
        break;
      case 'promote':
        if (!promotion(c)) return { reason: 'Requires 70% performance and the next role’s experience and skill' };
        break;
      case 'hireEntry':
        if (!conditions.jobless(c) || c.age < 16) return { reason: 'No eligible vacancy' };
        break;
    }
  }
  return { points, cash };
}

function promotion(c) {
  const job = c.life.job;
  if (!job || job.performance < 70) return null;
  if (!job.id.startsWith('path-')) {
    const base = JOBS.find(item => item.id === job.id)?.salary;
    if (!base || job.salary >= base * 2) return null;
    return { salary: Math.min(base * 2, Math.round(job.salary * 1.05)) };
  }
  const id = job.id.slice(5);
  const role = CAREERS[id];
  const track = c.paths.active[id];
  if (!role || !track || track.rank >= 4 || job.years < track.rank * 2 || level(ambition(c), role.skill) < track.rank * 3) return null;
  return { track, name: role.titles[track.rank], salary: Math.round(role.min + (role.max - role.min) * track.rank / 3) };
}

export function applyOperations(c, operations, context = {}) {
  const x = expansion(c);
  for (const [op, value, extra] of operations) {
    switch (op) {
      case 'option': {
        const option = resolveOption(c, value);
        if (option) {
          c.activityPoints -= option.cost;
          c.money -= option.cash;
          option.run();
          c.seasonActions.push(option.cooldownKey || option.id);
        }
        break;
      }
      case 'skill': train(c, value, extra); break;
      case 'member': x.memberships[value] = extra ?? true; break;
      case 'record': {
        x.records[value] = (x.records[value] || 0) + (extra ?? 1);
        if (value === 'exam') c.life.education.grade = clampStat(c.life.education.grade + 3);
        if (value === 'childStudy' && context.npcId) {
          const child = c.life.people.find(person => person.id === context.npcId && person.role === 'Child');
          if (child) child.schoolSupport = (child.schoolSupport || 0) + 1;
        }
        break;
      }
      case 'project': startCommitment(c, 'pilot:' + value); break;
      case 'advanceProject': c.commitments.find(item => item.id === 'pilot:' + value).progress += extra ?? 1; break;
      case 'commitment': startCommitment(c, value); break;
      case 'friend': {
        const person = npc(c, 'Friend', c.age, value || 55);
        context.npcId = person.id;
        break;
      }
      case 'contact': {
        const person = c.life.people.find(n => n.id === context.npcId && n.status === 'alive') || relatedPerson(c, extra || 'family');
        if (person) {
          context.npcId = person.id;
          person.score = clampStat(person.score + value);
        }
        break;
      }
      case 'relationship': {
        const person = c.life.people.find(n => n.id === context.npcId && n.status === 'alive');
        if (person) person.role = value;
        break;
      }
      case 'housingCharge': x.arrears += value; break;
      case 'recover': c.stats.health = clampStat(c.stats.health + 3); c.strain = clampStat(c.strain - 8); break;
      case 'marry': {
        const person = c.life.people.find(n => n.id === context.npcId);
        if (person) { person.role = 'Spouse'; c.flags.married = true; }
        break;
      }
      case 'save': x.savings += value; c.money -= value; break;
      case 'policy': x.policy = { started: c.seasonTick, premium: 45 }; break;
      case 'report': x.cases[value].reported = true; x.records[value + 'Reported'] = 1; break;
      case 'claim': {
        const item = x.cases[value];
        item.paid = true;
        c.money += item.covered;
        break;
      }
      case 'repair':
        if (value === 'home') x.damage = Math.max(0, x.damage - 400);
        else {
          const vehicle = ambition(c).vehicle;
          vehicle.value += Math.min(80, Math.max(0, CARS[vehicle.id][1] - vehicle.value));
        }
        break;
      case 'arrears': {
        const payment = Math.min(x.arrears, value);
        x.arrears -= payment;
        c.money -= payment;
        break;
      }
      case 'restoreHousing': c.life.home = 'affordable'; x.housingStrikes = 0; break;
      case 'condition': c.life.conditions[value] ??= 1; break;
      case 'reportAny': {
        const item = Object.values(x.cases).find(entry => !entry.reported);
        if (item) item.reported = true;
        break;
      }
      case 'recordAid': {
        if (!x.records.aid && (x.arrears > 0 || c.life.home === 'shelter')) {
          const grant = Math.min(x.arrears || 125, 125);
          if (x.arrears) x.arrears -= grant;
          else c.money += grant;
        }
        x.records.aid = c.seasonTick + 1;
        break;
      }
      case 'parole': x.records.paroleReview = c.seasonTick + 1; break;
      case 'retire': c.life.retired = true; c.life.job = null; break;
      case 'performance':
        if (c.life.job) c.life.job.performance = clampStat(c.life.job.performance + value);
        break;
      case 'promote': {
        const offer = promotion(c);
        if (!offer) break;
        c.life.job.salary = offer.salary;
        c.life.job.performance = 60;
        if (offer.track) { offer.track.rank++; c.life.job.name = offer.name; }
        break;
      }
      case 'hireEntry':
        c.life.job = { id: 'retail', name: 'Retail Associate', salary: 28000, years: 0, performance: 55 };
        break;
      case 'operate': {
        const [, company] = business(c);
        company.condition = clampStat((company.condition ?? 70) + value);
        company.managedYear = c.year;
        break;
      }
      case 'hire': {
        const [, company] = business(c);
        company.employees = (company.employees || 0) + 1;
        company.condition = clampStat((company.condition ?? 70) + 8);
        break;
      }
      case 'closeBusiness': {
        const [id, company] = business(c);
        c.money += Math.round((company.capital || 0) * (company.condition ?? 70) / 200);
        delete c.paths.active[id];
        break;
      }
      case 'region': x.region = value; break;
      case 'donate': x.donations += value; break;
      case 'beneficiary': x.beneficiary = relatedPerson(c, 'child')?.id ?? c.children[0]?.npcId ?? null; break;
      case 'heat': c.paths.heat = clampStat(c.paths.heat + value); break;
      case 'competition': {
        const result = level(ambition(c), 'Athletics') * 8 + (c.paths?.endurance || 0) + Math.floor((context.roll ?? 0.5) * 30);
        x.records.medal = result >= 48 ? (x.records.medal || 0) + 1 : x.records.medal || 0;
        x.records.sportsResult = result;
        break;
      }
      case 'audition':
        x.records.selected = level(ambition(c), 'Music') * 12 + Math.floor((context.roll ?? 0.5) * 50) >= 38 ? 1 : 0;
        break;
      case 'perform': {
        const a = ambition(c);
        const attendance = Math.min(100, 12 + level(a, 'Music') * 4 + (x.records.rehearsal || 0) * 5);
        a.views += attendance;
        a.followers += Math.floor(attendance / 10);
        c.money += attendance * 3;
        x.records.performances = (x.records.performances || 0) + 1;
        break;
      }
    }
  }
}

export function progressExpansion(c, previousSentence) {
  const x = expansion(c);
  if (previousSentence && !c.paths?.sentence) {
    x.released = c.seasonTick;
    if (x.arcs.a15?.status === 'active') {
      c.scheduledEvents = c.scheduledEvents.filter(item => !item.id.startsWith('a15_'));
      c.scheduledEvents.push({ id: 'a15_4', due: c.seasonTick + 1, expires: c.seasonTick + 12 });
    }
  }
}

export function openIncident(c, kind) {
  const x = expansion(c);
  if (x.cases[kind]) return;
  let loss = 0;
  if (kind === 'theft') {
    const a = ambition(c);
    if (!a.vehicle) return;
    loss = a.vehicle.value;
    a.vehicle = null;
    c.life.car = false;
  }
  if (kind === 'disaster') {
    loss = 400;
    x.damage += loss;
  }
  if (kind === 'assault') c.life.conditions.bone ??= 1;
  x.cases[kind] = { loss, covered: x.policy?.started < c.seasonTick ? Math.floor(loss * 0.65) : 0,
    reported: false, paid: false, season: c.seasonTick };
}

export function applyHouseholdFinances(c, statement, log) {
  const x = expansion(c);
  const premium = x.policy && x.policy.started < c.seasonTick ? x.policy.premium : 0;
  const payroll = Object.entries(c.paths?.active || {}).reduce((sum, [id, company]) =>
    sum + (+id >= 81 && +id <= 120 ? (company.employees || 0) * 175 : 0), 0);
  const regionalCost = x.region === 'Overseas' ? 90 : 0;
  const housingShortfall = c.life.home !== 'shelter' && c.life.home !== 'family'
    ? Math.min(statement.housing, Math.max(0, premium + payroll + regionalCost - c.money)) : 0;
  if (housingShortfall) {
    x.arrears += housingShortfall;
    x.housingStrikes++;
    c.money += housingShortfall;
    statement.deferredHousing = housingShortfall;
  } else if (!x.arrears) x.housingStrikes = 0;
  if (premium) statement.insurancePremium = premium;
  if (payroll) statement.payroll = payroll;
  if (regionalCost) statement.regionalCosts = regionalCost;
  c.money -= premium + payroll + regionalCost;
  statement.net += housingShortfall - premium - payroll - regionalCost;
  if (x.housingStrikes >= 3 && x.arrears >= 900 && c.life.home !== 'shelter') {
    if (c.flags.homeowner) {
      const price = HOMES.find(home => home[0] === c.life.home)?.[2] || 0;
      const proceeds = Math.max(0, price - c.life.mortgage - x.damage);
      const settled = Math.min(proceeds, x.arrears);
      x.arrears -= settled;
      c.money += proceeds - settled;
      c.life.mortgage = 0;
      c.flags.homeowner = false;
      x.damage = 0;
    }
    c.life.home = 'shelter';
    log('Moved into temporary housing. The housing balance is still due.');
  }
}
