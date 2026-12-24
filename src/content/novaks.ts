// Rung 1: rising in the Novaks and taking the yard. Plays on from Marek's van work (content/boroughs.js).
//   Drive for Marek -> he trusts you with the Hollins drop -> Vince sees you as a threat -> one of three ways in:
//   Ilona's move on her father (if you back her), Marek being lifted (if you step in before Vince), or Marek
//   retiring and choosing you over Vince. Then you install someone to run the yard for you.
import { MEMS } from './memories.ts';
import { STORIES } from './events.ts';
import { HARROW_ACTS } from './boroughs.ts';

Object.assign(MEMS, {
  'muscling-in': { t: 'Muscling in on the yard', kind: 'threat' },
  'trusted-with-the-drop': { t: 'Trusted them with the Hollins drop', kind: 'favour' },
  'did-the-hollins-drop': { t: 'Did the Hollins drop', kind: 'favour' },
  'took-my-place': { t: "Took my place at Mr Novak's side", kind: 'threat' },
  'stood-up-to-me': { t: 'Stood up to me', kind: 'threat' },
  'can-handle-himself': { t: 'Can handle themselves', kind: 'favour' },
  'told-me-about-vince': { t: 'Told me what Vince was doing', kind: 'favour' },
  'went-crying-to-marek': { t: 'Went crying to Mr Novak', kind: 'threat' },
  'backed-down': { t: 'Backed down when I pushed', kind: 'talk' },
  'said-youd-back-me': { t: "Said they'd back me against Dad", kind: 'favour' },
  'warned-me-about-ilona': { t: 'Warned me about my own daughter', kind: 'favour' },
  'sold-me-out': { t: 'Sold me out to Dad', kind: 'threat' },
  'wouldnt-commit': { t: "Wouldn't commit", kind: 'talk' },
  'left-me-alone': { t: 'Left me on my own when it mattered', kind: 'threat' },
  'moved-against-me': { t: 'Moved against me', kind: 'threat' },
  'gave-me-the-yard': { t: 'Gave me the yard', kind: 'favour' },
  'handed-me-the-yard': { t: 'Handed them the yard over Vince', kind: 'favour' },
  'passed-over': { t: 'Passed me over for the yard', kind: 'threat' },
  'took-the-yard': { t: 'Took the yard from under me', kind: 'threat' },
  'left-me-to-it': { t: 'Left me to it and never came round', kind: 'talk' },
  'stopped-answering-to-you': { t: 'Stopped answering to them', kind: 'threat' },
  'ran-me-out': { t: 'Ran me out of Harrowgate', kind: 'threat' }
});

// The bigger run, once Marek trusts you.
HARROW_ACTS.haulage.push({
  job: {
    id: 'hollinsdrop',
    sort: 'errand',
    l: 'Take the Hollins drop',
    h: '',
    needs: [['flag', 'novakIn']],
    hint: [
      [['flag', 'novakIn'], "£250. Marek's buyer in Hollins Park. Vince used to do this"],
      [null, "Marek doesn't trust you with this yet"]
    ],
    cash: 250,
    p: 0.8,
    att: 2,
    ev: 0.2,
    facts: ['haulage'],
    noun: 'Hollins drops',
    rep: 1.5,
    win: 'A holdall to a garage on the Avenues. The man inside counted it without looking at you. Marek paid {cash}.',
    fail: 'A police car sat outside the garage the whole time. You drove the holdall back to the yard.',
    onWin: [
      ['remember', 'marek', 'did-the-hollins-drop', 1, 'favour', { t: 0.5, r: 0.3 }],
      ['firmRun', 'novak'],
      ['firmCase', 'novak', 0.4],
      ['chance', 0.3, [['remember', 'vince', 'muscling-in', 1, 'threat', { t: -0.8 }]]]
    ]
  }
});

