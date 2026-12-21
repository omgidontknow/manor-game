// Your own firm: built from the rackets you've picked up along the way, rather than taken from anyone.
// Rules in sim/own.js. A racket becomes available when you've got the contact or the habit it grows out of; once
// your firm is set up, you put one of your crew on it and it earns (and draws heat) every night.
//   kind   what a night's work does: 'sellSupply' sells deals you hold, 'sellStash' moves goods from your lock-up,
//          'job' is a chance of a cash score, 'supply' buys you deals cheaply once a week
//   open   the condition (a NEEDS name) that makes it available     where  the place it's run from
//   suits  firms it fits (more money, less heat)   refuse  firms whose boss would turn it down, and why, in their words
import { NPCS } from './people.ts';
import { MEMS } from './memories.ts';
import { STORIES } from './events.ts';
import type { NpcId, RacketDef } from '../types.ts';

const RACKETS: Record<string, RacketDef> = {
  round: {
    n: 'dealing round',
    open: 'hasPhoneLine',
    where: 'ferndale',
    role: 'runner',
    kind: 'sellSupply',
    suits: ['arches'],
    refuse: { quinlan: 'Pat never let drugs near the family. Neither will I.' },
    per: [1, 3],
    price: [40, 50],
    heat: 0.4,
    crewHeat: 0.5,
    h: "They take the dealer's phone round the estate every night, selling the deals you hold. Needs stock"
  },
  fence: {
    n: 'fencing',
    open: 'fencedEnough',
    where: 'lockup',
    role: 'fence',
    kind: 'sellStash',
    suits: ['arches'],
    per: [1, 3],
    mark: 1.15,
    heat: 0.2,
    crewHeat: 0.3,
    h: 'They move the goods in your lock-up every night, for more than Bernie pays. Stash goods there'
  },
  cars: {
    n: 'car ring',
    open: 'gazDeals',
    where: 'superstore',
    role: 'thief',
    kind: 'job',
    suits: ['novak'],
    refuse: { quinlan: 'Nicking cars off our own neighbours? Not in Hollins Park.' },
    p: 0.35,
    cash: [150, 300],
    heat: 1.5,
    crewHeat: 1.5,
    h: "Most nights there's a chance of a car for Gaz: £150–300 a time. Hot work"
  },
  burglary: {
    n: 'burglary team',
    open: 'knowsAvenues',
    where: 'avenues',
    role: 'burglar',
    kind: 'job',
    suits: ['quinlan'],
    refuse: { arches: "The Arches don't do houses. Never have." },
    p: 0.25,
    cash: [150, 300],
    heat: 2,
    crewHeat: 2,
    h: 'Now and then a house on the Avenues: £150–300 a time. The hottest work there is'
  },
  supply: {
    n: 'supply run',
    open: 'knowsSteve',
    where: 'wholesale',
    role: 'driver',
    kind: 'supply',
    suits: ['novak'],
    every: 7,
    qty: 8,
    cost: 120,
    heat: 0.3,
    crewHeat: 0.3,
    h: "Once a week, eight deals from Steve's contact for £120: cheaper than Taz. Paid from your cash"
  }
};

Object.assign(MEMS, {
  'put-me-on-the-racket': { t: 'Trusted me with one of the rackets', kind: 'favour' },
  'trusted-me-with-a-racket': { t: 'Trusted my firm with a racket', kind: 'favour' },
  'took-the-racket-back': { t: 'Took a racket back off me', kind: 'talk' },
  'set-up-on-our-patch': { t: 'Set up a firm on our patch', kind: 'threat' },
  'pays-to-operate': { t: 'Pays to operate here', kind: 'money' },
  'wouldnt-pay-to-operate': { t: "Wouldn't pay to operate here", kind: 'threat' },
  'kept-off-our-corners': { t: 'Kept off our corners', kind: 'favour' }
});

