import { readFile, writeFile } from 'node:fs/promises';

const out=[];
const used=new Set();
function push(subject,topic,concept,prompt,options,answer,explanation){
  const id='x-'+topic.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-'+String((out.filter(x=>x.subject===subject&&x.topic===topic).length)+1).padStart(3,'0');
  if(used.has(id))throw Error('duplicate id '+id);used.add(id);
  out.push({id,subject,topic,concept,prompt,options,answer,explanation,difficulty:out.length%7===0?'Challenge':'Core'});
}
function choose(answer,decoys,n){
  const choices=[answer];
  for(const d of decoys){if(String(d)!==String(answer)&&!choices.includes(String(d)))choices.push(String(d));if(choices.length===4)break;}
  while(choices.length<4)choices.push('None of these');
  const pos=n%4; const rotated=choices.slice(pos).concat(choices.slice(0,pos));
  return {options:rotated,answer:rotated.indexOf(String(answer))};
}
function addChoice(subject,topic,concept,prompt,answer,decoys,explanation,n){
  const c=choose(String(answer),decoys.map(String),n);push(subject,topic,concept,prompt,c.options,c.answer,explanation);
}

// Vocabulary: each headword produces a synonym and antonym question.
const vocab=[
['abate','diminish','intensify'],['admonish','reprimand','praise'],['arduous','difficult','easy'],['benevolent','charitable','unkind'],['candid','frank','evasive'],
['concise','brief','lengthy'],['diligent','industrious','careless'],['elated','jubilant','dejected'],['emulate','imitate','differ'],['frugal','thrifty','wasteful'],
['futile','useless','effective'],['genuine','authentic','false'],['hostile','antagonistic','friendly'],['imminent','impending','distant'],['lucid','clear','confusing'],
['meticulous','careful','careless'],['obsolete','outdated','modern'],['ominous','threatening','reassuring'],['prudent','wise','reckless'],['resilient','tough','fragile'],
['robust','strong','weak'],['scarce','rare','abundant'],['serene','calm','agitated'],['subtle','delicate','obvious'],['tenacious','persistent','yielding'],
['trivial','insignificant','important'],['vacant','empty','occupied'],['wary','cautious','trusting'],['zealous','enthusiastic','indifferent'],['appease','pacify','provoke'],
['condemn','denounce','commend'],['conceal','hide','reveal'],['reluctant','unwilling','eager'],['profound','deep','shallow'],['novice','beginner','expert'],
['augment','increase','reduce'],['coherent','logical','incoherent'],['dormant','inactive','active'],['eminent','distinguished','obscure'],['impartial','unbiased','prejudiced']
];
const syns=vocab.map(x=>x[1]),ants=vocab.map(x=>x[2]);
vocab.forEach((x,i)=>{
  const sd=syns.filter((_,j)=>j!==i),ad=ants.filter((_,j)=>j!==i);
  addChoice('English','Vocabulary','Synonyms', 'Choose the word closest in meaning to “'+x[0]+'”.',x[1],sd,'“'+x[0]+'” means “'+x[1]+'”.',i);
  addChoice('English','Vocabulary','Antonyms', 'Choose the word opposite in meaning to “'+x[0]+'”.',x[2],ad,'“'+x[2]+'” is the opposite of “'+x[0]+'”.',i+1);
});

// Grammar: short original items covering agreement, tense, articles, prepositions, modifiers and usage.
const grammar=[
['Neither of the officers ___ absent today.',['are','were','is','have been'],2,'“Neither” is singular here and takes “is”.'],
['The captain, along with the cadets, ___ the briefing.',['attend','attends','have attended','were attending'],1,'The subject is singular “captain”; the intervening phrase does not change agreement.'],
['By the time we arrived, the parade ___.',['begins','has begun','had begun','will begin'],2,'The earlier past action takes the past perfect.'],
['She has served in the unit ___ 2022.',['for','since','from','during'],1,'Use “since” with a starting point in time.'],
['He is ___ honest and disciplined candidate.',['a','an','the','no article'],1,'“Honest” begins with a vowel sound, so use “an”.'],
['The report was prepared ___ the committee.',['by','with','from','at'],0,'The agent of a passive action is introduced by “by”.'],
['Each of these plans ___ a clear objective.',['have','has','are having','were having'],1,'“Each” is singular and takes “has”.'],
['If I ___ the instruction earlier, I would have acted differently.',['know','knew','had known','have known'],2,'A hypothetical past condition uses “had known”.'],
['The cadets were asked to fall ___ in two rows.',['on','in','over','through'],1,'“Fall in” is the command to form a line or group.'],
['Choose the correct sentence.',['She is senior than me.','She is senior to me.','She is senior from me.','She is senior with me.'],1,'“Senior” is followed by “to”, not “than”.'],
['The equipment ___ stored in the secure room.',['are','were','is','have'],2,'“Equipment” is an uncountable singular noun.'],
['The instructor gave the task to Riya and ___.',['I','me','myself','mine'],1,'Use the object pronoun “me” after the preposition “to”.'],
['No sooner had the signal sounded ___ the team moved.',['when','then','than','while'],2,'The correlative structure is “no sooner … than”.'],
['The candidate answered the question ___.',['confident','confidence','confidently','more confident'],2,'An adverb is needed to modify “answered”.'],
['There is ___ water in the bottle than we need.',['fewer','less','few','many'],1,'Use “less” with an uncountable noun such as water.'],
['The team ___ completed its inspection.',['have','has','are','were'],1,'A collective team acting as one unit takes a singular verb in this sentence.'],
['I prefer reading ___ watching television.',['than','over','to','from'],2,'The standard construction is “prefer X to Y”.'],
['The officer asked where the documents ___.',['are','were','will be','have'],1,'In reported speech after “asked”, backshift “are” to “were”.'],
['This is the route ___ we used yesterday.',['who','whose','which','whom'],2,'“Which” refers to the route, a thing.'],
['The meeting was postponed ___ heavy rain.',['because','owing to','although','unless'],1,'“Owing to” is followed by a noun phrase.'],
['One of the cadets ___ selected for the exchange.',['were','have been','was','are'],2,'The subject head “one” is singular.'],
['The instructions are different ___ those in the manual.',['than','to','from','with'],2,'“Different” is commonly followed by “from”.'],
['Hardly had the doors opened ___ the crowd entered.',['than','when','then','as'],1,'Use “hardly … when”.'],
['The news ___ encouraging.',['are','were','is','have been'],2,'“News” is grammatically singular.'],
['The cadet was accused ___ breaking the rule.',['for','with','of','by'],2,'The verb “accuse” takes “of”.'],
['The vehicle has been ___ for inspection.',['station','stationing','stationed','stations'],2,'The passive form requires the past participle “stationed”.'],
['A number of applicants ___ waiting outside.',['is','was','are','has'],2,'“A number of” takes a plural verb.'],
['The number of applicants ___ increased this year.',['have','has','are','were'],1,'“The number” is singular.'],
['The commander insisted that every recruit ___ on time.',['arrives','arrive','arrived','will arrive'],1,'After “insisted that” expressing a demand, use the base form.'],
['Choose the correctly punctuated sentence.',['Lets eat, cadets.','Let’s eat, cadets.','Lets eat cadets.','Let’s eat cadets.'],1,'The apostrophe marks “let us”; the comma addresses the cadets.'],
['The more carefully you plan, the ___ the execution becomes.',['good','better','best','well'],1,'Use the comparative pattern “the more … the better”.'],
['The patrol returned ___ than expected.',['early','earlier','earliest','more early'],1,'“Earlier” is the comparative adverb.'],
['He did not know ___ the store was open.',['weather','whether','wether','where'],1,'“Whether” introduces an indirect choice or uncertainty.'],
['The principal as well as the teachers ___ present.',['were','are','was','have'],2,'With “as well as”, the verb agrees with the first subject, “principal”.'],
['The parcel is addressed ___ the Commandant.',['for','to','at','with'],1,'A letter or parcel is addressed “to” someone.'],
['The cadets have been training ___ six months.',['since','from','for','by'],2,'Use “for” with a duration.'],
['Unless you ___ now, you will miss the bus.',['left','leave','will leave','had left'],1,'In a future conditional clause, use the present simple after “unless”.'],
['The report contains ___ errors than the first draft.',['less','little','fewer','fewest'],2,'Use “fewer” with countable plural nouns.'],
['She speaks English ___ than her brother.',['fluent','more fluently','most fluent','fluency'],1,'The verb “speaks” is modified by the adverbial comparative “more fluently”.'],
['The guard prevented the visitors ___ entering the restricted area.',['to','from','for','by'],1,'The construction is “prevent someone from doing something”.'],
['Neither the map nor the compass ___ damaged.',['were','are','have been','was'],3,'With “neither … nor”, the verb agrees with the nearer singular subject “compass”.'],
['He is one of the players who ___ selected for the final.',['was','is','were','has'],2,'“Who” refers to the plural “players”, so use “were”.'],
['The committee members ___ divided in their opinions.',['is','are','has','was'],1,'The plural subject “members” takes “are”.'],
['I look forward to ___ from you.',['hear','heard','hearing','have heard'],2,'The “to” in “look forward to” is a preposition, followed by a gerund.'],
['The soldier was tired, ___ he continued the march.',['because','yet','unless','therefore'],1,'“Yet” expresses contrast between tiredness and continuing.'],
['This matter is between you and ___.',['I','myself','me','mine'],2,'A preposition takes the object pronoun “me”.'],
['The match was called ___ because of the storm.',['off','out','up','down'],0,'“Called off” means cancelled.'],
['The cadet is capable ___ leading the group.',['to','for','of','with'],2,'The adjective “capable” takes the preposition “of”.'],
['Choose the correct indirect speech: He said, “I am ready.”',['He said that I am ready.','He said that he was ready.','He says that he was ready.','He said he is ready yesterday.'],1,'In reported speech, “I am” changes to “he was” in this past reporting context.'],
['The road was too narrow ___ two vehicles to pass.',['for','to','with','by'],0,'The structure is “too + adjective + for + noun + to-infinitive”.']
];
grammar.forEach((x,i)=>push('English','Grammar','Grammar and usage',x[0],x[1],x[2],x[3]));

