import { startCommitment, canStartCommitment } from './commitments.js';
import { npcAge } from '../core/calendar.js';
import {level} from './ambition.js';
import {CAREERS} from '../data/specialties.js';
import {paths,pathOptions,pathIncome,annualPaths} from './paths.js';
import { ambition, ambitionOptions, extraFinance, annualAmbition, BUSINESSES } from './ambition.js';
import { clampStat } from '../core/state.js';
import { JOBS, COURSES, HOMES, CONDITIONS } from '../data/life.js';
const names=['Alex','Morgan','Jamie','Taylor','Jordan','Casey','Robin','Sam','Avery','Riley'];
const name=()=>names[Math.floor(Math.random()*names.length)];
export function npc(c,role,age,score=60,firstName=name()) { const n={id:String(++c.life.serial),name:firstName,role,birthYear:c.year-age,birthSeason:c.season,score,status:'alive'}; c.life.people.push(n); return n; }
export function initLife(c, migrating = false) {
 if(c.life) { ambition(c); return c.life; }
 const l=c.life={serial:0,people:[],education:{grade:clampStat(c.stats.smarts+15),credentials:c.age>=18?['highschool']:[],course:null,years:0},job:null,retired:false,loan:0,home:c.flags.homeowner?'starter':c.age>=18?'rent':'family',mortgage:0,car:false,investment:0,conditions:{},lastFinance:null,babyYear:null};
 if(c.flags.degree) l.education.credentials.push('computing','business','health');
 if(c.flags.trade_cert) l.education.credentials.push('trade');
 npc(c,'Parent',c.age+25,75,migrating ? 'Alex' : name()); npc(c,'Parent',c.age+28,75,migrating ? 'Morgan' : name()); if(!migrating && Math.random()<.6) npc(c,'Sibling',Math.max(0,c.age-2));
 syncChildren(c); ambition(c); return l;
}
export function syncChildren(c){ for(const child of c.children||[]) { if(!child.npcId){ const n=npc(c,'Child',c.year-child.birthYear,85,child.firstName); n.birthSeason=child.birthSeason; child.npcId=n.id; } } }
// Fixed 30-year mortgage at 6% annual interest, settled in yearly installments.
export function mortgagePayment(balance, price, installments = 1) {
 const principal=Math.max(0,balance||0), rate=Math.pow(1.06, 1 / installments) - 1;
 const scheduled=Math.round(price*.8*rate/(1-Math.pow(1+rate,-30 * installments)));
 const interest=Math.round(principal*rate);
 const payment=Math.min(principal+interest,Math.max(scheduled,interest));
 return {payment,interest,principal:payment-interest};
}
export function housingCosts(l){const h=HOMES.find(h=>h[0]===l.home);const price=h?.[2]||0;const upkeep=h?.[3]||0;const mortgage=mortgagePayment(l.mortgage,price);const propertyTax=Math.round(price*.012);const insurance=Math.round(price*.005);return {upkeep,propertyTax,insurance,mortgage,total:upkeep+propertyTax+insurance+mortgage.payment};}
export function finance(c,p={}) { const l=initLife(c); if(c.age<18){const x=extraFinance(c),other=pathIncome(c)+x.rentals+x.business+x.royalties+x.creator+Math.round(l.investment*.04),taxes=Math.round(Math.max(0,other-12000)*.18),housing=housingCosts(l).total,living=x.transport,debt=Math.min(l.loan,Math.ceil(l.loan*.08));const salary=l.job&&!paths(c).sentence?l.job.salary:0;return {salary,pension:0,other,taxes,housing,living,debt,net:salary+other-taxes-housing-living-debt};} const salary=l.job&&!paths(c).sentence?Math.round(l.job.salary*(p.incomeMult||1)):0; const pension=l.retired?18000:0; const x=extraFinance(c); const other=pathIncome(c)+x.rentals+x.business+x.royalties+x.creator+(p.incomeBonus||0)+Math.floor((c.progress.hustle||0)/3)*350+Math.round(l.investment*.04)+['gentry_network','family_deli','shop_dividend','indie_royalties'].reduce((s,k)=>s+(c.flags[k]?700:0),0); const assistance=!l.job&&!l.retired&&!paths(c).sentence&&c.money<5000?Math.max(0,Math.min(8400,8400-other)):0; const taxes=Math.round(Math.max(0,salary+pension+other-12000)*.18); const housing=housingCosts(l).total; const living=(paths(c).sentence?1200:x.lifestyle)+x.transport+(c.children||[]).filter(x=>npcAge(c,x)<18).length*3000; const debt=Math.min(l.loan,Math.ceil(l.loan*.08)); return {salary,pension,other,assistance,taxes,housing,living,debt,net:salary+pension+other+assistance-taxes-housing-living-debt}; }
export function annualLife(c,summary,stat) { const l=initLife(c), e=l.education; if(c.age>=5&&c.age<18)e.grade=clampStat(e.grade+(c.stats.smarts-50)/20-2); if(c.age===17 && !e.credentials.includes('highschool')){if(l.home==='family')l.home='affordable';e.credentials.push('highschool');summary.push('Graduated high school.');} if(l.job){const j=l.job;j.years++;j.performance=clampStat(j.performance-5+(c.stats.health-60)/10);if(j.performance<25||c.stats.health<15){summary.push(`Lost job as ${j.name}.`);l.job=null;}else if(j.performance>=80){const id=Number(j.id?.replace('path-','')),spec=CAREERS[id],r=paths(c).active[id];if(spec&&r&&r.rank<4&&j.years>=r.rank*2&&r.xp>=r.rank*60&&level(ambition(c),spec.skill)>=r.rank*3){r.rank++;j.name=spec.titles[r.rank-1];j.salary=Math.round(spec.min+(spec.max-spec.min)*(r.rank-1)/3);j.performance=60;summary.push('Promoted to '+j.name);}else if(!spec){const base=JOBS.find(x=>x.id===j.id)?.salary||j.salary;j.salary=Math.min(base*2,Math.round(j.salary*1.05));j.performance=60;}}} annualAmbition(c,summary); annualPaths(c,summary); for(const n of l.people){if(n.status==='alive'){n.score=clampStat(n.score-2);if(npcAge(c,n)>=85&&Math.random()<.15){n.status='deceased';n.deathYear=c.year;n.deathSeason=c.season;n.deathAge=npcAge(c,n);summary.push(n.name+' died.');}}} if(c.strain>=75)l.conditions.stress=1;if(c.stats.health<45&&c.age>=35)l.conditions.pressure=1;if(Math.random()<.06)l.conditions.flu=1;if(Math.random()<.015)l.conditions.bone=1;for(const [k,v] of Object.entries(l.conditions)){stat(c,'health',-CONDITIONS[k][1]);if(k==='flu'||k==='bone'){if(v>=2)delete l.conditions[k];else l.conditions[k]++;}} }
export function lifeOptions(c){const l=initLife(c), out=[]; const add = (id, label, baseCost, eligible, run, cash = 0) => {
  const free = /^(?:clinic:|time:|talk:|gift:|argue:|job:|date:|marry:|divorce:|home:|vehicle:|sellvehicle$|property:|sellproperty:|invest$|withdraw$|lifestyle:|recovery:(?:budget|bankruptcy|repay)$|crime:leave$|retire$|course:)/.test(id)
    || /^path-start:/.test(id) && !!CAREERS[id.split(':')[1]];
  const major = /^(?:business:|baby:|project:)/.test(id) || /^path-start:(?:8[1-9]|9[0-9]|1[01][0-9]|120)$/.test(id);
  const cost = free ? 0 : major ? 2 : Math.min(baseCost, 1);
  const limited = /^(?:time:|talk:|gift:|argue:|date:|marry:|job:|path-start:)/.test(id);
  const cooldownKey = /^(?:time:|talk:|gift:|argue:)/.test(id) ? 'social:' + id.split(':')[1] : id;
  const reason = !eligible ? 'Requirements unmet' : c.activityPoints < cost ? 'Insufficient activity points'
    : cash > 0 && c.money < cash ? 'Insufficient cash'
    : limited && c.seasonActions.includes(cooldownKey) ? 'Already done this season' : '';
  out.push({ id, label, cost, ok: !reason, reason, run, cash, cooldownKey });
 }; const adult=c.age>=18;
 add('recovery:work','Temporary work — $1,500',2,adult&&!l.job&&!l.retired,()=>{c.money+=1500;});
 add('recovery:budget','Switch to survival budget',1,adult&&ambition(c).lifestyle>0,()=>{ambition(c).lifestyle=0;});
 add('recovery:bankruptcy','File bankruptcy (liquidate assets)',2,adult&&c.money<0,()=>financialRecovery(c,[],true));
 add('recovery:repay','Repay $1,000 student debt',1,adult&&l.loan>=1000,()=>{l.loan-=1000;},1000);
 for(const j of [])add('job:'+j.id,`Apply: ${j.name} ($${j.salary}/yr)`,1,adult&&!l.retired&&l.job?.id!==j.id&&c.stats.smarts>=j.smarts&&(!j.credential||e.credentials.includes(j.credential)),()=>{l.job={...j,performance:55,years:0};});
 for(const [id,label,years,tuition] of COURSES)add('course:'+id,`${label} (${years} yrs, $${tuition}/yr loans)`,1,canStartCommitment(c,'degree:'+id),()=>startCommitment(c,'degree:'+id));
 add('retire','Retire',1,c.age>=65&&!l.retired,()=>{l.retired=true;l.job=null;});
 add('friend','Meet a friend',1,c.age>=5,()=>npc(c,'Friend',c.age,50));
 for(const n of l.people.filter(n=>n.status==='alive')){const a=(id,label,cost,ok,run,cash=0)=>add(`${id}:${n.id}`,`${label} — ${n.name}`,cost,ok,run,cash); const boost=x=>n.score=clampStat(n.score+x);a('time','Spend Time',1,true,()=>boost(8));a('talk','Deep Talk',2,true,()=>boost(15));a('gift','Give Gift',1,true,()=>boost(12),100);a('argue','Argue',1,true,()=>boost(-15));a('date','Ask Out',1,adult&&n.role==='Friend'&&npcAge(c,n)>=18&&n.score>=60&&!l.people.some(x=>['Partner','Spouse'].includes(x.role)&&x.status==='alive'),()=>{n.role='Partner';});a('marry','Propose / Marry',2,n.role==='Partner'&&n.score>=80,()=>{n.role='Spouse';c.flags.married=true;},500);a('divorce','Divorce',1,n.role==='Spouse',()=>{n.role='Ex-spouse';c.flags.married=false;boost(-30);});a('baby','Try for a Baby',2,adult&&c.age<=50&&['Partner','Spouse'].includes(n.role)&&n.score>=65&&l.babyYear!==c.year,()=>{l.babyYear=c.year;if(Math.random()<.65){c.children.push({firstName:name(),lastName:c.lastName,birthYear:c.year,birthSeason:c.season});syncChildren(c);}});}
 for(const [id,label,price] of HOMES.filter(h=>!['family','shelter'].includes(h[0])))add('home:'+id,`${label}${price?' — $'+price.toLocaleString():''}`,1,adult&&l.home!==id,()=>{const old=HOMES.find(h=>h[0]===l.home);c.money+=(old?.[2]||0)-l.mortgage;l.home=id;l.mortgage=price*.8;c.flags.homeowner=!!price;},price*.2);
 add('invest','Invest $1,000',1,adult,()=>{l.investment+=1000;},1000);add('withdraw','Withdraw investments',1,l.investment>0,()=>{c.money+=l.investment;l.investment=0;});
 for(const [k,[label,,cash]] of Object.entries(CONDITIONS))add('clinic:'+k,`${k==='stress'?'Therapy':'Doctor'}: ${label}`,1,!!l.conditions[k],()=>{delete l.conditions[k];if(k==='stress')c.strain=Math.max(0,c.strain-20);},cash);
 ambitionOptions(c,add); pathOptions(c,add); return paths(c).sentence?out.filter(o=>o.id.startsWith('prison:')):out; }

