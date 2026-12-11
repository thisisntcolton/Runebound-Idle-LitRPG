import { parseOperations } from './expanded-activities.js';

// Choice fields: label | AP | cash | effects | delay to next beat | requirements.
const arc = (id, minAge, context, beats, maxAge) => ({ id, minAge, context, beats, maxAge });
const beat = (title, prompt, choices, requires = [], options = {}) => ({ title, prompt, choices, requires, ...options });
export const pilotArcs = [
  arc('a01', 5, null, [
    beat('A talent discovered', 'Your teacher saves a drawing you almost threw away and asks if you would like to make another.', [
      'Put together an art portfolio|0|0|project:art;skill:Art:100|2', 'Try another interest|0|0|record:artDeclined']),
    beat('The school exhibition', 'There is room for one more piece on the wall. Will it be yours?', [
      'Submit a piece|1|0|advanceProject:art:1;record:showcase|1', 'Observe the exhibition|0|0|record:artObserver|1']),
    beat('Feedback on your work', 'An artist explains what makes a drawing easier to read from across a room.', [
      'Practice with the feedback|1|0|skill:Art:160;record:drawing|1', 'Move on to another hobby|0|0|record:artClosed']),
    beat('A place at the arts program', 'The portfolio now qualifies for a local youth arts program.', [
      'Join the youth arts program|0|0|member:artsProgram;skill:Art:180', 'Keep making art independently|0|0|member:independentArt'], ['complete:art'], { minAge: 13, window: 32 }),
  ], 12),
  arc('a02', 5, null, [
    beat('A setback at school', 'A test came back below your usual grade.', ['Ask for tutoring|0|0|record:tutorHelp|1','Keep working independently|0|0|record:selfStudy|1'], ['school']),
    beat('A study plan', 'You can work with a tutor or practice with material you choose.', ['Start a tutoring commitment|1|0|project:tutoring;record:exam|2','Study independently|1|0|skill:Research:150;record:exam|2'], ['school']),
    beat('The retest is near', 'There is still time to prepare before the retest.', ['Prepare for the retest|1|0|record:exam;skill:Research:100|1','Sit the retest as planned|0|0|record:examSat|1'], ['school']),
    beat('Retest results', 'The school has updated your results. Preparation counts toward eligibility for its academic contest.', ['Enter the academic contest|2|0|record:academicContest;skill:Research:180||school_ready','Continue school without entering|0|0|record:studyContinued'], ['school']),
  ], 17),
  arc('a03', 5, null, [
    beat('A first invitation', 'A classmate asks if you want to join their game.', ['Join in|0|0|friend:58|2','Politely decline|0|0|record:friendDeclined']),
    beat('A friend asks for help', 'The friend you made is nervous about coming back to school.', ['Listen to them|0|0|contact:12:Friend|2','Give them space|0|0|contact:-3:Friend|2']),
    beat('A misunderstanding', 'Your friend thought you canceled plans on purpose.', ['Apologize and talk it through|0|0|contact:12:Friend|4','Step away from the friendship|0|0|contact:-18:Friend']),
    beat('Your friend changes schools', 'You can keep in touch even if your timetables no longer match.', ['Make a plan to stay in touch|0|0|contact:8:Friend;member:penPals','Let the friendship fade|0|0|contact:-12:Friend']),
  ], 17),
  arc('a04', 16, null, [
    beat('An entry-level vacancy', 'A local shop is taking applications for a paid role.', ['Apply for the role|0|0|record:jobApplication|1','Keep looking|0|0|record:jobSearch'], ['jobless']),
    beat('An interview invitation', 'The manager offers a short interview and asks what you can contribute.', ['Prepare for the interview|1|0|skill:Research:100;record:interviewReady|1','Attend without preparation|0|0|record:interviewAttended|1'], ['jobless']),
    beat('An employer responds', 'The manager reviews your preparation and prior job experience.', ['Accept the retail job|0|0|hireEntry|2|record:interviewReady','Ask for feedback and keep searching|0|0|record:feedback;record:jobSearch'], ['jobless']),
    beat('Your first performance review', 'Your supervisor wants to agree on goals for the next review period.', ['Set development goals|0|0|project:professional;performance:5','Continue in the current role|0|0|performance:2'], ['employed']),
  ]),
  arc('a05', 18, null, [
    beat('A skill gap at work', 'Your supervisor names an area where more practice would open doors.', ['Start professional training|0|0|project:professional|2','Stay in your current role|0|0|record:trainingDeferred'], ['employed']),
    beat('Training versus personal time', 'Other plans compete with time set aside for training.', ['Invest time in training|1|0|advanceProject:professional:2;performance:10|1','Let the program progress at its own pace|0|0||1'], ['employed']),
    beat('An internal vacancy', 'The training is complete and a role has opened on the team.', ['Put yourself forward|0|0|performance:10;record:promotionApplication|1','Stay in the role you have|0|0|record:stayedInRole'], ['employed','complete:professional']),
    beat('A promotion decision', 'Your current performance determines whether the application can advance.', ['Accept the offered advancement|0|0|promote','Continue building experience|0|0|performance:5'], ['employed']),
  ]),
  arc('a06', 18, null, [
    beat('A mutual introduction', 'A mutual acquaintance thinks you might get along with someone they know.', ['Meet them|1|0|friend:62|1','Decline the introduction|0|0|record:introDeclined'], ['single']),
    beat('Another invitation', 'The person you met suggests spending a little more time together.', ['Go on a date|1|25|contact:12:Friend;relationship:Partner|2','Decline politely|0|0|contact:-3:Friend'], ['single']),
    beat('Different future plans', 'You and your partner have different ideas about how the next few years could look.', ['Seek a compromise|0|0|contact:14:Partner|4','Return to friendship|0|0|relationship:Friend'], ['partner']),
    beat('A shared commitment', 'There is room to discuss marriage or keep the relationship as it is.', ['Get married|0|500|marry','Stay partners|0|0|contact:6:Partner'], ['partner']),
  ]),
  arc('a07', 18, 'child', [
    beat('Homework trouble', 'A child in your care keeps putting off an assignment they find difficult.', ['Help with the assignment|1|0|contact:7:child;record:childStudy|1','Arrange extra support|0|45|record:childStudy|1'], ['child']),
    beat('Uneven progress', 'Some subjects are going better than others.', ['Keep helping|1|0|contact:6:child;record:childStudy|2','Ask what support would work better|0|0|contact:4:child|2'], ['child']),
    beat('A family schedule conflict', 'An obligation lands at the same time as your child’s study session.', ['Make time for the session|1|0|contact:8:child;record:childStudy|2','Keep your other commitment|0|0|contact:-3:child|2'], ['child']),
    beat('School progress review', 'You and your child review the support that actually happened.', ['Celebrate the improvement|0|0|contact:8:child;record:childMilestone||record:childStudy','Arrange additional help|0|45|record:childStudy'], ['child']),
  ]),
  arc('a08', 18, null, [
    beat('An unexpected household expense', 'A necessary service has to be paid for. You can draw down savings or tighten your budget first.', ['Pay the $180 bill|0|180|record:billPaid|1','Arrange payment through the household budget|0|0|housingCharge:180|1'], ['home']),
    beat('A tighter household budget', 'The latest statement shows where the household can cut costs.', ['Adopt a survival budget|0|0|option:lifestyle:0|2','Ask for hardship assistance|0|0|recordAid|2']),
    beat('A chance to recover', 'You can earn extra income or pay down part of the overdue balance.', ['Take temporary work|0|0|option:recovery:work|2','Pay up to $150 in arrears|0|0|arrears:150|2','Review the budget and continue|0|0|record:budgetReview|2']),
    beat('Household finances review', 'Compare cash and the actual outstanding balance before deciding what to do next.', ['Request hardship support|0|0|recordAid||hardship','Return to your usual routine|0|0|record:financeReviewed']),
  ]),
  arc('a09', 18, null, [
    beat('A vehicle goes missing', 'Your owned vehicle is gone. Its value is recorded as part of the incident.', ['Report the theft|0|0|report:theft|1','Record the loss without a report|0|0|record:theftClosed'], ['vehicle'], { incident: 'theft', weight: 0.12 }),
    beat('An investigation update', 'The case is open and authorities ask whether you want to provide a statement.', ['Provide a statement|0|0|record:theftStatement|1','Close your involvement|0|0|record:theftClosed'], ['case:theft']),
    beat('The insurance decision', 'Any applicable coverage was recorded when the loss happened.', ['Submit the insured loss|0|0|claim:theft|2','Absorb the remaining loss|0|0|record:theftUncovered|2'], ['case:theft']),
    beat('The theft case closes', 'The case history keeps the loss and any amount compensated.', ['Review replacement transport|0|0|record:replacementPlanned','Keep using other transport|0|0|member:carFree'], ['case:theft']),
  ]),
  arc('a10', 18, null, [
    beat('An illicit opportunity', 'Someone offers work that could put you on the wrong side of the law.', ['Accept the abstract assignment|0|0|option:crime:petty|1','Decline the opportunity|0|0|record:illicitDeclined']),
    beat('The consequences of the assignment', 'The assignment has increased your exposure. The justice system will evaluate it in its usual cycle.', ['Consult counsel|0|35|record:counsel|1','Prepare to leave criminal life|0|0|record:exitPlan|1']),
    beat('Your legal position', 'Your exposure and any existing case remain in the justice record.', ['Continue with legal support|0|30|record:counsel|1','Pursue reintegration|1|0|project:reintegration|1']),
    beat('Choosing what comes next', 'Use the options available for your current legal status.', ['Leave criminal life|0|0|option:crime:leave','Prepare for legitimate work|1|0|skill:Research:150;record:jobSearch','Continue ordinary life|0|0|record:justiceReviewed']),
  ]),
  arc('a11', 8, null, [
    beat('Symptoms interrupt your plans', 'An existing health condition is making ordinary plans harder.', ['Ask for medical assessment|0|0|record:assessment|1','Review the symptoms next season|0|0|record:careDeferred|1'], ['condition']),
    beat('A treatment decision', 'A consultation can address the condition if treatment is still needed.', ['Take available treatment|0|0|option:~clinic:|2','Continue monitoring|0|0|record:monitoring|2']),
    beat('Making room for recovery', 'Your usual schedule can make it harder to rest.', ['Rest this season|1|0|recover|2','Continue with a lighter plan|0|0|record:lighterPlans|2']),
    beat('A health follow-up', 'Check whether the condition still needs treatment.', ['Take further treatment if needed|0|0|option:~clinic:','Return to your routine|0|0|record:recoveryReviewed']),
  ]),
  arc('a12', 8, 'loss', [
    beat('News from the family', 'A person close to you has died. The death is already part of your family history.', ['Contact your family|0|0|record:condolences|1','Reflect privately|0|0|record:reflection|1'], ['loss']),
    beat('Family arrangements', 'The family has arranged time to remember the person who died.', ['Attend the gathering|1|0|record:memorialAttendance|2','Send support remotely|0|0|record:remoteSupport|2']),
    beat('Sorting family records', 'The family can gather stories and documents. Any estate goes through the usual inheritance rules.', ['Help organize the records|0|0|record:memories|4','Give the family time|0|0||4']),
    beat('A way to remember', 'You can preserve a memory or simply return to ordinary life.', ['Record a family memory|0|0|record:memories','Continue with your plans|0|0|record:remembranceClosed']),
  ]),
  arc('a13', 18, null, [
    beat('A customer asks about your product', 'Interest is promising. Before spending money, find out whether others would buy it.', ['Research demand|1|0|skill:Business:150;record:demand|1','Decline for now|0|0|record:startupDeferred']),
    beat('Startup costs', 'The smallest available business is a way to test whether demand can cover costs.', ['Open the business|0|0|option:path-start:81|2','Postpone the launch|0|0|record:startupDeferred']),
    beat('Orders exceed capacity', 'Your business can hire an employee with quarterly payroll or limit orders.', ['Hire with $175 quarterly payroll|0|175|hire|4','Limit orders and improve operations|0|0|operate:6|4'], ['business']),
    beat('Operating results', 'Review operating condition, payroll and sales before deciding whether to continue.', ['Reinvest in operations|1|150|operate:15','Maintain the business as it stands|0|0|operate:3','Close and settle the business|0|0|closeBusiness'], ['business']),
  ]),
  arc('a14', 18, null, [
    beat('An offer of membership', 'A fictional association has noticed your involvement and offers a place.', ['Join the Iron Circle|0|0|option:crime:join:Iron Circle|2','Remain independent|0|0|record:independentCrime'], ['crime','singleOrg']),
    beat('A loyalty dispute', 'Members disagree about how to handle an internal conflict.', ['Mediate the dispute|0|0|option:crime:org:3|2','Leave the association|0|0|option:crime:leave'], ['organization']),
    beat('A leadership opening', 'The association judges advancement by loyalty, influence and experience.', ['Seek advancement if eligible|0|0|option:crime:promote|4','Remain a member|0|0|record:orgMember|4'], ['organization']),
    beat('The cost of membership', 'Remaining involved leaves your exposure and history in place.', ['Stay involved|0|0|record:orgStayed','Leave and start rebuilding|0|0|option:crime:leave'], ['organization']),
  ]),
  arc('a15', 18, null, [
    beat('A prison program opens', 'There are places in education and paid prison work.', ['Attend prison education|0|0|option:prison:1|2','Do prison work|0|0|option:prison:2|2'], ['prison']),
    beat('A request for support', 'Another prisoner asks if you have time to listen.', ['Talk and get to know them|0|0|friend:52|2','Keep your distance|0|0|record:prisonDistance|2'], ['prison']),
    beat('A progress review', 'Program attendance can help you prepare for release. It does not automatically change the sentence.', ['Continue education|0|0|option:prison:1|1','Ask about reentry support|0|0|record:paroleReview|1'], ['prison']),
    beat('Life after release', 'You have completed the sentence. Existing qualifications and records still apply.', ['Start a reintegration commitment|1|0|project:reintegration','Reconnect with family|0|0|contact:10:family','Look for work|1|0|skill:Research:150;record:jobSearch'], ['released'], { window: 40 }),
  ]),
  arc('a16', 18, null, [
    beat('An unexpected assault', 'An assault has left you injured. You can seek treatment and decide whether to report the incident.', ['Seek care and report|0|0|option:clinic:bone;report:assault|1','Decline reporting and revisit treatment|0|0|record:assaultUnreported|1'], ['well'], { incident: 'assault', weight: 0.08 }),
    beat('Recovery needs', 'Check whether your injury still needs treatment before resuming commitments.', ['Take treatment if available|0|0|option:clinic:bone|2','Take time to recover|1|0|recover|2']),
    beat('An update from authorities', 'An update is available if the incident was reported. Compensation and arrest are uncertain.', ['Provide an additional statement|0|0|record:assaultStatement|3|record:assaultReported','Focus on recovery|0|0|record:assaultRecovery|3']),
    beat('Returning to your routine', 'You are free to resume your plans or pursue further support.', ['Continue counseling|1|45|record:counseling','Return to ordinary life|0|0|record:assaultClosed']),
  ]),
  arc('a17', 8, null, [
    beat('A local club trial', 'The club is holding open trials where you can see how your current fitness compares.', ['Attend the trial|1|0|member:sports;skill:Athletics:100|2','Stay recreational|0|0|record:sportsDeclined']),
    beat('A coach offers training', 'The coach recommends either a structured program or recreational practice.', ['Begin a club training commitment|0|0|project:sports|2','Continue recreational practice|1|0|skill:Athletics:140|2'], ['member:sports']),
    beat('A local competition', 'Results depend on preparation and conditioning.', ['Enter the competition|1|20|competition|2','Rest and sit this one out|0|0|record:competitionSkipped|2'], ['member:sports']),
    beat('Competition results', 'An earned result can qualify you for more competitive events.', ['Pursue regional competition|1|45|member:regionalSports||record:medal','Stay with the local club|0|0|record:localSports'], ['member:sports']),
  ]),
  arc('a18', 13, null, [
    beat('A venue seeks performers', 'A local venue has a short slot for an opening act.', ['Audition for the slot|1|0|audition|1','Decline the audition|0|0|record:auditionDeclined']),
    beat('A rehearsal conflict', 'If selected, you can make time to rehearse or give the slot to someone else.', ['Make time to rehearse|1|0|record:rehearsal;skill:Music:120|1|record:selected','Withdraw or keep practicing|0|0|record:auditionClosed']),
    beat('Your venue performance', 'Audience response and compensation depend on preparation.', ['Perform for the audience|1|0|perform|3','Take a break instead|0|0|record:performanceDeferred'], ['record:selected']),
    beat('A collaboration offer', 'A collaborator proposes a project that will take several seasons.', ['Begin a creative collaboration|2|150|project:creative','Retain your independence|0|0|member:soloArtist'], ['record:performances']),
  ]),
  arc('a19', 18, null, [
    beat('A chance to move abroad', 'Before committing, you can compare moving costs and preserve a buffer for the first season.', ['Research an international move|1|0|record:moveResearch|1','Remain where you live|0|0|record:moveDeclined']),
    beat('A feasible relocation plan', 'A relocation deposit and moving costs are due. Your existing career remains on record.', ['Relocate to the overseas district|2|1200|region:Overseas|2','Postpone the move|0|0|record:moveDeferred']),
    beat('Settling abroad', 'Local groups and language classes offer different ways to settle in.', ['Study the local language|1|35|record:language;skill:Research:140|4','Join a neighborhood group|1|0|member:community|4','Keep in touch with family|0|0|contact:6:family|4'], ['travel']),
    beat('Review the move', 'Your household can remain overseas or pay to move back.', ['Stay in the overseas district|0|0|record:settledAbroad','Return home|2|1000|region:Home'], ['travel']),
  ]),
  arc('a20', 18, null, [
    beat('Housing payment warning', 'An unpaid housing balance appears on your household account.', ['Pay up to $300 of arrears|0|0|arrears:300|1','Contact the creditor|0|0|record:creditor|1'], ['arrears']),
    beat('The housing balance is still due', 'Review what you can repay and whether you need alternative accommodation.', ['Pay up to $150|0|0|arrears:150|1','Plan temporary accommodation|0|0|record:temporaryPlan|1'], ['arrears']),
    beat('A temporary place to stay', 'You still have access to employment and family life while in temporary housing.', ['Request housing assistance|0|0|recordAid|3','Search for affordable housing|1|125|restoreHousing|3'], ['displaced']),
    beat('Housing recovery review', 'The original obligation stays in your record until paid.', ['Move into affordable housing|1|125|restoreHousing','Review the balance|0|0|record:housingReviewed']),
  ]),
  arc('a21', 13, null, [
    beat('Volunteers wanted', 'A neighborhood group is looking for help with an upcoming project.', ['Volunteer with the group|1|0|member:community;record:community|2','Decline for now|0|0|record:volunteerDeclined']),
    beat('A fundraiser needs help', 'The group needs organizers as well as donations.', ['Organize the fundraiser|1|20|donate:20;record:fundraisers|2','Donate $25 to the group|0|25|donate:25|2'], ['member:community']),
    beat('A project setback', 'The original plan needs someone to commit time and a modest budget.', ['Lead the recovery project|2|80|project:community|3','Support the existing team|1|0|record:community|3'], ['member:community']),
    beat('Community recognition', 'A completed project gives the group a reason to offer you a leadership role.', ['Accept a leadership role|0|0|member:communityLeader||complete:community','Stay involved as a volunteer|0|0|record:community'], ['member:community']),
  ]),
  arc('a22', 65, null, [
    beat('Deciding when to retire', 'Your pension is available once you retire. Staying at work keeps your current employment arrangement.', ['Retire and start receiving the pension|0|0|retire|1','Continue working|0|0|record:retirementDeferred'], ['canRetire']),
    beat('Making use of your time', 'There is time to mentor, join a group, or do neither.', ['Mentor someone|1|0|record:mentoring;skill:Leadership:150|3','Join the senior club|1|15|member:senior;friend:55|3','Enjoy a quiet season|0|0||3'], ['retired']),
    beat('Household expenses in retirement', 'Your latest statement shows the pension and real household costs.', ['Review the budget|0|0|record:budgetReview|4','Pay for financial advice|1|45|record:advice;skill:Finance:140|4'], ['retired']),
    beat('A former colleague proposes a project', 'The project offers something to work on without changing your pension or job status.', ['Start the project|2|150|project:retirement','Decline and keep your current plans|0|0|record:retirementProjectDeclined'], ['retired']),
  ]),
  arc('a23', 18, 'family', [
    beat('Sharing a family skill', 'A younger family member asks to learn something you know.', ['Teach the skill|1|0|contact:8:family;record:teaching|2','Encourage their own interests|0|0|contact:4:family|2'], ['family']),
    beat('A family gathering', 'Relatives are considering a reunion that needs someone to organize it.', ['Organize the reunion|2|120|contact:12:family;record:reunions|4','Contact your relative individually|0|0|contact:7:family|4'], ['family']),
    beat('Planning the estate', 'You can name a preferred heir without transferring assets now.', ['Record a beneficiary|0|0|beneficiary|1','Retain existing arrangements|0|0|record:estateReviewed|1'], [], { window: 1000 }),
    beat('The family estate', 'This record is written when the existing inheritance flow settles the estate.', [], [], { terminal: 'inheritance' }),
  ]),
  arc('a24', 18, null, [
    beat('A household disaster', 'Storm damage leaves part of the home in need of repair. The damage stays on record.', ['Report the damage|0|0|report:disaster|1','Request assistance|0|0|recordAid|1'], ['owner'], { incident: 'disaster', weight: 0.07 }),
    beat('Assessing the household losses', 'Any coverage depends on the policy active when the damage occurred.', ['Claim the insured loss|0|0|claim:disaster|2','Request help with the next steps|0|0|recordAid|2'], ['case:disaster']),
    beat('A repair plan', 'A repair uses funds to remove recorded damage. Outstanding losses can carry over.', ['Repair recorded damage|1|400|repair:home|4','Continue making temporary arrangements|0|0|record:disasterTemporary|4'], ['case:disaster']),
    beat('The recovery review', 'Check whether repairs or outstanding costs still need attention.', ['Begin a full renovation|2|500|project:renovation||damage','Resume your usual routine|0|0|record:disasterReviewed'], ['case:disaster']),
  ]),
];