// Sentence completion uses a distinct context for each tested word.
const completion=[
['The medic remained ___ while treating the injured cadet.','composed',['careless','agitated','reckless'],'“Composed” means calm and self-controlled.'],
['The team had to ___ its route after the bridge was closed.','alter',['preserve','ignore','repeat'],'“Alter” means change.'],
['The brief was so ___ that everyone understood the plan.','lucid',['obscure','lengthy','uncertain'],'“Lucid” means clear and easy to understand.'],
['A ___ inspection can reveal a small defect before it becomes serious.','thorough',['hasty','partial','casual'],'“Thorough” means complete and careful.'],
['The commander praised the cadet for a ___ response under pressure.','prompt',['delayed','reluctant','hesitant'],'“Prompt” means immediate or quick.'],
['The team made a ___ effort to conserve water during the trek.','conscious',['random','wasteful','careless'],'A conscious effort is deliberate and intentional.'],
['The instructions were ___, so the recruits followed the wrong route.','ambiguous',['precise','explicit','unmistakable'],'“Ambiguous” means open to more than one interpretation.'],
['The rescued hikers were ___ after the long climb.','exhausted',['refreshed','energetic','rested'],'“Exhausted” means extremely tired.'],
['The new evidence helped to ___ the earlier estimate.','revise',['confirm','retain','repeat'],'“Revise” means reconsider and change.'],
['The engineer proposed a ___ solution that used fewer parts.','practical',['impossible','ornate','theoretical'],'“Practical” means suitable for real use.'],
['The sentry stayed ___ throughout the night watch.','vigilant',['distracted','sleepy','indifferent'],'“Vigilant” means watchful and alert.'],
['The group reached a ___ decision after discussing every option.','unanimous',['divided','temporary','uncertain'],'“Unanimous” means agreed by everyone.'],
['The officer gave a ___ account of the incident without adding opinion.','factual',['fictional','emotional','speculative'],'“Factual” means based on facts.'],
['The warning proved ___; no storm reached the area.','unfounded',['accurate','timely','credible'],'“Unfounded” means not supported by evidence.'],
['The route was ___ by fallen trees after the storm.','blocked',['widened','cleared','marked'],'“Blocked” means obstructed.'],
['A calm explanation can ___ tension during a disagreement.','reduce',['aggravate','prolong','create'],'“Reduce” means make less.'],
['The candidate gave a ___ answer that addressed the question directly.','relevant',['remote','unrelated','incomplete'],'“Relevant” means closely connected to the subject.'],
['The young officer showed ___ by accepting responsibility for the mistake.','integrity',['vanity','hesitation','hostility'],'“Integrity” is honesty and strong moral principle.'],
['Because the data were incomplete, the conclusion remained ___.','tentative',['certain','final','conclusive'],'“Tentative” means not yet definite.'],
['The supplies were divided ___ among the three teams.','equally',['unevenly','randomly','rarely'],'“Equally” means in the same amount for each.'],
['The driver chose a ___ speed on the wet road.','moderate',['excessive','reckless','extreme'],'“Moderate” means neither too high nor too low.'],
['The recruit asked for ___ before attempting the unfamiliar procedure.','guidance',['opposition','silence','delay'],'“Guidance” is advice or direction.'],
['The revised schedule is more ___ with the available resources.','compatible',['hostile','unrelated','contrary'],'“Compatible” means able to work together without conflict.'],
['The forest patrol recorded a ___ decline in illegal activity.','marked',['imaginary','negligible','hidden'],'“Marked” means clear or noticeable.'],
['The spokesperson gave a ___ reply and avoided the central issue.','evasive',['direct','candid','explicit'],'“Evasive” means avoiding a direct answer.'],
['The bridge remained ___ despite the heavy rainfall.','intact',['damaged','unstable','collapsed'],'“Intact” means whole and undamaged.'],
['The crew worked ___ to complete the repair before sunset.','steadily',['sporadically','reluctantly','carelessly'],'“Steadily” means in a regular, continuous way.'],
['The proposal was rejected because its cost was ___.','prohibitive',['trivial','affordable','modest'],'“Prohibitive” means so high that it prevents action.'],
['The instructor asked the class to ___ the key steps in order.','summarise',['contradict','conceal','complicate'],'“Summarise” means state the main points briefly.'],
['The witness gave a ___ description that helped identify the vehicle.','precise',['vague','unrelated','inaccurate'],'“Precise” means exact and accurate.'],
['The rescue team acted with ___, reaching the site within minutes.','urgency',['complacency','indifference','leisure'],'“Urgency” means a need for immediate action.'],
['The unit adopted a ___ approach, checking each item twice.','systematic',['random','casual','disordered'],'“Systematic” means following an organised method.'],
['The cadet was ___ to volunteer for the difficult assignment.','willing',['averse','unable','reluctant'],'“Willing” means ready to do something.'],
['A ___ supply of fuel forced the convoy to shorten its route.','limited',['endless','excessive','abundant'],'“Limited” means restricted in amount.'],
['The officer asked the team to ___ the figures before submission.','verify',['assume','discard','distort'],'“Verify” means check that something is accurate.'],
['The second explanation was ___ than the first because it included an example.','clearer',['vaguer','longer','weaker'],'“Clearer” means easier to understand.'],
['The team remained ___ despite setbacks during the exercise.','resolute',['wavering','indifferent','uncertain'],'“Resolute” means firmly determined.'],
['The new evidence was ___ to the investigation.','pertinent',['irrelevant','opposed','distant'],'“Pertinent” means relevant to the matter.'],
['The mechanic found a ___ crack that was difficult to see.','minute',['massive','obvious','extensive'],'“Minute” here means extremely small.'],
['The commander expected every member to ___ the safety rules.','observe',['violate','forget','challenge'],'“Observe” means obey or follow a rule.']
];
completion.forEach((x,i)=>addChoice('English','Sentence completion','Contextual vocabulary','Choose the best word to complete: “'+x[0]+'”',x[1],x[2],x[3],i));
const grammarMore=[
['The trainees should ___ their identity cards at the entrance.',['present','presents','presented','presenting'],0,'A modal verb such as “should” is followed by the base form.'],
['She asked me ___ I had seen the notice.',['that','whether','what','which'],1,'“Whether” introduces an indirect yes-or-no question.'],
['The cabin is large enough ___ twelve people.',['to accommodate','accommodating','accommodate','for accommodate'],0,'Use “enough + adjective + to-infinitive”.'],
['The bus had left before we ___ the stop.',['reach','reached','had reached','will reach'],1,'The later event is in the simple past; the earlier event is past perfect.'],
['The officer spoke so softly that I could ___ hear him.',['hard','hardly','nearly','almost'],1,'“Hardly” means almost not.'],
['The two reports differ ___ their conclusions.',['in','at','for','by'],0,'Use “differ in” to identify the respect in which things are unlike.'],
['The results of the survey ___ published tomorrow.',['is','are','was','has'],1,'“Results” is plural and takes “are”.'],
['The cadet ___ whom I spoke is from Kerala.',['to','with','at','by'],1,'The verb “speak” takes “with” in this construction.'],
['Choose the correct form: “The equipment ___ checked every morning.”',['are','is','were','have'],1,'“Equipment” is an uncountable singular noun.'],
['The instructor made the recruit ___ the drill again.',['to repeat','repeating','repeat','repeated'],2,'“Make” takes the bare infinitive in the active voice.'],
['The team is looking forward to ___ the new aircraft.',['see','seeing','saw','have seen'],1,'“To” is a preposition in “look forward to”; follow it with a gerund.'],
['The application must be submitted ___ Friday.',['by','until','since','during'],0,'“By Friday” sets a latest deadline.'],
['The lights went out while we ___ the map.',['study','were studying','have studied','will study'],1,'A past progressive action was interrupted by another past event.'],
['He is accustomed ___ early in the morning.',['to wake','to waking','for waking','at wake'],1,'“Accustomed to” takes a noun or gerund.'],
['The cadets completed the task, ___?',['did they','didn’t they','weren’t they','haven’t they'],1,'A positive simple-past clause takes the negative tag “didn’t they?”.'],
['The general ordered the engineers ___ the bridge immediately.',['to inspect','inspected','inspect','inspecting'],0,'“Order someone to do something” takes a to-infinitive.'],
['The evidence was insufficient; ___, the inquiry continued.',['however','because','therefore','unless'],0,'“However” links two contrasting ideas.'],
['She is the ___ experienced member of the crew.',['more','most','much','very'],1,'Use the superlative “most” with “the”.'],
['Choose the correct sentence about the scenery.',['The scenery are beautiful.','The sceneries are beautiful.','The scenery is beautiful.','A scenery is beautiful.'],2,'“Scenery” is an uncountable noun and takes a singular verb.'],
['The instructor explained the procedure ___ the new recruits.',['for','to','with','at'],1,'One explains something “to” a person.'],
['The plan was approved ___ the board yesterday.',['by','from','with','at'],0,'The agent in a passive sentence is introduced by “by”.'],
['I would rather walk ___ wait for an unreliable bus.',['than','to','from','over'],0,'The construction is “would rather X than Y”.'],
['The officer speaks as if he ___ the commander.',['is','was','were','has been'],2,'“As if” in an unreal comparison takes the subjunctive “were”.'],
['The files, together with the map, ___ on the desk.',['is','are','was','has'],1,'The main subject “files” is plural; the added phrase does not alter agreement.'],
['The storm prevented the aircraft ___ taking off.',['to','with','from','for'],2,'The construction is “prevented … from taking off”.'],
['They have lived in Pune ___ 2019.',['for','since','during','from'],1,'Use “since” with a point in time.'],
['He worked ___ than anyone else in his section.',['hard','harder','hardest','more hard'],1,'Use the comparative adverb “harder” with “than”.'],
['The road was closed, ___ we took the eastern route.',['so','although','unless','whereas'],0,'“So” expresses the result of the road closure.'],
['Please give the form to ___ is in charge.',['whoever','whomever','whom','whose'],0,'“Whoever” is the subject of the clause “is in charge”.'],
['The message was too brief for us ___ the full plan.',['understand','understanding','to understand','understood'],2,'Use “too + adjective + for + object + to-infinitive”.']
];
grammarMore.forEach((x,i)=>push('English','Grammar','Grammar and usage',x[0],x[1],x[2],x[3]));

