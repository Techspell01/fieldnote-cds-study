import { readFile, writeFile } from 'node:fs/promises';

// Builds original Fieldnote practice, not copied previous-year questions.
const output = [];
const counts = new Map();
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function add(subject, topic, concept, prompt, correct, distractors, explanation, n, passage = null) {
  const key = `${subject}|${topic}`;
  const seq = (counts.get(key) || 0) + 1;
  counts.set(key, seq);
  let options = [String(correct)];
  for (const item of distractors.map(String)) if (!options.includes(item) && options.length < 4) options.push(item);
  while (options.length < 4) options.push(`None of these (${options.length})`);
  const shift = n % 4;
  options = options.slice(shift).concat(options.slice(0, shift));
  output.push({
    id: `a-${slug(topic)}-${String(seq).padStart(3, '0')}`,
    subject, topic, concept, prompt, options, answer: options.indexOf(String(correct)), explanation,
    difficulty: seq % 9 === 0 ? 'Challenge' : 'Core', ...(passage ? { passage } : {})
  });
}

// Vocabulary: 60 new headwords, each tested for a synonym and an antonym.
const words = [
 ['affable','amiable','unfriendly'],['austere','severe','lenient'],['banish','expel','welcome'],['cautious','careful','careless'],['daunt','discourage','encourage'],['elegant','graceful','clumsy'],['feasible','possible','impossible'],['grievous','serious','trivial'],['hinder','obstruct','assist'],['innovate','introduce','imitate'],
 ['jovial','cheerful','gloomy'],['kindle','ignite','extinguish'],['lethargic','sluggish','energetic'],['meagre','scanty','plentiful'],['notorious','infamous','reputable'],['opaque','unclear','transparent'],['placid','calm','turbulent'],['quell','suppress','provoke'],['rational','logical','irrational'],['stagnant','inactive','flowing'],
 ['tactful','diplomatic','insensitive'],['unanimous','agreed','divided'],['valid','sound','invalid'],['wholesome','healthy','harmful'],['yearn','long','reject'],['zeal','enthusiasm','apathy'],['acclaim','praise','criticise'],['barren','unproductive','fertile'],['commend','praise','condemn'],['deplete','exhaust','replenish'],
 ['endorse','support','oppose'],['flimsy','fragile','sturdy'],['hamper','impede','facilitate'],['incline','lean','straighten'],['jeopardy','danger','safety'],['keen','eager','reluctant'],['lament','mourn','celebrate'],['mundane','ordinary','extraordinary'],['negligent','careless','attentive'],['outspoken','frank','reserved'],
 ['perilous','dangerous','safe'],['quaint','old-fashioned','modern'],['revere','respect','disdain'],['sceptical','doubtful','convinced'],['tedious','boring','engaging'],['unruly','disorderly','obedient'],['versatile','adaptable','limited'],['withstand','resist','yield'],['yield','surrender','resist'],['fervent','ardent','apathetic'],
 ['abrupt','sudden','gradual'],['brisk','quick','sluggish'],['coax','persuade','dissuade'],['defy','resist','obey'],['elusive','hard to find','obvious'],['foster','encourage','hinder'],['aloof','detached','approachable'],['hoard','accumulate','distribute'],['incisive','sharp','vague'],['judicious','wise','foolish']
];
const syns = words.map(x => x[1]);
const ants = words.map(x => x[2]);
words.forEach(([word, syn, ant], i) => {
  add('English','Vocabulary','Synonyms',`Choose the word closest in meaning to “${word}”.`,syn,syns.filter(x=>x!==syn),`“${word}” means “${syn}” in this usage.`,i);
  add('English','Vocabulary','Antonyms',`Choose the word opposite in meaning to “${word}”.`,ant,ants.filter(x=>x!==ant),`“${ant}” expresses the opposite of “${word}”.`,i+1);
});

// Sentence completion: 40 distinct words in two different contexts each.
const completion = [
 ['diligent','The ___ clerk checked each entry against the original record.','A ___ student revises a little every day rather than cramming.','industrious',['careless','idle','hasty'],'“Diligent” means careful and persistent in one’s work.'],
 ['concise','The commander requested a ___ summary that kept only essential facts.','Her ___ reply answered the question in a few clear words.','brief',['lengthy','confusing','repetitive'],'“Concise” means brief but complete.'],
 ['resilient','The ___ community restored the school after the flood.','A ___ plan can adapt when weather changes the route.','adaptable',['fragile','rigid','ineffective'],'“Resilient” describes the ability to recover or adapt.'],
 ['impartial','The referee remained ___ despite pressure from both teams.','A fair review must be ___ and based on the evidence.','unbiased',['partial','hostile','careless'],'“Impartial” means not favouring one side.'],
 ['meticulous','The mechanic was ___ when recording every measurement.','A ___ search checked each room in a fixed order.','thorough',['hasty','random','incomplete'],'“Meticulous” means very careful and attentive to detail.'],
 ['scarce','Fresh water became ___ during the long dry spell.','Seats were ___, so late arrivals had to stand.','limited',['abundant','plentiful','common'],'“Scarce” means in short supply.'],
 ['plausible','The witness offered a ___ explanation supported by the timeline.','At first the theory sounded ___, but the data did not support it.','believable',['absurd','impossible','unrelated'],'“Plausible” means seeming reasonable or likely.'],
 ['reluctant','The recruit was ___ to leave the injured teammate behind.','She was ___ to guess without checking the map.','unwilling',['eager','ready','enthusiastic'],'“Reluctant” means hesitant or unwilling.'],
 ['vigilant','The sentry stayed ___ during the night watch.','Drivers should remain ___ at an unmarked crossing.','alert',['distracted','sleepy','indifferent'],'“Vigilant” means watchful and alert.'],
 ['obsolete','The manual was ___ after the equipment was redesigned.','The team replaced an ___ radio with a modern model.','outdated',['current','recent','useful'],'“Obsolete” means no longer in use because it has been replaced.'],
 ['ambiguous','The ___ instruction could be read in two different ways.','To prevent mistakes, the officer rewrote the ___ warning.','unclear',['precise','explicit','definite'],'“Ambiguous” means open to more than one interpretation.'],
 ['credible','The report cited two ___ witnesses and dated records.','A claim is more ___ when independent evidence supports it.','believable',['implausible','false','doubtful'],'“Credible” means worthy of belief.'],
 ['substantial','The repair required a ___ amount of time and material.','The survey found a ___ increase, not a minor change.','considerable',['tiny','trivial','negligible'],'“Substantial” means large or important in amount.'],
 ['temporary','The bridge closure was ___ while engineers inspected it.','They set up a ___ shelter until permanent housing was ready.','short-term',['permanent','lasting','final'],'“Temporary” means lasting for a limited time.'],
 ['conserve','The crew had to ___ fuel until the next supply point.','Turning off unused lights helps ___ electricity.','save',['waste','spend','consume'],'“Conserve” means protect or use carefully.'],
 ['verify','Please ___ the coordinates before the patrol departs.','The editor called the source to ___ the date.','confirm',['assume','ignore','distort'],'“Verify” means establish that something is accurate.'],
 ['adjacent','The first-aid station is ___ to the main hall.','The two plots are ___ and share a boundary.','next to',['distant','separate','opposite'],'“Adjacent” means next to or adjoining.'],
 ['deliberate','The panel made a ___ choice after reviewing all options.','The movement was slow and ___, not accidental.','intentional',['accidental','hasty','unplanned'],'“Deliberate” means done consciously and carefully.'],
 ['prohibit','The notice will ___ vehicles from entering the runway.','Local rules ___ the use of open flames in the store.','forbid',['permit','encourage','allow'],'“Prohibit” means formally forbid.'],
 ['accurate','The map was ___ enough to guide the relief convoy.','An ___ total includes every item and no duplicates.','correct',['incorrect','approximate','misleading'],'“Accurate” means correct and precise.'],
 ['relieve','A second team arrived to ___ the exhausted night crew.','The new pump will ___ pressure on the damaged pipeline.','ease',['increase','worsen','prolong'],'“Relieve” means reduce a burden or replace someone on duty.'],
 ['scarcity','A ___ of trained staff delayed the response.','The ___ of rainfall affected the harvest.','shortage',['surplus','abundance','excess'],'“Scarcity” means a shortage.'],
 ['coherent','The speaker gave a ___ account in chronological order.','Each paragraph should support one ___ argument.','logical',['confused','fragmented','contradictory'],'“Coherent” means clear and logically connected.'],
 ['fragile','The crew packed the ___ instrument in a padded case.','The ceasefire remained ___ after several border incidents.','easily damaged',['sturdy','robust','durable'],'“Fragile” means easily broken or weakened.'],
 ['abundant','The river basin has ___ fish during the monsoon season.','Evidence was ___, so the review reached a firm conclusion.','plentiful',['scarce','limited','meagre'],'“Abundant” means plentiful.'],
 ['prudent','It was ___ to check the weather before crossing the pass.','A ___ budget leaves room for unexpected repairs.','wise',['reckless','foolish','careless'],'“Prudent” means showing good judgement.'],
 ['commence','The inspection will ___ as soon as the site is secure.','The ceremony is scheduled to ___ at nine o’clock.','begin',['conclude','finish','cancel'],'“Commence” means begin.'],
 ['deteriorate','The road may ___ if heavy vehicles keep using it.','Without treatment, the injury could ___ over time.','worsen',['improve','recover','stabilise'],'“Deteriorate” means become worse.'],
 ['essential','A compass is ___ when visibility is poor.','Clear communication is ___ during an emergency.','necessary',['optional','unneeded','minor'],'“Essential” means absolutely necessary.'],
 ['suspend','The organisers may ___ the exercise during a storm.','The board voted to ___ the decision until more data arrive.','pause',['continue','resume','complete'],'“Suspend” means stop temporarily.'],
 ['obtain','The team must ___ permission before entering the site.','Researchers hope to ___ a clearer image from the new sensor.','get',['lose','provide','refuse'],'“Obtain” means get or acquire.'],
 ['subsequent','The first check was followed by a ___ inspection.','A ___ report explained how the issue was resolved.','following',['previous','earlier','initial'],'“Subsequent” means coming after something else.'],
 ['adequate','The first-aid kit contained an ___ supply for the group.','The explanation is ___ for a beginner but needs more detail for specialists.','sufficient',['insufficient','lacking','incomplete'],'“Adequate” means enough for a purpose.'],
 ['evident','From the tracks, it was ___ that a vehicle had passed.','The improvement became ___ after several weeks of practice.','clear',['hidden','uncertain','obscure'],'“Evident” means easy to see or understand.'],
 ['exclude','The count should ___ damaged items from the usable total.','A good review should not ___ relevant evidence.','leave out',['include','add','retain'],'“Exclude” means leave out.'],
 ['precaution','Wearing eye protection is a sensible ___ in the workshop.','The crew took an extra ___ before testing the battery.','preventive measure',['risk','afterthought','accident'],'A “precaution” is an action taken in advance to prevent harm.'],
 ['modify','Engineers had to ___ the design to fit the narrow passage.','The instructor asked the team to ___ its plan after the briefing.','change',['preserve','repeat','abandon'],'“Modify” means make a partial change.'],
 ['obstacle','A fallen tree was the main ___ on the trail.','Poor visibility became an ___ to safe navigation.','barrier',['advantage','shortcut','solution'],'An “obstacle” is something that blocks progress.'],
 ['efficient','The ___ route saved fuel without adding time.','A well-organised store makes equipment searches more ___.','productive',['wasteful','slow','ineffective'],'“Efficient” means achieving a result with little wasted effort.'],
 ['resolve','The two teams met to ___ the scheduling dispute.','Careful practice can help ___ a recurring error.','settle',['create','worsen','prolong'],'“Resolve” means settle or solve.']
];
completion.forEach(([word,s1,s2,correct,d,why],i)=>{
  for (const [j,stem] of [s1,s2].entries()) add('English','Sentence completion','Contextual vocabulary',`Choose the best word to complete: “${stem.replace('___', '___')}”`,correct,[...d,word],why,i+j);
});

