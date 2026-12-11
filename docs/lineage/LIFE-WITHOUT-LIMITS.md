# Lineage v0.3 — Life Without Limits

Branch `feature/lineage-v03-life-without-limits`, based on the approved v0.2 feature commit `f693b37`.

## What players can do

Open Activities and choose a category. The directory shows AP, cash cost, and availability. It connects to existing career, asset, education, health, and family screens and adds direct seasonal actions for savings, training, clubs, performances, legal and recovery choices, and other player-directed paths. Free actions that confer benefits have seasonal limits. Browsing remains free.

The 24 pilot arcs use actual jobs, qualifications, persistent contacts, criminal involvement, housing balances, assets, medical conditions and commitments. Scheduled story beats carry across reloads and end when their window closes or a required contact dies. An estate-planning arc finishes through the existing heir transition. The original activity list, seasonal timetable, routines, v0.2 events and careers remain available.

Shared systems include an insured-loss ledger, segregated savings, housing arrears and temporary accommodation, business payroll and closure, program participation and release handoff, competitive placement, performance income, and persistent household location. New projects run through the same seasonal commitment engine as qualifications. Abstract victimization records actual losses and injuries. Rare fatal incidents use the existing end-of-life flow.

## Content counts

| Catalog | Expansion | Total |
| --- | ---: | ---: |
| Event records | 96, including one estate-settlement receipt | 197 |
| Seasonal chains | 24 | 25, excluding the original annual story sagas |
| Activity directory entries | 123 across 20 categories | 123 directory entries alongside the original 25 core activities |
| Directory entries operating on new state or mechanics | 84, including 3 support actions | 84 |
| Directory entries reusing prior actions or screens | 39, including 25 browse/review entries | 39 |
| Commitments | 11 | 29 |
| Career tracks | 0 | 80 |

Catalog counts exclude test fixtures. The source document's proposed future batch of 1,200 events was outside this pilot.

## Adaptations and deferred depth

All 120 authored activity designs have directory entries and all 96 beats have records. The following are simplified or reuse the original mechanic. They should not be counted as standalone simulations.

| Design or beat | Implemented behavior and limit |
| --- | --- |
| Career browsing, applications, course browsing, treatment, housing, vehicles, asset sales and debt repayment | Reuse the established gameplay screens and transactions. Listing a possession is the existing vehicle-sale flow, without a listing period or auction market. |
| A02 retest; A07 child progress | Exam preparation updates the actual school grade and contest eligibility. Child support tracks the specific child. Separate scored exams and a simulated NPC school system are deferred. |
| A04 interview and job offer; A05 promotion; A22 former colleague | Interview preparation affects the offer. Promotion requires actual performance, experience and skill. The retirement project has no second employment income. Independent NPC recruiters and employers are deferred. |
| Decline illicit invitation; seek legal advice; consult counsel; request parole review; A10 legal outcome; A14 rivalry; A15 prison education and parole; A16 authorities update | Underlying criminal opportunity, faction, record, treatment, sentence and release rules are reused. Counsel and review create persistent records. No new legal trial, plea, sentence-reduction algorithm, custody transfer, or guaranteed arrest was added. Prison education trains an existing skill. |
| Report crime; A09 theft | Currently models a stolen owned vehicle. Loss is settled once through applicable coverage or remains a recorded loss. Item recovery, replacement vehicles from police, and a broader inventory are deferred. |
| Care for sick relative, treatment review, counseling, A11 second opinion | Existing medical treatment handles actual player conditions. Relative care uses the family relationship and care record. Independent NPC symptoms, clinical opinions and specialist treatment plans are deferred. |
| A12 NPC estate; A23 family inheritance | NPC loss requires an existing mortality transition. Family arrangements and memory records are playable, with no independent NPC probate or cash award. The player’s estate uses heir continuation with savings and arrears applied to cash distribution. |
| Maintain home; repair vehicle; A13 market research, recruitment and capacity; expand premises | Maintenance and renovation use skills and recorded damage, and vehicle repair restores capped resale value. Business actions use the actual asset, operating condition and payroll. Applicants, market demand, staff identities, inventory and premises are represented at business level without NPC recruiting or a supply chain. |
| A17 sports trial and competition; A18 auditions, venues and projects | Fitness, skills and preparation affect results. Clubs, achievements, income and projects persist. Full leagues, athlete contracts and production equity or rights splits are deferred. |
| Visit a landmark, weekend travel, travel abroad; A19 relocation | Travel records and costs are real. Overseas relocation persists a simplified region and adds quarterly costs. Destination-specific labor markets, immigration eligibility, language fluency and world geography are deferred. |
| Contact creditor, housing assistance, shelter browsing and A20 displacement | Actual arrears, temporary housing, limited assistance, repayment and re-housing are supported. Creditor contact writes a record. Individual lenders and formal refinancing are deferred. |
| Organize fundraiser, lead community project; establish foundation | Donations are tracked separately from cash and a completed project gates leadership. Foundations persist as a funded affiliation. Trust accounting, grants and independent organization staff are deferred. |
| A24 disaster recovery | Property damage, verified insurance, recovery spending and possible fatality are supported. Disaster relocation uses the general housing system. Regional disaster simulation and independent relief agencies are deferred. |

## Saves and verification

The active key remains `lifesim-save-v1`. v5 saves keep the season and AP state and receive empty expansion defaults. The first v5 payload is preserved under `lifesim-save-v1-before-v6`; the v0.2 legacy backup remains under its original key. Completed transactions and story decisions survive reload.

- 39 automated tests passed, including targeted Blackroot, Runebound and Adventurer's Guild checks.
- Content validation passed for the combined event catalog and the expanded activity operations.
- Blackroot typecheck and production build passed. Vite reported the existing dynamic import and chunk-size warnings.
- Chrome desktop (1440 × 900), mobile emulation (390 × 844) and landscape resize (844 × 390) passed. The browser test also exercises the activity category selector, a blocked repeat benefit, and an authored AP-costed story choice. Physical devices and other browser engines were unrun.
- A synthetic 30,000-event Node fixture built an index in about 10 ms and averaged roughly 1.5 ms per eligible seasonal draw locally. Synthetic records are excluded from production.

To test manually, start a new life, select Childhood activities and advance four seasons. In an adult life, transfer cash to savings, verify a same-season repeat is blocked, and compare the next financial statement. Follow an eligible story beat, reload, and check the carried decision on its scheduled follow-up.
