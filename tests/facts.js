// Facts first: the rules record what happened as data, and the telling layer (src/tell.ts) writes the words.
//   1. The rules never import the telling layer, and never compose the words of a content line themselves.
//   2. Every kind of happening has words, and those words are exactly what the game used to write (checked here for
//      the kinds the bots rarely reach; the baseline's world hashes check the rest, night by night).
//   3. A live voice replaces what the person said, or is added after the line when nobody spoke.
// Usage: node tests/facts.js   (after npm run build; also run by tests/run.js)
const fs = require('fs');
const path = require('path');
const M = require(path.join(__dirname, '../dist/sim.js'))();

function check(R_) {
  const fails = [];
  const ok = (c, msg) => {
    if (!c) fails.push(msg);
  };

  // 1. Rules and telling stay apart.
  const SRC = path.join(__dirname, '../src');
  const ruleFiles = [
    ...fs.readdirSync(path.join(SRC, 'sim')).map(f => path.join(SRC, 'sim', f)),
    ...['core.ts', 'state.ts', 'words.ts', 'happened.ts', 'tuning.ts'].map(f => path.join(SRC, f))
  ].filter(f => f.endsWith('.ts') && !f.endsWith('index.ts')); // index only re-exports, for tests and the screen
  for (const f of ruleFiles) {
    const s = fs.readFileSync(f, 'utf8');
    ok(!/from '[./]*\/?tell\.ts'/.test(s), `${path.relative(SRC, f)} imports the telling layer`);
    // A content line passes content's words through; it is never built from a template in the rules.
    ok(!/k: 'line',\s*t: `/.test(s), `${path.relative(SRC, f)} writes the words of a content line itself`);
    // Nor is overnight news or a remark: who says it, then a happening or fixed words, never a template.
    ok(
      !/(?:\.push\(\[|aboutYou\(\w+, \[|said\()\s*[^,\[\]()]+(?:\([^()]*\))?,\s*(?:[^,\[\]]*\?\s*)?`/.test(s),
      `${path.relative(SRC, f)} builds the words of news or a remark itself`
    );
    // Nor is a menu entry: what it says, and its hint, are an offer the screen words (src/menu.ts) or fixed words.
    ok(!/\b(?:l|h|hint): (?:\([^)]*\) => )?`/.test(s), `${path.relative(SRC, f)} builds a menu label or hint itself`);
    ok(!/from '[./]*\/?menu\.ts'/.test(s) || f.endsWith('index.ts'), `${path.relative(SRC, f)} imports the menu words`);
  }
  ok(
    /from '[./]*\/?menu\.ts'/.test(fs.readFileSync(path.join(SRC, 'sim/index.ts'), 'utf8')),
    'tests reach the menu words'
  );

  // 2. The words for each kind. Every kind must be covered here or by the bots (see below).
  const corner = Object.keys(M.CORNERS)[0],
    racket = Object.keys(M.RACKETS)[0],
    C = M.CORNERS[corner],
    R = M.RACKETS[racket].n;
  const WORDS = [
    [{ k: 'jazNo' }, 'Jaz: “After what you did to Kai? No chance.”'],
    [{ k: 'barlowGate' }, "Barlow pockets it without looking down. “Gate's open to you this week. I never saw you.”"],
    [
      { k: 'dunn', knows: 'A regular face hanging round the High Street shops' },
      "Dunn, quietly: “They've got this on you: a regular face hanging round the High Street shops.”"
    ],
    [{ k: 'dunn', knows: null }, 'Dunn shrugs. “Nothing on you up at Central. Yet.”'],
    [
      { k: 'askAround', lead: 'Nell: “They say ', knows: 'A regular face hanging round the High Street shops' },
      'Nell: “They say a regular face hanging round the High Street shops.”'
    ],
    [{ k: 'onCorner', who: 'taz', corner }, `Taz is working the ${C} from tonight.`],
    [{ k: 'onRacket', who: 'dex', racket, firm: 'the Novaks' }, `Dex is running the ${R} for the Novaks from tonight.`],
    [{ k: 'offRacket', who: 'dex', racket }, `Dex is off the ${R}.`],
    [{ k: 'hostel', cash: 15 }, 'You paid £15 for a bunk at the hostel tonight. A locker, a curfew, and a bed.'],
    [
      { k: 'moved', into: "Sully's flat", cash: 100, brought: true },
      "You moved into Sully's flat. £100 up front. You brought your things with you. The police will have to find you all over again."
    ],
    [
      { k: 'moved', into: "Sully's flat", cash: 100, brought: false },
      "You moved into Sully's flat. £100 up front. The police will have to find you all over again."
    ],
    [
      { k: 'phoneLine', who: 'ricky', cash: 300, line: 4, supply: 6 },
      "Paid Ricky £300 for the phone, 4 regular customers and 6 deals. It'll ring tonight: every night you've got deals, they'll buy some."
    ],
    [{ k: 'staked', who: 'dawn', cash: 200 }, 'Gave Dawn £200. Now you wait.'],
    [
      { k: 'fergal', n: 1, item: { n: 'Copper pipe', k: 'goods' }, cash: 30 },
      'Fergal weighed the copper pipe and paid £30. “Same again whenever.”'
    ],
    [{ k: 'fergal', n: 3, item: null, cash: 30 }, 'Fergal weighed it all and paid £30. “Same again whenever.”'],
    [
      { k: 'buyer', buyer: 'gaz', n: 2, item: null, cash: 90, left: true },
      "Gaz looked over 2 items and counted out £90. He wasn't interested in the rest."
    ],
    [
      { k: 'buyer', buyer: 'gaz', n: 1, item: { n: 'Car', k: 'car' }, cash: 90, left: false },
      'Gaz looked over the car and counted out £90.'
    ],
    [
      {
        k: 'withGot',
        got: [{ f: { k: 'line', t: 'Got a phone. Bernie should pay about £50.' }, c: 'good' }],
        sale: { k: 'bernieOne', item: { n: 'Phone', k: 'phone' }, cash: 48, glut: null },
        it: { n: 'Phone', k: 'phone' }
      },
      'Got a phone. Bernie gave you £48 for it.'
    ],
    [
      { k: 'orderPaid', item: 'drill', pay: 80, by: 'jaz', keep: 40 },
      'Bernie paid £80 for the drill. Jaz took a cut for getting it: you keep £40.'
    ],
    [{ k: 'orderPaid', item: 'drill', pay: 80, by: null, keep: 80 }, 'Bernie paid £80 for the drill.'],
    [{ k: 'lockupDue', by: 20, held: true }, "Lock-up rent's up today. Pay me again by Sat 22 Mar or I clear it out."],
    [{ k: 'lockupLast' }, "Last chance on the lock-up. I clear it tomorrow night if you haven't paid."],
    [{ k: 'askAroundOld' }, "Nobody's heard anything you haven't already. What the police have on you, you know."],
    [
      { k: 'askedAboutLook', look: 'grey hoodie' },
      "PC Reid was asking me about someone in a grey hoodie. That's not you, is it?"
    ],
    [
      { k: 'orderLapsed', item: 'drill' },
      "My buyer's found his drill somewhere else. Come and see me when you want another."
    ],
    [{ k: 'vanCaught' }, 'The driver came back early with a mate. You walked off before it turned into anything.'],
    [{ k: 'connieVan', cash: 250 }, 'Connie listened, then counted out £250. “Thursdays. Mick, write that down.”'],
    [{ k: 'jazSully' }, "Jaz: “Sully's been talking to PC Reid about you. I'm sorry, mate.”"],
    [
      { k: 'policeKnow', who: 'jaz', knows: 'Known to sleep rough on the Ferndale estate' },
      'Jaz: “Word is the police know this: known to sleep rough on the Ferndale estate.”'
    ],
    [{ k: 'hitBack', who: 'taz' }, "Taz hit back. You're hurt and lose your next action."],
    // Night news, remarks and story outcomes (step 6 part 2).
    [
      { k: 'pikeKnows', knows: 'The same thief working the station at rush hour' },
      'Heard Pike talking. They know this: the same thief working the station at rush hour.'
    ],
    [
      { k: 'crawling', at: 'station' },
      "Kilnfield station's crawling with police. Someone's been taking the mick there."
    ],
    [{ k: 'askingAfter', who: 'nadia', at: 'crown' }, 'Nadia wants a word. Find her at The Crown.'],
    [{ k: 'grassFact', who: 'ricky' }, 'Ricky Doyle has been talking to the police about you'],
    [{ k: 'namedFact', who: 'sully' }, 'Sean “Sully” Sullivan named you in a police interview'],
    [{ k: 'cornerTaken', corner }, "They've taken back the North Tower corner."],
    [{ k: 'muscleWith', who: 'lee' }, 'Lee was with you. Mick came off worse.'],
    [{ k: 'plotterBacksDown', who: 'dex' }, "Dex backs down in front of the whole garage. Nobody's talking now."],
    [{ k: 'plotterWalks', who: 'dex' }, "Dex walks out. They'll turn up somewhere. Probably with Connie."],
    [{ k: 'plotterBought', who: 'dex' }, 'Dex takes the envelope and stops talking. For now.'],
    [{ k: 'groupView', group: 'The estate', view: 'Wary of you' }, 'The estate are wary of you. Watch yourself.'],
    [
      { k: 'order', item: 'pair of designer sunglasses', at: 'retail', pay: 120 },
      "Bernie wants a pair of designer sunglasses from Retail park. He'll pay £120."
    ],
    [
      { k: 'webbComing' },
      "Webb was round asking where you're sleeping these days. They're coming for you. Tomorrow, I reckon."
    ],
    [{ k: 'runsOwn', firm: 'the Lock-up firm' }, 'Runs the Lock-up firm for you'],
    [{ k: 'copKnowsYou', cop: 'webb', hard: false }, 'DS Marcus Webb knows your face now. Asked me who you run with.'],
    [{ k: 'copKnowsYou', cop: 'reid', hard: true }, 'PC Hannah Reid has got it in for you. Stay out of her way.'],
    [{ k: 'raided', n: 2 }, 'Police kicked your door in at six this morning. They carried out 2 things in bags.'],
    [{ k: 'rkNothing', racket }, 'Nothing to sell on the dealing round.'],
    [{ k: 'rkNoMoney', racket }, 'No money for the dealing round this week.'],
    [{ k: 'rkSupply', racket, deals: 3 }, 'The dealing round brought back 3 deals.'],
    [{ k: 'rkLifted', who: 'taz', racket }, 'Taz was lifted working the dealing round. Out for three days.'],
    [{ k: 'rkWeek', cash: 240 }, 'Your rackets made you £240 this week.'],
    [
      { k: 'ownUnrun', who: 'taz', firm: 'the Crew' },
      "With Taz gone, the Crew has nobody running it. It's yours to run again."
    ],
    [
      { k: 'managerWarns', who: 'taz', firm: 'the Crew', first: true },
      "Word is Taz has been running the Crew like it's his own."
    ],
    [{ k: 'managerWarns', who: 'taz', firm: 'the Crew', first: false }, 'Taz has stopped picking up when you ring.'],
    [
      { k: 'ownTaken', who: 'taz', firm: 'the Crew' },
      "Taz has taken the Crew for himself, rackets and all. It doesn't answer to you any more."
    ],
    [
      { k: 'founded', firm: 'the Crew', boss: true },
      "The Crew it is. You can't run this and the Arches both: one of them needs someone in charge."
    ],
    [
      { k: 'founded', firm: 'the Crew', boss: false },
      "The Crew it is. Put your crew on the rackets from the places they're run, or from their cards."
    ],
    [{ k: 'runsFor', who: 'taz', firm: 'the Arches' }, 'Taz runs the Arches for you now.'],
    [{ k: 'ownPromise', who: 'taz', ok: true }, 'Taz takes your word. For now.'],
    [
      { k: 'ownPromise', who: 'taz', ok: false },
      "Taz doesn't think enough of you to take your word. The Arches will come for you."
    ],
    [{ k: 'archesBoss', who: 'shona' }, 'Shona runs the Arches now.'],
    [{ k: 'walkedFrom', who: 'dex', next: 'shona' }, "Dex won't work for Shona and has walked away."],
    [{ k: 'staysOn', who: 'lee' }, 'Lee stays on, for now. Watch that space.'],
    [{ k: 'backedPaid', who: 'dex' }, "Dex hasn't forgotten who backed them. The North Tower corner is yours."],
    [{ k: 'noTime', who: 'lee' }, 'Lee has no time for you. Expect trouble from the Arches.'],
    [{ k: 'cornerLifted', who: 'taz', corner }, 'Taz got lifted on the North Tower corner.'],
    [
      { k: 'cornerRent', cash: 100, corner, due: 9 },
      '£100 went to the Arches for the North Tower corner. Next due Tue 11 Mar.'
    ],
    [
      { k: 'cornerLost', cash: 100, corner },
      "You couldn't find £100 for the North Tower corner. The Arches have taken it back."
    ],
    [
      { k: 'archesWork', vouch: 'lee', quiet: false },
      "Lee says you're alright. If you want work, come to the Arches. Packages to the estate, fifty a run. Don't open them."
    ],
    [
      { k: 'archesWork', vouch: null, quiet: true },
      "You've been about and you keep your mouth shut. If you want work, come to the Arches. Packages to the estate, fifty a run. Don't open them."
    ],
    [
      { k: 'archesLonger', runs: 2, boss: 'ray' },
      "2 runs and not one went missing. Ray's noticed. There's a longer one if you want it, from the Arches over to Saltwharf. Ninety quid."
    ],
    [{ k: 'wontWork', who: 'lee' }, "Lee won't work for you and has walked."],
    [{ k: 'hasGone', who: 'lee' }, 'Lee has gone.'],
    [{ k: 'alreadyRun', firm: 'the Novaks' }, 'You already run the Novaks. Someone has to run the Arches for you.'],
    [
      { k: 'plotBeaten', mine: ['lee', 'taz'], who: 'dex' },
      'Lee and Taz stood with you. Dex is out of Kilnfield by nightfall.'
    ],
    [
      { k: 'plotLost', who: 'dex', theirs: ['shona'] },
      "It's over. Dex runs the Arches now, and you're back on the street with a black eye. Shona went with them."
    ],
    [
      { k: 'succeeded', firm: 'novak', why: 'Marek was arrested.', next: 'ilona' },
      'Marek was arrested. Ilona runs the Novaks now.'
    ],
    [{ k: 'succeeded', firm: 'novak', why: '', next: null }, 'Nobody is left to run the Novaks.'],
    [{ k: 'bossArrested', who: 'marek' }, 'Marek was arrested.'],
    [{ k: 'tribute', who: 'ilona', cash: 50, firm: 'novak' }, 'Ilona sent up £50 from the Novaks this week.'],
    [
      { k: 'firmTurned', who: 'ilona', firm: 'novak' },
      "Ilona doesn't send money any more. The Novaks don't answer to you now."
    ],
    [
      { k: 'firmWatched', who: 'ilona', firm: 'novak' },
      'Police have been sitting outside Novak Haulage. Ilona should be careful.'
    ],
    // What the police know, when it was made in play, is told the same wherever it's repeated.
    [
      { k: 'pike', knows: { k: 'grassFact', who: 'jaz' } },
      "Pike pockets the money. “They've got this on you: Jaz Okafor has been talking to the police about you.”"
    ],
    [
      { k: 'warnKnows', knows: { k: 'namedFact', who: 'taz' } },
      'Watch yourself. Word is the police know this: Tariq “Taz” Hussain named you in a police interview.'
    ],
    [
      { k: 'patternFact', n: 3, noun: 'jobs like this', at: 'ferndale', since: 1 },
      'Police have linked 3 jobs like this at Ferndale estate since Mon 3 Mar'
    ],
    [
      { k: 'patternFact', n: 3, noun: 'jobs like this', at: 'ferndale' },
      'Police have linked 3 jobs like this at Ferndale estate'
    ],
    [{ k: 'raidFact', n: 1 }, "Police raided your home and found 1 thing that weren't yours to have"],
    [{ k: 'leftBehind', n: 1, item: 'Drill' }, 'With nowhere to keep it, you left the drill behind.'],
    [{ k: 'leftBehind', n: 3, item: null }, 'With nowhere to keep it, you left 3 things behind.'],
    [{ k: 'sofaNights', n: 4 }, "That's four nights. I've got my own stuff going on. Sort yourself out."],
    [{ k: 'roughStop', n: 1 }, 'Two officers woke you at five and turned out your pockets. They took what you had.'],
    [{ k: 'evicted', lost: true }, "You're out. Whatever you left, I've binned. Don't come back."],
    [
      { k: 'evictNotice', days: 3 },
      "I've had the police through my door because of you. You've got 3 days to get out."
    ],
    [
      { k: 'phoneRang', n: 2, cash: 50, grew: true, out: true },
      "The dealer's phone rang. You sold 2 deals for £50. A new number, too: word's getting round. That's you out."
    ],
    [
      { k: 'phoneDry', gone: false },
      "The dealer's phone kept ringing. You had nothing to sell, and one customer won't call again."
    ],
    [{ k: 'phoneDry', gone: true }, "The dealer's phone has gone quiet. Those customers buy elsewhere now."],
    [
      { k: 'phoneSeized' },
      "When they arrested you, the police kept the dealer's phone. Its customers will buy elsewhere now."
    ],
    [{ k: 'landed', cash: 400 }, 'It landed. £400, like I said.'],
    [
      { k: 'caseClosing', look: 'Someone in a grey hoodie is behind the thefts', sol: true },
      "Webb's nearly got enough on you. Keep your head down for a bit, change your look (they've got \"someone in a grey hoodie is behind the thefts\"), get a solicitor if you can, and don't keep anything at the flat."
    ],
    [
      { k: 'caseClosing', look: null, sol: false },
      "Webb's nearly got enough on you. Keep your head down for a bit and don't keep anything at the flat."
    ],
    [{ k: 'copWrites', who: 'webb' }, 'DS Marcus Webb looks up, then back down at the file. They wrote something.'],
    [{ k: 'bentFact', who: 'dunn' }, 'PC Sam Dunn told Professional Standards you paid him'],
    [{ k: 'offeredFact', who: 'reid' }, 'You offered PC Hannah Reid a bribe'],
    [
      { k: 'bentBurned', who: 'pike' },
      "Word comes that PCSO Gary Pike has been suspended. Professional Standards had been watching him, and he's told them everything, you included."
    ],
    [
      { k: 'bentDid', who: 'pike', ask: 'lose' },
      'PCSO Gary Pike takes the envelope. The newest thing on your file goes missing.'
    ],
    [{ k: 'stashed', n: 2, left: 1 }, "Left 2 things at home. No room for the other 1. You're still carrying it."],
    [{ k: 'crewTired', days: 7 }, "“That's 7 days straight. I need a day off, yeah? Give me one and I'm all yours.”"],
    [{ k: 'crewHot' }, '“I think the police are onto me. I should keep my head down for a bit.”'],
    [{ k: 'crewLow', who: 'jaz', until: 5 }, 'Jaz takes the money and stays out of sight until Fri 7 Mar.'],
    [{ k: 'cardsLost' }, 'Lost the lot. Ricky reckons the dealer was marking the cards.'],
    [{ k: 'dealt', by: 'jaz', n: 2, cash: 40, wary: '' }, 'Jaz sold 2 deals on the estate for £40 after their cut.'],
    [
      { k: 'webbVan' },
      'Webb wrote it all down without looking up. “Thursdays. Good.” He crossed something out on your file.'
    ],
    [{ k: 'intel', who: 'ricky', said: 'Ray takes his cut on a Friday.' }, 'Ricky: “Ray takes his cut on a Friday.”'],
    [
      { k: 'kai' },
      'You gave Kai £20 and told him to stay off the corners. He looked at you like nobody had said that before.'
    ],
    [
      { k: 'gazetteKnows', knows: 'Someone in a grey hoodie is behind the thefts' },
      'A Gazette story about a police operation in Kilnfield. Reading between the lines, they know: someone in a grey hoodie is behind the thefts.'
    ],
    [
      { k: 'credit', last: 1, crew: false, price: 10 },
      "Your phone's got one more day of credit. Credit's £10 a week on the High Street."
    ],
    [
      { k: 'credit', last: 0, crew: true, price: 10 },
      "That's the last of your phone's credit. From tomorrow you can't call your crew until you top it up. Credit's £10 a week on the High Street."
    ],
    [{ k: 'unpaid', cash: 40 }, "Where's my £40? I don't work for free."],
    [{ k: 'tipWon', cash: 120 }, 'It came off. £120.'],
    [{ k: 'tookCorner', corner: 'north' }, 'You took the North Tower corner. The Arches will want it back.'],
    [{ k: 'nothingNew' }, "Nobody had anything you hadn't heard already."],
    [
      { k: 'cardsWon', cash: 40 },
      'You walked out of the back room £40 up. A couple of the players noted your face, approvingly.'
    ],
    [{ k: 'riseRefused', who: 'jaz', walked: true }, "Jaz laughs. “Then find someone else.” They've walked."],
    [
      { k: 'madeLt', boss: 'ray', corner, crew: false, ray: true },
      `Ray nods once. “Good.” The ${C} is yours to run. It earns nothing until someone works it: you'll need crew. Jaz, Ricky, Nadia and Sully might be persuaded. When Ray goes, whenever that is, it's you he'll name.`
    ],
    [
      { k: 'cornerRented', boss: 'shona', corner, crew: true },
      `Shona thinks about it. “The ${C}. £100 a week. Don't make me regret it.” Put one of your crew on it (from their person card) and it sells for you every night.`
    ],
    [
      { k: 'retold', by: 'Jaz', teller: 'Taz', said: { k: 'landed', cash: 400 }, d: 1, day: 3, hearsay: false },
      'Did you hear what Jaz was saying, on Monday? “It landed. £400, like I said.”'
    ],
    [
      { k: 'retold', by: 'Taz', teller: 'Taz', said: 'Ray is in Spain.', d: 2, day: 3, hearsay: true },
      'Did you hear, yesterday? Ray is in Spain. Or so I heard.'
    ],
    [
      { k: 'pike', knows: 'Phone snatches by someone on foot, running towards Ferndale' },
      "Pike pockets the money. “They've got this on you: phone snatches by someone on foot, running towards Ferndale.”"
    ],
    [{ k: 'pike', knows: null }, 'Pike pockets the money. “Nothing on you. Yet. Come back next week.”'],
    [{ k: 'offCorner', who: 'taz', corner }, `Taz is off the ${C}.`],
    [{ k: 'refused', who: 'dex', said: 'No.' }, 'Dex: “No.”'],
    [{ k: 'takesRacket', who: 'dex', racket, firm: 'the Novaks' }, `Dex takes the ${R} on for the Novaks.`],
    [{ k: 'racketBack', who: 'dex', racket }, `Dex hands the ${R} back without a word.`],
    [{ k: 'cornersTake', cash: 45.4 }, 'Your corners brought in £45 overnight.'],
    [{ k: 'estateCut', cash: 200, supply: 60 }, "The estate's cut came in: £200, less £60 to stock your corners."],
    [{ k: 'estateCut', cash: 200, supply: 0 }, "The estate's cut came in: £200."],
    [
      { k: 'role', who: 'lee', role: 'muscle', was: 'taz' },
      'Lee is your muscle now. Taz heard about it before you could tell them.'
    ],
    [{ k: 'role', who: 'lee', role: 'muscle', was: null }, 'Lee is your muscle now.'],
    [{ k: 'garageEmpty' }, "The garage is empty. Nobody's waiting for you."],
    [
      { k: 'checkIn', who: 'taz', said: 'Things are ticking over.', sour: 'lee', noMoney: true },
      "Taz: “Things are ticking over. Lee's in a mood with you. And nobody's minding the money.”"
    ],
    [
      { k: 'checkIn', who: 'taz', said: 'Things are ticking over.', sour: null, noMoney: false },
      'Taz: “Things are ticking over.”'
    ],
    [
      { k: 'coupFailed', against: ['lee', 'dex', 'taz'], boss: 'ray' },
      "It went wrong. Lee, Dex and Taz held the garage, and you took a beating getting out. You've lost your corners and the Arches want you finished."
    ],
    [
      { k: 'coupFailed', against: [], boss: 'ray' },
      "It went wrong. Ray held the garage, and you took a beating getting out. You've lost your corners and the Arches want you finished."
    ],
    [
      { k: 'rentShort', cash: 12 },
      "You were £12 short on tonight's rent. It's been added to what you owe the landlord."
    ],
    [{ k: 'debtPaid', cash: 30 }, 'Paid £30 off what you owe the landlord.'],
    [{ k: 'landlordPaid', cash: 40, owe: 0, key: true }, 'Paid the landlord £40. You got a new key without a word.'],
    [{ k: 'landlordPaid', cash: 40, owe: 20, key: false }, 'Paid the landlord £40. You still owe £20.'],
    [{ k: 'landlordPaid', cash: 40, owe: 0, key: false }, 'Paid the landlord £40. All square.'],
    [
      { k: 'bernieOne', item: { n: 'Phone', k: 'phone' }, cash: 48, glut: 'phone' },
      "Bernie gave you £48 for the phone. “More phones? I can't shift them fast enough.”"
    ],
    [{ k: 'barlowBlind' }, 'Sgt Barlow looks straight through you. Money well spent.'],
    [
      { k: 'crewLifted', who: 'jaz', at: 'pawn' },
      `Jaz got lifted by the police at ${M.LOCS.pawn.n}. They'll be out of action for three days.`
    ],
    [{ k: 'crewRun', by: 'jaz', cash: 60, wary: '' }, 'Jaz did the run. You get £60 after their cut.'],
    [
      { k: 'emptyHanded', by: 'jaz', wary: ' The place is warier since last time.' },
      'Jaz came back empty-handed. The place is warier since last time.'
    ],
    [
      { k: 'vanBuy', cash: 120, deals: 6 },
      "Kostas took you round the back. £120 for 6 deals straight off Ray's van. “You didn't get these here.”"
    ],
    [
      { k: 'vanHit', deals: 8 },
      "You had the back of the van open before the driver finished his cigarette. 8 deals of Ray's gear."
    ],
    [
      { k: 'all', parts: [{ k: 'line', t: 'One.' }, { k: 'garageEmpty' }] },
      "One. The garage is empty. Nobody's waiting for you."
    ],
    [
      {
        k: 'tipHeard',
        parts: [
          { f: { k: 'line', t: 'A.' }, c: '' },
          { f: { k: 'line', t: 'B.' }, c: '' }
        ]
      },
      'A. B.'
    ],
    [
      { k: 'tipDone', who: 'taz', what: 'Do the vans', parts: [{ f: { k: 'line', t: 'It came off.' }, c: 'good' }] },
      "★ Taz's tip, do the vans: It came off."
    ]
  ];
  const told = new Set();
  for (const [f, want] of WORDS) {
    told.add(f.k);
    const got = M.tell(f);
    ok(got === want, `${f.k}: told as ${JSON.stringify(got)}, should be ${JSON.stringify(want)}`);
  }
  // Kinds the bots reach in a short run are checked by the baseline instead (their words are hashed night by night).
  const B = require('./baseline.js'),
    played = new Set();
  const walk = f => {
    if (!f) return;
    played.add(f.k);
    (f.parts || []).forEach(p => walk(p.f || p));
    (f.got || []).forEach(p => walk(p.f));
    if (f.sale) walk(f.sale);
  };
  for (const [, [bot, opts]] of Object.entries(B.bots(R_)))
    R_.play(
      bot,
      1,
      30,
      G => G.S.today.forEach(l => walk(l.f)),
      opts,
      require(path.join(__dirname, '../dist/sim.js'))()
    );
  for (const k of Object.keys(M.TELL))
    ok(told.has(k) || played.has(k), `${k}: no words checked (not in WORDS here, and the bots never reach it)`);
  // Words never come out broken, whatever the bots did.
  ok(![...played].includes(undefined), 'a happening without a kind');

  // 3. Live voices.
  ok(
    M.lineText({ f: { k: 'talk', who: 'jaz', said: 'Alright.' }, vq: { who: 'jaz', t: 'You again?' } }) ===
      'Jaz: “You again?”',
    'a live voice replaces what the person said'
  );
  ok(
    M.lineText({ f: { k: 'garageEmpty' }, vq: { who: 'taz', t: 'Quiet one.' } }) ===
      "The garage is empty. Nobody's waiting for you. Taz: “Quiet one.”",
    'a live voice is added after a line where nobody spoke'
  );
  ok(M.lineText({ t: 'An old line.', c: '' }) === 'An old line.', 'a line from an older save keeps its words');
  return fails;
}
module.exports = { check };
if (require.main === module) {
  const f = check(require('./run.js'));
  f.forEach(m => console.log('  FAIL ' + m));
  console.log(f.length ? `${f.length} failure(s)` : 'Facts: all passed');
  process.exit(f.length ? 1 : 0);
}