// Grammar: twelve rules, ten distinct settings for each.
const grammarNames = ['the captain','the instructor','the doctor','the pilot','the officer','the mechanic','the guide','the candidate','the guard','the engineer'];
const pluralThings = ['maps','reports','vehicles','signals','tools','routes','forms','engines','letters','supplies'];
const prepItems = [
 ['The trainee objected ___ skipping the safety check.','to',['to','for','with'],'“Capable” is followed by “of”.'],['They arrived ___ the station before dawn.','at',['in','on','to'],'Use “at” for a specific point or place.'],['She insisted ___ checking the figures again.','on',['at','for','to'],'“Insist” takes “on” before a gerund.'],['The team is responsible ___ the equipment.','for',['to','with','about'],'“Responsible” is followed by “for”.'],['We congratulated him ___ completing the course.','on',['for','at','with'],'The construction is “congratulate someone on”.'],['The cadet is familiar ___ the procedure.','with',['to','for','by'],'“Familiar” is followed by “with”.'],['They prevented the visitors ___ entering.','from',['to','for','by'],'Use “prevent someone from doing something”.'],['The result depends ___ the weather.','on',['in','at','with'],'“Depend” is followed by “on”.'],['She is interested ___ navigation.','in',['on','for','at'],'“Interested” is followed by “in”.'],['The driver apologised ___ the delay.','for',['about','at','with'],'“Apologise” is followed by “for” the action or problem.']
];
for (let i=0;i<10;i++) {
 const subject=grammarNames[i], plural=pluralThings[i];
 const sets=[
  [`Every member of the ${plural} ___ the log before departure.`, 'has signed',['have signed','is signing','were signing'],'“Neither” is singular in this construction.'],
  [`${subject}, together with two assistants, ___ the briefing.`, 'attends',['attend','have attended','were attending'],'The main subject is singular; “together with” does not change it.'],
  [`By the time ${subject} reached checkpoint ${i+1}, the team ___.`, 'had departed',['departs','has departed','will depart'],'The earlier of two past actions takes past perfect.'],
  [`If ${subject} ___ the warning, the team would have changed course.`, 'had seen',['saw','has seen','would see'],'A past unreal condition uses “if + past perfect”.'],
  [`Each of the ${plural} ___ checked before dispatch.`, 'was',['are','were','have been'],'“Neither” is singular in this construction.'],
  [prepItems[i][0],prepItems[i][1],prepItems[i][2],prepItems[i][3]],
  [[`It was ___ honour to represent the unit.`,`The rescue began in ___ hour.`,`She met ___ honest witness.`,`They waited for ___ heir to arrive.`,`He gave ___ accurate account.`,`The team received ___ urgent message.`,`It was ___ unusual route.`,`We saw ___ eagle above the ridge.`,`She offered ___ useful suggestion.`,`The pilot wore ___ uniform.`][i], ['an','an','an','an','an','an','an','an','a','a'][i], [['a','the','no article'],['a','the','no article'],['a','the','no article'],['a','the','no article'],['a','the','no article'],['a','the','no article'],['a','the','no article'],['a','the','no article'],['an','the','no article'],['an','the','no article']][i], 'Choose “an” before a vowel sound and “a” before a consonant sound.'],
  [`${subject} reacted ___ after the revised signal.`, 'more quickly',['quick','more quick','most quickly'],'An adverb modifies the action; use the comparative “more quickly”.'],
  [`Either the ${plural} or ${subject} ___ the key.`, 'has',['have','are','were'],'With “either … or”, the verb agrees with the nearer singular subject.'],
  [`The ${subject} ___ signed the log has left.`, 'who',['which','whose','whom'],'“Who” is the subject relative pronoun for a person.'],
  [`${subject} said that the ${plural} ___ checked the day before.`, 'had been',['are','will be','have been'],'Past reporting plus “the day before” calls for the past perfect.'],
  [`${subject} called ___ the practice when lightning began.`, 'off',['out','up','away'],'“Call off” means cancel.' ]
 ];
 sets.forEach(([stem,correct,ds,why],r)=>add('English','Grammar',`Grammar rule ${r+1}`,stem,correct,ds,why,i+r));
}

