// id | label | AP | minimum age | conditions | cash cost | operations
const groups = {
  Childhood: `
toys|Play with toys|0|0||0|record:play
caregiver|Ask caregiver for help|0|0|family|0|contact:3:family
read_together|Read together|1|3|family|0|skill:Research:90;contact:4:family
drawing|Practice drawing|1|4||0|skill:Art:140;record:drawing
playground|Join playground games|1|5|school|0|skill:Athletics:100;record:play
birthday_party|Attend a birthday party|1|5|school|0|friend:55`,
  Education: `
courses|Browse courses|0|5||0|view:school
request_tutoring|Request tutoring|0|5|school|0|project:tutoring
study|Study|1|5||0|core:study
school_club|Join a school club|1|5|school|0|member:school;skill:Leadership:100
exam_prep|Prepare for an exam|1|5|school|0|record:exam;skill:Research:100
contest|Enter an academic contest|2|8|school,school_ready|0|record:academicContest;skill:Research:180`,
  Career: `
jobs|Browse jobs|0|16||0|view:career
apply|Apply for a suitable job|0|18||0|view:career
feedback|Request feedback|0|16|employed|0|record:feedback;performance:3
professional_skill|Practice a professional skill|1|16||0|skill:Research:130;performance:2
overtime|Work overtime|1|18|employed|0|core:work_overtime
certification|Pursue certification|1|18||0|commitment:degree:certificate`,
  Relationships: `
call|Call a friend|0|5|friend|0|contact:4:Friend
apology|Apologize to a friend|0|5|friend|0|contact:8:Friend
appreciate|Express appreciation|0|5|family|0|contact:4:family
date|Arrange a date|1|18||0|option:~date:
gathering|Attend a social gathering|1|13||20|friend:53;record:gatherings
relative_visit|Visit a distant relative|2|13|family|80|contact:14:family`,
  Family: `
household_plans|Discuss household plans|0|13|family|0|contact:3:family;record:householdPlan
check_child|Check on your child|0|18|child|0|contact:3:child
homework|Help with homework|1|18|child|0|contact:6:child;record:childStudy
family_outing|Take a family outing|1|13|family|35|contact:8:family;record:outings
care_relative|Care for a relative|1|13|family|35|contact:9:family;record:care
family_vacation|Take a family vacation|2|18|family|400|contact:16:family;record:familyTravel`,
  Health: `
medical|Seek medical care|0|0||0|view:clinic
treatment|Review treatment|0|0||0|view:clinic
exercise|Exercise|1|5||0|core:exercise
rest|Rest intentionally|1|0||0|core:rest
counseling|Attend counseling|1|13||45|record:counseling;recover
fitness|Begin a fitness program|1|5||0|project:fitness`,
  Finance: `
budget|Review budget|0|13||0|view:assets
save|Transfer $100 to savings|0|13||0|save:100
repay|Pay student debt|0|18||0|option:recovery:repay
insurance|Compare insurance plans|0|18||0|view:pilot_insurance
invest_research|Research investment|1|13||0|skill:Finance:140;record:investmentResearch
financial_advice|Seek financial advice|1|18||45|skill:Finance:140;record:advice`,
  Assets: `
housing|Browse housing|0|18||0|view:realty
sell|List owned vehicle for sale|0|18|vehicle|0|view:auto
vehicles|Compare vehicles|0|18||0|view:auto
maintenance|Maintain home|1|18|home|35|skill:Carpentry:100;record:maintenance
repair_vehicle|Repair vehicle|1|18|repairableVehicle|125|repair:vehicle;record:vehicleService
renovation|Undertake a renovation|2|18|owner|500|project:renovation`,
  Creative: `
read|Read for pleasure|1|5||0|skill:Writing:110
instrument|Practice an instrument|1|5||0|skill:Music:150
fiction|Write fiction|1|8||0|skill:Writing:150;record:manuscript
paint|Paint|1|5||0|skill:Art:150
showcase|Enter a local showcase|1|8|record:drawing|15|record:showcase;skill:Art:150
creative_project|Start a major creative project|2|13||150|project:creative`,
  'Crime and recovery': `
report_crime|Report an incident|0|13||0|reportAny
legal_advice|Seek legal advice|0|18||0|view:pilot_justice
assistance|Request assistance|0|18|hardship|0|recordAid
illicit|Pursue an illicit opportunity|1|18||0|option:crime:petty
rehab|Participate in rehabilitation|1|18|crime|0|project:reintegration;heat:-5
employment_rebuild|Rebuild employment prospects|1|16||0|skill:Research:150;record:jobSearch`,
  Business: `
accounts|Review business accounts|0|18|business|0|view:business
applicant|Interview an applicant|0|18|business|0|record:interview
market|Research the market|1|18||0|skill:Business:140;record:demand
product|Develop a product|1|18|business|80|operate:10;record:products
employees|Train employees|1|18|staffed|100|operate:10;skill:Leadership:140
expand_business|Expand premises|2|18|business|500|operate:20;record:expansions`,
  'Criminal lifestyle': `
standing|Review criminal standing|0|18||0|view:crime
decline_illicit|Decline illicit invitation|0|18|crime|0|record:declinedInvitation
leave_crime|Leave criminal association|0|18|organization|0|option:crime:leave
assignment|Accept abstract illicit assignment|1|18|organization|0|option:crime:org:0
dispute|Negotiate a faction dispute|1|18|organization|0|option:crime:org:3
leadership|Pursue faction leadership|2|18|organization|0|option:crime:promote`,
  'Justice and prison': `
case_status|Review case status|0|18||0|view:pilot_justice
counsel|Consult counsel|0|18|prison|0|record:counsel
parole|Request parole review|0|18|prison|0|parole
prison_education|Attend prison education|1|18|prison|0|option:prison:1
prison_work|Perform prison work|1|18|prison|0|option:prison:2
reintegration|Attend reintegration program|1|18||0|project:reintegration`,
  Sports: `
clubs|Browse local clubs|0|5||0|view:pilot_sports
personal_records|Review personal records|0|5||0|view:pilot_sports
sport|Practice a sport|1|5||0|option:gym:cardio;skill:Athletics:70
coach|Attend coaching|1|8||50|skill:Athletics:170;record:coaching
compete|Enter a local competition|1|8|member:sports|20|competition
training_camp|Attend training camp|2|10|member:sports|200|project:sports`,
  Entertainment: `
audience|Review audience feedback|0|13||0|view:pilot_entertainment
auditions|Browse auditions|0|13||0|view:pilot_entertainment
audition|Audition|1|13||0|audition
rehearse|Rehearse a performance|1|13||0|skill:Music:120;record:rehearsal
perform|Perform at a venue|1|13|record:selected|0|perform
production|Produce an album or film|2|13||250|project:production`,
  Travel: `
destinations|Browse destinations|0|13||0|view:pilot_travel
transport|Compare transport|0|13||0|view:pilot_travel
landmark|Visit a local landmark|1|5||15|record:landmarks;skill:Photography:120
weekend|Take a weekend trip|1|18||120|record:weekends
language|Study a language|1|8||0|record:language;skill:Research:120
abroad|Travel abroad|2|18||650|record:trips;member:traveller`,
  Community: `
volunteer_browse|Browse volunteer opportunities|0|13||0|view:pilot_community
donate|Donate $25|0|13||25|donate:25
community_contact|Contact a community group|0|13||0|member:community
volunteer|Volunteer|1|13||0|member:community;record:community;skill:Leadership:100
fundraiser|Organize a fundraiser|1|13|member:community|20|donate:20;record:fundraisers
community_lead|Lead a community project|2|13|member:community|80|project:community`,
  Retirement: `
pension|Review pension|0|65||0|view:pilot_retirement
beneficiaries|Update beneficiaries|0|65|hasHeir|0|beneficiary
colleague|Contact a former colleague|0|65||0|record:colleague
mentor|Mentor a younger person|1|65||0|skill:Leadership:150;record:mentoring
senior_club|Join a senior club|1|65||15|member:senior;friend:55
retirement_project|Pursue a retirement project|2|65||150|project:retirement`,
  'Housing and hardship': `
housing_aid|Request housing assistance|0|18|hardship|0|recordAid
shelter|Browse temporary housing|0|18|hardship|0|view:pilot_housing
creditor|Contact housing creditor|0|18|arrears|0|record:creditor
workshop|Attend an employment workshop|1|16||0|skill:Research:150;record:jobSearch
housing_search|Search for stable housing|1|18|displaced|125|restoreHousing
relocate|Relocate household|2|18|displaced|300|restoreHousing;region:Nearby`,
  Legacy: `
tree|Review family tree|0|0||0|view:tree
memory|Record a family memory|0|5|family|0|record:memories
estate|Review estate plan|0|18||0|view:pilot_estate
teach|Teach a family skill|1|18|family|0|contact:8:family;record:teaching
reunion|Organize a reunion|1|18|family|120|contact:10:family;record:reunions
foundation|Establish a family foundation|2|18||1500|member:foundation;donate:1500`,
};

const scalar = value => /^-?\d+$/.test(value) ? Number(value) : value;
const singleValue = new Set(['option', 'commitment', 'core', 'view']);
export function parseOperations(text = '') {
  return text ? text.split(';').map(operation => {
    const [kind, ...args] = operation.split(':');
    return singleValue.has(kind) ? [kind, args.join(':')] : [kind, ...args.map(scalar)];
  }) : [];
}

export const expandedActivities = Object.entries(groups).flatMap(([category, table]) => table.trim().split('\n').map(line => {
  const [id, name, cost, minAge, requirements, cash, operations] = line.split('|');
  return { id, category, name, cost: Number(cost), minAge: Number(minAge), requires: requirements ? requirements.split(',') : [],
    cash: Number(cash), operations: parseOperations(operations) };
}));
