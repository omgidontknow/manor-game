// Actions at each place, as data. Conditions (needs), effects (do) and words only; the vocabulary is in sim/verbs.js.
// A job is a crime with odds: p chance, att attention it draws, ev chance of leaving evidence, facts the police may learn.
// What doing the same job again this week does, by sort of work. The line is about the place and its people, never
// "you": your crew may have done the job, and it's added whether the job went well or not. Every job is a theft unless it says otherwise.
//   say   the line added to the result    odds/pay  whether repeats lower the odds and the takings (attention always rises)
// What Bernie asks for, and where it's to be had. An order is stolen at the place it names, never anywhere else,
// and Bernie only asks for things from places you know.
import type { Action, ActionSrc, JobDef, PlaceId } from '../types.ts';
const ORDERS: { item: string; at: PlaceId }[] = [
  { item: 'games console', at: 'retail' },
  { item: 'power drill', at: 'retail' },
  { item: 'pair of trainers', at: 'retail' },
  { item: 'coffee machine', at: 'retail' },
  { item: 'pair of designer sunglasses', at: 'high' },
  { item: 'smartwatch', at: 'high' },
  { item: 'big telly', at: 'superstore' },
  { item: 'case of champagne', at: 'superstore' },
  { item: 'box of perfume', at: 'wholesale' },
  { item: 'leather jacket', at: 'market' },
  { item: 'set of golf clubs', at: 'golf' }
];
// Stealing to order: shown only at the place the current order names. Its police facts are that place's own.
const ORDER_JOB: Omit<JobDef, 'facts'> = {
  id: 'order',
  l: 'Steal to order',
  h: 'Bernie wants a {order}. Pays {orderPay}. His buyer waits until {orderUntil}',
  needs: [['orderToSteal']],
  hint: [
    [['orderReady'], "You've already got the {order}. Take it to Bernie"],
    [null, 'Bernie wants a {order}. Pays {orderPay}. His buyer waits until {orderUntil}']
  ],
  p: 0.7,
  att: 2,
  ev: 0.15,
  noun: 'orders',
  onWin: [['gotOrder']],
  gotIt: {
    you: 'Got the {order} Bernie asked for. Take it to him.',
    crew: '{who} got the {order} Bernie asked for. Take it to him; {who} takes a cut when he pays.'
  },
  fail: "Couldn't get near the stockroom today."
};
// say: the note on a repeat that worked. failSay: on one that failed, said only where repeats hurt the odds, and
// worded as a reason that sits with whatever the failure itself says.
const REPEATS: Record<string, { say: string; failSay?: string; odds: number; pay: number }> = {
  theft: {
    say: 'The place is warier since last time.',
    failSay: "They've been watching for you since last time. You came away with nothing.",
    odds: 1,
    pay: 1
  }, // a shop, a person, a car park: the victim learns
  errand: { say: 'A lot of these runs this week. Someone could start noticing the routine.', odds: 0, pay: 0 }, // work for a firm: no victim, just a pattern
  deal: {
    say: 'These customers have been sold to a lot this week.',
    failSay: 'Selling here this often made you easier to spot. You sold nothing and moved on.',
    odds: 1,
    pay: 1
  }, // customers thin out and haggle
  squeeze: { say: 'The shopkeepers resent the visits more each time.', odds: 0, pay: 0 } // collecting from people who can't refuse
};
const ACTS = {
  high: [
    {
      job: {
        id: 'lift',
        l: 'Shoplift',
        h: 'Bernie pays £15–35',
        k: 'goods',
        item: 'Shoplifted goods',
        lo: 15,
        hi: 35,
        p: 0.75,
        att: 0.6, // low-value shoplifting: the least the police chase
        ev: 0.1,
        facts: ['hoodie', 'highst'],
        noun: 'shoplifting jobs',
        fail: 'A security guard clocked you. You walked out with nothing.'
      }
    },
    {
      job: {
        id: 'snatch',
        l: 'Snatch a phone',
        h: '£25–55 via Bernie. Riskier',
        k: 'phone',
        item: 'Phone',
        lo: 25,
        hi: 55,
        p: 0.65,
        att: 2,
        ev: 0.2,
        facts: ['hoodie', 'snatch'],
        noun: 'phone snatches',
        fail: 'The owner held on and shouted. You legged it empty-handed.'
      }
    },
    {
      l: 'Buy phone credit',
      hideUnless: [['handset']],
      needs: [['handset'], ['cashFor', 'phone.credit'], ['phoneNeedsCredit']],
      hint: [
        [['firmPhone'], 'The firm keeps you in phones'],
        [null, "{creditPrice} for a week's credit{creditLeft}"]
      ],
      do: [['spendFor', 'phone.credit'], ['topUp'], ['say', 'Topped up at the newsagent. Good until {creditUntil}.']]
    },
    {
      job: {
        id: 'topup',
        l: 'Lift a top-up card',
        hideUnless: [['handset']],
        h: "A week's phone credit, from the newsagent's rack",
        needs: [['handset'], ['phoneNeedsCredit']],
        hint: [
          [['!handset'], 'You need a phone of your own first'],
          [['firmPhone'], 'The firm keeps you in phones'],
          [null, "A week's phone credit, from the newsagent's rack"]
        ],
        p: 0.8,
        att: 0.5,
        ev: 0.05,
        facts: ['hoodie', 'highst'],
        noun: 'top-up cards',
        onWin: [['topUp']],
        gotIt: {
          you: "Lifted a top-up card from the newsagent's rack. Your phone's good until {creditUntil}.",
          crew: "{who} lifted a top-up card for you. Your phone's good until {creditUntil}."
        },
        fail: 'The newsagent watched you the whole time. You bought a paper and left.'
      }
    }
  ],
  station: [
    {
      l: 'Book a hostel bed for tonight',
      h: '£15. A bunk and a roof. Better than a stairwell',
      needs: [['homeless'], ['hostelFree'], ['hostelCash']],
      hideUnless: [['homeless']], // with a home of your own it isn't offered (it used to show, greyed, with no reason)
      hint: [
        [['!hostelFree'], "You've got a bunk for tonight"],
        [['!hostelCash'], "£15 a night. You haven't got it"],
        [null, '£15. A bunk and a roof. Better than a stairwell']
      ],
      free: 1,
      do: [['hostel']]
    },
    {
      job: {
        id: 'snatch',
        l: 'Snatch a phone',
        h: '£25–55 via Bernie. Rush-hour crowds',
        k: 'phone',
        item: 'Phone',
        lo: 25,
        hi: 55,
        p: 0.7,
        att: 2,
        ev: 0.2,
        facts: ['hoodie', 'station', 'snatch'],
        noun: 'phone snatches',
        fail: 'Pike was hanging about by the barriers. You thought better of it.'
      }
    }
  ],
  retail: [
    {
      job: {
        id: 'lift',
        l: 'Shoplift',
        h: 'Bernie pays £15–40',
        k: 'goods',
        item: 'Shoplifted goods',
        lo: 15,
        hi: 40,
        p: 0.7,
        att: 0.6, // low-value shoplifting: the least the police chase
        ev: 0.15,
        facts: ['retailcctv', 'hoodie'],
        noun: 'shoplifting jobs',
        fail: 'The guard followed you round the store. Nothing doing.'
      }
    }
  ],
  pawn: [
    {
      l: 'Sell everything',
      needs: [['goods']],
      hint: [[null, '{bernieRates}']],
      do: [['sellAllBernie'], ['fact', 'bernie', 0.08]]
    },
    {
      l: 'Sell one item',
      hideUnless: [['goods', 2]],
      needs: [['goods', 2]],
      hint: 'Your most valuable item at the full going rate. Uses an action',
      do: [['sellOneBernie'], ['fact', 'bernie', 0.04]]
    },
    {
      l: 'Buy a phone',
      hideUnless: [['noHandset']],
      needs: [['noHandset'], ['cashFor', 'phone.handset']],
      hint: '{handsetPrice}, no credit on it. With a phone people can text you, and you can run a crew',
      do: [
        ['spendFor', 'phone.handset'],
        ['getHandset'],
        ['say', 'Bernie sold you a phone from under the counter. It needs credit.']
      ]
    },
    {
      l: 'Have Bernie clear a stolen phone for you',
      hideUnless: [['noHandset'], ['carryingKind', 'phone']],
      needs: [['noHandset'], ['carryingKind', 'phone'], ['cashFor', 'phone.clear']],
      hint: '{clearPrice}. A phone you took, unblocked and yours to use instead of selling',
      do: [
        ['spendFor', 'phone.clear'],
        ['keepPhone'],
        ['say', 'Bernie had the stolen phone working for you in ten minutes. It needs credit.']
      ]
    },
    {
      l: 'Ask Bernie for an order',
      h: 'A specific job that pays more',
      needs: [['noOrder'], ['bernieOrders'], ['orderDue']],
      hint: [
        [['!bernieOrders'], "Bernie only gives orders to people he's done business with. Sell him a few things first"],
        [['!noOrder'], "You've already got an order from Bernie"],
        [['!orderDue'], "Bernie's still finding his next buyer. Ask again {orderNext}"],
        [null, 'A specific job that pays more']
      ],
      do: [['newOrder']]
    },
    {
      l: 'Deliver the order',
      h: 'Hand over what Bernie asked for',
      needs: [['orderReady']],
      hint: [
        [['noOrder'], 'Ask Bernie for an order first'],
        [['orderReady'], 'Hand over the {order} for {orderPay}'],
        [null, 'You need to steal the {order} at {orderAt} first']
      ],
      do: [['deliverOrder'], ['fact', 'bernie', 0.08]]
    }
  ],
  arches: [
    {
      job: {
        id: 'pkg',
        sort: 'errand',
        l: 'Run a package',
        h: '£50 a run for the Arches crew',
        needs: [['notWar'], ['notBoss'], ['rayTrusts'], ['archesKnows']],
        hint: [
          [['boss'], 'You run the Arches. Other people run your packages'],
          [['war'], "Not while you're at war with the Arches"],
          [['!archesKnows'], '{archesNoVouch}'],
          [null, '£50 a run for the Arches crew']
        ],
        cash: 50,
        p: 0.85,
        att: 1,
        ev: 0.1,
        facts: ['arches'],
        noun: 'package runs',
        rep: 0.7,
        onWin: [
          ['ifSelf', [['countRun']]],
          ['meet', 'dex'],
          ['remember', 'dex', 'ran-packages-for-me', 1, 'favour', { t: 0.2, r: 0.4 }]
        ],
        win: 'Ran a package from the Arches to the estate. {archesPayer} paid {cash} without looking at you.',
        fail: 'The drop-off never showed. {archesPayer} was not impressed.'
      }
    },
    // Once they trust you: the longer run, across the river.
    {
      job: {
        id: 'bigpkg',
        sort: 'errand',
        l: 'Take a parcel to Saltwharf',
        h: '',
        needs: [['notWar'], ['notBoss'], ['rayTrusts'], ['archesTrusts']],
        hint: [
          [['boss'], 'You run the Arches. Other people run your parcels'],
          [['war'], "Not while you're at war with the Arches"],
          [['!archesTrusts'], 'The longer runs go to people the Arches trust'],
          [null, '£90. Across the river to the Wharf, and back clean']
        ],
        cash: 90,
        p: 0.8,
        att: 1.5,
        ev: 0.15,
        facts: ['arches'],
        noun: 'Saltwharf runs',
        rep: 1,
        onWin: [
          ['ifSelf', [['countRun']]],
          ['remember', 'dex', 'ran-packages-for-me', 1, 'favour', { t: 0.3, r: 0.4 }]
        ],
        win: 'A parcel to a flat over the Anchor and an envelope back. {archesPayer} paid {cash} and nodded this time.',
        fail: 'Port police were on the bridge. You turned round with the parcel.'
      }
    }
  ],
  ferndale: [
    {
      l: 'Buy a bag from Taz',
      h: '£100 for five deals. He likes a regular customer',
      needs: [['cash', 100]],
      do: [
        ['spend', 100],
        ['supply', 5],
        ['meet', 'taz'],
        ['remember', 'taz', 'buys-from-me', 1, 'money', { t: 0.5 }],
        ['say', 'Taz sorted you five deals for £100. “Sell them on the estate. Not near my lads.”']
      ]
    },
    {
      job: {
        id: 'deal',
        l: 'Deal on the estate',
        k: 'deal',
        deal: 1,
        p: 0.8,
        att: 2,
        ev: 0.15,
        facts: ['dealing', 'hoodie'],
        noun: 'deals',
        needs: [['supply']],
        hint: [
          [['supply'], 'You have {deals}. Sells 1–2 at £30–40 each'],
          [null, 'You need something to sell. Taz has bags']
        ],
        onWin: [
          ['meet', 'dex'],
          ['remember', 'dex', 'dealing-on-our-estate', 1, 'talk', { t: -0.3, r: 0.3 }]
        ],
        fail: 'A lad from the Arches crew moved you on before you sold anything. You dropped a deal running.'
      }
    },
    {
      l: 'Take a corner by force',
      needs: [['notBoss'], ['bossKnowsYou', 'cornerByForce'], ['archesCorner']],
      hint: [
        [['!bossKnowsYou', 'cornerByForce'], 'Nobody would take you seriously yet'],
        [null, 'Push the Arches off a corner. That means war']
      ],
      do: [['takeCorner']]
    },
    { l: 'Hang about', h: "Catch up on what's been going on round here", do: [['catchUp', 'Sully', 'kf']] }
  ],
  laundrette: [
    {
      job: {
        id: 'laundrette',
        l: 'Rob the laundrette',
        h: 'Easy money, but not much. Maureen knows everyone on the estate',
        cash: 25,
        p: 0.9,
        att: 1,
        ev: 0.15,
        facts: ['laundrette', 'hoodie'],
        noun: 'laundrette robberies',
        win: 'Emptied the change machine and the till while Maureen was out the back. {cash} in coins and fivers.',
        fail: "Maureen came out from the back before you got the till open. You walked out like you'd come for a service wash.",
        onWin: [
          [
            'ifSelf',
            [
              [
                'seenBy',
                'maureen',
                0.7,
                0.4,
                [
                  ['meet', 'maureen'],
                  ['remember', 'maureen', 'robbed-my-laundrette', 4, 'talk', { t: -4 }],
                  ['spread', 'maureen', false, 'robbed-laundrette'],
                  ['say', 'Maureen saw your face on the way out. By tonight half the estate will know.', 'bad']
                ]
              ]
            ]
          ]
        ]
      }
    }
  ],
  olympia: [
    {
      l: 'Eat at the Olympia',
      h: '£8. Kostas notices his regulars, and talks to the ones he trusts',
      needs: [['cash', 8]],
      do: [
        ['spend', 8],
        ['remember', 'kostas', 'regular-customer', 1, 'money', { t: 0.4 }],
        [
          'sayOne',
          [
            'Chips and a can. Kostas nodded at you this time.',
            'A kebab at the counter. Kostas asked how you take your chilli sauce.',
            'You ate by the window and watched the Thursday van pull in.'
          ]
        ]
      ]
    }
  ],
  carwash: [
    {
      l: 'Hire Nadia to drive today',
      h: '£50. Jobs go smoother, and no stop-and-search for the rest of today',
      needs: [['cash', 50], ['driverFree']],
      do: [
        ['spend', 50],
        ['until', 'driver', 0],
        ['meet', 'nadia'],
        ['remember', 'nadia', 'paid-me-to-drive', 1, 'money', { t: 0.5 }],
        ['say', "Nadia's on the clock. “Where to?”", 'good']
      ]
    }
  ],
  police: [
    {
      l: 'Retain a solicitor',
      h: "£150 for two weeks. If you're arrested, you're out fast and lose less",
      needs: [
        ['cash', 150],
        ['expired', 'solicitor']
      ],
      hint: [
        [['running', 'solicitor'], 'You have a solicitor until {solicitorUntil}'],
        [null, "£150 for two weeks. If you're arrested, you're out fast and lose less"]
      ],
      do: [
        ['spend', 150],
        ['until', 'solicitor', 14],
        ['heat', 'police', 0.5],
        ['say', 'A solicitor on Kiln Road took £150 and gave you a card. “Say nothing. Call me.”']
      ]
    }
  ],
  crown: [
    {
      l: 'Have a pint',
      h: "£5. Catch up on what's been going on",
      needs: [['cash', 5]],
      do: [
        ['spend', 5],
        ['catchUp', 'Ricky', 'kf']
      ]
    },
    {
      l: 'Ask around about the police',
      once: 1,
      h: '£15 in drinks. Find out what they know about you',
      needs: [['cash', 15]],
      do: [
        ['spend', 15],
        [
          'askAround',
          'Ricky, after a few pints: “Word is the Old Bill know this: ',
          "Nobody's heard the police asking about you. Yet."
        ]
      ]
    }
  ],
  bookies: [
    {
      l: 'Have a flutter',
      h: '£10 stake. Long odds',
      needs: [['cash', 10]],
      do: [
        ['spend', 10],
        [
          'chance',
          0.35,
          [
            ['earn', 25],
            ['say', 'A horse called Fat Chance came in. Up £15.', 'good']
          ],
          [['say', 'Lost a tenner.', 'bad']]
        ]
      ]
    }
  ]
} satisfies Partial<Record<PlaceId, ActionSrc[]>> as unknown as Partial<Record<PlaceId, Action[]>>;
const SALT_ACTS = {
  pier: [
    {
      job: {
        id: 'ferry',
        sort: 'errand',
        l: 'Run a parcel across the river',
        h: '£60 a trip for Yusuf. The river police patrol at night',
        cash: 60,
        p: 0.85,
        att: 1,
        ev: 0.12,
        facts: ['river'],
        noun: 'river runs',
        win: "Sat in the back of Yusuf's boat with a sports bag on your knees. He paid {cash} at the far side.",
        fail: 'A river police launch came round the bend. Yusuf turned back without a word.',
        onWin: [
          ['meet', 'yusuf'],
          ['remember', 'yusuf', 'does-river-runs-for-me', 1, 'favour', { t: 0.3, r: 0.3 }]
        ]
      }
    }
  ],
  anchor: [
    {
      l: 'Have a pint',
      h: '£5. Old dockers talk. Catch up on Saltwharf',
      needs: [['cash', 5]],
      do: [
        ['spend', 5],
        ['catchUp', 'Billy', 'salt']
      ]
    },
    {
      l: 'Ask around about the police',
      once: 1,
      h: '£15 in drinks',
      needs: [['cash', 15]],
      do: [
        ['spend', 15],
        [
          'askAround',
          'Billy, three pints in: “Heard the police know this: ',
          'Nobody at the Anchor has heard your name. Yet.'
        ]
      ]
    }
  ],
  market: [
    {
      job: {
        id: 'pickpocket',
        busy: 'Saturday',
        l: 'Pickpocket the market crowd',
        h: '£35-ish in cash. Crowds hide you, and see you',
        cash: 35,
        p: 0.7,
        att: 1.5,
        ev: 0.15,
        facts: ['market', 'hoodie'],
        noun: 'pickpocketings',
        win: 'Lifted a couple of wallets in {crowd}. {cash} in cash, cards dumped in a bin.',
        fail: 'A stallholder shouted “Thief!” and pointed. You were three streets away before you breathed.'
      }
    },
    {
      job: {
        id: 'knockoff',
        sort: 'errand',
        l: 'Sell knock-offs for Aisha',
        h: '£30. Low risk, low money',
        cash: 30,
        p: 0.95,
        att: 0.5,
        ev: 0.05,
        facts: ['market'],
        noun: "days on Aisha's stall",
        win: 'Shifted a box of fake perfume. Aisha counted out {cash}.',
        fail: 'Trading standards walked the market. Aisha shut the stall.',
        onWin: [
          ['meet', 'aisha'],
          ['remember', 'aisha', 'works-my-stall', 1, 'favour', { t: 0.4 }]
        ]
      }
    }
  ],
  scrap: [
    {
      l: 'Sell everything to Fergal',
      h: 'He pays 80% of what Bernie would, but never drops his price',
      needs: [['goods']],
      do: [['sellAllFergal']]
    }
  ],
  warehouse: [
    {
      job: {
        id: 'copper',
        l: 'Steal copper cable from the warehouse',
        h: 'Cable worth £40–80. Sell it at the scrapyard or to Bernie. Hard, noisy work',
        k: 'scrap',
        item: 'Copper cable',
        lo: 40,
        hi: 80,
        p: 0.7,
        att: 2,
        ev: 0.2,
        facts: ['copper'],
        noun: 'copper thefts',
        fail: 'Security dogs. You went over the fence faster than you came in.'
      }
    }
  ],
  boats: [
    {
      l: 'Buy a fake ID from Lena',
      needs: [
        ['cash', 200],
        ['expired', 'fakeId']
      ],
      hint: [
        [['running', 'fakeId'], 'Your fake ID is good until {fakeIdUntil}'],
        [null, "£200. For two weeks, a stop-and-search can't put your real name on file"]
      ],
      do: [
        ['spend', 200],
        ['until', 'fakeId', 14],
        ['meet', 'lena'],
        ['remember', 'lena', 'paid-full-price', 1, 'money', { t: 0.5 }],
        ['say', 'Lena photographed you against a white sheet. Two hours later you were someone else.', 'good']
      ]
    }
  ],
  gate: [],
  yard: [
    {
      job: {
        id: 'container',
        l: 'Lift from a container',
        h: '',
        needs: [['yardAccess']],
        hint: [
          [['yardAccess'], 'Goods worth £60–140. Big money, big heat'],
          [null, "You can't get past the gate. Sgt Barlow, or Connie, could change that"]
        ],
        k: 'cargo',
        item: 'Container goods',
        lo: 60,
        hi: 140,
        p: 0.65,
        att: 2.5,
        ev: 0.25,
        facts: ['docks'],
        noun: 'container thefts',
        fail: "A forklift's lights swung your way. You left with nothing."
      }
    },
    {
      job: {
        id: 'conniejob',
        l: 'Do a job for Connie',
        h: '',
        needs: [['flag', 'connie']],
        hint: [
          [['flag', 'connie'], '£150. Tuan points out the box, you move it'],
          [null, "Connie hasn't offered you work"]
        ],
        cash: 150,
        p: 0.85,
        att: 2,
        ev: 0.15,
        facts: ['docks'],
        noun: 'dock jobs',
        rep: 1,
        win: 'Tuan flashed his lights at a blue container. You moved what was inside to a van. Connie paid {cash}.',
        fail: "The van never turned up. Connie wasn't pleased.",
        onWin: [
          ['remember', 'connie', 'reliable-on-the-yard', 1, 'favour', { t: 0.4, r: 0.4 }],
          ['remember', 'tuan', 'works-the-yard-with-me', 1, 'favour', { t: 0.3 }]
        ]
      }
    }
  ]
} satisfies Partial<Record<PlaceId, ActionSrc[]>>;
const ASH_ACTS = {
  cafe: [
    { l: 'Read the Thamesford Gazette', once: 1, h: 'Free. The crime pages are usually right', do: [['gazette']] }
  ],
  barber: [
    {
      l: 'Get a fresh cut',
      once: 1,
      needs: [['cash', 15]],
      hint: [
        [['cutWouldHelp'], '£15. The description the police have will fit you a bit less'],
        [null, '£15. Kwame talks while he cuts']
      ],
      do: [
        ['spend', 15],
        ['meet', 'kwame'],
        ['remember', 'kwame', 'regular-in-the-chair', 1, 'money', { t: 0.4 }],
        // what the cut does to a description works either way; you only hear about it if you know they have one
        [
          'ifCutHelps',
          [['say', 'New cut. The description the police have fits you a bit less now.', 'good']],
          [['gossip', 'ash']]
        ],
        ['freshCut']
      ]
    }
  ],
  gym: [
    {
      l: 'Train at Shah Fitness',
      once: 1,
      needs: [['cash', 10]],
      hint: '£10. Fitter people get hit back less. Fitness {fit}/5',
      do: [
        ['spend', 10],
        ['train'],
        ['meet', 'mira'],
        ['remember', 'mira', 'trains-hard', 1, 'favour', { r: 0.4 }],
        ['say', 'An hour of Mira shouting at you. You can feel it already.']
      ]
    }
  ],
  agents: [
    {
      l: 'Rent a lock-up from Ollie',
      needs: [
        ['cash', 80],
        ['expired', 'lockup']
      ],
      hint: [
        [['running', 'lockup'], 'Your lock-up is paid until {lockupUntil}'],
        [null, '£80 a week. A safe place for goods and deals, off your person']
      ],
      do: [
        ['spend', 80],
        ['until', 'lockup', 7],
        ['reveal', 'lockup'],
        ['meet', 'ollie'],
        ['remember', 'ollie', 'pays-cash', 1, 'money', { t: 0.4 }],
        ['say', 'Ollie slid a key across the desk. “Wharf Road arches, number six. No viewings, no paperwork.”', 'good']
      ]
    }
  ],
  wine: [
    {
      job: {
        id: 'vine',
        l: 'Lift phones from the after-work crowd',
        h: '£35–70 via Bernie. Lots of CCTV',
        k: 'phone',
        item: 'Phone',
        lo: 35,
        hi: 70,
        p: 0.6,
        att: 2.5,
        ev: 0.25,
        facts: ['ashbycctv', 'hoodie'],
        noun: 'phone thefts',
        fail: 'A bloke in a gilet grabbed your wrist. You twisted free and ran.'
      }
    }
  ],
  halls: [
    {
      job: {
        id: 'deal',
        l: 'Sell to students',
        k: 'deal',
        deal: 1,
        price: [35, 45],
        p: 0.8,
        att: 1.5,
        ev: 0.15,
        facts: ['ashdeal'],
        noun: 'deals',
        needs: [['supply']],
        hint: [
          [['supply'], 'You have {deals}. Sells 1–2 at £35–45'],
          [null, 'You need something to sell']
        ],
        fail: 'A porter came round the corner and the students scattered. You sold nothing.',
        onWin: [['remember', 'julian', 'selling-in-ashby', 1, 'talk', { t: -0.3 }]]
      }
    }
  ],
  velvet: [
    {
      job: {
        id: 'deal',
        l: 'Sell in the Velvet queue',
        k: 'deal',
        deal: 1,
        price: [50, 70],
        p: 0.65,
        att: 2.5,
        ev: 0.2,
        facts: ['ashdeal'],
        noun: 'deals',
        needs: [['supply']],
        hint: [
          [['supply'], "You have {supply}. Sells 1–2 at £50–70. This is Julian's queue"],
          [null, 'You need something to sell']
        ],
        onWin: [
          ['remember', 'julian', 'sold-in-my-queue', 2, 'threat', { t: -1 }],
          ['remember', 'rocco', 'sold-in-our-queue', 2, 'threat', { t: -1 }]
        ],
        fail: 'Rocco spotted you working the queue and walked you round the corner. You dropped a deal.'
      }
    }
  ],
  nick: []
} satisfies Partial<Record<PlaceId, ActionSrc[]>>;
const LOCK_ACTS = [
  {
    l: 'Stash everything',
    h: 'Goods and deals are safe here. Only what you carry can be searched',
    needs: [['running', 'lockup'], ['carrying']],
    do: [['stashLockup'], ['say', 'Locked everything in the lock-up.']]
  },
  {
    l: 'Collect your stash',
    needs: [['running', 'lockup'], ['stashHas']],
    hint: '{stashed} stored here',
    do: [['collectLockup'], ['say', 'Took everything out of the lock-up.']]
  }
] satisfies ActionSrc[];
Object.assign(ACTS, SALT_ACTS, ASH_ACTS, { lockup: LOCK_ACTS });
// What each job is practice at. Doing one sort of crime makes you better at that sort only: snatching phones
// teaches you nothing about cars. Jobs not named here go by their sort (dealing, running a parcel, collecting).
const SKILL: Record<string, string> = {
  lift: 'shoplifting',
  boutique: 'shoplifting',
  order: 'shoplifting',
  topup: 'shoplifting',
  'opp-trainers': 'shoplifting',
  snatch: 'phones',
  vine: 'phones',
  pickpocket: 'pickpocketing',
  'opp-rolex': 'pickpocketing',
  car: 'cars',
  golfcar: 'cars',
  'opp-scooter': 'cars',
  copper: 'metal',
  converter: 'metal',
  site: 'metal',
  'opp-converters': 'metal',
  burgle: 'burglary',
  burglecode: 'burglary',
  burglespec: 'burglary',
  'opp-flat': 'burglary',
  pallet: 'lorries',
  container: 'lorries',
  conniejob: 'lorries',
  'opp-van': 'lorries',
  'opp-fags': 'lorries',
  laundrette: 'robbery',
  smash: 'robbery',
  diesel: 'lorries',
  'opp-party': 'dealing',
  'opp-collect': 'collecting',
  'opp-locker': 'running',
  'opp-boat': 'running'
};
export { ORDERS, ORDER_JOB, REPEATS, ACTS, SALT_ACTS, ASH_ACTS, LOCK_ACTS, SKILL };