// Comprehension: twenty original passages, each followed by six evidence-based questions.
const passages = [
 ['A bridge after the monsoon','After the monsoon weakened a rural bridge, engineers did not close the crossing immediately. They first measured movement in its supports and set a weight limit. A temporary footway let residents reach the clinic while heavy vehicles took a longer road. The district published inspection results each week. When the readings stopped changing, a second team checked the structure independently. Only then did officials plan repairs. The staged response took longer than a quick closure, but it kept access open while giving engineers time to make a defensible decision.','engineers measured movement and set a weight limit','a temporary footway','readings stopped changing and a second team checked the bridge','inspection results','kept access open while allowing a careful decision','resumed unrestricted traffic at once'],
 ['Seeds in a city garden','A neighbourhood garden began on a vacant plot, but its organisers soon learned that enthusiasm was not enough. They divided beds by crop season, recorded planting dates and saved seeds from plants that tolerated dry weeks. Volunteers rotated watering duties so one absence would not leave the whole garden unattended. The harvest was modest in its first year. By the next season, the group had improved its schedule and shared seedlings with a nearby school. The project became more dependable because local observations guided each change.','organisers divided beds by crop season and kept planting records','saved seeds from plants that tolerated dry weeks','watering duties were rotated','the harvest was modest','local observations guided improvements','the garden produced a large harvest immediately'],
 ['A radio in the mountains','A rescue team in a mountain valley found that its radio signal failed behind a ridge. Rather than increase transmission power blindly, the team mapped the dead zones at different times of day. They placed a small relay on a clear high point and tested it with a second unit before the next patrol. The relay did not remove every interruption, but it reduced gaps in the valley. The team kept a paper backup plan because equipment could still fail. Better communication came from combining testing, careful placement and a fallback.','the signal failed behind a ridge','they mapped dead zones and tested a relay','on a clear high point','it did not remove every interruption','a paper backup plan remained necessary','higher power alone solved every problem'],
 ['Reading a river gauge','A village group checked a river gauge at the same hour each morning. One reading rose sharply after a night of heavy rain, so the group compared it with a second gauge upstream and checked for debris caught near the sensor. The upstream reading confirmed the rise; clearing the obstruction made the local gauge more reliable. The group then sent an alert through the district office. Consistent measurement did not prevent flooding, but it gave residents more time to move livestock and prepare safe routes.','the group checked the gauge at the same hour each day','it compared an upstream gauge and checked for debris','debris near the sensor','they confirmed a rise and improved the local reading','residents gained time to prepare','the gauge prevented the river from rising'],
 ['The repair log','A workshop kept a repair log that listed the fault, the test performed and the part replaced. At first, technicians regarded the extra writing as a delay. After several months, the log showed that the same connector was failing in different vehicles. The team changed its inspection schedule and stocked a compatible replacement. Repairs became quicker because staff could identify the pattern instead of repeating the same diagnosis. The log did not replace technical judgement; it gave technicians evidence they could compare across jobs.','the fault, test and replaced part','a connector was failing across several vehicles','the team changed inspection and stocked a replacement','repairs became quicker','it supplied comparable evidence','the log made technical judgement unnecessary'],
 ['A coastal warning','A coastal school practised evacuation on a clear day, when children could learn the route without the stress of a storm. Teachers marked a meeting point above the usual flood line and gave each class a paper list of students. During the exercise, one gate proved too narrow for the full group, so the school arranged a second route. The drill could not predict the timing of a real warning. It did reveal practical obstacles while there was time to correct them.','children could learn the route without storm stress','a meeting point above the usual flood line','one gate was too narrow for the group','the school arranged a second route','it revealed obstacles that could be corrected','the drill predicted when a storm would arrive'],
 ['The quiet library','A small library noticed that few students used its science shelves. Instead of buying more books immediately, the librarian asked students what made the shelves difficult to use. Many said that the catalogue grouped books by publisher, a system unfamiliar to younger readers. The library added simple subject labels and placed a short guide near the entrance. Visits increased over the next term, though the collection itself stayed the same. A modest change to how information was organised helped readers find material already available.','few students used the science shelves','students found the publisher-based catalogue unfamiliar','simple subject labels and a short guide','visits increased over the next term','better organisation made existing books easier to find','the library replaced its whole collection'],
 ['A seed bank','Farmers in a dry district stored seeds from several local crop varieties. The varieties did not all produce the same yield, but some matured earlier and needed less water. In a year when rain ended early, those traits mattered more than maximum yield. The seed bank recorded the soil and rainfall conditions for each harvest. It could not guarantee a good crop, yet it gave farmers options when weather differed from the previous season. Preserving diversity reduced dependence on one planting choice.','they stored seeds from several local varieties','some matured early and used less water','rain ended early','the seed bank recorded soil and rainfall conditions','diversity gave farmers options when conditions changed','the seed bank guaranteed a good harvest'],
 ['Training with a checklist','A flight-training school introduced a short checklist before each simulator exercise. Instructors worried that experienced trainees would treat it as a substitute for skill. They asked trainees to say each item aloud, then explain why it mattered. After a month, debriefs showed fewer missed setup steps, while trainees still had to make decisions during the exercise. The checklist worked best as a prompt for attention, not as an automatic answer to every situation.','to reduce missed setup steps','trainees said each item and explained its purpose','fewer setup steps were missed','trainees still made decisions during the exercise','the list prompted attention but did not replace judgement','the checklist made decisions automatically'],
 ['A town tree survey','Students mapped street trees and noted which locations had shade during the hottest part of the afternoon. Their first map used a single symbol for every tree, so town planners could not tell a mature canopy from a newly planted sapling. The students revised the map to include approximate canopy size and condition. Planners used it to identify streets where shade was sparse. The survey did not measure every environmental benefit of trees, but it gave the town a clear starting point for future planting.','which locations had afternoon shade','the first map used one symbol for every tree','canopy size and condition','streets with sparse shade','it gave planners a starting point for planting','the survey measured every benefit of trees'],
 ['A workshop for first aid','A first-aid instructor replaced a long lecture with short demonstrations followed by practice in pairs. Learners took turns acting as responder and observer. The observer used a card to note whether the responder checked the scene, called for help and followed the sequence taught. The instructor found that quiet learners participated more often when they had a clear role. The method did not remove the need to learn medical guidance, but it made it easier to notice and correct a missed step.','short demonstrations and paired practice','the observer used a card to record key steps','quiet learners participated more often','a missed step could be noticed and corrected','clear roles supported participation and feedback','the instructor stopped teaching medical guidance'],
 ['A mountain trail','A park service closed a popular trail after rain loosened rocks on a steep slope. Rangers placed signs at both trailheads and offered a lower route that remained open. Some visitors ignored the barrier, so local guides helped explain why the closure mattered. The park reopened the trail after inspection and drainage work. The closure frustrated hikers, but it reduced exposure while the slope was unstable. Clear alternatives and explanation made the restriction easier to follow.','rain loosened rocks on a steep slope','they offered a lower route','visitors initially ignored the barrier','inspection and drainage work','alternatives and explanation helped people follow the restriction','the trail stayed closed permanently'],
 ['Measuring a classroom','A school wanted to know whether a new reading period helped students. Comparing one class before and after the change would be misleading because the class had also received new books. Teachers recorded reading time and comprehension scores in two similar groups, while noting the difference in resources. The results suggested improvement, but staff avoided claiming that the schedule alone caused it. They planned another term of observation. Careful comparisons helped the school make a useful but limited conclusion.','whether the reading period helped','the class also received new books','reading time and comprehension scores in two similar groups','the results suggested improvement but did not isolate the cause','another term of observation','the schedule was proved to be the only cause'],
 ['A field kitchen','A field kitchen planned meals using the number of people expected at each stop. When a convoy was delayed, the team protected food that needed refrigeration and served shelf-stable items first. The cook kept a record of portions returned untouched. Over several trips, that record helped adjust quantities without reducing the emergency reserve. Planning reduced waste, while the reserve kept the team prepared for a longer delay. The method balanced efficiency with the uncertainty of travel.','the expected number of people at each stop','the convoy was delayed','refrigerated food was protected and shelf-stable food served first','untouched portions','it helped adjust quantities while preserving an emergency reserve','the kitchen removed all emergency supplies'],
 ['Restoring a wetland','A conservation group reopened a blocked channel that fed a wetland. Volunteers expected water to spread across the entire area within days, but the change was gradual. They measured water depth at several marked points and recorded which plants returned first. In the following season, small pools appeared where the ground had remained dry. The group used the measurements to decide where to remove another obstruction. Restoration was treated as a process to observe and adjust, not a single dramatic event.','a blocked channel feeding a wetland','the change was gradual','water depth and returning plants','small pools appeared in previously dry ground','measurements guided the next intervention','the entire wetland flooded within days'],
 ['A more useful map','A delivery team kept missing a clinic located on an unmarked lane. The map showed the main road but not the entrance landmark residents used. Drivers asked clinic staff to describe the final turn, then added a locally recognised water tower to the route note. New drivers found the clinic more reliably, even though the road itself had not changed. The team learned that a technically correct map can still be hard to use if it omits the reference points people rely on.','the clinic was on an unmarked lane','the entrance landmark used by residents','a locally recognised water tower','new drivers found the clinic more reliably','useful maps include reference points people recognise','the road was rebuilt'],
 ['Practice and feedback','A student repeated arithmetic exercises but kept making the same sign error. Her tutor asked her to write one line explaining why each negative sign appeared. The student then sorted mistakes into calculation slips and rule misunderstandings. After a week, the number of repeated sign errors fell. More exercises alone had not helped because the student could not see the source of the pattern. Short feedback made practice more informative.','the student repeated a sign error','she explained each negative sign and classified mistakes','repeated sign errors fell','the student could identify the source of a pattern','feedback made practice more informative','the tutor assigned a larger set with no review'],
 ['A safer crossing','Traffic volunteers observed a road near a school for several mornings. They noticed that a parked delivery van blocked the view between children and approaching drivers. The school asked the shop to move deliveries to a side entrance during arrival time and repainted the crossing lines. Volunteers continued watching after the change. The crossing was easier to see, but the group did not assume that paint alone could remove every risk. Adjustments were checked against what people actually did on the road.','a parked van blocked the view','deliveries moved to a side entrance during arrival','the crossing lines were repainted','the crossing became easier to see','the group checked how the changes worked in practice','repainting alone removed every risk'],
 ['A weather station','A school weather station produced readings that differed from the nearest official station. Students first suspected a faulty sensor. Their teacher checked the instrument height and found that the school sensor sat beside a sunlit wall. After moving it to an open site, readings came closer to the official record. The comparison showed why measurement conditions matter. A number may be precise yet still misrepresent the wider area if the instrument is placed poorly.','the school reading differed from the official station','the sensor stood beside a sunlit wall','they moved it to an open site','readings came closer to the official record','measurement depends on placement as well as instrument precision','the sensor was definitely broken'],
 ['A shared equipment store','Several teams shared one equipment store, but each used a different name for the same tool. Staff began a common catalogue with a photograph, standard name and shelf number. The first inventory took longer because teams had to reconcile their labels. Later, a request could be checked by anyone on duty. The catalogue reduced confusion, though staff still inspected items before issue. Common names improved coordination without replacing a physical check.','teams used different names for the same tools','a photograph, standard name and shelf number','the first inventory took longer','any staff member could check a request','standard labels improved coordination','the catalogue removed the need to inspect equipment']
];
const distractor = (correct, fallback) => [fallback, 'It was introduced only after the project ended.', 'It had no effect on the decision.'];
passages.forEach(([title,text,detail,cause,action,outcome,lesson],i)=>{
 const items=[
  [`What is the main idea of "${title}"?`,lesson,[`The project failed because no one collected information.`,`The passage gives no evidence that any change helped.`,`A single tool solved every problem.`],'The main idea is the practical lesson supported throughout the passage.'],
  [`According to the passage, what did the team do about ${title.toLowerCase()}?`,detail,[cause,action,outcome],'This detail is stated directly in the passage.'],
  [`Which factor prompted the response described in “${title}”?`,cause,[detail,outcome,`The team received unlimited resources.`],'The stated cause explains why the group changed its approach.'],
  [`In “${title}”, which action did the group take?`,action,[detail,cause,`It stopped recording observations.`],'The passage identifies this action as part of the response.'],
  [`What outcome does “${title}” report?`,outcome,[cause,detail,`The problem disappeared permanently.`],'This is the outcome explicitly reported.'],
  [`Which conclusion is best supported by “${title}”?`,lesson,[`One measurement guarantees a perfect result.`,`No further checks are ever needed.`,`A quick answer is always more accurate.`],'The supported conclusion follows from the evidence and limits described in the passage.']
 ];
 items.forEach(([prompt,correct,wrong,why],j)=>add('English','Comprehension',`${title} · ${['Main idea','Retrieval','Cause','Action','Outcome','Inference'][j]}`,prompt,correct,wrong,why,i*7+j,text));
});
function fallbackFor(text){ return `The passage recommends: ${text}`; }