// Forty short original passages, each supports two distinct comprehension questions.
const scenarios=[
['Asha','checked the weather report before setting out','to avoid the flooded trail','heavy rain was forecast'],
['The rescue team','marked the safe path with bright flags','so later groups could follow it','visibility was poor'],
['Rohan','repaired the loose strap on his pack','before the long march','the strap had started to tear'],
['The crew','stored spare batteries in a dry case','to protect them from moisture','rain was expected overnight'],
['Meera','compared two maps before choosing a route','and selected the shorter one','one map showed a closed road'],
['The patrol','waited at the ridge until dawn','before crossing the valley','darkness made the descent unsafe'],
['A mechanic','tested the radio after replacing its antenna','and confirmed the signal was clear','the earlier signal had been weak'],
['The cadets','shared their water equally','so every member had enough','the next refill point was far away'],
['The guide','counted the group before leaving camp','and noticed one person was missing','the path split into two branches'],
['Asha','wrote the coordinates in her field notebook','so the team could return to the site','the device battery was nearly empty'],
['The team','used a rope to secure the supply boxes','before the vehicle moved','the road was uneven'],
['A teacher','asked the class to explain each answer','rather than memorise a list','students were repeating facts without understanding'],
['The pilot','delayed departure until the fog lifted','then took off safely','the runway could not be seen clearly'],
['A volunteer','sorted the donated books by subject','to make them easier to find','the shelves had no labels'],
['The runner','slowed down near the steep slope','and avoided a fall','the ground was loose'],
['The officer','checked the seal on each container','before signing the inventory','the contents were sensitive'],
['The team','reused the clean water for washing tools','to conserve drinking water','the nearest stream was several kilometres away'],
['Nisha','asked for clarification before beginning the task','and avoided a costly mistake','two instructions appeared to conflict'],
['The researchers','repeated the measurement three times','and used the average result','the first readings varied'],
['The group','left a note at the base camp','so rescuers would know its route','mobile service was unavailable'],
['The quartermaster','placed heavier boxes at the bottom','to keep the stack stable','the vehicle would travel on rough ground'],
['The recruits','practised the signal before the exercise','and responded quickly during it','everyone needed to recognise the same signal'],
['A medic','labelled each medicine clearly','to prevent confusion','several packages looked alike'],
['The survey team','took photographs from the same marked point','to compare the river level later','the water was rising'],
['The crew','turned off unused lights','to save power','the generator had limited fuel'],
['The instructor','gave one example after explaining the rule','and the class understood it better','the rule was unfamiliar'],
['The climbers','secured the tent with extra pegs','before the wind strengthened','the forecast warned of gusts'],
['The driver','checked the tyre pressure before the journey','and found one tyre was underinflated','the vehicle had carried a heavy load'],
['The team','recorded the time at each checkpoint','to measure its pace','the route was long'],
['The librarian','placed a return date inside each borrowed book','so readers knew when to bring it back','many books had been overdue'],
['The cadet','read the whole question before choosing an option','and avoided a misleading answer','one option used a familiar word in the wrong sense'],
['The team','kept a second compass in a separate bag','as a backup','the primary instrument could be damaged'],
['The gardener','covered young plants with a shade cloth','to protect them from midday heat','the sun was unusually strong'],
['The committee','published the meeting notes the next day','so absent members could review decisions','not everyone could attend'],
['The crew','waited for the tide to recede','before moving the boat','the channel was too shallow at high tide'],
['The analyst','checked the source of every figure','before preparing the report','an earlier table contained an error'],
['The cadets','used a checklist before leaving the training area','and found a missing first-aid kit','equipment had to be accounted for'],
['A farmer','rotated the crops each season','to maintain soil fertility','the same crop had been grown repeatedly'],
['The team','closed the windows before the storm','and kept the documents dry','rain was blowing toward the building'],
['The instructor','asked each student to solve a different example','to check individual understanding','the earlier group answer might hide mistakes']
];
const reasons=scenarios.map(x=>x[3]),actions=scenarios.map(x=>x[1]),results=scenarios.map(x=>x[2]);
scenarios.forEach((x,i)=>{
  const passage=x[0]+' '+x[1]+', '+x[2]+', because '+x[3]+'.';
  const wrongReasons=reasons.filter((_,j)=>j!==i);
  addChoice('English','Comprehension','Reading comprehension','Read the passage: “'+passage+'” What reason does the passage give for '+x[0]+'’s decision?',x[3],wrongReasons,'The passage states that '+x[3]+'.',i);
  const wrongActions=actions.filter((_,j)=>j!==i);
  addChoice('English','Comprehension','Reading comprehension','Read the passage: “'+passage+'” What action did '+x[0]+' take?',x[1],wrongActions,'The passage says '+x[0]+' '+x[1]+'.',i+1);
});
// General knowledge question banks. Every fact also has a cloze-style recall card,
// so a student gets a second, differently worded set before exact items repeat.
function addFactBank(subject,topic,concept,rows){
  const pool=rows.map(x=>x[1]);
  rows.forEach((x,i)=>{
    const decoys=pool.filter((_,j)=>j!==i);
    const detail=x[2].replace(/\{\{answer\}\}/g,x[1]);
    addChoice(subject,topic,concept,x[0],x[1],decoys,x[1]+': '+detail,i);
    const statement=x[2].replace(/\{\{answer\}\}/g,'_____');
    addChoice(subject,topic,concept,'Complete the fact: '+statement,x[1],decoys,detail,i+1);
  });
}