export function pilotEventDefinitions() {
  return pilotArcs.flatMap(arcDefinition => arcDefinition.beats.map((entry, index) => {
    const id = arcDefinition.id + '_' + (index + 1);
    return {
      id, title: entry.title, prompt: entry.prompt, once: true,
      trigger: entry.terminal ? 'world' : index ? 'scheduled' : 'random',
      minAge: entry.minAge ?? arcDefinition.minAge, maxAge: index ? undefined : arcDefinition.maxAge,
      weight: entry.weight ?? 0.72,
      pilot: { arc: arcDefinition.id, index, context: arcDefinition.context, requires: entry.requires, incident: entry.incident, terminal: entry.terminal },
      choices: entry.terminal ? [{ label: 'Continue through the heir', log: 'The family estate passed to the next generation.' }] : entry.choices.map(row => {
        const [label, points, cash, effects, delay, requirements] = row.split('|');
        return { label, log: label + '.', pilot: { points: Number(points), cash: Number(cash), operations: parseOperations(effects), requires: requirements?.split(',') || [] },
          schedule: delay && !arcDefinition.beats[index + 1]?.terminal ? { id: arcDefinition.id + '_' + (index + 2), after: Number(delay), window: arcDefinition.beats[index + 1]?.window ?? 8 } : undefined };
      }),
    };
  }));
}