// GK concept cards: three differently framed recall prompts per original fact.
const gk = {
 'Indian polity': [
  ['Part III of the Constitution concerns which subject?','Fundamental Rights','Part III contains the Fundamental Rights.',['Directive Principles','Union and its Territory','Emergency provisions']],
  ['Directive Principles of State Policy are contained in which Part?','Part IV','The Directive Principles are in Part IV.',['Part III','Part IVA','Part V']],
  ['Which Article allows a person to move the Supreme Court to enforce Fundamental Rights?','Article 32','Article 32 provides the constitutional remedy in the Supreme Court.',['Article 14','Article 19','Article 226']],
  ['Which Article guarantees equality before the law?','Article 14','Article 14 guarantees equality before law and equal protection of laws.',['Article 17','Article 21','Article 32']],
  ['Which Article abolishes untouchability?','Article 17','Article 17 abolishes untouchability and forbids its practice.',['Article 15','Article 18','Article 23']],
  ['Fundamental Duties are listed in which Part?','Part IVA','Part IVA contains the Fundamental Duties.',['Part III','Part IV','Part VI']],
  ['The President of India is elected by which body?','An electoral college','The President is chosen by an electoral college of elected representatives as prescribed by the Constitution.',['A direct nationwide popular vote','The Supreme Court','The Union Cabinet alone']],
  ['A Money Bill can be introduced in which House of Parliament?','Lok Sabha only','A Money Bill can be introduced only in the Lok Sabha, on the President’s recommendation.',['Rajya Sabha only','Either House','A joint sitting only']],
  ['Who presides over a joint sitting of Parliament in the ordinary course?','The Speaker of the Lok Sabha','The Speaker presides over a joint sitting under Article 108.',['The President','The Vice-President','The Chief Justice of India']],
  ['Which House of Parliament is permanent and is not subject to dissolution?','Rajya Sabha','Rajya Sabha is a continuing House; one third of its members retire every two years.',['Lok Sabha','Both Houses','Neither House']],
  ['Who appoints the Prime Minister of India?','The President','The President appoints the Prime Minister under Article 75.',['The Chief Justice','The Election Commission','The Lok Sabha Speaker']],
  ['The Council of Ministers is collectively responsible to which House?','Lok Sabha','Article 75(3) makes the Council collectively responsible to the Lok Sabha.',['Rajya Sabha','The Supreme Court','The President alone']],
  ['Which body conducts elections to Parliament and state legislatures?','Election Commission of India','The Election Commission supervises elections under Article 324.',['Finance Commission','Union Public Service Commission','NITI Aayog']],
  ['The Comptroller and Auditor General of India primarily audits what?','Government receipts and expenditure','The CAG audits the accounts of the Union and states as provided by the Constitution and law.',['Private household accounts','Political party membership','Court judgments']],
  ['Which amendment lowered the voting age from 21 to 18?','61st Amendment','The Constitution (61st Amendment) Act, 1988 lowered the voting age to 18.',['42nd Amendment','44th Amendment','73rd Amendment']],
  ['Panchayati Raj institutions received constitutional status through which amendment?','73rd Amendment','The 73rd Amendment added Part IX on Panchayats.',['42nd Amendment','52nd Amendment','74th Amendment']],
  ['Municipalities received constitutional status through which amendment?','74th Amendment','The 74th Amendment added Part IXA on municipalities.',['61st Amendment','73rd Amendment','86th Amendment']],
  ['Which Schedule lists the recognised languages of the Constitution?','Eighth Schedule','The Eighth Schedule lists the Constitution’s recognised languages.',['Fifth Schedule','Seventh Schedule','Tenth Schedule']],
  ['The anti-defection provisions are in which Schedule?','Tenth Schedule','The Tenth Schedule deals with disqualification on grounds of defection.',['Ninth Schedule','Eleventh Schedule','Twelfth Schedule']],
  ['Which Article provides for the Finance Commission?','Article 280','Article 280 provides for a Finance Commission, normally constituted every five years.',['Article 148','Article 324','Article 356']],
  ['Who appoints the Governor of an Indian state?','The President','A state Governor is appointed by the President under Article 155.',['The Chief Minister','The state legislature','The Chief Justice of the state High Court']],
  ['Which constitutional body recommends distribution of certain tax proceeds between the Union and states?','Finance Commission','The Finance Commission recommends tax distribution and related fiscal principles.',['Election Commission','National Human Rights Commission','Union Public Service Commission']],
  ['The Supreme Court of India is established under which Article?','Article 124','Article 124 provides for the establishment and constitution of the Supreme Court.',['Article 32','Article 76','Article 214']],
  ['Which writ commands a public authority to perform a public duty?','Mandamus','Mandamus directs a public authority to perform a duty it has failed to perform.',['Habeas corpus','Certiorari','Quo warranto']],
  ['Which writ is used to challenge a person’s unlawful occupation of a public office?','Quo warranto','Quo warranto asks by what authority a person holds a public office.',['Mandamus','Habeas corpus','Prohibition']],
  ['The Union, State and Concurrent Lists are found in which Schedule?','Seventh Schedule','The Seventh Schedule allocates legislative subjects through three lists.',['Fifth Schedule','Eighth Schedule','Eleventh Schedule']],
  ['Which Article describes India as a “Union of States”?','Article 1','Article 1 states that India, that is Bharat, shall be a Union of States.',['Article 3','Article 12','Article 51A']],
  ['Who is the ex officio Chairperson of the Rajya Sabha?','The Vice-President of India','The Vice-President serves as the ex officio Chairman of the Rajya Sabha.',['The President','The Prime Minister','The Lok Sabha Speaker']],
  ['A state Advocate General is appointed by whom?','The Governor of the state','Article 165 provides for appointment of the Advocate General by the Governor.',['The President','The Chief Justice of India','The state Assembly Speaker']],
  ['Which Article is associated with the National Emergency provision?','Article 352','Article 352 provides for a Proclamation of Emergency on specified grounds.',['Article 356','Article 360','Article 368']],
  ['Which Article provides the procedure for constitutional amendment?','Article 368','Article 368 sets out Parliament’s constituent power and amendment procedure.',['Article 280','Article 324','Article 395']],
  ['The Right to Education for children aged 6–14 is guaranteed by which Article?','Article 21A','Article 21A recognises free and compulsory education for children aged six to fourteen.',['Article 19A','Article 24','Article 45A']],
  ['Which Article protects life and personal liberty?','Article 21','Article 21 protects life and personal liberty except according to procedure established by law.',['Article 14','Article 20','Article 22']],
  ['The minimum age to become a Lok Sabha member is what?','25 years','A Lok Sabha candidate must be at least 25 years old.',['18 years','21 years','30 years']],
  ['The minimum age to become a Rajya Sabha member is what?','30 years','A Rajya Sabha candidate must be at least 30 years old.',['21 years','25 years','35 years']],
  ['Which Article provides for the Attorney General of India?','Article 76','Article 76 provides for the Attorney General, the Union’s chief legal adviser.',['Article 72','Article 148','Article 165']],
  ['Which Article concerns the Union Public Service Commission?','Article 315','Article 315 provides for Public Service Commissions for the Union and states.',['Article 280','Article 324','Article 368']],
  ['Which body recommends measures to augment state resources for Panchayats?','State Finance Commission','State Finance Commissions review the financial position of Panchayats and municipalities.',['Election Commission of India','Union Finance Commission only','Inter-State Council']],
  ['The official language of the Union is dealt with in which Part?','Part XVII','Part XVII of the Constitution covers official language provisions.',['Part XV','Part XVI','Part XVIII']],
  ['Which amendment is known for adding the words “Socialist” and “Secular” to the Preamble?','42nd Amendment','The 42nd Amendment Act, 1976 added “Socialist” and “Secular” to the Preamble.',['24th Amendment','44th Amendment','52nd Amendment']]
 ],
 'Indian history': [
  ['Which Harappan site is especially known for its ancient dockyard?','Lothal','Lothal in present-day Gujarat is associated with a dockyard structure.',['Kalibangan','Ropar','Banawali']],
  ['The Great Bath was discovered at which Indus Valley site?','Mohenjo-daro','The Great Bath is a well-known structure at Mohenjo-daro.',['Harappa','Dholavira','Lothal']],
  ['Which Veda is the oldest?','Rigveda','The Rigveda is the earliest of the four Vedas.',['Samaveda','Yajurveda','Atharvaveda']],
  ['Who founded the Mauryan Empire?','Chandragupta Maurya','Chandragupta Maurya established the Mauryan Empire in the fourth century BCE.',['Ashoka','Bindusara','Pushyamitra Shunga']],
  ['Which ruler’s inscriptions describe the Kalinga War and its aftermath?','Ashoka','Ashoka’s edicts refer to the Kalinga conquest and his remorse afterward.',['Chandragupta Maurya','Harsha','Kanishka']],
  ['The Arthashastra is traditionally attributed to whom?','Kautilya','The Arthashastra is traditionally attributed to Kautilya, also known as Chanakya.',['Kalidasa','Banabhatta','Patanjali']],
  ['Which Gupta ruler is associated with the title Vikramaditya?','Chandragupta II','Chandragupta II is commonly identified with the title Vikramaditya.',['Samudragupta','Kumaragupta I','Skandagupta']],
  ['Who wrote the Allahabad Pillar inscription praising Samudragupta?','Harisena','Harisena composed the prashasti inscription for Samudragupta.',['Kalidasa','Banabhatta','Ravikirti']],
  ['The ancient university of Nalanda was in which present-day state?','Bihar','Nalanda is in present-day Bihar.',['Uttar Pradesh','Madhya Pradesh','Odisha']],
  ['Who founded the Delhi Sultanate’s Mamluk (Slave) dynasty?','Qutb al-Din Aibak','Qutb al-Din Aibak established the Mamluk dynasty in 1206.',['Iltutmish','Balban','Alauddin Khalji']],
  ['Who introduced market-control measures in the Delhi Sultanate?','Alauddin Khalji','Alauddin Khalji regulated prices and markets to support his military system.',['Iltutmish','Firoz Shah Tughlaq','Sikandar Lodi']],
  ['The Vijayanagara Empire was founded by which brothers?','Harihara and Bukka','Harihara and Bukka founded Vijayanagara in the fourteenth century.',['Krishnadevaraya and Achyuta','Pulakeshin and Vikramaditya','Rajaraja and Rajendra']],
  ['Who wrote the Telugu work Amuktamalyada?','Krishnadevaraya','The Vijayanagara ruler Krishnadevaraya wrote Amuktamalyada in Telugu.',['Harihara I','Bukka I','Devaraya II']],
  ['The First Battle of Panipat (1526) was fought between Babur and whom?','Ibrahim Lodi','Babur defeated Ibrahim Lodi at Panipat in 1526, founding Mughal rule in North India.',['Rana Sanga','Sher Shah Suri','Hemu']],
  ['Who founded the Mughal Empire in India?','Babur','Babur founded Mughal rule in India after his victory at Panipat in 1526.',['Akbar','Humayun','Sher Shah Suri']],
  ['Which Mughal emperor introduced the policy of Sulh-i-kul?','Akbar','Akbar promoted Sulh-i-kul, or universal peace, as a principle of governance.',['Babur','Aurangzeb','Jahangir']],
  ['Who built the Grand Trunk Road in its major medieval form?','Sher Shah Suri','Sher Shah Suri repaired and extended the route later known as the Grand Trunk Road.',['Akbar','Babur','Ibrahim Lodi']],
  ['The Battle of Haldighati (1576) was fought between Mughal forces and whose forces?','Maharana Pratap','Maharana Pratap fought Mughal forces led by Man Singh at Haldighati.',['Rana Sanga','Shivaji','Rana Kumbha']],
  ['Who founded the Maratha kingdom and was crowned at Raigad in 1674?','Shivaji','Shivaji was crowned Chhatrapati at Raigad in 1674.',['Sambhaji','Bajirao I','Balaji Vishwanath']],
  ['The Battle of Plassey was fought in which year?','1757','The Battle of Plassey in 1757 marked a major East India Company victory in Bengal.',['1764','1773','1857']],
  ['The Battle of Buxar was fought in which year?','1764','The Company defeated the combined forces at Buxar in 1764.',['1757','1772','1793']],
  ['Who introduced the Permanent Settlement in Bengal in 1793?','Lord Cornwallis','Cornwallis introduced the Permanent Settlement in Bengal in 1793.',['Warren Hastings','Lord Wellesley','Lord Dalhousie']],
  ['Who founded the Brahmo Sabha, later known as the Brahmo Samaj?','Raja Rammohan Roy','Raja Rammohan Roy founded the Brahmo Sabha in 1828.',['Swami Dayanand Saraswati','Ishwar Chandra Vidyasagar','Keshab Chandra Sen']],
  ['The Indian Rebellion of 1857 began at which place?','Meerut','The uprising began at Meerut in May 1857 and spread to other centres.',['Kanpur','Jhansi','Lucknow']],
  ['Who was the last Mughal emperor, associated with the 1857 revolt?','Bahadur Shah II','Bahadur Shah Zafar was the last Mughal emperor and a symbolic leader of the revolt.',['Akbar II','Shah Alam II','Jahandar Shah']],
  ['The Indian National Congress was founded in which year?','1885','The Indian National Congress was established in 1885.',['1875','1905','1919']],
  ['Who presided over the first session of the Indian National Congress?','Womesh Chandra Bonnerjee','W. C. Bonnerjee presided over the first Congress session in Bombay in 1885.',['Dadabhai Naoroji','A. O. Hume','Surendranath Banerjee']],
  ['The Partition of Bengal announced by Lord Curzon took effect in which year?','1905','The Bengal partition took effect in 1905 and helped spur the Swadeshi movement.',['1901','1909','1911']],
  ['The Muslim League was founded in 1906 at which city?','Dhaka','The All-India Muslim League was founded in Dhaka in 1906.',['Lahore','Karachi','Aligarh']],
  ['Who led the Home Rule League in western India alongside Annie Besant’s work?','Bal Gangadhar Tilak','Tilak organised a Home Rule League in western India in 1916.',['Gopal Krishna Gokhale','Lala Lajpat Rai','Bipin Chandra Pal']],
  ['The Jallianwala Bagh massacre occurred in which year?','1919','The massacre at Amritsar took place on 13 April 1919.',['1917','1920','1922']],
  ['The Non-Cooperation Movement was launched in which year?','1920','Gandhi launched the Non-Cooperation Movement in 1920.',['1917','1919','1930']],
  ['The Dandi March began in which year?','1930','Gandhi began the Salt March to Dandi in March 1930.',['1922','1927','1942']],
  ['The Poona Pact (1932) was signed between Gandhi and whom?','B. R. Ambedkar','The Poona Pact was agreed between Gandhi and Ambedkar on representation for the Depressed Classes.',['Jawaharlal Nehru','Subhas Chandra Bose','Sardar Patel']],
  ['Who founded the Forward Bloc in 1939?','Subhas Chandra Bose','Subhas Chandra Bose founded the Forward Bloc in 1939.',['Jawaharlal Nehru','C. Rajagopalachari','Bhagat Singh']],
  ['The Quit India Movement was launched in which year?','1942','The Congress launched the Quit India Movement in August 1942.',['1939','1940','1946']],
  ['The Cabinet Mission came to India in which year?','1946','The Cabinet Mission arrived in India in 1946 to discuss the transfer of power.',['1942','1945','1947']],
  ['Who was the first Governor-General of independent India?','Lord Mountbatten','Mountbatten served as the first Governor-General after independence; C. Rajagopalachari succeeded him.',['C. Rajagopalachari','Rajendra Prasad','Jawaharlal Nehru']],
  ['Who was the first Indian Governor-General of India?','C. Rajagopalachari','C. Rajagopalachari was the first Indian to hold the office of Governor-General.',['Lord Mountbatten','Sardar Patel','B. R. Ambedkar']],
  ['The Constitution of India was adopted on which date?','26 November 1949','The Constituent Assembly adopted the Constitution on 26 November 1949.',['15 August 1947','26 January 1950','2 October 1950']],
  ['The Constitution of India came into force on which date?','26 January 1950','The Constitution came into force on 26 January 1950, now observed as Republic Day.',['26 November 1949','15 August 1947','30 January 1950']]
 ],
 'Indian geography': [
  ['Which is the longest river that flows entirely within India?','Godavari','The Godavari is the longest river whose course lies entirely within India.',['Ganga','Narmada','Krishna']],
  ['Which river is often called the “Dakshin Ganga”?','Godavari','The Godavari is commonly called the Dakshin Ganga, or Ganga of the South.',['Kaveri','Tapi','Mahanadi']],
  ['The Narmada flows into which sea?','Arabian Sea','The Narmada flows westward through a rift valley into the Arabian Sea.',['Bay of Bengal','Indian Ocean south of Sri Lanka','Gulf of Mannar']],
  ['Which major Indian river flows through a rift valley between the Vindhya and Satpura ranges?','Narmada','The Narmada follows a rift valley between the Vindhya and Satpura ranges.',['Godavari','Ganga','Mahanadi']],
  ['Which is the highest peak located wholly within India?','Nanda Devi','Nanda Devi, in Uttarakhand, is the highest peak located entirely within India.',['Kangchenjunga','Anamudi','Kamet']],
  ['Anamudi, the highest peak of Peninsular India, is in which state?','Kerala','Anamudi is in the Western Ghats of Kerala.',['Tamil Nadu','Karnataka','Andhra Pradesh']],
  ['The Thar Desert lies mainly in which Indian state?','Rajasthan','Most of India’s Thar Desert lies in western Rajasthan.',['Gujarat','Punjab','Haryana']],
  ['Which is the largest state in India by area?','Rajasthan','Rajasthan is India’s largest state by geographical area.',['Madhya Pradesh','Maharashtra','Uttar Pradesh']],
  ['Which is the smallest Indian state by area?','Goa','Goa is the smallest state by area.',['Sikkim','Tripura','Mizoram']],
  ['Which is the most populous state in India according to the 2011 Census?','Uttar Pradesh','The 2011 Census recorded Uttar Pradesh as India’s most populous state.',['Maharashtra','Bihar','West Bengal']],
  ['The Western Ghats run roughly parallel to which coast?','Western coast of India','The Western Ghats run parallel to India’s western coast.',['Eastern coast','Northern border','Ganga plain']],
  ['Which mountain range is older: the Himalayas or the Aravallis?','Aravallis','The Aravallis are among the world’s oldest fold mountain systems and older than the Himalayas.',['Himalayas','Both formed at the same time','Eastern Ghats']],
  ['The Deccan Plateau is located mainly in which part of India?','Peninsular India','The Deccan Plateau occupies much of the southern peninsula.',['Himalayan north','Ganga-Brahmaputra delta','Thar Desert']],
  ['Black cotton soil is also known as what?','Regur soil','Regur, or black soil, retains moisture and is well suited to cotton cultivation.',['Bhangar soil','Laterite soil','Alluvial soil']],
  ['Which soil type is commonly formed under high temperature and heavy rainfall with intense leaching?','Laterite soil','Laterite soil develops under high rainfall and leaching in warm regions.',['Black soil','Desert soil','Mountain meadow soil']],
  ['The Sundarbans are located in the delta of which river system?','Ganga-Brahmaputra-Meghna','The Sundarbans occupy the extensive Ganga-Brahmaputra-Meghna delta.',['Godavari-Krishna','Narmada-Tapi','Mahanadi-Brahmani']],
  ['Which Indian state has the longest coastline?','Gujarat','Gujarat has the longest coastline among Indian states.',['Tamil Nadu','Andhra Pradesh','Maharashtra']],
  ['Which strait separates India’s Andaman Islands from Myanmar’s Coco Islands?','Coco Channel','The Coco Channel separates the northern Andaman Islands from Myanmar’s Coco Islands.',['Ten Degree Channel','Palk Strait','Duncan Passage']],
  ['The Ten Degree Channel separates which island groups?','Andaman and Nicobar','The Ten Degree Channel lies between the Andaman group and the Nicobar group.',['Lakshadweep and Maldives','Minicoy and Maldives','India and Sri Lanka']],
  ['Lakshadweep islands are mainly what type of islands?','Coral islands','Lakshadweep is an archipelago of coral atolls and reefs.',['Volcanic islands','River islands','Continental mountain islands']],
  ['Which Indian state receives much of its winter rain from the northeast monsoon?','Tamil Nadu','The northeast or retreating monsoon brings substantial rainfall to Tamil Nadu.',['Punjab','Rajasthan','Himachal Pradesh']],
  ['The southwest monsoon normally reaches Kerala around which month?','June','The southwest monsoon typically reaches Kerala in early June.',['January','March','October']],
  ['Which region of India receives very low rainfall and has a cold desert climate?','Ladakh','Ladakh lies in the rain shadow of the Himalayas and has a cold desert climate.',['Konkan coast','Brahmaputra valley','Malabar coast']],
  ['Which river is known as the Tsangpo in Tibet before entering India?','Brahmaputra','The Brahmaputra is called the Yarlung Tsangpo in Tibet.',['Indus','Sutlej','Teesta']],
  ['The Bhagirathi and Alaknanda meet at which place to form the Ganga?','Devprayag','The confluence of the Bhagirathi and Alaknanda at Devprayag is regarded as the beginning of the Ganga.',['Rudraprayag','Karnaprayag','Vishnuprayag']],
  ['Which Indian river is famous for forming an estuary rather than a large delta?','Narmada','The Narmada forms an estuary at the Gulf of Khambhat.',['Mahanadi','Godavari','Kaveri']],
  ['The Hirakud Dam is built on which river?','Mahanadi','Hirakud Dam is on the Mahanadi in Odisha.',['Godavari','Krishna','Tungabhadra']],
  ['The Sardar Sarovar Dam is on which river?','Narmada','Sardar Sarovar is a major dam on the Narmada River.',['Tapi','Sabarmati','Mahi']],
  ['Which pass connects Srinagar with Leh by road?','Zoji La','Zoji La lies on the route between Srinagar and Leh.',['Nathu La','Shipki La','Bomdi La']],
  ['Nathu La is a mountain pass in which state?','Sikkim','Nathu La is a pass in Sikkim on the India-China border.',['Arunachal Pradesh','Himachal Pradesh','Uttarakhand']],
  ['The Palghat Gap is in which mountain range?','Western Ghats','The Palghat Gap is a break in the Western Ghats between Kerala and Tamil Nadu.',['Eastern Ghats','Aravalli Range','Himalayas']],
  ['Which plateau is rich in mineral resources and lies in eastern India?','Chota Nagpur Plateau','The Chota Nagpur Plateau is an important mineral-rich region.',['Malwa Plateau','Meghalaya Plateau','Karnataka Plateau']],
  ['Which lake is the largest brackish-water lagoon in India?','Chilika Lake','Chilika in Odisha is India’s largest brackish-water lagoon.',['Wular Lake','Sambhar Lake','Pulicat Lake']],
  ['Which is the largest inland salt lake in India?','Sambhar Lake','Sambhar Lake in Rajasthan is India’s largest inland salt lake.',['Chilika Lake','Wular Lake','Loktak Lake']],
  ['Loktak Lake is located in which state?','Manipur','Loktak Lake, known for its phumdis, is in Manipur.',['Assam','Mizoram','Tripura']],
  ['Which Indian state is the leading producer of coffee?','Karnataka','Karnataka is India’s leading coffee-producing state.',['Punjab','Bihar','Haryana']],
  ['Tea cultivation in India is especially associated with which state?','Assam','Assam is a major tea-growing state, especially in the Brahmaputra valley.',['Rajasthan','Punjab','Goa']],
  ['The Coromandel Coast lies along which side of India?','Southeastern coast','The Coromandel Coast lies along southeastern India, mainly Tamil Nadu.',['Northwestern coast','Western Gujarat coast','Konkan coast']],
  ['Which river basin is the largest in India?','Ganga basin','The Ganga basin is the largest river basin in India.',['Godavari basin','Krishna basin','Narmada basin']],
  ['Which state has the largest forest area in India by recorded area?','Madhya Pradesh','Madhya Pradesh has the largest recorded forest area among Indian states.',['Kerala','Punjab','Goa']]
 ],
 'General science': [
  ['Which blood cells primarily carry oxygen?','Red blood cells','Red blood cells carry oxygen using haemoglobin.',['White blood cells','Platelets','Lymphocytes only']],
  ['Which component of blood helps in clotting?','Platelets','Platelets help form clots and limit blood loss.',['Red blood cells','Plasma proteins only','Neurons']],
  ['Which organ filters blood and produces urine?','Kidneys','The kidneys filter wastes from blood and produce urine.',['Liver','Lungs','Pancreas']],
  ['Which part of the plant absorbs most water from the soil?','Root hairs','Root hairs provide a large surface area for water and mineral absorption.',['Petals','Stem nodes','Leaf veins']],
  ['Photosynthesis releases which gas as a by-product?','Oxygen','Oxygen is released during photosynthesis when water molecules are split.',['Nitrogen','Carbon dioxide','Hydrogen']],
  ['Which vitamin is produced in skin with exposure to UVB light?','Vitamin D','UVB exposure enables the skin to synthesise vitamin D.',['Vitamin A','Vitamin C','Vitamin K']],
  ['Deficiency of vitamin C causes which disease?','Scurvy','Vitamin C deficiency causes scurvy.',['Rickets','Beriberi','Night blindness']],
  ['Which gland produces insulin?','Pancreas','The beta cells of the pancreas produce insulin.',['Thyroid','Adrenal gland','Pituitary']],
  ['Which part of the brain helps coordinate balance and movement?','Cerebellum','The cerebellum coordinates movement and balance.',['Medulla','Cerebrum only','Hypothalamus']],
  ['What is the functional unit of the kidney?','Nephron','A nephron filters blood and contributes to urine formation.',['Neuron','Alveolus','Villus']],
  ['Which gas is most abundant in Earth’s atmosphere?','Nitrogen','Nitrogen makes up about 78 percent of dry air.',['Oxygen','Carbon dioxide','Argon']],
  ['What is the SI unit of force?','Newton','The newton is the SI derived unit of force.',['Joule','Watt','Pascal']],
  ['What is the SI unit of power?','Watt','Power is measured in watts, equal to joules per second.',['Newton','Volt','Joule']],
  ['Which instrument measures electric current?','Ammeter','An ammeter measures electric current in a circuit.',['Voltmeter','Barometer','Hydrometer']],
  ['A convex lens can form which kind of image on a screen?','Real image','A convex lens can form a real image when the object is beyond its focal length.',['Only a virtual image','No image','An image only at infinity']],
  ['Sound cannot travel through which medium?','Vacuum','Sound requires a material medium and cannot propagate through a vacuum.',['Water','Steel','Air']],
  ['What happens to the boiling point of water at lower atmospheric pressure?','It decreases','Lower pressure allows water to boil at a lower temperature.',['It increases','It remains exactly 100°C','It becomes 0°C']],
  ['Which colour of visible light has the longest wavelength?','Red','Red light has the longest wavelength in the visible range.',['Violet','Blue','Green']],
  ['What is the approximate acceleration due to gravity near Earth’s surface?','9.8 m/s²','Near Earth’s surface, gravitational acceleration is approximately 9.8 metres per second squared.',['4.9 m/s²','15 m/s²','98 m/s²']],
  ['Which simple machine is used in a fixed pulley?','It changes the direction of force','An ideal fixed pulley changes force direction without multiplying its magnitude.',['It always doubles the force','It reduces the load to zero','It stores energy']],
  ['What is the chemical symbol for sodium?','Na','Sodium’s chemical symbol is Na, from the Latin name natrium.',['So','S','Sd']],
  ['A solution with pH below 7 is generally what?','Acidic','A pH below 7 indicates an acidic solution under standard conditions.',['Neutral','Basic','A metal']],
  ['Which gas turns limewater milky?','Carbon dioxide','Carbon dioxide forms insoluble calcium carbonate in limewater, making it appear milky.',['Oxygen','Hydrogen','Nitrogen']],
  ['Rusting of iron requires oxygen and what else?','Water or moisture','Rusting generally requires both oxygen and water.',['Helium','Pure nitrogen','Only sunlight']],
  ['Which particle has a negative electric charge?','Electron','An electron carries a negative elementary charge.',['Proton','Neutron','Alpha particle']],
  ['What is the atomic number of an element equal to?','Number of protons','Atomic number is the number of protons in the nucleus.',['Number of neutrons','Total nucleons','Number of electron shells']],
  ['Which gas is used by plants in photosynthesis?','Carbon dioxide','Plants take in carbon dioxide as a carbon source for photosynthesis.',['Oxygen','Hydrogen','Methane']],
  ['What is the main constituent of natural gas?','Methane','Methane is the principal component of natural gas.',['Ethane only','Carbon monoxide','Butane only']],
  ['Which metal is liquid at ordinary room temperature?','Mercury','Mercury is liquid at ordinary room temperature.',['Iron','Aluminium','Copper']],
  ['Which type of bond involves sharing electron pairs?','Covalent bond','Covalent bonds form when atoms share electron pairs.',['Ionic bond','Metallic bond only','Hydrogen bond only']],
  ['What is the process of a liquid changing to vapour below its boiling point?','Evaporation','Evaporation occurs at the surface of a liquid below its boiling point.',['Condensation','Freezing','Sublimation']],
  ['Which layer of the atmosphere contains most weather phenomena?','Troposphere','Most clouds and weather occur in the troposphere.',['Stratosphere','Mesosphere','Thermosphere']],
  ['What is the primary cause of the seasons on Earth?','Earth’s axial tilt as it orbits the Sun','Earth’s tilted axis changes the angle and duration of sunlight during its orbit.',['Earth-Sun distance alone','The Moon’s orbit','Daily rotation alone']],
  ['Which process converts water vapour into liquid droplets?','Condensation','Cooling water vapour can cause it to condense into liquid droplets.',['Evaporation','Sublimation','Melting']],
  ['What do decomposers do in an ecosystem?','Break down dead organic matter','Decomposers recycle nutrients by breaking down dead organisms and waste.',['Produce sunlight','Stop nutrient cycling','Create minerals from nothing']],
  ['Which organisms are known as primary producers in most ecosystems?','Green plants and algae','Plants and algae use photosynthesis to convert light energy into chemical energy.',['Carnivores','Fungi only','Top predators']],
  ['Which gas is a major human-caused greenhouse gas?','Carbon dioxide','Carbon dioxide from fossil-fuel use and land-use change is a major greenhouse gas.',['Neon','Helium','Argon']],
  ['Ozone in the stratosphere helps absorb which radiation?','Ultraviolet radiation','Stratospheric ozone absorbs much of the Sun’s harmful ultraviolet radiation.',['Radio waves','Visible green light only','Sound waves']],
  ['Which is an example of a renewable energy source?','Solar energy','Solar energy is replenished continuously by sunlight.',['Coal','Petroleum','Natural gas']],
  ['What is the basic structural and functional unit of life?','Cell','The cell is the basic structural and functional unit of living organisms.',['Atom','Organ','Tissue']]
 ]
};
for (const [topic, facts] of Object.entries(gk)) {
  facts.forEach(([prompt,correct,why,wrong],i)=>{
    const subject='General Knowledge';
    const variants=[`${prompt} Select the best answer.`,`Choose the correct statement: ${prompt}`,`For a CDS revision check: ${prompt}`];
    variants.forEach((stem,v)=>add(subject,topic,`Core recall · ${String(i+1).padStart(2,'0')}`,stem,correct,wrong,why,i*3+v));
  });
}