const polity=[
['Which Article gives the right to move the Supreme Court for enforcement of Fundamental Rights?','Article 32','{{answer}} lets a person directly approach the Supreme Court to enforce Fundamental Rights.'],
['Directive Principles of State Policy are contained in which Part?','Part IV','{{answer}} of the Constitution contains the Directive Principles of State Policy.'],
['Fundamental Rights are primarily contained in which Part?','Part III','{{answer}} sets out the Fundamental Rights.'],
['Which Article guarantees equality before the law?','Article 14','{{answer}} guarantees equality before the law and equal protection of the laws.'],
['Which Article protects life and personal liberty?','Article 21','{{answer}} protects life and personal liberty except according to procedure established by law.'],
['Which Article prohibits discrimination on specified grounds?','Article 15','{{answer}} prohibits specified forms of discrimination by the State.'],
['Which Article abolishes untouchability?','Article 17','{{answer}} abolishes untouchability and forbids its practice.'],
['Which Article provides freedom of speech and expression?','Article 19','{{answer}} lists several freedoms, including speech and expression, subject to reasonable restrictions.'],
['Which Article describes the constitutional amendment procedure?','Article 368','{{answer}} sets out Parliament’s power and procedure to amend the Constitution.'],
['Which Article establishes the Election Commission of India?','Article 324','{{answer}} vests the superintendence, direction and control of elections in the Election Commission.'],
['Which Article provides for the Finance Commission?','Article 280','{{answer}} provides for a Finance Commission constituted by the President.'],
['Which Article provides for the Comptroller and Auditor General of India?','Article 148','{{answer}} provides for the office of the Comptroller and Auditor General.'],
['Which Article empowers the President to promulgate an Ordinance when Parliament is not in session?','Article 123','{{answer}} gives the President ordinance-making power when the conditions in the Constitution are met.'],
['Which Article deals with President’s Rule in a State?','Article 356','{{answer}} concerns a failure of constitutional machinery in a State.'],
['Which Article deals with National Emergency?','Article 352','{{answer}} provides for a Proclamation of Emergency on the constitutionally specified grounds.'],
['Which Article defines a Money Bill in Parliament?','Article 110','{{answer}} defines a Money Bill for the purposes of the Constitution.'],
['Which Article provides for the office of the Attorney General of India?','Article 76','{{answer}} establishes the Attorney General as the chief legal adviser to the Union Government.'],
['Which Article provides for the Union Public Service Commission?','Article 315','{{answer}} provides for a Public Service Commission for the Union and for each State.'],
['Which Article provides for the Council of Ministers to aid and advise the President?','Article 74','{{answer}} provides for a Council of Ministers headed by the Prime Minister to aid and advise the President.'],
['Which Article provides for the office of the Governor of a State?','Article 153','{{answer}} provides that there shall be a Governor for each State.'],
['Which Article provides for the Supreme Court of India?','Article 124','{{answer}} provides for the establishment and constitution of the Supreme Court.'],
['Which Article provides for High Courts for States?','Article 214','{{answer}} provides for a High Court for each State.'],
['Which Article directs the State to organise village panchayats?','Article 40','{{answer}} is a Directive Principle concerning village panchayats.'],
['Which Article specifies the Fundamental Duties?','Article 51A','{{answer}} lists the Fundamental Duties of citizens.'],
['Which amendment gave constitutional status to Panchayati Raj institutions?','73rd Amendment','The {{answer}} added Part IX and provisions for Panchayats.'],
['Which amendment gave constitutional status to municipalities?','74th Amendment','The {{answer}} added Part IXA concerning municipalities.'],
['Which Schedule contains the Union, State and Concurrent Lists?','Seventh Schedule','The {{answer}} distributes legislative subjects among the Union, States and both.'],
['Which Schedule contains the recognised languages of the Constitution?','Eighth Schedule','The {{answer}} lists the constitutionally recognised languages.'],
['Which Schedule contains provisions relating to anti-defection?','Tenth Schedule','The {{answer}} contains the anti-defection provisions.'],
['Which Schedule deals with the administration of scheduled areas and scheduled tribes in certain States?','Fifth Schedule','The {{answer}} deals with scheduled areas and scheduled tribes in States other than the specified northeastern areas.'],
['Which House of Parliament is a permanent body and is not subject to dissolution?','Rajya Sabha','The {{answer}} is a continuing chamber; one-third of its members retire every two years.'],
['Who presides over a joint sitting of both Houses of Parliament?','Speaker of the Lok Sabha','The {{answer}} normally presides over a joint sitting under Article 118(4).'],
['Who certifies whether a Bill is a Money Bill in the Lok Sabha?','Speaker of the Lok Sabha','The {{answer}} has the constitutional authority to certify a Bill as a Money Bill.'],
['What is the minimum age to be a member of the Lok Sabha?','25 years','A person must be at least {{answer}} old to be chosen as a Lok Sabha member.'],
['What is the minimum age to be a member of the Rajya Sabha?','30 years','A person must be at least {{answer}} old to be chosen as a Rajya Sabha member.'],
['What is the minimum age to be elected President of India?','35 years','A presidential candidate must be at least {{answer}} old.'],
['Which body recommends the distribution of certain tax revenues between the Union and States?','Finance Commission','The {{answer}} makes recommendations on tax devolution and related fiscal matters.'],
['Which body audits the accounts of the Union and State governments?','Comptroller and Auditor General','The {{answer}} audits government receipts and expenditure as provided by law.'],
['Which writ commands a public authority to perform a public duty?','Mandamus','{{answer}} is a judicial writ directing performance of a public duty.'],
['Which writ is used to challenge unlawful detention?','Habeas Corpus','{{answer}} requires a detained person to be brought before a court to examine the legality of detention.']
];
addFactBank('General Knowledge','Indian polity','Indian polity',polity);

const history=[
['In which year did the Battle of Plassey take place?','1757','The Battle of Plassey was fought in {{answer}}.'],
['In which year did the Battle of Buxar take place?','1764','The Battle of Buxar was fought in {{answer}}.'],
['Who led the revolt at Jhansi during the Revolt of 1857?','Rani Lakshmibai','{{answer}} became one of the leading figures of the 1857 revolt at Jhansi.'],
['In which year was the Indian National Congress founded?','1885','The Indian National Congress was founded in {{answer}}.'],
['Who was the first president of the Indian National Congress?','Womesh Chandra Bonnerjee','{{answer}} presided over the first session of the Indian National Congress.'],
['In which year was Bengal partitioned by Lord Curzon?','1905','The partition of Bengal announced by Lord Curzon took effect in {{answer}}.'],
['Which movement began in response to the partition of Bengal?','Swadeshi Movement','The {{answer}} encouraged the boycott of foreign goods and the use of Indian-made goods.'],
['In which year was the Muslim League founded at Dhaka?','1906','The All-India Muslim League was founded in {{answer}}.'],
['Who founded the Home Rule League in Madras in 1916?','Annie Besant','{{answer}} established the Home Rule League in Madras in 1916.'],
['In which year did the Jallianwala Bagh massacre occur?','1919','The Jallianwala Bagh massacre occurred in {{answer}}.'],
['Which Act introduced dyarchy in the provinces in British India?','Government of India Act 1919','The {{answer}} introduced dyarchy at the provincial level.'],
['In which year did Gandhi launch the Non-Cooperation Movement?','1920','The Non-Cooperation Movement was launched in {{answer}}.'],
['Which incident led Gandhi to suspend the Non-Cooperation Movement?','Chauri Chaura incident','The {{answer}} in 1922 led Gandhi to suspend the movement.'],
['In which year did the Dandi March take place?','1930','Gandhi’s Salt March from Sabarmati to Dandi took place in {{answer}}.'],
['The Dandi March was a protest against which law?','Salt law','The march challenged the British {{answer}} and the tax on salt.'],
['Which pact was signed between Gandhi and Lord Irwin in 1931?','Gandhi-Irwin Pact','The {{answer}} led to Gandhi’s participation in the Second Round Table Conference.'],
['In which year was the Poona Pact signed?','1932','The Poona Pact between Gandhi and B. R. Ambedkar was signed in {{answer}}.'],
['Which Act introduced provincial autonomy in British India?','Government of India Act 1935','The {{answer}} introduced provincial autonomy and proposed an all-India federation.'],
['In which year did the Quit India Movement begin?','1942','The Quit India Movement was launched in {{answer}}.'],
['What slogan did Gandhi give during the Quit India Movement?','Do or Die','{{answer}} was Gandhi’s call during the Quit India Movement.'],
['Who founded the Forward Bloc in 1939?','Subhas Chandra Bose','{{answer}} founded the Forward Bloc after leaving the Congress presidency.'],
['Who led the Indian National Army in its later phase?','Subhas Chandra Bose','{{answer}} reorganised and led the Indian National Army in its later phase.'],
['In which year did the Cabinet Mission come to India?','1946','The Cabinet Mission arrived in India in {{answer}}.'],
['On what date did India become independent?','15 August 1947','India became independent on {{answer}}.'],
['Who was the first Governor-General of independent India?','Lord Mountbatten','{{answer}} served as the first Governor-General of independent India.'],
['Who was the first Indian Governor-General of India?','C. Rajagopalachari','{{answer}} was the first Indian to hold the office of Governor-General.'],
['Who chaired the Drafting Committee of the Constituent Assembly?','B. R. Ambedkar','{{answer}} chaired the Drafting Committee of the Constituent Assembly.'],
['When did the Constitution of India come into force?','26 January 1950','The Constitution came into force on {{answer}}.'],
['Who founded the Satyashodhak Samaj in 1873?','Jyotirao Phule','{{answer}} founded the Satyashodhak Samaj to work against caste and social inequality.'],
['Who founded the Arya Samaj?','Swami Dayanand Saraswati','{{answer}} founded the Arya Samaj in 1875.'],
['Who founded the Brahmo Samaj?','Raja Ram Mohan Roy','{{answer}} founded the Brahmo Sabha, later known as the Brahmo Samaj.'],
['Who founded the Ramakrishna Mission?','Swami Vivekananda','{{answer}} founded the Ramakrishna Mission in 1897.'],
['Who was the first woman president of the Indian National Congress?','Annie Besant','{{answer}} became the first woman president of the Congress in 1917.'],
['Who was the first Indian woman president of the Indian National Congress?','Sarojini Naidu','{{answer}} became the first Indian woman president of the Congress in 1925.'],
['Which governor-general introduced the Permanent Settlement in Bengal?','Lord Cornwallis','{{answer}} introduced the Permanent Settlement in 1793.'],
['Who introduced the Subsidiary Alliance system?','Lord Wellesley','{{answer}} expanded British influence through the Subsidiary Alliance system.'],
['Who introduced the Doctrine of Lapse?','Lord Dalhousie','{{answer}} used the Doctrine of Lapse to annex several princely states.'],
['Which ancient university was located in present-day Bihar?','Nalanda','{{answer}} was a major ancient centre of learning in present-day Bihar.'],
['Which emperor embraced Buddhism after the Kalinga War?','Ashoka','{{answer}} turned toward dhamma after the Kalinga War.'],
['Which dynasty built the Brihadisvara Temple at Thanjavur?','Chola dynasty','The {{answer}} built the Brihadisvara Temple under Rajaraja Chola I.']
];
addFactBank('General Knowledge','Indian history','Indian history',history);