// After the wars, before the quieter events.
STORIES.splice(
  2,
  0,
  {
    id: 'novakTrust',
    when: [
      ['flag', 'novak'],
      ['!flag', 'novakIn'],
      ['firmRuns', 'novak', 'firms.runsForTrust'],
      ['regardAtLeast', 'marek', 4],
      ['firmBossIs', 'novak', 'marek']
    ],
    title: 'Marek has something bigger',
    text: "Marek finds you at the pumps. “Vince does the Hollins drop. Vince is getting careless.” He holds out a set of keys. “£250 a run. Vince won't like it.”",
    choices: [
      {
        l: 'Take the drop',
        h: "Better money and Marek's trust. Vince will see you as a threat",
        do: [
          ['flagSet', 'novakIn', 1],
          ['remember', 'marek', 'trusted-with-the-drop', 2, 'favour', { t: 1.5 }],
          ['remember', 'vince', 'took-my-place', 4, 'threat', { t: -3 }]
        ],
        say: "Vince watches you take the keys. He doesn't say anything. He doesn't need to."
      },
      {
        l: 'Stay a driver',
        do: [['remember', 'marek', 'turned-down-my-work', 1, 'talk', { t: -0.5 }]],
        say: 'Marek pockets the keys. “Your choice.”'
      }
    ]
  },

  {
    id: 'vinceCorner',
    repeats: 1,
    when: [
      ['flag', 'novakIn'],
      ['present', 'vince'],
      ['inFirm', 'novak', 'vince'],
      ['regardBelow', 'vince', -2],
      ['daysSinceFlag', 'vinceMet', 7],
      ['chance', 0.25]
    ],
    title: 'Vince is waiting by your car',
    text: "Vince is leaning on your door in the yard. “You think you're clever. Mr Novak's had a dozen like you.”",
    choices: [
      {
        l: 'Stand your ground',
        h: 'He might hit you. The yard will see either way',
        do: [
          ['flagSet', 'vinceMet', '{day}'],
          [
            'chance',
            0.5,
            [
              ['remember', 'vince', 'stood-up-to-me', 3, 'threat', { t: -1, fe: 2 }],
              ['remember', 'marek', 'can-handle-himself', 2, 'favour', { r: 1 }],
              ['say', "He swings. You don't go down. The drivers saw it."]
            ],
            [
              ['loseMorning'],
              ['remember', 'vince', 'stood-up-to-me', 2, 'threat', { t: -1 }],
              ['say', 'He puts you on the ground. The drivers look away.']
            ]
          ]
        ]
      },
      {
        l: 'Tell Marek',
        h: 'Vince will hate you for it. Marek will notice who came to him',
        do: [
          ['flagSet', 'vinceMet', '{day}'],
          ['flagSet', 'vinceSidelined', 1],
          ['remember', 'marek', 'told-me-about-vince', 2, 'favour', { t: 1 }],
          ['remember', 'vince', 'went-crying-to-marek', 4, 'threat', { t: -3 }]
        ],
        say: 'Marek listens and says nothing. The next day Vince is driving the slow loads.'
      },
      {
        l: 'Walk away',
        do: [
          ['flagSet', 'vinceMet', '{day}'],
          ['remember', 'vince', 'backed-down', 2, 'talk', { r: -1 }]
        ],
        say: 'He laughs as you go.'
      }
    ]
  },

  {
    id: 'ilonaMove',
    when: [
      ['flag', 'novakIn'],
      ['present', 'ilona'],
      ['regardAtLeast', 'ilona', 3],
      ['firmBossIs', 'novak', 'marek'],
      ['!flag', 'ilonaPact']
    ],
    title: 'Ilona wants the yard',
    text: "Ilona shuts the office door. “Dad's old and he's scared. The police are building something on him and he can't see it. When I move, I need to know who's with me.”",
    choices: [
      {
        l: 'Back her',
        h: "When she moves, you're in it with her",
        do: [
          ['flagSet', 'ilonaPact', '{day}'],
          ['remember', 'ilona', 'said-youd-back-me', 4, 'favour', { t: 2 }]
        ],
        say: "She nods once. “Don't tell Dad. Obviously.”"
      },
      {
        l: 'Tell Marek',
        h: 'Marek will trust you completely. Ilona never will',
        do: [
          ['flagSet', 'ilonaTold', 1],
          ['remember', 'marek', 'warned-me-about-ilona', 5, 'favour', { t: 3 }],
          ['remember', 'ilona', 'sold-me-out', 6, 'threat', { t: -6 }]
        ],
        say: 'Marek takes the news like a man hearing about a death. Ilona stops speaking to you.'
      },
      {
        l: 'Stay out of it',
        do: [['remember', 'ilona', 'wouldnt-commit', 2, 'talk', { t: -1 }]],
        say: '“Fine. Remember you said that.”'
      }
    ]
  },

  {
    id: 'ilonaCoup',
    when: [
      ['flag', 'ilonaPact'],
      ['present', 'ilona'],
      ['firmBossIs', 'novak', 'marek'],
      ['daysSinceFlag', 'ilonaPact', 7],
      ['canInstall', 'novak'],
      ['chance', 0.3]
    ],
    title: 'Tonight, Ilona moves on her father',
    text: "A text from Ilona: “Tonight. The yard, ten o'clock. Bring who you've got.”",
    choices: [
      {
        l: 'Be there',
        h: "Your crew against Marek's grip and whoever stays loyal to him",
        do: [['firmMove', 'novak', 'novakTaken', 'Gone back to Poland. The yard was taken from him']]
      },
      {
        l: 'Stay away',
        h: "She'll go without you, and she'll remember",
        do: [
          ['flagSet', 'ilonaPact', 0],
          ['remember', 'ilona', 'left-me-alone', 6, 'threat', { t: -6 }],
          ['firmCase', 'novak', -2]
        ],
        say: "Ilona doesn't move. She doesn't forgive either."
      }
    ]
  },

  {
    id: 'novakFall',
    when: [
      ['firmBossIs', 'novak', 'marek'],
      ['firmCaseAtLeast', 'novak', 'firms.caseFall']
    ],
    title: 'Marek Novak has been lifted',
    text: "The police took Marek off the ring road this morning, in front of half the drivers. Nobody knows who's running the yard.",
    choices: [
      {
        l: 'Step in before Vince does',
        h: "Your people against whoever's loyal to the old man",
        needs: [
          ['flag', 'novakIn'],
          ['canInstall', 'novak']
        ],
        do: [
          ['bossGoes', 'novak', 'Arrested on the ring road. Facing a long sentence'],
          ['firmCase', 'novak', -99],
          ['firmMove', 'novak', 'novakTaken', '']
        ]
      },
      {
        l: 'Let them sort it out',
        do: [
          ['bossGoes', 'novak', 'Arrested on the ring road. Facing a long sentence'],
          ['firmCase', 'novak', -99],
          ['firmPasses', 'novak', 'Marek was lifted.']
        ]
      }
    ]
  },

  {
    id: 'marekRetires',
    when: [
      ['flag', 'novakIn'],
      ['firmBossIs', 'novak', 'marek'],
      ['firmRuns', 'novak', 'firms.runsForRetire'],
      ['regardAtLeast', 'marek', 7],
      ['flag', 'vinceSidelined'],
      ['canInstall', 'novak']
    ],
    title: 'Marek has had enough',
    text: "Marek pours two vodkas at the end of a long day. “Thirty years. My hands shake now. Vince is loyal, but loyal isn't clever. Ilona is clever, but she isn't patient.” He pushes the keys across the table. “Or you.”",
    choices: [
      {
        l: 'Take the yard',
        h: "You'll put one of your own people in to run it",
        do: [
          ['remember', 'marek', 'handed-me-the-yard', 5, 'favour', { t: 2 }],
          ['bossGoes', 'novak', 'Retired to Gdańsk. Still rings the yard most weeks'],
          ['flagSet', 'novakTaken', 1]
        ],
        say: "Marek finishes his drink. “Don't let it go to waste.”"
      },
      {
        l: "Tell him Ilona's ready",
        h: "She'll owe you everything",
        needs: [['present', 'ilona']],
        do: [
          ['remember', 'ilona', 'gave-me-the-yard', 6, 'favour', { t: 4 }],
          ['bossGoes', 'novak', 'Retired to Gdańsk. Still rings the yard most weeks'],
          ['firmPasses', 'novak', 'Marek retired to Gdańsk.']
        ],
        say: 'Marek closes his eyes. “Then she should hear it from you.”'
      }
    ]
  },

  {
    id: 'novakInstall',
    when: [
      ['flag', 'novakTaken'],
      ['!firmYours', 'novak']
    ],
    title: 'Who runs the yard for you?',
    text: "The yard is yours. You can't be in Harrowgate every day: someone has to run it, keep the drivers in line and send the money up. Whoever you choose will remember it.",
    choices: [
      {
        l: 'Ilona. She backed you',
        h: 'She knows the business better than anyone. She also wanted it for herself',
        needs: [
          ['flag', 'ilonaPact'],
          ['present', 'ilona']
        ],
        do: [['install', 'novak', 'ilona']]
      },
      { l: 'Jaz', needs: [['crewMember', 'jaz']], do: [['install', 'novak', 'jaz']] },
      { l: 'Ricky', needs: [['crewMember', 'ricky']], do: [['install', 'novak', 'ricky']] },
      { l: 'Nadia', needs: [['crewMember', 'nadia']], do: [['install', 'novak', 'nadia']] },
      { l: 'Sully', needs: [['crewMember', 'sully']], do: [['install', 'novak', 'sully']] }
    ]
  },

  {
    id: 'vinceRevenge',
    repeats: 1,
    when: [
      ['flag', 'vinceGrudge'],
      ['present', 'vince'],
      ['daysSinceFlag', 'vinceHit', 10],
      ['chance', 0.12]
    ],
    title: "Vince hasn't forgotten",
    text: 'Vince steps out of a doorway on your way home.',
    choices: [
      {
        l: 'Take it',
        do: [['flagSet', 'vinceHit', '{day}'], ['loseMorning']],
        say: "He doesn't say a word the whole time."
      },
      {
        l: 'Have your people deal with him',
        h: 'Half a chance they run him out of Harrowgate for good',
        needs: [['firmYours', 'novak']],
        do: [
          ['flagSet', 'vinceHit', '{day}'],
          [
            'chance',
            0.5,
            [
              ['goneFor', 'vince', 'Run out of Harrowgate. Not seen since'],
              ['remember', 'vince', 'ran-me-out', 6, 'threat', { t: -4 }],
              ['flagSet', 'vinceGrudge', 0],
              ['say', "Your people found Vince before he found you again. He's gone."]
            ],
            [['loseMorning'], ['say', 'Vince was ready for them, and then for you.']]
          ]
        ]
      }
    ]
  }
);