// Mathematics: 120 fresh numeric problems for each listed topic, generated from explicit formulas.
function math(topic, make){ for(let i=0;i<120;i++){ const q=make(i); add('Mathematics',topic,q.concept,q.prompt,q.answer,q.wrong,q.why,i); } }
function numChoices(ans,step=1){ return [ans+step,Math.max(0,ans-step),ans+step*2]; }
math('Arithmetic',i=>{
 const n=i%12, v=Math.floor(i/12), a=120+12*n+240*v, p=5+5*v;
 const cases=[
  ()=>{let x=(200+25*n)*(p/100);return ['Percentage','What is '+p+'% of '+(200+25*n)+'?',x,`Multiply by ${p}/100: ${200+25*n} × ${p}/100 = ${x}.`]},
  ()=>{let x=240+20*n;return ['Percentage change',`A quantity of ${x} increases by ${p}%. What is the new value?`,x*(100+p)/100,`Increase = ${x} × ${p}/100; add it to ${x}.`]},
  ()=>{let x=500+50*n;return ['Discount',`A marked price of ₹${x} is discounted by ${p}%. Find the sale price.`,x*(100-p)/100,`Sale price = ${x} × (100 − ${p})/100.`]},
  ()=>{let x=14+2*n+24*v,y=10+2*n;return ['Average',`Find the average of ${x}, ${x+2}, ${x+4}, ${x+6} and ${x+8}.`,x+4,`The five terms form an arithmetic sequence; its average is the middle term, ${x+4}.`]},
  ()=>{let x=6+n+12*v;return ['Fraction',`Calculate ${x}/(${x+2}) + 1/(${x+2}).`,(x+1)/(x+2),`The denominators match: (${x}+1)/(${x}+2) = ${(x+1)}/${x+2}.`]},
  ()=>{let x=12+2*n+24*v;return ['Ratio',`A number is divided in the ratio 3:5 and the smaller part is ${x}. Find the larger part.`,x*5/3,`One ratio part is ${x}/3; the larger part is 5 × ${x/3}.`]},
  ()=>{let x=9+n+12*v;return ['Divisibility',`What is the remainder when ${x*17+5} is divided by ${x}?`,5,`${x} × 17 leaves remainder 5.`]},
  ()=>{let x=15+n+12*v;return ['Unit conversion',`Convert ${x*100} centimetres to metres.`,x,`100 cm = 1 m, so ${x*100} cm = ${x} m.`]},
  ()=>{let x=5+n+12*v;return ['Square',`Evaluate ${x}² − (${x}-1)².`,2*x-1,`Using a² − b² = (a−b)(a+b): 1 × (${x}+${x-1}) = ${2*x-1}.`]},
  ()=>{let x=20+2*n+24*v;return ['Simple fraction',`What is 3/8 of ${x*8}?`,x*3,`One eighth is ${x}; three eighths is ${3*x}.`]},
  ()=>{let x=30+5*n+60*v;return ['Average speed',`A vehicle travels equal distances at ${x} km/h and ${x*2} km/h. What is its average speed?`,2*x*2/3,`For equal distances, average speed = 2ab/(a+b) = 2×${x}×${x*2}/${3*x} = ${2*x*2/3} km/h.`]},
  ()=>{let x=11+n+12*v;return ['Number properties',`The sum of three consecutive integers beginning with ${x} is what?`,3*x+3,`${x}+${x+1}+${x+2} = ${3*x+3}.`]}
 ];const [concept,prompt,answer,why]=cases[n]();return {concept,prompt,answer,wrong:numChoices(answer,Math.max(1,Math.round(Math.abs(answer)*.1))),why};
});
math('Ratio and proportion',i=>{let n=i%12,v=Math.floor(i/12),a=2+v,b=3+v+n%3,total=(a+b)*(8+n);const cases=[
 ()=>['Share in a ratio',`Divide ${total} in the ratio ${a}:${b}. What is the larger share?`,Math.max(a,b)*total/(a+b),`Total parts = ${a+b}; one part = ${total/(a+b)}; the larger share is ${Math.max(a,b)*total/(a+b)}.`],
 ()=>['Equivalent ratios',`If ${a}:${b} = x:${b*4}, find x.`,a*4,`Both terms are multiplied by 4, so x = ${a} × 4 = ${a*4}.`],
 ()=>['Direct proportion',`${a} notebooks cost ₹${a*18}. At the same rate, what do ${a+3} notebooks cost?`,(a+3)*18,`Unit price = ${a*18}/${a} = ₹18; total = ${a+3} × 18.`],
 ()=>['Find a ratio term',`The ratio of A to B is ${a}:${b}. If A is ${a*7}, find B.`,b*7,`One part is ${a*7}/${a} = 7, so B = ${b} × 7.`],
 ()=>['Proportion',`If ${a} workers complete a fixed task in ${b*6} days, how many days will ${a*2} workers take at the same rate?`,b*3,`Worker-days remain constant: ${a} × ${b*6} = ${a*2} × days, so days = ${b*3}.`],
 ()=>['Mixture ratio',`A mixture has juice and water in ratio ${a}:${b}. If it contains ${a*5} litres of juice, how much water is there?`,b*5,`One part is ${a*5}/${a} = 5 litres; water is ${b} × 5.`],
 ()=>['Compound ratio',`Find the compound ratio of ${a}:${b} and ${b}:${a+1}.`,`${a}:${a+1}`,'Multiply antecedents and consequents: '+a+'×'+b+':'+b+'×'+(a+1)+' = '+a+':'+(a+1)+'.'],
 ()=>['Fourth proportional',`Find the fourth proportional to ${a}, ${b}, ${a*3}.`,b*3,`${a}:${b} = ${a*3}:x, so x = ${b} × 3 = ${b*3}.`],
 ()=>['Mean proportional',`Find the positive mean proportional between ${a*a} and ${b*b}.`,a*b,`Mean proportional = √(${a*a} × ${b*b}) = ${a*b}.`],
 ()=>['Ratio of ages',`Two ages are in ratio ${a}:${b}. Their sum is ${(a+b)*9}. What is the older age?`,Math.max(a,b)*9,`One part is ${(a+b)*9}/${a+b} = 9; the older age is ${Math.max(a,b)} × 9.`],
 ()=>['Scale',`On a map, 1 cm represents  ${a*10} km. What distance does ${b} cm represent?`,a*10*b,`Distance = ${a*10} × ${b} = ${a*10*b} km.`],
 ()=>['Proportional change',`A quantity varies directly with ${a}. If it equals ${a*7} when the factor is ${a}, what is it when the factor is ${b}?`,b*7,`The constant of proportionality is ${a*7}/${a} = 7; at ${b}, the value is ${b*7}.`]
 ];const [concept,prompt,answer,why]=cases[n]();return {concept,prompt,answer,why,wrong: typeof answer==='number'?numChoices(answer,Math.max(1,Math.round(Math.abs(answer)*.12))):[`${a+1}:${b+1}`,`${a}:${b+1}`,`${b}:${a}`]};});