const geography=[
['Which is the longest river that flows entirely within India?','Godavari','The {{answer}} is the longest river whose course lies entirely within India.'],
['Which river is often called the Dakshin Ganga?','Godavari','The {{answer}} is popularly called the Dakshin Ganga.'],
['The Ganga originates from which glacier system?','Gangotri Glacier','The main headstream Bhagirathi rises at Gaumukh in the {{answer}}.'],
['Which river forms the famous Jog Falls?','Sharavathi','The {{answer}} descends over the Western Ghats at Jog Falls in Karnataka.'],
['Which river flows through a rift valley between the Vindhya and Satpura ranges?','Narmada','The {{answer}} flows westward through a rift valley between the Vindhya and Satpura ranges.'],
['Which river is known as the “Sorrow of Bihar”?','Kosi','The {{answer}} has historically caused severe floods and course changes in Bihar.'],
['Which is the largest brackish-water lagoon in India?','Chilika Lake','The {{answer}} is a large coastal lagoon in Odisha.'],
['Loktak Lake is located in which state?','Manipur','The {{answer}} is the largest freshwater lake in northeastern India.'],
['Which is the highest peak in India?','Kangchenjunga','{{answer}} lies on the Sikkim–Nepal border and is the highest peak in India.'],
['The Aravalli Range runs mainly through which Indian state?','Rajasthan','The {{answer}} contains the longest stretch of the Aravalli Range.'],
['Which pass connects Srinagar with Leh by road?','Zoji La','{{answer}} is a high mountain pass on the route between Srinagar and Leh.'],
['Which pass links the Kashmir Valley with Ladakh?','Zoji La','The road over {{answer}} crosses the Great Himalayan range.'],
['Which Indian state has the longest coastline?','Gujarat','{{answer}} has the longest coastline among Indian states.'],
['Which soil is especially suitable for cotton cultivation?','Black soil','{{answer}} retains moisture and is commonly associated with cotton cultivation.'],
['Which soil is widespread across the northern plains of India?','Alluvial soil','{{answer}} has been deposited by rivers and is extensive in the Indo-Gangetic plains.'],
['Which winds bring most of India’s summer rainfall?','Southwest monsoon winds','The {{answer}} bring the principal rainy season to most of India.'],
['Which coast receives much of its rainfall during the northeast monsoon?','Coromandel Coast','The {{answer}} in Tamil Nadu receives substantial rain in October–December.'],
['Which is the largest Indian state by area?','Rajasthan','{{answer}} is the largest state of India by area.'],
['Which is the smallest Indian state by area?','Goa','{{answer}} is the smallest state of India by area.'],
['Which state is the leading producer of tea in India?','Assam','{{answer}} is widely known for its extensive tea gardens in the Brahmaputra Valley.'],
['Which state is a major producer of coffee in India?','Karnataka','{{answer}} is the leading coffee-producing state in India.'],
['Which river rises near Mahabaleshwar and flows eastward to the Bay of Bengal?','Krishna','The {{answer}} rises in the Western Ghats near Mahabaleshwar.'],
['Which river rises in the Amarkantak region and flows west to the Arabian Sea?','Narmada','The {{answer}} rises near Amarkantak and flows westward.'],
['Which is the largest delta in the world, shared by India and Bangladesh?','Sundarbans Delta','The {{answer}} is formed by the Ganga, Brahmaputra and Meghna river systems.'],
['Which Indian island group is of volcanic origin?','Andaman and Nicobar Islands','The {{answer}} includes Barren Island, India’s active volcano.'],
['Which island group lies in the Arabian Sea?','Lakshadweep','The {{answer}} is a group of coral islands in the Arabian Sea.'],
['Which mountain range runs parallel to the western coast of India?','Western Ghats','The {{answer}} form a continuous escarpment along much of western India.'],
['Which mountain range runs parallel to the eastern coast of India?','Eastern Ghats','The {{answer}} are discontinuous and cut across by several rivers.'],
['Which plateau covers much of peninsular India?','Deccan Plateau','The {{answer}} is a large triangular plateau south of the Narmada.'],
['Which river is known as the “Sorrow of Bengal”?','Damodar','The {{answer}} was historically associated with destructive floods in Bengal.'],
['Which city lies near the confluence of the Ganga and Yamuna?','Prayagraj','The confluence of the Ganga and Yamuna is at {{answer}}.'],
['Which is the largest freshwater lake in India by area?','Wular Lake','{{answer}} in Jammu and Kashmir is among the largest freshwater lakes in India.'],
['Which strait separates India from Sri Lanka?','Palk Strait','The {{answer}} lies between Tamil Nadu and northern Sri Lanka.'],
['Which line of latitude passes almost through the middle of India?','Tropic of Cancer','The {{answer}} crosses India through eight states.'],
['Which Indian state is known as the “Land of Five Rivers”?','Punjab','The name {{answer}} refers to the five major rivers of the region.'],
['Which state has the largest area under mangrove forest in India?','West Bengal','The Sundarbans mangrove region gives {{answer}} the largest mangrove area.'],
['Which river flows through the city of Ahmedabad?','Sabarmati','The {{answer}} flows through Ahmedabad in Gujarat.'],
['Which river is a major tributary of the Ganga and joins it at Prayagraj?','Yamuna','The {{answer}} meets the Ganga at Prayagraj.'],
['Does the Equator pass through any part of India?','No','{{answer}}; India lies entirely north of the Equator.'],
['Which river forms the boundary between parts of Assam and Arunachal Pradesh?','Brahmaputra','The {{answer}} flows through Assam after entering India from Tibet.']
];
addFactBank('General Knowledge','Indian geography','Indian geography',geography);