// Emergency settlement: sell assets before discharging unsecured cash debt.
export function financialRecovery(c,summary=[],voluntary=false){
 const l=initLife(c),a=ambition(c),p=paths(c);
 if(!voluntary&&c.money>=-5000)return false;
 const sell=(value)=>{c.money+=Math.round(value);};
 sell(l.investment);l.investment=0;
 if(c.money<0&&a.vehicle){sell(a.vehicle.value);a.vehicle=null;l.car=false;}
 while(c.money<0&&a.properties.length)sell(a.properties.pop().value);
 while(c.money<0&&a.businesses.length){const b=a.businesses.pop();sell((BUSINESSES[b.id]?.[1]||0)*b.rank*.5);}
 for(const [id,r] of Object.entries(p.active)){if(c.money>=0)break;if(+id>=81&&+id<=120){sell((r.capital||0)*.5*(r.condition??70)/100);delete p.active[id];}}
 if(c.money<0&&l.home!=='family'){sell((HOMES.find(h=>h[0]===l.home)?.[2]||0)-l.mortgage);l.mortgage=0;l.home='affordable';c.flags.homeowner=false;}
 a.lifestyle=0;
 if(c.money<0){l.bankruptcies=(l.bankruptcies||0)+1;l.lastBankruptcyYear=c.year;c.money=0;c.stats.happiness=clampStat(c.stats.happiness-12);summary.push('Bankruptcy: remaining unsecured cash debt discharged after asset liquidation.');}
 else summary.push('Emergency asset liquidation covered outstanding cash debt.');
 return true;
}

export function seasonalFinance(c, passives, commitmentCosts = 0) {
  const l = initLife(c);
  const annual = finance(c, passives);
  const housing = housingCosts(l);
  const price = HOMES.find(home => home[0] === l.home)?.[2] || 0;
  const mortgage = mortgagePayment(l.mortgage, price, 4);
  const quarter = value => Math.round(value * (c.season + 1) / 4) - Math.round(value * c.season / 4);
  const statement = Object.fromEntries(Object.entries(annual).filter(([key]) => key !== 'net')
    .map(([key, value]) => [key, quarter(value)]));
  statement.housing = quarter(housing.total - housing.mortgage.payment) + mortgage.payment;
  statement.commitments = commitmentCosts;
  statement.net = statement.salary + statement.pension + statement.other + (statement.assistance || 0)
    - statement.taxes - statement.housing - statement.living - statement.debt - commitmentCosts;
  l.loan -= statement.debt;
  l.mortgage -= mortgage.principal;
  c.money += statement.net + commitmentCosts;
  l.lastFinance = statement;
  l.lastFinancePeriod = { year: c.year, season: c.season };
  return statement;
}