math('Profit and loss',i=>{let n=i%12,v=Math.floor(i/12),c=400+50*n+v*6000,p=5+5*((n+v)%8),cases=[
 ['Profit percent',`An article bought for ₹${c} is sold for ₹${c+c*p/100}. Find the profit percent.`,p,`Profit = ₹${c*p/100}; profit percent = ${c*p/100}/${c} × 100 = ${p}%.`],
 ['Selling price',`A trader buys an item for ₹${c} and makes ${p}% profit. Find the selling price.`,c*(100+p)/100,`Selling price = cost × (100 + profit percent)/100 = ₹${c*(100+p)/100}.`],
 ['Loss percent',`An item costing ₹${c} sells for ₹${c-c*p/100}. What is the loss percent?`,p,`Loss = ₹${c*p/100}; loss percent = loss/cost × 100 = ${p}%.`],
 ['Cost price',`An item is sold for ₹${c} at a ${p}% profit. Find its cost price.`,c*100/(100+p),`Cost price = selling price × 100/(100 + ${p}) = ₹${c*100/(100+p)}.`],
 ['Discount',`A ₹${c} item is discounted by ${p}%. What is the sale price?`,c*(100-p)/100,`Discount = ₹${c*p/100}; sale price = ₹${c*(100-p)/100}.`],
 ['Marked price',`After a ${p}% discount, a customer pays ₹${c}. What was the marked price?`,c*100/(100-p),`Paid price is ${100-p}% of marked price, so marked price = ${c}×100/${100-p}.`],
 ['Successive discounts',`An item marked ₹${c} receives two discounts of 10% and 10%. Find the final price.`,c*.81,`After each discount: ${c} × 0.9 × 0.9 = ₹${c*.81}.`],
 ['Profit amount',`An item costs ₹${c} and is sold at ${p}% profit. Find the profit amount.`,c*p/100,`Profit = ${c} × ${p}/100 = ₹${c*p/100}.`],
 ['Loss selling price',`A trader paid ₹${c} and sold at a ${p}% loss. Find the selling price.`,c*(100-p)/100,`Selling price = ${c} × (100 − ${p})/100 = ₹${c*(100-p)/100}.`],
 ['Break-even',`An article costs ₹${c}. At what selling price is there neither profit nor loss?`,c,`Break-even selling price equals cost price: ₹${c}.`],
 ['Profit from two items',`Two items each cost ₹${c}. One is sold at ${p}% profit and one at ${p}% loss. What is the net result?`,0,`Equal cost prices with equal profit and loss percentages cancel: net result ₹0.`],
 ['Profit percent from amounts',`Cost is ₹${c} and profit is ₹${c*p/100}. Find the profit percentage.`,p,`Profit percent = ${c*p/100}/${c} × 100 = ${p}%.`]
 ][n];return {concept:cases[0],prompt:cases[1],answer:cases[2],why:cases[3],wrong:numChoices(cases[2],Math.max(1,Math.round(Math.abs(cases[2])*.08)))};});
