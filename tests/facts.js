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
  }
  // Lines the rules still build out of words, to be turned into happenings in step 6 part 2.
  const LEFT = { 'sim/boss.ts': /k: 'line', t: l\.join\(' '\)/ };
  for (const [f, re] of Object.entries(LEFT))
    ok(re.test(fs.readFileSync(path.join(SRC, f), 'utf8')), `${f}: a known leftover has gone; take it off the list`);

  // 2. The words for each kind. Every kind must be covered here or by the bots (see below).
  const corner = Object.keys(M.CORNERS)[0],
    racket = Object.keys(M.RACKETS)[0],
    C = M.CORNERS[corner],
    R = M.RACKETS[racket].n;
  const WORDS = [
    [{ k: 'jazNo' }, 'Jaz: “After what you did to Kai? No chance.”'],
    [{ k: 'barlowGate' }, "Barlow pockets it without looking down. “Gate's open to you this week. I never saw you.”"],
    [{ k: 'dunn', knows: 'A Car' }, "Dunn, quietly: “They've got this on you: a car.”"],
    [{ k: 'dunn', knows: null }, 'Dunn shrugs. “Nothing on you up at Central. Yet.”'],
    [{ k: 'askAround', lead: 'Nell: “They say ', knows: 'A Car' }, 'Nell: “They say a car.”'],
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
      { k: 'fergal', n: 1, item: 'the copper pipe', cash: 30 },
      'Fergal weighed the copper pipe and paid £30. “Same again whenever.”'
    ],
    [{ k: 'fergal', n: 3, item: null, cash: 30 }, 'Fergal weighed it all and paid £30. “Same again whenever.”'],
    [
      { k: 'buyer', buyer: 'gaz', n: 2, item: null, cash: 90, left: true },
      "Gaz looked over 2 items and counted out £90. He wasn't interested in the rest."
    ],
    [
      { k: 'buyer', buyer: 'gaz', n: 1, item: 'the car', cash: 90, left: false },
      'Gaz looked over the car and counted out £90.'
    ],
    [
      {
        k: 'withGot',
        got: [{ f: { k: 'line', t: 'Got a phone. Bernie should pay about £50.' }, c: 'good' }],
        sale: { k: 'bernieOne', item: 'the phone', cash: 48, glut: null },
        it: 'the phone'
      },
      'Got a phone. Bernie gave you £48 for it.'
    ],
    [
      { k: 'orderPaid', item: 'drill', pay: 80, by: 'jaz', keep: 40 },
      'Bernie paid £80 for the drill. Jaz took a cut for getting it: you keep £40.'
    ],
    [{ k: 'orderPaid', item: 'drill', pay: 80, by: null, keep: 80 }, 'Bernie paid £80 for the drill.'],
    [{ k: 'vanCaught' }, 'The driver came back early with a mate. You walked off before it turned into anything.'],
    [{ k: 'connieVan', cash: 250 }, 'Connie listened, then counted out £250. “Thursdays. Mick, write that down.”'],
    [{ k: 'jazSully' }, "Jaz: “Sully's been talking to PC Reid about you. I'm sorry, mate.”"],
    [{ k: 'policeKnow', who: 'jaz', knows: 'You Were Seen' }, 'Jaz: “Word is the police know this: you were seen.”'],
    [{ k: 'hitBack', who: 'taz' }, "Taz hit back. You're hurt and lose your next action."],
    [{ k: 'pike', knows: 'A Car' }, "Pike pockets the money. “They've got this on you: a car.”"],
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
      { k: 'bernieOne', item: 'the phone', cash: 48, glut: 'phone' },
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
