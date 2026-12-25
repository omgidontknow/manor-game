// Story events, as data. Each night the first event (in list order) whose conditions all hold is shown.
// when: conditions (vocabulary in sim/verbs.js and sim/stories.js); repeats: can happen more than once.
// A choice: l (label), h (hint), needs, do (effects), say (words shown after; effects may add their own).
// Ids written @boss, @riser, @plotter, @warner mean whoever holds that place in the story right now.
import type { StoryDef } from '../types.ts';
const STORIES: StoryDef[] = [
  {
    id: 'war',
    repeats: 1,
    when: [['war'], ['chance', 0.25]],
    title: 'The Arches come for you',
    text: '{warParty} catch you on Tower Road.',
    choices: [
      { l: 'Take it', do: [['archesHit']] },
      {
        l: 'Pay £{peace} for peace',
        needs: [['cashFor', 'arches.peace']],
        do: [
          ['spendFor', 'arches.peace'],
          ['ar', 'war', false],
          ['remember', '@boss', 'paid-for-peace', 2, 'money', { t: 1 }]
        ],
        say: "{bossName} takes the money. The war's over. For now."
      }
    ]
  },
  {
    id: 'velvetWar',
    repeats: 1,
    when: [
      ['flag', 'vwar'],
      ['chance', 0.25]
    ],
    title: "Velvet's doormen find you",
    text: 'Rocco and two doormen catch you outside the Vine.',
    choices: [
      { l: 'Take it', do: [['velvetHit']] },
      {
        l: 'Pay £200 for peace',
        needs: [['cash', 200]],
        do: [
          ['add', 'cash', -200],
          ['flagSet', 'vwar', 0]
        ],
        say: 'Saskia takes the money in an envelope. “Julian appreciates good manners.”'
      }
    ]
  },
  {
    id: 'wharfWar',
    repeats: 1,
    when: [
      ['flag', 'wwar'],
      ['chance', 0.25]
    ],
    title: 'Saltwharf comes over the river',
    text: 'Mick and two dockers catch you on Wharf Road.',
    choices: [{ l: 'Take it', do: [['wharfHit']] }]
  },
  {
    id: 'plotMove',
    repeats: 1,
    when: [['plotMove']],
    title: 'A move on you',
    text: 'You walk into the Arches and the room goes quiet. {plotter} is sitting in your chair.',
    choices: [{ l: 'Stand your ground', do: [['resolvePlot']] }]
  },
  {
    id: 'plotWarn',
    repeats: 1,
    when: [['plotWarning']],
    title: 'A quiet word',
    text: "{warner} waits until you're alone. “{plotter}'s been talking to people. About you. About how things would be different.”",
    choices: [
      { l: 'Front up to them', h: "They'll back down, or they'll go", do: [['frontUpToPlotter']] },
      { l: 'Buy them off, £200', needs: [['cash', 200]], h: 'Money now, loyalty maybe', do: [['buyOffPlotter']] },
      {
        l: 'Let it play out',
        do: [['ignoreWarning']],
        say: "You thank them and do nothing. They look at you like you've made a mistake."
      }
    ]
  },
  {
    id: 'grassOut',
    when: [
      ['flag', 'grass'],
      ['!flag', 'grassOut'],
      ['chance', 0.2]
    ],
    title: 'Word gets out',
    text: "Sully's been talking. Pike's been talking. By the time it reaches the Crown the story is simple: you gave Ray to the police.",
    choices: [
      {
        l: 'Carry on',
        do: [
          ['flagSet', 'grassOut', 1],
          ['rep', -3, 'ferndale'],
          [
            'rememberAll',
            ['dex', 'shona', 'lee', 'taz', 'ricky', 'bernie', 'nadia'],
            'grassed-to-the-police',
            4,
            'threat',
            { t: -3, r: -2 }
          ]
        ],
        say: 'Doors close. People stop talking when you walk in. Being known as a grass will follow you.'
      }
    ]
  },
  {
    id: 'coup',
    when: [['bossIs', 'ray'], ['!ar', 'dexOut'], ['gripBelow', 4], ['dexReady']],
    title: 'Dex makes his move',
    text: 'Word goes round the estate fast: Dex is moving on Ray tonight.{coupCall}',
    choices: [
      {
        l: 'Be there',
        h: 'Your weight could tip it. You could get hurt',
        needs: [['backed', 'dex']],
        do: [['dexCoup', true]]
      },
      { l: 'Keep your head down', do: [['dexCoup', false]] }
    ]
  },
  {
    id: 'rayRetire',
    when: [
      ['bossIs', 'ray'],
      ['ar', 'lt'],
      ['present', 'ray'],
      ['gripBelow', 'boss.retireGrip'],
      ['rayCaseAtLeast', 'boss.retireCase'],
      ['regardAtLeast', 'ray', 'boss.retireRegard']
    ],
    title: 'Ray is tired',
    text: "Ray pours two drinks at ten in the morning. “Webb's close. My grip's gone. I can feel it.” He slides a key across the table. “{pension} a week, every week, and I'm in Spain by the end of the week.”",
    choices: [
      {
        l: 'Take the Arches, pay Ray {pension} a week',
        h: "A calm handover. Ray stays in people's ears",
        do: [['rayRetires']]
      },
      {
        l: '“Not yet.”',
        do: [['remember', 'ray', 'wasnt-ready', 1, 'talk', { t: -0.5 }]],
        say: 'Ray shrugs and drinks both.'
      }
    ]
  },
  {
    id: 'ltOffer',
    when: [['ltOffer']],
    title: '{bossName} wants a word',
    text: "{ltIntro} “You've done {runs} runs and never once been short. {dexWantsChair}I need someone I can trust. Be my lieutenant.”",
    choices: [
      { l: 'Take it', h: "They'll count on you. Not everyone at the Arches will be pleased", do: [['takeLieutenant']] },
      {
        l: 'Turn it down',
        h: 'You stay your own person',
        do: [
          ['remember', '@boss', 'turned-me-down', 2, 'talk', { t: -1, r: 0.5 }],
          ['ar', 'runs', -99]
        ],
        say: '“Shame.” They mean it.'
      }
    ]
  },
  {
    id: 'connieTest',
    when: [['boss'], ['daysAsBoss', 3], ['present', 'connie'], ['!flag', 'connieTest']],
    title: 'Connie Hale comes calling',
    text: "A Saltwharf car pulls up by the Arches. Mick gets out, then Connie. “New management. Congratulations. I'd like the Rec ground corner for my people. Or we could do business: you buy your supply from me, cheaper than you get it now.”",
    choices: [
      {
        l: 'Give her the corner',
        h: "Peace with Saltwharf. Your people will think you're soft",
        do: [
          ['flagSet', 'connieTest', 1],
          ['cornerTo', 'rec', 'wharf'],
          ['arAdd', 'grip', -1],
          ['remember', 'connie', 'gave-me-a-corner', 3, 'favour', { t: 2, r: -1 }]
        ],
        say: "Connie smiles. Your own people don't."
      },
      {
        l: 'Buy your supply from her',
        h: 'Cheaper supply. Connie gets a hand in your business',
        do: [
          ['flagSet', 'connieTest', 1],
          ['ar', 'connie', 1],
          ['remember', 'connie', 'buys-from-me', 2, 'money', { t: 1.5, r: 1 }]
        ],
        say: 'You shake on it. Your corners cost less to stock, and Connie knows exactly how much you sell.'
      },
      {
        l: 'Tell her no',
        h: 'Saltwharf will test you',
        do: [
          ['flagSet', 'connieTest', 1],
          ['flagSet', 'wwar', 1],
          ['remember', 'connie', 'turned-me-down', 3, 'threat', { t: -2, r: 1.5 }],
          ['arAdd', 'grip', 0.5]
        ],
        say: 'Connie gets back in the car without a word. Mick takes a long look at the Arches before he follows.'
      }
    ]
  },
  {
    id: 'shonaCatch',
    when: [
      ['flag', 'watchDex'],
      ['daysSinceFlag', 'watchDex', 2],
      ['!ar', 'dexOut'],
      ['bossIs', 'ray']
    ],
    title: 'You saw something',
    text: "Behind the Arches you watch Dex peel notes off Kai's takings before the bag goes in to Shona. He doesn't see you.",
    choices: [
      {
        l: 'Tell Shona',
        h: 'Dex will be finished at the Arches',
        do: [
          ['ar', 'dexOut', true],
          ['setRole', 'dex', 'Thrown out of the Arches for skimming. Drinks at the Crown'],
          ['remember', 'shona', 'caught-dex-for-me', 5, 'favour', { t: 3, r: 2 }],
          ['ar', 'backed', 'shona'],
          ['rep', 1],
          [
            'chance',
            0.5,
            [
              ['remember', 'dex', 'grassed-me-to-shona', 6, 'threat', { t: -6 }],
              ['line', 'Ray throws Dex out. Shona owes you. And somehow Dex knows it was you.']
            ],
            [['line', 'Ray throws Dex out. Shona owes you, and Dex has no idea who saw him.']]
          ]
        ]
      },
      {
        l: 'Use it on Dex',
        h: 'Make Dex owe you instead',
        do: [
          ['remember', 'dex', 'has-something-on-me', 4, 'threat', { fe: 4, t: -1 }],
          ['cornerTo', 'south', 'you']
        ],
        say: 'You tell Dex what you saw. He goes very still. “What do you want?” The South Tower corner, it turns out.'
      },
      { l: 'Keep it to yourself', say: 'Some things are worth more unsaid. For now.' }
    ]
  },
  {
    id: 'webbDeal',
    when: [
      ['caseAtLeast', 8],
      ['present', 'ray'],
      ['bossIs', 'ray'],
      ['!flag', 'webbDeal']
    ],
    title: 'DS Webb buys you a coffee',
    // not "at the Olympia": the event can come before you've ever been there
    text: "Webb finds you on the street and steers you into a café, two coffees already on the table. “I know what you've been doing. I don't care. I care about Ray Coyle. Give me something on Ray and your file goes in a drawer.”",
    choices: [
      {
        l: 'Give him Ray',
        // you can only give him what you know: the Thursday van at the Olympia (Ricky's word, or Kostas')
        needs: [['flag', 'kostasLead']],
        h: "Only if you know something worth telling. Your case shrinks. If it gets out, you're a grass",
        do: [
          ['flagSet', 'webbDeal', 1],
          ['flagSet', 'grass', 1],
          ['halveCase'],
          ['arAdd', 'webbRay', 6],
          ['remember', 'webb', 'gave-me-ray', 4, 'favour', { t: 3 }]
        ],
        say: 'You tell him about the Thursday van. Webb writes it down and leaves without finishing his coffee.'
      },
      {
        l: 'Say nothing',
        // keeping quiet isn't evidence: it costs your case nothing (it used to add 3, and restart the cold-case clock)
        h: "He'll respect it. Your case stays as it is",
        do: [
          ['flagSet', 'webbDeal', 1],
          ['remember', 'webb', 'kept-quiet', 2, 'talk', { r: 2 }]
        ],
        say: "You finish your coffee. Webb smiles like he expected that. “We'll speak again.”"
      }
    ]
  },
  {
    id: 'tax',
    repeats: 1,
    when: [['notBoss'], ['dealsThisWeek', 3], ['daysSinceTax', 7], ['notWar'], ['regardBelow', '@boss', 5]],
    title: 'The Arches want their cut',
    text: "{taxCollector} blocks your way on the estate. “You're dealing on our patch. {bossName} says £60 a week, or you stop.”",
    choices: [
      {
        l: 'Pay £{tax}',
        needs: [['cashFor', 'arches.tax']],
        h: 'Peace, for a week',
        do: [
          ['spendFor', 'arches.tax'],
          ['ar', 'taxPaid', '{day}'],
          ['remember', '@boss', 'pays-what-they-owe', 1, 'money', { t: 0.5 }]
        ],
        say: 'You hand it over. “Same time next week.”'
      },
      {
        l: 'Ask for a corner of your own',
        h: 'Needs the boss to know who you are. £100 a week to the Arches',
        needs: [
          ['bossKnowsYou', 'cornerRent'],
          ['cashFor', 'arches.cornerRent']
        ],
        do: [['rentCorner']]
      },
      {
        // "£60 a week, or you stop": stopping has to be a choice too (playtest 2). [INVENTED]
        l: 'Say you’ll stop',
        h: 'Free. Deal here again and they’ll be back',
        do: [
          ['ar', 'taxPaid', '{day}'],
          ['remember', '@boss', 'backed-down', 1, 'talk', { r: -0.5 }]
        ],
        say: "“Good. We'll be watching.”"
      },
      {
        l: 'Refuse',
        h: 'That means war with the Arches',
        do: [
          ['ar', 'war', true],
          ['remember', '@boss', 'refused-to-pay-us', 4, 'threat', { t: -3, r: 1 }],
          ['ifPresent', 'lee', [['remember', 'lee', 'refused-rays-terms', 2, 'threat', { t: -2 }]]]
        ],
        say: '“Your funeral.” Word goes round the estate by nightfall.'
      }
    ]
  },
  {
    id: 'velvetTax',
    repeats: 1,
    when: [
      ['ashDealsThisWeek', 2],
      ['daysSinceFlag', 'vtax', 7],
      ['!flag', 'vwar'],
      ['regardBelow', 'julian', 5]
    ],
    title: 'Velvet sends a message',
    text: 'Rocco is waiting by the cash machine on Ashby Rise. “Julian says anything sold in Ashby Green is his. £80 a week, or you sell somewhere else.”',
    choices: [
      {
        l: 'Pay £80',
        needs: [['cash', 80]],
        do: [
          ['add', 'cash', -80],
          ['flagSet', 'vtax', '{day}'],
          ['remember', 'julian', 'pays-tribute', 1, 'money', { t: 0.6 }]
        ],
        say: 'Rocco counts it twice. “Next week. Same place.”'
      },
      {
        l: 'Refuse',
        h: "Julian's doormen will come for you",
        do: [
          ['flagSet', 'vwar', 1],
          ['remember', 'julian', 'refused-my-terms', 4, 'threat', { t: -3 }],
          ['remember', 'rocco', 'refused-julian', 3, 'threat', { t: -2 }]
        ],
        say: "Rocco smiles for the first time. That's worse."
      }
    ]
  },
  {
    id: 'connieJob',
    when: [
      ['met', 'connie'],
      ['regardAtLeast', 'connie', 2],
      ['seen', 'yard']
    ],
    title: 'Connie Hale has work',
    text: "Connie waves you into the hut by the dock gate and shuts the door. “Tuan says you're handy. I've got boxes that need moving off the yard, quietly. £150 a time.”",
    choices: [
      {
        l: 'Take the work',
        h: "Steady money. You're Connie's now, in some people's eyes",
        do: [
          ['flagSet', 'connie', 1],
          ['remember', 'connie', 'took-my-work', 2, 'favour', { t: 1 }],
          ['remember', 'julian', 'works-for-the-wharf', 1, 'talk', { t: -0.5 }]
        ],
        say: "Connie nods. “Thursdays. Don't be late. Don't be clever.”"
      },
      {
        l: 'Say no',
        do: [['remember', 'connie', 'turned-down-my-work', 2, 'talk', { t: -1, r: 0.5 }]],
        say: '“Your loss,” says Connie. She means it.'
      }
    ]
  },
  {
    id: 'rise',
    repeats: 1,
    when: [['someoneWantsARise']],
    title: 'Someone wants more',
    text: '{riser} catches you on your own. “{riseLine}”',
    choices: [
      {
        l: '£20 a week more',
        h: "They'll remember you looked after them",
        do: [['giveRise']],
        say: "{riser} nods. “Fair.” They're on {riserWage} a week now."
      },
      {
        l: 'A one-off £50',
        needs: [['cash', 50]],
        h: "Keeps them sweet for now. They'll ask again",
        do: [
          ['spend', 50],
          ['askAgainSoon'],
          ['remember', '@riser', 'bunged-me-fifty-instead-of', 1, 'money', { t: 1 }]
        ],
        say: '{riser} pockets it. “This time.”'
      },
      { l: 'No', h: "Some people take no for an answer. Some don't", do: [['refuseRise']] }
    ]
  },
  {
    id: 'dexOffer',
    when: [['bossIs', 'ray'], ['!ar', 'dexOut'], ['met', 'dex'], ['dexRatesYou']],
    title: 'Dex wants a word',
    text: "Dex catches you behind the Arches, out of Lee's sight. “Ray's finished. Everyone knows it but him. When I move, I want people with me. You in?”",
    choices: [
      {
        l: "“I'm in.”",
        h: 'Dex will remember. So will Ray, if it goes wrong',
        do: [
          ['ar', 'backed', 'dex'],
          ['remember', 'dex', 'said-youd-back-me', 4, 'favour', { t: 3, r: 1 }]
        ],
        say: 'Dex grins. “Knew you had sense. Keep your phone on.”'
      },
      {
        l: 'Warn Ray',
        h: 'Ray owes you. Dex will hate you if he finds out',
        do: [
          ['meet', 'ray'],
          ['remember', 'ray', 'warned-me-about-dex', 5, 'favour', { t: 3, r: 2 }],
          ['arAdd', 'grip', 2],
          ['rep', 1.5],
          ['ar', 'dexOut', true],
          ['setRole', 'dex', 'Pushed out of the Arches by Ray. Drinks at the Crown'],
          ['remember', 'dex', 'grassed-me-to-ray', 6, 'threat', { t: -6 }],
          ['ar', 'backed', 'ray']
        ],
        say: 'Ray listens without blinking. Within days Dex has been pushed out, and Ray knows your name. Dex knows exactly who talked.'
      },
      {
        l: 'Stay out of it',
        h: 'Nobody owes you anything',
        do: [['remember', 'dex', 'wouldnt-pick-a-side', 1, 'talk', { r: -1 }]],
        say: "“Your loss,” says Dex. He doesn't look at you the same way."
      }
    ]
  },
  {
    id: 'shonaTest',
    when: [
      ['bossIs', 'ray'],
      ['met', 'shona'],
      ['regardAtLeast', 'shona', 1],
      ['!ar', 'dexOut']
    ],
    title: 'Shona has a job for you',
    text: "Shona finds you outside the Olympia. “Dex's money comes back light. Every week. Keep your eyes open for me and I'll make it worth your while.”",
    choices: [
      {
        l: 'Watch Dex for her',
        h: 'Dangerous if Dex notices',
        do: [
          ['flagSet', 'watchDex', '{day}'],
          ['remember', 'shona', 'agreed-to-watch-dex', 2, 'favour', { t: 2 }]
        ],
        say: 'Shona nods once. “Quietly.”'
      },
      {
        l: '“Not my business.”',
        do: [['remember', 'shona', 'turned-me-down', 1, 'talk', { t: -0.5 }]],
        say: '“Fair enough,” she says, and writes you off.'
      }
    ]
  }
];
export { STORIES };