math('Time and work',i=>{let n=i%12,v=Math.floor(i/12),a=6+n+v*12,b=12+n*2+v*24,c=a+b;const cases=[
 ['Combined work',`A can finish a task in ${a} days and B in ${b} days. How many days do they need working together?`,a*b/(a+b),`Combined rate = 1/${a} + 1/${b} = ${a+b}/${a*b}; time = ${a*b}/${a+b} days.`],
 ['Work completed',`A completes a job in ${a} days. What fraction does A complete in ${Math.max(1,Math.floor(a/2))} days?`,`${Math.max(1,Math.floor(a/2))}/${a}`,`Rate is 1/${a} per day; in ${Math.max(1,Math.floor(a/2))} days the fraction is ${Math.max(1,Math.floor(a/2))}/${a}.`],
 ['Time from rate',`${a} workers complete a task in ${b} days. At the same rate, how long will ${a*2} workers take?`,b/2,`Total work = ${a} × ${b} worker-days. At ${a*2} workers, time = ${b}/2 = ${b/2} days.`],
 ['Work together',`A can do a job in ${a} days and B in ${a*2} days. In how many days can they do it together?`,2*a/3,`Rates add: 1/${a} + 1/${a*2} = 3/${a*2}; time = ${a*2}/3.`],
 ['Remaining work',`A completes 1/${a} of a task each day. How much remains after ${Math.max(1,a-2)} days?`,`${2}/${a}`,`Completed = ${a-2}/${a}; remaining = 1 − ${a-2}/${a} = 2/${a}.`],
 ['Workers needed',`${a} workers finish a job in ${b} days. How many workers are needed to finish in ${a} days?`,a*b/a,`Workers × days is constant: ${a} × ${b} / ${a} = ${b} workers.`],
 ['Pipe and tank',`A pipe fills a tank in ${a} hours and a drain empties it in ${a*2} hours. How long to fill with both open?`,a*2,`Net rate = 1/${a} − 1/${a*2} = 1/${a*2}; time = ${a*2} hours.`],
 ['Work rate',`A team completes ${a*3} identical units in ${a} hours. How many units per hour?`,3,`Rate = ${a*3}/${a} = 3 units per hour.`],
 ['One leaves',`A and B together finish in ${a} days. A alone finishes in ${a*2} days. How long would B alone take?`,a*2,`B rate = 1/${a} − 1/${a*2} = 1/${a*2}; time = ${a*2} days.`],
 ['Work units',`${a} people work ${b} days at ${c} units each per day. How many work units are completed?`,a*b*c,`Total = people × days × rate = ${a} × ${b} × ${c} = ${a*b*c}.`],
 ['Efficiency',`A finishes a job in ${a} days and B in ${b} days. Whose daily rate is greater?`,'A',`A’s rate is 1/${a}, which is greater than B’s 1/${b} because ${a} < ${b}.`,[`B`,`They have equal rates`,`Cannot be determined`]],
 ['Time change',`A job takes ${b} days with ${a} workers. If workers are reduced to ${a/2}, how many days will it take?`,b*2,`Half as many workers take twice as long: ${b} × 2 = ${b*2} days.`]
 ];const [concept,prompt,answer,why,override]=cases[n];return {concept,prompt,answer,why,wrong:override||(typeof answer==='number'?numChoices(answer,Math.max(1,Math.round(Math.abs(answer)*.1))):['B','C','D'])};});