// After the wars, before the quieter events.
STORIES.splice(
  2,
  0,
  {
    id: 'archesInstall',
    repeats: 1,
    when: [['flag', 'archesInstall']],
    title: 'Who runs the Arches for you?',
    text: 'The Arches are yours, but you already have a firm to run. Someone has to be at the garage every day, keep the crew in line and send the money up. Whoever you choose will remember it.',
    choices: (['shona', 'lee', 'taz', 'dex', 'jaz', 'ricky', 'nadia', 'sully'] satisfies NpcId[]).map(id => ({
      l: NPCS[id].sh || NPCS[id].n.split(' ')[0],
      needs: [['crewMember', id]],
      do: [['installArches', id]]
    }))
  },
  {
    id: 'ownFirm',
    when: [['canFound']],
    title: 'The makings of a firm',
    text: 'Sitting in your lock-up with a crew, a few things that pay every week and nobody to answer to. Somebody has to say it: this is a firm now, or it could be.',
    choices: [
      {
        l: 'Set it up properly: the Wharf Road firm',
        h: 'From now on you put your crew on rackets and they earn every night. The Arches will notice',
        do: [['found', 'the Wharf Road firm']]
      },
      {
        l: 'Set it up properly: the Ferndale lot',
        h: 'From now on you put your crew on rackets and they earn every night. The Arches will notice',
        do: [['found', 'the Ferndale lot']]
      },
      {
        l: 'Not yet',
        h: 'You can set it up any time from your lock-up',
        do: [['flagSet', 'foundLater', '{day}']],
        say: 'You lock up and go home.'
      }
    ]
  },

  {
    id: 'ownSplit',
    repeats: 1,
    when: [['flag', 'ownSplit']],
    title: 'Two firms, one of you',
    text: "You can't be at the Arches every day and build {ownName} too. One of them needs someone you trust in charge.",
    choices: [
      {
        l: 'Run your new firm yourself. Put someone in at the Arches',
        h: "You'll choose who runs the Arches for you",
        do: [
          ['flagSet', 'ownSplit', 0],
          ['flagSet', 'archesInstall', 1]
        ]
      },
      {
        l: 'Keep running the Arches. Put someone in charge of the new firm',
        h: "You'll choose who runs it. They keep a share and their loyalty matters",
        do: [
          ['flagSet', 'ownSplit', 0],
          ['flagSet', 'ownInstall', 1]
        ]
      }
    ]
  },

  {
    id: 'ownInstall',
    repeats: 1,
    when: [['flag', 'ownInstall'], ['bothFirms']],
    title: 'Who runs {ownName} for you?',
    text: "Whoever you choose staffs the rackets with their own people, takes a share and sends the rest up. They'll remember you trusted them with it.",
    choices: (['jaz', 'ricky', 'nadia', 'sully', 'shona', 'lee', 'taz', 'dex'] satisfies NpcId[]).map(id => ({
      l: NPCS[id].sh || NPCS[id].n.split(' ')[0],
      needs: [['crewMember', id]],
      do: [['ownManager', id]]
    }))
  },

  {
    id: 'ownNoticed',
    when: [['ownDaysAtLeast', 3], ['!flag', 'ownNoticed'], ['notBoss'], ['present', '@boss']],
    title: 'The Arches have noticed',
    text: "{bossName} sends word through the estate: there's a new firm in Kilnfield, and Kilnfield is the Arches'.",
    choices: [
      {
        l: 'Pay £100 a week to operate',
        h: 'Paid automatically each week. Peace with the Arches',
        do: [
          ['flagSet', 'ownNoticed', 1],
          ['ownTax', 100],
          ['remember', '@boss', 'pays-to-operate', 2, 'money', { t: 1 }]
        ],
        say: 'The money goes in an envelope every Sunday. The Arches leave you alone.'
      },
      {
        l: 'Promise to keep off their corners',
        h: "Only if they rate you. Otherwise it's war",
        do: [['flagSet', 'ownNoticed', 1], ['ownPromise']]
      },
      {
        l: 'Refuse',
        h: 'The Arches will come for you',
        do: [
          ['flagSet', 'ownNoticed', 1],
          ['ar', 'war', true],
          ['remember', '@boss', 'wouldnt-pay-to-operate', 4, 'threat', { t: -3 }]
        ],
        say: "Word comes back the same night: you've made a mistake."
      }
    ]
  }
);
export { RACKETS };