const science=[
['Which blood cells carry oxygen from the lungs to body tissues?','Red blood cells','{{answer}} transport oxygen using haemoglobin.'],
['Which pigment in red blood cells binds oxygen?','Haemoglobin','{{answer}} is the iron-containing pigment that binds oxygen.'],
['Which organ filters blood and produces urine?','Kidneys','The {{answer}} remove waste products and regulate water and salts.'],
['Which part of the human brain helps coordinate balance and movement?','Cerebellum','The {{answer}} helps coordinate voluntary movement and balance.'],
['Which vitamin is produced in the skin after exposure to sunlight?','Vitamin D','The body can make {{answer}} when skin is exposed to ultraviolet B radiation.'],
['Which vitamin is essential for normal blood clotting?','Vitamin K','{{answer}} is required for the synthesis of several blood-clotting factors.'],
['Which mineral is central to the haemoglobin molecule?','Iron','{{answer}} is part of haemoglobin and helps it carry oxygen.'],
['Which gas do green plants absorb during photosynthesis?','Carbon dioxide','Plants use {{answer}} and water to build sugars during photosynthesis.'],
['Which gas is released by plants during photosynthesis?','Oxygen','{{answer}} is released as a by-product of photosynthesis.'],
['Which cell organelle is called the powerhouse of the cell?','Mitochondrion','The {{answer}} is a major site of aerobic respiration and ATP production.'],
['Which cell structure contains most of the genetic material?','Nucleus','The {{answer}} houses most of a eukaryotic cell’s DNA.'],
['What is the SI unit of force?','Newton','The SI unit of force is the {{answer}}.'],
['What is the SI unit of work?','Joule','The SI unit of work and energy is the {{answer}}.'],
['What is the SI unit of electric current?','Ampere','Electric current is measured in the {{answer}}.'],
['What is the SI unit of power?','Watt','Power is measured in the {{answer}}, equal to one joule per second.'],
['What is the approximate acceleration due to gravity near Earth’s surface?','9.8 m/s²','The acceleration due to gravity near Earth is about {{answer}}.'],
['Which instrument measures atmospheric pressure?','Barometer','A {{answer}} measures atmospheric pressure.'],
['Which instrument measures electric current in a circuit?','Ammeter','An {{answer}} is connected in series to measure current.'],
['Which material is a good electrical insulator?','Rubber','{{answer}} resists the flow of electric charge and is used as insulation.'],
['Which type of lens is used to correct myopia?','Concave lens','A {{answer}} diverges light rays to help focus distant images on the retina.'],
['Which mirror is commonly used as a rear-view mirror in vehicles?','Convex mirror','A {{answer}} provides a wider field of view and forms an upright diminished image.'],
['At what temperature does pure water freeze at standard atmospheric pressure?','0°C','Pure water freezes at {{answer}} under standard atmospheric pressure.'],
['What is the chemical formula of water?','H₂O','A water molecule contains two hydrogen atoms and one oxygen atom: {{answer}}.'],
['What is the chemical formula of common salt?','NaCl','Sodium chloride has the chemical formula {{answer}}.'],
['A solution with pH below 7 is generally what?','Acidic','A pH below 7 indicates an {{answer}} solution.'],
['Which gas is necessary for ordinary combustion?','Oxygen','Most common combustion reactions require {{answer}} as an oxidising agent.'],
['Which metal is liquid at ordinary room temperature?','Mercury','{{answer}} is a metal that is liquid at ordinary room temperature.'],
['Which non-metal is liquid at ordinary room temperature?','Bromine','{{answer}} is a non-metal that is liquid at ordinary room temperature.'],
['Which gas makes up the largest share of Earth’s atmosphere?','Nitrogen','About 78% of dry air is {{answer}}.'],
['Which layer of the atmosphere contains most weather phenomena?','Troposphere','Most clouds and weather occur in the {{answer}}.'],
['Which planet is known as the Red Planet?','Mars','Iron-rich dust gives {{answer}} its familiar reddish appearance.'],
['Which planet has the largest diameter in the Solar System?','Jupiter','{{answer}} is the largest planet in the Solar System.'],
['What is the main natural source of energy for Earth’s climate system?','The Sun','Solar radiation from {{answer}} drives Earth’s climate and most surface processes.'],
['Which process changes liquid water into water vapour?','Evaporation','{{answer}} changes a liquid into vapour at its surface.'],
['Which process changes water vapour into liquid droplets?','Condensation','{{answer}} occurs when water vapour cools and becomes liquid.'],
['Which microorganism is used to convert milk into curd?','Lactobacillus','The bacterium {{answer}} ferments lactose and helps form curd.'],
['Which vaccine-preventable disease is caused by the poliovirus?','Polio','{{answer}} is caused by poliovirus and can be prevented by vaccination.'],
['Which part of a plant absorbs most water from the soil?','Roots','Plant {{answer}} absorb water and dissolved minerals from the soil.'],
['Which part of a flower develops into a fruit after fertilisation?','Ovary','The flower’s {{answer}} usually develops into the fruit after fertilisation.'],
['Which blood group is commonly called the universal red-cell donor when Rh is considered?','O negative','{{answer}} red cells lack A, B and Rh(D) antigens, though transfusion matching is still required.']
];
addFactBank('General Knowledge','General science','General science',science);
function nice(n){const x=Math.round(n*100)/100;return Number.isInteger(x)?String(x):x.toFixed(2);}
function addNumeric(topic,concept,prompt,answer,explanation,i){
  const a=Math.round(answer*100)/100;let delta=Math.max(1,Math.ceil(Math.abs(a)*0.1));let decoys=[a+delta,a-delta,a+2*delta];
  for(let j=0;decoys.length<3;j++)decoys.push(a+delta*(j+3));
  const opts=choose(nice(a),decoys.map(nice),i);
  push('Mathematics',topic,concept,prompt+' (give the answer in the stated units)',opts.options,opts.answer,explanation+' The answer is '+nice(a)+'.');
}
const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
for(let i=0;i<80;i++){
  const k=Math.floor(i/8)+1,t=i%8;
  if(t===0){const pct=[10,15,20,25,30,35,40,45,50,75][k-1],base=100+20*k,ans=base*pct/100;addNumeric('Arithmetic','Percentages','What is '+pct+'% of '+base+'?',ans,pct+'% of '+base+' = '+pct+'/100 × '+base+'.',i);}
  if(t===1){const nums=[3*k,4*k,5*k,6*k+4],ans=nums.reduce((a,b)=>a+b,0)/nums.length;addNumeric('Arithmetic','Averages','Find the arithmetic mean of '+nums.join(', ')+'.',ans,'Mean = sum of observations ÷ number of observations = ('+nums.join(' + ')+') ÷ 4.',i);}
  if(t===2){const a=12*k,b=18*k,ans=gcd(a,b);addNumeric('Arithmetic','HCF','Find the HCF of '+a+' and '+b+'.',ans,'The greatest common divisor of '+a+' and '+b+' is '+ans+'.',i);}
  if(t===3){const a=4*k,b=6*k,ans=(a*b)/gcd(a,b);addNumeric('Arithmetic','LCM','Find the least common multiple of '+a+' and '+b+'.',ans,'LCM × HCF = product of the two numbers; here LCM = '+a+' × '+b+' ÷ '+gcd(a,b)+'.',i);}
  if(t===4){const num=2+(k%3),den=num+3,base=den*20*k,ans=base*num/den;addNumeric('Arithmetic','Fractions','Calculate '+num+'/'+den+' of '+base+'.',ans,num+'/'+den+' × '+base+' = '+ans+'.',i);}
  if(t===5){const v=18*k,ans=5*k;addNumeric('Arithmetic','Unit conversion','Convert '+v+' km/h to m/s.',ans,'To convert km/h to m/s, multiply by 5/18: '+v+' × 5/18 = '+ans+'.',i);}
  if(t===6){const n=3*k,ans=15*k;addNumeric('Arithmetic','Number series','Find the next term: '+[n,2*n,3*n,4*n].join(', ')+', ___.',ans,'The terms increase by '+n+' each time, so the next term is '+ans+'.',i);}
  if(t===7){const x=12*k-4*k,ans=x;addNumeric('Arithmetic','Linear arithmetic','A number plus '+(4*k)+' equals '+(12*k)+'. Find the number.',ans,'Subtract '+(4*k)+' from both sides: '+(12*k)+' − '+(4*k)+' = '+ans+'.',i);}
}
for(let i=0;i<80;i++){
  const k=Math.floor(i/10)+1,t=i%10;
  if(t===0){const a=k+1,b=k+3,total=(a+b)*10,ans=total*a/(a+b);addNumeric('Ratio and proportion','Dividing a quantity','Divide '+total+' in the ratio '+a+':'+b+'. What is the first share?',ans,'Total parts = '+a+' + '+b+' = '+(a+b)+'. First share = '+total+' × '+a+'/'+(a+b)+' = '+ans+'.',i);}
  if(t===1){const a=2*k,b=3*k,c=5*k,ans=b*c/a;addNumeric('Ratio and proportion','Direct proportion','If '+a+' : '+b+' = '+c+' : x, find x.',ans,'For a proportion, a/b = c/x, so x = b × c ÷ a = '+ans+'.',i);}
  if(t===2){const workers=2*k,days=12*k,more=3*k,ans=workers*days/(workers+more);addNumeric('Ratio and proportion','Inverse proportion',workers+' workers can complete a task in '+days+' days. How many days would '+(workers+more)+' workers take at the same rate?',ans,'Workers × days is constant: '+workers+' × '+days+' ÷ '+(workers+more)+' = '+nice(ans)+' days.',i);}
  if(t===3){const scale=1+(k%4),map=5*k,actual=map*scale;addNumeric('Ratio and proportion','Scale','On a map, 1 cm represents '+scale+' km. What actual distance does '+map+' cm represent?',actual,map+' cm × '+scale+' km per cm = '+actual+' km.',i);}
  if(t===4){const a=3*k,b=5*k,ans=a+b;addNumeric('Ratio and proportion','Combining quantities','A batch contains '+a+' units of one component and '+b+' units of another. How many units are there in total?',ans,'Add the two quantities: '+a+' + '+b+' = '+ans+'.',i);}
  if(t===5){const unit=k+2,qty=4*k,ans=unit*qty;addNumeric('Ratio and proportion','Unit rate','If '+qty+' identical items cost ₹'+ans+', what is the cost of '+(qty+2)+' items at the same rate?',unit*(qty+2),'Unit price = ₹'+ans+' ÷ '+qty+' = ₹'+unit+'. Cost of '+(qty+2)+' = ₹'+unit+' × '+(qty+2)+'.',i);}
  if(t===6){const a=2*k,b=5*k,c=4*k,ans=b*c/a;addNumeric('Ratio and proportion','Continued proportion','Find x if '+a+' : '+b+' = '+c+' : x.',ans,'Cross multiply: '+a+'x = '+b+' × '+c+', hence x = '+ans+'.',i);}
  if(t===7){const flour=3*k,serv=4*k,need=10*k,ans=flour*need/serv;addNumeric('Ratio and proportion','Recipe scaling','A recipe uses '+flour+' cups of flour for '+serv+' servings. How many cups are needed for '+need+' servings?',ans,'Flour per serving = '+flour+'/'+serv+'. For '+need+' servings: '+flour+' × '+need+'/'+serv+' = '+ans+' cups.',i);}
  if(t===8){const a=2*k,b=3*k,total=(a+b)*8,ans=total*b/(a+b);addNumeric('Ratio and proportion','Ratio shares','A group has boys and girls in the ratio '+a+':'+b+'. If there are '+total+' students, how many are girls?',ans,'Girls are '+b+'/'+(a+b)+' of the group: '+total+' × '+b+'/'+(a+b)+' = '+ans+'.',i);}
  if(t===9){const old=6*k,newv=9*k,ans=2;addNumeric('Ratio and proportion','Equivalent ratios','The ratio '+old+':'+newv+' is simplified to a ratio whose second term is 3. What is its first term?',ans,'Divide both terms by '+(3*k)+': '+old+'/'+(3*k)+' = '+nice(ans)+' and '+newv+'/'+(3*k)+' = 3.',i);}
}
for(let i=0;i<80;i++){
  const k=Math.floor(i/10)+1,t=i%10;
  if(t===0){const cp=1000*k,rate=10,ans=cp*(1+rate/100);addNumeric('Profit and loss','Profit','An article costing ₹'+cp+' is sold at a profit of '+rate+'%. Find its selling price.',ans,'Selling price = cost price × (100 + profit%)/100 = '+cp+' × 1.1.',i);}
  if(t===1){const cp=1200*k,rate=10,ans=cp*(1-rate/100);addNumeric('Profit and loss','Loss','An article costing ₹'+cp+' is sold at a loss of '+rate+'%. Find its selling price.',ans,'Selling price = cost price × (100 − loss%)/100 = '+cp+' × 0.9.',i);}
  if(t===2){const mp=1000*k,disc=10,ans=mp*(1-disc/100);addNumeric('Profit and loss','Discount','A marked price of ₹'+mp+' is reduced by '+disc+'%. Find the sale price.',ans,'Discount = '+disc+'% of ₹'+mp+'; sale price = '+mp+' − '+mp*disc/100+'.',i);}
  if(t===3){const cp=1000*k,sp=1200*k,ans=(sp-cp)/cp*100;addNumeric('Profit and loss','Profit percentage','An article bought for ₹'+cp+' is sold for ₹'+sp+'. Find the profit percentage.',ans,'Profit = ₹'+sp+' − ₹'+cp+' = ₹'+(sp-cp)+'. Profit% = '+(sp-cp)+'/'+cp+' × 100.',i);}
  if(t===4){const cp=1000*k,sp=800*k,ans=(cp-sp)/cp*100;addNumeric('Profit and loss','Loss percentage','An article bought for ₹'+cp+' is sold for ₹'+sp+'. Find the loss percentage.',ans,'Loss = ₹'+cp+' − ₹'+sp+' = ₹'+(cp-sp)+'. Loss% = '+(cp-sp)+'/'+cp+' × 100.',i);}
  if(t===5){const mp=2000*k,disc=20,ans=mp*(1-disc/100);addNumeric('Profit and loss','Marked price','A shop gives a '+disc+'% discount on a marked price of ₹'+mp+'. What does the buyer pay?',ans,'Payable price = ₹'+mp+' × (100 − '+disc+')/100 = ₹'+ans+'.',i);}
  if(t===6){const cp=1000*k,profit=25,ans=cp*(1+profit/100);addNumeric('Profit and loss','Selling price','What selling price gives a '+profit+'% profit on a cost price of ₹'+cp+'?',ans,'Required selling price = ₹'+cp+' × 1.25 = ₹'+ans+'.',i);}
  if(t===7){const cp=2000*k,loss=15,ans=cp*(1-loss/100);addNumeric('Profit and loss','Selling price','What selling price gives a '+loss+'% loss on a cost price of ₹'+cp+'?',ans,'Required selling price = ₹'+cp+' × 0.85 = ₹'+ans+'.',i);}
  if(t===8){const mp=1000*k,disc=25,ans=mp*(1-disc/100);addNumeric('Profit and loss','Discount amount','A marked price of ₹'+mp+' is discounted by '+disc+'%. Find the price after discount.',ans,'The customer pays 75% of ₹'+mp+': '+mp+' × 75/100 = ₹'+ans+'.',i);}
  if(t===9){const cp=800*k,sp=1000*k,ans=(sp-cp)/cp*100;addNumeric('Profit and loss','Profit percentage','A trader buys an item for ₹'+cp+' and sells it for ₹'+sp+'. What is the profit percentage?',ans,'Profit% = (selling price − cost price)/cost price × 100 = '+(sp-cp)+'/'+cp+' × 100.',i);}
}
for(let i=0;i<80;i++){
  const k=Math.floor(i/10)+1,t=i%10;
  if(t===0){const a=12*k,b=6*k,ans=a*b/(a+b);addNumeric('Time and work','Combined work','A can finish a job in '+a+' days and B in '+b+' days. How long will they take together?',ans,'Combined rate = 1/'+a+' + 1/'+b+' = '+nice((1/a+1/b))+' job per day; time = 1/rate = '+nice(ans)+' days.',i);}
  if(t===1){const a=15*k,b=10*k,ans=a*b/(a+b);addNumeric('Time and work','Combined work','One worker takes '+a+' days and another takes '+b+' days to finish a job. Find their time working together.',ans,'Together they do 1/'+a+' + 1/'+b+' of the job per day, so the time is '+nice(ans)+' days.',i);}
  if(t===2){const workers=2*k,days=12,ans=workers*days;addNumeric('Time and work','Work units','If '+workers+' workers work for '+days+' days at the same rate, how many worker-days of work are completed?',ans,'Worker-days = number of workers × days = '+workers+' × '+days+' = '+ans+'.',i);}
  if(t===3){const part=1+(k%4),den=4,days=3*k,ans=days*den/part;addNumeric('Time and work','Work fractions','A crew completes '+part+'/'+den+' of a job in '+days+' days at a constant rate. How many days will the whole job take?',ans,'Whole-job time = '+days+' × '+den+'/'+part+' = '+nice(ans)+' days.',i);}
  if(t===4){const people=4*k,days=6,more=8*k,ans=people*days/more;addNumeric('Time and work','Inverse work rate',people+' workers finish a task in '+days+' days. How many days would '+more+' workers need at the same rate?',ans,'Workers × days is constant: '+people+' × '+days+' ÷ '+more+' = '+nice(ans)+' days.',i);}
  if(t===5){const total=20*k,worked=5*k,ans=worked/total*100;addNumeric('Time and work','Work completed','A person can finish a job in '+total+' days. What percentage of the job is completed in '+worked+' days?',ans,'Daily rate is 1/'+total+'. In '+worked+' days the fraction is '+worked+'/'+total+' = '+ans+'%.',i);}
  if(t===6){const hours=10*k,ans=100/hours;addNumeric('Time and work','Pipes and tanks','A pipe fills a tank in '+hours+' hours. What percentage of the tank does it fill in one hour?',ans,'The pipe fills 1/'+hours+' of the tank per hour, or '+nice(ans)+'%.',i);}
  if(t===7){const a=3*k,b=5*k,days=4,ans=(a+b)*days;addNumeric('Time and work','Production rate','Two teams produce '+a+' and '+b+' items per day. How many items do they produce together in '+days+' days?',ans,'Daily output = '+a+' + '+b+' = '+(a+b)+'. In '+days+' days: '+(a+b)+' × '+days+' = '+ans+'.',i);}
  if(t===8){const a=8*k,b=12*k,ans=a*b/(a+b);addNumeric('Time and work','Combined work','A pump empties a tank in '+a+' hours and another in '+b+' hours. If both work together, how long do they take?',ans,'Combined emptying rate = 1/'+a+' + 1/'+b+'; reciprocal gives '+nice(ans)+' hours.',i);}
  if(t===9){const rate=5*k,ans=rate*8;addNumeric('Time and work','Work rate','A machine makes '+rate+' parts per hour. How many parts does it make in 8 hours?',ans,rate+' × 8 = '+ans+' parts.',i);}
}
for(let i=0;i<80;i++){
  const k=Math.floor(i/10)+1,t=i%10;
  if(t===0){const p=1000*k,r=5,tm=2,ans=p*r*tm/100;addNumeric('Simple interest','Simple interest','Find the simple interest on ₹'+p+' at '+r+'% per annum for '+tm+' years.',ans,'SI = PRT/100 = '+p+' × '+r+' × '+tm+'/100 = ₹'+ans+'.',i);}
  if(t===1){const p=2000*k,r=5,tm=3,ans=p*r*tm/100;addNumeric('Simple interest','Simple interest','Calculate the simple interest on ₹'+p+' at '+r+'% per annum for '+tm+' years.',ans,'SI = '+p+' × '+r+' × '+tm+'/100 = ₹'+ans+'.',i);}
  if(t===2){const p=1000*k,r=10,tm=2,si=p*r*tm/100,ans=p+si;addNumeric('Simple interest','Amount','What amount is due on ₹'+p+' after '+tm+' years at '+r+'% simple interest?',ans,'SI = '+p+' × '+r+' × '+tm+'/100 = ₹'+si+'. Amount = principal + interest = ₹'+ans+'.',i);}
  if(t===3){const p=1000*k,si=100*k,tm=2,ans=si*100/(p*tm);addNumeric('Simple interest','Rate','₹'+p+' earns simple interest of ₹'+si+' in '+tm+' years. Find the annual rate.',ans,'R = SI × 100/(P × T) = '+si+' × 100/('+p+' × '+tm+') = '+ans+'%.',i);}
  if(t===4){const si=100*k,r=5,tm=2,ans=si*100/(r*tm);addNumeric('Simple interest','Principal','At '+r+'% simple interest for '+tm+' years, the interest is ₹'+si+'. Find the principal.',ans,'P = SI × 100/(R × T) = '+si+' × 100/('+r+' × '+tm+') = ₹'+ans+'.',i);}
  if(t===5){const p=1000*k,r=10,si=100*k,ans=si*100/(p*r);addNumeric('Simple interest','Time','₹'+p+' earns ₹'+si+' simple interest at '+r+'% per annum. For how many years was it invested?',ans,'T = SI × 100/(P × R) = '+si+' × 100/('+p+' × '+r+') = '+ans+' years.',i);}
  if(t===6){const p=2000*k,r=7.5,tm=2,ans=p*r*tm/100;addNumeric('Simple interest','Simple interest','Find the simple interest on ₹'+p+' at 7.5% per annum for '+tm+' years.',ans,'SI = PRT/100 = '+p+' × 7.5 × '+tm+'/100 = ₹'+nice(ans)+'.',i);}
  if(t===7){const p=500*k,r=8,tm=3,ans=p*r*tm/100;addNumeric('Simple interest','Simple interest','A sum of ₹'+p+' is invested at '+r+'% simple interest for '+tm+' years. Find the interest.',ans,'SI = '+p+' × '+r+' × '+tm+'/100 = ₹'+ans+'.',i);}
  if(t===8){const p=1000*k,r=6,tm=5,si=p*r*tm/100,ans=p+si;addNumeric('Simple interest','Amount','Find the amount on ₹'+p+' after '+tm+' years at '+r+'% simple interest.',ans,'Interest = ₹'+p+' × '+r+' × '+tm+'/100 = ₹'+si+'. Add the principal: ₹'+p+' + ₹'+si+'.',i);}
  if(t===9){const p=4000*k,r=5,tm=4,ans=p*r*tm/100;addNumeric('Simple interest','Simple interest','What simple interest accrues on ₹'+p+' at '+r+'% per annum for '+tm+' years?',ans,'SI = '+p+' × '+r+' × '+tm+'/100 = ₹'+ans+'.',i);}
}
for(let i=0;i<80;i++){
  const k=Math.floor(i/10)+1,t=i%10;
  if(t===0){const d=60*k,tm=2,ans=d/tm;addNumeric('Speed, time and distance','Speed','A vehicle covers '+d+' km in '+tm+' hours. Find its average speed.',ans,'Speed = distance ÷ time = '+d+' ÷ '+tm+' = '+ans+' km/h.',i);}
  if(t===1){const s=45*k,tm=2,ans=s*tm;addNumeric('Speed, time and distance','Distance','A vehicle travels at '+s+' km/h for '+tm+' hours. How far does it travel?',ans,'Distance = speed × time = '+s+' × '+tm+' = '+ans+' km.',i);}
  if(t===2){const d=120*k,s=30*k,ans=d/s;addNumeric('Speed, time and distance','Time','How long does it take to travel '+d+' km at '+s+' km/h?',ans,'Time = distance ÷ speed = '+d+' ÷ '+s+' = '+ans+' hours.',i);}
  if(t===3){const s=10*k,ans=s*18/5;addNumeric('Speed, time and distance','Unit conversion','Convert '+s+' m/s into km/h.',ans,'Multiply m/s by 18/5: '+s+' × 18/5 = '+nice(ans)+' km/h.',i);}
  if(t===4){const length=90*k,speed=18*k,ms=speed*5/18,ans=length/ms;addNumeric('Speed, time and distance','Trains','A '+length+' m train travels at '+speed+' km/h. How many seconds does it take to pass a pole?',ans,'Speed = '+speed+' × 5/18 = '+nice(ms)+' m/s. Time = train length ÷ speed = '+length+' ÷ '+nice(ms)+' = '+nice(ans)+' seconds.',i);}
  if(t===5){const train=100*k,platform=50*k,speed=18*k,ms=speed*5/18,ans=(train+platform)/ms;addNumeric('Speed, time and distance','Trains','A '+train+' m train crosses a '+platform+' m platform at '+speed+' km/h. How many seconds does it take?',ans,'Distance = train + platform = '+(train+platform)+' m. Speed = '+nice(ms)+' m/s. Time = distance ÷ speed = '+nice(ans)+' seconds.',i);}
  if(t===6){const a=30*k,b=60*k,ans=2*a*b/(a+b);addNumeric('Speed, time and distance','Average speed','A traveller covers equal distances at '+a+' km/h and '+b+' km/h. Find the average speed.',ans,'For equal distances, average speed = 2ab/(a+b) = 2 × '+a+' × '+b+' / '+(a+b)+' = '+nice(ans)+' km/h.',i);}
  if(t===7){const a=40*k,b=20*k,ans=a+b;addNumeric('Speed, time and distance','Relative speed','Two vehicles move in opposite directions at '+a+' and '+b+' km/h. What is their relative speed?',ans,'For opposite directions, relative speeds add: '+a+' + '+b+' = '+ans+' km/h.',i);}
  if(t===8){const boat=20*k,stream=5*k,ans=boat+stream;addNumeric('Speed, time and distance','Boats and streams','A boat’s speed in still water is '+boat+' km/h and the stream speed is '+stream+' km/h. Find its downstream speed.',ans,'Downstream speed = boat speed + stream speed = '+boat+' + '+stream+' = '+ans+' km/h.',i);}
  if(t===9){const boat=30*k,stream=5*k,ans=boat-stream;addNumeric('Speed, time and distance','Boats and streams','A boat’s speed in still water is '+boat+' km/h and the stream speed is '+stream+' km/h. Find its upstream speed.',ans,'Upstream speed = boat speed − stream speed = '+boat+' − '+stream+' = '+ans+' km/h.',i);}
}