math('Simple interest',i=>{let n=i%12,v=Math.floor(i/12),p=1000+500*n+v*12000,r=4+2*((n+v)%6),t=1+(n+v)%5;const cases=[
 ['Simple interest',`Find the simple interest on ₹${p} at ${r}% per annum for ${t} years.`,p*r*t/100,`SI = PRT/100 = ${p}×${r}×${t}/100 = ₹${p*r*t/100}.`],
 ['Amount',`Find the total amount on ₹${p} at ${r}% simple interest for ${t} years.`,p+p*r*t/100,`Interest is ₹${p*r*t/100}; amount = principal + interest = ₹${p+p*r*t/100}.`],
 ['Rate',`₹${p} earns ₹${p*r*t/100} simple interest in ${t} years. Find the annual rate.`,r,`R = SI×100/(P×T) = ${p*r*t/100}×100/(${p}×${t}) = ${r}%.`],
 ['Time',`At ${r}% simple interest, how many years does ₹${p} need to earn ₹${p*r*t/100}?`,t,`T = SI×100/(P×R) = ${p*r*t/100}×100/(${p}×${r}) = ${t} years.`],
 ['Principal',`At ${r}% simple interest for ${t} years, the interest is ₹${p*r*t/100}. Find the principal.`,p,`P = SI×100/(R×T) = ${p*r*t/100}×100/(${r}×${t}) = ₹${p}.`],
 ['Interest for months',`Find simple interest on ₹${p} at ${r}% per annum for ${t*6} months.`,p*r*t/200,`${t*6} months = ${t/2} years; SI = ${p}×${r}×${t/2}/100 = ₹${p*r*t/200}.`],
 ['Amount after years',`₹${p} is invested at ${r}% simple interest for ${t} years. What is the amount?`,p*(100+r*t)/100,`Amount = P(1 + RT/100) = ${p}×(1+${r*t}/100) = ₹${p*(100+r*t)/100}.`],
 ['Interest per year',`How much simple interest per year does ₹${p} earn at ${r}%?`,p*r/100,`Annual interest = ${p}×${r}/100 = ₹${p*r/100}.`],
 ['Rate from amount',`A principal of ₹${p} becomes ₹${p+p*r*t/100} in ${t} years at simple interest. Find the annual rate.`,r,`Interest = ₹${p*r*t/100}; R = SI×100/(P×T) = ${r}%.`],
 ['Compare interest',`Which earns more simple interest over ${t} years: ₹${p} at ${r}% or ₹${p*2} at ${r/2}%?`,'They earn the same',`Both have P×R equal: ${p}×${r} = ${p*2}×${r/2}; with equal time their interest is equal.`, ['The first earns more','The second earns more','Neither earns interest']],
 ['Interest fraction',`At ${r}% simple interest per year, what fraction of principal is earned in ${t} years?`,`${r*t}/100`,`SI/P = RT/100 = ${r}×${t}/100 = ${r*t}/100.`,['1/2','1/4','1/10']],
 ['Principal from amount',`At ${r}% simple interest for ${t} years, amount is ₹${p+p*r*t/100}. Find the principal.`,p,`Amount = P(1 + RT/100); divide by 1 + ${r*t}/100 to get ₹${p}.`]
 ][n];return {concept:cases[0],prompt:cases[1],answer:cases[2],why:cases[3],wrong:Array.isArray(cases[4])?cases[4]:numChoices(cases[2],Math.max(1,Math.round(Math.abs(cases[2])*.1)))};});
math('Speed, time and distance',i=>{let n=i%12,v=Math.floor(i/12),s=30+5*n+v*60,t=2+(n+v)%6,d=s*t;const cases=[
 ['Distance',`A vehicle travels at ${s} km/h for ${t} hours. How far does it travel?`,d,`Distance = speed × time = ${s} × ${t} = ${d} km.`],
 ['Time',`How long does a vehicle at ${s} km/h take to cover ${d} km?`,t,`Time = distance/speed = ${d}/${s} = ${t} hours.`],
 ['Speed',`A vehicle covers ${d} km in ${t} hours. Find its average speed.`,s,`Speed = distance/time = ${d}/${t} = ${s} km/h.`],
 ['Unit conversion',`Convert ${s*18/5} km/h to metres per second.`,s,`Multiply km/h by 5/18: ${s*18/5} × 5/18 = ${s} m/s.`],
 ['Relative speed',`Two vehicles travel in opposite directions at ${s} km/h and ${s/2} km/h. What is their relative speed?`,s*1.5,`Opposite-direction speeds add: ${s} + ${s/2} = ${s*1.5} km/h.`],
 ['Same direction',`Two vehicles travel in the same direction at ${s} km/h and ${s/2} km/h. What is the faster vehicle’s relative speed?`,s/2,`Same-direction relative speed is the difference: ${s} − ${s/2} = ${s/2} km/h.`],
 ['Train and pole',`A ${s*4} m train moves at ${s*18/5} km/h. How long does it take to pass a pole?`,4,`Speed = ${s} m/s. Time = train length/speed = ${s*4}/${s} = 4 seconds.`],
 ['Average speed',`A driver travels equal distances at ${s} km/h and ${s*2} km/h. Find average speed.`,s*4/3,`For equal distances, average = 2ab/(a+b) = ${s*4/3} km/h.`],
 ['Walking distance',`A person walks at ${s/5} km/h for ${t*5} hours. Find the distance.`,s*t,`Distance = ${s/5} × ${t*5} = ${s*t} km.`],
 ['Minutes to hours',`A car covers ${s*2} km in ${2*60} minutes. Find its speed in km/h.`,s,`${2*60} minutes = 2 hours; speed = ${s*2}/2 = ${s} km/h.`],
 ['Catch-up',`A runner moves at ${s} km/h. Another starts 1 hour later at ${s*2} km/h. How long after the second starts to catch up?`,1,`The first gains ${s} km; relative speed is ${s} km/h, so catch-up time is 1 hour.`],
 ['Distance conversion',`Convert ${d} kilometres to metres.`,d*1000,`1 km = 1,000 m, so ${d} km = ${d*1000} m.`]
 ];const [concept,prompt,answer,why]=cases[n];return {concept,prompt,answer,why,wrong:typeof answer==='number'?numChoices(answer,Math.max(1,Math.round(Math.abs(answer)*.1))):['The first vehicle','Both reach together','Not enough information']};});

// Keep only the intended 120 questions for each topic; math generators produce exactly 120.
const base = [
 ...JSON.parse(await readFile(new URL('../content/practice-questions.json', import.meta.url),'utf8')),
 ...JSON.parse(await readFile(new URL('../content/expanded-practice-questions.json', import.meta.url),'utf8'))
];
const totals=new Map();
for(const q of base) totals.set(`${q.subject}|${q.topic}`,(totals.get(`${q.subject}|${q.topic}`)||0)+1);
const promptSet=new Set(base.map((q)=>`${q.subject}|${q.topic}|${String(q.prompt??q.q??'').trim().toLocaleLowerCase()}`));
const filtered=[];
const kept=new Map();
for(const q of output){
 const key=`${q.subject}|${q.topic}`;const target=200-(totals.get(key)||0);const n=kept.get(key)||0;
 if(n<target){const promptKey=`${q.subject}|${q.topic}|${q.prompt.trim().toLocaleLowerCase()}`;if(promptSet.has(promptKey))throw new Error(`Duplicate question prompt: ${q.subject} / ${q.topic} / ${q.prompt}`);promptSet.add(promptKey);filtered.push(q);kept.set(key,n+1);}
}
const finalCounts={};for(const q of [...base,...filtered]) finalCounts[`${q.subject} | ${q.topic}`]=(finalCounts[`${q.subject} | ${q.topic}`]||0)+1;
const expectedTopics=14;
for(const [key,count] of Object.entries(finalCounts)) if(count<200) throw new Error(`${key} only has ${count} questions`);
if(Object.keys(finalCounts).length!==expectedTopics) throw new Error(`Expected ${expectedTopics} topics, found ${Object.keys(finalCounts).length}`);
for(const q of filtered)if(q.options.length!==4||new Set(q.options).size!==4||q.answer<0||q.answer>3||!q.explanation)throw new Error(`Invalid question data: ${q.id}`);
await writeFile(new URL('../content/advanced-practice-questions.json', import.meta.url),JSON.stringify(filtered,null,2)+'\n');
console.log(`Wrote ${filtered.length} additional questions; ${Object.values(finalCounts).reduce((a,b)=>a+b,0)} total across ${expectedTopics} topics.`);
console.log(Object.entries(finalCounts).map(([k,v])=>`${k}: ${v}`).join('\n'));