const existing=JSON.parse(await readFile(new URL('../content/practice-questions.json',import.meta.url),'utf8'));
const abateQuestionStage=out.find((q)=>q.id==='x-vocabulary-001');
if(abateQuestionStage)abateQuestionStage.prompt="In the sentence 'the storm began to abate', choose the word closest in meaning to 'abate'.";
await writeFile(new URL('../content/expanded-practice-questions.json',import.meta.url),JSON.stringify(out,null,2)+'\n','utf8');
console.log(JSON.stringify({generated:out.length,byTopic:out.reduce((m,q)=>(m[q.topic]=(m[q.topic]||0)+1,m),{}),seed:existing.length},null,2));
const completionContext=[
'The medic stayed ___ when the injured traveller began to panic.',
'We had to ___ our plan after the main road was closed.',
'A ___ explanation helped every recruit follow the procedure.',
'Her ___ inspection found the missing screw.',
'The emergency call received a ___ response from the control room.',
'The team made a ___ decision to carry only essential supplies.',
'The route description was ___, so two groups chose different paths.',
'After the final climb, the hikers were completely ___.',
'The latest measurements forced the engineer to ___ the earlier estimate.',
'The design was simple and ___ for field use.',
'The lookout remained ___ for movement on the ridge.',
'All members supported the ___ proposal.',
'The report gives a ___ account of what the camera recorded.',
'The rumour was ___; no reliable source supported it.',
'Fallen rocks had ___ the narrow mountain road.',
'A short pause helped ___ the tension in the room.',
'The candidate gave a ___ example of the rule being discussed.',
'Accepting a mistake showed the recruit’s ___.',
'With only partial records, the result was still ___.',
'The stores officer divided the rations ___ among the teams.',
'On the icy road, the driver maintained a ___ speed.',
'The new recruits asked the instructor for ___.',
'The replacement part was ___ with the existing equipment.',
'There was a ___ improvement in radio reception after the repair.',
'The witness gave an ___ answer and avoided the question.',
'Despite the rough crossing, the sealed package remained ___.',
'The crew worked ___ until every vehicle was ready.',
'The repair cost was ___, so the unit chose replacement instead.',
'Before leaving, the cadet had to ___ the main points of the briefing.',
'The grid reference must be ___ to locate the observation post.',
'The warning required ___ action from the entire team.',
'The instructor followed a ___ plan for teaching map reading.',
'Even after the delay, the volunteers were ___ to help.',
'The river crossing was impossible with the ___ supply of boats.',
'The clerk must ___ each serial number before dispatch.',
'The revised diagram is ___ than the crowded original.',
'The team remained ___ and completed the task despite the setback.',
'The new evidence was ___ because it addressed the missing timeline.',
'A ___ mark on the map was almost impossible to see.',
'All personnel must ___ the safety procedure during the exercise.'
];
const completionAnswers=completion.map(x=>x[1]);
completionContext.forEach((sentence,i)=>{
  const answer=completionAnswers[i];
  const decoys=completionAnswers.filter((_,j)=>j!==i);
  addChoice('English','Sentence completion','Contextual vocabulary','Choose the best word to complete: “'+sentence+'”',answer,decoys,'“'+answer+'” best fits the context of the sentence.',i+40);
});
await writeFile(new URL('../content/expanded-practice-questions.json',import.meta.url),JSON.stringify(out,null,2)+'\n','utf8');
console.log('FINAL GENERATED BANK: '+out.length+' questions; every listed topic should contain 80 questions.');
const completionSecond=[
'Although the alarms sounded, the nurse kept a ___ tone.',
'After the closure, the bus driver had to ___ the route.',
'The diagram was ___ and showed every step in order.',
'The inspector gave the vehicle a ___ check before departure.',
'The rescue request received a ___ reply from the operations room.',
'The crew made a ___ choice to leave nonessential equipment behind.',
'The phrase could mean two different things, making the instruction ___.',
'By the time they reached the shelter, the hikers felt ___.',
'New survey data required us to ___ the original map.',
'The proposed method was simple and ___ in the field.',
'The sentry stayed ___ for any movement near the fence.',
'Every member agreed, so the vote was ___.',
'The witness recorded only ___ details from the scene.',
'The allegation was ___ because it had no supporting evidence.',
'A fallen tree had ___ the only road to the village.',
'Opening the windows helped ___ the smoke inside the room.',
'The example was ___ to the rule being taught.',
'Admitting the error demonstrated the cadet’s ___.',
'The forecast remained ___ because the data set was small.',
'The supplies were shared ___ across all four teams.',
'The driver maintained a ___ pace on the narrow road.',
'The new recruit asked the senior for ___.',
'The spare radio is ___ with the unit’s existing batteries.',
'The change produced a ___ increase in the signal range.',
'The witness gave an ___ response instead of a clear yes or no.',
'After the inspection, the container was still ___.',
'The crew worked ___ until every vehicle was checked.',
'The price was ___ for the small community to pay.',
'Before the examination, the student had to ___ the chapter’s main ideas.',
'The compass bearing must be ___ for the patrol to find the checkpoint.',
'The fire alarm created ___ for everyone in the building.',
'The course followed a ___ sequence from basic to advanced skills.',
'The volunteers were ___ to continue despite the late hour.',
'A ___ number of blankets meant some families needed another supply run.',
'The clerk must ___ every entry against the original register.',
'The updated chart is ___ because it uses larger labels.',
'The captain remained ___ and refused to abandon the search.',
'The new clue was ___ to locating the missing equipment.',
'A ___ scratch on the lens was almost invisible.',
'Every recruit must ___ the evacuation rules during a drill.'
];
completionContext.forEach((_,i)=>{
  const answer=completionAnswers[i];
  const decoys=completionAnswers.filter((_,j)=>j!==i);
  addChoice('English','Sentence completion','Contextual vocabulary','Choose the best word to complete: “'+completionSecond[i]+'”',answer,decoys,'“'+answer+'” best fits this context.',i+80);
});
const abateQuestion=out.find((q)=>q.id==='x-vocabulary-001');
if(abateQuestion)abateQuestion.prompt="In the sentence 'the storm began to abate', choose the word closest in meaning to 'abate'.";
await writeFile(new URL('../content/expanded-practice-questions.json',import.meta.url),JSON.stringify(out,null,2)+'\n','utf8');
console.log(JSON.stringify({generated:out.length,byTopic:out.reduce((m,q)=>(m[q.topic]=(m[q.topic]||0)+1,m),{})},null,2));
